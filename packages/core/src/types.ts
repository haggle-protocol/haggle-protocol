export enum NegotiationStatus {
  Created = 0,
  Proposed = 1,
  Countered = 2,
  Accepted = 3,
  Settled = 4,
  Expired = 5,
  Rejected = 6,
}

export enum OfferSide {
  Buyer = 0,
  Seller = 1,
}

export type ChainType = "evm" | "solana";

export type ChainId =
  | "monad_testnet"
  | "base_sepolia"
  | "base_mainnet"
  | "arbitrum_sepolia"
  | "solana_devnet"
  | "solana_mainnet";

export interface NegotiationData {
  buyer: string;
  seller: string;
  sessionId: string;
  status: string;
  currentRound: number;
  currentOfferAmount: string;
  currentOfferBy: string;
  offerSide: string;
  serviceHash: string;
  escrowAmount: string;
  effectiveEscrow: string;
  tokenAddress: string;
  maxRounds: number;
  decayRateBps: number;
  responseWindow: string;
  globalDeadline: string;
  minOfferBps: number;
  protocolFeeBps: number;
  createdAt: string;
  lastOfferAt: string;
  settledAt: string;
  settledAmount: string;
  metadata: string;
}

export interface ProtocolConfigData {
  treasury: string;
  defaultProtocolFeeBps: number;
  totalNegotiations: string;
  totalSettledVolume: string;
  totalFeesCollected: string;
  isPaused: boolean;
}

export interface NegotiationParamsBase {
  seller: string;
  escrowAmount: string;
  tokenAddress: string;
  serviceHash?: string;
  maxRounds?: number;
  decayRateBps?: number;
  responseWindow?: number;
  globalDeadlineSeconds?: number;
  minOfferBps?: number;
  metadata?: string;
}

export interface ChainConfig {
  type: ChainType;
  name: string;
  rpc: string;
  explorer: string;
  contractAddress: string;
  mockToken?: string;
  chainId?: number;
}
