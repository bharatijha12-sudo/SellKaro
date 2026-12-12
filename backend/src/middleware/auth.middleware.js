const jwt = require("jsonwebtoken");
const { UserRole } = require("@prisma/client");
const env = require("../config/env");
const { prisma } = require("../config/database");
const ApiError = require("../utils/ApiError");
const asyncHandler = require("../utils/asyncHandler");

const SAFE_USER_SELECT = {
  id: true,
  name: true,
  email: true,
  phone: true,
  role: true,
  accountTrack: true,
  handle: true,
  city: true,
  bio: true,
  mobileVerified: true,
  emailVerified: true,
  kycStatus: true,
  kycDocRef: true,
  credentialId: true,
  credentialStatus: true,
  credentialCommitment: true,
  credentialTxHash: true,
  specialties: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
};

const VALID_ROLES = new Set(Object.values(UserRole));

async function resolveUserFromRequest(req, { required }) {
  const authHeader = req.headers.authorization;
  if (!authHeader) {
    if (required) {
      throw new ApiError(401, "Authentication required", "AUTHENTICATION_ERROR");
    }
    return null;
  }

  if (!authHeader.startsWith("Bearer ")) {
    throw new ApiError(401, "Authentication required", "AUTHENTICATION_ERROR");
  }

  const token = authHeader.slice(7).trim();
  if (!token) {
    throw new ApiError(401, "Authentication required", "AUTHENTICATION_ERROR");
  }

  const decoded = jwt.verify(token, env.jwtSecret);
  if (!decoded || typeof decoded.sub !== "string") {
    throw new ApiError(401, "Invalid authentication token", "AUTHENTICATION_ERROR");
  }

  const user = await prisma.user.findUnique({
    where: { id: decoded.sub },
    select: SAFE_USER_SELECT,
  });

  if (!user) {
    throw new ApiError(401, "Invalid authentication token", "AUTHENTICATION_ERROR");
  }

  if (!user.isActive) {
    throw new ApiError(403, "Account is inactive", "AUTHORIZATION_ERROR");
  }

  return user;
}

const authenticate = asyncHandler(async (req, res, next) => {
  req.user = await resolveUserFromRequest(req, { required: true });
  next();
});

const optionalAuthenticate = asyncHandler(async (req, res, next) => {
  req.user = await resolveUserFromRequest(req, { required: false });
  next();
});

function authorizeRoles(...allowedRoles) {
  for (const role of allowedRoles) {
    if (!VALID_ROLES.has(role)) {
      throw new Error(`Invalid role configured in authorizeRoles: ${role}`);
    }
  }

  return (req, res, next) => {
    if (!req.user) {
      return next(new ApiError(401, "Authentication required", "AUTHENTICATION_ERROR"));
    }

    if (!allowedRoles.includes(req.user.role)) {
      return next(
        new ApiError(403, "You do not have permission to access this resource", "AUTHORIZATION_ERROR")
      );
    }

    return next();
  };
}

module.exports = {
  authenticate,
  optionalAuthenticate,
  authorizeRoles,
  SAFE_USER_SELECT,
};
