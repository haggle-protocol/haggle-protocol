# @haggle-protocol/solana

TypeScript SDK for interacting with the Haggle Protocol on Solana. Built on Anchor 0.30+.

## Install

```bash
npm install @haggle-protocol/solana
```

**Peer dependencies:**

```bash
npm install @coral-xyz/anchor @solana/web3.js @solana/spl-token
```

## Quick Start

```typescript
import { HaggleSDK } from "@haggle-protocol/solana";
import { Connection, Keypair } from "@solana/web3.js";
import { AnchorProvider, Wallet } from "@coral-xyz/anchor";

const connection = new Connection("https://api.devnet.solana.com");
const wallet = new Wallet(Keypair.fromSecretKey(/* ... */));
const provider = new AnchorProvider(connection, wallet);
const sdk = new HaggleSDK({ connection, wallet });

// Read protocol config
const config = await sdk.fetchConfig();
console.log("Fee rate:", config.protocolFeeBps, "bps");

// Read a negotiation
const negotiation = await sdk.fetchNegotiation(negotiationPda);
console.log("Status:", sdk.getStatus(negotiation));
```

## API

### Constructor

```typescript
new HaggleSDK({
  connection: Connection,
  wallet: anchor.Wallet,
  programId?: PublicKey  // default: DRXGcVHj1GZSc7wD4LTnrM8RJ1shWH93s1zKCXtJtGbq
})
```

### Write Operations

| Method | Description |
|--------|-------------|
| `createNegotiation(seller, sessionId, tokenMint, buyerTokenAccount, params)` | Create a new negotiation with escrow |
| `acceptInvitation(negotiationPda)` | Join as seller |
| `submitOffer(negotiationPda, amount, metadata?)` | Submit a price offer |
| `acceptOffer(negotiationPda, sellerTokenAccount, treasuryTokenAccount, buyerTokenAccount)` | Accept and settle |
| `rejectNegotiation(negotiationPda, buyerTokenAccount)` | Reject and refund |
| `expireNegotiation(negotiationPda, buyerTokenAccount)` | Expire a timed-out negotiation |
| `closeNegotiation(negotiationPda)` | Close a settled/terminated negotiation |

### Read Operations

| Method | Description |
|--------|-------------|
| `fetchNegotiation(pda)` | Get negotiation details |
| `fetchConfig()` | Get protocol configuration |
| `findNegotiationsByBuyer(buyer)` | Find all negotiations by buyer |
| `findNegotiationsBySeller(seller)` | Find all negotiations by seller |

### PDA Derivation

```typescript
import { findConfigPda, findNegotiationPda, findVaultPda } from "@haggle-protocol/solana";

const [configPda] = findConfigPda();
const [negotiationPda] = findNegotiationPda(buyer, seller, sessionId);
const [vaultPda] = findVaultPda(negotiationPda);
```

### Utilities

```typescript
import { createServiceHash, createMetadata, decodeMetadata } from "@haggle-protocol/solana";

const hash = createServiceHash("data-analytics");
const meta = createMetadata("additional info");
const decoded = decodeMetadata(meta);
```

## Deployment

| Network | Program ID |
|---------|-----------|
| Devnet | `DRXGcVHj1GZSc7wD4LTnrM8RJ1shWH93s1zKCXtJtGbq` |

## License

BSL-1.1
