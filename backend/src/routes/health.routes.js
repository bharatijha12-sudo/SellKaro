const express = require("express");
const { checkDatabaseHealth, getDatabaseMode } = require("../config/database");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const dbStatus = await checkDatabaseHealth();

    return res.status(200).json({
      success: true,
      message: "SellKaro backend is healthy",
      data: {
        server: "ok",
        database: "connected",
        databaseMode: dbStatus.mode || getDatabaseMode(),
        timestamp: new Date().toISOString(),
      },
    });
  } catch (error) {
    console.error("Health check database error:", error.message);

    return res.status(503).json({
      success: false,
      message: "Database connection unavailable",
      error: {
        code: "DATABASE_UNAVAILABLE",
      },
    });
  }
});

module.exports = router;
