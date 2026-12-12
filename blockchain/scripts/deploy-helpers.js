const fs = require("fs");
const path = require("path");
const hre = require("hardhat");

/**
 * Deploys all four SellKaro registries and wires roles and cross-contract permissions.
 */
async function deployAndConfigureSellKaro({
  ownerSigner,
  operatorAddress,
  reviewerAddress,
} = {}) {
  const signers = await hre.ethers.getSigners();
  const owner = ownerSigner || signers[0];
  const operator = operatorAddress || signers[0].address;
  const reviewer = reviewerAddress || (signers[1] ? signers[1].address : signers[0].address);

  const IdentityRegistry = await hre.ethers.getContractFactory("IdentityRegistry", owner);
  const identityRegistry = await IdentityRegistry.deploy(owner.address);
  await identityRegistry.waitForDeployment();

  const ProductRegistry = await hre.ethers.getContractFactory("ProductRegistry", owner);
  const productRegistry = await ProductRegistry.deploy(owner.address, identityRegistry.target);
  await productRegistry.waitForDeployment();

  const TransactionRegistry = await hre.ethers.getContractFactory("TransactionRegistry", owner);
  const transactionRegistry = await TransactionRegistry.deploy(owner.address);
  await transactionRegistry.waitForDeployment();

  const DisputeRegistry = await hre.ethers.getContractFactory("DisputeRegistry", owner);
  const disputeRegistry = await DisputeRegistry.deploy(owner.address, transactionRegistry.target);
  await disputeRegistry.waitForDeployment();

  const contracts = [identityRegistry, productRegistry, transactionRegistry, disputeRegistry];
  for (const contract of contracts) {
    await (await contract.connect(owner).setOperator(operator, true)).wait();
    await (await contract.connect(owner).setReviewer(reviewer, true)).wait();
  }

  await (await transactionRegistry.connect(owner).setDisputeRegistry(disputeRegistry.target)).wait();

  return {
    identityRegistry,
    productRegistry,
    transactionRegistry,
    disputeRegistry,
    roles: {
      owner: owner.address,
      operator,
      reviewer,
    },
  };
}

/**
 * Exports compiled ABIs and network deployment addresses into blockchain/deployments/
 * so the backend can import them without modifying blockchain source code.
 */
async function exportDeploymentArtifacts({
  networkName,
  chainId,
  roles,
  contracts,
}) {
  const deploymentsDir = path.join(__dirname, "..", "deployments");
  const abiDir = path.join(deploymentsDir, "abi");
  fs.mkdirSync(abiDir, { recursive: true });

  const contractEntries = {};
  for (const [name, instance] of Object.entries(contracts)) {
    const artifact = await hre.artifacts.readArtifact(name);
    const abiPath = path.join(abiDir, `${name}.json`);
    fs.writeFileSync(abiPath, JSON.stringify(artifact.abi, null, 2));

    contractEntries[name] = {
      address: instance.target,
      abiPath: `deployments/abi/${name}.json`,
      abi: artifact.abi,
    };
  }

  const manifest = {
    network: networkName,
    chainId: Number(chainId),
    deployedAt: new Date().toISOString(),
    roles,
    contracts: contractEntries,
  };

  const manifestPath = path.join(deploymentsDir, `${networkName}.json`);
  fs.writeFileSync(manifestPath, JSON.stringify(manifest, null, 2));

  return { manifestPath, abiDir, manifest };
}

module.exports = {
  deployAndConfigureSellKaro,
  exportDeploymentArtifacts,
};
