const express = require("express");
const serviceController = require("../controllers/service.controller");
const { authenticate, optionalAuthenticate } = require("../middleware/auth.middleware");
const {
  validate,
  createServiceSchema,
  updateServiceSchema,
  listServicesQuerySchema,
} = require("../validators/listing.validator");

const router = express.Router();

router.get("/", optionalAuthenticate, validate(listServicesQuerySchema, "query"), serviceController.list);
router.post("/", authenticate, validate(createServiceSchema), serviceController.create);
router.get("/:id", optionalAuthenticate, serviceController.getById);
router.patch("/:id", authenticate, validate(updateServiceSchema), serviceController.update);

module.exports = router;
