// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ProtocolEnums} from "./common/protocolEnums.sol";
import {ProtocolErrors} from "./common/protocolErrors.sol";
import {ProtocolEvents} from "./common/protocolEvents.sol";

import {ICertificateRegistry} from "./interfaces/ICertificateRegistry.sol";
import {IRoleRegistry} from "./interfaces/IRoleRegistry.sol";

contract CertificateRegistry is ICertificateRegistry {

    struct Certificate {
        ProtocolEnums.CertificateState state;
        bytes32 commitmentHash;   // Immutable
        bool exists;              // Explicit existence flag
    }

    mapping(uint256 => Certificate) private _certificates;
    uint256 private _nextCertificateId = 1;

    IRoleRegistry private immutable _roleRegistry;

    constructor(address roleRegistry) {
        if (roleRegistry == address(0)) {
            revert ProtocolErrors.ZeroAddress();
        }
        _roleRegistry = IRoleRegistry(roleRegistry);
    }

    /*//////////////////////////////////////////////////////////////
                             INTERNAL
    //////////////////////////////////////////////////////////////*/

    function _requireExists(uint256 certificateId) internal view {
        if (!_certificates[certificateId].exists) {
            revert ProtocolErrors.InvalidInput();
        }
    }

    function _requireNotTerminal(uint256 certificateId) internal view {
        if (_certificates[certificateId].state == ProtocolEnums.CertificateState.Revoked) {
            revert ProtocolErrors.TerminalStateReached();
        }
    }

    function _requireIssuer(uint256 certificateId) internal view {
        if (
            !_roleRegistry.hasRole(
                msg.sender,
                certificateId,
                uint8(ProtocolEnums.Role.Issuer)
            )
        ) {
            revert ProtocolErrors.Unauthorized();
        }
    }

    /*//////////////////////////////////////////////////////////////
                             ISSUE
    //////////////////////////////////////////////////////////////*/

    function issueCertificate(bytes32 commitmentHash)
        external
        returns (uint256 certificateId)
    {
        if (commitmentHash == bytes32(0)) {
            revert ProtocolErrors.InvalidInput();
        }

        certificateId = _nextCertificateId++;

        Certificate storage cert = _certificates[certificateId];
        cert.exists = true;
        cert.state = ProtocolEnums.CertificateState.Issued;
        cert.commitmentHash = commitmentHash;

        _roleRegistry.assignRole(
            msg.sender,
            certificateId,
            uint8(ProtocolEnums.Role.Issuer)
        );

        emit ProtocolEvents.CertificateIssued(certificateId, commitmentHash, msg.sender);
    }

    function getCommitmentHash(uint256 certificateId)
        external
        view
        returns (bytes32)
    {
        _requireExists(certificateId);
        return _certificates[certificateId].commitmentHash;
    }


    /*//////////////////////////////////////////////////////////////
                             ACTIVATE
    //////////////////////////////////////////////////////////////*/

    function activateCertificate(uint256 certificateId) external {
        _requireExists(certificateId);
        _requireNotTerminal(certificateId);
        _requireIssuer(certificateId);

        if (_certificates[certificateId].state != ProtocolEnums.CertificateState.Issued) {
            revert ProtocolErrors.InvalidState();
        }

        _certificates[certificateId].state = ProtocolEnums.CertificateState.Active;

        emit ProtocolEvents.CertificateActivated(certificateId, msg.sender);
    }

    /*//////////////////////////////////////////////////////////////
                             REVOKE
    //////////////////////////////////////////////////////////////*/

    function revokeCertificate(uint256 certificateId) external {
        _requireExists(certificateId);
        _requireNotTerminal(certificateId);
        _requireIssuer(certificateId);

        _certificates[certificateId].state = ProtocolEnums.CertificateState.Revoked;

        _roleRegistry.revokeRole(
            msg.sender,
            certificateId,
            uint8(ProtocolEnums.Role.Issuer)
        );

        emit ProtocolEvents.CertificateRevoked(certificateId, msg.sender);
    }

    /*//////////////////////////////////////////////////////////////
                              READ
    //////////////////////////////////////////////////////////////*/

    function getCertificateState(uint256 certificateId)
        external
        view
        returns (ProtocolEnums.CertificateState)
    {
        _requireExists(certificateId);
        return _certificates[certificateId].state;
    }

    function isCertificateValid(uint256 certificateId)
        external
        view
        returns (bool)
    {
        _requireExists(certificateId);
        return _certificates[certificateId].state == ProtocolEnums.CertificateState.Active;
    }
}
