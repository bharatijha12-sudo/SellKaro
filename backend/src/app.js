const path = require("path");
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
const uploadRoutes = require("./routes/upload.routes");
const trustRoutes = require("./routes/trust.routes");
const buyerRoutes = require("./routes/buyer.routes");
const adminRoutes = require("./routes/admin.routes");
const notFoundMiddleware = require("./middleware/not-found.middleware");
const errorMiddleware = require("./middleware/error.middleware");

const app = express();

app.use(
  helmet({
    crossOriginResourcePolicy: { policy: "cross-origin" },
  })
);
app.use(cors(corsOptions));
app.use(express.json({ limit: "15mb" }));
app.use(express.urlencoded({ extended: true, limit: "15mb" }));
app.use(morgan(env.nodeEnv === "development" ? "dev" : "combined"));

app.use("/uploads", express.static(path.resolve(__dirname, "../", env.uploadDir)));

app.use("/health", healthRoutes);
app.use(`${env.apiPrefix}/health`, healthRoutes);
app.use(`${env.apiPrefix}/auth`, authRoutes);
app.use(`${env.apiPrefix}/listings`, listingRoutes);
app.use(`${env.apiPrefix}/products`, productRoutes);
app.use(`${env.apiPrefix}/services`, serviceRoutes);
app.use(`${env.apiPrefix}/uploads`, uploadRoutes);
app.use(`${env.apiPrefix}/admin`, adminRoutes);
app.use(env.apiPrefix, trustRoutes);
app.use(env.apiPrefix, buyerRoutes);

app.use(notFoundMiddleware);
app.use(errorMiddleware);

module.exports = app;
