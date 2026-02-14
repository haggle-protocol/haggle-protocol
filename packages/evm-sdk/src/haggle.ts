import { ethers, Contract, Signer, ContractTransactionReceipt } from "ethers";
import { NegotiationParams, Negotiation, NegotiationStatus, OfferSide, ProtocolConfig } from "./types";

export const ERC20_ABI = [
  "function approve(address spender, uint256 amount) external returns (bool)",
  "function allowance(address owner, address spender) external view returns (uint256)",
  "function balanceOf(address account) external view returns (uint256)",
];

export const HAGGLE_ABI = [
  // Core
  "function createNegotiation(tuple(address seller, uint256 escrowAmount, address tokenAddress, bytes32 serviceHash, uint8 maxRounds, uint16 decayRateBps, uint64 responseWindow, uint64 globalDeadlineSeconds, uint16 minOfferBps, bytes metadata) params) external returns (bytes32)",
  "function acceptInvitation(bytes32 negotiationId) external",
  "function submitOffer(bytes32 negotiationId, uint256 amount, bytes metadata) external",
  "function acceptOffer(bytes32 negotiationId) external",
  "function rejectNegotiation(bytes32 negotiationId) external",
  "function expireNegotiation(bytes32 negotiationId) external",
  // View
  "function getNegotiation(bytes32 negotiationId) external view returns (tuple(address buyer, address seller, uint64 sessionId, uint8 status, uint8 currentRound, uint256 currentOfferAmount, address currentOfferBy, uint8 offerSide, bytes32 serviceHash, uint256 escrowAmount, uint256 effectiveEscrow, address tokenAddress, uint8 maxRounds, uint16 decayRateBps, uint64 responseWindow, uint64 globalDeadline, uint16 minOfferBps, uint16 protocolFeeBps, uint64 createdAt, uint64 lastOfferAt, uint64 settledAt, uint256 settledAmount, bytes metadata))",
  "function getNegotiationId(address buyer, address seller, uint64 sessionId) external pure returns (bytes32)",
  "function isActive(bytes32 negotiationId) external view returns (bool)",
  "function getEffectiveEscrow(bytes32 negotiationId) external view returns (uint256)",
  "function sessionCounters(address) external view returns (uint64)",
  "function config() external view returns (address treasury, uint16 defaultProtocolFeeBps, uint256 minEscrow, uint256 totalNegotiations, uint256 totalSettledVolume, uint256 totalFeesCollected, bool isPaused)",
  // Events
  "event NegotiationCreated(bytes32 indexed negotiationId, address indexed buyer, address indexed seller, uint256 escrowAmount, address tokenAddress, uint8 maxRounds, uint16 decayRateBps, uint64 globalDeadline)",
  "event InvitationAccepted(bytes32 indexed negotiationId, address indexed seller)",
  "event OfferSubmitted(bytes32 indexed negotiationId, address indexed offerer, uint256 amount, uint8 round, uint256 effectiveEscrow)",
  "event NegotiationSettled(bytes32 indexed negotiationId, address indexed buyer, address indexed seller, uint256 settledAmount, uint8 totalRounds, uint256 protocolFee, uint256 escrowDecayTotal)",
  "event NegotiationExpired(bytes32 indexed negotiationId, uint256 refundAmount, uint8 roundsCompleted)",
  "event NegotiationRejected(bytes32 indexed negotiationId, address indexed rejectedBy, uint256 refundAmount, uint8 roundsCompleted)",
];

export class HaggleSDK {
  public contract: Contract;
  public signer: Signer;
  public contractAddress: string;

  constructor(contractAddress: string, signer: Signer) {
    this.contractAddress = contractAddress;
    this.contract = new Contract(contractAddress, HAGGLE_ABI, signer);
    this.signer = signer;
  }

  // --- Write Operations ---

  async createNegotiation(params: NegotiationParams): Promise<{ tx: ContractTransactionReceipt; negotiationId: string }> {
    const token = new Contract(params.tokenAddress, ERC20_ABI, this.signer);
    const signerAddr = await this.signer.getAddress();
    const currentAllowance = await token.allowance(signerAddr, this.contractAddress);

    if (currentAllowance < params.escrowAmount) {
      const approveTx = await token.approve(this.contractAddress, params.escrowAmount);
      await approveTx.wait();
    }

    const tx = await this.contract.createNegotiation({
      seller: params.seller,
      escrowAmount: params.escrowAmount,
      tokenAddress: params.tokenAddress,
      serviceHash: params.serviceHash,
      maxRounds: params.maxRounds ?? 10,
      decayRateBps: params.decayRateBps ?? 200,
      responseWindow: params.responseWindow ?? 300,
      globalDeadlineSeconds: params.globalDeadlineSeconds ?? 1800,
      minOfferBps: params.minOfferBps ?? 1000,
      metadata: params.metadata ?? "0x",
    });

    const receipt: ContractTransactionReceipt = await tx.wait();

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

    return { tx: receipt, negotiationId };
  }

  async acceptInvitation(negotiationId: string): Promise<ContractTransactionReceipt> {
    const tx = await this.contract.acceptInvitation(negotiationId);
    return tx.wait();
  }

