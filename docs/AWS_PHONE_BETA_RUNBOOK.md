# AWS phone beta operator runbook

**Prepared locally. No host, account, routing or deployment changes authorized.** Use synthetic contacts, a dedicated Google calendar and a test inbox only. Verify the target host, owner, test DID, private PBX path, transfer extension, costs, backup destination and rollback contact before any change. Require separate activation approval. No real patient information until privacy and HIPAA review is complete.

## 1. Select the release and host

- Run the [Linux gate](../.github/workflows/release-gate.yml) on the exact reviewed SHA. Retain the prior release, lockfile, built dashboard, unit, private configuration version and schema inventory. Use Node 22.16+ with SQLite and the pinned pnpm version. Install frozen dependencies including tsx. Build in an isolated checkout without provider credentials.
- Use the [standalone phone unit](../deploy/aws/phone-beta/yibo-phone.service.example) on an approved Linux host with systemd credential support. Validate with systemd-analyze verify on the actual host before activation. The existing web-only unit strips ARI variables. Never overlay these files on staging. Use one writer and one ARI subscriber. Do not share the Mac's 7001 subscription. Validate Asterisk ownership before connecting. The process lock only protects one local filesystem.
- Use encrypted persistent local storage at /var/lib/yibo, owned by yibo-api, mode 0700. Mount it before startup. Place the immutable release at /opt/yibo/current. Only the HTTPS proxy should reach the loopback API. Review the [proxy template](../deploy/aws/Caddyfile.example). Keep ARI, SIP and media off public ingress on the API host. Restrict API-to-PBX control and bidirectional RTP to the approved private peer and ports. Verify private networking survives reboot.
- The current bootstrap selects a known tenant profile before opening its regional database. A new paying customer's arbitrary tenant ID will not bootstrap automatically. Review provisioning and isolation first. Never seed an empty production database by starting the demo app.

## 2. Enter configuration privately

Use the [empty template](../deploy/aws/phone-beta/phone.env.example). Keep the authorized secret version in a restricted vault. Provision /etc/yibo/phone.env on the host privately, root-owned 0600 inside a 0700 directory. Never put values in chat, Git, command arguments, screenshots, CI or logs. Use a dedicated service account. [systemd credentials](https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html) deliver the file to Node. [Node env-file behavior](https://nodejs.org/api/cli.html#--env-filefile) gives inherited variables precedence. Check for conflicting service overrides without printing secrets.

| Configuration | Operator check |
|---|---|
| YIBO_TENANT_ID, YIBO_REGION, YIBO_DATABASE_US or YIBO_DATABASE_MX | Match the initialized tenant and absolute durable path. Use the same path in the backup service. Keep the instance lock enabled at a separate persistent path. |
| YIBO_ADMIN_SESSION_KEY, YIBO_TOKEN_ENCRYPTION_KEY | Independent stable secrets. Session key at least 32 bytes after trimming. Google key exactly 64 hex characters. Preserve the original key for existing grants and test decryption on a restore. |
| YIBO_DASHBOARD_ORIGIN, GOOGLE_REDIRECT_URI, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET | Approved HTTPS origin and registered callback ending in /api/integrations/google/callback. Check each location and professional's calendar in readiness. |
| OPENAI_API_KEY, YIBO_RUNTIME, RESEND_API_KEY, YIBO_EMAIL_FROM | Scoped beta project, openai-realtime, approved persisted model, verified test sender and controlled recipient. Check spend limits. |
| ASTERISK_ARI_* and YIBO_ASTERISK_MEDIA_* | Unique approved application, private ARI endpoint and credentials, local private bind IP, agreed UDP range. Keep recording, outbound dialing and external transfers off. Internal transfers require a staffed 2xx extension in yibo-internal. |

The service runs release preflight before startup. It checks configuration and the existing tenant row. It cannot prove access, grant decryption, media connectivity, data integrity or availability of staff.

## 3. Protect and restore data

1. Before migration, stop new traffic and drain calls. Use [the backup job](../deploy/backup/run-backup.sh) and [private backup settings](../deploy/backup/backup.env.example) with the exact release SHA, all hosted regions and independent restic repository/password files. Keep recovery keys separately recoverable. Do not copy a running SQLite file alone.
2. Verify the online snapshot, SHA-256 manifest, integrity and foreign keys. Require backup.upload.complete and a successful off-host restore before enabling the [hourly timer](../deploy/backup/yibo-backup.timer.example). Monitor disk use and approve retention separately. The job does not prune.
3. Restore the chosen restic snapshot into an empty private scratch directory. From the reviewed release, set SNAPSHOT to the downloaded manifest directory and NEW_PATH to a fresh, absent directory on encrypted storage. Run these offline commands.

```sh
node --import tsx src/cli/database-backup.ts verify --directory "$SNAPSHOT"
node --import tsx src/cli/database-backup.ts restore --snapshot "$SNAPSHOT" --directory "$NEW_PATH"
node --import tsx src/cli/database-backup.ts verify --directory "$NEW_PATH"
```

4. Compare release, regions, tenant configuration, roles, booking counts and test login in isolation. Disable outbound providers and PBX on the restore. Record elapsed time and the latest recoverable timestamp. Preserve originals, WAL files, claims and operation history.

## 4. Monitor and decide

Proposed initial alerts for operator review, not measured service guarantees. Forward only allowlisted event names, counts and timings. Exclude provider payloads, audio, phone numbers, OAuth URLs and headers. Configure [CloudWatch alarms with SNS](https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/CloudWatch_Alarms.html) or equivalent and prove actual notification receipt.

- Check /api/health every minute. Alert on two misses, service restart loops, low disk or a failed backup. Alert if the last verified upload is older than 90 minutes. Check /api/admin/readiness with an authorized admin at startup, after recovery and before traffic. Keep it private.
- Alert on telephony.ari.application_replaced, untracked_channel, reconciliation_failed, repeated heartbeat_timeout or sustained disconnection. Check the PBX's application, channels and bridges before action. A missed start cannot be reconstructed from a channel ID. Never bulk hang up unknown calls or launch a competing subscriber.
- Investigate calendar.recovery.failed immediately and repeated calendar.recovery.held or calendar.recovery.still_running. Compare the specific saved row and Google event before retrying. Check failed notification deliveries separately. Do not replay bookings to resend email.
- Track speech_to_first_audio and first_audio_to_rtp separately. Investigate repeated delays above three seconds, clipped speech, multiple goodbyes, missing cleanup or duplicate mutations. Measure perceived delay on a real phone.
- Rehearse provider outages, delayed responses, duplicate confirmations, simultaneous booking attempts, hangup mid-action, network loss, owner replacement and reboot on isolated infrastructure. Verify recovery, one subscriber, no stranded sessions and no false success. Run the [phone guide](BETA_PHONE_TEST.md) and complete [release acceptance](PRODUCTION_RELEASE_ACCEPTANCE.md).

## 5. Roll back on failure

Stop admitting test traffic, drain calls and stop the single writer. Preserve a fresh failure snapshot. If schema-compatible, restore the previous release and matching configuration. Otherwise restore into a new verified path and reconcile post-snapshot Google changes and pending operations before switching. Never overwrite the only database or replay provider writes blindly. With approval, start one owner, verify health, readiness, Google event identity, a synthetic call and the backup alarm. Keep traffic closed if any check fails.
