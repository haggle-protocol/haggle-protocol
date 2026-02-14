import { ChainConfig } from "./types";

export const CHAINS: Record<string, ChainConfig> = {
  monad_testnet: {
    rpc: "https://monad-testnet.drpc.org",
    contractAddress: "0x30FD25bAB859D8D68de6A0719983bb75200b1CeC",
    mockToken: "0xB77B5E932de5e5c6Ad34CB4862E33CD634045514",
    chainId: 10143,
    explorer: "https://testnet.monadexplorer.com",
    name: "Monad Testnet",
  },
  base_sepolia: {
    rpc: "https://sepolia.base.org",
    contractAddress: "0x30FD25bAB859D8D68de6A0719983bb75200b1CeC",
    mockToken: "0xB77B5E932de5e5c6Ad34CB4862E33CD634045514",
    chainId: 84532,
    explorer: "https://sepolia.basescan.org",
    name: "Base Sepolia",
  },
  base_mainnet: {
    rpc: "https://mainnet.base.org",
    contractAddress: "0xB77B5E932de5e5c6Ad34CB4862E33CD634045514",
    chainId: 8453,
    explorer: "https://basescan.org",
    name: "Base Mainnet",
  },
  arbitrum_sepolia: {
    rpc: "https://sepolia-rollup.arbitrum.io/rpc",
    contractAddress: "0x30FD25bAB859D8D68de6A0719983bb75200b1CeC",
    mockToken: "0xB77B5E932de5e5c6Ad34CB4862E33CD634045514",
    chainId: 421614,
    explorer: "https://sepolia.arbiscan.io",
    name: "Arbitrum Sepolia",
  },
};
