const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const { UserRole } = require("@prisma/client");
const env = require("../config/env");
const { prisma } = require("../config/database");
const ApiError = require("../utils/ApiError");
const { SAFE_USER_SELECT } = require("../middleware/auth.middleware");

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

async function registerUser({ name, email, password, phone }) {
  const normalizedEmail = email.trim().toLowerCase();

  const existingUser = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    select: { id: true },
  });

  if (existingUser) {
    throw new ApiError(409, "An account with this email already exists", "CONFLICT");
  }

  const passwordHash = await bcrypt.hash(password, env.bcryptSaltRounds);

  const user = await prisma.user.create({
    data: {
      name: name.trim(),
      email: normalizedEmail,
      passwordHash,
      phone: phone ? phone.trim() : null,
      role: UserRole.USER,
    },
    select: SAFE_USER_SELECT,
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

module.exports = {
  registerUser,
  loginUser,
  getCurrentUser,
};
