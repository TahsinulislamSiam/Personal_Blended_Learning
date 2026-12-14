# 📚 Personal Learning Center

> One private place for anything you want to keep — PDFs, slide decks, spreadsheets, notebooks,
> Power BI reports, code, data, images, audio, video, archives — your certifications with their
> proof, and a schedule of the classes, deadlines and study blocks you must not forget.

A single-user learning workspace. You register with a **Gmail address**, prove it with a
**six-digit code sent by email**, and from then on everything you upload or plan belongs to you
alone: the files sit on your own disk, the rows live in a local SQLite database, and every API
route checks the token before it answers.

---

## ✨ What it does

| Area | Details |
|------|---------|
| **Accounts** | Register → Gmail verification code (6 digits, 10-minute expiry, 5 attempts, 60-second resend cooldown) → sign in. Passwords hashed with bcrypt, sessions with JWT. |
| **Library** | Drag-and-drop upload of **any file type** (30 MB each) — there is no allow-list, so `.pbix`, `.ipynb`, `.dwg`, `.psd`, `.mp4`, `.onnx` and anything else you can name all go in. Each file is tagged with a kind and colour. Title, subject, tags and a note per file; search, filter by kind, sort. **Built-in previews** for PDF, images, audio, video, text and code, CSV/TSV tables and Jupyter notebooks; everything else (Office decks, `.pbix`, archives, CAD, models) gets a details panel plus download. Rename, retag, delete. |
| **Certifications** | Submit a certificate with issuer, issue/expiry dates, credential ID, verification link, a note and an optional proof file (any type — PDF, photo, scan). Cards show the state — **Valid**, **Expires in N d**, **Expired** or **No expiry** — with filters, search, edit, download and delete. |
| **Schedule** | Classes, deadlines and study blocks with start/end, all-day flag, location, notes and a reminder lead time. Agenda grouped by day, upcoming/past filters, mark done, edit, delete. Overdue items surface on the dashboard. |
| **Overview** | Documents, storage used, uploads this week, plans in the next seven days, certificates, today's list, up next, recently added files, the certifications that need renewing and a breakdown by file kind. |

---

## 📂 File types

There is **no allow-list**: the upload filter accepts every extension, and a file it has never
seen before is still stored, labelled with its own extension and downloadable. The kind tables
(`server/src/lib/fileKinds.js`) only decide the badge, the filter and whether the browser can
show the file.

| Kind | Examples | In-app preview |
|------|----------|----------------|
| `PDF` | `.pdf` | PDF viewer |
| `DOC` | `.docx` `.doc` `.odt` `.rtf` `.pages` `.hwp` | download |
| `TEXT` | `.txt` `.md` `.rst` `.tex` `.srt` `.qmd` | text reader |
| `CODE` | `.js` `.ts` `.py` `.java` `.c` `.rs` `.sql` `.yml` `.html` `.css` | text reader |
| `NOTEBOOK` | `.ipynb` (nbformat 3 and 4) | markdown, code and saved outputs |
| `SHEET` | `.xlsx` `.xls` `.ods` `.numbers` | download; `.csv` `.tsv` open as a table |
| `DATA` | `.json` `.parquet` `.sav` `.sqlite` `.h5` `.nc` | `.json`/`.xml` as text, the rest download |
| `REPORT` | **`.pbix`** `.pbit` `.rdl` `.twb` `.qvw` | download (open in Power BI / Tableau) |
| `SLIDES` | `.pptx` `.ppt` `.odp` `.key` | download |
| `IMAGE` | `.png` `.jpg` `.webp` `.svg` `.gif` `.psd` `.heic` | image viewer |
| `AUDIO` / `VIDEO` | `.mp3` `.wav` `.flac` / `.mp4` `.webm` `.mov` `.mkv` | media player, with seeking |
| `BOOK` | `.epub` `.mobi` `.azw3` `.cbz` | download |
| `ARCHIVE` | `.zip` `.rar` `.7z` `.tar.gz` `.iso` | download |
| `MODEL` | `.pt` `.onnx` `.safetensors` `.pkl` `.npy` | download |
| `CAD` | `.dwg` `.dxf` `.step` `.stl` `.obj` `.glb` | download |
| `DESIGN` | `.psd` `.ai` `.fig` `.sketch` `.blend` | download |
| `FONT` | `.ttf` `.otf` `.woff2` | download |
| `EXEC` | `.exe` `.msi` `.apk` `.dmg` | download |
| `OTHER` | anything else | badge shows the extension, download |

---

## 🧱 Tech stack

