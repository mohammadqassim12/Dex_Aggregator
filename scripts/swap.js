import { readFileSync } from "node:fs";
import { network } from "hardhat";
import { DEPLOYMENT_FILE, MAINNET } from "./addresses.js";

const SLIPPAGE_BPS = 50;
const DEADLINE_SECONDS = 300;
const TOKEN_ABI = [
  "function approve(address spender, uint256 amount) returns (bool)",
  "function balanceOf(address account) view returns (uint256)",
  "function deposit() payable",
];

const { ethers } = await network.getOrCreate();
const [trader] = await ethers.getSigners();
const { dexAggregator } = JSON.parse(readFileSync(DEPLOYMENT_FILE, "utf8"));
const aggregator = await ethers.getContractAt("DEXAggregator", dexAggregator);
const weth = new ethers.Contract(MAINNET.weth, TOKEN_ABI, trader);
const usdc = new ethers.Contract(MAINNET.usdc, TOKEN_ABI, trader);

async function printBalances(label) {
  console.log(
    `${label}: ${ethers.formatUnits(await weth.balanceOf(trader.address), 18)} WETH, ` +
      `${ethers.formatUnits(await usdc.balanceOf(trader.address), 6)} USDC`,
  );
}

async function swap(tokenIn, tokenOut, amountIn) {
  const best = await aggregator.getBestQuoteWithSplit.staticCall(
    amountIn,
    tokenIn.target,
    tokenOut.target,
    SLIPPAGE_BPS,
  );
  await (await tokenIn.approve(dexAggregator, amountIn)).wait();
  const { timestamp } = await ethers.provider.getBlock("latest");
  const transaction = await aggregator.executeSwap(
    amountIn,
    tokenIn.target,
    tokenOut.target,
    best.uniFeeUsed,
    best.splitPercentToUni,
    best.minAmountOut,
    timestamp + DEADLINE_SECONDS,
  );
  await transaction.wait();
  console.log(best.dex);
}

const wethAmount = ethers.parseUnits("1", 18);
if ((await weth.balanceOf(trader.address)) < wethAmount) {
  await (await weth.deposit({ value: wethAmount })).wait();
}

await printBalances("Start");
await swap(weth, usdc, wethAmount);
await printBalances("After WETH to USDC");
await swap(usdc, weth, ethers.parseUnits("1000", 6));
await printBalances("After USDC to WETH");
