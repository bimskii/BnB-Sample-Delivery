# B&B SAMPLE DELIVERY

Sistem Pencatatan Pengiriman Sampel — aplikasi web untuk mencatat seluruh aktivitas pengiriman barang sampel kepada customer menggunakan ekspedisi **TIKI** dan **Artasindo**.

Aplikasi berjalan **lokal (localhost)** melalui browser komputer, dengan sistem login dua hak akses: **Admin** dan **User**.

---

## Daftar Isi

1. [Fitur Utama](#fitur-utama)
2. [Teknologi](#teknologi)
3. [Prasyarat](#prasyarat)
4. [Instalasi & Menjalankan (localhost)](#instalasi--menjalankan-localhost)
5. [Akun Default](#akun-default)
6. [Konfigurasi](#konfigurasi)
7. [Struktur Folder](#struktur-folder)
8. [Panduan Penggunaan](#panduan-penggunaan)
9. [Format Import Excel Customer](#format-import-excel-customer)
10. [Backup & Restore](#backup--restore)
11. [Keamanan](#keamanan)
12. [Pengujian Otomatis](#pengujian-otomatis)
13. [Troubleshooting](#troubleshooting)

---

## Fitur Utama

### Umum (Admin & User)
- **Dashboard** dengan statistik (total, hari ini, bulan ini, per ekspedisi, customer).
- **Input pengiriman sampel** dengan nomor transaksi otomatis & unik:
  - Format: `BNBSPL/YYYYMMDD/0001` (nomor urut bertambah otomatis per tanggal, anti-duplikat).
  - Nama pengirim otomatis dari akun yang login (Admin dapat memilih atas nama User lain).
  - Tanggal pengiriman (date picker, default hari ini, format tampilan DD/MM/YYYY).
  - **Dropdown customer dengan pencarian (autocomplete)** — cepat meski ribuan customer.
  - **Auto-fill alamat** dari master customer.
  - **Pilihan perubahan alamat**: "Hanya untuk pengiriman ini" (default) atau "Perbarui alamat master customer" (dengan konfirmasi eksplisit).
  - Ekspedisi dinamis: TIKI → pilih layanan (REGULER / ONS); Artasindo → wajib isi Nomor Resi.
  - **Pilihan jenis barang**: Zipper, Benang, atau Lainnya — bila Lainnya dipilih,
    pengguna wajib menuliskan jenis barang sendiri.
  - **Multi barang sampel** dalam satu pengiriman (tambah/hapus baris).
  - Ringkasan data sebelum disimpan, pencegahan submit ganda.
- **Master Customer**: satu alamat utama per customer, pencarian, tambah/edit
  (User hanya boleh mengubah alamat, tidak boleh mengubah nama/menghapus).
- **Data Pengiriman**: pencarian (nomor transaksi/customer/penerima), filter tanggal,
  pengirim, ekspedisi & layanan, jenis barang, sorting, pagination, detail transaksi.
- **Cetak bukti pengiriman** per transaksi.
- Notifikasi sukses/gagal, loading indicator, konfirmasi sebelum aksi penting.

### Khusus Admin
- Edit & hapus data pengiriman.
- Mengubah nama customer, menghapus (arsip/soft-delete) customer, restore arsip.
- **Import database customer dari Excel** (.xlsx/.xls) dengan preview, validasi kolom,
  deteksi duplikat, pilihan memperbarui alamat lama, dan transaksi database (all-or-nothing).
- **Export Excel**: master customer, data pengiriman, laporan.
- **Laporan pengiriman**: filter periode (rentang tanggal / bulan / tahun), pengirim,
  customer, ekspedisi (TIKI Reguler / TIKI ONS / Artasindo), ringkasan per ekspedisi,
  export Excel & cetak laporan dengan header profesional.
- **Manajemen User**: tambah/edit/hapus, aktifkan/nonaktifkan, reset password.
- **Activity Log**: catatan login/logout, perubahan customer (termasuk membedakan
  perubahan alamat master vs alamat khusus transaksi), pengiriman, import, user, backup —
  lengkap dengan nilai sebelum/sesudah.
- **Backup & Restore database** (file SQLite).

### Hak akses User (batasan — divalidasi di backend)
- Tidak dapat mengedit/menghapus pengiriman, menghapus customer, mengubah nama customer,
  import/export, mengelola user, melihat laporan & Activity Log. API khusus Admin
  mengembalikan **403** untuk User.

---

## Teknologi

| Komponen | Teknologi |
|---|---|
| Frontend | Next.js 15 (App Router) + React 19 |
| Styling | Tailwind CSS 3 |
| Database | SQLite (file lokal) |
| ORM | Prisma 6 |
| Authentication | Session cookie httpOnly + bcryptjs (password hash) |
| Excel Import/Export | SheetJS (xlsx) untuk import .xls/.xlsx, ExcelJS untuk export |
| Icon | Lucide React |

---

## Prasyarat

- **Node.js 18.18+** (disarankan versi LTS 20/22). Cek dengan:
  ```powershell
  node -v
  npm -v
  ```
  > Pada komputer ini Node.js portable v22.14.0 sudah disiapkan di
  > `C:\Users\bimsk\nodejs\node-v22.14.0-win-x64` dan sudah ditambahkan ke PATH user.
  > Buka **terminal/jendela PowerShell baru** agar PATH terbaca.

---

## Instalasi & Menjalankan (localhost)

Buka folder proyek di terminal (PowerShell/CMD):

```powershell
# 1. Install dependencies (sekali saja)
npm install

# 2. Membuat database + tabel + data awal (sekali saja)
npx prisma migrate dev

# 3. Menjalankan aplikasi
npm run dev
```

Lalu buka browser ke:

```
http://localhost:3000
```

> `npx prisma migrate dev` otomatis menjalankan seed data awal
> (akun admin, user contoh, customer contoh, dan beberapa pengiriman contoh).

Perintah tambahan:

| Perintah | Fungsi |
|---|---|
| `npm run dev` | Jalankan mode pengembangan (localhost:3000) |
| `npm run build` | Build versi produksi |
| `npm start` | Jalankan versi produksi (setelah build) |
| `npm run db:seed` | Isi ulang data awal (aman dijalankan ulang) |
| `npm run db:reset` | Hapus seluruh data & isi ulang dari awal (hati-hati) |
| `npm run test:api` | Jalankan pengujian otomatis API (server harus berjalan) |

---

## Akun Default

| Role | Username | Password |
|---|---|---|
| Admin | `admin` | `admin123` |
| User | `budi` | `user123` |
| User | `sari` | `user123` |

> **Segera ubah password admin** melalui menu Manajemen User setelah aplikasi digunakan.
> Akun `budi` dan `sari` adalah contoh data demo dan dapat dihapus/diubah.

---

## Konfigurasi

Semua konfigurasi berada di file `.env` di root proyek:

```env
DATABASE_URL="file:./dev.db"
```

- `DATABASE_URL` — lokasi file database SQLite (relatif terhadap folder `prisma/`).
  Default: `prisma/dev.db`.
- Mengubah port aplikasi (misal 3001, bila port 3000 terpakai):
  ```powershell
  npm run dev -- -p 3001
  ```
- Tidak ada koneksi cloud/layanan berbayar yang dibutuhkan — seluruh data tersimpan lokal.

---

## Struktur Folder

```
├── prisma/
│   ├── schema.prisma        # Skema database (users, customers, shipments, dst)
│   ├── seed.js              # Data awal (akun, customer & pengiriman contoh)
│   ├── migrations/          # Migrasi database
│   ├── dev.db               # File database SQLite (dibuat oleh migrate)
│   └── backups/             # Hasil backup database
├── scripts/
│   └── test-api.mjs         # Pengujian otomatis seluruh fitur API
├── src/
│   ├── app/
│   │   ├── api/             # Backend (Route Handlers)
│   │   │   ├── auth/        # login, logout, me
│   │   │   ├── shipments/   # CRUD pengiriman + nomor transaksi + export
│   │   │   ├── customers/   # CRUD customer + import/export/template
│   │   │   ├── users/       # manajemen user (admin) + options
│   │   │   ├── reports/     # laporan + export (admin)
│   │   │   ├── activity-logs/  # log aktivitas (admin)
│   │   │   ├── dashboard/   # statistik dashboard
│   │   │   └── backup/      # backup, download, restore (admin)
│   │   ├── login/           # Halaman login
│   │   └── (dashboard)/     # Halaman aplikasi (dengan proteksi sesi)
│   │       ├── dashboard/
│   │       ├── shipments/   # list, new, [id], [id]/edit, [id]/print
│   │       ├── customers/
│   │       ├── reports/     # (admin)
│   │       ├── users/       # (admin)
│   │       ├── activity-logs/  # (admin)
│   │       └── backup/      # (admin)
│   ├── components/          # Komponen UI (form, tabel, modal, toast, dll)
│   └── lib/                 # Helper (prisma, auth/RBAC, excel, utils)
├── .env                     # Konfigurasi database
└── package.json
```

---

## Panduan Penggunaan

### 1. Login
Buka `http://localhost:3000`, masukkan username & password (lihat [Akun Default](#akun-default)).

### 2. Input Pengiriman Sampel
1. Menu **Input Pengiriman** — nomor transaksi terisi otomatis.
2. Isi tanggal (default hari ini).
3. Ketik nama customer pada kolom **Nama Customer** → pilih dari hasil pencarian,
   atau klik **Tambah Customer Baru** bila belum ada.
4. Alamat tujuan terisi otomatis dari master customer dan boleh diubah.
   - Jika diubah, muncul pilihan: **Hanya untuk pengiriman ini** (default) atau
     **Perbarui alamat master customer**.
   - Memilih "Perbarui master" akan meminta konfirmasi sebelum disimpan.
5. Pilih ekspedisi:
   - **TIKI** → pilih layanan `TIKI REGULER` atau `TIKI ONS`.
   - **Artasindo** → isi **Nomor Resi** (wajib).
6. Isi nama penerima dan barang sampel (klik **+ Tambah Barang** untuk lebih dari satu).
7. Klik **Simpan Pengiriman** → periksa **ringkasan** → **Konfirmasi & Simpan**.

### 3. Data Pengiriman
Cari & filter transaksi, klik nomor transaksi untuk detail.
Admin dapat **Edit**, **Hapus**, **Export Excel**, dan **Cetak**.
Setiap transaksi dapat dicetak sebagai **bukti pengiriman**.

### 4. Master Customer
Tambah/edit customer. Nama harus unik (tidak membedakan huruf besar/kecil & spasi berlebih).
Admin: ubah nama, hapus (arsip), lihat riwayat perubahan, import/export Excel.

### 5. Laporan (Admin)
Atur periode (rentang tanggal / bulan / tahun), pengirim, customer, dan ekspedisi →
**Tampilkan Laporan** → lihat ringkasan per ekspedisi → **Export Excel** / **Cetak Laporan**.

### 6. Manajemen User (Admin)
Tambah user, edit nama/username/role, aktifkan/nonaktifkan, reset password, hapus.
User tidak dapat membuat akun sendiri.

### 7. Activity Log (Admin)
Semua aktivitas penting tercatat: login/logout, tambah/ubah/hapus customer & pengiriman,
perubahan alamat master vs alamat transaksi, import customer, perubahan akun user, backup.

---

## Format Import Excel Customer

Hanya Admin. Klik **Import Excel** di menu Master Customer → **Download Template** untuk contoh.

| No | Nama Customer | Alamat Customer | No. Telepon |
|---|---|---|---|
| 1 | PT ABC Indonesia | Jl. Industri Raya No. 10, Jakarta | 0812-3456-7890 |
| 2 | PT XYZ Indonesia | Kawasan Industri MM2100, Bekasi | (021) 555-1234 |
| 3 | PT DEF Indonesia | Jl. Raya Tangerang No. 25 | (opsional, boleh kosong) |

Ketentuan:
- Format file `.xlsx` atau `.xls`, baris pertama memuat kolom **Nama Customer**
  (kolom **Alamat Customer** dan **No. Telepon** opsional tetapi disarankan).
- **No. Telepon** berformat teks: angka, spasi, `+`, `-`, titik, kurung, `/`, `&`, koma (3-100 karakter).
- Sistem menampilkan **preview** sebelum menyimpan: jumlah data baru, duplikat, dan gagal.
- Data duplikat (berdasarkan nama, tanpa membedakan huruf besar/kecil & spasi) dapat
  **dilewati** atau dipilih untuk **memperbarui alamat customer lama**.
- Penyimpanan menggunakan **transaksi database** — jika terjadi kegagalan, tidak ada data
  yang tersimpan sebagian.

---

## Backup & Restore

Menu **Backup & Restore** (Admin):
- **Buat Backup** — menyalin `prisma/dev.db` ke `prisma/backups/backup-YYYYMMDD-HHmmss.db`.
- **Download** — unduh file backup untuk disimpan di luar aplikasi.
- **Restore** — mengunggah file backup `.db` untuk menggantikan database saat ini.
  Seluruh data akan kembali ke kondisi file backup (dilindungi konfirmasi).

---

## Keamanan

- Password di-hash menggunakan **bcrypt** (tidak pernah disimpan/dikirim sebagai teks).
- Autentikasi **session cookie httpOnly** (SameSite=Lax), sesi tersimpan di database.
- **RBAC divalidasi di backend** pada setiap API — menyembunyikan menu di frontend saja
  tidak cukup; permintaan User ke API khusus Admin dijawab **403**.
- User nonaktif otomatis tidak dapat login/sesi terhenti.
- Query database menggunakan **Prisma ORM (parameterized)** → terlindungi dari SQL Injection.
- Validasi seluruh input di backend (wajib isi, panjang, format, duplikasi).
- Perubahan alamat master selalu membutuhkan **konfirmasi eksplisit**.
- Aktivitas penting dicatat ke **Activity Log**.

---

## Pengujian Otomatis

Server harus berjalan (`npm run dev`), lalu di terminal lain:

```powershell
npm run test:api
```

Menguji 73 titik pemeriksaan: login, RBAC, CRUD customer & pengiriman, deteksi duplikat,
auto-fill & snapshot alamat, kedua mode perubahan alamat, validasi TIKI/Artasindo, multi-item,
import Excel (preview + commit + duplikat), export Excel, laporan, cetak, pembatasan User,
activity log, manajemen user, backup & restore.

---

## Menjalankan di Komputer Server (Jaringan Lokal)

Agar dapat diakses beberapa komputer sekaligus lewat WiFi/LAN:

1. **Pasang di server** (sekali saja): salin proyek ke server → `npm install` → `npx prisma migrate dev` → `BUILD-SERVER.bat`.
2. **Jalankan server**: klik dua kali `MULAI-SERVER.bat` (menjalankan mode produksi, port 3000, dapat diakses dari luar localhost).
   - Server berjalan **di latar belakang tanpa jendela** — menutup jendela launcher TIDAK mematikan server, dan jendela launcher boleh ditutup kapan saja.
   - **Satu-satunya cara mematikan server** adalah `MATIKAN-SERVER.bat` (menghentikan aplikasi di port 3000).
   - Bila server sudah berjalan, `MULAI-SERVER.bat` akan memberi tahu (tanpa error) — tidak perlu menyalakan ulang.
   - Log server ditulis ke file `server.log` di folder aplikasi.
   - **Urutan update aplikasi**: matikan server dulu (`MATIKAN-SERVER.bat`) → `BUILD-SERVER.bat` → `MULAI-SERVER.bat`. Jangan build selagi server berjalan (build bisa gagal karena file sedang dipakai Windows).
3. **Reset data (mulai dari kosong)**: jalankan `RESET-DATA.bat` untuk mengosongkan master customer, data pengiriman, dan log aktivitas — nomor transaksi otomatis mulai dari `0001` lagi. Script selalu membuat backup otomatis di `prisma/backups/` sebelum menghapus; akun user tidak terpengaruh. Reset **harus dilakukan saat server mati** (bat akan menolak bila server masih berjalan). Bisa juga via terminal: `npm run db:reset-data`.
3. **Buka firewall**: izinkan Node.js pada Windows Defender Firewall (jaringan privat), atau buat rule port 3000:
   ```powershell
   netsh advfirewall firewall add rule name="B&B Sample Delivery" dir=in action=allow protocol=TCP localport=3000
   ```
4. **Beri IP tetap** pada server (DHCP reservation / static IP) agar alamat tidak berubah.
5. Dari komputer lain, buka browser ke `http://[IP-SERVER]:3000` (contoh: `http://192.168.1.10:3000`).
6. **Auto-start saat server menyala** (opsional): buka Task Scheduler → Create Task → Trigger: *At startup* → Action: start `MULAI-SERVER.bat`.
7. Lakukan **Backup** rutin dari menu Backup & Restore (data berada di `prisma/dev.db` di server).

> Aplikasi dirancang untuk jaringan lokal — jangan diekspos ke internet publik.
> Segera ganti password admin default, dan nonaktifkan akun demo yang tidak terpakai.

---

## Troubleshooting

| Masalah | Solusi |
|---|---|
| `node` tidak dikenali | Buka terminal baru (PATH diperbarui), atau gunakan path lengkap Node.js |
| Port 3000 terpakai | `npm run dev -- -p 3001` lalu buka localhost:3001 |
| Lupa password admin | Hapus `prisma/dev.db` lalu jalankan `npx prisma migrate dev` (data kosong kembali ke seed) |
| Data uji/demo ingin direset | `npm run db:reset` lalu `npm run db:seed` |
| Gagal import Excel | Pastikan baris pertama memuat kolom "Nama Customer"; gunakan template |
| Error database | Pastikan `npx prisma migrate dev` pernah dijalankan; cek file `prisma/dev.db` |
