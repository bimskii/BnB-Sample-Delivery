'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { DatabaseBackup, Download, Upload, RotateCcw, Plus, X } from 'lucide-react';
import { api } from '@/lib/client';
import { formatDateTime } from '@/lib/format';
import { Button, Card, Input, PageHeader, Spinner, EmptyState } from '@/components/ui';
import { useToast, useConfirm } from '@/components/providers';
import { useUser } from '@/components/shell';

function fmtSize(bytes) {
  if (!bytes) return '-';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / 1024 / 1024).toFixed(2)} MB`;
}

export default function BackupPage() {
  const user = useUser();
  const toast = useToast();
  const confirm = useConfirm();
  const fileRef = useRef(null);

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [creating, setCreating] = useState(false);
  const [restoreFile, setRestoreFile] = useState(null);
  const [restoring, setRestoring] = useState(false);

  const load = useCallback(() => {
    setLoading(true);
    api('/api/backup')
      .then(setData)
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (user?.role !== 'ADMIN') {
    return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-600">Akses ditolak. Menu backup khusus Admin.</p>;
  }

  async function handleCreate() {
    setCreating(true);
    try {
      const r = await api('/api/backup', { method: 'POST' });
      toast.success(`Backup berhasil dibuat: ${r.name}`);
      load();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setCreating(false);
    }
  }

  async function handleRestore() {
    if (!restoreFile) return;
    await confirm({
      title: 'Restore Database',
      message: `SELURUH data saat ini akan DIGANTI dengan isi file "${restoreFile.name}". Tindakan ini tidak dapat dibatalkan. Pastikan Anda sudah membuat backup terbaru. Lanjutkan?`,
      confirmText: 'Ya, Restore Sekarang',
      danger: true,
      action: async () => {
        setRestoring(true);
        try {
          const fd = new FormData();
          fd.append('file', restoreFile);
          const r = await api('/api/backup/restore', { method: 'POST', formData: fd });
          toast.success(r.message || 'Restore berhasil.');
          setRestoreFile(null);
          if (fileRef.current) fileRef.current.value = '';
          load();
        } catch (e) {
          toast.error(e.message);
          throw e;
        } finally {
          setRestoring(false);
        }
      },
    });
  }

  const rows = data?.data || [];

  return (
    <div>
      <PageHeader title="Backup & Restore" description="Kelola salinan keamanan database aplikasi (prisma/dev.db)." />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {/* Buat backup */}
        <Card className="p-5">
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-primary-100 p-2.5 text-primary-600">
              <DatabaseBackup size={20} />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-gray-800">Buat Backup Database</h3>
              <p className="mt-1 text-xs text-gray-500">
                Menyalin file database SQLite saat ini ke folder <code className="rounded bg-gray-100 px-1">prisma/backups/</code>.
                Lakukan backup secara berkala.
              </p>
              <Button className="mt-3" onClick={handleCreate} loading={creating}>
                <Plus size={15} /> Buat Backup Sekarang
              </Button>
            </div>
          </div>
        </Card>

        {/* Restore */}
        <Card className="p-5">
          <div className="flex items-start gap-3">
            <div className="rounded-lg bg-red-100 p-2.5 text-red-600">
              <RotateCcw size={20} />
            </div>
            <div className="flex-1">
              <h3 className="font-semibold text-gray-800">Restore Database</h3>
              <p className="mt-1 text-xs text-gray-500">
                Mengembalikan database dari file backup (.db). <b className="text-red-500">Semua data saat ini akan diganti</b> dengan
                isi file backup.
              </p>
              <div className="mt-3 flex flex-wrap items-center gap-2">
                <label className="cursor-pointer">
                  <input
                    ref={fileRef}
                    type="file"
                    accept=".db"
                    className="hidden"
                    onChange={(e) => setRestoreFile(e.target.files?.[0] || null)}
                  />
                  <span className="inline-flex items-center gap-2 rounded-lg border border-gray-300 bg-white px-3 py-2 text-sm text-gray-700 hover:bg-gray-50">
                    <Upload size={14} /> {restoreFile ? restoreFile.name : 'Pilih File .db...'}
                  </span>
                </label>
                {restoreFile && (
                  <button onClick={() => setRestoreFile(null)} className="text-gray-400 hover:text-gray-600" title="Batal pilih">
                    <X size={16} />
                  </button>
                )}
                <Button variant="danger" disabled={!restoreFile} onClick={handleRestore} loading={restoring}>
                  <RotateCcw size={15} /> Restore
                </Button>
              </div>
            </div>
          </div>
        </Card>
      </div>

      {/* Daftar backup */}
      <Card className="mt-4">
        <div className="border-b border-gray-100 px-5 py-4">
          <h3 className="font-semibold text-gray-800">Daftar File Backup</h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[560px] text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-400">
                <th className="px-4 py-3 font-medium">Nama File</th>
                <th className="px-4 py-3 font-medium">Ukuran</th>
                <th className="px-4 py-3 font-medium">Waktu</th>
                <th className="px-4 py-3 text-center font-medium">Opsi</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={4} className="py-10 text-center text-sm text-gray-400">Memuat data...</td></tr>}
              {!loading && rows.length === 0 && (
                <tr><td colSpan={4}><EmptyState title="Belum ada file backup" description="Klik 'Buat Backup Sekarang' untuk membuat salinan pertama." /></td></tr>
              )}
              {!loading &&
                rows.map((f) => (
                  <tr key={f.name} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="px-4 py-3 font-mono text-xs font-medium text-gray-700">{f.name}</td>
                    <td className="px-4 py-3 text-gray-600">{fmtSize(f.size)}</td>
                    <td className="px-4 py-3 text-xs text-gray-400">{formatDateTime(f.createdAt)}</td>
                    <td className="px-4 py-3 text-center">
                      <a href={`/api/backup/download?name=${encodeURIComponent(f.name)}`}>
                        <Button variant="secondary" size="sm">
                          <Download size={13} /> Download
                        </Button>
                      </a>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Card>
    </div>
  );
}
