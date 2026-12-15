'use client';

import { useCallback, useEffect, useState } from 'react';
import { Plus, Pencil, Trash2, KeyRound, Power, X } from 'lucide-react';
import { api } from '@/lib/client';
import { formatDateTime } from '@/lib/format';
import { Button, Card, Field, Input, PageHeader, Select, Spinner, Badge, EmptyState } from '@/components/ui';
import { useToast, useConfirm } from '@/components/providers';
import { useUser } from '@/components/shell';

export default function UsersPage() {
  const me = useUser();
  const toast = useToast();
  const confirm = useConfirm();

  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [modal, setModal] = useState(null); // {mode:'create'|'edit', user}
  const [resetModal, setResetModal] = useState(null); // user

  const load = useCallback(() => {
    setLoading(true);
    api('/api/users')
      .then(setData)
      .catch((e) => toast.error(e.message))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  if (me?.role !== 'ADMIN') {
    return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-600">Akses ditolak. Menu manajemen user khusus Admin.</p>;
  }

  async function handleToggleActive(u) {
    const deactivating = u.isActive;
    const ok = await confirm({
      title: deactivating ? 'Nonaktifkan Akun' : 'Aktifkan Akun',
      message: deactivating
        ? `Akun "${u.username}" tidak akan dapat login sampai diaktifkan kembali. Lanjutkan?`
        : `Aktifkan kembali akun "${u.username}"?`,
      confirmText: deactivating ? 'Ya, Nonaktifkan' : 'Ya, Aktifkan',
      danger: deactivating,
      action: async () => {
        try {
          await api(`/api/users/${u.id}`, { method: 'PUT', body: { isActive: !u.isActive } });
          toast.success(deactivating ? 'Akun dinonaktifkan.' : 'Akun diaktifkan.');
          load();
        } catch (e) {
          toast.error(e.message);
          throw e;
        }
      },
    });
  }

  async function handleDelete(u) {
    await confirm({
      title: 'Hapus User',
      message: `Yakin ingin menghapus user "${u.username}"? Jika user memiliki riwayat pengiriman, gunakan nonaktifkan akun saja.`,
      confirmText: 'Ya, Hapus',
      danger: true,
      action: async () => {
        try {
          await api(`/api/users/${u.id}`, { method: 'DELETE' });
          toast.success(`User "${u.username}" dihapus.`);
          load();
        } catch (e) {
          toast.error(e.message);
          throw e;
        }
      },
    });
  }

  const rows = data?.data || [];

  return (
    <div>
      <PageHeader
        title="Manajemen User"
        description="Kelola akun User dan Admin. User tidak dapat membuat akun sendiri."
        actions={
          <Button onClick={() => setModal({ mode: 'create' })}>
            <Plus size={15} /> Tambah User
          </Button>
        }
      />

      <Card>
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-sm">
            <thead>
              <tr className="border-b border-gray-100 text-left text-xs uppercase tracking-wide text-gray-400">
                <th className="px-4 py-3 font-medium">Nama Lengkap</th>
                <th className="px-4 py-3 font-medium">Username</th>
                <th className="px-4 py-3 font-medium">Role</th>
                <th className="px-4 py-3 font-medium">Status</th>
                <th className="px-4 py-3 font-medium">Pengiriman</th>
                <th className="px-4 py-3 font-medium">Dibuat</th>
                <th className="px-4 py-3 text-center font-medium">Opsi</th>
              </tr>
            </thead>
            <tbody>
              {loading && <tr><td colSpan={7} className="py-10 text-center text-sm text-gray-400">Memuat data...</td></tr>}
              {!loading && rows.length === 0 && <tr><td colSpan={7}><EmptyState /></td></tr>}
              {!loading &&
                rows.map((u) => (
                  <tr key={u.id} className="border-b border-gray-50 hover:bg-gray-50">
                    <td className="px-4 py-3 font-medium text-gray-800">
                      {u.fullName}
                      {me.id === u.id && <Badge color="blue">Anda</Badge>}
                    </td>
                    <td className="px-4 py-3 font-mono text-xs text-gray-600">{u.username}</td>
                    <td className="px-4 py-3">
                      <Badge color={u.role === 'ADMIN' ? 'orange' : 'gray'}>{u.role === 'ADMIN' ? 'Admin' : 'User'}</Badge>
                    </td>
                    <td className="px-4 py-3">
                      <Badge color={u.isActive ? 'green' : 'red'}>{u.isActive ? 'Aktif' : 'Nonaktif'}</Badge>
                    </td>
                    <td className="px-4 py-3 text-gray-600">{u._count.shipments}x</td>
                    <td className="px-4 py-3 text-xs text-gray-400">{formatDateTime(u.createdAt)}</td>
                    <td className="px-4 py-3">
                      <div className="flex justify-center gap-1">
                        <Button variant="ghost" size="xs" title="Edit" onClick={() => setModal({ mode: 'edit', user: u })}>
                          <Pencil size={14} />
                        </Button>
                        <Button variant="ghost" size="xs" title="Reset password" onClick={() => setResetModal(u)}>
                          <KeyRound size={14} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="xs"
                          title={u.isActive ? 'Nonaktifkan' : 'Aktifkan'}
                          onClick={() => handleToggleActive(u)}
                          className={u.isActive ? 'text-amber-500 hover:bg-amber-50' : 'text-green-600 hover:bg-green-50'}
                        >
                          <Power size={14} />
                        </Button>
                        <Button
                          variant="ghost"
                          size="xs"
                          className="text-red-500 hover:bg-red-50"
                          title="Hapus"
                          onClick={() => handleDelete(u)}
                          disabled={me.id === u.id}
                        >
                          <Trash2 size={14} />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
            </tbody>
          </table>
        </div>
      </Card>

      {modal && <UserModal open modal={modal} onClose={() => setModal(null)} onSaved={() => { setModal(null); load(); }} />}
      {resetModal && (
        <ResetPasswordModal user={resetModal} onClose={() => setResetModal(null)} onSaved={() => { setResetModal(null); load(); }} />
      )}
    </div>
  );
}

function UserModal({ open, modal, onClose, onSaved }) {
  const toast = useToast();
  const isEdit = modal.mode === 'edit';
  const [fullName, setFullName] = useState(modal.user?.fullName || '');
  const [username, setUsername] = useState(modal.user?.username || '');
  const [role, setRole] = useState(modal.user?.role || 'USER');
  const [isActive, setIsActive] = useState(modal.user?.isActive ?? true);
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  if (!open) return null;

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      if (isEdit) {
        await api(`/api/users/${modal.user.id}`, { method: 'PUT', body: { fullName, username, role, isActive } });
        toast.success('Data user berhasil diperbarui.');
      } else {
        await api('/api/users', { method: 'POST', body: { fullName, username, password, role, isActive } });
        toast.success(`User "${username}" berhasil dibuat.`);
      }
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <h3 className="font-semibold text-gray-800">{isEdit ? 'Edit User' : 'Tambah User'}</h3>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <Field label="Nama Lengkap" required>
            <Input value={fullName} onChange={(e) => setFullName(e.target.value)} placeholder="Contoh: Budi Santoso" maxLength={100} />
          </Field>
          <Field label="Username" required hint="Huruf kecil, angka, titik, garis bawah, strip (3-30 karakter).">
            <Input value={username} onChange={(e) => setUsername(e.target.value)} placeholder="budi" maxLength={30} />
          </Field>
          {!isEdit && (
            <Field label="Password" required hint="Minimal 6 karakter.">
              <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password awal" />
            </Field>
          )}
          <Field label="Role" required>
            <Select value={role} onChange={(e) => setRole(e.target.value)}>
              <option value="USER">User</option>
              <option value="ADMIN">Admin</option>
            </Select>
          </Field>
          <label className="flex cursor-pointer items-center gap-2 text-sm text-gray-600">
            <input type="checkbox" className="accent-primary-500" checked={isActive} onChange={(e) => setIsActive(e.target.checked)} />
            Akun aktif (dapat login)
          </label>
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>Batal</Button>
            <Button type="submit" loading={saving}>{isEdit ? 'Simpan Perubahan' : 'Buat User'}</Button>
          </div>
        </form>
      </div>
    </div>
  );
}

function ResetPasswordModal({ user, onClose, onSaved }) {
  const toast = useToast();
  const [password, setPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    setSaving(true);
    try {
      await api(`/api/users/${user.id}`, { method: 'PUT', body: { password } });
      toast.success(`Password user "${user.username}" berhasil direset.`);
      onSaved();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="fixed inset-0 z-[90] flex items-center justify-center bg-black/40 p-4">
      <div className="w-full max-w-md rounded-xl bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-gray-100 px-5 py-4">
          <div>
            <h3 className="font-semibold text-gray-800">Reset Password</h3>
            <p className="text-xs text-gray-400">User: {user.username} ({user.fullName})</p>
          </div>
          <button onClick={onClose} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4 p-5">
          <Field label="Password Baru" required hint="Minimal 6 karakter.">
            <Input type="password" value={password} onChange={(e) => setPassword(e.target.value)} placeholder="Password baru" autoFocus />
          </Field>
          {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
          <div className="flex justify-end gap-2 pt-1">
            <Button type="button" variant="secondary" onClick={onClose} disabled={saving}>Batal</Button>
            <Button type="submit" loading={saving}>Reset Password</Button>
          </div>
        </form>
      </div>
    </div>
  );
}
