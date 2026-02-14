import * as anchor from "@coral-xyz/anchor";
import { Connection, Keypair, PublicKey, SystemProgram } from "@solana/web3.js";
import { TOKEN_PROGRAM_ID, getAssociatedTokenAddress } from "@solana/spl-token";
import BN from "bn.js";
import { HAGGLE_IDL, findConfigPda, findNegotiationPda, findVaultPda, createServiceHash, createMetadata, decodeMetadata, parseStatus, parseOfferSide } from "@haggle-protocol/solana";
import type { NegotiationAccount } from "@haggle-protocol/solana";
import { CHAINS } from "./chains";

export function getSolanaConnection(chain: string): Connection {
  return new Connection(CHAINS[chain].rpc, "confirmed");
}

export function getSolanaKeypair(keypairJson: string): Keypair {
  return Keypair.fromSecretKey(Uint8Array.from(JSON.parse(keypairJson)));
}

export function getSolanaSDK(connection: Connection, keypair: Keypair) {
  const wallet = new anchor.Wallet(keypair);
  const provider = new anchor.AnchorProvider(connection, wallet, { commitment: "confirmed" });
  const program = new anchor.Program(HAGGLE_IDL as any, provider);
  return { program, provider };
}

export function getSolanaReadOnlySDK(connection: Connection) {
  const dummyKeypair = Keypair.generate();
  const wallet = new anchor.Wallet(dummyKeypair);
  const provider = new anchor.AnchorProvider(connection, wallet, { commitment: "confirmed" });
  const program = new anchor.Program(HAGGLE_IDL as any, provider);
  return { program, provider };
}

export function formatSolanaNegotiation(account: NegotiationAccount, pda: string): Record<string, string> {
  const status = parseStatus(account.status);
  const offerSide = parseOfferSide(account.offerSide);
  return {
    negotiationPda: pda,
    buyer: account.buyer.toBase58(),
    seller: account.seller.toBase58(),
    sessionId: account.sessionId.toString(),
    status: status.charAt(0).toUpperCase() + status.slice(1),
    currentRound: account.currentRound.toString(),
    currentOfferAmount: account.currentOfferAmount.toString(),
    currentOfferBy: account.currentOfferBy.toBase58(),
    offerSide: offerSide.charAt(0).toUpperCase() + offerSide.slice(1),
    serviceHash: Buffer.from(account.serviceHash).toString("hex"),
    escrowAmount: account.escrowAmount.toString(),
    effectiveEscrow: account.effectiveEscrow.toString(),
    tokenMint: account.tokenMint.toBase58(),
    maxRounds: account.maxRounds.toString(),
    decayRateBps: account.decayRateBps.toString(),
    responseWindow: account.responseWindow.toString(),
    globalDeadline: new Date(account.globalDeadline.toNumber() * 1000).toISOString(),
    minOfferBps: account.minOfferBps.toString(),
    protocolFeeBps: account.protocolFeeBps.toString(),
    createdAt: new Date(account.createdAt.toNumber() * 1000).toISOString(),
    lastOfferAt: account.lastOfferAt.toNumber() > 0 ? new Date(account.lastOfferAt.toNumber() * 1000).toISOString() : "N/A",
    settledAt: account.settledAt.toNumber() > 0 ? new Date(account.settledAt.toNumber() * 1000).toISOString() : "N/A",
    settledAmount: account.settledAmount.toString(),
    metadata: decodeMetadata(account.metadata),
  };
}

export { findConfigPda, findNegotiationPda, findVaultPda, createServiceHash, createMetadata, BN, PublicKey, Keypair, SystemProgram, TOKEN_PROGRAM_ID, getAssociatedTokenAddress };
