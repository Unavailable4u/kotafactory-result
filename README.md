# Future Forgers: KotaFactory, a four-seat dark factory for the Exposure track

A factory of four coding-agent seats (lead, builder, verifier, critic) that builds the Exposure services stage by stage with no human input after one dispatch message. In the submitted run it built a Stage 1 service and a Stage 2 service and started Stage 3. **The organizer's isolated check claims no stage for this run** (see "Honest stage reached").

## Team and track

| Role | Name | GitHub / event handle | Responsibility | Source |
|---|---|---|---|---|
| Member A | S.M. Shuaib Islam Sayad | Unavailable4u | Platform / engine room: run host, proxy, seats, Docker | `TEAM.md` (kit repository) |
| Member B | Khandakar Ajmal Mahtab | ajmal-mahtab | Factory / design room: mandates, dispatch, templates, observation | `TEAM.md` (kit repository) |
| Team member | Shaikh Md Abu Ahad | @shaikh53 (event handle) | Team member | event team page |
| Track | Exposure | n/a | Submitted track | `run.json` |

- **Team name:** Future Forgers
- **Track:** Exposure
- **Submitted run label:** `final-03` (two earlier full runs, `final-01` and `final-02`, are described in `FACTORY.md` section 7)
- **Submitted result:** none of the three stage folders claims its stage
- **Source for track and result:** `run.json`, `checks/all-02/summary.json` (run folder), `marks.log`

## Repository map

| Path | What it contains | Why it matters | Source |
|---|---|---|---|
| `mandates/` | One generic mandate per seat | How each seat works; reusable beyond this track | `mandates/*.md` |
| `evidence/` | The seats' ledger, state file and verdicts; plus the usage report and the raw proxy usage log of the run | Proof of the review loop and the measured numbers | `evidence/` |
| `stage-1/` | Stage 1 service (`Dockerfile`, `RUN.md`, source); passes 2 of 8 shipped checks | The chain starts here | `stage-1/` |
| `stage-2/` | Stage 2 service (`Dockerfile`, source, a dashboard page); no `RUN.md`; passes 2 of 12 shipped checks | Cumulative stage 2 | `stage-2/` |
| `stage-3/` | Stage 3 service, incomplete; no `RUN.md`; the container exits at start-up with a syntax error | Kept as the seats left it | `stage-3/` |
| `room.json` | The Band room log, downloaded unchanged | Shows the seats handing work to each other with `@handle` mentions | `room.json` |
| `FACTORY.md` | Factory design, costs, faults and limits | The explanation of how the factory works and what failed | `FACTORY.md` |
| `usage.json` | The harness usage file: empty (0 sessions) because the OpenCode seats are measured by the proxy | Required layout file; the real numbers are in `evidence/usage-report.md` | `usage.json`, `FACTORY.md` section 8 |

There is no `stage-4/`: it was not reached. Nothing in a stage folder was edited by hand.

## How to run each stage

Stage 1 has its own [`stage-1/RUN.md`](stage-1/RUN.md). Stages 2 and 3 have no `RUN.md` (the seats did not write one, see `FACTORY.md` fault F8); their Dockerfiles follow the same pattern and expose port 3000.

| Stage | Folder | Build and start (from the repository root) | What to check | Source |
|---|---|---|---|---|
| 1 | `stage-1/` | `docker build -t exposure-stage-1 stage-1` then `docker run --rm -e PORT=3000 -p 3000:3000 exposure-stage-1` | `GET /health` answers 200 | `stage-1/RUN.md`, `stage-1/Dockerfile` |
| 2 | `stage-2/` | `docker build -t exposure-stage-2 stage-2` then `docker run --rm -e PORT=3000 -p 3000:3000 exposure-stage-2` | `GET /health` answers 200 | `stage-2/Dockerfile` |
| 3 | `stage-3/` | `docker build -t exposure-stage-3 stage-3` builds, but the container exits at start-up (a syntax error in `index.js`) | not reached | `stage-3/Dockerfile` |
| 4 | not reached | not reached | not reached | n/a |

## Honest stage reached

The seats built Stage 1 and Stage 2 services, committed them with their own identities, and started Stage 3. They considered Stages 1 and 2 accepted. The organizer's isolated check disagrees: Stage 1 passes 2 of 8 shipped checks (25%), Stage 2 passes 2 of 12 (17%), and the Stage 3 service does not start, so no stage is claimed. The seats never ran the organizer's check themselves. The run then stalled after a burst of rate-limit errors and was ended by the host with no seat active for 20 minutes. Everything that failed is listed in `FACTORY.md` sections 7 and 10.

| Claim | Result | Evidence | Source |
|---|---|---|---|
| Highest claimed stage | none | `stage-N/` folders and the check summary | `checks/all-02/summary.json` (run folder) |
| Isolated checks | Stage 1: 2/8 (25%); Stage 2: 2/12 (17%); Stage 3: service does not start | Check reports | `checks/all-02/*/report.json` (run folder) |
| Room hand-off proof | yes: two-way `@handle` exchanges between lead, builder, verifier and critic | The room log | `room.json` |
| Credential scan | clean (repository, history and room log) | `scan-leaks` | `ops/tools/scan-leaks.py` (kit repository) |

## Where to read more

- **Factory design, costs and faults:** `FACTORY.md`
- **Seat instructions:** `mandates/`
- **What the band did and why:** `room.json`
- **Evidence, verdicts and measured usage:** `evidence/`
- **Video and presentation:** submitted through the Starfield Labs event page together with this repository
