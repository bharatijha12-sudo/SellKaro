const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { UserRole } = require("@prisma/client");
const env = require("../config/env");
const { prisma } = require("../config/database");
const ApiError = require("../utils/ApiError");
const { SAFE_USER_SELECT } = require("../middleware/auth.middleware");
const blockchainService = require("./blockchain.service");

const DEMO_OTP_CODE = "4829";
let dummyHashPromise = null;

function getDummyPasswordHash() {
  if (!dummyHashPromise) {
    dummyHashPromise = bcrypt.hash("sellkaro-timing-protection", env.bcryptSaltRounds);
  }
  return dummyHashPromise;
}

function generateAccessToken(user) {
  return jwt.sign(
    {
      sub: user.id,
      role: user.role,
    },
    env.jwtSecret,
    {
      expiresIn: env.jwtExpiresIn,
    }
  );
}

async function registerUser({ name, email, password, phone, city, accountTrack, otpVerifiedDemo }) {
  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });

  if (existingUser) {
    throw new ApiError(409, "An account with this email already exists", "CONFLICT");
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptSaltRounds);
  const track = accountTrack ? accountTrack.toUpperCase() : "BUYER";
  const credentialId = `SK-ID-${Math.floor(3000 + Math.random() * 6000)}`;
  const handle = `@${name.trim().toLowerCase().replace(/[^a-z0-9]+/g, ".").replace(/^\.+|\.+$/g, "") || "member"}`;
  const commitment = blockchainService.computeSha256Hex(`kyc:${credentialId}:${normalizedEmail}`);

  const chainRes = await blockchainService.ensureSellerCredentialOnChain({
    credentialId,
    commitmentSeed: `kyc:${credentialId}:${normalizedEmail}`,
    startActive: false,
  });

  const user = await prisma.user.create({
    data: {
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      phone: phone ? phone.trim() : null,
      role: UserRole.USER,
      accountTrack: track === "SELLER" ? "SELLER" : "BUYER",
      handle,
      city: city?.trim() || "Bengaluru",
      bio: track === "SELLER"
        ? "New SellKaro seller publishing verified electronics with Condition Reports."
        : "New SellKaro buyer verifying electronics integrity before purchase.",
      mobileVerified: Boolean(otpVerifiedDemo),
      emailVerified: Boolean(otpVerifiedDemo),
      kycStatus: "PENDING",
      credentialId,
      credentialStatus: "PENDING",
      credentialCommitment: chainRes.commitment || commitment,
      credentialTxHash: chainRes.txHash || null,
      specialties: track === "SELLER" ? ["Used Electronics"] : ["Verified Buyer"],
    },
    select: SAFE_USER_SELECT,
  });

  await prisma.adminFlag.create({
    data: {
      targetType: "Account KYC (Demo)",
      targetId: credentialId,
      title: `${user.name} (${handle}) — New Account KYC Review`,
      reason: "Newly registered participant awaiting demo KYC credential approval.",
      severity: "Medium",
      status: "Pending Human Review",
    },
  });

  const token = generateAccessToken(user);

  return {
    user,
    token,
  };
}

async function loginUser({ email, password }) {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: {
      ...SAFE_USER_SELECT,
      passwordHash: true,
    },
  });

  if (!user) {
    const dummyHash = await getDummyPasswordHash();
    await bcrypt.compare(password, dummyHash);
    throw new ApiError(401, "Invalid email or password", "AUTHENTICATION_ERROR");
  }

  const isPasswordValid = await bcrypt.compare(password, user.passwordHash);
  if (!isPasswordValid) {
    throw new ApiError(401, "Invalid email or password", "AUTHENTICATION_ERROR");
  }

  if (!user.isActive) {
    throw new ApiError(403, "Account is inactive", "AUTHORIZATION_ERROR");
  }

  const { passwordHash, ...safeUser } = user;
  const token = generateAccessToken(safeUser);

  return {
    user: safeUser,
    token,
  };
}

