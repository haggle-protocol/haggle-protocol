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

export interface NegotiationParams {
  seller: string;
  escrowAmount: bigint;
  tokenAddress: string;
  serviceHash: string;
  maxRounds?: number;
  decayRateBps?: number;
  responseWindow?: number;
  globalDeadlineSeconds?: number;
  minOfferBps?: number;
  metadata?: string;
}

export interface Negotiation {
  buyer: string;
  seller: string;
  sessionId: bigint;
  status: NegotiationStatus;
  currentRound: number;
  currentOfferAmount: bigint;
  currentOfferBy: string;
  offerSide: OfferSide;
  serviceHash: string;
  escrowAmount: bigint;
  effectiveEscrow: bigint;
  tokenAddress: string;
  maxRounds: number;
  decayRateBps: number;
  responseWindow: bigint;
  globalDeadline: bigint;
  minOfferBps: number;
  protocolFeeBps: number;
  createdAt: bigint;
  lastOfferAt: bigint;
  settledAt: bigint;
  settledAmount: bigint;
  metadata: string;
}

export interface ProtocolConfig {
  treasury: string;
  defaultProtocolFeeBps: number;
  minEscrow: bigint;
  totalNegotiations: bigint;
  totalSettledVolume: bigint;
  totalFeesCollected: bigint;
  isPaused: boolean;
}

export interface ChainConfig {
  rpc: string;
  contractAddress: string;
  mockToken?: string;
  chainId: number;
  explorer: string;
  name: string;
}

export const STATUS_LABELS: Record<NegotiationStatus, string> = {
  [NegotiationStatus.Created]: "Created",
  [NegotiationStatus.Proposed]: "Proposed",
  [NegotiationStatus.Countered]: "Countered",
  [NegotiationStatus.Accepted]: "Accepted",
  [NegotiationStatus.Settled]: "Settled",
  [NegotiationStatus.Expired]: "Expired",
  [NegotiationStatus.Rejected]: "Rejected",
};
