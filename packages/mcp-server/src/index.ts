#!/usr/bin/env node

import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { ethers, Contract } from "ethers";
import { z } from "zod";

import { CHAINS, CHAIN_KEYS } from "./chains";
import {
  HAGGLE_ABI,
  ERC20_ABI,
  getEVMProvider,
  getEVMContract,
  getEVMSigner,
  formatEVMNegotiation,
} from "./evm";
import {
  getSolanaConnection,
  getSolanaKeypair,
  getSolanaSDK,
  getSolanaReadOnlySDK,
  getATAForNegotiation,
  formatSolanaNegotiation,
  findConfigPda,
  findNegotiationPda,
  findVaultPda,
  createServiceHash,
  createMetadata,
  BN,
  PublicKey,
  SystemProgram,
  TOKEN_PROGRAM_ID,
  getAssociatedTokenAddress,
} from "./solana";

const chainEnum = z.enum(CHAIN_KEYS as [string, ...string[]]);

function isEVM(chain: string): boolean {
  return CHAINS[chain]?.type === "evm";
}

// =========================================================================
// MCP Server
// =========================================================================

const server = new McpServer({
  name: "haggle-protocol",
  version: "0.2.0",
});

// --- Read Tools ---

server.tool(
  "haggle_get_negotiation",
  "Look up an on-chain negotiation by its ID. For EVM: bytes32 hex. For Solana: base58 PDA address.",
  {
    negotiation_id: z.string().describe("Negotiation ID (EVM: bytes32 hex, Solana: base58 PDA)"),
    chain: chainEnum.default("monad_testnet").describe("Chain preset"),
    rpc_url: z.string().optional().describe("Custom RPC URL"),
    contract_address: z.string().optional().describe("Custom contract address"),
  },
  async ({ negotiation_id, chain, rpc_url, contract_address }) => {
    try {
      const chainInfo = CHAINS[chain];

      if (isEVM(chain)) {
        const contract = getEVMContract(chain, rpc_url, contract_address);
        const raw = await contract.getNegotiation(negotiation_id);
        const formatted = formatEVMNegotiation(raw);
        return {
          content: [{
            type: "text" as const,
            text: JSON.stringify({
              negotiationId: negotiation_id,
              chain: chainInfo.name,
              chainType: "evm",
              explorer: `${chainInfo.explorer}/address/${contract_address || chainInfo.contractAddress}`,
              ...formatted,
            }, null, 2),
          }],
        };
      } else {
        const connection = getSolanaConnection(chain, rpc_url);
        const { program } = getSolanaReadOnlySDK(connection);
        const pda = new PublicKey(negotiation_id);
        const account = await (program.account as any).negotiationState.fetch(pda);
        const formatted = formatSolanaNegotiation(account as any, negotiation_id);
        return {
          content: [{
            type: "text" as const,
            text: JSON.stringify({
              negotiationId: negotiation_id,
              chain: chainInfo.name,
              chainType: "solana",
              explorer: `${chainInfo.explorer}/account/${negotiation_id}?cluster=devnet`,
              ...formatted,
            }, null, 2),
          }],
        };
      }
    } catch (err: any) {
      return { content: [{ type: "text" as const, text: `Error: ${err.message}` }], isError: true };
    }
  }
);

server.tool(
  "haggle_is_active",
  "Check if a negotiation is still active.",
  {
    negotiation_id: z.string().describe("Negotiation ID"),
    chain: chainEnum.default("monad_testnet").describe("Chain preset"),
    rpc_url: z.string().optional().describe("Custom RPC URL"),
  },
  async ({ negotiation_id, chain, rpc_url }) => {
    try {
      if (isEVM(chain)) {
        const contract = getEVMContract(chain, rpc_url);
        const active = await contract.isActive(negotiation_id);
        return { content: [{ type: "text" as const, text: `Negotiation ${negotiation_id} is ${active ? "ACTIVE" : "NOT ACTIVE"}` }] };
      } else {
        const connection = getSolanaConnection(chain, rpc_url);
        const { program } = getSolanaReadOnlySDK(connection);
        const pda = new PublicKey(negotiation_id);
        const account = await (program.account as any).negotiationState.fetch(pda) as any;
        const status = Object.keys(account.status)[0];
        const active = !["settled", "expired", "rejected"].includes(status);
        return { content: [{ type: "text" as const, text: `Negotiation ${negotiation_id} is ${active ? "ACTIVE" : "NOT ACTIVE"} (status: ${status})` }] };
      }
    } catch (err: any) {
      return { content: [{ type: "text" as const, text: `Error: ${err.message}` }], isError: true };
    }
  }
);

