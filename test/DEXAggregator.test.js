import { expect } from "chai";
import { network } from "hardhat";
import { deployDemo } from "../scripts/demo-pools.js";

const SLIPPAGE_BPS = 50n;
const { ethers } = await network.create();

describe("DEXAggregator", () => {
  const large = ethers.parseUnits("200", 18);
  let weth, usdc, uniswap, sushiswap, aggregator, trader, deadline;

  const quote = (amount, tokenIn = weth, tokenOut = usdc) =>
    aggregator.getBestQuoteWithSplit.staticCall(
      amount,
      tokenIn.target,
      tokenOut.target,
      SLIPPAGE_BPS,
    );

  const swap = (amount, best, overrides = {}) =>
    aggregator
      .connect(trader)
      .executeSwap(
        amount,
        weth.target,
        usdc.target,
        best.uniFeeUsed,
        best.splitPercentToUni,
        overrides.minimum ?? best.minAmountOut,
        overrides.deadline ?? deadline,
      );

  beforeEach(async () => {
    ({ weth, usdc, uniswap, sushiswap, aggregator } = await deployDemo(ethers));
    [, trader] = await ethers.getSigners();
    await weth.transfer(trader.address, large);
    await weth.connect(trader).approve(aggregator.target, large);
    const block = await ethers.provider.getBlock("latest");
    deadline = block.timestamp + 600;
  });

  it("splits a large order and beats either pool alone", async () => {
    const best = await quote(large);
    const uniswapOnly = await aggregator.getQuoteUniswapV3.staticCall(
      large, weth.target, usdc.target, best.uniFeeUsed,
    );
    const sushiswapOnly = await aggregator.getQuoteSushiswap(
      large, weth.target, usdc.target,
    );
    expect(best.splitPercentToUni).to.be.greaterThan(0n).and.lessThan(100n);
    expect(best.bestAmountOut).to.be.greaterThan(uniswapOnly);
    expect(best.bestAmountOut).to.be.greaterThan(sushiswapOnly);
  });

  it("sends the whole order to one pool when splitting does not help", async () => {
    await usdc.mint(sushiswap.target, ethers.parseUnits("4000000", 6));
    const best = await quote(ethers.parseUnits("1", 18));
    expect(best.splitPercentToUni).to.equal(0n);
  });

  it("quotes the opposite direction", async () => {
    const best = await quote(ethers.parseUnits("3000", 6), usdc, weth);
    expect(best.bestAmountOut)
      .to.be.greaterThan(ethers.parseUnits("0.98", 18))
      .and.lessThan(ethers.parseUnits("1.01", 18));
  });

  it("pays the trader what was quoted and keeps nothing", async () => {
    const best = await quote(large);
    await (await swap(large, best)).wait();
    expect(await usdc.balanceOf(trader.address)).to.equal(best.bestAmountOut);
    expect(await weth.balanceOf(trader.address)).to.equal(0n);
    expect(await weth.balanceOf(aggregator.target)).to.equal(0n);
    expect(await usdc.balanceOf(aggregator.target)).to.equal(0n);
  });

  it("reverts when the price moved beyond the slippage limit", async () => {
    const best = await quote(large);
    await weth.mint(sushiswap.target, ethers.parseUnits("500", 18));
    await expect(swap(large, best)).to.be.revertedWith("Slippage exceeded");
    expect(await weth.balanceOf(trader.address)).to.equal(large);
  });

  it("returns the tokens when one side of the split fails", async () => {
    const best = await quote(large);
    await uniswap.setPaused(true);
    await expect(swap(large, best, { minimum: 0n })).to.be.revertedWith(
      "Pool paused",
    );
    expect(await weth.balanceOf(trader.address)).to.equal(large);
  });

  it("rejects an expired deadline", async () => {
    const best = await quote(large);
    await expect(swap(large, best, { deadline: 1 })).to.be.revertedWith(
      "Deadline expired",
    );
  });
});
