# @haggle-protocol/api

REST API server for [Haggle Protocol](https://haggle.dev) — unified HTTP endpoints for managing on-chain negotiations across all supported chains.

## Install

```bash
npm install @haggle-protocol/api
```

## Quick Start

```bash
# Start the server
npx @haggle-protocol/api

# With environment variables
HAGGLE_API_KEY=my-secret \
HAGGLE_PRIVATE_KEY=0xabc... \
HAGGLE_SOLANA_KEYPAIR='[1,2,3,...]' \
npx @haggle-protocol/api
```

The server starts on port 3000 by default.

## Environment Variables

| Variable | Default | Description |
|----------|---------|-------------|
| `PORT` | 3000 | Server port |
| `HAGGLE_API_KEY` | — | API key for `x-api-key` header authentication |
| `HAGGLE_PRIVATE_KEY` | — | EVM wallet private key |
| `HAGGLE_SOLANA_KEYPAIR` | — | Solana keypair as JSON byte array |

## Authentication

Pass your API key via the `x-api-key` header. The `/health` endpoint is public.

```bash
curl -H "x-api-key: my-secret" http://localhost:3000/api/v1/chains
```

## Rate Limiting

100 requests per minute per IP. Returns `429 Too Many Requests` when exceeded.

## Endpoints

| Method | Path | Description |
|--------|------|-------------|
| GET | `/health` | Health check |
| GET | `/api/v1/chains` | List supported chains |
| GET | `/api/v1/config?chain=xxx` | Get protocol config |
| GET | `/api/v1/negotiations/:id?chain=xxx` | Get negotiation by ID |
| POST | `/api/v1/negotiations` | Create a new negotiation |
| POST | `/api/v1/negotiations/:id/offer` | Submit a price offer |
| POST | `/api/v1/negotiations/:id/accept` | Accept the current offer |
| POST | `/api/v1/negotiations/:id/reject` | Reject and refund escrow |
| POST | `/api/v1/negotiations/:id/expire` | Expire a timed-out negotiation |
| POST | `/api/v1/negotiations/:id/accept-invitation` | Join as seller |

## Example

```bash
# Create a negotiation on Monad
curl -X POST http://localhost:3000/api/v1/negotiations \
  -H "Content-Type: application/json" \
  -H "x-api-key: my-secret" \
  -d '{
    "chain": "monad_testnet",
    "seller": "0x1234...",
    "escrow_amount": "5000000",
    "token_address": "0xB77B5E932de5e5c6Ad34CB4862E33CD634045514",
    "max_rounds": 10,
    "decay_rate_bps": 200
  }'

# Submit an offer
curl -X POST http://localhost:3000/api/v1/negotiations/0xabc.../offer?chain=monad_testnet \
  -H "Content-Type: application/json" \
  -H "x-api-key: my-secret" \
  -d '{ "amount": "3000000" }'
```

## Supported Chains

| Chain | Chain ID | Type |
|-------|----------|------|
| Solana | `solana_devnet` | Solana |
| Monad | `monad_testnet` | EVM |
| Base | `base_sepolia` | EVM |
| Arbitrum | `arbitrum_sepolia` | EVM |

All endpoints accept a `chain` parameter to specify the target chain.

## License

BSL 1.1 — see [LICENSE](./LICENSE)
