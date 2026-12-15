# Panduan Penggunaan — B&B SAMPLE DELIVERY

Panduan pemakaian aplikasi sehari-hari untuk **Admin** dan **User**.

---

## 1. Masuk (Login)

1. Buka browser ke **http://localhost:3000**.
2. Masukkan **username** dan **password**.
3. Klik **Masuk**. Setelah berhasil Anda diarahkan ke Dashboard.
4. Klik **Keluar** di kanan atas untuk keluar.

Akun dibuat oleh Admin (menu Manajemen User). User tidak dapat mendaftar sendiri.

---

## 2. Dashboard

- **Admin** melihat ringkasan seluruh aktivitas: total pengiriman, hari ini, bulan ini,
  total TIKI, total Fadil, total customer, user aktif, grafik harian/bulanan, dan tabel
  pengiriman terbaru.
- **User** melihat total pengiriman yang pernah diinputnya, total pengiriman seluruhnya,
  aktivitas hari ini/bulan ini, total customer, tombol besar **Input Pengiriman Sampel**,
  dan riwayat pengirimannya.

---

## 3. Input Pengiriman Sampel (Admin & User)

1. Buka menu **Input Pengiriman**.
2. **Nomor transaksi** dibuat otomatis oleh sistem (format `BNBSPL/YYYYMMDD/0001`) —
   tidak perlu dan tidak dapat diisi manual.
3. **Nama pengirim** otomatis dari akun Anda. *Khusus Admin*: pilih nama User lain bila
   menginput atas nama User tersebut.
4. **Tanggal pengiriman**: default hari ini. *Khusus Admin* dapat mengubah tanggal.
5. **Nama customer**: ketik sebagian nama → pilih dari daftar yang muncul.
   - Data diambil dari database customer (pencarian cepat meski ribuan data).
   - Bila customer belum ada, klik **+ Tambah Customer Baru**, isi nama (dan alamat),
     simpan — customer langsung terpilih.
6. **Alamat tujuan** otomatis terisi dari alamat master customer.
   - Alamat boleh diubah langsung di kolom.
   - Jika alamat diubah, muncul dua pilihan:
     | Pilihan | Efek |
     |---|---|
     | **Hanya untuk pengiriman ini** (default) | Alamat master customer TIDAK berubah. Alamat baru hanya tersimpan di transaksi ini. |
     | **Perbarui alamat master customer** | Alamat master ikut diganti (muncul untuk transaksi berikutnya). Sistem meminta konfirmasi sebelum menyimpan. |
   - Jika alamat dikembalikan ke nilai semula, pilihan ini otomatis menghilang.
7. **Ekspedisi**:
   - Pilih **TIKI** → kolom **Layanan** muncul → pilih `TIKI REGULER` atau `TIKI ONS` (wajib).
   - Pilih **Fadil** → kolom **Nomor Resi** muncul → isi nomor resi (wajib).
   - Mengganti ekspedisi otomatis menyembunyikan kolom yang tidak relevan.
8. **Nama penerima sampel**: ketik manual (wajib).
9. **Jenis barang** (wajib): pilih `Zipper`, `Benang`, atau `Lainnya`.
   - Bila memilih **Lainnya**, kolom **Sebutkan Jenis Barang** muncul — wajib diisi
     dengan jenis barang versi sendiri (mis. Kawat, Label, Karet).
10. **Barang sampel**: isi minimal satu barang. Klik **+ Tambah Barang** untuk menambah
   baris; klik ikon tempat sampah untuk menghapus baris sebelum disimpan.
11. Klik **Simpan Pengiriman** → muncul **Ringkasan** → periksa →
    **Konfirmasi & Simpan**.
    - Jika memilih memperbarui alamat master, tampil peringatan + konfirmasi tambahan.
    - Membatalkan konfirmasi = alamat master tidak berubah.
12. Notifikasi sukses muncul, form dikosongkan, dan nomor transaksi berikutnya otomatis
    disiapkan.

> **Pencegahan submit ganda**: tombol terkunci selama proses menyimpan.

---

## 4. Data Pengiriman (Admin & User)

- Menampilkan seluruh transaksi (User melihat data yang sama, **tanpa** tombol edit/hapus).
- **Pencarian**: nomor transaksi, nama customer, atau nama penerima.
- **Filter**: rentang tanggal, nama pengirim, ekspedisi (TIKI/Fadil) + layanan (Reguler/ONS),
  jenis barang (Zipper/Benang/Lainnya).
- Data diurutkan dari tanggal terbaru, dengan **pagination**.
- Klik nomor transaksi untuk **detail lengkap** (read-only untuk User).
- Tombol pada detail:
  - **Cetak Bukti** — cetak bukti pengiriman (tersedia untuk Admin & User).
  - **Edit** & **Hapus** — hanya Admin.

---

## 5. Master Customer (Admin & User)

