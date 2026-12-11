function sendSuccess(res, statusCode = 200, message = "Request completed successfully", data = null) {
  const payload = {
    success: true,
    message,
  };

  if (data !== null && data !== undefined) {
    payload.data = data;
  }

  return res.status(statusCode).json(payload);
}

module.exports = { sendSuccess };