server.tool(
  "haggle_get_effective_escrow",
  "Get the current effective escrow for a negotiation.",
  {
    negotiation_id: z.string().describe("Negotiation ID"),
    chain: chainEnum.default("monad_testnet").describe("Chain preset"),
    rpc_url: z.string().optional().describe("Custom RPC URL"),
  },
  async ({ negotiation_id, chain, rpc_url }) => {
    try {
      if (isEVM(chain)) {
        const contract = getEVMContract(chain, rpc_url);
        const escrow = await contract.getEffectiveEscrow(negotiation_id);
        return { content: [{ type: "text" as const, text: `Effective escrow: ${escrow.toString()}` }] };
      } else {
        const connection = getSolanaConnection(chain, rpc_url);
        const { program } = getSolanaReadOnlySDK(connection);
        const pda = new PublicKey(negotiation_id);
        const account = await (program.account as any).negotiationState.fetch(pda) as any;
        return { content: [{ type: "text" as const, text: `Effective escrow: ${account.effectiveEscrow.toString()}` }] };
      }
    } catch (err: any) {
      return { content: [{ type: "text" as const, text: `Error: ${err.message}` }], isError: true };
    }
  }
);

server.tool(
  "haggle_get_protocol_config",
  "Get the protocol configuration (treasury, fees, stats).",
  {
    chain: chainEnum.default("monad_testnet").describe("Chain preset"),
    rpc_url: z.string().optional().describe("Custom RPC URL"),
    contract_address: z.string().optional().describe("Custom contract address"),
  },
  async ({ chain, rpc_url, contract_address }) => {
    try {
      if (isEVM(chain)) {
        const contract = getEVMContract(chain, rpc_url, contract_address);
        const raw = await contract.config();
        return {
          content: [{
            type: "text" as const,
            text: JSON.stringify({
              chain: CHAINS[chain].name,
              chainType: "evm",
              treasury: raw[0],
              defaultProtocolFeeBps: Number(raw[1]),
              minEscrow: raw[2].toString(),
              totalNegotiations: raw[3].toString(),
              totalSettledVolume: raw[4].toString(),
              totalFeesCollected: raw[5].toString(),
              isPaused: raw[6],
            }, null, 2),
          }],
        };
      } else {
        const connection = getSolanaConnection(chain, rpc_url);
        const { program } = getSolanaReadOnlySDK(connection);
        const [configPda] = findConfigPda();
        const config = await (program.account as any).protocolConfig.fetch(configPda) as any;
        return {
          content: [{
            type: "text" as const,
            text: JSON.stringify({
              chain: CHAINS[chain].name,
              chainType: "solana",
              authority: config.authority.toBase58(),
              treasury: config.treasury.toBase58(),
              defaultDecayRateBps: config.defaultDecayRateBps,
              defaultResponseWindow: config.defaultResponseWindow.toString(),
              defaultProtocolFeeBps: config.defaultProtocolFeeBps,
              defaultMaxRounds: config.defaultMaxRounds,
              totalNegotiations: config.totalNegotiations.toString(),
              totalSettledVolume: config.totalSettledVolume.toString(),
              totalFeesCollected: config.totalFeesCollected.toString(),
              isPaused: config.isPaused,
            }, null, 2),
          }],
        };
      }
    } catch (err: any) {
      return { content: [{ type: "text" as const, text: `Error: ${err.message}` }], isError: true };
    }
  }
);

server.tool(
  "haggle_list_chains",
  "List all supported chain presets with RPC URLs and contract addresses.",
  {},
  async () => {
    return {
      content: [{
        type: "text" as const,
        text: JSON.stringify(CHAINS, null, 2),
      }],
    };
  }
);

// --- Write Tools (require env vars) ---

