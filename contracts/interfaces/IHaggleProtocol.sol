// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

interface IHaggleProtocol {
    // === Enums ===

    enum NegotiationStatus {
        Created,
        Proposed,
        Countered,
        Accepted,
        Settled,
        Expired,
        Rejected
    }

    enum OfferSide {
        Buyer,
        Seller
    }

    // === Structs ===

    struct NegotiationParams {
        address seller;
        uint256 escrowAmount;
        address tokenAddress;
        bytes32 serviceHash;
        uint8 maxRounds;
        uint16 decayRateBps;
        uint64 responseWindow;
        uint64 globalDeadlineSeconds;
        uint16 minOfferBps;
        bytes metadata;
    }

    // === Events ===

    event NegotiationCreated(
        bytes32 indexed negotiationId,
        address indexed buyer,
        address indexed seller,
        uint256 escrowAmount,
        address tokenAddress,
        uint8 maxRounds,
        uint16 decayRateBps,
        uint64 globalDeadline
    );

    event InvitationAccepted(
        bytes32 indexed negotiationId,
        address indexed seller
    );

    event OfferSubmitted(
        bytes32 indexed negotiationId,
        address indexed offerer,
        uint256 amount,
        uint8 round,
        uint256 effectiveEscrow
    );

    event NegotiationSettled(
        bytes32 indexed negotiationId,
        address indexed buyer,
        address indexed seller,
        uint256 settledAmount,
        uint8 totalRounds,
        uint256 protocolFee,
        uint256 escrowDecayTotal
    );

    event NegotiationExpired(
        bytes32 indexed negotiationId,
        uint256 refundAmount,
        uint8 roundsCompleted
    );

    event NegotiationRejected(
        bytes32 indexed negotiationId,
        address indexed rejectedBy,
        uint256 refundAmount,
        uint8 roundsCompleted
    );

    // === Errors ===

    error InvalidState();
    error Unauthorized();
    error NotYourTurn();
    error NegotiationExpiredError();
    error ResponseWindowExpired();
    error OfferTooLow();
    error OfferExceedsEscrow();
    error MaxRoundsReached();
    error InvalidParams();
    error ProtocolPaused();
    error NegotiationNotExpired();
    error MetadataTooLong();

    // === Core Functions ===

    function createNegotiation(NegotiationParams calldata params) external returns (bytes32);
    function acceptInvitation(bytes32 negotiationId) external;
    function submitOffer(bytes32 negotiationId, uint256 amount, bytes calldata metadata) external;
    function acceptOffer(bytes32 negotiationId) external;
    function rejectNegotiation(bytes32 negotiationId) external;
    function expireNegotiation(bytes32 negotiationId) external;

    // === View Functions ===

    function getNegotiationId(address buyer, address seller, uint64 sessionId) external pure returns (bytes32);
    function isActive(bytes32 negotiationId) external view returns (bool);
    function getEffectiveEscrow(bytes32 negotiationId) external view returns (uint256);
}
