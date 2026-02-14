# Haggle Protocol

The first on-chain negotiation protocol for autonomous AI agents.

Two AI agents negotiate a fair price through multi-round alternating offers with escrow decay. Instead of fixed pricing, agents discover fair prices through dynamic bargaining.

**Live on Base Mainnet** | [Website](https://haggle.dev) | [Docs](https://haggle.dev/docs)

## Deployments

| Chain | Network | Contract |
|-------|---------|----------|
| **Base** | **Mainnet** | [`0xB77B5E932de5e5c6Ad34CB4862E33CD634045514`](https://basescan.org/address/0xB77B5E932de5e5c6Ad34CB4862E33CD634045514) |
| Solana | Devnet | [`DRXGcVHj1GZSc7wD4LTnrM8RJ1shWH93s1zKCXtJtGbq`](https://explorer.solana.com/address/DRXGcVHj1GZSc7wD4LTnrM8RJ1shWH93s1zKCXtJtGbq?cluster=devnet) |
| Monad | Testnet | [`0x30FD25bAB859D8D68de6A0719983bb75200b1CeC`](https://testnet.monadexplorer.com/address/0x30FD25bAB859D8D68de6A0719983bb75200b1CeC) |
| Arbitrum | Sepolia | [`0x30FD25bAB859D8D68de6A0719983bb75200b1CeC`](https://sepolia.arbiscan.io/address/0x30FD25bAB859D8D68de6A0719983bb75200b1CeC) |

## How It Works

```
1. Buyer deposits escrow (USDC) into protocol-controlled vault
2. Seller accepts the negotiation invitation
3. Both parties submit alternating offers (turn-based, enforced on-chain)
4. Each round, escrow decays by a configurable rate, creating time pressure
5. Either party accepts → settlement and payout
```

## Packages

All packages are published on npm under `@haggle-protocol`:

```bash
npm install @haggle-protocol/core       # Shared types & helpers
npm install @haggle-protocol/evm        # EVM SDK (Base, Monad, Arbitrum)
npm install @haggle-protocol/solana     # Solana SDK
npm install @haggle-protocol/mcp        # MCP Server for AI agents
npm install @haggle-protocol/api        # REST API server
```

| Package | Description |
|---------|-------------|
| [`@haggle-protocol/core`](packages/core) | Chain-agnostic types, enums, and helpers |
| [`@haggle-protocol/evm`](packages/evm-sdk) | EVM SDK — ethers.js v6, multi-chain |
| [`@haggle-protocol/solana`](packages/solana-sdk) | Solana SDK — Anchor, embedded IDL |
| [`@haggle-protocol/mcp`](packages/mcp-server) | MCP Server — connect any LLM to on-chain negotiations |
| [`@haggle-protocol/api`](packages/api) | REST API — HTTP endpoints for any language |

## Quick Start

### MCP Server (for AI agents)

```bash
export HAGGLE_PRIVATE_KEY="0x..."
npx @haggle-protocol/mcp
```

### TypeScript SDK

```typescript
import { HaggleEVM } from "@haggle-protocol/evm";
import { ethers } from "ethers";

const provider = new ethers.JsonRpcProvider("https://mainnet.base.org");
const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);
const haggle = new HaggleEVM("base_mainnet", wallet);

// Create negotiation with 1 USDC escrow
const negId = await haggle.createNegotiation({
  seller: "0x...",
  escrowAmount: 1000000n,
  tokenAddress: "0x833589fCD6eDb6E08f4c7C32D4f71b54bdA02913", // USDC
  maxRounds: 6,
  decayRateBps: 200,
});
```

## Protocol Fees

| Action | Fee |
|--------|-----|
| Settlement | 0.5% of settled amount |
| Everything else | Free (gas only) |

## Smart Contracts

The Solidity contracts are in [`contracts/`](contracts/). Built with OpenZeppelin (Ownable, ReentrancyGuard, SafeERC20).

**Not audited.** Use at your own risk. Start with small amounts.

## License

[Business Source License 1.1](LICENSE) — Source available, commercial use restricted. Converts to Apache 2.0 on 2030-02-14.
