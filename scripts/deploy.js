import { writeFileSync } from "node:fs";
import { network } from "hardhat";
import { DEPLOYMENT_FILE, MAINNET } from "./addresses.js";

const { ethers } = await network.getOrCreate();
const aggregator = await ethers.deployContract("DEXAggregator", [
  MAINNET.uniswapQuoter,
  MAINNET.sushiswapFactory,
  MAINNET.weth,
  MAINNET.usdc,
  MAINNET.uniswapRouter,
  MAINNET.sushiswapRouter,
]);
await aggregator.waitForDeployment();

writeFileSync(
  DEPLOYMENT_FILE,
  JSON.stringify({ dexAggregator: aggregator.target }, null, 2),
);
console.log("DEXAggregator deployed to:", aggregator.target);
