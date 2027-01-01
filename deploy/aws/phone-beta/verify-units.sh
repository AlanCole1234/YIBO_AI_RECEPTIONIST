#!/bin/sh
# Linux syntax/dependency check only. Never writes to systemd or starts a unit.
set -eu
umask 077
base=$(CDPATH='' cd "$(dirname "$0")" && pwd)
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT
for unit in "$base"/yibo-*.example "$base"/../../backup/yibo-backup.*.example; do
  cp "$unit" "$tmp/$(basename "$unit" .example)"
done
mkdir "$tmp/yibo-backup.service.d"
cp "$base/backup-credentials.conf.example" "$tmp/yibo-backup.service.d/credentials.conf"
SYSTEMD_UNIT_PATH="$tmp:" systemd-analyze verify --man=no "$tmp"/*.service "$tmp"/*.timer
