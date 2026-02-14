import { BPS_DIVISOR } from "./constants";

export function calculateDecayBps(effectiveEscrow: string, decayRateBps: number): string {
  return (BigInt(effectiveEscrow) * BigInt(decayRateBps) / BigInt(BPS_DIVISOR)).toString();
}

export function calculateMinOfferBps(effectiveEscrow: string, minOfferBps: number): string {
  return (BigInt(effectiveEscrow) * BigInt(minOfferBps) / BigInt(BPS_DIVISOR)).toString();
}

export function calculateProtocolFeeBps(amount: string, feeBps: number): string {
  return (BigInt(amount) * BigInt(feeBps) / BigInt(BPS_DIVISOR)).toString();
}
