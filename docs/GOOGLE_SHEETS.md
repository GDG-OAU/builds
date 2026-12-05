# Google Sheets Judging Sync Setup

GDG Builds pushes submitted projects directly into a Google Sheet for blind judging (no student names, emails, or phone numbers).

- **Columns `A–I`** (synced automatically by the app): Team, Project name, About, Why, Partner API integration, Project link, Project demo, GitHub link, Status.
- **Columns `J–M`** (editable by judges): Technical & Partner API (`/40`), Creativity (`/20`), Campus Impact (`/20`), Demo (`/20`).
- **Column `N`** (automatic formula): `=IF(COUNTA(J2:M2)=0,"",SUM(J2:M2))` (**Total `/100`**).
- **Column `O`** (editable by judges): Judge Notes.

Re-syncing updates **only `A–I`** for existing teams and never overwrites grades or notes in `J–O`.

## 4-step connection (takes ~3 minutes)

1. **Enable Google Sheets API**
   - Open your Google Cloud Console project (the same one used for Google OAuth).
   - Go to **APIs & Services -> Library**, search for **Google Sheets API**, and click **Enable**.

2. **Create a Service Account & JSON key**
   - Go to **IAM & Admin -> Service Accounts -> Create Service Account**.
   - Name it `gdg-builds-sheets`, click **Create and Continue**, then **Done** (no project-wide IAM role is needed).
   - Click the new service account -> **Keys -> Add Key -> Create new key -> JSON** and download the file.
   - Note two fields from the JSON: `client_email` and `private_key`.

3. **Create & share your Judging Google Sheet**
   - Create a new Google Sheet and copy its ID from the URL:
     `https://docs.google.com/spreadsheets/d/<SPREADSHEET_ID>/edit`
   - Click **Share** on the sheet and add the `client_email` from step 2 as **Editor**.
   - Share the same sheet with your judges as **Editor** so they can enter scores in columns `J–O`.

4. **Add the 3 secrets**
   - **Locally (`.dev.vars`):**
     ```ini
     GOOGLE_SHEETS_CLIENT_EMAIL=gdg-builds-sheets@your-project.iam.gserviceaccount.com
     GOOGLE_SHEETS_PRIVATE_KEY="<paste private_key value from the downloaded JSON>"
     GOOGLE_SHEETS_SPREADSHEET_ID=your-spreadsheet-id
     ```
   - **Production (Cloudflare Workers):**
     ```bash
     pnpm wrangler secret put GOOGLE_SHEETS_CLIENT_EMAIL
     pnpm wrangler secret put GOOGLE_SHEETS_PRIVATE_KEY
     pnpm wrangler secret put GOOGLE_SHEETS_SPREADSHEET_ID
     ```
   - Optional: set `GOOGLE_SHEETS_TAB_NAME` if you want a tab name other than `Judging`. Each event gets its own tab, named `<tab name> <event slug>` (for example `Judging builders-jam`), so teams from different hackathons never share rows.

Once set, every **Final submission** syncs automatically to the sheet in the background, and admins see a direct **Judging Sheet ↗** link on `/admin`.
