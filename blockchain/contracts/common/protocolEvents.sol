// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ProtocolEnums} from "./protocolEnums.sol";

/**
 * @title ProtocolEvents
 * @notice Canonical events shared across the Certisure protocol.
 * @dev
 * These events are the ONLY authoritative source of protocol facts
 * for indexers, off-chain systems, cryptographic workflows, and UIs.
 *
 * Emission rules (MANDATORY):
 * - Events MUST be emitted strictly AFTER successful state mutation.
 * - Events MUST reflect finalized outcomes only.
 */
library ProtocolEvents {

    /*//////////////////////////////////////////////////////////////
                                ROLES
    //////////////////////////////////////////////////////////////*/

    event RoleAssigned(
        address indexed actor,
        address indexed subject,
        uint256 indexed scopeId,
        ProtocolEnums.Role role
    );

    event RoleRevoked(
        address indexed actor,
        address indexed subject,
        uint256 indexed scopeId,
        ProtocolEnums.Role role
    );

    /*//////////////////////////////////////////////////////////////
                          CASE LIFECYCLE
    //////////////////////////////////////////////////////////////*/

    event CaseCreated(
        uint256 indexed caseId,
        address indexed owner
    );

    event CaseActivated(uint256 indexed caseId);

    event TriggerSubmitted(uint256 indexed caseId);

    event CaseUnderReview(
        uint256 indexed caseId,
        address indexed actor
    );

    /*//////////////////////////////////////////////////////////////
                             REVIEW
    //////////////////////////////////////////////////////////////*/

    event ReviewRequested(uint256 indexed caseId);

    event ReviewCompleted(
        uint256 indexed caseId,
        address indexed reviewer,
        ProtocolEnums.Role role,
        bool accepted
    );

    event ReviewAccepted(uint256 indexed caseId);

    event ReviewRejected(uint256 indexed caseId);

    /*//////////////////////////////////////////////////////////////
                          VERIFICATION & RELEASE
    //////////////////////////////////////////////////////////////*/

    event CaseVerified(uint256 indexed caseId);

    event ReleaseAuthorized(uint256 indexed caseId);

    event CaseReleased(uint256 indexed caseId);

    /*//////////////////////////////////////////////////////////////
                          CERTIFICATES
    //////////////////////////////////////////////////////////////*/

    event CertificateIssued(
        uint256 indexed certificateId,
        bytes32 indexed commitmentHash,
        address indexed issuer
    );

    event CertificateActivated(
        uint256 indexed certificateId,
        address indexed actor 
    );

    event CertificateRevoked(
        uint256 indexed certificateId,
        address indexed actor
    );
}
