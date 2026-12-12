const path = require("path");
const dotenv = require("dotenv");

dotenv.config({ path: path.resolve(__dirname, "../../.env") });

const REQUIRED_ENV_VARS = ["DATABASE_URL", "JWT_SECRET"];

for (const key of REQUIRED_ENV_VARS) {
  if (!process.env[key] || process.env[key].trim() === "") {
    throw new Error(`Missing required environment variable: ${key}`);
  }
}

if (
  process.env.JWT_SECRET === "REPLACE_WITH_A_LONG_RANDOM_SECRET" ||
  process.env.JWT_SECRET.trim().length < 16
) {
  throw new Error(
    "Environment variable JWT_SECRET must be a strong secret (at least 16 characters, not the example placeholder)"
  );
}

const port = Number(process.env.PORT || 5000);
if (!Number.isInteger(port) || port <= 0 || port > 65535) {
  throw new Error("Environment variable PORT must be a valid TCP port number");
}

const bcryptSaltRounds = Number(process.env.BCRYPT_SALT_ROUNDS || 10);
if (!Number.isInteger(bcryptSaltRounds) || bcryptSaltRounds < 10 || bcryptSaltRounds > 15) {
  throw new Error("Environment variable BCRYPT_SALT_ROUNDS must be an integer between 10 and 15");
}

const apiPrefixRaw = (process.env.API_PREFIX || "/api").trim();
const apiPrefix = apiPrefixRaw.startsWith("/") ? apiPrefixRaw : `/${apiPrefixRaw}`;

const env = {
  nodeEnv: process.env.NODE_ENV || "development",
  port,
  apiPrefix: apiPrefix.replace(/\/+$/, "") || "/api",
  databaseUrl: process.env.DATABASE_URL,
  useLocalDemoDb: (process.env.USE_LOCAL_DEMO_DB || "auto").toLowerCase(),
  frontendUrl: process.env.FRONTEND_URL || "http://localhost:5173",
  jwtSecret: process.env.JWT_SECRET,
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || "7d",
  bcryptSaltRounds,
  uploadDir: process.env.UPLOAD_DIR || "uploads",
  maxFileSizeMb: Number(process.env.MAX_FILE_SIZE_MB || 10),
  aiServiceUrl: (process.env.AI_SERVICE_URL || "http://localhost:8000").replace(/\/+$/, ""),
  blockchainRpcUrl: (process.env.BLOCKCHAIN_RPC_URL || "http://127.0.0.1:8545").trim(),
  blockchainChainId: Number(process.env.BLOCKCHAIN_CHAIN_ID || 31337),
  blockchainNetworkName: process.env.BLOCKCHAIN_NETWORK_NAME || "Hardhat Localhost",
  blockchainManifestPath:
    process.env.BLOCKCHAIN_MANIFEST_PATH || "../blockchain/deployments/localhost.json",
  blockchainOperatorKey: (process.env.BLOCKCHAIN_OPERATOR_KEY || "").trim(),
  blockchainReviewerKey: (process.env.BLOCKCHAIN_REVIEWER_KEY || "").trim(),
};

module.exports = env;
