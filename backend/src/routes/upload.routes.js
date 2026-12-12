const fs = require("fs");
const path = require("path");
const express = require("express");
const multer = require("multer");
const env = require("../config/env");
const { authenticate } = require("../middleware/auth.middleware");
const ApiError = require("../utils/ApiError");
const { sendSuccess } = require("../utils/ApiResponse");

const router = express.Router();

const uploadDirPath = path.resolve(__dirname, "../../", env.uploadDir);
fs.mkdirSync(uploadDirPath, { recursive: true });

const ALLOWED_MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/webp",
  "video/mp4",
]);

const storage = multer.diskStorage({
  destination: (_, __, cb) => cb(null, uploadDirPath),
  filename: (_, file, cb) => {
    const ext = path.extname(file.originalname || "").toLowerCase() || ".jpg";
    const safeName = `${Date.now()}_${Math.random().toString(36).slice(2, 8)}${ext}`;
    cb(null, safeName);
  },
});

const upload = multer({
  storage,
  limits: {
    fileSize: env.maxFileSizeMb * 1024 * 1024,
    files: 8,
  },
  fileFilter: (_, file, cb) => {
    if (!ALLOWED_MIME_TYPES.has(file.mimetype)) {
      return cb(
        new ApiError(
          415,
          `Unsupported file format '${file.mimetype}'. Allowed: JPEG, PNG, WebP, MP4.`,
          "VALIDATION_ERROR"
        )
      );
    }
    return cb(null, true);
  },
});

router.post("/", authenticate, upload.array("files", 8), (req, res) => {
  const files = Array.isArray(req.files) ? req.files : [];
  if (files.length === 0) {
    throw new ApiError(400, "No evidence files were uploaded", "VALIDATION_ERROR");
  }

  const uploaded = files.map((file, idx) => ({
    id: `ev-up-${Date.now()}-${idx + 1}`,
    name: file.originalname,
    filename: file.filename,
    url: `/uploads/${file.filename}`,
    mimeType: file.mimetype,
    sizeBytes: file.size,
    capturedSource: "Seller-uploaded photo",
  }));

  return sendSuccess(res, 201, "Evidence files uploaded successfully", { files: uploaded });
});

module.exports = router;
