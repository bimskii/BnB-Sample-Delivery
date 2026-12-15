'use client';

import { useState } from 'react';
import { Upload, X, Loader2, FileUp, CheckCircle2, AlertTriangle, XCircle } from 'lucide-react';
import { api } from '@/lib/client';
import { Button, Badge } from './ui';
import { useToast } from './providers';

/**
 * Modal import database customer dari Excel (khusus Admin).
 * Alur: pilih file -> preview + validasi + deteksi duplikat -> pilih opsi
 * update alamat lama -> commit dalam satu transaksi database.
 */
export default function ImportModal({ open, onClose, onImported }) {
  const toast = useToast();
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [updateExisting, setUpdateExisting] = useState(false);
  const [loading, setLoading] = useState(false);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState(null);

  if (!open) return null;

  async function handleFile(f) {
    if (!f) return;
    if (!/\.(xlsx|xls)$/i.test(f.name)) {
      toast.error('Format file harus .xlsx atau .xls');
      return;
    }
    setFile(f);
    setPreview(null);
    setResult(null);
    setLoading(true);
    try {
      const fd = new FormData();
      fd.append('file', f);
      fd.append('mode', 'preview');
      const r = await api('/api/customers/import', { method: 'POST', formData: fd });
      setPreview(r);
    } catch (e) {
      toast.error(e.message);
      setFile(null);
    } finally {
      setLoading(false);
    }
  }

  async function handleImport() {
    if (!file || !preview) return;
    const fd = new FormData();
    fd.append('file', file);
    fd.append('mode', 'commit');
    fd.append('updateExisting', updateExisting ? '1' : '0');
    setImporting(true);
    try {
      const r = await api('/api/customers/import', { method: 'POST', formData: fd });
      setResult(r);
      toast.success(
        `Import selesai: ${r.createdCount} customer baru, ${r.updatedCount} data diperbarui, ${r.skippedCount} dilewati, ${r.failedCount} gagal.`
      );
      onImported && onImported();
    } catch (e) {
      toast.error(e.message);
    } finally {
      setImporting(false);
    }
  }

  const statusBadge = (s) =>
    s === 'new' ? <Badge color="green">Baru</Badge> : s === 'duplicate' ? <Badge color="orange">Duplikat</Badge> : <Badge color="red">Gagal</Badge>;

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4">
      <div className="flex max-h-[85vh] w-full max-w-3xl flex-col rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <div>
            <h3 className="font-semibold text-gray-800">Import Database Customer</h3>
            <p className="text-xs text-gray-400">File Excel (.xlsx / .xls) dengan kolom: No, Nama Customer, Alamat Customer, No. Telepon</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
        </div>

        <div className="flex-1 overflow-y-auto p-5">
          {/* Pilih file */}
          <div className="flex flex-wrap items-center gap-3">
            <label className="flex cursor-pointer items-center gap-2 rounded-lg border-2 border-dashed border-primary-300 bg-primary-50 px-4 py-3 text-sm font-medium text-primary-700 hover:bg-primary-100">
              <FileUp size={18} />
              {file ? file.name : 'Pilih File Excel...'}
              <input type="file" accept=".xlsx,.xls" className="hidden" onChange={(e) => handleFile(e.target.files?.[0])} />
            </label>
            {loading && <Loader2 size={16} className="animate-spin text-gray-400" />}
          </div>

          {/* Preview */}
          {preview && !result && (
            <div className="mt-4">
              <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
                <div className="rounded-lg bg-gray-50 p-3 text-center">
                  <p className="text-lg font-bold text-gray-700">{preview.total}</p>
                  <p className="text-xs text-gray-400">Total Baris</p>
                </div>
                <div className="rounded-lg bg-green-50 p-3 text-center">
                  <p className="text-lg font-bold text-green-700">{preview.newCount}</p>
                  <p className="text-xs text-green-600">Customer Baru</p>
                </div>
                <div className="rounded-lg bg-orange-50 p-3 text-center">
                  <p className="text-lg font-bold text-primary-700">{preview.duplicateCount}</p>
                  <p className="text-xs text-primary-600">Sudah Ada / Duplikat</p>
                </div>
                <div className="rounded-lg bg-red-50 p-3 text-center">
                  <p className="text-lg font-bold text-red-700">{preview.invalidCount}</p>
                  <p className="text-xs text-red-600">Data Gagal</p>
                </div>
              </div>

              {preview.duplicateCount > 0 && (
                <div className="mt-4 rounded-lg border border-orange-200 bg-orange-50 p-3 text-sm">
                  <p className="font-medium text-primary-700">Data duplikat terdeteksi</p>
                  <label className="mt-2 flex cursor-pointer items-start gap-2">
                    <input
                      type="checkbox"
                      className="mt-0.5 accent-primary-500"
                      checked={updateExisting}
                      onChange={(e) => setUpdateExisting(e.target.checked)}
                    />
                    <span className="text-gray-600">
                      Perbarui alamat &amp; no. telepon customer lama dengan data dari file Excel.
                      <span className="block text-xs text-gray-400">
                        Jika tidak dipilih, data duplikat akan dilewati (data lama tetap).
                      </span>
                    </span>
                  </label>
                </div>
              )}

              <div className="mt-4 max-h-64 overflow-y-auto rounded-lg border border-gray-100">
                <table className="w-full text-xs">
                  <thead className="sticky top-0 bg-gray-50">
                    <tr className="text-left text-gray-400">
                      <th className="px-3 py-2 font-medium">No</th>
                      <th className="px-3 py-2 font-medium">Nama Customer</th>
                      <th className="px-3 py-2 font-medium">Alamat</th>
                      <th className="px-3 py-2 font-medium">No. Telepon</th>
                      <th className="px-3 py-2 font-medium">Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {preview.rows.map((r) => (
                      <tr key={r.no} className="border-t border-gray-50">
                        <td className="px-3 py-1.5 text-gray-400">{r.no}</td>
                        <td className="px-3 py-1.5 font-medium text-gray-700">{r.name || <i className="text-gray-300">(kosong)</i>}</td>
                        <td className="max-w-[220px] truncate px-3 py-1.5 text-gray-500">{r.address}</td>
                        <td className="whitespace-nowrap px-3 py-1.5 text-gray-500">{r.phone || <i className="text-gray-300">-</i>}</td>
                        <td className="px-3 py-1.5">
                          {statusBadge(r.status)}
                          {r.reason && <span className="ml-1 text-gray-400">{r.reason}</span>}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
                {preview.total > preview.rows.length && (
                  <p className="px-3 py-2 text-xs text-gray-400">
                    Menampilkan {preview.rows.length} dari {preview.total} baris.
                  </p>
                )}
              </div>
            </div>
          )}

          {/* Hasil import */}
          {result && (
            <div className="mt-4 space-y-2 rounded-lg border border-green-200 bg-green-50 p-4 text-sm">
              <p className="flex items-center gap-2 font-semibold text-green-700">
                <CheckCircle2 size={16} /> Import selesai
              </p>
              <ul className="ml-6 list-disc text-gray-600">
                <li>{result.createdCount} customer baru ditambahkan</li>
                <li>{result.updatedCount} data customer lama diperbarui (alamat/no. telepon)</li>
                <li>{result.skippedCount} data duplikat dilewati</li>
                <li>{result.failedCount} data gagal</li>
              </ul>
            </div>
          )}
        </div>

        <div className="flex justify-end gap-2 border-t border-gray-100 px-5 py-4">
          <Button variant="secondary" onClick={onClose}>Tutup</Button>
          <Button onClick={handleImport} disabled={!preview || result || importing} loading={importing}>
            <Upload size={15} /> Mulai Import
          </Button>
        </div>
      </div>
    </div>
  );
}