server.tool(
  "haggle_create_negotiation",
  "Create a new on-chain negotiation. EVM: requires HAGGLE_PRIVATE_KEY. Solana: requires HAGGLE_SOLANA_KEYPAIR.",
  {
    seller: z.string().describe("Seller's address (EVM: 0x address, Solana: base58 pubkey)"),
    escrow_amount: z.string().describe("Escrow amount in token smallest units"),
    token_address: z.string().describe("Token address (EVM: ERC-20 contract, Solana: SPL mint pubkey)"),
    service_hash: z.string().optional().describe("Service identifier. Auto-generated if omitted."),
    max_rounds: z.number().default(10).describe("Maximum negotiation rounds"),
    decay_rate_bps: z.number().default(200).describe("Escrow decay rate in bps per round (200 = 2%)"),
    response_window: z.number().default(300).describe("Response window in seconds"),
    global_deadline_seconds: z.number().default(1800).describe("Global deadline in seconds from now"),
    session_id: z.string().optional().describe("Solana only: session ID (u64). Auto-generated if omitted."),
    chain: chainEnum.default("monad_testnet").describe("Chain preset"),
    rpc_url: z.string().optional().describe("Custom RPC URL"),
    contract_address: z.string().optional().describe("Custom contract address"),
  },
  async (args) => {
    try {
      if (isEVM(args.chain)) {
        const pk = process.env.HAGGLE_PRIVATE_KEY;
        if (!pk) return { content: [{ type: "text" as const, text: "Error: HAGGLE_PRIVATE_KEY environment variable not set" }], isError: true };

        const signer = getEVMSigner(pk, args.chain, args.rpc_url);
        const contractAddr = args.contract_address || CHAINS[args.chain]?.contractAddress;
        if (!contractAddr) return { content: [{ type: "text" as const, text: `Error: No contract address for chain ${args.chain}` }], isError: true };

        const token = new Contract(args.token_address, ERC20_ABI, signer);
        const allowance = await token.allowance(await signer.getAddress(), contractAddr);
        const escrow = BigInt(args.escrow_amount);
        if (allowance < escrow) {
          const appTx = await token.approve(contractAddr, escrow);
          await appTx.wait();
        }

        const contract = new Contract(contractAddr, HAGGLE_ABI, signer);
        const serviceHash = args.service_hash || ethers.keccak256(ethers.toUtf8Bytes(`haggle-${Date.now()}`));

        const tx = await contract.createNegotiation({
          seller: args.seller,
          escrowAmount: escrow,
          tokenAddress: args.token_address,
          serviceHash,
          maxRounds: args.max_rounds,
          decayRateBps: args.decay_rate_bps,
          responseWindow: args.response_window,
          globalDeadlineSeconds: args.global_deadline_seconds,
          minOfferBps: 1000,
          metadata: "0x",
        });

        const receipt = await tx.wait();
        const iface = new ethers.Interface(HAGGLE_ABI);
        let negotiationId = "";
        for (const log of receipt.logs) {
          try {
            const parsed = iface.parseLog({ topics: [...log.topics], data: log.data });
            if (parsed?.name === "NegotiationCreated") {
              negotiationId = parsed.args.negotiationId;
              break;
            }
          } catch {}
        }

        return {
          content: [{ type: "text" as const, text: JSON.stringify({ success: true, negotiationId, txHash: receipt.hash, chain: args.chain, chainType: "evm" }, null, 2) }],
        };
      } else {
        // Solana
        const kpJson = process.env.HAGGLE_SOLANA_KEYPAIR;
        if (!kpJson) return { content: [{ type: "text" as const, text: "Error: HAGGLE_SOLANA_KEYPAIR environment variable not set (JSON array [1,2,...,64])" }], isError: true };

        const keypair = getSolanaKeypair(kpJson);
        const connection = getSolanaConnection(args.chain, args.rpc_url);
        const { program, provider } = getSolanaSDK(connection, keypair);

        const seller = new PublicKey(args.seller);
        const tokenMint = new PublicKey(args.token_address);
        const buyer = keypair.publicKey;

        const sessionId = new BN(args.session_id || Date.now().toString());
        const [negotiationPda] = findNegotiationPda(buyer, seller, sessionId);
        const [vaultPda] = findVaultPda(negotiationPda);
        const [configPda] = findConfigPda();

        const buyerATA = await getAssociatedTokenAddress(tokenMint, buyer);

        const serviceHash = args.service_hash
          ? createServiceHash(args.service_hash)
          : createServiceHash(`haggle-${Date.now()}`);

        const tx = await program.methods
          .createNegotiation(sessionId, {
            escrowAmount: new BN(args.escrow_amount),
            serviceHash,
            maxRounds: args.max_rounds,
            decayRateBps: args.decay_rate_bps,
            responseWindow: new BN(args.response_window),
            globalDeadlineOffset: new BN(args.global_deadline_seconds),
            minOfferBps: 1000,
            protocolFeeBps: 250,
            zopaEnabled: false,
          })
          .accountsStrict({
            buyer,
            seller,
            negotiation: negotiationPda,
            escrowVault: vaultPda,
            buyerTokenAccount: buyerATA,
            tokenMint,
            config: configPda,
            tokenProgram: TOKEN_PROGRAM_ID,
            systemProgram: SystemProgram.programId,
          })
          .rpc();

        return {
          content: [{
            type: "text" as const,
            text: JSON.stringify({
              success: true,
              negotiationPda: negotiationPda.toBase58(),
              sessionId: sessionId.toString(),
              txSignature: tx,
              chain: args.chain,
              chainType: "solana",
            }, null, 2),
          }],
        };
      }
    } catch (err: any) {
      return { content: [{ type: "text" as const, text: `Error: ${err.message}` }], isError: true };
    }
  }
);

