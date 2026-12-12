const net = require("net");
const { PrismaClient } = require("@prisma/client");
const env = require("./env");
const { LocalStoreEngine } = require("./localStore");

function canReachPostgresTcp(databaseUrl, timeoutMs = 800) {
  return new Promise((resolve) => {
    try {
      const u = new URL(databaseUrl);
      const host = u.hostname || "localhost";
      const port = Number(u.port || 5432);
      const socket = net.createConnection({ host, port });
      socket.setTimeout(timeoutMs);
      socket.once("connect", () => {
        socket.destroy();
        resolve(true);
      });
      socket.once("timeout", () => {
        socket.destroy();
        resolve(false);
      });
      socket.once("error", () => {
        socket.destroy();
        resolve(false);
      });
    } catch {
      resolve(false);
    }
  });
}

let realPrisma = null;
function getRealPrisma() {
  if (!realPrisma) {
    realPrisma = new PrismaClient({
      log: process.env.NODE_ENV === "development" ? ["warn", "error"] : ["error"],
    });
  }
  return realPrisma;
}

const localStoreEngine = new LocalStoreEngine();
const localPrisma = localStoreEngine.getClient();

let activeMode = env.useLocalDemoDb === "true" ? "local-demo-store" : "postgresql";
let initPromise = null;

async function resolveActiveDatabase() {
  if (env.useLocalDemoDb === "true") {
    activeMode = "local-demo-store";
    return activeMode;
  }

  if (env.useLocalDemoDb === "auto") {
    const reachable = await canReachPostgresTcp(env.databaseUrl);
    if (!reachable) {
      activeMode = "local-demo-store";
      console.warn(
        "PostgreSQL unreachable on TCP port. Using LOCAL_DEMO_STORE fallback at backend/data/sellkaro-store.json."
      );
      return activeMode;
    }
  }

  try {
    const client = getRealPrisma();
    await client.$connect();
    await client.$queryRaw`SELECT 1`;
    activeMode = "postgresql";
  } catch (err) {
    if (env.useLocalDemoDb === "false") {
      throw err;
    }
    activeMode = "local-demo-store";
    console.warn(
      `PostgreSQL unreachable (${err.message.split("\n")[0]}). Using LOCAL_DEMO_STORE fallback at backend/data/sellkaro-store.json.`
    );
  }
  return activeMode;
}

function getActiveClient() {
  return activeMode === "local-demo-store" ? localPrisma : getRealPrisma();
}

function getDatabaseMode() {
  return activeMode;
}

const MODEL_NAMES = [
  "user",
  "listing",
  "conditionReport",
  "address",
  "wishlistItem",
  "order",
  "dispute",
  "adminFlag",
  "freelancerService",
  "serviceMilestone",
];

const prisma = new Proxy(
  {},
  {
    get(_, prop) {
      if (prop === "$connect") return connectDatabase;
      if (prop === "$disconnect") return disconnectDatabase;
      if (prop === "$queryRaw") {
        return async (...args) => {
          await ensureConnected();
          return getActiveClient().$queryRaw(...args);
        };
      }
      if (prop === "$transaction") {
        return async (fn) => {
          await ensureConnected();
          return getActiveClient().$transaction(fn);
        };
      }
      if (MODEL_NAMES.includes(prop)) {
        return new Proxy(
          {},
          {
            get(__, method) {
              return async (...args) => {
                await ensureConnected();
                return getActiveClient()[prop][method](...args);
              };
            },
          }
        );
      }
      return getActiveClient()[prop];
    },
  }
);

async function ensureConnected() {
  if (!initPromise) {
    initPromise = resolveActiveDatabase();
  }
  return initPromise;
}

async function checkDatabaseHealth() {
  await ensureConnected();
  if (activeMode === "local-demo-store") {
    return { mode: "local-demo-store", connected: true };
  }
  await getRealPrisma().$queryRaw`SELECT 1`;
  return { mode: "postgresql", connected: true };
}

async function connectDatabase() {
  initPromise = resolveActiveDatabase();
  return initPromise;
}

async function disconnectDatabase() {
  if (realPrisma) {
    await realPrisma.$disconnect().catch(() => {});
  }
}

module.exports = {
  prisma,
  checkDatabaseHealth,
  connectDatabase,
  disconnectDatabase,
  getDatabaseMode,
};
