import { NegotiationStatus } from "./types";

export const STATUS_LABELS: Record<NegotiationStatus, string> = {
  [NegotiationStatus.Created]: "Created",
  [NegotiationStatus.Proposed]: "Proposed",
  [NegotiationStatus.Countered]: "Countered",
  [NegotiationStatus.Accepted]: "Accepted",
  [NegotiationStatus.Settled]: "Settled",
  [NegotiationStatus.Expired]: "Expired",
  [NegotiationStatus.Rejected]: "Rejected",
};

export const TERMINAL_STATUSES = [
  NegotiationStatus.Settled,
  NegotiationStatus.Expired,
  NegotiationStatus.Rejected,
];

export const DEFAULT_MAX_ROUNDS = 10;
export const DEFAULT_DECAY_RATE_BPS = 200;
export const DEFAULT_RESPONSE_WINDOW = 300;
export const DEFAULT_GLOBAL_DEADLINE = 1800;
export const DEFAULT_MIN_OFFER_BPS = 1000;
export const DEFAULT_PROTOCOL_FEE_BPS = 250;
export const BPS_DIVISOR = 10000;
