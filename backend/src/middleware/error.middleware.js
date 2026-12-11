const { ZodError } = require("zod");
const { Prisma } = require("@prisma/client");
const env = require("../config/env");

function formatZodIssues(issues) {
  return issues.map((issue) => ({
    field: issue.path.join(".") || "body",
    message: issue.message,
  }));
}

function errorMiddleware(err, req, res, next) {
  let statusCode = err.statusCode || 500;
  let code = err.code || "INTERNAL_SERVER_ERROR";
  let message = err.message || "Internal server error";
  let details = err.details || null;

  if (err instanceof ZodError) {
    statusCode = 422;
    code = "VALIDATION_ERROR";
    message = "Validation failed";
    details = formatZodIssues(err.issues);
  } else if (err instanceof Prisma.PrismaClientKnownRequestError) {
    if (err.code === "P2002") {
      statusCode = 409;
      code = "CONFLICT";
      message = "Resource already exists";
    } else if (err.code === "P2025") {
      statusCode = 404;
      code = "NOT_FOUND";
      message = "Resource not found";
    } else {
      statusCode = 500;
      code = "DATABASE_ERROR";
      message = "Database operation failed";
    }
    details = null;
  } else if (err instanceof Prisma.PrismaClientInitializationError) {
    statusCode = 503;
    code = "DATABASE_UNAVAILABLE";
    message = "Database connection unavailable";
    details = null;
  } else if (err.name === "JsonWebTokenError" || err.name === "TokenExpiredError") {
    statusCode = 401;
    code = "AUTHENTICATION_ERROR";
    message = err.name === "TokenExpiredError" ? "Authentication token expired" : "Invalid authentication token";
    details = null;
  } else if (err.type === "entity.parse.failed") {
    statusCode = 400;
    code = "VALIDATION_ERROR";
    message = "Malformed JSON request body";
    details = null;
  }

  if (statusCode >= 500 && env.nodeEnv === "production") {
    message = "Internal server error";
  }

  if (statusCode >= 500) {
    if (env.nodeEnv !== "production") {
      console.error("Server error:", err);
    } else {
      console.error("Server error:", message);
    }
  }

  const errorBody = { code };
  if (details !== null && details !== undefined) {
    errorBody.details = details;
  }

  return res.status(statusCode).json({
    success: false,
    message,
    error: errorBody,
  });
}

module.exports = errorMiddleware;
