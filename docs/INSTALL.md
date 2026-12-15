# Dokumentasi Instalasi

Panduan lengkap memasang dan menjalankan **B&B SAMPLE DELIVERY** di komputer lokal (Windows).

---

## 1. Prasyarat Sistem

| Komponen | Kebutuhan |
|---|---|
| Node.js | v18.18 atau lebih baru (disarankan LTS 20/22) |
| npm | v9+ (ikut paket Node.js) |
| Browser | Chrome, Edge, atau Firefox terbaru |
| Disk | ± 500 MB (termasuk `node_modules`) |
| Jaringan | Hanya dibutuhkan saat `npm install` (mengunduh paket). Aplikasi berjalan 100% offline |

> Pada komputer ini, **Node.js v22.14.0 (portable)** telah dipasang di
> `C:\Users\bimsk\nodejs\node-v22.14.0-win-x64` dan direktorinya telah ditambahkan ke
> **PATH user Windows**. Jika membuka terminal dan `node -v` belum dikenali,
> buka **jendela terminal baru** (PATH dibaca saat terminal dibuat).

Verifikasi:

```powershell
node -v   # contoh output: v22.14.0
npm -v    # contoh output: 10.9.2
```

---

## 2. Langkah Instalasi

Buka **PowerShell** dan masuk ke folder proyek:

```powershell
cd "C:\Users\bimsk\Documents\Default Project"
```

### Langkah 1 — Install dependencies

```powershell
npm install
```

Proses ini mengunduh Next.js, React, Prisma, Tailwind, ExcelJS, SheetJS, bcryptjs, dll
(± 330 paket, 2–5 menit). Setelah selesai, Prisma Client otomatis di-generate
(`postinstall`).

### Langkah 2 — Migrasi database

```powershell
npx prisma migrate dev
```

Perintah ini:
1. Membuat file database SQLite di `prisma/dev.db`.
2. Membuat seluruh tabel (users, sessions, customers, customer_logs, shipments,
   shipment_items, activity_logs, transaction_sequences).
3. Menjalankan seed data awal secara otomatis.

Output sukses kira-kira:

```
✔ Generated Prisma Client
Running seed command `node prisma/seed.js` ...
=== Seed selesai. Akun default: ===
  ADMIN : admin / admin123
  USER  : budi  / user123
```

### Langkah 3 — Jalankan aplikasi

```powershell
npm run dev
```

Buka browser ke **http://localhost:3000** dan login dengan akun default:

| Role | Username | Password |
|---|---|---|
| Admin | `admin` | `admin123` |
| User | `budi` | `user123` |

---

## 3. Konfigurasi

### File `.env`

```env
DATABASE_URL="file:./dev.db"
```

- Nilai `file:./dev.db` relatif terhadap folder `prisma/`, sehingga database berada di
  `prisma/dev.db`.
- Jika ingin memindahkan database, ubah nilai ini (contoh: `file:./data/penjualan.db`)
  lalu jalankan `npx prisma migrate dev` agar file baru dibuat.

### Mengubah Port

Default port adalah 3000. Jika terpakai:

```powershell
npm run dev -- -p 3001
```

### Mode Produksi (opsional)

Untuk performa lebih baik saat digunakan harian:

```powershell
npm run build
npm start
```

---

## 4. Perintah Penting

| Perintah | Fungsi |
|---|---|
| `npm install` | Pasang dependencies |
| `npx prisma migrate dev` | Buat/terapkan migrasi + seed awal |
| `npm run db:seed` | Jalankan seed saja (aman diulang, tidak menimpa data) |
| `npm run db:reset` | **Menghapus seluruh data** dan kembali ke kondisi awal |
| `npm run dev` | Jalankan server pengembangan |
| `npm run build` / `npm start` | Build & jalankan mode produksi |
| `npm run test:api` | Pengujian otomatis API (server harus berjalan) |

---

## 5. Lokasi Data Penting

| Data | Lokasi |
|---|---|
| Database | `prisma/dev.db` |
| Backup database | `prisma/backups/` |
| Skema database | `prisma/schema.prisma` |
| Migrasi | `prisma/migrations/` |
| Log server dev | `dev-server.log` (jika dijalankan dengan redirect) |

---

## 6. Keamanan Setelah Instalasi

1. **Segera ganti password admin** (menu Manajemen User → Reset Password).
2. Hapus atau nonaktifkan akun demo (`budi`, `sari`) bila tidak diperlukan.
3. Lakukan backup rutin lewat menu **Backup & Restore**.
