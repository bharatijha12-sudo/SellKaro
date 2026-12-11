const ApiError = require("../utils/ApiError");

function notFoundMiddleware(req, res, next) {
  next(new ApiError(404, "Route not found", "NOT_FOUND"));
}

module.exports = notFoundMiddleware;
