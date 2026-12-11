const { ListingType } = require("@prisma/client");
const asyncHandler = require("../utils/asyncHandler");
const { sendSuccess } = require("../utils/ApiResponse");
const listingService = require("../services/listing.service");

const getById = asyncHandler(async (req, res) => {
  const product = await listingService.getListingById(
    req.params.id,
    req.user,
    ListingType.PRODUCT
  );
  return sendSuccess(res, 200, "Product retrieved successfully", { product });
});

module.exports = {
  getById,
};
