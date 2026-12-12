const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

/**
 * Seeds sample records matching SellKaro frontend demo IDs onto a deployed local network.
 * Run after deploy-local.js against the same running Hardhat node.
 */
async function main() {
  const manifestPath = path.join(__dirname, "..", "deployments", `${hre.network.name}.json`);
  if (!fs.existsSync(manifestPath)) {
    throw new Error(`Deployment manifest not found at ${manifestPath}. Run deploy-local.js first.`);
  }

  const manifest = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  const signers = await hre.ethers.getSigners();
  const operator = signers[0];

  const identity = await hre.ethers.getContractAt(
    "IdentityRegistry",
    manifest.contracts.IdentityRegistry.address,
    operator
  );
  const product = await hre.ethers.getContractAt(
    "ProductRegistry",
    manifest.contracts.ProductRegistry.address,
    operator
  );
  const txRegistry = await hre.ethers.getContractAt(
    "TransactionRegistry",
    manifest.contracts.TransactionRegistry.address,
    operator
  );
  const disputeRegistry = await hre.ethers.getContractAt(
    "DisputeRegistry",
    manifest.contracts.DisputeRegistry.address,
    operator
  );

  const latestBlock = await hre.ethers.provider.getBlock("latest");
  const expiry = Number(latestBlock.timestamp) + 365 * 24 * 60 * 60;

  await (
    await identity.registerCredential(
      "SK-ID-2204",
      hre.ethers.keccak256(hre.ethers.toUtf8Bytes("demo:SK-ID-2204")),
      expiry,
      true
    )
  ).wait();

  await (
    await identity.registerCredential(
      "SK-ID-2891",
      hre.ethers.keccak256(hre.ethers.toUtf8Bytes("demo:SK-ID-2891")),
      expiry,
      false
    )
  ).wait();

  await (
    await product.registerReport(
      "SK-R-9042",
      "SK-P-1042",
      "SK-ID-2204",
      "v1.0",
      hre.ethers.sha256(hre.ethers.toUtf8Bytes("demo-report-SK-R-9042")),
      false
    )
  ).wait();

  const buyerHash = hre.ethers.keccak256(hre.ethers.toUtf8Bytes("usr-buyer-01"));
  const sellerHash = hre.ethers.keccak256(hre.ethers.toUtf8Bytes("usr-seller-01"));

  await (
    await txRegistry.createOrder(
      "SK-ORD-4401",
      0,
      "SK-P-1042",
      "SK-R-9042",
      buyerHash,
      sellerHash,
      48 * 3600
    )
  ).wait();
  await (await txRegistry.confirmSeller("SK-ORD-4401")).wait();
  await (
    await txRegistry.markDispatchedOrInProgress(
      "SK-ORD-4401",
      hre.ethers.sha256(hre.ethers.toUtf8Bytes("courier-560038"))
    )
  ).wait();

  await (
    await txRegistry.createOrder(
      "SK-ORD-4388",
      0,
      "SK-P-1055",
      "SK-R-9042",
      buyerHash,
      sellerHash,
      48 * 3600
    )
  ).wait();

  await (
    await disputeRegistry.openDispute(
      "SK-DSP-301",
      "SK-ORD-4388",
      "SK-R-9042",
      buyerHash,
      hre.ethers.sha256(hre.ethers.toUtf8Bytes("demo-dispute-SK-DSP-301"))
    )
  ).wait();

  console.log(`Seeded SellKaro demo records on "${hre.network.name}" successfully.`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
