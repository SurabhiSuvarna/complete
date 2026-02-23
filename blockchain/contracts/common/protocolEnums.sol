// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

/**
 * @title ProtocolEnums
 * @notice Canonical enums shared across Certisure protocol contracts.
 * @dev Enums define state and role identity only — never behavior or authority.
 */
library ProtocolEnums {

    /**
     * @notice Lifecycle states for a Case.
     * @dev
     * - Terminal state: Released
     * - States MUST progress monotonically in order.
     * - No state skipping is permitted by registries.
     */
    enum CaseState {
        Draft,              // Case created but not activated
        Active,             // Case is live and accepting actions
        TriggerSubmitted,   // Trigger proof submitted
        UnderReview,        // Verification in progress
        Verified,           // Trigger verified as valid
        ReleaseAuthorized,  // Release explicitly approved
        Released            // TERMINAL — assets released, no further transitions
    }

    /**
     * @notice Lifecycle states for a Certificate.
     * @dev
     * - Terminal state: Revoked
     * - Revocation MUST be irreversible.
     */
    enum CertificateState {
        Issued,   // Certificate created but not yet active
        Active,   // Certificate is valid and usable
        Revoked   // TERMINAL — permanently invalid
    }

    /**
     * @notice Canonical role identifiers used across protocol domains.
     * @dev
     * Role scope is enforced by registries, NOT by this enum.
     *
     * Expected usage by domain:
     * - Case domain: Owner, Nominee, AccessNominee, Verifier, Reviewer
     * - Certificate domain: Issuer
     *
     * The `None` role MUST represent absence of authority.
     */
    enum Role {
        None,           // Explicit absence of role
        Owner,          // Case owner
        Nominee,        // Asset nominee
        AccessNominee,  // Notification / access-only nominee
        Verifier,       // Verifies trigger evidence
        Reviewer,       // Secondary / oversight verifier
        Issuer          // Certificate issuer
    }
}
