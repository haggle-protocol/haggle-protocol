export const HAGGLE_IDL = {
  "address": "DRXGcVHj1GZSc7wD4LTnrM8RJ1shWH93s1zKCXtJtGbq",
  "metadata": {
    "name": "haggle",
    "version": "0.1.0",
    "spec": "0.1.0",
    "description": "Haggle Protocol - On-chain negotiation for AI agents"
  },
  "instructions": [
    {
      "name": "accept_invitation",
      "discriminator": [114, 70, 62, 248, 204, 49, 98, 239],
      "accounts": [
        { "name": "seller", "signer": true },
        {
          "name": "negotiation", "writable": true,
          "pda": {
            "seeds": [
              { "kind": "const", "value": [110, 101, 103, 111, 116, 105, 97, 116, 105, 111, 110] },
              { "kind": "account", "path": "negotiation.buyer", "account": "NegotiationState" },
              { "kind": "account", "path": "seller" },
              { "kind": "account", "path": "negotiation.session_id", "account": "NegotiationState" }
            ]
          }
        }
      ],
      "args": []
    },
    {
      "name": "accept_offer",
      "discriminator": [227, 82, 234, 131, 1, 18, 48, 2],
      "accounts": [
        { "name": "acceptor", "signer": true },
        {
          "name": "negotiation", "writable": true,
          "pda": {
            "seeds": [
              { "kind": "const", "value": [110, 101, 103, 111, 116, 105, 97, 116, 105, 111, 110] },
              { "kind": "account", "path": "negotiation.buyer", "account": "NegotiationState" },
              { "kind": "account", "path": "negotiation.seller", "account": "NegotiationState" },
              { "kind": "account", "path": "negotiation.session_id", "account": "NegotiationState" }
            ]
          }
        },
        {
          "name": "escrow_vault", "writable": true,
          "pda": { "seeds": [{ "kind": "const", "value": [118, 97, 117, 108, 116] }, { "kind": "account", "path": "negotiation" }] }
        },
        { "name": "seller_token_account", "writable": true },
        { "name": "treasury_token_account", "writable": true },
        { "name": "buyer_token_account", "writable": true },
        {
          "name": "config", "writable": true,
          "pda": { "seeds": [{ "kind": "const", "value": [99, 111, 110, 102, 105, 103] }] }
        },
        { "name": "token_program", "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA" }
      ],
      "args": []
    },
    {
      "name": "close_negotiation",
      "discriminator": [18, 230, 132, 102, 28, 80, 105, 179],
      "accounts": [
        { "name": "creator", "writable": true, "signer": true },
        {
          "name": "negotiation", "writable": true,
          "pda": {
            "seeds": [
              { "kind": "const", "value": [110, 101, 103, 111, 116, 105, 97, 116, 105, 111, 110] },
              { "kind": "account", "path": "negotiation.buyer", "account": "NegotiationState" },
              { "kind": "account", "path": "negotiation.seller", "account": "NegotiationState" },
              { "kind": "account", "path": "negotiation.session_id", "account": "NegotiationState" }
            ]
          }
        },
        {
          "name": "escrow_vault", "writable": true,
          "pda": { "seeds": [{ "kind": "const", "value": [118, 97, 117, 108, 116] }, { "kind": "account", "path": "negotiation" }] }
        },
        { "name": "token_program", "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA" }
      ],
      "args": []
    },
    {
      "name": "create_negotiation",
      "discriminator": [174, 185, 42, 176, 1, 170, 186, 229],
      "accounts": [
        { "name": "buyer", "writable": true, "signer": true },
        { "name": "seller" },
        {
          "name": "negotiation", "writable": true,
          "pda": {
            "seeds": [
              { "kind": "const", "value": [110, 101, 103, 111, 116, 105, 97, 116, 105, 111, 110] },
              { "kind": "account", "path": "buyer" },
              { "kind": "account", "path": "seller" },
              { "kind": "arg", "path": "session_id" }
            ]
          }
        },
        {
          "name": "escrow_vault", "writable": true,
          "pda": { "seeds": [{ "kind": "const", "value": [118, 97, 117, 108, 116] }, { "kind": "account", "path": "negotiation" }] }
        },
        { "name": "buyer_token_account", "writable": true },
        { "name": "token_mint" },
        {
          "name": "config", "writable": true,
          "pda": { "seeds": [{ "kind": "const", "value": [99, 111, 110, 102, 105, 103] }] }
        },
        { "name": "token_program", "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA" },
        { "name": "system_program", "address": "11111111111111111111111111111111" }
      ],
      "args": [
        { "name": "session_id", "type": "u64" },
        { "name": "params", "type": { "defined": { "name": "NegotiationParams" } } }
      ]
    },
    {
      "name": "expire_negotiation",
      "discriminator": [199, 234, 13, 135, 22, 203, 242, 152],
      "accounts": [
        { "name": "cranker", "signer": true },
        {
          "name": "negotiation", "writable": true,
          "pda": {
            "seeds": [
              { "kind": "const", "value": [110, 101, 103, 111, 116, 105, 97, 116, 105, 111, 110] },
              { "kind": "account", "path": "negotiation.buyer", "account": "NegotiationState" },
              { "kind": "account", "path": "negotiation.seller", "account": "NegotiationState" },
              { "kind": "account", "path": "negotiation.session_id", "account": "NegotiationState" }
            ]
          }
        },
        {
          "name": "escrow_vault", "writable": true,
          "pda": { "seeds": [{ "kind": "const", "value": [118, 97, 117, 108, 116] }, { "kind": "account", "path": "negotiation" }] }
        },
        { "name": "buyer_token_account", "writable": true },
        { "name": "token_program", "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA" }
      ],
      "args": []
    },
    {
      "name": "initialize_config",
      "discriminator": [208, 127, 21, 1, 194, 190, 196, 70],
      "accounts": [
        { "name": "authority", "writable": true, "signer": true },
        {
          "name": "config", "writable": true,
          "pda": { "seeds": [{ "kind": "const", "value": [99, 111, 110, 102, 105, 103] }] }
        },
        { "name": "system_program", "address": "11111111111111111111111111111111" }
      ],
      "args": [
        { "name": "treasury", "type": "pubkey" },
        { "name": "default_decay_rate_bps", "type": "u16" },
        { "name": "default_response_window", "type": "i64" },
        { "name": "default_protocol_fee_bps", "type": "u16" },
        { "name": "default_max_rounds", "type": "u8" }
      ]
    },
    {
      "name": "reject_negotiation",
      "discriminator": [6, 65, 166, 4, 59, 148, 126, 18],
      "accounts": [
        { "name": "rejector", "signer": true },
        {
          "name": "negotiation", "writable": true,
          "pda": {
            "seeds": [
              { "kind": "const", "value": [110, 101, 103, 111, 116, 105, 97, 116, 105, 111, 110] },
              { "kind": "account", "path": "negotiation.buyer", "account": "NegotiationState" },
              { "kind": "account", "path": "negotiation.seller", "account": "NegotiationState" },
              { "kind": "account", "path": "negotiation.session_id", "account": "NegotiationState" }
            ]
          }
        },
        {
          "name": "escrow_vault", "writable": true,
          "pda": { "seeds": [{ "kind": "const", "value": [118, 97, 117, 108, 116] }, { "kind": "account", "path": "negotiation" }] }
        },
        { "name": "buyer_token_account", "writable": true },
        { "name": "token_program", "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA" }
      ],
      "args": []
    },
    {
      "name": "submit_offer",
      "discriminator": [105, 236, 48, 183, 5, 232, 209, 77],
      "accounts": [
        { "name": "offerer", "signer": true },
        {
          "name": "negotiation", "writable": true,
          "pda": {
            "seeds": [
              { "kind": "const", "value": [110, 101, 103, 111, 116, 105, 97, 116, 105, 111, 110] },
              { "kind": "account", "path": "negotiation.buyer", "account": "NegotiationState" },
              { "kind": "account", "path": "negotiation.seller", "account": "NegotiationState" },
              { "kind": "account", "path": "negotiation.session_id", "account": "NegotiationState" }
            ]
          }
        }
      ],
      "args": [
        { "name": "amount", "type": "u64" },
        { "name": "metadata", "type": { "array": ["u8", 64] } }
      ]
    }
  ],
  "accounts": [
    { "name": "NegotiationState", "discriminator": [174, 154, 228, 219, 82, 4, 255, 152] },
    { "name": "ProtocolConfig", "discriminator": [207, 91, 250, 28, 152, 179, 215, 209] }
  ],
  "events": [
    { "name": "NegotiationCreated", "discriminator": [113, 66, 15, 100, 51, 80, 144, 85] },
    { "name": "NegotiationExpired", "discriminator": [57, 87, 98, 39, 175, 54, 74, 54] },
    { "name": "NegotiationRejected", "discriminator": [128, 78, 170, 26, 124, 235, 49, 8] },
    { "name": "NegotiationSettled", "discriminator": [92, 230, 10, 122, 41, 120, 68, 82] },
    { "name": "OfferSubmitted", "discriminator": [14, 81, 253, 195, 122, 254, 110, 184] }
  ],
  "errors": [
    { "code": 6000, "name": "InvalidState", "msg": "Invalid negotiation state for this operation" },
    { "code": 6001, "name": "Unauthorized", "msg": "Not authorized to perform this action" },
    { "code": 6002, "name": "NotYourTurn", "msg": "Not your turn to make an offer" },
    { "code": 6003, "name": "Expired", "msg": "Negotiation has expired" },
    { "code": 6004, "name": "ResponseWindowExpired", "msg": "Response window has expired" },
    { "code": 6005, "name": "OfferTooLow", "msg": "Offer amount too low" },
    { "code": 6006, "name": "OfferExceedsEscrow", "msg": "Offer exceeds effective escrow" },
    { "code": 6007, "name": "MaxRoundsReached", "msg": "Maximum rounds reached" },
    { "code": 6008, "name": "InvalidParams", "msg": "Invalid parameters" },
    { "code": 6009, "name": "Paused", "msg": "Protocol is paused" },
    { "code": 6010, "name": "ZopaCommitmentMismatch", "msg": "ZOPA commitment mismatch" },
    { "code": 6011, "name": "NoZopa", "msg": "No ZOPA exists -- buyer max < seller min" },
    { "code": 6012, "name": "Overflow", "msg": "Arithmetic overflow" }
  ],
  "types": [
    {
      "name": "NegotiationCreated",
      "type": {
        "kind": "struct",
        "fields": [
          { "name": "negotiation_id", "type": "pubkey" },
          { "name": "buyer", "type": "pubkey" },
          { "name": "seller", "type": "pubkey" },
          { "name": "escrow_amount", "type": "u64" },
          { "name": "token_mint", "type": "pubkey" },
          { "name": "max_rounds", "type": "u8" },
          { "name": "decay_rate_bps", "type": "u16" },
          { "name": "global_deadline", "type": "i64" },
          { "name": "timestamp", "type": "i64" }
        ]
      }
    },
    {
      "name": "NegotiationExpired",
      "type": {
        "kind": "struct",
        "fields": [
          { "name": "negotiation_id", "type": "pubkey" },
          { "name": "refund_amount", "type": "u64" },
          { "name": "rounds_completed", "type": "u8" },
          { "name": "timestamp", "type": "i64" }
        ]
      }
    },
    {
      "name": "NegotiationParams",
      "type": {
        "kind": "struct",
        "fields": [
          { "name": "escrow_amount", "type": "u64" },
          { "name": "service_hash", "type": { "array": ["u8", 32] } },
          { "name": "max_rounds", "type": "u8" },
          { "name": "decay_rate_bps", "type": "u16" },
          { "name": "response_window", "type": "i64" },
          { "name": "global_deadline_offset", "type": "i64" },
          { "name": "min_offer_bps", "type": "u16" },
          { "name": "protocol_fee_bps", "type": "u16" },
          { "name": "zopa_enabled", "type": "bool" }
        ]
      }
    },
    {
      "name": "NegotiationRejected",
      "type": {
        "kind": "struct",
        "fields": [
          { "name": "negotiation_id", "type": "pubkey" },
          { "name": "rejected_by", "type": "pubkey" },
          { "name": "refund_amount", "type": "u64" },
          { "name": "rounds_completed", "type": "u8" },
          { "name": "timestamp", "type": "i64" }
        ]
      }
    },
    {
      "name": "NegotiationSettled",
      "type": {
        "kind": "struct",
        "fields": [
          { "name": "negotiation_id", "type": "pubkey" },
          { "name": "buyer", "type": "pubkey" },
          { "name": "seller", "type": "pubkey" },
          { "name": "settled_amount", "type": "u64" },
          { "name": "total_rounds", "type": "u8" },
          { "name": "protocol_fee", "type": "u64" },
          { "name": "escrow_decay_total", "type": "u64" },
          { "name": "timestamp", "type": "i64" }
        ]
      }
    },
    {
      "name": "NegotiationState",
      "type": {
        "kind": "struct",
        "fields": [
          { "name": "buyer", "type": "pubkey" },
          { "name": "seller", "type": "pubkey" },
          { "name": "session_id", "type": "u64" },
          { "name": "status", "type": { "defined": { "name": "NegotiationStatus" } } },
          { "name": "current_round", "type": "u8" },
          { "name": "current_offer_amount", "type": "u64" },
          { "name": "current_offer_by", "type": "pubkey" },
          { "name": "offer_side", "type": { "defined": { "name": "OfferSide" } } },
          { "name": "service_hash", "type": { "array": ["u8", 32] } },
          { "name": "escrow_amount", "type": "u64" },
          { "name": "effective_escrow", "type": "u64" },
          { "name": "token_mint", "type": "pubkey" },
          { "name": "max_rounds", "type": "u8" },
          { "name": "decay_rate_bps", "type": "u16" },
          { "name": "response_window", "type": "i64" },
          { "name": "global_deadline", "type": "i64" },
          { "name": "min_offer_bps", "type": "u16" },
          { "name": "protocol_fee_bps", "type": "u16" },
          { "name": "zopa_enabled", "type": "bool" },
          { "name": "created_at", "type": "i64" },
          { "name": "last_offer_at", "type": "i64" },
          { "name": "settled_at", "type": "i64" },
          { "name": "settled_amount", "type": "u64" },
          { "name": "buyer_commitment", "type": { "array": ["u8", 32] } },
          { "name": "seller_commitment", "type": { "array": ["u8", 32] } },
          { "name": "zopa_phase", "type": { "defined": { "name": "ZopaPhase" } } },
          { "name": "metadata", "type": { "array": ["u8", 64] } },
          { "name": "bump", "type": "u8" }
        ]
      }
    },
    {
      "name": "NegotiationStatus",
      "type": { "kind": "enum", "variants": [{ "name": "Created" }, { "name": "Proposed" }, { "name": "Countered" }, { "name": "Accepted" }, { "name": "Settled" }, { "name": "Expired" }, { "name": "Rejected" }] }
    },
    {
      "name": "OfferSide",
      "type": { "kind": "enum", "variants": [{ "name": "Buyer" }, { "name": "Seller" }] }
    },
    {
      "name": "OfferSubmitted",
      "type": {
        "kind": "struct",
        "fields": [
          { "name": "negotiation_id", "type": "pubkey" },
          { "name": "offerer", "type": "pubkey" },
          { "name": "amount", "type": "u64" },
          { "name": "round", "type": "u8" },
          { "name": "effective_escrow", "type": "u64" },
          { "name": "timestamp", "type": "i64" }
        ]
      }
    },
    {
      "name": "ProtocolConfig",
      "type": {
        "kind": "struct",
        "fields": [
          { "name": "authority", "type": "pubkey" },
          { "name": "treasury", "type": "pubkey" },
          { "name": "default_decay_rate_bps", "type": "u16" },
          { "name": "default_response_window", "type": "i64" },
          { "name": "default_protocol_fee_bps", "type": "u16" },
          { "name": "default_max_rounds", "type": "u8" },
          { "name": "total_negotiations", "type": "u64" },
          { "name": "total_settled_volume", "type": "u64" },
          { "name": "total_fees_collected", "type": "u64" },
          { "name": "is_paused", "type": "bool" },
          { "name": "bump", "type": "u8" }
        ]
      }
    },
    {
      "name": "ZopaPhase",
      "type": { "kind": "enum", "variants": [{ "name": "NotStarted" }, { "name": "BuyerCommitted" }, { "name": "BothCommitted" }, { "name": "Revealed" }, { "name": "Skipped" }] }
    }
  ]
} as const;
