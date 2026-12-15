'use client';

import { useEffect, useState } from 'react';
import { X, Building2 } from 'lucide-react';
import { api } from '@/lib/client';
import { Button, Field, Input, Textarea } from './ui';
import { useToast } from './providers';

/**
 * Modal tambah/edit customer.
 * mode 'create' | 'edit'
 * onSaved(customer) dipanggil setelah sukses.
 * canEditName: Admin boleh ubah nama, User hanya alamat.
 */
export default function CustomerFormModal({ open, onClose, onSaved, mode = 'create', customer = null, canEditName = false, prefillName = '' }) {
  const toast = useToast();
  const [name, setName] = useState('');
  const [address, setAddress] = useState('');
  const [phone, setPhone] = useState('');
  const [saving, setSaving] = useState(false);
  const [duplicate, setDuplicate] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    if (open) {
      setName(customer?.customerName || prefillName || '');
      setAddress(customer?.address || '');
      setPhone(customer?.phoneNumber || '');
      setDuplicate(null);
      setError('');
    }
  }, [open, customer, prefillName]);

  if (!open) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setDuplicate(null);
    if (!name.trim() && mode === 'create') {
      setError('Nama customer wajib diisi.');
      return;
    }
    setSaving(true);
    try {
      let res;
      if (mode === 'create') {
        res = await api('/api/customers', { method: 'POST', body: { customerName: name, address, phoneNumber: phone } });
        toast.success(`Customer "${res.customer.customerName}" berhasil ditambahkan.`);
        onSaved && onSaved(res.customer);
      } else {
        res = await api(`/api/customers/${customer.id}`, {
          method: 'PUT',
          body: { customerName: canEditName ? name : customer.customerName, address, phoneNumber: phone },
        });
        if (res.unchanged) {
          toast.info('Tidak ada perubahan data.');
        } else {
          toast.success('Data customer berhasil diperbarui.');
        }
        onSaved && onSaved(res.customer);
      }
      onClose();
    } catch (err) {
      if (err.status === 409 && err.data?.existing) {
        setDuplicate(err.data.existing);
      } else {
        setError(err.message);
      }
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-lg rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <h3 className="font-semibold text-gray-800">
            {mode === 'create' ? 'Tambah Customer Baru' : 'Edit Customer'}
          </h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600">
            <X size={18} />
          </button>
        </div>

        {duplicate ? (
          <div className="p-5">
            <div className="rounded-lg border border-orange-200 bg-orange-50 p-4">
              <p className="text-sm font-medium text-primary-700">Customer sudah terdaftar</p>
              <div className="mt-2 flex items-start gap-2 rounded-md bg-white p-3">
                <Building2 size={16} className="mt-0.5 shrink-0 text-gray-400" />
                <div className="min-w-0">
                  <p className="text-sm font-semibold text-gray-800">{duplicate.customerName}</p>
                  <p className="text-xs text-gray-500">{duplicate.address || '(alamat belum diisi)'}</p>
                  {duplicate.phoneNumber && <p className="text-xs text-gray-500">Telp: {duplicate.phoneNumber}</p>}
                </div>
              </div>
              <p className="mt-2 text-xs text-gray-500">
                Gunakan data yang sudah ada agar tidak terjadi duplikasi.
              </p>
            </div>
            <div className="mt-4 flex justify-end gap-2">
              <Button variant="secondary" onClick={onClose}>
                Tutup
              </Button>
              <Button
                onClick={() => {
                  onSaved && onSaved(duplicate);
                  onClose();
                }}
              >
                Gunakan Customer Ini
              </Button>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4 p-5">
            <Field label="Nama Customer" required={mode === 'create'} hint={mode === 'edit' && !canEditName ? 'Nama customer hanya dapat diubah oleh Admin.' : undefined} error={error && !name.trim() && mode === 'create' ? error : undefined}>
              <Input
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Contoh: PT ABC Indonesia"
                disabled={mode === 'edit' && !canEditName}
                maxLength={200}
              />
            </Field>
            <Field label="No. Telepon Customer" hint="Nomor telepon perusahaan/PIC customer (boleh dikosongkan).">
              <Input
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="Contoh: 0812-3456-7890 / (021) 555-1234"
                maxLength={100}
              />
            </Field>
            <Field label="Alamat Customer" hint="Alamat boleh dikosongkan saat customer baru dibuat.">
              <Textarea
                value={address}
                onChange={(e) => setAddress(e.target.value)}
                placeholder="Contoh: Jl. Industri Raya No. 10, Jakarta"
                maxLength={500}
              />
            </Field>
            {error && name.trim() && <p className="text-xs text-red-500">{error}</p>}
            <div className="flex justify-end gap-2 pt-1">
              <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>
                Batal
              </Button>
              <Button type="submit" loading={saving}>
                {mode === 'create' ? 'Simpan Customer' : 'Simpan Perubahan'}
              </Button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
