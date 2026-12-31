# First beta readiness audit — December 31, 2026

**Decision: reviewed candidate passed Linux CI and is ready for controlled live testing; live beta/customer release is not accepted.**
Branch: `codex/beta-readiness-audit`. Base: `6807006`, preserving the newer local
checkpoint on top of draft PR #21 (`1b55ece`). No merge, push, deployment, account
access, routing change, service restart or existing appointment mutation was performed.

## Linux CI accepted — December 31, 2026

The owner explicitly approved publishing the beta branch and running Linux CI.
Branch `codex/beta-readiness-audit` was published; the earlier publication block
below is resolved. GitHub Actions [Release gate run 53](https://github.com/AlanCole1234/YIBO_AI_RECEPTIONIST/actions/runs/53051154010)
completed successfully on exact commit `5dc2b9d373edd99cbf00b41460c9340ef8ed38b8`.

- Ubuntu runner, Linux x64, Node `22.13.0`, repository-pinned pnpm `11.19.0`.
- Frozen-lockfile dependency installation: passed.
- Backend and dashboard typechecks: passed.
- Full offline suite: **952/952 tests, 113 files**, 44.68 seconds.
- Production dashboard build: passed.
- No CI failures, test relaxations, dependency changes or runtime patches were needed.
- Optional live tests explicitly excluded; no provider credentials were supplied.

The candidate is ready for an operator-assisted live acceptance session, not a
customer release. The working 7001 process was not replaced, stopped or connected
to from this task. No deployment, merge, routing change, AWS action or existing
appointment mutation occurred. The evidence documentation added after this run
does not change executable code. Subsequent branch CI runs are visible in GitHub.

### Live test sequence

1. Identify the version currently owning 7001 and an idle test window. Do not start
   the candidate while that application is already owned. Any controlled switch
   must preserve the existing route, keep the previous launcher available and be
   explicitly coordinated with the owner; no switch has occurred yet.
2. Audio first: short and ordinary replies, multiple turns, interruption, goodbye,
   then confirm call/media/bridge cleanup. Use fictional names only.
3. After verifying the dedicated test-calendar grant and mappings, create one new
   labeled fictional appointment, move it twice with the same Google event identity,
   and cancel only that new event. Confirm business-local time and UTC readback.
4. Hosted microphone acceptance must identify the version actually deployed.
   Current staging is not this branch; testing this candidate there requires a
   separately approved staging deployment. Do not mark candidate hosted acceptance
   from tests of an older release.

## Scope and evidence quality

Reviewed the repository inventory, the three release/status documents and the
release-critical implementation/test paths: application bootstrap, ARI/media and
conversation lifecycle, Realtime adapter, hosted voice authorization, scheduling
and Calendar adapters, appointment mutation/reconciliation, admin guards,
observability, CI, deployment templates and release preflight. This is a targeted
engineering audit supported by the full offline suite, not a claim that every line
has been formally reviewed or that external infrastructure has been verified.

The root checkout is the older phone preservation branch (`619d051`). Work was
isolated from it and from the original dirty reviewed checkout. The new worktree
reuses installed dependencies via an untracked symlink; no secret files or databases
were copied. The live 7001 process, credentials, routing, and retained appointments
were not inspected or changed during this audit.

## Implementation compared with documented progress

| Area | Actual implementation/evidence | Remaining acceptance |
| --- | --- | --- |
| Business timezones | Selected IANA zone, Denver default, UTC instants, DST gap/fold rejection, explicit-offset handling and Google zone-aware writes exist in the preserved checkpoint. Timezone and appointment tests pass. | Spoken local-time confirmation and Google readback on the exact deployed candidate. Do not infer these from older releases. |
| Booking/move/cancel | Existing confirmation gates, idempotency, tenant/location ownership, ETag fencing, operation intent and recovery protect mutations. Full suite includes competing edits, repeated moves, cancellation and uncertain outcomes. | Fresh fake-patient lifecycle on the candidate; preserve all pre-existing events. |
| Google Calendar | Historical real staging CRUD is documented in `AWS_STAGING_GOOGLE_ACCEPTANCE.md`; this is not current authorization verification. New fixes below prevent false availability and bound requests. | Current grant validity and production OAuth readiness. Earlier documentation records Testing-mode authorization; current account state was not read. |
| OpenAI Realtime | Existing server-only integration, transport profiles, startup bounds, turn serialization, spending limits and completion tests remain intact. Ordinary phone reply playback fix `6807006` is included. | Current key/model/billing, intelligibility, interruptions, complete short replies, goodbye and provider usage on real calls. |
| Live phone | Historical 7001 success includes user-reported create/move/cancel. The December candidate audio test was prepared, but no completed acceptance result is recorded in this chat. New ARI recovery is synthetic-tested only. | Exact candidate phone call, dropped-network/restart recovery, transfer and bridge/media cleanup. A successful HTTP health check is insufficient. |
| Hosted microphone | Authenticated same-origin Voice Lab with bounded buffers and session/role checks exists and tests pass. Historical staging readiness explicitly did not exercise a real microphone session. | Human microphone/echo/interruption/farewell test on the deployed candidate. Current AWS release was not checked. |
| Security/error handling | Existing authorization, tenant isolation, conflict handling, redacted telemetry and provider-failure tests pass. New ARI credentials use a header rather than a URL query. | Operational secret custody, target-host network restrictions, privacy requirements and customer authorization. Automated checks are not a compliance certification. |
| Deployment | Historical AWS staging/backup evidence exists. The Node API service deliberately strips ARI variables; Docker Compose is a simulation. Neither establishes unattended AWS telephony. | Approved phone ownership/service plan, Linux candidate validation, protected target data and keys, restore rehearsal, live acceptance and rollback before production. |

## Reviewable fixes

`a695a00` — phone recovery and Calendar safety:

- Missing/malformed FreeBusy data no longer means the calendar is empty. Reject
  missing results, invalid timestamps, reversed intervals and missing offsets.
  Seven new cases failed against the original implementation and pass with the fix.
- Readiness checks every active professional's effective calendar route, following
  the resolver's trimmed override/fallback rules. A missing route is no longer
  hidden by another professional's configured calendar.
- Google OAuth, access checks and Calendar HTTP requests have a ten-second deadline
  per request, including response-body consumption. Redirects are refused. Failed
  refresh/body reads preserve the saved grant; uncertain mutations are not
  automatically replayed by the adapter. Existing appointment reconciliation remains
  responsible for deciding their outcome. This is not a single ten-second deadline
  for an entire multi-request booking transaction.
- ARI registers lifecycle handlers before awaiting its handshake. Startup/shutdown
  failure is bounded and sanitized. A ping every 15 seconds detects a missing pong
  at the next interval and uses the existing reconnect backoff.
- `ApplicationReplaced` stops this subscriber rather than fighting another owner.
  This intentionally requires operator attention; it is not proof of exclusive
  ownership or recovery of all resources after a host crash.
- Event-handler rejection is contained and reported without raw provider details.
  Telephony readiness follows current socket state, rather than remaining true
  merely because credentials were configured. Socket readiness is not acoustic
  acceptance or an independent PBX registration inventory.

`2902241` — deployment preflight:

- Reject credential-bearing/malformed origins, the wrong Google callback path,
  ARI URLs containing credentials/query/fragment, directories used as DB paths,
  and unsupported recording/outbound flags. Eight regression cases reproduced the
  earlier false pass. Error output names fields without echoing their values.
- No target environment was loaded and no production preflight pass is claimed.
  The check still validates configuration presence/shape, not database integrity,
  tenant provisioning, live provider access or production host safety.

## Validation

Mac ARM64, Node `v26.7.0`, existing installed dependencies; inherited environment
cleared except PATH/HOME; optional `*.live.test.ts` explicitly excluded.

- Before changes: **911/911 tests**, 112 files.
- Calendar/OAuth/readiness/synthetic phone booking focus: **80/80**.
- ARI lifecycle/client/readiness focus: **31/31**.
- Production preflight: **11/11**, entirely fictional environment values.
- Final full offline suite: **942/942**, 113 files, 30.47 seconds.
- Backend `tsc --noEmit`: passed.
- Dashboard `vue-tsc --noEmit -p dashboard/tsconfig.json`: passed.
- Vite production dashboard build: passed.
- Diff whitespace check: passed.

One restricted-sandbox focused run timed out in the socket-based phone scenarios;
rerunning with local-socket access passed. No assertion was relaxed. Local logs are
in `/tmp/yibo-beta-*.log`; they are not durable acceptance evidence or committed
artifacts. No fresh frozen install, Linux CI, real provider call, Docker deployment,
or target-host backup/restore occurred. Review the complete branch, including its
preserved base commits, before merging or deploying.

## Ordered next actions and ownership

1. **Engineer/reviewer:** review `a695a00` and `2902241` plus preserved base changes.
   Run the frozen-install CI gate on Linux for this candidate. Local commits are
   prepared; nothing was pushed or merged.
2. **Owner + engineer:** arrange a controlled candidate live test. Do not start a
   second subscriber against the working 7001 app. Confirm which version owns it
   and an idle test window before any approved candidate switch. Keep the previous
   launcher/release available for rollback and leave original data/appointments
   untouched. Use newly created, clearly labeled fictional appointments only.
3. **Owner:** sign in to staging privately using existing credentials. Never send
   a password, API key or Google token in chat. A staging login/microphone test
   exercises the version actually deployed there, not this new branch. Applying
   this candidate to staging needs an explicit deployment decision first.
4. **Owner + engineer:** if Google reports disconnected, reconnect through the
   authenticated dashboard and select the dedicated test calendar. Verify access
   before creating a new test event. Do not replace keys, reuse another calendar
   or alter retained appointments as a shortcut.
5. **Deployment operator:** approve a separate unattended AWS phone ownership plan
   and validate private ARI/RTP connectivity, reboot/network recovery, single
   subscriber, monitoring, real transfer destination, durable database/keys and
   off-host restore. Existing API-only service settings must not be silently
   repurposed for telephone ingress. No routing handover is authorized by this report.
6. **Release owner:** complete `PRODUCTION_RELEASE_ACCEPTANCE.md` for the exact
   deployed commit, including enabled email delivery. Finish privacy/HIPAA review
   before using patient data. Production deployment and admission of customer
   traffic remain approval gates; all current tests use fictional data.

The next milestone is candidate live acceptance, not feature expansion. Historical
staging evidence and green offline tests cannot substitute for these gates.

## Commit-review follow-up — Linux validation prepared, awaiting publication approval

Reviewed the beta commits and found an additional malformed Google token-response
path: null/non-string tokens or invalid expiry values could throw or reach grant
storage. Six new regression cases reproduced failure. Commit `ae87c71` validates
the complete response before saving, preserves the existing grant on malformed
responses and retains a replacement refresh token when supplied. Added tests also
verify healthy ARI ping/pong and cancellation of pending reconnect on shutdown.

Fresh local verification after review: **952/952 offline tests in 113 files**,
backend and dashboard typechecks, Vite build and whitespace checks pass. The OAuth
focus passes 46 tests and ARI lifecycle focus passes 7. No live provider test ran.

There is no local Docker/Podman/Colima runtime. Commit `3ee2bf2` prepares the existing
Ubuntu GitHub Actions release gate for this isolated branch and explicitly excludes
optional live-provider tests. It retains frozen dependency installation, both
typechecks, full offline tests and build, with no deployment or secret inputs.

GitHub is confirmed to be the public existing repository. Automatic approval review
rejected the attempted branch push as external code publication requiring explicit
user approval. The rejected command made no changes; both commits were subsequently
saved locally only. The user has been asked to approve publication of this branch
for Linux CI. **Linux validation has not run and readiness for candidate live testing
is not declared yet.** No alternate publication method was attempted. Outgoing
changed files were scanned for common secret patterns and sensitive filenames;
none were flagged. This check does not substitute for review.

Next action: after explicit publication approval, push the isolated branch, inspect
and resolve the Ubuntu CI results, record the verified SHA/run, then schedule live
acceptance without silently replacing the working 7001 subscriber. Phone routing,
AWS, live services, credentials and existing appointments remain untouched.