| Layer | Technology |
|-------|------------|
| **Frontend** | React 18, Vite 6, Tailwind CSS 4, React Router 7 |
| **Backend** | Node.js 22+, Express 4, `jsonwebtoken`, `bcryptjs`, `zod`, `multer`, `nodemailer` |
| **Database** | **SQLite** through **Prisma 7** (`@prisma/adapter-better-sqlite3`) — one file, no server |
| **Email** | **Gmail SMTP** with a Google App Password (falls back to printing the code in the API console) |
| **Storage** | Local disk (`server/uploads/`), random file names, original names kept in the database |

---

## 🚀 Quickstart

### 1. Install

```bash
npm install
cp .env.example .env
```

> If your npm version blocks dependency install scripts, allow them once:
> `npm install-scripts approve better-sqlite3 esbuild prisma @prisma/engines`

### 2. Create the database

```bash
npm run db:generate   # generate the Prisma client
npm run db:deploy     # apply the migration → server/prisma/data.db
```

### 3. Configure Gmail (so the verification code really arrives)

1. Turn on **2-Step Verification**: <https://myaccount.google.com/security>
2. Create an **App Password** for “Mail”: <https://myaccount.google.com/apppasswords>
3. Put both values in `.env`:

```env
GMAIL_USER=yourname@gmail.com
GMAIL_APP_PASSWORD=abcdefghijklmnop   # the 16 characters, no spaces
```

That account sends the codes; any Gmail address can receive them. Leave both empty and the API
prints each code to its console instead — the verify screen also shows the code in a small notice.

**Test the pair before trusting it:**

```bash
npm run mail:test                       # login check only
npm run mail:test -- you@gmail.com      # login check + a real test email
```

The script prints Gmail's own error (for example `535-5.7.8 Username and Password not accepted`)
and what to do about it. `GET /api/mail/status` returns the same information as JSON.

### 4. Run

```bash
npm run dev
```

- **Web** → <http://localhost:5180>
- **API** → <http://localhost:4100> (`/api/health`)
- Vite proxies `/api` to the API, so there is nothing else to configure.

Open <http://localhost:5180/register>, sign up with a Gmail address, and enter the code from your
inbox (or from the API console).

### Production (single port)

```bash
npm run build     # builds web/dist
npm start         # Express serves the SPA + API on :4100
```

---

## 🔐 The verification flow

```
POST /api/auth/register  → creates the account, mails a 6-digit code
POST /api/auth/verify    → { email, code } → JWT + verified account
POST /api/auth/resend    → new code (60-second cooldown)
POST /api/auth/login     → JWT (403 EMAIL_NOT_VERIFIED until the code is confirmed)
GET  /api/auth/me        → the signed-in account
```

Safety details: only a **SHA-256 hash** of the code is stored, a new code invalidates the previous
one, codes expire after **10 minutes**, five wrong guesses burn the code, and `dev_code` is never
included in responses when `NODE_ENV=production`.

---

## 📁 Project structure

```
personal-learning-center/
├── package.json                 # npm workspaces root + orchestration scripts
├── .env.example                 # documented configuration template
├── server/
│   ├── prisma.config.ts         # Prisma 7 config (schema path, migrations, DATABASE_URL)
│   ├── prisma/
│   │   ├── schema.prisma        # users, verification_codes, documents, certifications, schedule_items
│   │   ├── migrations/          # SQL migrations (source of truth)
│   │   └── data.db              # the SQLite database (git-ignored)
│   ├── uploads/                 # uploaded files (git-ignored)
│   └── src/
│       ├── index.js             # Express app, static SPA serving, error handling
│       ├── config.js            # .env parsing, upload dir, mail flags
│       ├── db.js                # Prisma client + publicUser()
│       ├── middleware/          # requireAuth, multer upload + kind detection
│       ├── routes/              # auth, documents, certifications, schedule, dashboard
│       └── services/            # mailer (Gmail SMTP), verification codes
└── web/
    ├── index.html
    ├── vite.config.js           # :5180, proxies /api → :4100
    └── src/
        ├── pages/               # Register, Verify, Login, Dashboard, Documents, Certifications, Schedule
        ├── components/          # AppShell, AuthLayout, ui primitives, icons
        ├── context/             # Auth (JWT in localStorage), Toasts
        └── lib/                 # api client, file open/download, formatting, constants
```

---

## 🌐 API reference

Responses are `{ "data": … }` on success and `{ "error": "…" }` on failure. Everything except
`/api/health` and the auth entry points needs `Authorization: Bearer <token>`.

