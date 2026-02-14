# @haggle-protocol/core

Shared types, constants, and helpers for the Haggle Protocol ecosystem.

## Install

```bash
npm install @haggle-protocol/core
```

## Usage

```typescript
import {
  NegotiationStatus,
  OfferSide,
  ChainId,
  calculateDecayBps,
  calculateProtocolFeeBps,
} from "@haggle-protocol/core";

// Check negotiation status
if (status === NegotiationStatus.Settled) {
  console.log("Deal closed!");
}

// Calculate escrow decay (BigInt-safe)
const decay = calculateDecayBps(effectiveEscrow, 200); // 2% decay
```

## Exports

### Enums

| Enum | Values |
|------|--------|
| `NegotiationStatus` | Created, Proposed, Countered, Accepted, Settled, Expired, Rejected |
| `OfferSide` | Buyer (0), Seller (1) |

### Types

| Type | Description |
|------|-------------|
| `ChainType` | `"evm" \| "solana"` |
| `ChainId` | `monad_testnet \| base_sepolia \| arbitrum_sepolia \| solana_devnet \| solana_mainnet` |
| `NegotiationData` | Full on-chain negotiation state |
| `ProtocolConfigData` | Protocol configuration (treasury, fees, etc.) |
| `NegotiationParamsBase` | Parameters for creating a negotiation |
| `ChainConfig` | Chain connection config (rpc, explorer, contract address) |

### Constants

| Constant | Value |
|----------|-------|
| `DEFAULT_MAX_ROUNDS` | 10 |
| `DEFAULT_DECAY_RATE_BPS` | 200 (2%) |
| `DEFAULT_RESPONSE_WINDOW` | 300s |
| `DEFAULT_GLOBAL_DEADLINE` | 1800s |
| `DEFAULT_PROTOCOL_FEE_BPS` | 250 (2.5%) |
| `BPS_DIVISOR` | 10000 |
| `STATUS_LABELS` | Status enum → string mapping |
| `TERMINAL_STATUSES` | [Settled, Expired, Rejected] |

### Helpers

```typescript
calculateDecayBps(effectiveEscrow: string, decayRateBps: number): string
calculateMinOfferBps(effectiveEscrow: string, minOfferBps: number): string
calculateProtocolFeeBps(amount: string, feeBps: number): string
```

All calculations use string-based BigInt arithmetic for precision.

## License

BSL-1.1
