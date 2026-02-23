// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ProtocolEnums} from "../common/protocolEnums.sol";
import {ProtocolEvents} from "../common/protocolEvents.sol";

/**
 * @title ICaseRoleManager
 * @notice Authoritative interface for assigning and managing case-scoped roles.
 * @dev
 * This interface governs WHO may assign WHICH roles and WHEN.
 *
 * It does NOT define:
 * - Role truth (IRoleRegistry)
 * - Case lifecycle (ICaseRegistry)
 *
 * Implementations MUST:
 * - Delegate role truth to IRoleRegistry
 * - Emit ONLY canonical ProtocolEvents
 * - Enforce all requirements below
 *
 * ROLE SEMANTICS (BINDING):
 * - Roles refer to ProtocolEnums.Role values
 * - All roles assigned via this interface are scoped to `caseId`
 *
 * EVENT SEMANTICS (BINDING):
 * - Successful role assignment MUST emit ProtocolEvents.RoleAssigned
 * - Emission MUST occur AFTER mutation
 *
 * TERMINAL CONSTRAINT (BINDING):
 * - No role assignment is permitted once CaseState.Released is reached
 */
interface ICaseRoleManager {

    /**
     * @notice Assigns a Reviewer role to a case.
     *
     * Role:
     * - ProtocolEnums.Role.Reviewer
     *
     * Requirements:
     * - caseId MUST exist
     * - case MUST NOT be in CaseState.Released
     * - case MUST be in Draft or Active
     * - Caller MUST have Owner role scoped to caseId
     *
     * Notes:
     * - Holding Reviewer role does NOT grant verification authority
     * - Separation from Verifier is enforced at action time, not assignment time
     */
    function assignReviewer(uint256 caseId, address reviewer) external;

    /**
     * @notice Assigns a Verifier role to a case.
     *
     * Role:
     * - ProtocolEnums.Role.Verifier
     *
     * Requirements:
     * - caseId MUST exist
     * - case MUST NOT be in CaseState.Released
     * - case MUST be in Draft or Active
     * - Caller MUST have Owner role scoped to caseId
     *
     * Notes:
     * - Verification authority is gated by review outcome, not role exclusivity
     */
    function assignVerifier(uint256 caseId, address verifier) external;

    /**
     * @notice Assigns a Nominee role to a case.
     *
     * Role:
     * - ProtocolEnums.Role.Nominee
     *
     * Requirements:
     * - caseId MUST exist
     * - case MUST NOT be in CaseState.Released
     * - case MUST be in Draft or Active
     * - Caller MUST have Owner role scoped to caseId
     *
     * Explicit constraint:
     * - This function MUST NOT implicitly assign AccessNominee
     * - AccessNominee assignment, if supported, MUST be explicit
     *   and handled by a separate function or interface
     */
    function assignNominee(uint256 caseId, address nominee) external;
}
