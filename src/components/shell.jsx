'use client';

import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { createContext, useContext, useState } from 'react';
import {
  LayoutDashboard,
  Package,
  Users,
  BarChart3,
  UserCog,
  History,
  DatabaseBackup,
  LogOut,
  Menu,
  X,
} from 'lucide-react';
import { api } from '@/lib/client';
import { Badge } from './ui';

const UserCtx = createContext(null);
export const useUser = () => useContext(UserCtx);

const MENU = [
  { href: '/dashboard', label: 'Dashboard', icon: LayoutDashboard, roles: ['ADMIN', 'USER'] },
  { href: '/shipments', label: 'Data Pengiriman', icon: Package, roles: ['ADMIN', 'USER'] },
  { href: '/customers', label: 'Master Customer', icon: Users, roles: ['ADMIN', 'USER'] },
  { href: '/reports', label: 'Laporan', icon: BarChart3, roles: ['ADMIN'] },
  { href: '/users', label: 'Manajemen User', icon: UserCog, roles: ['ADMIN'] },
  { href: '/activity-logs', label: 'Activity Log', icon: History, roles: ['ADMIN'] },
  { href: '/backup', label: 'Backup & Restore', icon: DatabaseBackup, roles: ['ADMIN'] },
];

export default function Shell({ user, children }) {
  return (
    <UserCtx.Provider value={user}>
      <div className="min-h-screen">
        <Sidebar user={user} />
        <div className="lg:pl-64 print-full">
          <TopBar user={user} />
          <main className="p-4 lg:p-6">{children}</main>
        </div>
      </div>
    </UserCtx.Provider>
  );
}

function Sidebar({ user }) {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const items = MENU.filter((m) => m.roles.includes(user.role));

  const nav = (
    <div className="flex h-full flex-col">
      <div className="border-b border-white/10 px-5 py-4">
        <img src="/logo-bnb.png" alt="Logo B&B" className="h-9 w-auto" />
        <p className="mt-2.5 truncate text-sm font-bold text-white">B&B SAMPLE DELIVERY</p>
        <p className="text-[11px] text-white/60">Sistem Pengiriman Sampel</p>
      </div>
      <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4">
        {items.map((m) => {
          const active = pathname === m.href || pathname.startsWith(m.href + '/');
          const Icon = m.icon;
          return (
            <Link
              key={m.href}
              href={m.href}
              onClick={() => setOpen(false)}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors ${
                active ? 'bg-primary-500 text-white shadow-sm' : 'text-white/70 hover:bg-white/10 hover:text-white'
              }`}
            >
              <Icon size={18} />
              {m.label}
            </Link>
          );
        })}
      </nav>
      <div className="border-t border-white/10 px-4 py-3 text-white/60 text-xs">© {new Date().getFullYear()} B&B</div>
    </div>
  );

  return (
    <>
      {/* Sidebar desktop */}
      <aside className="fixed inset-y-0 left-0 z-40 hidden w-64 bg-gray-900 lg:block no-print">{nav}</aside>

      {/* Sidebar mobile */}
      {open && (
        <div className="fixed inset-0 z-50 lg:hidden no-print">
          <div className="absolute inset-0 bg-black/50" onClick={() => setOpen(false)} />
          <aside className="absolute inset-y-0 left-0 w-64 bg-gray-900">{nav}</aside>
        </div>
      )}

      <button
        onClick={() => setOpen(!open)}
        className="fixed left-4 top-3.5 z-30 rounded-lg bg-gray-900 p-2 text-white lg:hidden no-print"
        aria-label="Menu"
      >
        {open ? <X size={18} /> : <Menu size={18} />}
      </button>
    </>
  );
}

function TopBar({ user }) {
  async function handleLogout() {
    try {
      await api('/api/auth/logout', { method: 'POST' });
    } catch {
      /* abaikan */
    }
    // Navigasi penuh: bersihkan Router Cache agar sesi user berikutnya tampil segar
    window.location.replace('/login');
  }

  return (
    <header className="sticky top-0 z-20 flex items-center justify-end gap-3 border-b border-gray-200 bg-white/90 px-4 py-3 backdrop-blur lg:px-6 no-print">
      <div className="flex items-center gap-3">
        <div className="text-right">
          <p className="text-sm font-semibold text-gray-800">{user.fullName}</p>
          <p className="text-xs text-gray-400">{user.username}</p>
        </div>
        <Badge color={user.role === 'ADMIN' ? 'orange' : 'blue'}>{user.role === 'ADMIN' ? 'Admin' : 'User'}</Badge>
        <button
          onClick={handleLogout}
          className="flex items-center gap-1.5 rounded-lg border border-gray-200 px-3 py-1.5 text-sm text-gray-600 hover:bg-gray-50 hover:text-red-600"
          title="Keluar"
        >
          <LogOut size={15} />
          <span className="hidden sm:inline">Keluar</span>
        </button>
      </div>
    </header>
  );
}