| Method | Path | Purpose |
|--------|------|---------|
| `GET` | `/api/health` | Service, database and mail mode |
| `POST` | `/api/auth/register` | Create account + send code |
| `POST` | `/api/auth/verify` | Confirm the code → token |
| `POST` | `/api/auth/resend` | Send a fresh code |
| `POST` | `/api/auth/login` | Sign in |
| `GET` | `/api/auth/me` | Current account |
| `GET` | `/api/documents` | List/filter `?q=&kind=&sort=` + library totals |
| `POST` | `/api/documents` | Upload (`multipart/form-data`: `file`, `title`, `subject`, `tags`, `description`) |
| `PATCH` | `/api/documents/:id` | Rename / retag / note |
| `GET` | `/api/documents/:id/view` | Inline for previewable kinds (PDF, image, audio, video, text, notebooks, CSV), attachment otherwise; honours single `Range` requests |
| `GET` | `/api/documents/:id/download` | Download with the original filename |
| `DELETE` | `/api/documents/:id` | Delete row + stored file |
| `GET` | `/api/schedule` | `?scope=upcoming\|past\|all` |
| `POST` | `/api/schedule` | Create a plan |
| `GET` | `/api/certifications` | List with `?q=&state=` + counts per state |
| `POST` | `/api/certifications` | Submit (`multipart/form-data`: `file` optional, `title`, `issuer`, `issued_on`, `expires_on`, `credential_id`, `credential_url`, `notes`) |
| `PATCH` | `/api/certifications/:id` | Edit the details |
| `GET` | `/api/certifications/:id/view` \| `/download` | Open or download the proof file |
| `DELETE` | `/api/certifications/:id` | Delete the certificate and its proof file |
| `PATCH` | `/api/schedule/:id` | Edit / change status (`PLANNED`, `DONE`, `CANCELLED`) |
| `DELETE` | `/api/schedule/:id` | Delete a plan |
| `GET` | `/api/dashboard` | Everything the overview screen needs |

---

## ⚙️ Configuration (`.env`)

| Variable | Default | Purpose |
|----------|---------|---------|
| `PORT` | `4100` | API port |
| `NODE_ENV` | `development` | `production` hides `dev_code` from responses |
| `JWT_SECRET` | — | Token signing secret (**change in production**) |
| `JWT_EXPIRES_IN` | `7d` | Session lifetime |
| `CORS_ORIGIN` | `http://localhost:5180,…` | Allowed web origins |
| `DATABASE_URL` | `file:./prisma/data.db` | SQLite file (relative to `server/`) |
| `UPLOAD_DIR` | `uploads` | Where files are stored |
| `MAX_UPLOAD_MB` | `30` | Per-file limit |
| `GMAIL_USER` | — | Gmail account that sends the codes |
| `GMAIL_APP_PASSWORD` | — | 16-character Google App Password |
| `MAIL_FROM_NAME` | `Personal Learning Center` | Display name on the email |
| `VITE_API_URL` | — | Set only when the web client is hosted on another origin |

---

## 🛠️ Troubleshooting

- **`Cannot reach the server`** — the API is not running. Start it with `npm run dev:api`.
- **No email arrives** — this is almost always configuration, not the code. Run
  `npm run mail:test -- you@gmail.com`; it prints Gmail's exact answer.
  - `GMAIL_USER` / `GMAIL_APP_PASSWORD` empty → nothing is sent at all; the code goes to the API
    log and the verify screen. Fill both in `.env` and restart the API.
  - `535-5.7.8 Username and Password not accepted` → you used the Google account password.
    Create a **16-character App Password** (2-Step Verification must be on) and paste it without
    spaces. App Passwords vanish if 2FA is turned off later.
  - `534-5.7.9 … Web login required` or an "application-specific password" hint → the App
    Password is old/revoked; create a new one.
  - Nothing in the log at all → the API was not restarted after editing `.env`.
  - The verify screen tells you which of these happened: `No email was sent` (no credentials) or
    `Gmail refused to send the message` (credentials rejected, with the reason).
- **`The table does not exist`** — migrations were never applied: `npm run db:deploy`.
- **`Could not locate the bindings file` (better-sqlite3)** — its native build was skipped:
  `npm rebuild better-sqlite3 --foreground-scripts`.
- **A code was rejected** — codes expire after 10 minutes and five wrong tries cancel them. Use
  *Resend the code* on the verify screen.
- **“This account already exists”** — sign in instead; verification codes are only for new,
  unverified accounts.
- **Uploads rejected** — only when the file is over 30 MB (`MAX_UPLOAD_MB` in `.env`). Every extension is accepted.

---

## 📝 Notes

- Files are served only through authenticated routes; there is no public `/uploads` URL.
- Deleting a document removes both the database row and the file from disk.
- The database and uploads folder are git-ignored — back up `server/prisma/data.db` and
  `server/uploads/` if the material matters to you.