server.tool(
  "haggle_submit_offer",
  "Submit an offer in an active negotiation.",
  {
    negotiation_id: z.string().describe("Negotiation ID"),
    amount: z.string().describe("Offer amount in token smallest units"),
    chain: chainEnum.default("monad_testnet").describe("Chain preset"),
    rpc_url: z.string().optional().describe("Custom RPC URL"),
    contract_address: z.string().optional().describe("Custom contract address"),
  },
  async ({ negotiation_id, amount, chain, rpc_url, contract_address }) => {
    try {
      if (isEVM(chain)) {
        const pk = process.env.HAGGLE_PRIVATE_KEY;
        if (!pk) return { content: [{ type: "text" as const, text: "Error: HAGGLE_PRIVATE_KEY environment variable not set" }], isError: true };

        const signer = getEVMSigner(pk, chain, rpc_url);
        const addr = contract_address || CHAINS[chain]?.contractAddress;
        const contract = new Contract(addr!, HAGGLE_ABI, signer);
        const tx = await contract.submitOffer(negotiation_id, BigInt(amount), "0x");
        const receipt = await tx.wait();
        return { content: [{ type: "text" as const, text: JSON.stringify({ success: true, txHash: receipt.hash, offerAmount: amount }, null, 2) }] };
      } else {
        const kpJson = process.env.HAGGLE_SOLANA_KEYPAIR;
        if (!kpJson) return { content: [{ type: "text" as const, text: "Error: HAGGLE_SOLANA_KEYPAIR not set" }], isError: true };

        const keypair = getSolanaKeypair(kpJson);
        const connection = getSolanaConnection(chain, rpc_url);
        const { program } = getSolanaSDK(connection, keypair);
        const pda = new PublicKey(negotiation_id);
        const metadata = createMetadata("");

        const tx = await program.methods
          .submitOffer(new BN(amount), metadata)
          .accountsStrict({
            offerer: keypair.publicKey,
            negotiation: pda,
          })
          .rpc();

        return { content: [{ type: "text" as const, text: JSON.stringify({ success: true, txSignature: tx, offerAmount: amount }, null, 2) }] };
      }
    } catch (err: any) {
      return { content: [{ type: "text" as const, text: `Error: ${err.message}` }], isError: true };
    }
  }
);

