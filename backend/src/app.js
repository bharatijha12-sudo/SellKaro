const express = require("express");
const cors = require("cors");
const helmet = require("helmet");
const morgan = require("morgan");

const env = require("./config/env");
const corsOptions = require("./config/cors");
const healthRoutes = require("./routes/health.routes");
const authRoutes = require("./routes/auth.routes");
const listingRoutes = require("./routes/listing.routes");
const productRoutes = require("./routes/product.routes");
const serviceRoutes = require("./routes/service.routes");
const notFoundMiddleware = require("./middleware/not-found.middleware");
const errorMiddleware = require("./middleware/error.middleware");

const app = express();

app.use(helmet());
app.use(cors(corsOptions));
app.use(express.json({ limit: "1mb" }));
app.use(express.urlencoded({ extended: true, limit: "1mb" }));
app.use(morgan(env.nodeEnv === "development" ? "dev" : "combined"));

app.use("/health", healthRoutes);
app.use(`${env.apiPrefix}/health`, healthRoutes);
app.use(`${env.apiPrefix}/auth`, authRoutes);
app.use(`${env.apiPrefix}/listings`, listingRoutes);
app.use(`${env.apiPrefix}/products`, productRoutes);
app.use(`${env.apiPrefix}/services`, serviceRoutes);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

module.exports = app;
