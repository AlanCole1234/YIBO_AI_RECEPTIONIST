# AWS phone beta operator runbook

**Prepared locally. No host, account, routing or deployment changes authorized.** Use synthetic contacts, a dedicated Google calendar and a test inbox only. Verify the target host, owner, test DID, private PBX path, transfer extension, costs, backup destination and rollback contact before any change. Require separate activation approval. No real patient information until privacy and HIPAA review is complete.

## Private beta design and limits

This candidate assumes one dedicated EC2 Linux host for one non-healthcare business, a private connection to the existing always-on PBX and a separate beta number and application. No Mac tunnel, laptop process, browser session, shared SQLite filesystem or 7001 subscription is part of the design. The API and ARI client share one process. Caddy serves the dashboard. A host failure still requires recovery. This is a single-host pilot with no automatic multi-zone failover.

Before spending money or installing anything, obtain approval for the AWS account and region, host size, encrypted volumes, DNS, budget, backup retention and alarm recipient. Obtain separate approval for the PBX application and test routing. Use a dedicated beta Google grant, OpenAI project and sender. Record the last known good release, config versions, key recovery owner and restore location privately.

**Local rehearsal** — run `node --import tsx tests/fixtures/private-beta-host.mts` from the release checkout. This starts only disposable loopback processes with synthetic credentials. It rejects a duplicate process, checks simulated alerts, saves a booking, takes an online backup, kills the test process, starts another and verifies login and booking after both restart and restore. The test starts the replacement itself. It does not invoke AWS, systemd, a real PBX or remote storage.

## 1. Select the release and host

