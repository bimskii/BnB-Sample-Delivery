import fs from 'fs';
import path from 'path';
import { randomUUID, createHash } from 'crypto';
import { prisma } from './prisma';

const MIGRATIONS_DIR = path.join(process.cwd(), 'prisma', 'migrations');

/**
 * Terapkan migrasi Prisma yang belum dijalankan pada database saat ini.
 * Dipakai setelah Restore agar file backup lama otomatis menyesuaikan
 * struktur database aplikasi sekarang (data tidak diubah, hanya kolom baru).
 *
 * Mengembalikan daftar nama migrasi yang diterapkan.
 * Melempar error jika ada migrasi gagal (per migrasi bersifat atomik).
 */
export async function applyPendingMigrations() {
  // Tabel catatan migrasi (dibuat bila belum ada — sama seperti format Prisma)
  await prisma.$executeRawUnsafe(`
    CREATE TABLE IF NOT EXISTS "_prisma_migrations" (
      "id" TEXT NOT NULL PRIMARY KEY,
      "checksum" TEXT NOT NULL,
      "finished_at" DATETIME,
      "migration_name" TEXT NOT NULL,
      "logs" TEXT,
      "rolled_back" BOOLEAN NOT NULL DEFAULT false,
      "started_at" DATETIME NOT NULL DEFAULT current_timestamp,
      "applied_steps_count" INTEGER UNSIGNED NOT NULL DEFAULT 0
    )
  `);

  // PENTING: jangan filter berdasarkan kolom "rolled_back"/"rolled_back_at" —
  // backup lama bisa memakai varian tabel catatan berbeda, dan SQLite memperlakukan
  // "kolom_tak_ada" berkutip ganda sebagai string literal (hasil kosong tanpa error).
  const appliedRows = await prisma.$queryRawUnsafe(
    `SELECT "migration_name" FROM "_prisma_migrations"`
  );
  const appliedSet = new Set(appliedRows.map((r) => r.migration_name));

  if (!fs.existsSync(MIGRATIONS_DIR)) return [];

  const dirs = fs
    .readdirSync(MIGRATIONS_DIR)
    .filter((d) => /^\d{14}_.+/.test(d))
    .sort();

  const appliedNow = [];
  for (const dir of dirs) {
    if (appliedSet.has(dir)) continue;

    const sqlPath = path.join(MIGRATIONS_DIR, dir, 'migration.sql');
    if (!fs.existsSync(sqlPath)) continue;

    const sql = fs.readFileSync(sqlPath, 'utf8');
    // Pecah per pernyataan: penanda prisma dulu, lalu titik-koma (file migrasi
    // yang ditulis manual bisa tanpa "--> statement-breakpoint").
    const statements = sql
      .split('--> statement-breakpoint')
      .flatMap((s) => s.split(';'))
      .map((s) => s.trim())
      .filter(Boolean);

    const checksum = createHash('sha256').update(sql).digest('hex');

    // Satu migrasi = satu transaksi (atomik, seperti prisma migrate deploy).
    // INSERT hanya memakai kolom yang ada di SEMUA varian tabel catatan
    // (kolom rolled_back / rolled_back_at sengaja diisi lewat default-nya).
    await prisma.$transaction(async (tx) => {
      for (const st of statements) {
        await tx.$executeRawUnsafe(st);
      }
      await tx.$executeRawUnsafe(
        `INSERT INTO "_prisma_migrations" ("id", "checksum", "finished_at", "migration_name", "logs", "started_at", "applied_steps_count")
         VALUES (?, ?, current_timestamp, ?, NULL, current_timestamp, ?)`,
        randomUUID(),
        checksum,
        dir,
        statements.length
      );
    });

    appliedNow.push(dir);
  }

  return appliedNow;
}
