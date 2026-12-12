const { z } = require("zod");
const { validate } = require("../utils/validate");

const registerSchema = z.object({
  name: z
    .string({ required_error: "Name is required" })
    .trim()
    .min(2, "Name must be at least 2 characters long")
    .max(100, "Name must not exceed 100 characters"),
  email: z
    .string({ required_error: "Email is required" })
    .trim()
    .toLowerCase()
    .email("Please provide a valid email address")
    .max(255, "Email must not exceed 255 characters"),
  password: z
    .string({ required_error: "Password is required" })
    .min(8, "Password must be at least 8 characters long")
    .max(128, "Password must not exceed 128 characters"),
  phone: z
    .union([
      z
        .string()
        .trim()
        .min(7, "Phone number must be at least 7 characters")
        .max(20, "Phone number must not exceed 20 characters"),
      z.literal(""),
    ])
    .optional()
    .transform((val) => (val === "" ? undefined : val)),
  city: z.string().trim().max(80).optional(),
  accountTrack: z.enum(["BUYER", "SELLER", "buyer", "seller"]).optional(),
  otpVerifiedDemo: z.boolean().optional(),
});

const loginSchema = z.object({
  email: z
    .string({ required_error: "Email is required" })
    .trim()
    .toLowerCase()
    .email("Please provide a valid email address"),
  password: z
    .string({ required_error: "Password is required" })
    .min(1, "Password is required")
    .max(128, "Password must not exceed 128 characters"),
});

const otpSendSchema = z.object({
  contact: z.string().trim().min(4).max(120),
  channel: z.enum(["mobile", "email"]).optional().default("mobile"),
});

const otpVerifySchema = z.object({
  contact: z.string().trim().min(4).max(120).optional(),
  otp: z.string().trim().min(4).max(8),
  channel: z.enum(["mobile", "email"]).optional().default("mobile"),
});

const updateProfileSchema = z
  .object({
    name: z.string().trim().min(2).max(100).optional(),
    city: z.string().trim().min(2).max(80).optional(),
    bio: z.string().trim().max(500).optional(),
    phone: z.string().trim().min(7).max(20).optional(),
    accountTrack: z.enum(["BUYER", "SELLER"]).optional(),
  })
  .refine((d) => Object.keys(d).length > 0, {
    message: "Provide at least one profile field to update",
  });

const submitKycSchema = z.object({
  docType: z.enum(["PAN", "AADHAAR", "PASSPORT", "DRIVING_LICENSE"]).default("PAN"),
  docRefLast4: z.string().trim().min(4).max(32),
  city: z.string().trim().min(2).max(80).optional(),
});

module.exports = {
  registerSchema,
  loginSchema,
  otpSendSchema,
  otpVerifySchema,
  updateProfileSchema,
  submitKycSchema,
  validate,
};
