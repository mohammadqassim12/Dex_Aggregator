const WETH = (amount) => BigInt(amount) * 10n ** 18n;
const USDC = (amount) => BigInt(amount) * 10n ** 6n;

const UNISWAP_POOLS = [
  { fee: 500, weth: WETH(4000), usdc: USDC(12_000_000) },
  { fee: 3000, weth: WETH(2500), usdc: USDC(7_500_000) },
  { fee: 10000, weth: WETH(200), usdc: USDC(600_000) },
];
const SUSHISWAP_POOL = { weth: WETH(1500), usdc: USDC(4_510_000) };

export async function deployDemo(ethers) {
  const [owner] = await ethers.getSigners();
  const deploy = async (name, ...args) => {
    const contract = await ethers.deployContract(name, args);
    await contract.waitForDeployment();
    return contract;
  };
  const send = async (transaction) => (await transaction).wait();

  const weth = await deploy("MockERC20", "Wrapped Ether", "WETH", 18);
  const usdc = await deploy("MockERC20", "USD Coin", "USDC", 6);
  const uniswap = await deploy("MockUniswapV3");
  const sushiswap = await deploy("MockSushiswap", weth.target, usdc.target);
  const aggregator = await deploy(
    "DEXAggregator",
    uniswap.target,
    sushiswap.target,
    weth.target,
    usdc.target,
    uniswap.target,
    sushiswap.target,
  );

  await send(weth.mint(owner.address, WETH(100_000)));
  await send(usdc.mint(owner.address, USDC(100_000_000)));
  await send(weth.approve(uniswap.target, ethers.MaxUint256));
  await send(usdc.approve(uniswap.target, ethers.MaxUint256));
  for (const pool of UNISWAP_POOLS) {
    await send(uniswap.addLiquidity(pool.fee, weth.target, pool.weth));
    await send(uniswap.addLiquidity(pool.fee, usdc.target, pool.usdc));
  }
  await send(weth.transfer(sushiswap.target, SUSHISWAP_POOL.weth));
  await send(usdc.transfer(sushiswap.target, SUSHISWAP_POOL.usdc));

  return { weth, usdc, uniswap, sushiswap, aggregator };
}
