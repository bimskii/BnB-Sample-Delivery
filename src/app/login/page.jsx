'use client';

import { useEffect, useState } from 'react';
import { Package, Lock, User, Loader2 } from 'lucide-react';
import { api } from '@/lib/client';
import { Button, Input, Label } from '@/components/ui';

export default function LoginPage() {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [checking, setChecking] = useState(true);

  useEffect(() => {
    // Jika masih login, langsung ke dashboard.
    // Memakai navigasi penuh (bukan router) agar layout server dirender ulang
    // dengan sesi terbaru — menghindari cache user lama di Router Cache Next.js.
    api('/api/auth/me')
      .then(() => window.location.replace('/dashboard'))
      .catch(() => {})
      .finally(() => setChecking(false));
  }, []);

  async function handleSubmit(e) {
    e.preventDefault();
    setError('');
    if (!username.trim() || !password) {
      setError('Username dan password wajib diisi.');
      return;
    }
    setLoading(true);
    try {
      await api('/api/auth/login', { method: 'POST', body: { username, password } });
      // Navigasi penuh: pastikan dashboard dirender dengan sesi user yang baru login
      window.location.replace('/dashboard');
    } catch (err) {
      setError(err.message);
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center bg-gradient-to-br from-primary-400 via-primary-500 to-primary-700 p-4">
      <div className="grid w-full max-w-4xl overflow-hidden rounded-2xl bg-white shadow-2xl lg:grid-cols-2">
        {/* Panel brand */}
        <div className="hidden flex-col justify-between bg-gradient-to-br from-primary-500 to-primary-700 p-10 text-white lg:flex">
          <div>
            <div className="inline-flex items-center rounded-xl bg-white px-4 py-3 shadow-lg">
              <img src="/logo-bnb.png" alt="Logo B&B" className="h-10 w-auto" />
            </div>
            <h1 className="mt-6 text-3xl font-black leading-tight">B&B SAMPLE DELIVERY</h1>
            <p className="mt-2 text-white/80">Sistem Pencatatan Pengiriman Sampel</p>
          </div>
          <ul className="space-y-3 text-sm text-white/90">
            <li className="flex items-center gap-2">✓ Pencatatan pengiriman TIKI & Artasindo</li>
            <li className="flex items-center gap-2">✓ Database customer dengan pencarian cepat</li>
            <li className="flex items-center gap-2">✓ Laporan, export Excel & cetak laporan</li>
            <li className="flex items-center gap-2">✓ Activity log & manajemen pengguna</li>
          </ul>
          <p className="text-xs text-white/60">© {new Date().getFullYear()} B&B. Semua hak dilindungi.</p>
        </div>

        {/* Form login */}
        <div className="flex flex-col justify-center p-8 lg:p-12">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="inline-flex items-center rounded-xl bg-white px-3 py-2 shadow-sm">
              <img src="/logo-bnb.png" alt="Logo B&B" className="h-8 w-auto" />
            </div>
            <div>
              <p className="font-bold text-gray-800">B&B SAMPLE DELIVERY</p>
              <p className="text-xs text-gray-400">Sistem Pencatatan Pengiriman Sampel</p>
            </div>
          </div>

          <h2 className="text-2xl font-bold text-gray-800">Selamat Datang</h2>
          <p className="mt-1 text-sm text-gray-500">Silakan login untuk melanjutkan.</p>

          {checking ? (
            <div className="mt-8 flex items-center gap-2 text-gray-400">
              <Loader2 size={16} className="animate-spin" /> Memeriksa sesi...
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-8 space-y-4">
              <div>
                <Label>Username</Label>
                <div className="relative">
                  <User size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <Input
                    className="pl-9"
                    value={username}
                    onChange={(e) => setUsername(e.target.value)}
                    placeholder="Username Anda"
                    autoComplete="username"
                    autoFocus
                  />
                </div>
              </div>
              <div>
                <Label>Password</Label>
                <div className="relative">
                  <Lock size={15} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                  <Input
                    className="pl-9"
                    type="password"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Password Anda"
                    autoComplete="current-password"
                  />
                </div>
              </div>
              {error && <p className="rounded-lg bg-red-50 px-3 py-2 text-sm text-red-600">{error}</p>}
              <Button type="submit" size="lg" loading={loading} className="w-full">
                <Package size={16} />
                Masuk
              </Button>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
