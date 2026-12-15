# B&B SAMPLE DELIVERY

Sample Shipment Logging System — a web application for recording all sample goods shipments to customers using **TIKI** and **Artasindo** couriers.

The application runs **locally (localhost)** via a desktop web browser, featuring a two-tier role-based login system: **Admin** and **User**.

---

## Table of Contents

1. [Key Features](https://www.google.com/search?q=%23key-features)
2. [Tech Stack](https://www.google.com/search?q=%23tech-stack)
3. [Prerequisites](https://www.google.com/search?q=%23prerequisites)
4. [Installation & Running (localhost)](https://www.google.com/search?q=%23installation--running-localhost)
5. [Default Accounts](https://www.google.com/search?q=%23default-accounts)
6. [Configuration](https://www.google.com/search?q=%23configuration)
7. [Folder Structure](https://www.google.com/search?q=%23folder-structure)
8. [User Guide](https://www.google.com/search?q=%23user-guide)
9. [Customer Excel Import Format](https://www.google.com/search?q=%23customer-excel-import-format)
10. [Backup & Restore](https://www.google.com/search?q=%23backup--restore)
11. [Security](https://www.google.com/search?q=%23security)
12. [Automated Testing](https://www.google.com/search?q=%23automated-testing)
13. [Running on a Server Machine (Local Network)](https://www.google.com/search?q=%23running-on-a-server-machine-local-network)
14. [Troubleshooting](https://www.google.com/search?q=%23troubleshooting)

---

## Key Features

### General (Admin & User)

* **Dashboard** displaying statistics (total, today, this month, by courier, and by customer).
* **Sample shipment entry** with automatic, unique transaction numbers:
* Format: `BNBSPL/YYYYMMDD/0001` (sequential numbering increments automatically per date, duplicate-proof).
* Sender name defaults to the logged-in account (Admins can submit on behalf of another User).
* Shipment date (date picker, defaults to today, displayed in `DD/MM/YYYY` format).
* **Searchable customer dropdown (autocomplete)** — fast even with thousands of customers.
* **Address auto-fill** from the customer master record.
* **Address update options**: "For this shipment only" (default) or "Update customer master address" (with explicit confirmation).
* Dynamic courier rules: TIKI → select service (`REGULER` / `ONS`); Artasindo → tracking number (`Nomor Resi`) is required.
* **Item type selection**: Zipper, Thread (*Benang*), or Other (*Lainnya*) — when Other is selected, the user must specify the item type manually.


* **Multiple sample items** within a single shipment (add/remove rows).
* Pre-save summary review and double-submit prevention.
* **Customer Master**: one primary address per customer, search, create/edit (Users may only update the address and cannot rename or delete customers).
* **Shipment Records**: search (by transaction number, customer, or recipient), filter by date, sender, courier & service, item type, sorting, pagination, and transaction details.
* **Printable shipment receipt** per transaction.
* Success/error notifications, loading indicators, and confirmation prompts before critical actions.

### Admin Only

* Edit and delete shipment records.
* Rename customers, archive (soft-delete) customers, and restore archived records.
* **Import customer database from Excel** (`.xlsx`/`.xls`) with preview, column validation, duplicate detection, option to update existing addresses, and all-or-nothing database transactions.
* **Export to Excel**: customer master, shipment records, and reports.
* **Shipment reports**: filter by period (date range / month / year), sender, customer, and courier (TIKI Reguler / TIKI ONS / Artasindo), per-courier summaries, Excel export, and printable reports with a professional header.
* **User Management**: create/edit/delete users, activate/deactivate accounts, and reset passwords.
* **Activity Log**: records logins/logouts, customer changes (distinguishing master address updates from shipment-specific overrides), shipments, imports, user management, and backups—complete with before-and-after values.
* **Database Backup & Restore** (SQLite file).

### User Permissions (Restrictions — Enforced on the Backend)

* Users cannot edit or delete shipments, delete customers, rename customers, run imports/exports, manage users, or view reports and the Activity Log. Admin-only API endpoints return **403** for Users.

---

## Tech Stack

| Component | Technology |
| --- | --- |
| Frontend | Next.js 15 (App Router) + React 19 |
| Styling | Tailwind CSS 3 |
| Database | SQLite (local file) |
| ORM | Prisma 6 |
| Authentication | `httpOnly` session cookie + `bcryptjs` (password hashing) |
| Excel Import/Export | SheetJS (`xlsx`) for `.xls`/`.xlsx` import, ExcelJS for export |
| Icons | Lucide React |

---

## Prerequisites

* **Node.js 18.18+** (LTS versions 20/22 recommended). Verify with:
```powershell
node -v
npm -v

```


> On this machine, portable Node.js v22.14.0 is pre-installed at
> `C:\Users\bimsk\nodejs\node-v22.14.0-win-x64` and added to the user `PATH`.
> Open a **new PowerShell/terminal window** so the updated `PATH` is recognized.



---

## Installation & Running (localhost)

Open the project folder in a terminal (PowerShell/CMD):

```powershell
# 1. Install dependencies (run once)
npm install

# 2. Create database, tables, and initial seed data (run once)
npx prisma migrate dev

# 3. Start the application
npm run dev

```

Then open your browser to:

```
http://localhost:3000

```

> `npx prisma migrate dev` automatically runs the initial seed script
> (creating an admin account, sample users, sample customers, and sample shipments).

Additional commands:

| Command | Purpose |
| --- | --- |
| `npm run dev` | Run in development mode (`localhost:3000`) |
| `npm run build` | Build for production |
| `npm start` | Run production build (after `npm run build`) |
| `npm run db:seed` | Re-run seed data (safe to run multiple times) |
| `npm run db:reset` | Wipe all data and re-seed from scratch (use with caution) |
| `npm run test:api` | Run automated API tests (requires the server to be running) |

---

## Default Accounts

| Role | Username | Password |
| --- | --- | --- |
| Admin | `admin` | `admin123` |
| User | `budi` | `user123` |
| User | `sari` | `user123` |

> **Change the admin password immediately** via the User Management menu once deployed.
> The `budi` and `sari` accounts are sample demo accounts and can be removed or modified.

---

## Configuration

All configuration lives in the `.env` file at the project root:

```env
DATABASE_URL="file:./dev.db"

```

* `DATABASE_URL` — path to the SQLite database file (relative to the `prisma/` directory).
Default: `prisma/dev.db`.
* Changing the application port (for example, to `3001` if port `3000` is in use):
```powershell
npm run dev -- -p 3001

```


* No cloud services or paid external APIs are required; all data is stored locally.

---

## Folder Structure

```
├── prisma/
│   ├── schema.prisma        # Database schema (users, customers, shipments, etc.)
│   ├── seed.js              # Initial seed data (accounts, sample customers & shipments)
│   ├── migrations/          # Database migrations
│   ├── dev.db               # SQLite database file (created by migrate)
│   └── backups/             # Database backup files
├── scripts/
│   └── test-api.mjs         # Automated API test suite
├── src/
│   ├── app/
│   │   ├── api/             # Backend Route Handlers
│   │   │   ├── auth/        # login, logout, me
│   │   │   ├── shipments/   # Shipment CRUD + transaction numbering + export
│   │   │   ├── customers/   # Customer CRUD + import/export/template
│   │   │   ├── users/       # User management (admin) + options
│   │   │   ├── reports/     # Reports + export (admin)
│   │   │   ├── activity-logs/  # Activity logs (admin)
│   │   │   ├── dashboard/   # Dashboard metrics
│   │   │   └── backup/      # Backup, download, restore (admin)
│   │   ├── login/           # Login page
│   │   └── (dashboard)/     # Protected application pages
│   │       ├── dashboard/
│   │       ├── shipments/   # list, new, [id], [id]/edit, [id]/print
│   │       ├── customers/
│   │       ├── reports/     # (admin)
│   │       ├── users/       # (admin)
│   │       ├── activity-logs/  # (admin)
│   │       └── backup/      # (admin)
│   ├── components/          # UI components (forms, tables, modals, toasts, etc.)
│   └── lib/                 # Helpers (prisma, auth/RBAC, excel, utils)
├── .env                     # Database configuration
└── package.json

```

---

## User Guide

### 1. Sign In

Open `http://localhost:3000` and enter your username and password (see [Default Accounts](https://www.google.com/search?q=%23default-accounts)).

### 2. Log a Sample Shipment

1. Open **Input Pengiriman** (New Shipment) — the transaction number is generated automatically.
2. Select the shipment date (defaults to today).
3. Type the customer's name in **Nama Customer** and select from the search results, or click **Tambah Customer Baru** (Add New Customer) if they do not exist yet.
4. The destination address auto-fills from the customer master record and can be edited:
* If modified, choose **Hanya untuk pengiriman ini** ("For this shipment only", default) or **Perbarui alamat master customer** ("Update customer master address").
* Choosing to update the master address requires confirmation before saving.


5. Select the courier:
* **TIKI** → choose service `TIKI REGULER` or `TIKI ONS`.
* **Artasindo** → enter the tracking number (`Nomor Resi`, required).


6. Enter the recipient name and sample items (click **+ Tambah Barang** to add multiple items).
7. Click **Simpan Pengiriman** → review the **summary** → click **Konfirmasi & Simpan** (Confirm & Save).

### 3. Shipment Records

Search and filter transactions, and click a transaction number to view its details. Admins can **Edit**, **Delete**, **Export to Excel**, and **Print**. Any transaction can be printed as a **shipment receipt**.

### 4. Customer Master

Add or edit customers. Customer names must be unique (case-insensitive and normalized for extra whitespace). Admins can rename customers, archive (delete) records, view change history, and import/export Excel files.

### 5. Reports (Admin)

Set the period (date range / month / year), sender, customer, and courier → click **Tampilkan Laporan** → review the per-courier breakdown → **Export Excel** or **Print Report**.

### 6. User Management (Admin)

Create users, edit name/username/role, activate/deactivate accounts, reset passwords, and delete users. Users cannot self-register.

### 7. Activity Log (Admin)

Key actions are recorded: logins/logouts, creating/updating/deleting customers and shipments, master vs. shipment-specific address changes, customer imports, user account changes, and backups.

---

## Customer Excel Import Format

Admin only. Go to **Import Excel** in the Customer Master menu → click **Download Template** for a sample file.

| No | Nama Customer | Alamat Customer | No. Telepon |
| --- | --- | --- | --- |
| 1 | PT ABC Indonesia | Jl. Industri Raya No. 10, Jakarta | 0812-3456-7890 |
| 2 | PT XYZ Indonesia | Kawasan Industri MM2100, Bekasi | (021) 555-1234 |
| 3 | PT DEF Indonesia | Jl. Raya Tangerang No. 25 | (optional, may be left blank) |

Guidelines:

* File format must be `.xlsx` or `.xls`, with the first row containing the **Nama Customer** column (**Alamat Customer** and **No. Telepon** are optional but recommended).
* **No. Telepon** is treated as text: digits, spaces, `+`, `-`, periods, parentheses, `/`, `&`, and commas are allowed (3–100 characters).
* The system displays a **preview** before saving, showing new records, duplicates, and invalid rows.
* Duplicate records (matched by name, ignoring case and extra spaces) can be **skipped** or set to **update the existing customer's address**.
* Saving runs inside a **database transaction**—if an error occurs, no partial data is committed.

---

## Backup & Restore

In the **Backup & Restore** menu (Admin):

* **Create Backup** — copies `prisma/dev.db` to `prisma/backups/backup-YYYYMMDD-HHmmss.db`.
* **Download** — downloads a backup file to store outside the application.
* **Restore** — uploads a `.db` backup file to replace the active database. All data reverts to the backup snapshot (protected by a confirmation prompt).

---

## Security

* Passwords are hashed with **bcrypt** (never stored or transmitted in plain text).
* Authentication uses an **`httpOnly` session cookie** (`SameSite=Lax`) with sessions persisted in the database.
* **RBAC is enforced on the backend** for every API route—hiding UI menus alone is insufficient; requests from a User to Admin-only endpoints return **403**.
* Inactive users are automatically blocked from logging in and have active sessions terminated.
* Database queries use **Prisma ORM (parameterized)**, protecting against SQL injection.
* All inputs are validated on the backend (required fields, length, format, and uniqueness).
* Master address updates always require **explicit confirmation**.
* Important actions are recorded in the **Activity Log**.

---

## Automated Testing

With the server running (`npm run dev`), open another terminal and run:

```powershell
npm run test:api

```

This runs 73 checks covering: authentication, RBAC, customer & shipment CRUD, duplicate detection, address auto-fill & snapshots, both address update modes, TIKI/Artasindo validation, multi-item shipments, Excel import (preview + commit + duplicates), Excel export, reporting, printing, User restrictions, activity logs, user management, and backup & restore.

---

## Running on a Server Machine (Local Network)

To make the application accessible to multiple computers over WiFi/LAN:

1. **Set up on the server** (once): copy the project to the server → `npm install` → `npx prisma migrate dev` → `BUILD-SERVER.bat`.
2. **Start the server**: double-click `MULAI-SERVER.bat` (runs in production mode on port 3000, accessible beyond `localhost`).
* The server runs **in the background without a console window**—closing the launcher window does **not** stop the server, and you can close it at any time.
* **The only way to stop the server** is `MATIKAN-SERVER.bat` (terminates the process on port 3000).
* If the server is already running, `MULAI-SERVER.bat` will notify you (without errors)—no restart needed.
* Server logs are written to `server.log` in the application folder.
* **Update workflow**: stop the server first (`MATIKAN-SERVER.bat`) → `BUILD-SERVER.bat` → `MULAI-SERVER.bat`. Do not build while the server is running, as Windows file locks can cause the build to fail.


3. **Reset data (start fresh)**: run `RESET-DATA.bat` to clear customer master records, shipment records, and activity logs—transaction numbers will restart at `0001`. The script always creates an automatic backup in `prisma/backups/` before deleting data; user accounts are unaffected. Resets **must be performed while the server is stopped** (the batch script will abort if the server is running). Alternatively, run via terminal: `npm run db:reset-data`.
4. **Configure the firewall**: allow Node.js in Windows Defender Firewall (Private networks), or add a rule for port 3000:
```powershell
netsh advfirewall firewall add rule name="B&B Sample Delivery" dir=in action=allow protocol=TCP localport=3000

```


5. **Assign a static IP** to the server (via DHCP reservation or static IP) so its address does not change.
6. From other computers, open a browser to `http://[SERVER-IP]:3000` (for example, `[http://192.168.1.10:3000](http://192.168.1.10:3000)`).
7. **Auto-start on boot** (optional): open Task Scheduler → Create Task → Trigger: *At startup* → Action: run `MULAI-SERVER.bat`.
8. Perform regular **Backups** from the Backup & Restore menu (data resides in `prisma/dev.db` on the server).

> This application is designed for local networks—do not expose it to the public internet.
> Change the default admin password immediately, and deactivate any unused demo accounts.

---

## Troubleshooting

| Issue | Solution |
| --- | --- |
| `node` is not recognized | Open a new terminal window (to pick up `PATH` changes), or use the full path to the Node.js executable |
| Port 3000 is already in use | Run `npm run dev -- -p 3001` and open `localhost:3001` |
| Forgot admin password | Delete `prisma/dev.db` and run `npx prisma migrate dev` to reset back to initial seed data |
| Need to reset test/demo data | Run `npm run db:reset` followed by `npm run db:seed` |
| Excel import failed | Ensure row 1 contains the `Nama Customer` column; use the downloadable template |
| Database error | Ensure `npx prisma migrate dev` has been run and check that `prisma/dev.db` exists |