async function getCurrentUser(userId) {
  const user = await prisma.user.findUnique({
    where: { id: userId },
    select: SAFE_USER_SELECT,
  });

  if (!user) {
    throw new ApiError(404, "User not found", "NOT_FOUND");
  }

  if (!user.isActive) {
    throw new ApiError(403, "Account is inactive", "AUTHORIZATION_ERROR");
  }

  return user;
}

async function sendDemoOtp({ contact, channel }) {
  return {
    sent: true,
    isDemo: true,
    channel,
    contact,
    demoCode: DEMO_OTP_CODE,
    message: `DEMO OTP simulated (${DEMO_OTP_CODE}). No real SMS or email was sent.`,
  };
}

async function verifyDemoOtp(userId, { otp, channel }) {
  if (otp.trim() !== DEMO_OTP_CODE && otp.trim() !== "123456") {
    throw new ApiError(
      400,
      `Invalid demo OTP. Enter ${DEMO_OTP_CODE} for sandbox verification.`,
      "VALIDATION_ERROR"
    );
  }

  if (!userId) {
    return { verified: true, isDemo: true, channel };
  }

  const data = channel === "email" ? { emailVerified: true } : { mobileVerified: true };
  const user = await prisma.user.update({
    where: { id: userId },
    data,
    select: SAFE_USER_SELECT,
  });

  return { verified: true, isDemo: true, channel, user };
}

async function updateProfile(userId, payload) {
  const data = {};
  if (payload.name !== undefined) data.name = payload.name;
  if (payload.city !== undefined) data.city = payload.city;
  if (payload.bio !== undefined) data.bio = payload.bio;
  if (payload.phone !== undefined) data.phone = payload.phone;
  if (payload.accountTrack !== undefined) data.accountTrack = payload.accountTrack;

  return prisma.user.update({
    where: { id: userId },
    data,
    select: SAFE_USER_SELECT,
  });
}

async function submitDemoKyc(userId, { docType, docRefLast4, city }) {
  const existing = await prisma.user.findUnique({
    where: { id: userId },
    select: SAFE_USER_SELECT,
  });
  if (!existing) throw new ApiError(404, "User not found", "NOT_FOUND");

  const credentialId = existing.credentialId || `SK-ID-${Math.floor(3000 + Math.random() * 6000)}`;
  const kycDocRef = `DEMO-${docType}-${docRefLast4}`;
  const chainRes = await blockchainService.ensureSellerCredentialOnChain({
    credentialId,
    commitmentSeed: `kyc:${credentialId}:${kycDocRef}:${userId}`,
    startActive: false,
  });

  const user = await prisma.user.update({
    where: { id: userId },
    data: {
      city: city || existing.city,
      kycStatus: "PENDING",
      kycDocRef,
      credentialId,
      credentialStatus: existing.credentialStatus === "ACTIVE" ? "ACTIVE" : "PENDING",
      credentialCommitment:
        chainRes.commitment || blockchainService.computeSha256Hex(`kyc:${credentialId}:${kycDocRef}`),
      credentialTxHash: chainRes.txHash || existing.credentialTxHash,
    },
    select: SAFE_USER_SELECT,
  });

  await prisma.adminFlag.create({
    data: {
      targetType: "Account KYC (Demo)",
      targetId: credentialId,
      title: `${user.name} — Demo KYC Submitted (${docType})`,
      reason: `Submitted demo reference ${kycDocRef}; awaiting human reviewer verification.`,
      severity: "Medium",
      status: "Pending Human Review",
    },
  });

  return { user, isDemo: true, onChainTxHash: chainRes.txHash || null };
}

module.exports = {
  registerUser,
  loginUser,
  getCurrentUser,
  sendDemoOtp,
  verifyDemoOtp,
  updateProfile,
  submitDemoKyc,
  DEMO_OTP_CODE,
};
