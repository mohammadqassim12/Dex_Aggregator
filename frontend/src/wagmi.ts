import { connectorsForWallets } from "@rainbow-me/rainbowkit";
import { injectedWallet } from "@rainbow-me/rainbowkit/wallets";
import { createConfig, http } from "wagmi";
import { defineChain } from "viem";
import { AppConfig } from "./config";

const chain = defineChain({
  id: AppConfig.chainId,
  name: "Mainnet Fork",
  nativeCurrency: { name: "Ether", symbol: "ETH", decimals: 18 },
  rpcUrls: { default: { http: [AppConfig.rpcUrl] } },
  blockExplorers: AppConfig.explorerUrl
    ? { default: { name: "Explorer", url: AppConfig.explorerUrl } }
    : undefined,
});

const connectors = connectorsForWallets(
  [{ groupName: "Installed", wallets: [injectedWallet] }],
  { appName: "Aggie", projectId: "local" },
);

export const config = createConfig({
  chains: [chain],
  connectors,
  transports: { [chain.id]: http(AppConfig.rpcUrl) },
});
