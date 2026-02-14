import type { ChainConfig, ChainId, ChainType } from "@haggle-protocol/core";

export { ChainConfig, ChainId, ChainType };

export const CHAINS: Record<string, ChainConfig> = {
  monad_testnet: {
    type: "evm",
    rpc: "https://monad-testnet.drpc.org",
    contractAddress: "0x30FD25bAB859D8D68de6A0719983bb75200b1CeC",
    mockToken: "0xB77B5E932de5e5c6Ad34CB4862E33CD634045514",
    name: "Monad Testnet",
    explorer: "https://testnet.monadexplorer.com",
  },
  base_sepolia: {
    type: "evm",
    rpc: "https://sepolia.base.org",
    contractAddress: "0x30FD25bAB859D8D68de6A0719983bb75200b1CeC",
    mockToken: "0xB77B5E932de5e5c6Ad34CB4862E33CD634045514",
    name: "Base Sepolia",
    explorer: "https://sepolia.basescan.org",
  },
  base_mainnet: {
    type: "evm",
    rpc: "https://mainnet.base.org",
    contractAddress: "0xB77B5E932de5e5c6Ad34CB4862E33CD634045514",
    name: "Base Mainnet",
    explorer: "https://basescan.org",
  },
  arbitrum_sepolia: {
    type: "evm",
    rpc: "https://sepolia-rollup.arbitrum.io/rpc",
    contractAddress: "0x30FD25bAB859D8D68de6A0719983bb75200b1CeC",
    mockToken: "0xB77B5E932de5e5c6Ad34CB4862E33CD634045514",
    name: "Arbitrum Sepolia",
    explorer: "https://sepolia.arbiscan.io",
  },
  solana_devnet: {
    type: "solana",
    rpc: "https://api.devnet.solana.com",
    contractAddress: "DRXGcVHj1GZSc7wD4LTnrM8RJ1shWH93s1zKCXtJtGbq",
    name: "Solana Devnet",
    explorer: "https://solscan.io",
  },
  solana_mainnet: {
    type: "solana",
    rpc: "https://api.mainnet-beta.solana.com",
    contractAddress: "DRXGcVHj1GZSc7wD4LTnrM8RJ1shWH93s1zKCXtJtGbq",
    name: "Solana Mainnet",
    explorer: "https://solscan.io",
  },
};

export function isEVM(chain: string): boolean {
  return CHAINS[chain]?.type === "evm";
}

export function getChainConfig(chain: string): ChainConfig {
  const config = CHAINS[chain];
  if (!config) throw new Error(`Unknown chain: ${chain}. Available: ${Object.keys(CHAINS).join(", ")}`);
  return config;
}
