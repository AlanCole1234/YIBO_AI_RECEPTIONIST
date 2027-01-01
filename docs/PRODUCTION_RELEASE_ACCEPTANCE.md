# Production release acceptance

This document is the final operator checklist for YIBO production release. It records
what the repository can verify automatically and what still requires the intended live
environment. Do not mark a live item complete from mocked or synthetic-provider tests.

## Phone beta review — January 1, 2027 UTC

**Release decision: hold production.** Start with the [six-call guide](BETA_PHONE_TEST.md)
and the [AWS operator runbook](AWS_PHONE_BETA_RUNBOOK.md). Software commits
`e080355` and `e0135c2` passed the Mac test run (972 passed, one opt-in live
OpenAI test skipped), backend and dashboard typechecks, and build. The production
preflight was exercised with disposable configuration only. The earlier Linux
result below predates the phone fixes. Rerun it at the reviewed release SHA.

| Gate | Evidence | Still required |
|---|---|---|
| Google and contact identity | Earlier isolated 7001 calls created a 9 AM Denver event, moved the same event once to 10 AM and cancelled it in both systems. A duplicate caller record required manual repair. | Fresh booking after the +1 fix, two moves of the same entry, cancellation, every deployed calendar route and route-change protection. |
| Voice | Four earlier isolated sessions logged cleanup. Across 17 turns, median speech-stop to first model audio was 717 ms and p95 was 2,807 ms. First audio to first outbound RTP packet p95 was 6.46 ms. | These timings exclude the handset and network playback. Test perceived latency, locale, interruption during speech and tools, repeated confirmations, one farewell, and both hangup paths on the final build. |
| Asterisk | The earlier connection loss left a ringing call requiring manual cleanup. Synthetic reconnect tests cover lost end events, unknown channel alerts, malformed inventory and replacement. | Rehearse a dropped link, readiness loss, owner conflict, and restart. Unknown channels require operator inspection. Do not infer safe caller identity from inventory or terminate unrelated calls. |
| Transfer | The candidate uses the internal dialplan for staff extensions 200–299 and rejects external numbers and lab routes. A late failure after hangup no longer restores a completed conversation. | 7001 has transfers disabled. With approval, verify an actual staff answer and two-way audio on a separate controlled route. A successful handoff request does not establish an answer. |
| Failure handling | Offline tests cover overlapping appointments, duplicate provider output, failed writes and moves, cancellation rejection, RTP failure, runtime disconnect, and delayed booking recovery. | On a controlled test system verify no false success, no duplicate writes, no orphaned resources and no provider retry changing an existing booking. Run the email, role and browser checks below. |
| Hosting | Disposable SQLite restore and preflight passed. Blank AWS configuration fails closed. | Review the Linux service, inspect private ingress, validate credentials and readiness, test alert delivery, off-host restore and reboot on the target. No AWS changes were made. |

