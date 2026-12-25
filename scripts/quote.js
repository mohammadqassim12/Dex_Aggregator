import { readFileSync } from "node:fs";
import { network } from "hardhat";
import { DEPLOYMENT_FILE, MAINNET } from "./addresses.js";

const SLIPPAGE_BPS = 50;

const { ethers } = await network.getOrCreate();
const { dexAggregator } = JSON.parse(readFileSync(DEPLOYMENT_FILE, "utf8"));
const aggregator = await ethers.getContractAt("DEXAggregator", dexAggregator);

async function printQuote(label, tokenIn, tokenOut, amountIn, decimalsOut) {
  const best = await aggregator.getBestQuoteWithSplit.staticCall(
    amountIn,
    tokenIn,
    tokenOut,
    SLIPPAGE_BPS,
  );
  console.log(`\n${label}`);
  console.log(`  Route:   ${best.dex}`);
  console.log(`  Output:  ${ethers.formatUnits(best.bestAmountOut, decimalsOut)}`);
  console.log(`  Minimum: ${ethers.formatUnits(best.minAmountOut, decimalsOut)}`);
}

await printQuote("1 WETH to USDC", MAINNET.weth, MAINNET.usdc, ethers.parseUnits("1", 18), 6);
await printQuote("1000 USDC to WETH", MAINNET.usdc, MAINNET.weth, ethers.parseUnits("1000", 6), 18);
