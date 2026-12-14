# Local candidate ready for review

## Verified scope

The current working candidate includes business-timezone booking safeguards, the simplified four-section white/baby-blue dashboard, and local isolated phone/calendar acceptance tools. Base commit: 1b55ece369c5071123b42cf313efdfdd25a65ff7. The changes are not yet committed or deployed; the source manifest identifies the exact review snapshot.

- Full regression run: 903 passed, 1 live-provider test skipped; 111 test files passed, 1 skipped.
- Backend TypeScript, Vue type checking, production dashboard build, and whitespace checks passed.
- Desktop/mobile dashboard and timezone save/reload verified in the isolated preview.
- Real Google lifecycle: exact 09:00 America/Denver booking, same-event move to 10:00, cancellation and UTC round-trip verified.
- Human Linphone acceptance: user reports creation, rescheduling, and cancellation working. Local records: two completed calls, two created appointments, two reschedules, one cancellation. Google event states/start times match local storage. Zero leftover PBX channels/bridges at follow-up.
- One confirmed test appointment is intentionally retained at the user's explicit request. Do not cancel, delete, migrate, or recreate it during release preparation.

## What remains separate

The working phone test still runs on the Mac, using the isolated ARI name and a private test database. Its subscription watchdog is a test-launcher safeguard; it is not a production service installation or a claim of automatic recovery across Mac sleep/reboot. Its calendar guard refuses mutations of events outside the current process's ownership set. Preserve the current process and retained appointment; any future restart involving existing test appointments needs an ownership-preserving recovery plan.

Google reauthorization is stored in a separate encrypted local test store. Root .env, the old authorization store, AWS configuration and production credentials were not changed. These local private files must not be uploaded with source.

## Proposed next release step: staging website/API only

1. Obtain explicit approval for a staging deployment. No AWS changes are authorized by this review.
2. Read the actual staging release, provider profile, service configuration, schema and health state. Repository deployment notes are historical, not evidence of current host state.
3. Prepare the approved candidate as an identifiable release; verify source manifest and Linux dependencies/build on the target architecture. Preserve the installed staging Google/OpenAI credentials and provider profile.
4. Take and verify a consistent backup, including encryption/signing-key recovery under the existing protected procedure. Verify the database schema matches this candidate before activation. Do not copy the local test database or retained appointment to AWS.
5. Stage files in a separate release directory. Review the exact service/release change and rollback target before switching. Do not activate local reconnection/phone/test scripts on AWS.
6. After approval, switch only the staging website/API release. Verify TLS, dashboard, admin access, timezone save/display, and the existing staged integrations. Restore the prior release on failure using the reviewed schema-compatible rollback procedure.
7. Leave DigitalOcean dialplan, SIP settings, the Mac 7001 listener, production, and all existing credentials unchanged.

Moving phone ownership to AWS, deploying to production, email/transfer acceptance, and unattended service/reboot recovery are separate gates. Never run two owners of the same Stasis application.

## Local evidence

Test log: /tmp/yibo-release-review-tests.log
Build log: /tmp/yibo-release-review-build.log
Phone/calendar details: docs/7001_RECOVERY_2026-11-14.md
Dashboard/timezone details: docs/TIMEZONE_AND_DASHBOARD_REVIEW.md

Review artifact lives under gitignored data/release-review. It contains source only, without .env files, databases, token stores, node_modules, build outputs or .git. The manifest gives SHA-256 for every included file. It is a review artifact, not a deployed release.
