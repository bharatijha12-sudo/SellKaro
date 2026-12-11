const asyncHandler = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/ApiResponse");
const listingService = require("../services/listing.service");

const list = asyncHandler(async (req, res) => {
  const result = await listingService.listListings(req.validatedQuery, req.user);
  return sendSuccess(res, 200, "Listings retrieved successfully", result);
});

const create = asyncHandler(async (req, res) => {
  const listing = await listingService.createListing(req.user.id, req.body);
  return sendSuccess(res, 201, "Listing created successfully", { listing });
});

const getById = asyncHandler(async (req, res) => {
  const listing = await listingService.getListingById(req.params.id, req.user);
  return sendSuccess(res, 200, "Listing retrieved successfully", { listing });
});

const update = asyncHandler(async (req, res) => {
  const listing = await listingService.updateListing(req.params.id, req.user, req.body);
  return sendSuccess(res, 200, "Listing updated successfully", { listing });
});

const remove = asyncHandler(async (req, res) => {
  const listing = await listingService.deleteListing(req.params.id, req.user);
  return sendSuccess(res, 200, "Listing removed successfully", { listing });
});

module.exports = {
  list,
  create,
  getById,
  update,
  remove,
};
