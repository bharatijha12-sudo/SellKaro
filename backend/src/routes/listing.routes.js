const express = require("express");
const listingController = require("../controllers/listing.controller");
const { authenticate, optionalAuthenticate } = require("../middleware/auth.middleware");
const {
  validate,
  createListingSchema,
  updateListingSchema,
  listListingsQuerySchema,
} = require("../validators/listing.validator");

const router = express.Router();

router.get("/", optionalAuthenticate, validate(listListingsQuerySchema, "query"), listingController.list);
router.post("/", authenticate, validate(createListingSchema), listingController.create);
router.get("/:id", optionalAuthenticate, listingController.getById);
router.patch("/:id", authenticate, validate(updateListingSchema), listingController.update);
router.delete("/:id", authenticate, listingController.remove);

module.exports = router;
