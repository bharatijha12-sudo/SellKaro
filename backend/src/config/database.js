const { PrismaClient } = require("@prisma/client");

const prisma = new PrismaClient({
  log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
});

async function checkDatabaseHealth() {
  await prisma.$queryRaw`SELECT 1`;
}

async function connectDatabase() {
  await prisma.$connect();
  await checkDatabaseHealth();
}

async function disconnectDatabase() {
  await prisma.$disconnect();
}

module.exports = {
  prisma,
  checkDatabaseHealth,
  connectDatabase,
  disconnectDatabase,
};
