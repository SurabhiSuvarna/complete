// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ProtocolEnums} from "./common/protocolEnums.sol";
import {ProtocolErrors} from "./common/protocolErrors.sol";

import {ICaseRegistry} from "./interfaces/ICaseRegistry.sol";
import {IRoleRegistry} from "./interfaces/IRoleRegistry.sol";
import {ICaseRoleManager} from "./interfaces/ICaseRoleManager.sol";

/**
 * @title CaseRoleManager
 * @notice Canonical role assignment authority for Case-scoped roles.
 */
contract CaseRoleManager is ICaseRoleManager {

    ICaseRegistry private immutable _caseRegistry;
    IRoleRegistry private immutable _roleRegistry;

    constructor(address caseRegistry, address roleRegistry) {
        if (caseRegistry == address(0) || roleRegistry == address(0)) {
            revert ProtocolErrors.ZeroAddress();
        }
        _caseRegistry = ICaseRegistry(caseRegistry);
        _roleRegistry = IRoleRegistry(roleRegistry);
    }

    /*//////////////////////////////////////////////////////////////
                           INTERNAL HELPERS
    //////////////////////////////////////////////////////////////*/

    function _requireOwner(uint256 caseId) internal view {
        if (
            !_roleRegistry.hasRole(
                msg.sender,
                caseId,
                uint8(ProtocolEnums.Role.Owner)
            )
        ) {
            revert ProtocolErrors.Unauthorized();
        }
    }

    function _requireAssignableState(uint256 caseId) internal view {
        ProtocolEnums.CaseState s = _caseRegistry.getCaseState(caseId);

        if (
            s != ProtocolEnums.CaseState.Draft &&
            s != ProtocolEnums.CaseState.Active
        ) {
            revert ProtocolErrors.InvalidState();
        }
    }

    /*//////////////////////////////////////////////////////////////
                             ASSIGNMENTS
    //////////////////////////////////////////////////////////////*/

    function assignReviewer(uint256 caseId, address reviewer) external {
        if (reviewer == address(0)) revert ProtocolErrors.ZeroAddress();

        _requireOwner(caseId);
        _requireAssignableState(caseId);

        if (
            _roleRegistry.hasRole(
                reviewer,
                caseId,
                uint8(ProtocolEnums.Role.Verifier)
            )
        ) {
            revert ProtocolErrors.InvalidInput();
        }

        _roleRegistry.assignRole(
            reviewer,
            caseId,
            uint8(ProtocolEnums.Role.Reviewer)
        );
    }

    function assignVerifier(uint256 caseId, address verifier) external {
        if (verifier == address(0)) revert ProtocolErrors.ZeroAddress();

        _requireOwner(caseId);
        _requireAssignableState(caseId);

        if (
            _roleRegistry.hasRole(
                verifier,
                caseId,
                uint8(ProtocolEnums.Role.Reviewer)
            )
        ) {
            revert ProtocolErrors.InvalidInput();
        }

        _roleRegistry.assignRole(
            verifier,
            caseId,
            uint8(ProtocolEnums.Role.Verifier)
        );
    }

    function assignNominee(uint256 caseId, address nominee) external {
        if (nominee == address(0)) revert ProtocolErrors.ZeroAddress();

        _requireOwner(caseId);
        _requireAssignableState(caseId);

        _roleRegistry.assignRole(
            nominee,
            caseId,
            uint8(ProtocolEnums.Role.Nominee)
        );

        _roleRegistry.assignRole(
            nominee,
            caseId,
            uint8(ProtocolEnums.Role.AccessNominee)
        );
    }
}
