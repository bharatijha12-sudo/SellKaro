const asyncHandler = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/ApiResponse");
const listingService = require("../services/listing.service");

const list = asyncHandler(async (req, res) => {
  const result = await listingService.listServices(req.validatedQuery, req.user);
  return sendSuccess(res, 200, "Services retrieved successfully", result);
});

const create = asyncHandler(async (req, res) => {
  const service = await listingService.createService(req.user.id, req.body);
  return sendSuccess(res, 201, "Service created successfully", { service });
});

const getById = asyncHandler(async (req, res) => {
  const service = await listingService.getServiceById(req.params.id, req.user);
  return sendSuccess(res, 200, "Service retrieved successfully", { service });
});

const update = asyncHandler(async (req, res) => {
  const service = await listingService.updateService(req.params.id, req.user, req.body);
  return sendSuccess(res, 200, "Service updated successfully", { service });
});

module.exports = {
  list,
  create,
  getById,
  update,
};
