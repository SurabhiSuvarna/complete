// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title ProtocolErrors
 * @notice Canonical revert reasons for Certisure protocol.
 * @dev
 * Errors define *why* execution halts, never *how* logic is implemented.
 * Registries MUST use these errors consistently as documented.
 */
library ProtocolErrors {

    /*//////////////////////////////////////////////////////////////
                              AUTHORITY
    //////////////////////////////////////////////////////////////*/

    /// @dev Caller lacks required authority for the action.
    error Unauthorized();

    /// @dev Required role was never assigned for the given scope.
    error RoleNotAssigned();

    /// @dev Role existed but was explicitly revoked.
    error RoleRevoked();

    /*//////////////////////////////////////////////////////////////
                               STATE
    //////////////////////////////////////////////////////////////*/

    /**
     * @dev Action is categorically invalid in the current state.
     */
    error InvalidState();

    /**
     * @dev Transition violates the allowed state machine ordering
     * (e.g., skipping states or moving backwards).
     */
    error InvalidStateTransition();

    /**
     * @dev Any attempt to mutate an object that has reached a terminal state.
     */
    error TerminalStateReached();

    /*//////////////////////////////////////////////////////////////
                      TRIGGER & EVIDENCE PHASE
    //////////////////////////////////////////////////////////////*/

    /// @dev Trigger has already been submitted for this case.
    error TriggerAlreadySubmitted();


    /// @dev Evidence submission attempted before trigger submission.
    error TriggerNotSubmitted();

    /*//////////////////////////////////////////////////////////////
                          REVIEW & VERIFICATION
    //////////////////////////////////////////////////////////////*/

    /// @dev Review has not yet been explicitly requested.
    error ReviewNotRequested();

    /// @dev Review has already been requested and cannot be re-requested.
    error ReviewAlreadyRequested();

    /// @dev Review process has started but is not yet finalized.
    error ReviewNotCompleted();

    /// @dev Review completed with a rejection outcome.
    error ReviewRejected();

    /// @dev Verification attempted without satisfying review requirements.
    error VerificationNotAllowed();

    /*//////////////////////////////////////////////////////////////
                          COMMITMENTS & PROOFS
    //////////////////////////////////////////////////////////////*/

    /// @dev Required commitment does not exist.
    error CommitmentMissing();

    /// @dev Provided data does not match stored commitment.
    error CommitmentMismatch();

    /*//////////////////////////////////////////////////////////////
                          TERMINAL ACTIONS
    //////////////////////////////////////////////////////////////*/

    /// @dev Release already executed; further release attempts forbidden.
    error AlreadyReleased();

    /// @dev Certificate already revoked; revocation is irreversible.
    error AlreadyRevoked();

    /// @dev Release attempted without explicit authorization.
    error ReleaseNotAuthorized();

    /*//////////////////////////////////////////////////////////////
                              INPUT
    //////////////////////////////////////////////////////////////*/

    /// @dev Zero address provided where non-zero is required.
    error ZeroAddress();

    /// @dev Input values violate protocol constraints.
    error InvalidInput();
}
