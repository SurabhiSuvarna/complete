// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ProtocolEnums} from "../common/protocolEnums.sol";

/**
 * @title IRoleRegistry
 * @notice Authoritative interface for protocol role truth.
 * @dev
 * This interface defines role existence and scope semantics.
 * It does NOT define business logic, but implementations MUST
 * enforce the guarantees below to be protocol-conformant.
 *
 * ROLE VALUE SEMANTICS (BINDING):
 * - `role` MUST correspond to a valid ProtocolEnums.Role value
 * - Invalid role values MUST revert
 *
 * SCOPE SEMANTICS (BINDING):
 * - scopeId = 0 represents GLOBAL scope
 * - scopeId > 0 represents an object-scoped role (caseId, certificateId)
 * - Role applicability per scope is enforced by consuming registries
 *
 * AUTHORITY SEMANTICS (BINDING):
 * - Only explicitly authorized protocol components may assign or revoke roles
 * - Authority MUST NOT be derived from implicit storage variables
 *
 * EVENT SEMANTICS (MANDATORY):
 * - ONLY canonical ProtocolEvents may be emitted
 * - Events MUST be emitted strictly AFTER successful mutation
 * - Duplicate RoleAssigned events for the same (subject, scopeId, role)
 *   without an intervening revocation are forbidden
 *
 * READ SEMANTICS:
 * - hasRole MUST return false if the role is not assigned
 * - hasRole MUST revert on invalid role values
 */
interface IRoleRegistry {

    /**
     * @notice Assigns a role to an address within a specific scope.
     * @param subject The address receiving the role
     * @param scopeId The scope in which the role applies
     * @param role The role being assigned (ProtocolEnums.Role)
     *
     * Requirements:
     * - subject MUST be non-zero
     * - role MUST be valid
     * - Assignment authority MUST be explicitly enforced
     * - Emits ProtocolEvents.RoleAssigned AFTER mutation
     */
    function assignRole(address subject, uint256 scopeId, uint8 role) external;

    /**
     * @notice Revokes a role from an address within a specific scope.
     * @param subject The address losing the role
     * @param scopeId The scope from which the role is revoked
     * @param role The role being revoked
     *
     * Requirements:
     * - role MUST be valid
     * - Role MUST already be assigned
     * - Revocation MUST be irreversible for that assignment
     * - Emits ProtocolEvents.RoleRevoked AFTER mutation
     */
    function revokeRole(address subject, uint256 scopeId, uint8 role) external;

    /**
     * @notice Checks whether an address has a role in a scope.
     * @param subject The address to check
     * @param scopeId The scope to query
     * @param role The role to verify
     * @return True if role is assigned, false otherwise
     *
     * Semantics:
     * - MUST revert on invalid role
     * - MUST return false if role is not assigned
     */
    function hasRole(
        address subject,
        uint256 scopeId,
        uint8 role
    ) external view returns (bool);
}
