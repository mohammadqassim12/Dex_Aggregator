import { writeFileSync } from "node:fs";
import { network } from "hardhat";
import { deployDemo } from "./demo-pools.js";

const { ethers } = await network.getOrCreate();
const [, trader] = await ethers.getSigners();
const { weth, usdc, aggregator } = await deployDemo(ethers);

await (await weth.transfer(trader.address, ethers.parseUnits("250", 18))).wait();
await (await usdc.transfer(trader.address, ethers.parseUnits("500000", 6))).wait();

const settings = {
  VITE_CHAIN_ID: 31337,
  VITE_RPC_URL: "http://127.0.0.1:8545",
  VITE_AGGREGATOR_ADDRESS: aggregator.target,
  VITE_WETH_ADDRESS: weth.target,
  VITE_USDC_ADDRESS: usdc.target,
};
writeFileSync(
  new URL("../frontend/.env.local", import.meta.url),
  Object.entries(settings)
    .map(([name, value]) => `${name}=${value}\n`)
    .join(""),
);

console.log(`Aggregator: ${aggregator.target}`);
console.log("Saved the addresses to frontend/.env.local");
console.log(`Import account #1 (${trader.address}) into your wallet to trade`);
