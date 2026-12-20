# Exposure Stage 2 Plan

Objective: Extend the Exposure backend to support ecosystems, complex versioning, yanks, freezes, and an operations dashboard.

## Architecture Changes
- **Data Model**: Extend package/release/advisory records to include `ecosystem`. State schema migration required for existing data.
- **Version Handler**: Add ecosystem-specific version comparators (Plain, Wren, Heron, Crane) in a modular `version.js`.
- **Yank/Freeze Handlers**: Add `/yanks` and `/freezes` endpoints with strict idempotency enforcement; policy engine validates yank/freeze status against pending upgrades.
- **Dashboard**: Add `GET /dashboard` serving a static HTML page, supporting token-based authentication and interacting with backend APIs.

## Implementation Steps
1. Refactor Data Models and state to support `ecosystem`. Implement schema migration.
2. Implement modular version comparison logic in `version.js` for Plain, Wren, Heron, and Crane.
3. Update endpoints (`/releases`, `/advisories`, `/deployments`, `/plans`) to handle `ecosystem`.
4. Implement `/yanks` and `/freezes` endpoints with mandatory idempotency keys and integrated policy validation.
5. Implement `GET /dashboard` endpoint, static asset handling, and token-based authentication.
6. Verify version ordering and dashboard interaction.

## Observable Checks
- Versions compare according to their ecosystem rules.
- Upgrades share slots based on the package and version in its ecosystem.
- `/yanks` prevents upgrades to yanked releases.
- `/freezes` prevents upgrades to frozen deployments.
- `/dashboard` renders correctly and interacts with existing endpoints.
- Persistence schema: `state.json` now includes `ecosystem` field; migration script updates existing records.
- Version comparator: modular `compare(a,b,ecosystem)` function; unknown ecosystem returns 422.
- Yank/Freeze: endpoints require `Idempotency-Key`; policy engine checks yanked releases and frozen deployments.
- Dashboard: ops-token validation returns 403 on invalid token; assets located in `public/dashboard/`; Dockerfile copies this directory.
- Docker & local run: Dockerfile exposes port 3000 and mounts `/app/data` for state persistence; local run instructions: `docker run -v $(pwd)/data:/app/data -p 3000:3000 ...`.
- Observability: tests verify invalid ecosystem values return 422; dashboard errors are deterministic and return appropriate messages.
- Testing hooks: existing `/_test/*` endpoints and health check remain unchanged.
