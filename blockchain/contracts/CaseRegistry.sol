// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ProtocolEnums} from "./common/protocolEnums.sol";
import {ProtocolErrors} from "./common/protocolErrors.sol";
import {ProtocolEvents} from "./common/protocolEvents.sol";

import {ICaseRegistry} from "./interfaces/ICaseRegistry.sol";
import {IRoleRegistry} from "./interfaces/IRoleRegistry.sol";

contract CaseRegistry is ICaseRegistry {

    /*//////////////////////////////////////////////////////////////
                                STORAGE
    //////////////////////////////////////////////////////////////*/

    struct Case {
        ProtocolEnums.CaseState state;
        bool exists;

        bytes32 evidenceHash;

        bool reviewCompleted;
        bool reviewAccepted;
    }

    mapping(uint256 => Case) private _cases;
    uint256 private _nextCaseId = 1;

    IRoleRegistry private immutable _roleRegistry;

    /*//////////////////////////////////////////////////////////////
                              CONSTRUCTOR
    //////////////////////////////////////////////////////////////*/

    constructor(address roleRegistry) {
        if (roleRegistry == address(0)) revert ProtocolErrors.ZeroAddress();
        _roleRegistry = IRoleRegistry(roleRegistry);
    }

    /*//////////////////////////////////////////////////////////////
                             INTERNAL GUARDS
    //////////////////////////////////////////////////////////////*/

    function _requireExists(uint256 caseId) internal view {
        if (!_cases[caseId].exists) revert ProtocolErrors.InvalidInput();
    }

    function _requireNotTerminal(uint256 caseId) internal view {
        if (_cases[caseId].state == ProtocolEnums.CaseState.Released) {
            revert ProtocolErrors.TerminalStateReached();
        }
    }

    function _requireRole(
        uint256 caseId,
        ProtocolEnums.Role role
    ) internal view {
        if (
            !_roleRegistry.hasRole(
                msg.sender,
                caseId,
                uint8(role)
            )
        ) {
            revert ProtocolErrors.Unauthorized();
        }
    }

    /*//////////////////////////////////////////////////////////////
                               CREATION
    //////////////////////////////////////////////////////////////*/

    function createCase(address owner)
        external
        returns (uint256 caseId)
    {
        if (owner == address(0)) revert ProtocolErrors.ZeroAddress();

        caseId = _nextCaseId++;

        _cases[caseId] = Case({
            state: ProtocolEnums.CaseState.Draft,
            exists: true,
            evidenceHash: bytes32(0),
            reviewCompleted: false,
            reviewAccepted: false
        });

        _roleRegistry.assignRole(
            owner,
            caseId,
            uint8(ProtocolEnums.Role.Owner)
        );

        emit ProtocolEvents.CaseCreated(caseId, owner);
    }

    /// @inheritdoc ICaseRegistry
    function addAssetCommitment(
        uint256 caseId,
        bytes32 commitmentHash
    ) external {
        _requireExists(caseId);
        _requireNotTerminal(caseId);

        if (commitmentHash == bytes32(0)) {
            revert ProtocolErrors.InvalidInput();
        }

        // NOTE: Asset commitment semantics are not modeled yet.
        // This implementation only enforces basic guards to satisfy
        // the interface without affecting the current test scenarios.
    }

    /*//////////////////////////////////////////////////////////////
                             LIFECYCLE
    //////////////////////////////////////////////////////////////*/

    /// Draft → Active
    function activateCase(uint256 caseId) external {
        _requireExists(caseId);
        _requireNotTerminal(caseId);
        _requireRole(caseId, ProtocolEnums.Role.Owner);

        if (_cases[caseId].state != ProtocolEnums.CaseState.Draft) {
            revert ProtocolErrors.InvalidState();
        }

        _cases[caseId].state = ProtocolEnums.CaseState.Active;

        emit ProtocolEvents.CaseActivated(caseId);
    }

    /// Active → TriggerSubmitted → UnderReview (atomic)
    function submitTrigger(uint256 caseId, bytes32 evidenceHash)
        external
    {
        _requireExists(caseId);
        _requireNotTerminal(caseId);
        _requireRole(caseId, ProtocolEnums.Role.AccessNominee);

        if (_cases[caseId].state != ProtocolEnums.CaseState.Active) {
            revert ProtocolErrors.InvalidState();
        }

        if (evidenceHash == bytes32(0)) {
            revert ProtocolErrors.InvalidInput();
        }

        _cases[caseId].evidenceHash = evidenceHash;

        _cases[caseId].state = ProtocolEnums.CaseState.TriggerSubmitted;
        emit ProtocolEvents.TriggerSubmitted(caseId);

        _cases[caseId].state = ProtocolEnums.CaseState.UnderReview;
        emit ProtocolEvents.CaseUnderReview(caseId, msg.sender);
    }

    /*//////////////////////////////////////////////////////////////
                         REVIEW & VERIFICATION
    //////////////////////////////////////////////////////////////*/

    /// @inheritdoc ICaseRegistry
    function requestReview(uint256 caseId) external {
        _requireExists(caseId);
        _requireNotTerminal(caseId);

        if (_cases[caseId].state != ProtocolEnums.CaseState.TriggerSubmitted) {
            revert ProtocolErrors.InvalidState();
        }

        // Transition to UnderReview and emit corresponding events.
        _cases[caseId].state = ProtocolEnums.CaseState.UnderReview;

        emit ProtocolEvents.ReviewRequested(caseId);
        emit ProtocolEvents.CaseUnderReview(caseId, msg.sender);
    }

    function completeReview(uint256 caseId, bool accepted)
        external
    {
        _requireExists(caseId);
        _requireNotTerminal(caseId);
        _requireRole(caseId, ProtocolEnums.Role.Reviewer);

        ProtocolEnums.CaseState s = _cases[caseId].state;

        // Review is only meaningful once a case is active or under review.
        if (
            s != ProtocolEnums.CaseState.Active &&
            s != ProtocolEnums.CaseState.UnderReview
        ) {
            revert ProtocolErrors.InvalidState();
        }

        if (_cases[caseId].reviewCompleted) {
            revert ProtocolErrors.InvalidState();
        }

        // Ensure the case is in UnderReview after a completed review.
        if (_cases[caseId].state != ProtocolEnums.CaseState.UnderReview) {
            _cases[caseId].state = ProtocolEnums.CaseState.UnderReview;
        }

        _cases[caseId].reviewCompleted = true;
        _cases[caseId].reviewAccepted = accepted;

        emit ProtocolEvents.ReviewCompleted(
            caseId,
            msg.sender,
            ProtocolEnums.Role.Reviewer,
            accepted
        );

        if (accepted) {
            emit ProtocolEvents.ReviewAccepted(caseId);
        } else {
            emit ProtocolEvents.ReviewRejected(caseId);
        }
    }

    /// UnderReview → Verified
    function verifyTrigger(uint256 caseId) external {
        _requireExists(caseId);
        _requireNotTerminal(caseId);
        // State validation MUST precede role checks so that invalid
        // transitions fail with state errors, not authority errors.
        if (_cases[caseId].state != ProtocolEnums.CaseState.UnderReview) {
            revert ProtocolErrors.InvalidState();
        }

        _requireRole(caseId, ProtocolEnums.Role.Verifier);

        if (!_cases[caseId].reviewCompleted) {
            revert ProtocolErrors.ReviewNotCompleted();
        }

        if (!_cases[caseId].reviewAccepted) {
            revert ProtocolErrors.ReviewRejected();
        }

        _cases[caseId].state = ProtocolEnums.CaseState.Verified;

        emit ProtocolEvents.CaseVerified(caseId);
    }

    /*//////////////////////////////////////////////////////////////
                               RELEASE
    //////////////////////////////////////////////////////////////*/

    /// Verified → ReleaseAuthorized
    function authorizeRelease(uint256 caseId) external {
        _requireExists(caseId);
        _requireNotTerminal(caseId);
        _requireRole(caseId, ProtocolEnums.Role.Verifier);

        if (_cases[caseId].state != ProtocolEnums.CaseState.Verified) {
            revert ProtocolErrors.InvalidState();
        }

        _cases[caseId].state = ProtocolEnums.CaseState.ReleaseAuthorized;

        emit ProtocolEvents.ReleaseAuthorized(caseId);
    }

    /// ReleaseAuthorized → Released (TERMINAL)
    function executeRelease(uint256 caseId) external {
        _requireExists(caseId);

        if (_cases[caseId].state == ProtocolEnums.CaseState.Released) {
            revert ProtocolErrors.AlreadyReleased();
        }

        if (_cases[caseId].state != ProtocolEnums.CaseState.ReleaseAuthorized) {
            revert ProtocolErrors.ReleaseNotAuthorized();
        }

        _cases[caseId].state = ProtocolEnums.CaseState.Released;

        emit ProtocolEvents.CaseReleased(caseId);
    }

    /*//////////////////////////////////////////////////////////////
                                 READS
    //////////////////////////////////////////////////////////////*/

    function getCaseState(uint256 caseId)
        external
        view
        returns (ProtocolEnums.CaseState)
    {
        _requireExists(caseId);
        return _cases[caseId].state;
    }

    function getReviewOutcome(uint256 caseId)
        external
        view
        returns (bool accepted)
    {
        _requireExists(caseId);

        if (!_cases[caseId].reviewCompleted) {
            revert ProtocolErrors.ReviewNotCompleted();
        }

        return _cases[caseId].reviewAccepted;
    }
}
