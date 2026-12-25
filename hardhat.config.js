import "dotenv/config";
import { defineConfig } from "hardhat/config";
import hardhatToolbox from "@nomicfoundation/hardhat-toolbox-mocha-ethers";

const { NETWORK_URL, PRIVATE_KEY } = process.env;

export default defineConfig({
  plugins: [hardhatToolbox],
  solidity: {
    version: "0.8.28",
    settings: { optimizer: { enabled: true, runs: 200 }, viaIR: true },
  },
  networks: {
    ...(NETWORK_URL && PRIVATE_KEY
      ? {
          fork: {
            type: "http",
            url: NETWORK_URL,
            accounts: [PRIVATE_KEY],
            timeout: 200_000,
          },
        }
      : {}),
  },
});
