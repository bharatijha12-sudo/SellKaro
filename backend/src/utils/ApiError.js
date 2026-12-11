class ApiError extends Error {
  constructor(
    statusCode = 500,
    message = "Internal server error",
    code = "INTERNAL_SERVER_ERROR",
    details = null
  ) {
    super(message);
    this.name = "ApiError";
    this.statusCode = statusCode;
    this.code = code;
    this.details = details;
    Error.captureStackTrace(this, this.constructor);
  }
}

module.exports = ApiError;
