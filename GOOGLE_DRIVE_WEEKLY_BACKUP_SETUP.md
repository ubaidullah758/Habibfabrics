# Weekly Sunday Auto-Backup → Client's Google Drive

Ye setup **har client ke apne Google Drive** mein **har Sunday raat 2:00 AM (Pakistan Time)** automatic backup save karta hai — PC ya mobile band ho tab bhi!  
Aapke GitHub par **sirf code** rehta hai, client ka customer/order data GitHub par save **nahi** hota.

Backup file exact `HABIB_FABRICS_BACKUP_V1` `.json` format mein banti hai, jo seedha app ke:  
**Settings → Data & Backup → Restore Data** se 1-click restore ho sakti hai.

---

## Files Added
- `scripts/weekly-gdrive-backup.mjs` — Reusable Supabase → Google Drive backup script (auto-pagination, clean JSON, auto-prune old files)
- `scripts/google-drive-webhook.gs` — Google Drive Apps Script (client ke Gmail Drive mein 2-min setup)
- `.github/workflows/weekly-gdrive-backup.yml` — Every Sunday **2:00 AM PKT** scheduler (`cron: '0 21 * * 6'`) + manual Run button

---

## Step 1: Client ke Google Drive par Webhook lagayein (2 min — One-Time)
1. Client ke **Gmail account** se [script.google.com](https://script.google.com) open karein.
2. **New Project** par click karein.
3. [`scripts/google-drive-webhook.gs`](scripts/google-drive-webhook.gs) ka poora code copy kar ke paste kar dein.
4. Upar 2 lines update karein:
   - `FOLDER_NAME = 'Habib Fabrics Backups'` *(har naye client ke liye uska shop name likhein)*
   - `SECRET_TOKEN = 'apna-random-strong-password'` *(security ke liye — e.g. 24+ characters)*
5. Top-right **Deploy → New deployment** par click karein:
   - Type: **Web app**
   - Execute as: **Me**
   - Who has access: **Anyone**
6. **Deploy** karein (Google permission prompt par *Advanced → Go to project → Allow* karein).
7. Jo **Web app URL** (`https://script.google.com/macros/s/.../exec`) mile usay copy kar lein.

---

## Step 2: GitHub Repository Secrets add karein
Apni repo ke **Settings → Secrets and variables → Actions → New repository secret** mein ye add karein:

| Secret Name | Value |
|---|---|
| `SUPABASE_URL` | Client ke Supabase project ka URL (`https://xxxx.supabase.co`) |
| `SUPABASE_SERVICE_ROLE_KEY` | Supabase → Project Settings → API → **`service_role`** key |
| `GOOGLE_DRIVE_WEBHOOK_URL` | Step 1 wala Apps Script Web App URL |
| `GOOGLE_DRIVE_WEBHOOK_TOKEN` | Step 1 wala `SECRET_TOKEN` |
| `BUSINESS_ID` | *(Optional)* Client ke business ka UUID (agar 1 hi shop hai to khali chhor dein, auto-detect ho jayega) |

*(Optional)* **Variables** tab mein:
- `BACKUP_PREFIX`: `habib-fabrics` *(naye client ke liye shop slug likhein)*
- `BACKUP_KEEP_COUNT`: `12` *(aakhri 12 weekly backups = ~3 months; purane khud Trash mein chale jate hain)*

---

## Step 3: Foran Test Karein
1. GitHub repo ke **Actions** tab mein jayein.
2. Left side se **`Weekly Sunday Auto-Backup (Google Drive)`** select karein.
3. **Run workflow** dabayein.
4. 20 seconds mein client ke Google Drive mein **`Habib Fabrics Backups/habib-fabrics-backup-YYYY-MM-DD.json`** aa jayegi!

---

## Local Dry-Run Test (Upload ke baghair)
Apne PC par JSON export check karne ke liye:
```bash
SUPABASE_URL="..." SUPABASE_SERVICE_ROLE_KEY="..." node scripts/weekly-gdrive-backup.mjs --dry-run
```
Output `./backups/` folder mein ban jayega (git mein ignore hai).

---

## Naye Client ke liye Reuse kaise karein?
Har naye client ke liye:
1. Uske Gmail mein `google-drive-webhook.gs` deploy karein (sirf `FOLDER_NAME` + `SECRET_TOKEN` change karein).
2. Uske GitHub repo ke Secrets mein uski 4 keys daal dein.
3. Done — har Sunday raat 2:00 AM uska backup usi ke apne Google Drive mein auto-save!

---

## Alternative: Standard Google OAuth2 Drive API
Agar kisi client ke liye Google Cloud Console OAuth2 use karna ho to `GOOGLE_DRIVE_WEBHOOK_URL` ki jagah ye 4 secrets add karein — script khud OAuth2 mode use kar legi:
- `GOOGLE_CLIENT_ID`
- `GOOGLE_CLIENT_SECRET`
- `GOOGLE_REFRESH_TOKEN`
- `GOOGLE_DRIVE_FOLDER_ID`
