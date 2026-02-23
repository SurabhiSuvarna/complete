# Backend API

This package contains the backend API for the Certisure platform.

The backend is responsible for:
- Orchestrating protocol workflows
- Managing verification and review processes
- Interacting with smart contracts
- Storing encrypted metadata and evidence
- Enforcing access control and audit logging

## Responsibilities

- Never decrypt user-owned assets
- Enforce protocol state transitions
- Validate inputs and evidence submissions
- Emit auditable events for all critical actions

## Tech Stack (subject to change)

- Runtime: Bun
- Framework: Express / Fastify / NestJS
- Database: PostgreSQL (metadata only)
- Blockchain client: ethers.js / web3.js
- Storage: IPFS (encrypted payloads)

## Project Structure

