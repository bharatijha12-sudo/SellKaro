const express = require("express");
const authController = require("../controllers/auth.controller");
const { authenticate, optionalAuthenticate } = require("../middleware/auth.middleware");
const {
  validate,
  registerSchema,
  loginSchema,
  otpSendSchema,
  otpVerifySchema,
  updateProfileSchema,
  submitKycSchema,
} = require("../validators/auth.validator");

const router = express.Router();

router.post("/register", validate(registerSchema), authController.register);
router.post("/login", validate(loginSchema), authController.login);
router.get("/me", authenticate, authController.getMe);
router.post("/otp/send", validate(otpSendSchema), authController.sendOtp);
router.post("/otp/verify", optionalAuthenticate, validate(otpVerifySchema), authController.verifyOtp);
router.patch("/profile", authenticate, validate(updateProfileSchema), authController.updateProfile);
router.post("/kyc", authenticate, validate(submitKycSchema), authController.submitKyc);

module.exports = router;
