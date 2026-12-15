import { prisma } from './prisma';

export const ACT = {
  LOGIN: 'LOGIN',
  LOGIN_FAILED: 'LOGIN_FAILED',
  LOGOUT: 'LOGOUT',
  CUSTOMER_CREATE: 'CUSTOMER_CREATE',
  CUSTOMER_UPDATE: 'CUSTOMER_UPDATE',
  CUSTOMER_ADDRESS_MASTER: 'CUSTOMER_ADDRESS_MASTER', // perubahan alamat master customer
  CUSTOMER_ADDRESS_TX: 'CUSTOMER_ADDRESS_TX', // alamat khusus transaksi (master tidak berubah)
  CUSTOMER_PHONE_MASTER: 'CUSTOMER_PHONE_MASTER', // perubahan nomor telepon master customer
  CUSTOMER_PHONE_TX: 'CUSTOMER_PHONE_TX', // nomor telepon khusus transaksi (master tidak berubah)
  CUSTOMER_ARCHIVE: 'CUSTOMER_ARCHIVE',
  CUSTOMER_RESTORE: 'CUSTOMER_RESTORE',
  CUSTOMER_IMPORT: 'CUSTOMER_IMPORT',
  SHIPMENT_CREATE: 'SHIPMENT_CREATE',
  SHIPMENT_UPDATE: 'SHIPMENT_UPDATE',
  SHIPMENT_DELETE: 'SHIPMENT_DELETE',
  USER_CREATE: 'USER_CREATE',
  USER_UPDATE: 'USER_UPDATE',
  USER_DELETE: 'USER_DELETE',
  USER_PASSWORD_RESET: 'USER_PASSWORD_RESET',
  BACKUP_CREATE: 'BACKUP_CREATE',
  BACKUP_RESTORE: 'BACKUP_RESTORE',
};

export const ACTIVITY_TYPE_LABELS = {
  LOGIN: 'Login',
  LOGIN_FAILED: 'Login Gagal',
  LOGOUT: 'Logout',
  CUSTOMER_CREATE: 'Tambah Customer',
  CUSTOMER_UPDATE: 'Edit Customer',
  CUSTOMER_ADDRESS_MASTER: 'Ubah Alamat Master',
  CUSTOMER_ADDRESS_TX: 'Alamat Transaksi',
  CUSTOMER_PHONE_MASTER: 'Ubah Telepon Master',
  CUSTOMER_PHONE_TX: 'Telepon Transaksi',
  CUSTOMER_ARCHIVE: 'Hapus Customer (Arsip)',
  CUSTOMER_RESTORE: 'Pulihkan Customer',
  CUSTOMER_IMPORT: 'Import Customer',
  SHIPMENT_CREATE: 'Tambah Pengiriman',
  SHIPMENT_UPDATE: 'Edit Pengiriman',
  SHIPMENT_DELETE: 'Hapus Pengiriman',
  USER_CREATE: 'Tambah User',
  USER_UPDATE: 'Edit User',
  USER_DELETE: 'Hapus User',
  USER_PASSWORD_RESET: 'Reset Password',
  BACKUP_CREATE: 'Buat Backup',
  BACKUP_RESTORE: 'Restore Database',
};

// Mencatat aktivitas. Tidak pernah melempar error agar operasi utama tidak gagal.
export async function logActivity(userId, activityType, description, oldValue = null, newValue = null) {
  try {
    await prisma.activityLog.create({
      data: {
        userId: userId ?? null,
        activityType,
        description: String(description ?? ''),
        oldValue: oldValue == null ? null : String(oldValue),
        newValue: newValue == null ? null : String(newValue),
      },
    });
  } catch (e) {
    console.error('logActivity failed:', e);
  }
}