server.tool(
  "haggle_accept_offer",
  "Accept the counterparty's current offer, settling the negotiation.",
  {
    negotiation_id: z.string().describe("Negotiation ID"),
    chain: chainEnum.default("monad_testnet").describe("Chain preset"),
    rpc_url: z.string().optional().describe("Custom RPC URL"),
    contract_address: z.string().optional().describe("Custom contract address"),
  },
  async ({ negotiation_id, chain, rpc_url, contract_address }) => {
    try {
      if (isEVM(chain)) {
        const pk = process.env.HAGGLE_PRIVATE_KEY;
        if (!pk) return { content: [{ type: "text" as const, text: "Error: HAGGLE_PRIVATE_KEY environment variable not set" }], isError: true };

        const signer = getEVMSigner(pk, chain, rpc_url);
        const addr = contract_address || CHAINS[chain]?.contractAddress;
        const contract = new Contract(addr!, HAGGLE_ABI, signer);
        const tx = await contract.acceptOffer(negotiation_id);
        const receipt = await tx.wait();
        return { content: [{ type: "text" as const, text: JSON.stringify({ success: true, txHash: receipt.hash, action: "offer_accepted" }, null, 2) }] };
      } else {
        const kpJson = process.env.HAGGLE_SOLANA_KEYPAIR;
        if (!kpJson) return { content: [{ type: "text" as const, text: "Error: HAGGLE_SOLANA_KEYPAIR not set" }], isError: true };

        const keypair = getSolanaKeypair(kpJson);
        const connection = getSolanaConnection(chain, rpc_url);
        const { program } = getSolanaSDK(connection, keypair);
        const pda = new PublicKey(negotiation_id);

        // Fetch negotiation to get required accounts
        const account = await (program.account as any).negotiationState.fetch(pda) as any;
        const tokenMint = account.tokenMint as PublicKey;
        const buyer = account.buyer as PublicKey;
        const seller = account.seller as PublicKey;

        const sellerATA = await getAssociatedTokenAddress(tokenMint, seller);
        const buyerATA = await getAssociatedTokenAddress(tokenMint, buyer);
        const [configPda] = findConfigPda();
        const configAccount = await (program.account as any).protocolConfig.fetch(configPda) as any;
        const treasuryATA = await getAssociatedTokenAddress(tokenMint, configAccount.treasury);
        const [vaultPda] = findVaultPda(pda);

        const tx = await program.methods
          .acceptOffer()
          .accountsStrict({
            acceptor: keypair.publicKey,
            negotiation: pda,
            escrowVault: vaultPda,
            sellerTokenAccount: sellerATA,
            treasuryTokenAccount: treasuryATA,
            buyerTokenAccount: buyerATA,
            config: configPda,
            tokenProgram: TOKEN_PROGRAM_ID,
          })
          .rpc();

        return { content: [{ type: "text" as const, text: JSON.stringify({ success: true, txSignature: tx, action: "offer_accepted" }, null, 2) }] };
      }
    } catch (err: any) {
      return { content: [{ type: "text" as const, text: `Error: ${err.message}` }], isError: true };
    }
  }
);

server.tool(
  "haggle_accept_invitation",
  "Accept a negotiation invitation as the seller.",
  {
    negotiation_id: z.string().describe("Negotiation ID"),
    chain: chainEnum.default("monad_testnet").describe("Chain preset"),
    rpc_url: z.string().optional().describe("Custom RPC URL"),
    contract_address: z.string().optional().describe("Custom contract address"),
  },
  async ({ negotiation_id, chain, rpc_url, contract_address }) => {
    try {
      if (isEVM(chain)) {
        const pk = process.env.HAGGLE_PRIVATE_KEY;
        if (!pk) return { content: [{ type: "text" as const, text: "Error: HAGGLE_PRIVATE_KEY environment variable not set" }], isError: true };

        const signer = getEVMSigner(pk, chain, rpc_url);
        const addr = contract_address || CHAINS[chain]?.contractAddress;
        const contract = new Contract(addr!, HAGGLE_ABI, signer);
        const tx = await contract.acceptInvitation(negotiation_id);
        const receipt = await tx.wait();
        return { content: [{ type: "text" as const, text: JSON.stringify({ success: true, txHash: receipt.hash, action: "invitation_accepted" }, null, 2) }] };
      } else {
        const kpJson = process.env.HAGGLE_SOLANA_KEYPAIR;
        if (!kpJson) return { content: [{ type: "text" as const, text: "Error: HAGGLE_SOLANA_KEYPAIR not set" }], isError: true };

        const keypair = getSolanaKeypair(kpJson);
        const connection = getSolanaConnection(chain, rpc_url);
        const { program } = getSolanaSDK(connection, keypair);
        const pda = new PublicKey(negotiation_id);

        const tx = await program.methods
          .acceptInvitation()
          .accountsStrict({
            seller: keypair.publicKey,
            negotiation: pda,
          })
          .rpc();

        return { content: [{ type: "text" as const, text: JSON.stringify({ success: true, txSignature: tx, action: "invitation_accepted" }, null, 2) }] };
      }
    } catch (err: any) {
      return { content: [{ type: "text" as const, text: `Error: ${err.message}` }], isError: true };
    }
  }
);

