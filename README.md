# DEX Aggregator

Swaps WETH and USDC across Uniswap V3 and Sushiswap, splitting the order between them when that gives a better total. A Solidity contract does the quoting and the swap, and a React app ("Aggie") puts a wallet interface on top.

![Quote for 200 WETH, split 70% Uniswap and 30% Sushiswap](docs/screenshots/quote.png)

## Why split an order

A large trade moves the price of the pool it goes through. Sending all of it to the pool with the best headline price means the last part of the order gets a much worse rate. Splitting it keeps both pools closer to their starting price.

In the demo pools, 200 WETH returns more USDC as a 70/30 split than through either pool alone, and one of the tests checks exactly that. For small orders the contract can still pick a single pool.

## Try it locally

You need Node.js 22 or newer and a browser wallet such as MetaMask. The demo runs on a local chain with mock pools, so it needs no real funds or API keys.

```bash
npm install
npm --prefix frontend install
npm run node                    # terminal 1: local chain
npm run demo:deploy             # terminal 2: pools, contract, frontend settings
npm --prefix frontend run dev   # terminal 2: http://localhost:5173
```

The chain prints its test accounts. Import account #1 into your wallet, which the demo funds with 250 WETH and 500,000 USDC, and add a network with the RPC URL `http://127.0.0.1:8545` and chain ID `31337`. Those keys are public, so never send real funds to them.

![The same swap after it completed, with the transaction hash](docs/screenshots/swap-complete.png)

## How it works

1. **Quote.** `getBestQuoteWithSplit` finds the best Uniswap fee tier (0.05%, 0.3% or 1%), then compares every split from 0% to 100% in steps of 10. It returns the output, the split, and the minimum allowed by your slippage setting.
2. **Approve.** The app asks for an allowance for the exact amount, only if the current one is too low.
3. **Swap.** `executeSwap` pulls the tokens, trades on both exchanges and sends the total back in one transaction. If either trade fails, the total is under your minimum or the deadline has passed, all of it reverts and you keep your tokens.

```
contracts/DEXAggregator.sol   quoting and swapping
contracts/interfaces/         the Uniswap and Sushiswap functions it calls
contracts/mocks/              tokens and pools for tests and the demo
scripts/                      deploy, quote and swap
test/                         contract tests
frontend/                     React, Vite, wagmi and RainbowKit
docs/presentation.pptx        course presentation
```

## Tests

```bash
npm test
```

They cover split and single-pool routing, both directions, exact payouts, the slippage limit, a failing pool and expired deadlines.

## Run it against a mainnet fork

Copy `.env.example` to `.env`, set `NETWORK_URL` to a mainnet fork (we used [BuildBear](https://www.buildbear.io)) and `PRIVATE_KEY` to a throwaway key funded on it. Then:

```bash
npm run deploy
npm run quote
npm run swap
```

For the app, create `frontend/.env.local`:

| Setting | Needed? | What it is |
| --- | --- | --- |
| `VITE_AGGREGATOR_ADDRESS` | Yes | Address that `npm run deploy` printed |
| `VITE_RPC_URL` | Yes | The same address as `NETWORK_URL` |
| `VITE_CHAIN_ID` | Yes | Chain ID of the fork |
| `VITE_EXPLORER_URL` | No | Block explorer that wallets can show for the chain |
| `VITE_WETH_ADDRESS`, `VITE_USDC_ADDRESS` | No | Mainnet tokens by default |

Git ignores both files. Never use a key that holds real funds.

## Limits

The contract has not been audited and should not hold real funds. It handles one token pair and two exchanges, and quoting costs too much gas to call from another contract.

## Credits

Built for CSCD71, Blockchain Technology and Smart Contracts, at the University of Toronto Scarborough (2025), by [Mohammad Al-Qasem](https://github.com/mohammadqassim12), [Danny Yang](https://github.com/TheDanDan) and [Ankhjargal Ankhbayar](https://github.com/ankhaa14).
