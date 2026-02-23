// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

import {ProtocolEnums} from "./common/protocolEnums.sol";
import {ProtocolErrors} from "./common/protocolErrors.sol";
import {ProtocolEvents} from "./common/protocolEvents.sol";
import {IRoleRegistry} from "./interfaces/IRoleRegistry.sol";

contract RoleRegistry is IRoleRegistry {

    /*//////////////////////////////////////////////////////////////
                              STORAGE
    //////////////////////////////////////////////////////////////*/

    mapping(address => mapping(uint256 => mapping(uint8 => bool))) private _assigned;
    mapping(address => mapping(uint256 => mapping(uint8 => bool))) private _revoked;
    mapping(address => bool) private _authorizedRegistry;

    address private immutable _bootstrap;

    /*//////////////////////////////////////////////////////////////
                             CONSTRUCTOR
    //////////////////////////////////////////////////////////////*/

    constructor(address bootstrap) {
        if (bootstrap == address(0)) revert ProtocolErrors.ZeroAddress();
        _bootstrap = bootstrap;
    }

    /*//////////////////////////////////////////////////////////////
                         AUTHORIZATION
    //////////////////////////////////////////////////////////////*/

    function authorizeRegistry(address registry) external {
        if (msg.sender != _bootstrap) revert ProtocolErrors.Unauthorized();
        if (registry == address(0)) revert ProtocolErrors.ZeroAddress();
        _authorizedRegistry[registry] = true;
    }

    /*//////////////////////////////////////////////////////////////
                           INTERNAL GUARDS
    //////////////////////////////////////////////////////////////*/

    function _requireAuthorizedCaller() internal view {
        if (!_authorizedRegistry[msg.sender]) {
            revert ProtocolErrors.Unauthorized();
        }
    }

    function _requireValidRole(uint8 role) internal pure {
        if (
            role == uint8(ProtocolEnums.Role.None) ||
            role > uint8(ProtocolEnums.Role.Issuer)
        ) {
            revert ProtocolErrors.InvalidInput();
        }
    }

    function _requireNonZero(address subject) internal pure {
        if (subject == address(0)) {
            revert ProtocolErrors.ZeroAddress();
        }
    }

    /*//////////////////////////////////////////////////////////////
                             ASSIGN
    //////////////////////////////////////////////////////////////*/

    function assignRole(
        address subject,
        uint256 scopeId,
        uint8 role
    ) external {
        _requireAuthorizedCaller();
        _requireNonZero(subject);
        _requireValidRole(role);

        if (_revoked[subject][scopeId][role]) {
            revert ProtocolErrors.RoleRevoked();
        }

        if (_assigned[subject][scopeId][role]) {
            revert ProtocolErrors.InvalidInput();
        }

        _assigned[subject][scopeId][role] = true;

        emit ProtocolEvents.RoleAssigned(
            msg.sender,
            subject,
            scopeId,
            ProtocolEnums.Role(role)
        );
    }

    /*//////////////////////////////////////////////////////////////
                             REVOKE
    //////////////////////////////////////////////////////////////*/

    function revokeRole(
        address subject,
        uint256 scopeId,
        uint8 role
    ) external {
        _requireAuthorizedCaller();
        _requireNonZero(subject);
        _requireValidRole(role);

        if (!_assigned[subject][scopeId][role]) {
            revert ProtocolErrors.RoleNotAssigned();
        }

        _assigned[subject][scopeId][role] = false;
        _revoked[subject][scopeId][role] = true;

        emit ProtocolEvents.RoleRevoked(
            msg.sender,
            subject,
            scopeId,
            ProtocolEnums.Role(role)
        );
    }

    /*//////////////////////////////////////////////////////////////
                               READ
    //////////////////////////////////////////////////////////////*/

    function hasRole(
        address subject,
        uint256 scopeId,
        uint8 role
    ) external view returns (bool) {
        _requireValidRole(role);
        if (subject == address(0)) return false;
        return _assigned[subject][scopeId][role];
    }
}
