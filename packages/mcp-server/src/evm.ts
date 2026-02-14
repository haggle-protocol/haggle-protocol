import { ethers, Contract } from "ethers";
import { CHAINS } from "./chains";

export const HAGGLE_ABI = [
  "function createNegotiation(tuple(address seller, uint256 escrowAmount, address tokenAddress, bytes32 serviceHash, uint8 maxRounds, uint16 decayRateBps, uint64 responseWindow, uint64 globalDeadlineSeconds, uint16 minOfferBps, bytes metadata) params) external returns (bytes32)",
  "function acceptInvitation(bytes32 negotiationId) external",
  "function submitOffer(bytes32 negotiationId, uint256 amount, bytes metadata) external",
  "function acceptOffer(bytes32 negotiationId) external",
  "function rejectNegotiation(bytes32 negotiationId) external",
  "function expireNegotiation(bytes32 negotiationId) external",
  "function getNegotiation(bytes32 negotiationId) external view returns (tuple(address buyer, address seller, uint64 sessionId, uint8 status, uint8 currentRound, uint256 currentOfferAmount, address currentOfferBy, uint8 offerSide, bytes32 serviceHash, uint256 escrowAmount, uint256 effectiveEscrow, address tokenAddress, uint8 maxRounds, uint16 decayRateBps, uint64 responseWindow, uint64 globalDeadline, uint16 minOfferBps, uint16 protocolFeeBps, uint64 createdAt, uint64 lastOfferAt, uint64 settledAt, uint256 settledAmount, bytes metadata))",
  "function isActive(bytes32 negotiationId) external view returns (bool)",
  "function getEffectiveEscrow(bytes32 negotiationId) external view returns (uint256)",
  "function config() external view returns (address treasury, uint16 defaultProtocolFeeBps, uint256 minEscrow, uint256 totalNegotiations, uint256 totalSettledVolume, uint256 totalFeesCollected, bool isPaused)",
  "event NegotiationCreated(bytes32 indexed negotiationId, address indexed buyer, address indexed seller, uint256 escrowAmount, address tokenAddress, uint8 maxRounds, uint16 decayRateBps, uint64 globalDeadline)",
  "event OfferSubmitted(bytes32 indexed negotiationId, address indexed offerer, uint256 amount, uint8 round, uint256 effectiveEscrow)",
];

export const ERC20_ABI = [
  "function approve(address spender, uint256 amount) external returns (bool)",
  "function allowance(address owner, address spender) external view returns (uint256)",
  "function balanceOf(address account) external view returns (uint256)",
  "function symbol() external view returns (string)",
  "function decimals() external view returns (uint8)",
];

const STATUS_LABELS = ["Created", "Proposed", "Countered", "Accepted", "Settled", "Expired", "Rejected"];

export function getEVMProvider(chain: string, customRpc?: string): ethers.JsonRpcProvider {
  if (customRpc) return new ethers.JsonRpcProvider(customRpc);
  const preset = CHAINS[chain];
  if (!preset) throw new Error(`Unknown chain: ${chain}. Available: ${Object.keys(CHAINS).join(", ")}`);
  return new ethers.JsonRpcProvider(preset.rpc);
}

export function getEVMContract(chain: string, customRpc?: string, customContract?: string): Contract {
  const provider = getEVMProvider(chain, customRpc);
  const addr = customContract || CHAINS[chain]?.contractAddress;
  if (!addr) throw new Error(`No contract address for chain: ${chain}`);
  return new Contract(addr, HAGGLE_ABI, provider);
}

export function getEVMSigner(privateKey: string, chain: string, customRpc?: string): ethers.Wallet {
  const provider = getEVMProvider(chain, customRpc);
  return new ethers.Wallet(privateKey, provider);
}

export function formatEVMNegotiation(raw: any): Record<string, string> {
  return {
    buyer: raw[0],
    seller: raw[1],
    sessionId: raw[2].toString(),
    status: STATUS_LABELS[Number(raw[3])] || `Unknown(${raw[3]})`,
    currentRound: raw[4].toString(),
    currentOfferAmount: raw[5].toString(),
    currentOfferBy: raw[6],
    offerSide: Number(raw[7]) === 0 ? "Buyer" : "Seller",
    serviceHash: raw[8],
    escrowAmount: raw[9].toString(),
    effectiveEscrow: raw[10].toString(),
    tokenAddress: raw[11],
    maxRounds: raw[12].toString(),
    decayRateBps: raw[13].toString(),
    responseWindow: raw[14].toString(),
    globalDeadline: new Date(Number(raw[15]) * 1000).toISOString(),
    minOfferBps: raw[16].toString(),
    protocolFeeBps: raw[17].toString(),
    createdAt: new Date(Number(raw[18]) * 1000).toISOString(),
    lastOfferAt: Number(raw[19]) > 0 ? new Date(Number(raw[19]) * 1000).toISOString() : "N/A",
    settledAt: Number(raw[20]) > 0 ? new Date(Number(raw[20]) * 1000).toISOString() : "N/A",
    settledAmount: raw[21].toString(),
    metadata: raw[22],
  };
}
