// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ProtocolEnums} from "../common/protocolEnums.sol";

/**
 * @title ICaseRegistry
 * @notice Authoritative interface for Case lifecycle management.
 * @dev
 * This interface defines the ONLY valid Case state machine and
 * all auxiliary protocol-visible state required to enforce it.
 */

 /**
 * TERMINAL ROLE SEMANTICS (BINDING):
 * - Case-scoped roles (Owner, Nominee, AccessNominee, Reviewer, Verifier)
 *   persist after CaseState.Released.
 * - Persisted roles are historical only and MUST NOT be used to
 *   authorize any post-terminal behavior.
 * - No state transition or mutation is permitted after Released,
 *   regardless of role presence.
 */

interface ICaseRegistry {

    /*//////////////////////////////////////////////////////////////
                             CREATION
    //////////////////////////////////////////////////////////////*/

    function createCase(address owner) external returns (uint256 caseId);

    /*//////////////////////////////////////////////////////////////
                             LIFECYCLE
    //////////////////////////////////////////////////////////////*/

    /// Draft → Active
    function activateCase(uint256 caseId) external;

    /// Draft, Active
    function addAssetCommitment(uint256 caseId, bytes32 commitmentHash) external;

    /// Active → TriggerSubmitted
    function submitTrigger(uint256 caseId, bytes32 evidenceHash) external;

    /// TriggerSubmitted

    /// TriggerSubmitted → UnderReview
    function requestReview(uint256 caseId) external;

    /*//////////////////////////////////////////////////////////////
                          REVIEW & VERIFICATION
    //////////////////////////////////////////////////////////////*/

    /// Completes review; emits ReviewAccepted or ReviewRejected
    function completeReview(uint256 caseId, bool accepted) external;

    /// UnderReview → Verified
    function verifyTrigger(uint256 caseId) external;

    /*//////////////////////////////////////////////////////////////
                          RELEASE
    //////////////////////////////////////////////////////////////*/

    /// Verified → ReleaseAuthorized
    function authorizeRelease(uint256 caseId) external;

    /// ReleaseAuthorized → Released (TERMINAL)
    function executeRelease(uint256 caseId) external;

    /*//////////////////////////////////////////////////////////////
                              READS
    //////////////////////////////////////////////////////////////*/

    function getCaseState(uint256 caseId)
        external
        view
        returns (ProtocolEnums.CaseState);

    function getReviewOutcome(uint256 caseId)
        external
        view
        returns (bool accepted);
}
