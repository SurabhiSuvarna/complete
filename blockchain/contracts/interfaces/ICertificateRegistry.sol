// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ProtocolEnums} from "../common/protocolEnums.sol";

/**
 * @title ICertificateRegistry
 * @notice Authoritative interface for certificate lifecycle management.
 * @dev
 * This interface defines the ONLY valid behavior for certificates.
 * Implementations deviating from these guarantees are NON-CONFORMANT.
 *
 * Canonical state machine (no skipping, monotonic):
 * Issued → Active → Revoked (TERMINAL)
 *
 * GLOBAL GUARANTEES:
 * - A certificate MUST exist before any mutation or query
 * - Non-existent certificates MUST revert with InvalidInput
 * - Revoked is terminal and irreversible
 * - Commitment hash is immutable
 * - Re-issuance ALWAYS creates a new certificateId
 *
 * ROLE SEMANTICS (BINDING):
 * - The caller of issueCertificate() MUST become the Issuer
 * - Issuer role is scoped to certificateId
 * - Only the Issuer may mutate certificate state
 * - RoleRegistry is the authoritative source of issuer authority
 * - Issuer role MUST be revoked when the certificate is revoked
 *
 * EVENT SEMANTICS (MANDATORY):
 * - ONLY canonical ProtocolEvents may be emitted
 * - Events MUST be emitted strictly AFTER successful state mutation
 * - Duplicate or speculative events are forbidden
 *
 * READ SEMANTICS (CONSISTENT):
 * - ALL read functions MUST revert on non-existent certificateId
 */
interface ICertificateRegistry {

    /**
     * @notice Issues a new certificate.
     * @param commitmentHash Cryptographic commitment of certificate data
     * @return certificateId Newly assigned certificate identifier
     *
     * State transition:
     * - (non-existent) → Issued
     *
     * Requirements:
     * - commitmentHash MUST be non-zero
     * - certificateId MUST be unique and never reused
     * - Initializes certificate in Issued state
     * - Caller MUST be assigned Issuer role (certificate-scoped)
     * - Emits ProtocolEvents.CertificateIssued AFTER state mutation
     */
    function issueCertificate(bytes32 commitmentHash)
        external
        returns (uint256 certificateId);

    /**
     * @notice Activates an issued certificate.
     * @param certificateId Certificate to activate
     *
     * State transition:
     * - Issued → Active
     *
     * Requirements:
     * - certificate MUST exist
     * - certificate MUST be in Issued state
     * - caller MUST have Issuer role for certificateId
     * - MUST revert with InvalidState if not Issued
     * - MUST revert with TerminalStateReached if Revoked
     * - Emits ProtocolEvents.CertificateActivated AFTER mutation
     */
    function activateCertificate(uint256 certificateId) external;

    /**
     * @notice Revokes a certificate (terminal).
     * @param certificateId Certificate to revoke
     *
     * State transition:
     * - Issued|Active → Revoked (TERMINAL)
     *
     * Requirements:
     * - certificate MUST exist
     * - certificate MUST NOT already be Revoked
     * - caller MUST have Issuer role for certificateId
     * - Revocation is irreversible
     * - Issuer role MUST be revoked atomically
     * - Emits ProtocolEvents.CertificateRevoked AFTER mutation
     */
    function revokeCertificate(uint256 certificateId) external;

    /**
     * @notice Returns the current state of a certificate.
     * @param certificateId Certificate to query
     * @return CertificateState enum value
     *
     * Requirements:
     * - certificate MUST exist
     * - MUST revert with InvalidInput on non-existence
     */
    function getCertificateState(uint256 certificateId)
        external
        view
        returns (ProtocolEnums.CertificateState);

    /**
     * @notice Checks whether a certificate is currently valid.
     * @param certificateId Certificate to verify
     * @return True iff certificate exists AND state == Active
     *
     * Requirements:
     * - certificate MUST exist
     * - MUST revert with InvalidInput on non-existence
     * - Active is the ONLY valid state
     */
    function isCertificateValid(uint256 certificateId)
        external
        view
        returns (bool);
}