server.tool(
  "haggle_reject_negotiation",
  "Reject a negotiation, returning escrow to the buyer.",
  {
    negotiation_id: z.string().describe("Negotiation ID"),
    chain: chainEnum.default("monad_testnet").describe("Chain preset"),
    rpc_url: z.string().optional().describe("Custom RPC URL"),
    contract_address: z.string().optional().describe("Custom contract address"),
  },
  async ({ negotiation_id, chain, rpc_url, contract_address }) => {
    try {
      if (isEVM(chain)) {
        const pk = process.env.HAGGLE_PRIVATE_KEY;
        if (!pk) return { content: [{ type: "text" as const, text: "Error: HAGGLE_PRIVATE_KEY environment variable not set" }], isError: true };

        const signer = getEVMSigner(pk, chain, rpc_url);
        const addr = contract_address || CHAINS[chain]?.contractAddress;
        const contract = new Contract(addr!, HAGGLE_ABI, signer);
        const tx = await contract.rejectNegotiation(negotiation_id);
        const receipt = await tx.wait();
        return { content: [{ type: "text" as const, text: JSON.stringify({ success: true, txHash: receipt.hash, action: "negotiation_rejected" }, null, 2) }] };
      } else {
        const kpJson = process.env.HAGGLE_SOLANA_KEYPAIR;
        if (!kpJson) return { content: [{ type: "text" as const, text: "Error: HAGGLE_SOLANA_KEYPAIR not set" }], isError: true };

        const keypair = getSolanaKeypair(kpJson);
        const connection = getSolanaConnection(chain, rpc_url);
        const { program } = getSolanaSDK(connection, keypair);
        const pda = new PublicKey(negotiation_id);

        const account = await (program.account as any).negotiationState.fetch(pda) as any;
        const buyerATA = await getAssociatedTokenAddress(account.tokenMint, account.buyer);
        const [vaultPda] = findVaultPda(pda);

        const tx = await program.methods
          .rejectNegotiation()
          .accountsStrict({
            rejector: keypair.publicKey,
            negotiation: pda,
            escrowVault: vaultPda,
            buyerTokenAccount: buyerATA,
            tokenProgram: TOKEN_PROGRAM_ID,
          })
          .rpc();

        return { content: [{ type: "text" as const, text: JSON.stringify({ success: true, txSignature: tx, action: "negotiation_rejected" }, null, 2) }] };
      }
    } catch (err: any) {
      return { content: [{ type: "text" as const, text: `Error: ${err.message}` }], isError: true };
    }
  }
);

server.tool(
  "haggle_expire_negotiation",
  "Expire a timed-out negotiation (permissionless).",
  {
    negotiation_id: z.string().describe("Negotiation ID"),
    chain: chainEnum.default("monad_testnet").describe("Chain preset"),
    rpc_url: z.string().optional().describe("Custom RPC URL"),
    contract_address: z.string().optional().describe("Custom contract address"),
  },
  async ({ negotiation_id, chain, rpc_url, contract_address }) => {
    try {
      if (isEVM(chain)) {
        const pk = process.env.HAGGLE_PRIVATE_KEY;
        if (!pk) return { content: [{ type: "text" as const, text: "Error: HAGGLE_PRIVATE_KEY environment variable not set" }], isError: true };

        const signer = getEVMSigner(pk, chain, rpc_url);
        const addr = contract_address || CHAINS[chain]?.contractAddress;
        const contract = new Contract(addr!, HAGGLE_ABI, signer);
        const tx = await contract.expireNegotiation(negotiation_id);
        const receipt = await tx.wait();
        return { content: [{ type: "text" as const, text: JSON.stringify({ success: true, txHash: receipt.hash, action: "negotiation_expired" }, null, 2) }] };
      } else {
        const kpJson = process.env.HAGGLE_SOLANA_KEYPAIR;
        if (!kpJson) return { content: [{ type: "text" as const, text: "Error: HAGGLE_SOLANA_KEYPAIR not set" }], isError: true };

        const keypair = getSolanaKeypair(kpJson);
        const connection = getSolanaConnection(chain, rpc_url);
        const { program } = getSolanaSDK(connection, keypair);
        const pda = new PublicKey(negotiation_id);

        const account = await (program.account as any).negotiationState.fetch(pda) as any;
        const buyerATA = await getAssociatedTokenAddress(account.tokenMint, account.buyer);
        const [vaultPda] = findVaultPda(pda);

        const tx = await program.methods
          .expireNegotiation()
          .accountsStrict({
            cranker: keypair.publicKey,
            negotiation: pda,
            escrowVault: vaultPda,
            buyerTokenAccount: buyerATA,
            tokenProgram: TOKEN_PROGRAM_ID,
          })
          .rpc();

        return { content: [{ type: "text" as const, text: JSON.stringify({ success: true, txSignature: tx, action: "negotiation_expired" }, null, 2) }] };
      }
    } catch (err: any) {
      return { content: [{ type: "text" as const, text: `Error: ${err.message}` }], isError: true };
    }
  }
);

// =========================================================================
// Start
// =========================================================================

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  console.error("Haggle Protocol MCP Server v0.2.0 running on stdio (EVM + Solana)");
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