- Run the [Linux gate](../.github/workflows/release-gate.yml) on the exact reviewed SHA. Retain the prior release, lockfile, built dashboard, unit, private configuration version and schema inventory. Use Node 22.16+ with SQLite and the pinned pnpm version. Install frozen dependencies including tsx. Build in an isolated checkout without provider credentials.
- Use the [standalone phone unit](../deploy/aws/phone-beta/yibo-phone.service.example) on an approved Linux host with systemd credential support. Validate with systemd-analyze verify on the actual host before activation. The existing web-only unit strips ARI variables. Never overlay these files on staging. Use one writer and one ARI subscriber. Do not share the Mac's 7001 subscription. Validate Asterisk ownership before connecting. The process lock only protects one local filesystem.
- Use encrypted persistent local storage at /var/lib/yibo, owned by yibo-api, mode 0700. Mount it before startup. Place the immutable release at /opt/yibo/current. Only the HTTPS proxy should reach the loopback API. Review the [proxy template](../deploy/aws/Caddyfile.example). Keep ARI, SIP and media off public ingress on the API host. Restrict API-to-PBX control and bidirectional RTP to the approved private peer and ports. Verify private networking survives reboot.
- Use [administrator provisioning](OPERATIONS_RUNBOOK.md#first-business-account) with an approved new identity and an empty dedicated database. Match the tenant ID and region in every service. Complete onboarding and verify the calendar before routing calls. Keep demo databases separate.

## 2. Enter configuration privately

Use the [empty template](../deploy/aws/phone-beta/phone.env.example). Keep the authorized secret version in a restricted vault. Provision /etc/yibo/phone.env on the host privately, root-owned 0600 inside a 0700 directory. Never put values in chat, Git, command arguments, screenshots, CI or logs. Use a dedicated service account. [systemd credentials](https://www.freedesktop.org/software/systemd/man/latest/systemd.exec.html) deliver the file to Node. [Node env-file behavior](https://nodejs.org/api/cli.html#--env-filefile) gives inherited variables precedence. Check for conflicting service overrides without printing secrets.

| Configuration | Operator check |
|---|---|
| YIBO_TENANT_ID, YIBO_REGION, YIBO_DATABASE_US or YIBO_DATABASE_MX | Match the initialized tenant and absolute durable path. Use the same path in the backup service. Keep the instance lock enabled at a separate persistent path. |
| YIBO_ADMIN_SESSION_KEY, YIBO_TOKEN_ENCRYPTION_KEY | Independent stable secrets. Session key at least 32 bytes after trimming. Google key exactly 64 hex characters. Preserve the original key for existing grants and test decryption on a restore. |
| YIBO_DASHBOARD_ORIGIN, GOOGLE_REDIRECT_URI, GOOGLE_CLIENT_ID, GOOGLE_CLIENT_SECRET | Approved HTTPS origin and registered callback ending in /api/integrations/google/callback. Check each location and professional's calendar in readiness. |
| OPENAI_API_KEY, YIBO_RUNTIME, RESEND_API_KEY, YIBO_EMAIL_FROM | Scoped beta project, openai-realtime, approved persisted model, verified test sender and controlled recipient. Check spend limits. |
| ASTERISK_ARI_* and YIBO_ASTERISK_MEDIA_* | Unique approved application, private ARI endpoint and credentials, local private bind IP, agreed UDP range. Keep recording, outbound dialing and external transfers off. Internal transfers require a staffed 2xx extension in yibo-internal. |

The [host preflight](../deploy/aws/phone-beta/preflight.mjs) runs the existing release checks plus the private beta checks at each service start. Use a unique `yibo-beta-<slug>` application, private IPv4 peer and media addresses, a same-origin Google redirect, loopback port 3000, `YIBO_PRIVATE_BETA=1`, and no legacy GOOGLE_CALENDAR_ID. Choose one database file, /var/lib/yibo/us.sqlite or /var/lib/yibo/mx.sqlite, mode 0600. The database must contain one matching active business and an active owner. Preflight checks SQLite consistency but cannot confirm provider access, voice quality or staff availability.

### Host checklist after approval

1. Review [EC2 instance roles](https://docs.aws.amazon.com/AWSEC2/latest/UserGuide/iam-roles-for-amazon-ec2.html) and [EBS encryption](https://docs.aws.amazon.com/ebs/latest/userguide/ebs-encryption.html). Use encrypted persistent volumes for data and backup staging. Keep backups on a separate filesystem. Restrict public web traffic to the approved HTTPS proxy and certificate validation. Use private host administration. Check the PBX tunnel is a host service that returns after boot.
2. Use a root-owned immutable release, /usr/bin/node, restic on /usr/bin or /bin, AWS CLI v2 at /usr/local/bin/aws and a dedicated yibo-api user. Run `sh deploy/aws/phone-beta/verify-units.sh` on Linux. Check the proxy configuration with Caddy on the host. The Linux release workflow includes the unit check. These steps never authorize activation.
3. Stage the phone and monitor service examples and the monitor timer from deploy/aws/phone-beta, plus yibo-backup.service and yibo-backup.timer from deploy/backup, under /etc/systemd/system without the .example suffix. Install [the backup drop-in](../deploy/aws/phone-beta/backup-credentials.conf.example) as yibo-backup.service.d/credentials.conf. Keep /etc/yibo/{phone.env,backup.env,monitor.env,restic-password,restic-repository} root-only. Confirm no provider credentials appear in monitor.env. Never copy a working phone environment.
4. After host approval, validate prerequisites, reload units, then enable the approved proxy, private network service and yibo-phone.service at boot. Keep traffic closed. Run the manual backup and restore below. Only then enable yibo-backup.timer and yibo-monitor.timer at boot. The phone unit retries a stopped process after 35 seconds. Explicit operator stops stay stopped. Never run two owners or delete a live lock.
5. With a separate test route approved, reboot the host and test with the Mac disconnected. Confirm one ARI owner, HTTPS login, a working synthetic call, a single correctly timed calendar event, rescheduling, cancellation, call cleanup and recovery after a private-network interruption. Log elapsed times and alert receipt before passing acceptance.

## 3. Protect and restore data

The [storage template](../deploy/aws/phone-beta/backup-storage.json) creates a dedicated private [versioned S3 bucket](https://docs.aws.amazon.com/AmazonS3/latest/userguide/Versioning.html) and an unattached writer policy after approval. It requires TLS and retains the bucket on stack removal or replacement. Review IAM changes before attaching the writer to an EC2 role. It grants object access under `yibo/` and deletion only under `yibo/locks/`. Use a separate recovery identity with access to prior versions. Versioning does not guarantee immutability. Review storage costs, retention and recovery from overwrite or loss of the writer account before onboarding a paying customer.

Initialize an empty [restic S3 repository](https://restic.readthedocs.io/en/stable/030_preparing_a_new_repo.html) at the exact `yibo` prefix using the regional endpoint and separately secured password. Confirm the installed restic build can use the approved role. Use the existing repository for recovery. Never initialize a replacement over it. Verify that the approved role can create and release a lock and upload a snapshot, and that a recovery operator can download and verify it from a clean host.

Use the matching tenant and single region in backup.env. The backup drop-in passes private restic files through systemd credentials and checks the business and available space before copying. Choose a dedicated encrypted off-host restic repository in S3 with scoped permissions and separately recoverable credentials. Restrict destructive retention operations to a separate approved maintenance process. Test repository access, retention and recovery before relying on them. Staging copies are retained. Monitor usage, budget for hourly full local copies and approve regular cleanup before launch. The low-space check stops further copies while preserving prior backups.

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

Use [monitor.env](../deploy/aws/phone-beta/monitor.env.example) with a unique non-identifying Host label, AWS region, tenant, database and backup paths and the same 40-character release SHA as backup.env. The [metrics permission](../deploy/aws/phone-beta/metrics-policy.json) restricts publishing to the [YIBO namespace](https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/iam-cw-condition-keys-namespace.html). Review separate backup permissions. The [alarm template](../deploy/aws/phone-beta/alarms.json) takes Host and an existing confirmed SNS AlertTopic ARN. It provisions only alarms after separate approval. The timer publishes six numeric checks once a minute. Two consecutive bad periods trigger an alarm. [Missing measurements count as failures](https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/alarms-and-missing-data.html). Test the actual delivery path including a stopped monitor and a recovery notification.

| Signal | Investigate |
|---|---|
| ApiHealthy | Loopback API timeout or non-OK response. Check service, preflight and lock. Verify public HTTPS separately. |
| PhoneConnected | Internal ARI socket check. Confirm PBX ownership and media separately. |
| DatabaseHealthy | Expected tenant row unreadable. Check mounts and permissions before recovery. |
| DiskHealthy | Either filesystem has less than 15% or 1 GiB free. Expand or perform approved cleanup. |
| BackupJobHealthy | Last systemd backup result failed or unreadable. Inspect safe failure codes. |
| BackupFresh | Missing or stale receipt, wrong release or database path. Only a successful restic upload following snapshot verification writes the receipt. A receipt does not prove remote recoverability. |

Suggested additional checks for operator review follow. Forward only allowlisted event names, counts and timings. Exclude provider payloads, audio, phone numbers, OAuth URLs and headers. Configure [CloudWatch alarms with SNS](https://docs.aws.amazon.com/AmazonCloudWatch/latest/monitoring/CloudWatch_Alarms.html) or equivalent and prove actual notification receipt.

- Check /api/health every minute. Alert on two misses, service restart loops, low disk or a failed backup. Alert if the last verified upload is older than 90 minutes. Check /api/admin/readiness with an authorized admin at startup, after recovery and before traffic. Keep it private.
- Alert on telephony.ari.application_replaced, untracked_channel, reconciliation_failed, repeated heartbeat_timeout or sustained disconnection. Check the PBX's application, channels and bridges before action. A missed start cannot be reconstructed from a channel ID. Never bulk hang up unknown calls or launch a competing subscriber.
- Investigate calendar.recovery.failed immediately and repeated calendar.recovery.held or calendar.recovery.still_running. Compare the specific saved row and Google event before retrying. Check failed notification deliveries separately. Do not replay bookings to resend email.
- Track speech_to_first_audio and first_audio_to_rtp separately. Investigate repeated delays above three seconds, clipped speech, multiple goodbyes, missing cleanup or duplicate mutations. Measure perceived delay on a real phone.
- Rehearse provider outages, delayed responses, duplicate confirmations, simultaneous booking attempts, hangup mid-action, network loss, owner replacement and reboot on isolated infrastructure. Verify recovery, one subscriber, no stranded sessions and no false success. Run the [phone guide](BETA_PHONE_TEST.md) and complete [release acceptance](PRODUCTION_RELEASE_ACCEPTANCE.md).

## 5. Roll back on failure

Stop admitting test traffic, drain calls and stop the single writer. Preserve a fresh failure snapshot. If schema-compatible, restore the previous release and matching configuration. Otherwise restore into a new verified path and reconcile post-snapshot Google changes and pending operations before switching. With the writer stopped, stage the verified recovery volume at the fixed /var/lib/yibo mount point, preserve the previous volume and check the database owner and mode before preflight. Never overwrite the only database or replay provider writes blindly. With approval, start one owner, verify health, readiness, Google event identity, a synthetic call and the backup alarm. Keep traffic closed if any check fails.
