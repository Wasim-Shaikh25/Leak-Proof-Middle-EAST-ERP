# Backups and restore

Backups run on the Ubuntu server (a VirtualBox VM) and are stored on the **Windows PC that hosts the VM**, in `D:\ERP-Backups`. Nothing here uses a cloud service. **Passwords are not in this repository.** Keep them in a password manager (see "Secrets").

## What is backed up

| What | Tool | Schedule | Stored in |
|---|---|---|---|
| Staging database | pgBackRest | WAL archived at least every 60 s, full weekly (Sun 03:00 UTC), differential daily (03:00 UTC) | `D:\ERP-Backups\pgbackrest` |
| Production database | pgBackRest | WAL at least every 60 s, full weekly (Sun 03:30 UTC), differential daily (03:30 UTC) | `D:\ERP-Backups\pgbackrest` |
| Uploaded files (`/data/files` volumes, both apps) | Restic | Every 6 hours | `D:\ERP-Backups\restic` |
| Coolify (database dump, `/data/coolify/source` incl. `.env` and the encryption key, `ssh`, `proxy`) | Restic | Daily 02:30 UTC | `D:\ERP-Backups\restic` |
| Cleanup and integrity check | Restic | Sundays 04:30 UTC | |

Retention: database 4 full + 7 differential (WAL kept as long as a backup needs it); files and Coolify 30 daily + 8 weekly snapshots.

## How it is wired

- The VM reaches the Windows PC at `10.0.2.2` (VirtualBox NAT gateway). No port forwarding, Cloudflare or public IP is involved.
- Windows runs the built-in OpenSSH server. A limited account, `erpbackup`, can only use **SFTP** and only inside `D:\ERP-Backups` (chroot). It has no shell.
- Restic reaches it through rclone's SFTP client (Windows' SFTP server does not support the `chmod` call Restic's own SFTP client makes).
- pgBackRest runs **inside the database containers**. Both databases use the image `erp-postgres-pgbackrest:16` (the official `postgres:16-alpine` plus pgBackRest), served from a local registry on the server (`localhost:5000`, container `local-registry`) because Coolify always pulls before it starts a container. The config folder `/srv/pgbackrest/etc` on the VM is mounted at `/etc/pgbackrest` (a Coolify storage entry on each database).
- **Do not change the database image or that mount in Coolify.** Archiving stops if you do.
- Scripts live in `/usr/local/sbin` (`erp-backup.sh`, `erp-pgbackrest.sh`, `erp-backup-health.sh`, `erp-alert.sh`). Schedules are systemd timers named `erp-backup-*` and `erp-pgbackrest-*` (`systemctl list-timers 'erp-*'`).

## Alerts

- A backup job that fails raises an alert (journal tag `erp-backup-alert`, and `/var/log/erp-backup-alerts.log`).
- A health check runs every 6 hours. It alerts when: no recent file or Coolify snapshot exists (13 h / 30 h), the newest database backup is older than 30 h, WAL archiving is failing, the Windows PC is unreachable, or the VM disk is over 80 % full.
- To get alerts on your phone or chat, put an incoming webhook (Discord or Slack) in `/etc/erp-alert.conf` as `WEBHOOK_URL="https://..."`.

## Secrets (not in git)

| Secret | Where it lives | Needed for |
|---|---|---|
| Restic repository password | `/root/.restic-password` on the VM | Restoring files and Coolify |
| pgBackRest cipher passphrase | `/root/.pgbackrest-cipher` on the VM, and `repo1-cipher-pass` in `/srv/pgbackrest/etc/pgbackrest.conf` | Restoring databases |
| Backup SSH key | `/root/.ssh/erpbackup_ed25519` (and a copy in `/srv/pgbackrest/etc/id_ed25519`) | Writing to the Windows PC |

**Keep copies of the two passwords outside the server.** Without them the backups cannot be read. If the VM is lost, you cannot recover them from the VM.

## Restore: files

Run on the VM as root (`sudo -i`):

```bash
export RESTIC_REPOSITORY=rclone:winbackup:restic RESTIC_PASSWORD_FILE=/root/.restic-password
restic snapshots
restic restore <snapshot-id> --target /tmp/restore --include /var/lib/docker/volumes/<app-uuid>-files/_data/<path>
```

Copy the files you need back into the volume. Restore into `/tmp/restore` first, never straight over live data.

## Restore: a database (point in time)

Always restore into a **scratch** database first, check it, then decide what to do with production.

```bash
IMG=localhost:5000/erp-postgres-pgbackrest:16; E=/srv/pgbackrest/etc
docker volume create scratch-pgdata
docker run --rm --user 0 -v scratch-pgdata:/scratch --entrypoint sh $IMG -c 'mkdir -p /scratch/data && chown -R 70:70 /scratch && chmod 700 /scratch/data'
# Latest state:           omit --type/--target
# A moment in time (UTC): --type=time "--target=2026-12-22 14:22:28+00" --target-action=promote
docker run --rm --user 70:70 -v scratch-pgdata:/scratch -v $E:/etc/pgbackrest:ro --entrypoint pgbackrest $IMG \
  --stanza=production --pg1-path=/scratch/data --type=time "--target=<time>" --target-action=promote restore
docker run -d --name pg-scratch --user 70:70 -v scratch-pgdata:/scratch -v $E:/etc/pgbackrest:ro --entrypoint postgres $IMG \
  -D /scratch/data -c archive_mode=off -c listen_addresses='' -c unix_socket_directories=/tmp
docker exec -it pg-scratch psql -h /tmp -U leakproof -d leakproof_production
```

Use `--stanza=staging` and `leakproof_staging` for staging. Recover the rows you need with `pg_dump` or SQL from the scratch copy. Remove it afterwards: `docker rm -f pg-scratch; docker volume rm scratch-pgdata`.

`archive_mode=off` on the scratch copy is important: otherwise it would write a new timeline into the real repository.

## Disaster: the whole server is lost

1. Build a new Ubuntu VM and install Coolify (see `docs/DEPLOY.md`), Docker, restic and rclone. Recreate the rclone remote and the `erpbackup` key.
2. Restore `/data/coolify/source` (including `.env` and its `APP_KEY`) and `/data/coolify/ssh` from Restic **before** the first Coolify start, then restore the Coolify database dump.
3. Recreate the local registry and the `erp-postgres-pgbackrest:16` image, restore the config folder `/srv/pgbackrest/etc`, then restore each database with pgBackRest into its data volume.
4. Restore the uploaded-file volumes from Restic.
5. Re-add the Cloudflare tunnel, deploy a tag, and check `/api/health`.

## Restore test

Test a database restore and a file restore every month. A backup is only proven once it has been restored. The last tests passed on 2026-12-22: the Coolify dump restored with 90 tables, staging was restored to a chosen moment, and production restored with all 27 tables.

## Limits

- The backups sit on the same PC as the VM. A dead disk, theft or fire takes both. Copy `D:\ERP-Backups` to an external drive regularly.
- The `erpbackup` account can delete old backups, so a compromised VM could damage them. Windows file history or an offline copy protects against that.
- If the Windows PC is off or asleep, WAL accumulates on the VM disk (about 35 GB free). The health check warns, but keep the PC on.
