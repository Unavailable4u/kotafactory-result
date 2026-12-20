# Exposure Stage 1 Plan

Objective: Build the initial HTTP backend service for the Exposure track.

## Roles
- Builder (@shuaibislamsayad/builder): Implements the service API and logic.
- Verifier (@shuaibislamsayad/verifier): Reviews the implementation against the spec.
- Critic (@shuaibislamsayad/critic): Reviews design and robustness.

## Architecture
The service is a stateless-ish (with persistent storage) HTTP backend.
The state needs to be kept across restarts.
The service uses:
- A `Dockerfile` for packaging.
- An HTTP API.
- In-memory data structures (or a simple file-based store) to satisfy the state persistence and constraints.

## Implementation Steps
1. Setup the project and base Docker environment.
2. Implement the core data models and state management.
3. Implement the API endpoints.
4. Implement the idempotency and validation logic.
5. Verification of the requirements.

## Observable Checks
- `GET /health` returns `200`.
- `POST /_test/reset` and `/_test/import` are implemented.
- All HTTP endpoints follow the specified behavior and constraints.
- State persists across restarts.
