# Exposure Stage 1 Plan

Objective: Build the initial HTTP backend service for the Exposure track.

## Roles
- Builder (@shuaibislamsayad/builder): Implements the service API and logic.
- Verifier (@shuaibislamsayad/verifier): Reviews the implementation against the spec.
- Critic (@shuaibislamsayad/critic): Reviews design and robustness.

## Architecture
The service is an HTTP backend that persists state using a JSON file on the local filesystem (`./data/state.json`) to survive container restarts.
The service uses:
- A `Dockerfile` for packaging.
- An HTTP API.
- File-based persistence layer.
- Idempotency Layer (checks key, then invokes logic).
- Request Validator (runs before business logic).
- Authorization Layer (token-based check for every endpoint except health/test).

## Implementation Steps
1. Setup the project and base Docker environment.
2. Implement persistence layer (`state.json` management).
3. Implement core data models and state management.
4. Implement API endpoints (Test endpoints separated, Authorization checks integrated).
5. Implement idempotency and validation logic (Validator -> Idempotency -> Business Logic).
6. Verification of the requirements.

## Observable Checks
- `GET /health` returns `200`.
- `POST /_test/reset` and `/_test/import` are implemented.
- All HTTP endpoints follow the specified behavior and constraints.
- State persists across restarts via JSON file.

## Running locally
To build and start the service:
```bash
docker build -t exposure-service .
docker run -e PORT=3000 -p 3000:3000 -v $(pwd)/data:/app/data exposure-service
```
(See `RUN.md` for details).