  async submitOffer(negotiationId: string, amount: bigint, metadata?: string): Promise<ContractTransactionReceipt> {
    const tx = await this.contract.submitOffer(negotiationId, amount, metadata ?? "0x");
    return tx.wait();
  }

  async acceptOffer(negotiationId: string): Promise<ContractTransactionReceipt> {
    const tx = await this.contract.acceptOffer(negotiationId);
    return tx.wait();
  }

  async rejectNegotiation(negotiationId: string): Promise<ContractTransactionReceipt> {
    const tx = await this.contract.rejectNegotiation(negotiationId);
    return tx.wait();
  }

  async expireNegotiation(negotiationId: string): Promise<ContractTransactionReceipt> {
    const tx = await this.contract.expireNegotiation(negotiationId);
    return tx.wait();
  }

  // --- Read Operations ---

  async getNegotiation(negotiationId: string): Promise<Negotiation> {
    const raw = await this.contract.getNegotiation(negotiationId);
    return this.parseNegotiation(raw);
  }

  async isActive(negotiationId: string): Promise<boolean> {
    return this.contract.isActive(negotiationId);
  }

  async getEffectiveEscrow(negotiationId: string): Promise<bigint> {
    return this.contract.getEffectiveEscrow(negotiationId);
  }

  async getConfig(): Promise<ProtocolConfig> {
    const raw = await this.contract.config();
    return {
      treasury: raw[0],
      defaultProtocolFeeBps: Number(raw[1]),
      minEscrow: raw[2],
      totalNegotiations: raw[3],
      totalSettledVolume: raw[4],
      totalFeesCollected: raw[5],
      isPaused: raw[6],
    };
  }

  async getNegotiationId(buyer: string, seller: string, sessionId: number): Promise<string> {
    return this.contract.getNegotiationId(buyer, seller, sessionId);
  }

  // --- Event Listeners ---

  onOfferSubmitted(negotiationId: string, callback: (offerer: string, amount: bigint, round: number, effectiveEscrow: bigint) => void): void {
    this.contract.on(
      this.contract.filters.OfferSubmitted(negotiationId),
      (_negId: string, offerer: string, amount: bigint, round: number, effectiveEscrow: bigint) => {
        callback(offerer, amount, round, effectiveEscrow);
      }
    );
  }

  onSettled(negotiationId: string, callback: (buyer: string, seller: string, settledAmount: bigint, totalRounds: number, protocolFee: bigint) => void): void {
    this.contract.on(
      this.contract.filters.NegotiationSettled(negotiationId),
      (_negId: string, buyer: string, seller: string, settledAmount: bigint, totalRounds: number, protocolFee: bigint) => {
        callback(buyer, seller, settledAmount, totalRounds, protocolFee);
      }
    );
  }

  removeAllListeners(): void {
    this.contract.removeAllListeners();
  }

  // --- Helpers ---

  isMyTurn(negotiation: Negotiation, myAddress: string): boolean {
    const addr = myAddress.toLowerCase();

    if (negotiation.status === NegotiationStatus.Created) {
      return addr === negotiation.seller.toLowerCase();
    }

    if (negotiation.status !== NegotiationStatus.Proposed && negotiation.status !== NegotiationStatus.Countered) {
      return false;
    }

    if (negotiation.currentRound === 0) {
      return addr === negotiation.buyer.toLowerCase();
    }

    return addr !== negotiation.currentOfferBy.toLowerCase();
  }

  calculateDecay(effectiveEscrow: bigint, decayRateBps: number): bigint {
    return (effectiveEscrow * BigInt(decayRateBps)) / 10000n;
  }

  calculateMinOffer(effectiveEscrow: bigint, minOfferBps: number): bigint {
    return (effectiveEscrow * BigInt(minOfferBps)) / 10000n;
  }

  calculateProtocolFee(amount: bigint, feeBps: number): bigint {
    return (amount * BigInt(feeBps)) / 10000n;
  }

  calculateEffectiveEscrowAfterDecay(effectiveEscrow: bigint, decayRateBps: number): bigint {
    return effectiveEscrow - this.calculateDecay(effectiveEscrow, decayRateBps);
  }

  // --- Internal ---

  private parseNegotiation(raw: any): Negotiation {
    return {
      buyer: raw[0],
      seller: raw[1],
      sessionId: raw[2],
      status: Number(raw[3]) as NegotiationStatus,
      currentRound: Number(raw[4]),
      currentOfferAmount: raw[5],
      currentOfferBy: raw[6],
      offerSide: Number(raw[7]) as OfferSide,
      serviceHash: raw[8],
      escrowAmount: raw[9],
      effectiveEscrow: raw[10],
      tokenAddress: raw[11],
      maxRounds: Number(raw[12]),
      decayRateBps: Number(raw[13]),
      responseWindow: raw[14],
      globalDeadline: raw[15],
      minOfferBps: Number(raw[16]),
      protocolFeeBps: Number(raw[17]),
      createdAt: raw[18],
      lastOfferAt: raw[19],
      settledAt: raw[20],
      settledAmount: raw[21],
      metadata: raw[22],
    };
  }
}
