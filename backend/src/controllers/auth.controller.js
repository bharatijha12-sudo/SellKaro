const asyncHandler = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/ApiResponse");
const authService = require("../services/auth.service");

const register = asyncHandler(async (req, res) => {
  const result = await authService.registerUser(req.body);
  return sendSuccess(res, 201, "User registered successfully", result);
});

const login = asyncHandler(async (req, res) => {
  const result = await authService.loginUser(req.body);
  return sendSuccess(res, 200, "Login successful", result);
});

const getMe = asyncHandler(async (req, res) => {
  const user = await authService.getCurrentUser(req.user.id);
  return sendSuccess(res, 200, "Authenticated user retrieved successfully", { user });
});

const sendOtp = asyncHandler(async (req, res) => {
  const result = await authService.sendDemoOtp(req.body);
  return sendSuccess(res, 200, "Demo OTP generated", result);
});

const verifyOtp = asyncHandler(async (req, res) => {
  const result = await authService.verifyDemoOtp(req.user?.id, req.body);
  return sendSuccess(res, 200, "Demo OTP verified", result);
});

const updateProfile = asyncHandler(async (req, res) => {
  const user = await authService.updateProfile(req.user.id, req.body);
  return sendSuccess(res, 200, "Profile updated successfully", { user });
});

const submitKyc = asyncHandler(async (req, res) => {
  const result = await authService.submitDemoKyc(req.user.id, req.body);
  return sendSuccess(res, 200, "Demo KYC submitted for human review", result);
});

module.exports = {
  register,
  login,
  getMe,
  sendOtp,
  verifyOtp,
  updateProfile,
  submitKyc,
};
