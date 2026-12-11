const express = require("express");
const productController = require("../controllers/product.controller");
const { optionalAuthenticate } = require("../middleware/auth.middleware");

const router = express.Router();

router.get("/:id", optionalAuthenticate, productController.getById);

module.exports = router;
