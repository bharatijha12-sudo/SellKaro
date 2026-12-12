const hre = require("hardhat");
const { deployAndConfigureSellKaro, exportDeploymentArtifacts } = require("./deploy-helpers");

async function main() {
  const network = await hre.ethers.provider.getNetwork();
  const signers = await hre.ethers.getSigners();

  const ownerSigner = signers[0];
  const operatorAddress = process.env.SELLKARO_OPERATOR_ADDRESS || signers[0].address;
  const reviewerAddress =
    process.env.SELLKARO_REVIEWER_ADDRESS || (signers[1] ? signers[1].address : signers[0].address);

  console.log(`Deploying SellKaro registries to "${hre.network.name}" (chainId: ${network.chainId})...`);

  const {
    identityRegistry,
    productRegistry,
    transactionRegistry,
    disputeRegistry,
    roles,
  } = await deployAndConfigureSellKaro({
    ownerSigner,
    operatorAddress,
    reviewerAddress,
  });

  const { manifestPath } = await exportDeploymentArtifacts({
    networkName: hre.network.name,
    chainId: network.chainId,
    roles,
    contracts: {
      IdentityRegistry: identityRegistry,
      ProductRegistry: productRegistry,
      TransactionRegistry: transactionRegistry,
      DisputeRegistry: disputeRegistry,
    },
  });

  console.log("Deployment complete:");
  console.log("  IdentityRegistry   :", identityRegistry.target);
  console.log("  ProductRegistry    :", productRegistry.target);
  console.log("  TransactionRegistry:", transactionRegistry.target);
  console.log("  DisputeRegistry    :", disputeRegistry.target);
  console.log("  Roles              :", JSON.stringify(roles));
  console.log("  Manifest exported  :", manifestPath);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