Asterisk documents a channel-type mismatch for redirects and provides a
[dialplan continuation operation](https://docs.asterisk.org/Latest_API/API_Documentation/Asterisk_REST_Interface/Channels_REST_API/#continueindialplan).
Confirm the actual PBX implements the reviewed [internal dialplan](../deploy/asterisk/extensions.conf)
before enabling any staff transfer. The isolated Mac process has not been restarted
onto these commits. Its test-only launcher has earlier local changes outside the release commits.

## Historical Linux software gate — passed December 31, 2026

Published candidate `5dc2b9d373edd99cbf00b41460c9340ef8ed38b8` passed
[Ubuntu CI run 53](https://github.com/AlanCole1234/YIBO_AI_RECEPTIONIST/actions/runs/53051154010):
frozen install, **952/952 offline tests**, backend/dashboard typechecks and build,
Node 22.13.0 / pnpm 11.19.0 / Linux x64. No live-provider tests ran. The candidate
is ready for controlled live testing; all live, deployment and production preflight
evidence requirements below remain open. Publication approval was granted; the
following earlier blocked status is historical. Working 7001 remains untouched.

## Review follow-up

Local review commit `ae87c71` and CI preparation `3ee2bf2`: **952/952 offline tests**,
both typechecks and build pass. Linux CI has not run: explicit approval to publish
the isolated branch to the public GitHub repository is pending after automatic
approval review rejected the push. No deployment, routing or live service changes.

## Earlier local candidate — December 31, 2026

Branch `codex/beta-readiness-audit`, runtime fixes `a695a00`, preflight `2902241`;
base `6807006`. **942/942 offline tests**, both typechecks and dashboard build pass
on Mac ARM64 / Node 26.7.0. This is local software evidence only: no new Linux CI,
production preflight, live provider test, deployment or target-host restore was
performed. All live checkboxes below remain subject to their own evidence. See the
[current beta audit](BETA_READINESS_AUDIT_2026-12-31.md) for historical evidence,
fixes, limitations and operator steps. Do not infer current acceptance from earlier
7001 success or November staging readiness.

## Automated software gate

Before touching live infrastructure, verify the exact candidate commit with:

```bash
pnpm install --frozen-lockfile
pnpm typecheck
pnpm test
pnpm build
pnpm release:preflight
```

The release preflight must run with the intended production environment, not a local
development `.env`. It requires an explicit tenant, region, active regional database,
OpenAI Realtime, Google OAuth, Resend, stable signing/encryption keys, HTTPS dashboard
and redirect URLs, and complete Asterisk/UDP settings.

Record:

- Candidate commit:
- GitHub Actions run:
- Test count:
- Build result:
- Preflight result:
- Operator:
- Date/time:

## DEPLOY-001 — target host and data

Complete before admitting traffic.

- Identify the target host, region and tenant.
- Confirm Node >=22.13 and the repository pnpm version.
- Mount the active regional SQLite database on durable storage and set the matching
  `YIBO_DATABASE_<REGION>` path explicitly.
- Stop writers or use a consistent SQLite online backup before migration or restart.
- Store durable database backup, checksum and recovery keys outside Git.
- Verify `PRAGMA integrity_check` and `PRAGMA foreign_key_check` on the backup.
- Preserve the Google token encryption key and admin session signing key in protected
  secret storage.
- Confirm HTTPS/reverse proxy, secure session behavior and the exact dashboard origin.
- Restrict ARI and RTP networking to the PBX/private network. Do not expose ARI or the
  RTP range publicly.
- Start the container/process and verify Docker/process health plus `/api/health`.
- Login as an authorized admin and verify `/api/admin/readiness` reports no blockers.
- Rehearse restore to a separate path and confirm the restored app can read expected
  business configuration without modifying production data.

Evidence:

- Host:
- Region / tenant:
- DB path:
- Backup location/reference:
- Backup checksum:
- Integrity check:
- Foreign-key check:
- Restore rehearsal:
- HTTPS/session:
- Network/firewall:
- Health/readiness:
- Operator/date:

## ACCEPT-001 / OPS-007 — live providers and call path

Use synthetic contacts and a dedicated test calendar. Do not use real patient/customer
information for acceptance.

### Google Calendar

- OAuth connection succeeds for the intended tenant.
- Every effective location/professional calendar route is accessible.
- FreeBusy returns for the intended calendar.
- Create a test booking and record the external event identity.
- Reschedule twice and confirm the same event identity is retained.
- Cancel the booking and confirm the intended event is cancelled/deleted according to
  the adapter contract.
- Confirm route-change protection blocks mappings while non-cancelled bookings depend
  on them.

### OpenAI Realtime and voice behavior

- A real Realtime session opens with the configured model.
- The assistant speaks the configured locale; es-MX must remain Spanish with the
  configured neutral Mexican style.
- Availability is checked before offering/bookings when required by policy.
- Customer/contact confirmation occurs before booking.
- Spoken appointment time is localized correctly.
- The assistant gives exactly one final farewell and the call ends cleanly.
- Interrupting the assistant cancels/continues correctly without duplicate actions.
- No duplicate booking occurs from repeated or retried tool output.

### PBX / Asterisk / RTP

- Test DID maps to exactly one intended tenant/location.
- Incoming call reaches the configured ARI application.
- Bidirectional audio is intelligible.
- External Media/RTP uses only the configured private host and UDP range.
- Human transfer reaches the trusted configured destination.
- Caller hangup and application-initiated hangup both clean up bridge, media channel,
  runtime session and call state.
- No stale bridge/session remains after failure or normal completion.
- Verify silent-network failure and reconnection without creating a second subscriber.
- Confirm readiness becomes unavailable on connection loss; a green API health check alone is insufficient.
- Verify a competing application owner causes an operator-visible stop, not an ownership fight.
- Verify unattended restart/reboot recovery on the intended AWS phone host, separately from the Mac test.

### Email / Resend

- Booking-created email is sent to the synthetic recipient.
- Reschedule email is sent.
- Cancellation email is sent.
- Delivery status is recorded.
- At least one provider failure/retry path is verified without changing appointment
  success semantics.

### Browser / administration

- Owner/tenant admin, operator/secretary and read-only behavior match role policy.
- Unsaved-change warnings work.
- Two-tab stale version conflict returns the intended conflict path; no silent
  overwrite occurs.
- Google reconnect flow works from the dashboard when the grant is absent/expired.
- Readiness reflects provider and location blockers accurately.

Evidence:

- Test phone/DID:
- Test calendar:
- Realtime model:
- Google OAuth result:
- Booking event identity:
- Reschedule identity retained:
- Cancellation result:
- Spoken locale/time:
- Farewell/hangup:
- Interruption:
- Transfer:
- RTP cleanup:
- Resend created/rescheduled/cancelled:
- Browser roles/conflict:
- Final `/api/admin/readiness`:
- Operator/date:

## Release decision

Release may be marked production-ready only when:

1. the software gate is green on the exact deployed commit;
2. DEPLOY-001 has complete target-host evidence;
3. ACCEPT-001 / OPS-007 has complete live-provider evidence;
4. no unresolved provider or location blocker appears in readiness;
5. the rollback/restore path has been rehearsed and the durable backup is available.

If any item is missing, describe the missing evidence rather than marking the gate
complete.
