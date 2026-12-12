require("@nomicfoundation/hardhat-toolbox");

const amoyAccounts = process.env.DEPLOYER_PRIVATE_KEY
  ? [process.env.DEPLOYER_PRIVATE_KEY]
  : [];

/** @type import('hardhat/config').HardhatUserConfig */
module.exports = {
  solidity: "0.8.28",
  networks: {
    hardhat: {
      chainId: 31337,
    },
    localhost: {
      url: "http://127.0.0.1:8545",
      chainId: 31337,
    },
    ...(process.env.POLYGON_AMOY_RPC_URL
      ? {
          amoy: {
            url: process.env.POLYGON_AMOY_RPC_URL,
            chainId: 80002,
            accounts: amoyAccounts,
          },
        }
      : {}),
  },
};
