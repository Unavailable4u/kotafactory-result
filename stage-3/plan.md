# Exposure Stage 3 Plan

Objective: Implement Stage 3 requirements including dependency requirements (`requires`), top-level package tracing (`via`), historical time-travel queries (`as_of`), and updated planning rules.

## Architecture Changes
- **Data Model**: Extend `releases` to include `requires` field (`[]` by default).
- **Dependency & Top-Level Engine**: Calculate whether requirements hold on deployments and compute `via` top-level packages for exposures.
- **Planning Policy Engine**: Update planning rules 3 & 4 and the starting policy walk to ensure requirements hold and slots are respected.
- **Historical Query Engine (`as_of`)**: Support `as_of` query parameter on `/exposures`, `/summary`, and `/deployments/{deployment_id}` to compute fleet state as of the end of a given day.
- **Test Import**: Extend `POST /_test/import` to accept Stage 2 exports.

## Implementation Steps
1. Update `/releases` to accept and validate `requires`.
2. Implement dependency holding checks and `via` calculation for exposures.
3. Update planning logic (`/plans`) with rules 3 & 4 and the multi-upgrade selection algorithm.
4. Implement `as_of` support for `/exposures`, `/summary`, and `/deployments/{deployment_id}`.
5. Update `POST /_test/import` for Stage 2 state import.
6. Create `plan.md` and `architecture.json` for Stage 3.

## Observable Checks
- Releases correctly persist `requires`.
- Exposures correctly compute `via` top-level packages.
- Plans respect requirements and slot optimization rules.
- `as_of` queries correctly reconstruct historical state.
