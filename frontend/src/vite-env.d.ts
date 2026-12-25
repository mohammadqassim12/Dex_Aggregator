/// <reference types="vite/client" />

type Address = `0x${string}`;

interface ImportMetaEnv {
  readonly VITE_AGGREGATOR_ADDRESS: Address;
  readonly VITE_CHAIN_ID?: string;
  readonly VITE_EXPLORER_URL?: string;
  readonly VITE_RPC_URL?: string;
  readonly VITE_USDC_ADDRESS?: Address;
  readonly VITE_WETH_ADDRESS?: Address;
}
