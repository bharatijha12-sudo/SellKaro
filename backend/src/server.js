const env = require("./config/env");
const app = require("./app");
const { connectDatabase, disconnectDatabase, getDatabaseMode } = require("./config/database");
const { seedDemoDataIfEmpty } = require("./data/seed");

let server;

async function startServer() {
  try {
    console.log(`Environment loaded (${env.nodeEnv})`);

    await connectDatabase();
    console.log(`Database connection successful (mode: ${getDatabaseMode()})`);

    const seedResult = await seedDemoDataIfEmpty();
    if (seedResult.seeded) {
      console.log("Seeded initial SellKaro demo electronics, users, reports, and orders.");
    }

    server = app.listen(env.port, () => {
      console.log(`Express server listening on port ${env.port}`);
    });
  } catch (error) {
    console.error("Failed to start server:", error.message);
    await disconnectDatabase().catch(() => {});
    process.exit(1);
  }
}

async function shutdown(signal) {
  console.log(`Received ${signal}. Shutting down gracefully...`);
  if (server) {
    server.close(async () => {
      await disconnectDatabase().catch(() => {});
      process.exit(0);
    });
  } else {
    await disconnectDatabase().catch(() => {});
    process.exit(0);
  }
}

process.on("SIGINT", () => shutdown("SIGINT"));
process.on("SIGTERM", () => shutdown("SIGTERM"));

startServer();
