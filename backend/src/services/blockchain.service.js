const fs = require("fs");
const net = require("net");
const path = require("path");
const crypto = require("crypto");
const { ethers } = require("ethers");
const env = require("../config/env");

let cachedManifest = null;
let cachedManifestMtimeMs = null;
let cachedProvider = null;
let cachedOperatorSigner = null;
let cachedReviewerSigner = null;

function canReachRpcTcp(rpcUrl, timeoutMs = 400) {
  return new Promise((resolve) => {
    try {
      const u = new URL(rpcUrl);
      const host = u.hostname || "127.0.0.1";
      const port = Number(u.port || 8545);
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

function destroyBlockchainProvider() {
  if (cachedProvider) {
    try {
      cachedProvider.destroy();
    } catch {
      // ignore
    }
    cachedProvider = null;
    cachedOperatorSigner = null;
    cachedReviewerSigner = null;
  }
}

function loadManifest() {
  const resolved = path.resolve(__dirname, "../../", env.blockchainManifestPath);
  if (!fs.existsSync(resolved)) {
    return null;
  }
  const stat = fs.statSync(resolved);
  if (!cachedManifest || cachedManifestMtimeMs !== stat.mtimeMs) {
    cachedManifest = JSON.parse(fs.readFileSync(resolved, "utf8"));
    cachedManifestMtimeMs = stat.mtimeMs;
  }
  return cachedManifest;
}

function getProvider() {
  if (!env.blockchainRpcUrl) return null;
  if (!cachedProvider) {
    cachedProvider = new ethers.JsonRpcProvider(env.blockchainRpcUrl, env.blockchainChainId, {
      staticNetwork: true,
      cacheTimeout: -1,
    });
    cachedProvider.on("error", () => {});
  }
  return cachedProvider;
}

async function hasDeployedCode(provider, address) {
  if (!provider || !address) return false;
  try {
    const code = await Promise.race([
      provider.getCode(address),
      new Promise((_, reject) => setTimeout(() => reject(new Error("RPC code timeout")), 2000)),
    ]);
    return Boolean(code && code !== "0x");
  } catch {
    return false;
  }
}

async function getContractAsync(name, role = "readonly") {
  if (!(await canReachRpcTcp(env.blockchainRpcUrl))) {
    return null;
  }
  const manifest = loadManifest();
  const provider = getProvider();
  const entry = manifest?.contracts?.[name];
  if (!provider || !entry?.address) {
    return null;
  }
  const deployed = await hasDeployedCode(provider, entry.address);
  if (!deployed) {
    return null;
  }
  return getContract(name, role);
}

function getContract(name, role = "readonly") {
  const manifest = loadManifest();
  const provider = getProvider();
  if (!manifest || !provider) return null;
  const entry = manifest.contracts?.[name];
  if (!entry || !entry.address || !entry.abi) return null;

  if (role === "operator" && env.blockchainOperatorKey) {
    if (!cachedOperatorSigner) {
      cachedOperatorSigner = new ethers.NonceManager(
        new ethers.Wallet(env.blockchainOperatorKey, provider)
      );
    }
    return new ethers.Contract(entry.address, entry.abi, cachedOperatorSigner);
  }
  if (role === "reviewer" && env.blockchainReviewerKey) {
    if (!cachedReviewerSigner) {
      cachedReviewerSigner = new ethers.NonceManager(
        new ethers.Wallet(env.blockchainReviewerKey, provider)
      );
    }
    return new ethers.Contract(entry.address, entry.abi, cachedReviewerSigner);
  }
  return new ethers.Contract(entry.address, entry.abi, provider);
}

/**
 * Deterministic canonical JSON SHA-256 hash of a condition report payload.
 * Excludes mutable off-chain timestamps/tx metadata so re-hashing matches on-chain bytes32.
 */
function computeCanonicalReportHash(report) {
  const canonicalPayload = {
    reportCode: report.reportCode || report.reportId,
    version: report.version || "v1.0",
    listingId: report.listingId,
    sellerCredentialId: report.sellerCredentialId,
    sellerDeclared: report.sellerDeclared,
    sellerTested: report.sellerTested,
    aiObservation: report.aiObservation,
    professionalInspection: report.professionalInspection,
    unverifiedItems: report.unverifiedItems,
  };
  const digest = crypto
    .createHash("sha256")
    .update(JSON.stringify(canonicalPayload))
    .digest("hex");
  return `0x${digest}`;
}

function computeSha256Hex(input) {
  const str = typeof input === "string" ? input : JSON.stringify(input);
  return `0x${crypto.createHash("sha256").update(str).digest("hex")}`;
}

function mapReportStatusEnum(code) {
  // ProductRegistry.ReportStatus: 0 Active, 1 HumanReview, 2 Superseded, 3 Revoked
  switch (Number(code)) {
    case 0:
      return "Active";
    case 1:
      return "Human Review";
    case 2:
      return "Superseded";
    case 3:
      return "Revoked";
    default:
      return "Unknown";
  }
}

function mapCredentialStatusEnum(code) {
  // IdentityRegistry.CredentialStatus: 0 Unverified, 1 Pending, 2 Active, 3 Revoked
  switch (Number(code)) {
    case 2:
      return "Active";
    case 1:
      return "Pending";
    case 3:
      return "Revoked";
    default:
      return "Unverified";
  }
}

async function getBlockchainStatus() {
  const manifest = loadManifest();
  if (!manifest || !(await canReachRpcTcp(env.blockchainRpcUrl))) {
    return {
      connected: false,
      contractsDeployed: false,
      network: env.blockchainNetworkName,
      chainId: env.blockchainChainId,
      contracts: {
        IdentityRegistry: manifest?.contracts?.IdentityRegistry?.address,
        ProductRegistry: manifest?.contracts?.ProductRegistry?.address,
        TransactionRegistry: manifest?.contracts?.TransactionRegistry?.address,
        DisputeRegistry: manifest?.contracts?.DisputeRegistry?.address,
      },
      reason: "Hardhat RPC node not running on configured port",
    };
  }
  const provider = getProvider();

  try {
    const blockNumber = await Promise.race([
      provider.getBlockNumber(),
      new Promise((_, reject) => setTimeout(() => reject(new Error("RPC timeout")), 2500)),
    ]);
    const productAddress = manifest.contracts.ProductRegistry?.address;
    const contractsDeployed = await hasDeployedCode(provider, productAddress);
    return {
      connected: true,
      contractsDeployed,
      network: env.blockchainNetworkName,
      chainId: env.blockchainChainId,
      blockNumber,
      contracts: {
        IdentityRegistry: manifest.contracts.IdentityRegistry?.address,
        ProductRegistry: manifest.contracts.ProductRegistry?.address,
        TransactionRegistry: manifest.contracts.TransactionRegistry?.address,
        DisputeRegistry: manifest.contracts.DisputeRegistry?.address,
      },
      ...(contractsDeployed
        ? {}
        : {
            reason:
              "Hardhat node is running, but SellKaro contracts are not deployed on it yet. Run `npx hardhat run scripts/deploy-local.js --network localhost` inside blockchain/.",
          }),
    };
  } catch (err) {
    return {
      connected: false,
      contractsDeployed: false,
      network: env.blockchainNetworkName,
      chainId: env.blockchainChainId,
      contracts: {
        IdentityRegistry: manifest.contracts.IdentityRegistry?.address,
        ProductRegistry: manifest.contracts.ProductRegistry?.address,
        TransactionRegistry: manifest.contracts.TransactionRegistry?.address,
        DisputeRegistry: manifest.contracts.DisputeRegistry?.address,
      },
      reason: err.message,
    };
  }
}

async function ensureSellerCredentialOnChain({ credentialId, commitmentSeed, startActive = true }) {
  const contract = await getContractAsync("IdentityRegistry", "operator");
  const commitment = computeSha256Hex(commitmentSeed);
  if (!contract) {
    return { onChain: false, commitment, txHash: null };
  }

  try {
    const existing = await contract.getCredential(credentialId);
    if (existing && existing.exists) {
      return {
        onChain: true,
        alreadyExists: true,
        commitment: existing.commitment,
        status: mapCredentialStatusEnum(existing.status),
        contractAddress: await contract.getAddress(),
        txHash: null,
      };
    }

    const expiresAt = Math.floor(Date.now() / 1000) + 365 * 24 * 60 * 60;
    const tx = await contract.registerCredential(credentialId, commitment, expiresAt, startActive);
    const receipt = await tx.wait();
    return {
      onChain: true,
      commitment,
      status: startActive ? "Active" : "Pending",
      contractAddress: await contract.getAddress(),
      txHash: receipt.hash,
    };
  } catch (err) {
    return { onChain: false, commitment, txHash: null, error: err.message };
  }
}

async function approveCredentialOnChain(credentialId) {
  const contract = await getContractAsync("IdentityRegistry", "reviewer");
  if (!contract) return { onChain: false, txHash: null };
  try {
    const existing = await contract.getCredential(credentialId);
    if (!existing || !existing.exists) {
      return { onChain: false, txHash: null, error: "Credential not registered on-chain" };
    }
    if (Number(existing.status) === 2) {
      return { onChain: true, txHash: null, status: "Active" };
    }
    const tx = await contract.approveCredential(credentialId);
    const receipt = await tx.wait();
    return {
      onChain: true,
      txHash: receipt.hash,
      contractAddress: await contract.getAddress(),
      status: "Active",
    };
  } catch (err) {
    return { onChain: false, txHash: null, error: err.message };
  }
}

async function revokeCredentialOnChain(credentialId, reasonCode = "ADMIN_REVOKED") {
  const contract = await getContractAsync("IdentityRegistry", "reviewer");
  if (!contract) return { onChain: false, txHash: null };
  try {
    const tx = await contract.revokeCredential(credentialId, reasonCode);
    const receipt = await tx.wait();
    return {
      onChain: true,
      txHash: receipt.hash,
      contractAddress: await contract.getAddress(),
      status: "Revoked",
    };
  } catch (err) {
    return { onChain: false, txHash: null, error: err.message };
  }
}

async function registerReportOnChain(report, requiresHumanReview) {
  const reportHash = computeCanonicalReportHash(report);
  const contract = await getContractAsync("ProductRegistry", "operator");
  if (!contract) {
    return { onChain: false, reportHash, txHash: null, contractAddress: null };
  }

  try {
    await ensureSellerCredentialOnChain({
      credentialId: report.sellerCredentialId,
      commitmentSeed: `kyc:${report.sellerCredentialId}:${report.sellerId}`,
      startActive: true,
    });

    const existing = await contract.getReport(report.reportCode);
    if (existing && existing.exists) {
      return {
        onChain: true,
        alreadyExists: true,
        reportHash: existing.reportHash,
        contractAddress: await contract.getAddress(),
        txHash: null,
        anchoredAt: new Date(Number(existing.anchoredAt) * 1000).toISOString(),
      };
    }

    const tx = await contract.registerReport(
      report.reportCode,
      report.listingId,
      report.sellerCredentialId,
      report.version || "v1.0",
      reportHash,
      Boolean(requiresHumanReview)
    );
    const receipt = await tx.wait();
    return {
      onChain: true,
      reportHash,
      txHash: receipt.hash,
      contractAddress: await contract.getAddress(),
      network: env.blockchainNetworkName,
      anchoredAt: new Date().toISOString(),
    };
  } catch (err) {
    return { onChain: false, reportHash, txHash: null, error: err.message };
  }
}

async function approveReportOnChain(reportCode) {
  const contract = await getContractAsync("ProductRegistry", "reviewer");
  if (!contract) return { onChain: false, txHash: null };
  try {
    const existing = await contract.getReport(reportCode);
    if (!existing || !existing.exists) return { onChain: false, error: "Not on chain" };
    if (Number(existing.status) === 0) return { onChain: true, txHash: null, status: "Active" };
    const tx = await contract.approveHumanReview(reportCode);
    const receipt = await tx.wait();
    return { onChain: true, txHash: receipt.hash, status: "Active" };
  } catch (err) {
    return { onChain: false, txHash: null, error: err.message };
  }
}

async function revokeReportOnChain(reportCode, reasonCode = "ADMIN_REVOKED") {
  const contract = await getContractAsync("ProductRegistry", "reviewer");
  if (!contract) return { onChain: false, txHash: null };
  try {
    const tx = await contract.revokeReport(reportCode, reasonCode);
    const receipt = await tx.wait();
    return { onChain: true, txHash: receipt.hash, status: "Revoked" };
  } catch (err) {
    return { onChain: false, txHash: null, error: err.message };
  }
}

async function verifyReportOnChain(reportCode, candidateHash) {
  const productContract = await getContractAsync("ProductRegistry", "readonly");
  const identityContract = await getContractAsync("IdentityRegistry", "readonly");
  if (!productContract) {
    return {
      onChainAvailable: false,
      exists: false,
      hashMatches: false,
      error: "Blockchain RPC or deployment manifest unavailable",
    };
  }

  try {
    const [hashMatches, exists, statusCode, anchoredAtSec, registeredHash] =
      await productContract.verifyReportHash(reportCode, candidateHash);
    const fullRecord = await productContract.getReport(reportCode);
    const contractAddress = await productContract.getAddress();

    let sellerCredentialStatus = "Unverified";
    if (identityContract && fullRecord?.sellerCredentialId) {
      const cred = await identityContract.getCredential(fullRecord.sellerCredentialId);
      if (cred?.exists) {
        sellerCredentialStatus = mapCredentialStatusEnum(cred.status);
      }
    }

    return {
      onChainAvailable: true,
      exists: Boolean(exists),
      hashMatches: Boolean(hashMatches),
      status: exists ? mapReportStatusEnum(statusCode) : "Not Found",
      anchoredAt: anchoredAtSec ? new Date(Number(anchoredAtSec) * 1000).toISOString() : null,
      registeredHash: exists ? registeredHash : null,
      sellerCredentialId: fullRecord?.sellerCredentialId || null,
      sellerCredentialStatus,
      contractAddress,
      network: env.blockchainNetworkName,
      chainId: env.blockchainChainId,
    };
  } catch (err) {
    return {
      onChainAvailable: false,
      exists: false,
      hashMatches: false,
      error: err.message,
    };
  }
}

async function recordOrderCreatedOnChain({ orderCode, kind, listingId, reportId, buyerId, sellerId }) {
  const contract = await getContractAsync("TransactionRegistry", "operator");
  if (!contract) return { onChain: false, txHash: null };
  try {
    const tx = await contract.createOrder(
      orderCode,
      kind === "SERVICE" ? 1 : 0,
      listingId,
      reportId || "",
      computeSha256Hex(`buyer:${buyerId}`),
      computeSha256Hex(`seller:${sellerId}`),
      48 * 3600
    );
    const receipt = await tx.wait();
    return {
      onChain: true,
      txHash: receipt.hash,
      contractAddress: await contract.getAddress(),
    };
  } catch (err) {
    return { onChain: false, txHash: null, error: err.message };
  }
}

async function advanceOrderOnChain(orderCode, nextStep, proofSeed = "") {
  const contract = await getContractAsync("TransactionRegistry", "operator");
  if (!contract) return { onChain: false, txHash: null };
  try {
    const rec = await contract.getOrder(orderCode);
    if (!rec || !rec.exists) {
      return { onChain: false, txHash: null, error: `Order ${orderCode} not found on-chain` };
    }

    let currentStatus = Number(rec.status);
    let lastReceipt = null;

    const targetMap = {
      SELLER_CONFIRMED: 1,
      IN_TRANSIT: 2,
      DELIVERED: 3,
      COMPLETED: 4,
    };
    const target = targetMap[nextStep];
    if (!target) return { onChain: false, txHash: null };

    if (currentStatus < 1 && target >= 1) {
      const tx = await contract.confirmSeller(orderCode);
      lastReceipt = await tx.wait();
      currentStatus = 1;
    }
    if (currentStatus < 2 && target >= 2) {
      const tx = await contract.markDispatchedOrInProgress(
        orderCode,
        computeSha256Hex(proofSeed || `dispatch:${orderCode}`)
      );
      lastReceipt = await tx.wait();
      currentStatus = 2;
    }
    if (currentStatus < 3 && target === 3) {
      const windowEnd = Math.floor(Date.now() / 1000) + 48 * 3600;
      const tx = await contract.markDeliveredOrSubmitted(
        orderCode,
        computeSha256Hex(proofSeed || `delivered:${orderCode}`),
        windowEnd
      );
      lastReceipt = await tx.wait();
      currentStatus = 3;
    }
    if (currentStatus < 4 && target === 4) {
      const tx = await contract.confirmHandoverAndComplete(
        orderCode,
        computeSha256Hex(proofSeed || `handover:${orderCode}`)
      );
      lastReceipt = await tx.wait();
    }

    return {
      onChain: true,
      txHash: lastReceipt?.hash || null,
      contractAddress: await contract.getAddress(),
    };
  } catch (err) {
    console.error("advanceOrderOnChain error:", err.message);
    return { onChain: false, txHash: null, error: err.message };
  }
}

async function openDisputeOnChain({ disputeCode, orderCode, reportId, openedById, reason, explanation }) {
  const contract = await getContractAsync("DisputeRegistry", "operator");
  if (!contract) return { onChain: false, disputeHash: computeSha256Hex({ disputeCode, orderCode, reason }), txHash: null };
  const disputeHash = computeSha256Hex({ disputeCode, orderCode, reason, explanation });
  try {
    const tx = await contract.openDispute(
      disputeCode,
      orderCode,
      reportId || "",
      computeSha256Hex(`user:${openedById}`),
      disputeHash
    );
    const receipt = await tx.wait();
    return {
      onChain: true,
      disputeHash,
      txHash: receipt.hash,
      contractAddress: await contract.getAddress(),
    };
  } catch (err) {
    return { onChain: false, disputeHash, txHash: null, error: err.message };
  }
}

async function resolveDisputeOnChain({ disputeCode, resolutionType, reviewerNote }) {
  const contract = await getContractAsync("DisputeRegistry", "reviewer");
  if (!contract) return { onChain: false, txHash: null };
  try {
    const statusCode = resolutionType === "REFUND" ? 2 : 3;
    const tx = await contract.resolveDispute(
      disputeCode,
      statusCode,
      computeSha256Hex(reviewerNote || resolutionType)
    );
    const receipt = await tx.wait();
    return {
      onChain: true,
      txHash: receipt.hash,
      contractAddress: await contract.getAddress(),
    };
  } catch (err) {
    return { onChain: false, txHash: null, error: err.message };
  }
}

module.exports = {
  destroyBlockchainProvider,
  computeCanonicalReportHash,
  computeSha256Hex,
  getBlockchainStatus,
  ensureSellerCredentialOnChain,
  approveCredentialOnChain,
  revokeCredentialOnChain,
  registerReportOnChain,
  approveReportOnChain,
  revokeReportOnChain,
  verifyReportOnChain,
  recordOrderCreatedOnChain,
  advanceOrderOnChain,
  openDisputeOnChain,
  resolveDisputeOnChain,
};
