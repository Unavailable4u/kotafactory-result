# FACTORY.md

## 1. Overview

KotaFactory is a "dark factory": a band of four coding-agent seats (lead, builder, verifier, critic) in Band Desktop. Each seat has a generic mandate file, all of them run through a local OpenAI-compatible provider proxy, and the only human input is one dispatch message. The lead plans and routes, the builder writes code, the verifier tests and runs the organizer's check, and the critic reviews. In the submitted run (`final-03`) the seats exchanged real two-way `@handle` hand-offs and the builder committed a Stage 1 service, a Stage 2 service and the start of a Stage 3 service. **The organizer's isolated check claims no stage for this run.** Stage 1 passed 2 of 8 shipped checks and Stage 2 passed 2 of 12; the Stage 3 service does not start. The run then stalled after a burst of rate-limit errors. We are submitting it as it ended, together with the reasons it did not do better.

| Fact | Value | Source |
|---|---|---|
| Track | Exposure | `run.json` |
| Seats in the submitted room | 4 (lead, builder, verifier, critic); the optional specialist was not used | `room.json`, Band participant list |
| Highest stage claimed by the organizer's check | none | `checks/all-02/summary.json` (run folder) |
| Stages the seats themselves accepted | Stage 1 and Stage 2 (lead's hand-off to start Stage 3, 19:30) | `room.json` |
| Stage folders in the repository | `stage-1/`, `stage-2/`, `stage-3/` (stage 3 incomplete and does not start) | `git log` of the result repository |
| Submitted run label | `final-03` (after `final-01`, abandoned, and `final-02`, 0 of 4 claimed; see section 7) | `run.json`, `marks.log` |

## 2. Seats

| Seat | Harness | Model | Provider / key pool (names only) | Hardware / where it ran | Owns | Never does | Mandate file | Source |
|---|---|---|---|---|---|---|---|---|
| lead | OpenCode | `gemini-3.5-flash-lite` | Google Gemini (6 projects) | One Lenovo laptop, Windows 11 and WSL2 (section 8) | Planning, hand-offs, acceptance, state | Writes product code; asks the human | `mandates/lead.md` | mandate `Harness:`/`Model:` lines |
| builder | OpenCode | `gemini-3.1-flash-lite` | Google Gemini (6 projects) | Same | Product code | Tests, verdicts | `mandates/builder.md` | mandate lines |
| verifier | OpenCode | `@cf/openai/gpt-oss-120b` | Cloudflare Workers AI (12 accounts) | Same | Independent tests, organizer check | Product code | `mandates/verifier.md` | mandate lines |
| critic | OpenCode | `@cf/openai/gpt-oss-120b` | Cloudflare Workers AI (12 accounts) | Same | Plan and diff review | Fixes anything | `mandates/critic.md` | mandate lines |
| specialist (optional) | OpenCode | `gemini-3.1-flash-lite` | Same pool as builder | Not used (folded into builder) | n/a | n/a | `mandates/specialist.md` | `docs/status/seat-models.md` |

The room had exactly the four seats lead, builder, verifier and critic, and each has a mandate file with `Harness:` and `Model:` lines. The mandates were frozen before the runs (tag `mandates-frozen`, lint: 0 flags across 5 files) and were not changed during any run.

## 3. Provider layer

All seats talk to one local LiteLLM proxy on the host (`127.0.0.1:4000`, OpenAI-compatible). Seats use a public placeholder key; the real keys live in a file outside the room and outside the repository and are loaded into the proxy process only. The proxy rotates keys within each pool, cools a model down after a 429, and falls back in a fixed order. It also writes a metadata-only usage log (no prompts, no keys) per run label, which is where every number in section 8 comes from. All keys are free-tier keys and the measured spend was 0.00 USD.

| Public model | Provider pool (names only) | Fallback order | Daily reset (Dhaka time) | Spend in the run (USD) | Source |
|---|---|---|---|---|---|
| `gemini-3.5-flash-lite` | Google Gemini, 6 projects | `gemini-3.1-flash-lite` -> `@cf/openai/gpt-oss-120b` | 14:00 | 0.00 | `docs/status/seat-models.md`, `usage-report.md`, `ops/keys/reset-times.md` |
| `gemini-3.1-flash-lite` | Google Gemini, 6 projects | `@cf/openai/gpt-oss-120b` -> `gemini-3.5-flash-lite` | 14:00 | 0.00 | same |
| `@cf/openai/gpt-oss-120b` | Cloudflare Workers AI, 12 keys | `gemini-3.1-flash-lite` -> `gemini-3.5-flash-lite` | documented as 06:00; see section 10 | 0.00 | same |

Leak scan: no real key value or credential shape was found in the result repository, its history (6 commits) or the downloaded room log (`scan-leaks`: 60 key values and 7 shapes checked, 1734 files, clean). A search of the room log for e-mail addresses and home paths found only two placeholder addresses used by the tools (`builder@kota.run`, `seat@example.invalid`) and the host's Linux user name inside file paths. It found no personal e-mail address, key or token.

## 4. Setup steps

1. Host: one Windows laptop with WSL2 (Ubuntu), Docker Desktop, Python venv, OpenCode and Band Desktop (started with `GDK_BACKEND=x11 band-desktop`). Tool versions: Python 3.14.4, Docker 29.10.1, git 2.53.0, OpenCode 1.19.6, Band Desktop 0.6.3 (Band CLI 0.6.3), Windows 11 Home with WSL2 (Ubuntu).
2. Provider layer: free-tier keys for Gemini and Cloudflare Workers AI stored outside the repository; the proxy is started per run with `RUN_LABEL=<label> bash ops/proxy/start.sh`, which writes the run's usage log.
3. Seats: four OpenCode seats (lead, builder, verifier, critic) created in Band Desktop; working directory is the run's result repository (a full Linux path inside WSL2); approval policy "Allow automatically"; Instructions tab empty; no memory; no skills; idle timeout at its maximum. The mandate reaches each seat through the dispatch, not through leftovers.
4. Run folder: `bash ops/run/new-run.sh <label>` creates the result repository with one commit, "Initial mandates and evidence skeleton", the mandates and an evidence skeleton, plus `run.json` and `marks.log`. This is done before the proxy is started for that label.
5. Preflight: `bash ops/run/preflight.sh <label>` must say GO (proxy answers through its own keys, a warm Docker run from the last 24 hours, one commit in the result repository, a clean tree, mandates equal to the frozen files, no leftover containers, mains power, free disk, clock).
6. Room: a new room with the four seats added in the same step; the dispatch is rendered from `prompts/dispatch-exposure-all-stages.md` and pasted once.
7. Recording and download: OBS records the screen with a clock terminal; after the run the full session is downloaded from Band (Download full session) and saved unchanged as `room.json`.

### Dispatch task text (exact text pasted into the room)

```text
You are the @lead seat for our factory. Build all four stages in order, coordinating the other seats and
keeping every stage in its own complete, buildable folder.

Workspace root: /home/unavailable4u/kota-runs/final-03
Working folder: /home/unavailable4u/kota/starfield-buildathon-2026
Track: exposure
Result repository: /home/unavailable4u/kota-runs/final-03/result
Evidence folder: /home/unavailable4u/kota-runs/final-03/result/evidence

Specs: /home/unavailable4u/kota/starfield-buildathon-2026/challenges/exposure/spec/stage-1.md to stage-4.md
Folder layout in the result repository: stage-1/, stage-2/, stage-3/, stage-4/.
Open a stage's spec only when that stage starts, and build what it asks, starting from the
previous stage's code. Do not change a stage folder once the next spec is open.
Each service needs its own Dockerfile, RUN.md and source.
Each seat commits its own work to the result repository as it finishes it, with its own name and
email as its mandate says. A stage is not done until its folder is committed.

The organizer's check command for a stage is:
  cd '/home/unavailable4u/kota/starfield-buildathon-2026' && '/home/unavailable4u/kota/.venv/bin/python' -m harness run --track exposure --repo '/home/unavailable4u/kota-runs/final-03/result' --stage N --mode isolated --out '/home/unavailable4u/kota-runs/final-03/checks/<new folder>'
Replace N with the stage number. Each run needs a new output folder that does not exist yet.
Run one check at a time. Only the verifier runs it, so paste the command above, unchanged, into every
handoff that asks for a stage check. A stage is accepted only after this command has run to completion on
its commit; a check that errored or never ran is not a pass. Read the full log of every failure.
A green shipped check is not evidence that a stage is done. Before accepting a stage, prove
the work against every line of its requirements, including what the shipped checks never ask.
Each handoff pastes the complete task and requirements.

Save wall-clock time: run independent work in parallel, and do not repeat work another seat
has already verified.

The organizer ships a simulator for each stage, in the test folder of the track, named for
that stage. When a stage starts, the verifier plays it on several seeds against the running
service and runs its audit. A rule break, an answer slower than the request time limit, or a
report that differs from what the simulator told the service is a hard failure of that stage.

Band messaging:
Send every message to another seat with the band send command through bash. Check that the output says sent. Do not report only in your answer text. Once you have answered or sent something about a message, never tell Band that the message needs no reply.

Send the final report to the host in the room.
```

Source: `dispatch.txt` in the run folder, rendered from `prompts/dispatch-exposure-all-stages.md` (version 2 of the template, see section 7).

## 5. The loop and gates

| Step | Seat | Gate / deterministic check | Evidence required | Source |
|---|---|---|---|---|
| Open requirements and plan | lead | Full requirements pasted into every hand-off | Hand-off messages in the room | `mandates/lead.md`, `room.json` |
| Plan review | critic | Review of plan and architecture before implementation | Review messages; plan changes (commit `8f6c18a`) | `mandates/critic.md`, `room.json` |
| Implement | builder | Builds; small commits with the seat's own identity | Commits `0efa73e`, `1a0e045`, `9e4a42f` | `mandates/builder.md`, `git log` |
| Independent verification | verifier | Own tests; seeded replay; organizer check in isolated mode on a new output folder | Verdict file naming the commit; raw check log | `mandates/verifier.md` |
| Diff review | critic | Review against the requirements | Verdict naming the same commit | `mandates/critic.md` |
| Accept | lead | Accept only on verifier PASS plus critic APPROVE | Hand-off to start the next stage | `mandates/lead.md`, `room.json` |

What happened in practice is in sections 6 and 7: the hand-offs and plan review happened, but **the organizer-check row never ran in any of the three runs** (`checks/` stayed empty), and that is the main reason the services were accepted although they do not pass the check.

## 6. How the factory catches bad work

| When (timestamp, Dhaka) | What was caught | How it was caught | What changed (commit before -> after) | Evidence | Source |
|---|---|---|---|---|---|
| 19:22 and 19:30, 20 Dec | The Stage 2 plan and architecture missed points (authorization layer, ecosystem state schemas, version-comparator modularity, yank/freeze idempotency, policy engine details, dashboard assets, local run instructions) | Plan review by critic and verifier before implementation | `4292143` "Update plan.md to mention authorization layer" and `8f6c18a` "Update plan and architecture with feedback" | `@critic` and `@verifier` messages 19:27 and 19:30 | `room.json`, `git log` |
| after the runs | The organizer's own check found what the seats did not: Stage 1 `GET /exposures` and `POST /deployments/{id}/changes` answered 404, `POST /tokens` answered 422; the Stage 3 service did not start (a syntax error) | `harness run --all --mode isolated` by the host after the run, not by a seat | none (nobody may touch `stage-N/` after a run) | `checks/all-02/stage-1/stage-1.log` | `checks/all-02/summary.json` |

The gates that existed (plan review, independent review) did change the work, but the check that would have caught missing endpoints was never run by a seat. We did not catch bad work in the code itself. We report that plainly.

## 7. What failed and what we changed

### Faults and mandate changes

| Fault | Seat | Symptom | Root cause | Generic mandate line or disposition | Status | Evidence (run, time Dhaka) | Source |
|---|---|---|---|---|---|---|---|
| F1 | lead | `final-01`: after 14 requests (14:24 to 14:29) one model reply had 0 completion tokens and no tool call; the lead went idle and nothing ever woke it | An empty model reply ends the seat's turn; Band does not wake an idle seat | No change (mandates frozen); run abandoned | open | `final-01`, 14:29 onward | `usage-report` of `final-01`, `marks.log` |
| F2 | lead, builder | `final-02`: the lead reported all four stages done after about 20 minutes, but the result repository still had only the initial commit and `checks/` held no seat check | Seats did not commit; nobody ran the organizer check; the lead's own `curl` tests printed only the status code | Dispatch v2 added a commit instruction and the check-command hand-off | partly fixed (commits now happen) | `final-02`, 16:08 to 16:28 | `room.json` of `final-02`, `git log` |
| F3 | verifier | The organizer check was never run by a seat in `final-02` or `final-03`; the verifier ran its own commands and declared "verification complete" | The dispatch told the lead to paste the check command; no evidence that it did; the mandate allows the verifier to skip a check that was not assigned | Dispatch v3 (made after `final-03`, not tested in a run) | open | `final-02`, `final-03`, `checks/` empty | run folders |
| F4 | host | Our local copy of the organizers' harness still demanded a JSON `/health` body (`{"status":"ok"}`), while the spec says only "returns 200". All services were rejected at start-up in `final-02` and in the first check of `final-03` | A stale harness; the organizers fixed it in their commit `eaa253c` | We updated the harness and re-ran the check on `final-03` (`all-02`) | fixed | 20 Dec 20:08 | `checks/all-01`, `checks/all-02` |
| F5 | builder | Stage 1 service misses core endpoints (2 of 8 shipped checks pass); Stage 3 has a syntax error (`} />;`) | The builder never ran its code against the organizer's tests (see F3) | No change | open | `checks/all-02` | `stage-1.log` |
| F6 | all | `final-03` stalled at 19:32:52 after a two-minute burst of 429s (19:31 to 19:32) on the builder's and verifier's models; the last reply (lead) had no tool call; no seat moved for the 20 minutes we waited | As F1 | No change; ended by the host at 19:53 | open | `final-03` | `marks.log`, `proxy-usage.jsonl` |
| F7 | builder, verifier | At the end the working tree held uncommitted files (`plan.md`, `architecture.json`, `evidence/verdict-verifier-stage2.md`, `stage-1/data/` and changes to three tracked files) | Seats did not commit everything | We did not commit anything for them; only what was committed is in the submitted repository | open | `final-03` | `git status` of the result repository |
| F8 | builder | `stage-2/` and `stage-3/` have no `RUN.md` (the dispatch asked for one per service), and `node_modules/` was committed inside each stage folder | The builder did not follow the dispatch line; nobody checked the folders against it | No change | open | `final-03` | `git ls-files` of the result repository |

The submitted run used the frozen mandate revision (tag `mandates-frozen`, five files, lint clean). Dispatch edits: in `final-01` and `final-02` the host hand-added `@lead` (Band does not deliver a message without a mention) and replaced "Member A (the run host)" with "the host" (the room does not know "Member A"). Both edits are now in the template (version 2), so `final-03` was rendered with no hand edits. Version 2 also added two sentences: seats commit their own work, and the verifier gets the check command. Neither edit gave hints about the task.

### Abandoned runs

| Run label | When (Dhaka) | Why it was abandoned | What was kept / what restarted | Source |
|---|---|---|---|---|
| `final-01` | dispatch 14:23, ended 15:09, 20 Dec (the marks also show a preflight GO and a recording start on Sat 19 Dec 16:37 to 16:39 with no dispatch; the run was restarted on Sunday after a WSL restart) | F1: the lead went idle after an empty reply; no commits | Room saved; new run folder, new room and a fresh repository for `final-02` | `final-01/marks.log`, `proxy-usage.jsonl` |
| `final-02` | dispatch 16:08, lead's report 16:28, 20 Dec | Not abandoned by the seats; the organizer check claimed 0 of 4 stages (F2, F3, F4) | Kept unchanged as a record; fresh run `final-03` with dispatch v2 | `final-02/room.json`, `checks/all-01` |
| `final-03` (submitted) | dispatch 19:01, last request 19:32, ended 19:53 | F6: stalled after a rate-limit burst | Kept and submitted | `marks.log` |

We did not do practice runs before the final runs. There was only a toy-track run to warm Docker, and a seat test before the mandates were revised.

## 8. Measured cost and time

### Per-model usage (the proxy log has no seat field, so rows are per model)

| Seat or model | Model | Requests (ok) | Errors (429) | Prompt tokens | Completion tokens | Spend (USD) | Source |
|---|---|---|---|---|---|---|---|
| critic, verifier | `@cf/openai/gpt-oss-120b` | 118 | 45 | 4,591,502 | 21,860 | 0.00 | `usage-report.md` (`final-03`) |
| lead | `gemini-3.5-flash-lite` | 187 | 0 | 8,581,195 | 12,727 | 0.00 | same |
| builder | `gemini-3.1-flash-lite` | 196 | 39 | 12,387,382 | 49,499 | 0.00 | same |
| total | all | 501 | 84 | 25,560,079 | 84,086 | 0.00 | same |

The usage window of 0.71 hours (18:50 to 19:32) includes the preflight probes (a few tiny requests) before the dispatch was sent; the seats worked from 19:01 to 19:32, about 31 minutes. `usage.json` was produced with `python -m harness usage` over the run's workspace, but it is empty (0 sessions): the harness reads session files that the OpenCode seats do not write, and the organizers did not answer whether an empty file is accepted. The measured numbers come from the proxy's usage log instead; both the report (`evidence/usage-report.md`) and the raw log (`evidence/proxy-usage.jsonl`, metadata only, no prompts and no keys) are in the repository. The attempts also count every fallback and retry (about 80 fallback attempts and 2 same-model retries were estimated).

Hardware: Lenovo 82XM laptop, AMD Ryzen 7 7730U with Radeon Graphics, 16 logical cores, 13.8 GB installed memory (8.7 GB visible to WSL2), Windows 11 Home with WSL2 (Linux 6.18). Source: Windows system information and `usage-report.md`.

### Stage timeline (`final-03`, 20 Dec, Dhaka time)

| Stage | Status | Started | Ended | Wall-clock (minutes) | Check claim / pass rate | Source |
|---|---|---|---|---|---|---|
| 1 | built and committed (19:20); accepted by the seats; **not claimed by the check** | 19:01 | 19:20 | about 19 | none, 2 of 8 (25%) | `git log`, `checks/all-02/stage-1/report.json` |
| 2 | built and committed (19:27); verified by the seats (19:30); **not claimed** | about 19:22 | 19:30 | about 8 | none, 2 of 12 (17%) | `git log`, `room.json`, `checks/all-02/stage-2/report.json` |
| 3 | started (19:32); incomplete; the service does not start | 19:32 | 19:32 | n/a | none, run state error | `git log`, `checks/all-02/stage-3/report.json` |
| 4 | not started | n/a | n/a | n/a | n/a | n/a |

Total wall-clock from the dispatch (19:01:43) to the last request (19:32:52): about 31 minutes. The marks were typed by hand after the events, so the proxy log and the commit times are the authority, not `marks.log`. Harness runs after the run: 2 (`all-01` with the stale harness, `all-02` with the corrected one). No seat ran any.

### Later runs (not submitted)

After `final-03` we ran the factory twice more. Neither run claimed a stage, so we kept `final-03` as the submitted run.

- **final-04** (dispatched about 04:55 on 22 Dec): the lead asked the human a question in the room although its mandate forbids it, and waited. The verifier wrote product code itself and ran the organizer check twice (stage 1: 1 of 8 passed). The seats made no commit. The host ended the run at 10:38 after about 5.5 hours with no proxy request since 04:57.
- **final-05** (dispatched 10:55 on 22 Dec, with one added generic paragraph: no human answers questions, and each seat works only in its own role): the lead no longer asked the human. The builder made 6 commits and the verifier ran the organizer check once (stage 1: 1 of 8 passed, no claim) before later commits. At 11:09 the lead and builder models returned empty replies with no tool call, and the room stalled; the last proxy request was at 11:09:47 and the host ended the run at about 11:48. The final state of this run was not scored.

The empty-reply stall was seen in `final-01`, `final-03` and `final-05` and is the main open reliability fault of the free-tier model pool.

## 9. What it cost us in design

| Decision | What we chose | What we gave up or avoided | Why | Source |
|---|---|---|---|---|
| Models | Only free-tier models: Gemini lite models and Cloudflare gpt-oss | Stronger paid models | Cost 0.00 USD; the organizers provide no credits | `seat-models.md`, `usage-report.md` |
| Pools per seat | Gemini for lead and builder, Cloudflare for verifier and critic | A single pool | Different families for builder and critic; the heaviest seat gets the largest pool | `seat-models.md` |
| Frozen mandates | One revision frozen, with checksums, before the final runs | Fixing mandates between runs | Evidence that the run used the declared mandates; changes need both members and a new freeze | `docs/status/freeze.md` |
| Hands-off | No human input after the dispatch, even when seats stalled | Waking or steering a stalled seat | The autonomy rule; the stall is the result we report | `docs/retro/final-run-runbook.md` |
| Daily quota | Several full runs in one day | Waiting for resets | The deadline | `usage-report.md` for the three runs |

## 10. Known limits and what we would do with more time

| Limit | Evidence | Effect on the submission | What we would do next | Source |
|---|---|---|---|---|
| No stage claimed | `checks/all-02` | Exposure score is expected to be low or zero | Require a verifier quote of "claimed stage: N" before accepting a stage (dispatch v3, not yet tested in a run) | `checks/all-02/summary.json` |
| Seats never ran the organizer check | `checks/` empty in all runs | The services were accepted without it | Put the check in the verifier's mandate as a required step, not an optional one | run folders |
| Idle seats are never woken | F1 and F6 | A run can end silently | A supervisor or timer outside the room that re-sends the last hand-off (outside the autonomy rule, so a design question) | `proxy-usage.jsonl` |
| Free-tier pools are small | 25.6 M prompt tokens in 31 minutes; 84 rate-limit errors; all 12 Cloudflare keys were at their daily limit on 21 Dec 07:25 Dhaka, after the documented 00:00 UTC reset (we could not tell why) | One full run per day at most; no re-run on the morning of the deadline | Use smaller prompts and a longer pause between hand-offs, or a paid tier | key probe, `usage-report.md` |
| A harness out of date | F4 | Early failures were harness failures, not factory failures | Pull the organizers' repository before every run | `checks/all-01`, `checks/all-02` |
| Missing `RUN.md` for stages 2 and 3 | `git ls-files` | A stranger cannot follow run instructions for those two folders; the Dockerfiles exist | A mandate line: every stage folder has a `RUN.md` before acceptance | `git ls-files` |
| Uncommitted seat files | F7 | Part of the evidence (a stage-2 verdict) is in the room log only | A mandate line: commit all evidence before reporting | `git status` |

Honest stage reached: none claimed. The seats built Stage 1 and Stage 2 services and started Stage 3; the organizer's shipped checks pass 25% of Stage 1 and 17% of Stage 2.

## 11. Reuse

| Part | Reusable on another problem? | Why / what would change | Source |
|---|---|---|---|
| `mandates/` | yes | Generic seat behavior with no track identifiers (lint clean) | `mandates/`, freeze record |
| Ledger, verdict and hand-off templates | yes | Generic evidence structure | `templates/` |
| Run and check wrappers | partly | New-run, preflight, check and post-run scripts work for any track; the check command is track-specific | `ops/run/README.md` |
| Provider proxy and seat configuration | partly | The design carries over; the keys, pools and model names are specific | `ops/proxy/`, `ops/platform/` |
| Stage code | no | Problem-specific, and not part of the reusable factory | `stage-N/` |

Another team should take the mandates and the run scripts first, and should make the organizer's check a required step for the verifier from the first hour.