- Tabel: No, Nama Customer, Alamat Customer, jumlah pengiriman, terakhir diubah.
- **Search** nama customer.
- **Tambah customer**: nama wajib, alamat boleh kosong. Nama harus unik — sistem
  membedakan huruf besar/kecil dan mengabaikan spasi berlebih; bila sudah ada,
  sistem memberi tahu dan menawarkan memakai data yang sudah ada.
- **Edit**:
  - User: hanya boleh mengubah **alamat** (nama terkunci).
  - Admin: dapat mengubah **nama dan alamat**.
- **Hapus** (khusus Admin): customer **diarsipkan** (soft delete) bila memiliki riwayat
  pengiriman — riwayat tetap aman. Customer arsip dapat dilihat lewat centang
  "Tampilkan arsip" dan dipulihkan.
- **Riwayat perubahan** (khusus Admin): ikon jam menampilkan siapa mengubah apa dan kapan.
- **Import / Export / Template Excel** (khusus Admin) — lihat bagian 8.

---

## 6. Laporan (khusus Admin)

1. Buka menu **Laporan**.
2. Atur filter:
   - **Periode**: rentang tanggal, atau pilih Bulan + Tahun, atau hanya Tahun.
   - **Nama pengirim** (opsional).
   - **Nama customer** (opsional, ketik untuk mencari).
   - **Ekspedisi**: Semua / TIKI (dengan layanan Reguler/ONS) / Fadil.
3. Klik **Tampilkan Laporan**.
4. Hasil menampilkan: total pengiriman, ringkasan per ekspedisi
   (TIKI Reguler, TIKI ONS, Fadil), dan tabel detail.
5. **Export Excel** — unduh laporan berformat rapi (header nama aplikasi + periode).
6. **Cetak Laporan** — cetak dengan header profesional.

---

## 7. Manajemen User (khusus Admin)

- **Tambah User**: nama lengkap, username, password awal, role (User/Admin), status aktif.
- **Edit User**: ubah nama lengkap, username, role, status.
- **Reset Password**: atur password baru untuk user yang lupa password.
- **Aktifkan/Nonaktifkan**: user nonaktif tidak dapat login.
- **Hapus**: hanya bila user belum punya riwayat pengiriman (jika sudah, nonaktifkan saja).

Aturan: Admin tidak dapat menghapus/menonaktifkan akunnya sendiri, dan sistem selalu
menjaga minimal satu Admin aktif.

---

## 8. Import & Export Excel Customer (khusus Admin)

### Export
Klik **Export Excel** di menu Master Customer → file `.xlsx` berisi seluruh customer aktif.

### Import
1. (Opsional) Klik **Template** untuk mengunduh format yang benar.
2. Klik **Import Excel** → pilih file `.xlsx` atau `.xls`.
3. Sistem membaca file dan menampilkan **preview**: jumlah data **baru**, **duplikat**,
   dan **gagal**, beserta status per baris.
4. Bila ada duplikat, pilih salah satu:
   - **Lewati** (default) — data lama tidak disentuh; atau
   - **Perbarui alamat customer lama** dengan alamat dari file.
5. Klik **Mulai Import**. Proses berjalan dalam satu transaksi database — bila gagal,
   tidak ada data yang tersimpan sebagian.

Kolom yang dikenali: **Nama Customer** (wajib) dan **Alamat Customer** (opsional).
Kolom "No" diabaikan. Baris tanpa nama ditandai gagal.

---

## 9. Activity Log (khusus Admin)

Mencatat: login (berhasil & gagal), logout, tambah/edit/hapus customer, **perubahan alamat
master customer**, penggunaan **alamat khusus transaksi** (master tidak berubah),
tambah/edit/hapus pengiriman, import customer, perubahan akun user (termasuk reset
password), backup & restore.

Setiap entri menampilkan: waktu, user, jenis aktivitas, deskripsi, **nilai sebelum** dan
**nilai sesudah**. Dapat difilter per jenis, user, dan pencarian deskripsi.

---

## 10. Backup & Restore (khusus Admin)

- **Buat Backup Sekarang** — menyimpan salinan database ke `prisma/backups/`.
- **Download** — unduh file backup (disarankan disalin ke flashdisk/folder lain).
- **Restore** — pilih file `.db` hasil backup → konfirmasi → seluruh data kembali ke
  kondisi file tersebut. Gunakan dengan hati-hati; lakukan backup baru terlebih dahulu.

---

## 11. Tips

- Gunakan aplikasi pada **desktop** untuk pengalaman terbaik (tetap responsif di tablet/mobile).
- Nomor transaksi tidak dapat diubah; tanggal pengiriman hanya dapat diubah Admin.
- Snapshot customer & alamat pada transaksi lama **tidak berubah** walau master customer
  diperbarui — laporan historis tetap akurat.
