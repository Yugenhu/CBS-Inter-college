# CBS Inter College — Database Backup, Recovery & Cost Guide

## 1. Current Infrastructure (Low-Cost Pilot Tier)

| Service | Plan | Purpose | Free-Tier Limits / Notes |
|---------|------|---------|--------------------------|
| **Cloudflare Workers** | Free | Static site hosting & CDN | 100k requests/day; automatic deploys from GitHub `main` |
| **Supabase** | Free | PostgreSQL, Auth, Storage, Edge Functions | 500 MB DB, 1 GB Storage, 50k MAU, **pauses after 7 days of inactivity**, no automatic PITR backups |
| **GitHub** | Free | Source control, migrations & Edge Functions | Full version history |
| **Custom SMTP** | Not yet configured | Reliable email verification & password resets | Free tier options: Resend / Brevo / Gmail SMTP |

> **Important:** Do **not** upgrade to paid tiers without explicit school approval. Once student enquiries grow beyond pilot volume, plan for Supabase Pro (daily automated backups + no pausing).

---

## 2. Manual Backup Procedure (Weekly Recommended)

1. **Database Export (`pg_dump`):**
   - Retrieve connection string from Supabase Dashboard → *Connect*.
   - Run locally:
     ```bash
     pg_dump --clean --if-exists --no-owner --no-privileges "<DB_URI>" > cbs_backup_YYYY-MM-DD.sql
     ```
   - Encrypt the file (e.g., 7-Zip AES-256 or GPG) and store offline in two secure locations. **Never commit backups to GitHub.**
2. **Storage Backup:**
   - Periodically download both `public-assets` and `private-documents` buckets via Supabase Dashboard or S3-compatible tool.
3. **Code & Migrations:**
   - Already backed up in GitHub (`supabase/migrations/` and `supabase/functions/`).

---

## 3. Restore & Rollback Procedure

- **Frontend Rollback:** In Cloudflare Dashboard → Workers → *Deployments*, roll back to the previous deployment or revert the PR in GitHub `main`.
- **Database Restore:** Restore an encrypted `.sql` backup into a fresh staging Supabase project first to verify row counts before applying to production.
- **Migration Rollback:** All V4 migrations (`20261229000002_v4_cms_and_security.sql`, `20261229000003_v4_rpc_public_wrappers.sql`) preserve all existing rows and can be rolled back with targeted `DROP FUNCTION` / policy restores.
- **Administrator Account Recovery:** If locked out and SMTP is unavailable, reset the password directly via **Supabase Dashboard → Authentication → Users → Send Password Recovery / Update User**.
