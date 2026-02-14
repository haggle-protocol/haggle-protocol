// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import "@openzeppelin/contracts/token/ERC20/IERC20.sol";
import "@openzeppelin/contracts/token/ERC20/utils/SafeERC20.sol";
import "@openzeppelin/contracts/utils/ReentrancyGuard.sol";
import "@openzeppelin/contracts/access/Ownable.sol";

/// @title HaggleProtocol
/// @notice On-chain negotiation protocol for autonomous AI agents on Monad/EVM.
///         Implements the Alternating Offers Protocol with escrow decay.
contract HaggleProtocol is ReentrancyGuard, Ownable {
    using SafeERC20 for IERC20;

    // =========================================================================
    // Enums
    // =========================================================================

    enum NegotiationStatus {
        Created,    // 0 — buyer deposited escrow, awaiting seller
        Proposed,   // 1 — buyer submitted offer (or seller accepted invitation)
        Countered,  // 2 — seller submitted counter-offer
        Accepted,   // 3 — (unused in current flow, settle happens in acceptOffer)
        Settled,    // 4 — funds distributed
        Expired,    // 5 — deadline passed
        Rejected    // 6 — explicitly cancelled
    }

    enum OfferSide {
        Buyer,
        Seller
    }

    // =========================================================================
    // Structs
    // =========================================================================

    struct Negotiation {
        address buyer;
        address seller;
        uint64 sessionId;
        NegotiationStatus status;
        uint8 currentRound;
        uint256 currentOfferAmount;
        address currentOfferBy;
        OfferSide offerSide;
        bytes32 serviceHash;
        uint256 escrowAmount;
        uint256 effectiveEscrow;
        address tokenAddress;
        uint8 maxRounds;
        uint16 decayRateBps;
        uint64 responseWindow;
        uint64 globalDeadline;
        uint16 minOfferBps;
        uint16 protocolFeeBps;
        uint64 createdAt;
        uint64 lastOfferAt;
        uint64 settledAt;
        uint256 settledAmount;
        bytes metadata;
    }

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

    struct ProtocolConfig {
        address treasury;
        uint16 defaultProtocolFeeBps;
        uint256 minEscrow;
        uint256 totalNegotiations;
        uint256 totalSettledVolume;
        uint256 totalFeesCollected;
        bool isPaused;
    }

    // =========================================================================
    // State
    // =========================================================================

    mapping(bytes32 => Negotiation) internal _negotiations;
    mapping(address => uint64) public sessionCounters;
    ProtocolConfig public config;

    // =========================================================================
    // Events
    // =========================================================================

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

    // =========================================================================
    // Errors
    // =========================================================================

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

    // =========================================================================
    // Constructor
    // =========================================================================

    constructor(
        address treasury_,
        uint16 defaultProtocolFeeBps_,
        uint256 minEscrow_
    ) Ownable(msg.sender) {
        if (treasury_ == address(0)) revert InvalidParams();
        if (defaultProtocolFeeBps_ > 500) revert InvalidParams();

        config.treasury = treasury_;
        config.defaultProtocolFeeBps = defaultProtocolFeeBps_;
        config.minEscrow = minEscrow_;
    }

    // =========================================================================
    // Modifiers
    // =========================================================================

    modifier whenNotPaused() {
        if (config.isPaused) revert ProtocolPaused();
        _;
    }

    // =========================================================================
    // Core Functions
    // =========================================================================

    /// @notice Create a new negotiation and deposit escrow.
    function createNegotiation(
        NegotiationParams calldata params
    ) external nonReentrant whenNotPaused returns (bytes32 negotiationId) {
        if (params.seller == address(0) || params.seller == msg.sender) revert InvalidParams();
        if (params.escrowAmount < config.minEscrow) revert InvalidParams();
        if (params.maxRounds == 0 || params.maxRounds > 20) revert InvalidParams();
        if (params.decayRateBps > 1000) revert InvalidParams();
        if (params.responseWindow < 60 || params.responseWindow > 3600) revert InvalidParams();
        if (params.globalDeadlineSeconds < 60 || params.globalDeadlineSeconds > 86400) revert InvalidParams();
        if (params.metadata.length > 256) revert MetadataTooLong();

        uint64 sessionId = sessionCounters[msg.sender]++;
        negotiationId = getNegotiationId(msg.sender, params.seller, sessionId);

        Negotiation storage neg = _negotiations[negotiationId];
        // Ensure slot is empty (no overwrite)
        if (neg.buyer != address(0)) revert InvalidParams();

        neg.buyer = msg.sender;
        neg.seller = params.seller;
        neg.sessionId = sessionId;
        neg.status = NegotiationStatus.Created;
        neg.escrowAmount = params.escrowAmount;
        neg.effectiveEscrow = params.escrowAmount;
        neg.tokenAddress = params.tokenAddress;
        neg.serviceHash = params.serviceHash;
        neg.maxRounds = params.maxRounds;
        neg.decayRateBps = params.decayRateBps;
        neg.responseWindow = params.responseWindow;
        neg.globalDeadline = uint64(block.timestamp) + params.globalDeadlineSeconds;
        neg.minOfferBps = params.minOfferBps > 0 ? params.minOfferBps : 1000;
        neg.protocolFeeBps = config.defaultProtocolFeeBps;
        neg.createdAt = uint64(block.timestamp);
        neg.metadata = params.metadata;

        IERC20(params.tokenAddress).safeTransferFrom(msg.sender, address(this), params.escrowAmount);

        config.totalNegotiations++;

        emit NegotiationCreated(
            negotiationId,
            msg.sender,
            params.seller,
            params.escrowAmount,
            params.tokenAddress,
            params.maxRounds,
            params.decayRateBps,
            neg.globalDeadline
        );
    }

    /// @notice Seller accepts the invitation. Created → Proposed.
    function acceptInvitation(bytes32 negotiationId) external nonReentrant whenNotPaused {
        Negotiation storage neg = _negotiations[negotiationId];

        if (neg.status != NegotiationStatus.Created) revert InvalidState();
        if (msg.sender != neg.seller) revert Unauthorized();
        if (block.timestamp >= neg.globalDeadline) revert NegotiationExpiredError();

        neg.status = NegotiationStatus.Proposed;
        neg.lastOfferAt = uint64(block.timestamp);

        emit InvitationAccepted(negotiationId, msg.sender);
    }

    /// @notice Submit an offer or counter-offer. Applies escrow decay.
    function submitOffer(
        bytes32 negotiationId,
        uint256 amount,
        bytes calldata metadata
    ) external nonReentrant whenNotPaused {
        Negotiation storage neg = _negotiations[negotiationId];

        // Validate state
        if (neg.status != NegotiationStatus.Proposed &&
            neg.status != NegotiationStatus.Countered) revert InvalidState();

        // Validate caller
        bool isBuyer = msg.sender == neg.buyer;
        bool isSeller = msg.sender == neg.seller;
        if (!isBuyer && !isSeller) revert Unauthorized();

        // Enforce alternating turns
        if (neg.currentRound > 0) {
            if (neg.offerSide == OfferSide.Buyer && isBuyer) revert NotYourTurn();
            if (neg.offerSide == OfferSide.Seller && isSeller) revert NotYourTurn();
        }

        // Validate deadlines
        if (block.timestamp >= neg.globalDeadline) revert NegotiationExpiredError();
        if (neg.lastOfferAt > 0 &&
            block.timestamp >= neg.lastOfferAt + neg.responseWindow) revert ResponseWindowExpired();

        // Validate round limit
        if (neg.currentRound >= neg.maxRounds) revert MaxRoundsReached();

        // Apply escrow decay BEFORE validation
        uint256 decay = (neg.effectiveEscrow * neg.decayRateBps) / 10000;
        neg.effectiveEscrow -= decay;

        // Validate offer amount against new effective escrow
        uint256 minOffer = (neg.effectiveEscrow * neg.minOfferBps) / 10000;
        if (amount < minOffer) revert OfferTooLow();
        if (amount > neg.effectiveEscrow) revert OfferExceedsEscrow();

        // Update state
        neg.currentOfferAmount = amount;
        neg.currentOfferBy = msg.sender;
        neg.offerSide = isBuyer ? OfferSide.Buyer : OfferSide.Seller;
        neg.currentRound++;
        neg.lastOfferAt = uint64(block.timestamp);

        if (metadata.length > 0 && metadata.length <= 256) {
            neg.metadata = metadata;
        }

        neg.status = isBuyer ? NegotiationStatus.Proposed : NegotiationStatus.Countered;

        emit OfferSubmitted(
            negotiationId,
            msg.sender,
            amount,
            neg.currentRound,
            neg.effectiveEscrow
        );
    }

    /// @notice Accept the current offer. Settles the negotiation and distributes funds.
    function acceptOffer(bytes32 negotiationId) external nonReentrant whenNotPaused {
        Negotiation storage neg = _negotiations[negotiationId];

        if (neg.status != NegotiationStatus.Proposed &&
            neg.status != NegotiationStatus.Countered) revert InvalidState();

        // Acceptor must be the OTHER party
        if (msg.sender == neg.currentOfferBy) revert NotYourTurn();
        if (msg.sender != neg.buyer && msg.sender != neg.seller) revert Unauthorized();

        if (block.timestamp >= neg.globalDeadline) revert NegotiationExpiredError();

        uint256 settleAmount = neg.currentOfferAmount;
        uint256 fee = (settleAmount * neg.protocolFeeBps) / 10000;
        uint256 sellerReceives = settleAmount - fee;
        // buyerRefund = escrowAmount - settledAmount (NOT effectiveEscrow)
        uint256 buyerRefund = neg.escrowAmount - settleAmount;

        // Checks-effects-interactions: update state BEFORE transfers
        neg.status = NegotiationStatus.Settled;
        neg.settledAmount = settleAmount;
        neg.settledAt = uint64(block.timestamp);

        config.totalSettledVolume += settleAmount;
        config.totalFeesCollected += fee;

        uint256 totalDecay = neg.escrowAmount - neg.effectiveEscrow;

        // Transfer to seller
        IERC20(neg.tokenAddress).safeTransfer(neg.seller, sellerReceives);

        // Transfer fee to treasury
        if (fee > 0) {
            IERC20(neg.tokenAddress).safeTransfer(config.treasury, fee);
        }

        // Refund remaining escrow to buyer
        if (buyerRefund > 0) {
            IERC20(neg.tokenAddress).safeTransfer(neg.buyer, buyerRefund);
        }

        emit NegotiationSettled(
            negotiationId,
            neg.buyer,
            neg.seller,
            settleAmount,
            neg.currentRound,
            fee,
            totalDecay
        );
    }

    /// @notice Reject the negotiation. Full escrowAmount returned to buyer.
    function rejectNegotiation(bytes32 negotiationId) external nonReentrant {
        Negotiation storage neg = _negotiations[negotiationId];

        if (msg.sender != neg.buyer && msg.sender != neg.seller) revert Unauthorized();
        if (neg.status == NegotiationStatus.Settled ||
            neg.status == NegotiationStatus.Expired ||
            neg.status == NegotiationStatus.Rejected) revert InvalidState();

        // Return full escrowAmount (not effectiveEscrow)
        uint256 refund = neg.escrowAmount;

        neg.status = NegotiationStatus.Rejected;

        IERC20(neg.tokenAddress).safeTransfer(neg.buyer, refund);

        emit NegotiationRejected(negotiationId, msg.sender, refund, neg.currentRound);
    }

    /// @notice Permissionless: anyone can expire a past-deadline negotiation.
    function expireNegotiation(bytes32 negotiationId) external nonReentrant {
        Negotiation storage neg = _negotiations[negotiationId];

        if (neg.status == NegotiationStatus.Settled ||
            neg.status == NegotiationStatus.Expired ||
            neg.status == NegotiationStatus.Rejected) revert InvalidState();

        bool isGlobalExpired = block.timestamp >= neg.globalDeadline;
        bool isResponseExpired = neg.lastOfferAt > 0 &&
            block.timestamp >= neg.lastOfferAt + neg.responseWindow;

        if (!isGlobalExpired && !isResponseExpired) revert NegotiationNotExpired();

        // Return full escrowAmount (not effectiveEscrow)
        uint256 refund = neg.escrowAmount;

        neg.status = NegotiationStatus.Expired;

        IERC20(neg.tokenAddress).safeTransfer(neg.buyer, refund);

        emit NegotiationExpired(negotiationId, refund, neg.currentRound);
    }

    // =========================================================================
    // View Functions
    // =========================================================================

    /// @notice Derive a unique negotiation ID from buyer, seller, sessionId.
    function getNegotiationId(
        address buyer,
        address seller,
        uint64 sessionId
    ) public pure returns (bytes32) {
        return keccak256(abi.encodePacked(buyer, seller, sessionId));
    }

    /// @notice Get full negotiation data.
    function getNegotiation(bytes32 negotiationId)
        external view returns (Negotiation memory)
    {
        return _negotiations[negotiationId];
    }

    /// @notice Check if a negotiation is in an active (non-terminal) state.
    function isActive(bytes32 negotiationId) external view returns (bool) {
        NegotiationStatus s = _negotiations[negotiationId].status;
        return s == NegotiationStatus.Created ||
               s == NegotiationStatus.Proposed ||
               s == NegotiationStatus.Countered;
    }

    /// @notice Get the current effective escrow (after decay).
    function getEffectiveEscrow(bytes32 negotiationId) external view returns (uint256) {
        return _negotiations[negotiationId].effectiveEscrow;
    }

    // =========================================================================
    // Admin Functions
    // =========================================================================

    function pause() external onlyOwner {
        config.isPaused = true;
    }

    function unpause() external onlyOwner {
        config.isPaused = false;
    }

    function updateTreasury(address newTreasury) external onlyOwner {
        if (newTreasury == address(0)) revert InvalidParams();
        config.treasury = newTreasury;
    }

    function updateMinEscrow(uint256 newMinEscrow) external onlyOwner {
        config.minEscrow = newMinEscrow;
    }
}
