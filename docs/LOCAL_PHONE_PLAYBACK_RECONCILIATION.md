# Local phone playback reconciliation — December 6, 2026

## Compared checkpoints before implementation

GitHub PR #21 was read-only verified open/draft at
`1b55ece369c5071123b42cf313efdfdd25a65ff7`. Its older PR description still lists
some gates that subsequent checked-in documentation closed. No PR metadata changed.

The root checkout at `619d051` is an October 4 development preservation checkpoint,
not the newest launch candidate. Its history diverges from PR #21 at `7df03e4`;
merging the entire older branch would reintroduce superseded runtime and dashboard
code. Root modifications, private result files, and all existing worktrees were
left untouched.

The newer candidate is the uncommitted work in `launch-integration-reviewed` on
PR #21's head. It adds exact business-timezone/DST handling, the four-section
white/baby-blue dashboard, and isolated phone/calendar acceptance tools. All 40
modified/untracked files were copied to the separate worktree
`worktrees/local-phone-playback-reconcile` on branch
`codex/local-phone-playback-reconcile`. A local SHA-256 manifest under ignored
`data/preserved-local-snapshot.json` verifies the original 40 files remain unchanged.
No environment files, databases, authorization stores, or recordings were copied.
Dependencies are reused through a local node_modules symlink; this is not a deployment artifact.

## What newer evidence closes

| Gate | Evidence and limit |
| --- | --- |
| AWS staging Calendar | `AWS_STAGING_GOOGLE_ACCEPTANCE.md` records real Google creation, repeated same-event moves and cancellation with fictional data. Historical acceptance, not a fresh account/grant check. |
| Hosted Voice Lab readiness | `HOSTED_VOICE_LAB_ACCEPTANCE.md` records authenticated hosted transport and saved configuration readiness. It explicitly records zero microphone/WAV starts and zero provider usage at that checkpoint. |
| Local phone conversation | `7001_RECOVERY_2026-11-14.md` records successful two-way Linphone audio, then user-confirmed booking/rescheduling/cancellation on the isolated Mac-owned 7001 app. Google event/UTC and call cleanup checks are documented. |
| Retained appointment | One confirmed test appointment was intentionally retained. No inspection, deletion, or restart affecting it occurred here. |
| Hosted live microphone/voice | No newer evidence found that closes hosted real speech, echo/interruption, spoken results, actual provider cost, or fresh-session live acceptance. Local phone success does not prove this separate transport. |
| Unattended AWS phone | Not closed. Mac ownership, stale ARI subscription recovery, restart ownership and 24/7 service/handover remain separate from the exercised local workflow. |

## Reconciled fix from 8db12d1

The fix commit is not an ancestor of PR #21. Its packet-tail padding already
exists in the launch candidate as `PcmuRtpPacer.finishTurn`, exposed through
`AudioSink.finishAudio`; however, the conversation service used it only for final
farewells. Ordinary completed questions could strand an 80-byte PCMU tail.

Four new synthetic conversation cases reproduced failure before the fix. The
service now calls the existing finalization hook once for a matching completed
audio turn, including normal prompts. Missing, stale, interrupted and duplicate
completion events cannot finalize a different turn. Model `response.done` alone
does not finalize audio. Actual transport drain still gates call completion,
including the existing final 20 ms tail, response/tool checks and spend limits.
The farewell-only second finalization was removed so browser drain request IDs
are not replaced by a duplicate finish request.

The older commit's custom PendingBargeIn/audio-accounting machinery does not exist
in this launch runtime. Its server VAD architecture delegates interruption to
OpenAI and deduplicates local playback truncation. That older state machine was
not reintroduced. Synthetic transport pacing tests and the loopback UDP gateway
regression from 8db12d1 were adapted to the current finishAudio/finishTurn APIs.

## Fresh verification

Mac ARM64, Node v26.7.0, existing locked dependencies:

- Focused voice/conversation/telephony/phone-operation suite: **196/196 passed**, 16 files.
- Full offline suite: **910/910 passed**, 112 files. The optional live-provider test was explicitly excluded.
- Backend TypeScript and frontend Vue typechecks: passed.
- Vite production dashboard build: passed.
- `git diff --check`: passed.
- Original checkpoint preservation: **40/40 file hashes unchanged**.

Tests run with an empty inherited environment apart from PATH/HOME. All provider
connections were synthetic or loopback, with disposable data and no .env in the
new worktree. An initial sandbox run could not bind loopback sockets (EPERM);
the authorized local-socket rerun passed. Initial fixture model/voice validation
and a missing required locationId were corrected before final validation.
The full suite passed; no test expectation was weakened to hide a runtime failure.

Evidence logs are retained in ignored `data/playback-review/`. The original candidate and draft PR are unchanged. The earlier review archive
does not identify this reconciliation and must not be used to deploy it. Local
checkpoint commits are recorded in the follow-up below.

## Next gates

No additional permission is needed to review this local diff. Publishing commits
or updating the draft PR can be a later requested repository action. Deployment,
merge to main, AWS changes, phone routing/ownership changes and live-account access
remain outside this task.

Before claiming live acceptance of this reconciliation, explicitly authorize a
controlled test of this exact candidate: ordinary and very short replies,
interruption, repeated turns, farewell and cleanup, followed by fake-patient
booking/rescheduling/cancellation. Preserve existing appointments and the active
7001 process; review retained-event ownership before any restart. Separately test
the hosted browser microphone flow and its Google test calendar after any later
approved staging deployment. Do not assume historical grants or billing remain
valid. Durable AWS phone ownership, reboot/network recovery and production/privacy
requirements are not established by offline tests.

## December 14 follow-up — local review checkpoint

Preserved source was saved as local commit `591b887` on the isolated branch. The
playback reconciliation and this report are saved in the following local commit;
use `git log -2` to identify it. No push, PR edit or merge was performed.

Added a browser-harness regression covering ordinary response completion, duplicate
completion, continued conversation and rejection of an old drain acknowledgement
during a later farewell. All 12 harness tests passed, and both typechecks passed
again. The final full offline suite passed **911/911 tests across 112 files**
(live-provider test excluded); whitespace checks passed. This protects the shared browser transport behavior affected by finalizing
every audio turn. There is no additional runtime change from the December 6 fix.

The two copied review screenshots remain untracked, as does the local dependency
symlink. Neither is part of the commits. Private data/evidence stays ignored. All
40 original local checkpoint hashes still match. Live acceptance and authorization
boundaries above remain unchanged.
