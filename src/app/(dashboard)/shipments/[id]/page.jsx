'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { ArrowLeft, Pencil, Trash2, Printer, Tag } from 'lucide-react';
import { api } from '@/lib/client';
import { formatDate, formatDateTime } from '@/lib/format';
import { courierLabel, itemTypeLabel } from '@/lib/utils';
import { Button, Card, PageHeader, Spinner, Badge } from '@/components/ui';
import { useToast, useConfirm } from '@/components/providers';
import { useUser } from '@/components/shell';

export default function ShipmentDetailPage() {
  const params = useParams();
  const router = useRouter();
  const user = useUser();
  const toast = useToast();
  const confirm = useConfirm();
  const isAdmin = user?.role === 'ADMIN';

  const [shipment, setShipment] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/api/shipments/${params.id}`)
      .then((r) => setShipment(r.shipment))
      .catch((e) => setError(e.message));
  }, [params.id]);

  if (error) return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-600">{error}</p>;
  if (!shipment) return <Spinner />;

  async function handleDelete() {
    const ok = await confirm({
      title: 'Hapus Pengiriman',
      message: `Yakin ingin menghapus pengiriman ${shipment.transactionNumber}? Tindakan ini tidak dapat dibatalkan.`,
      confirmText: 'Ya, Hapus',
      danger: true,
      action: async () => {
        try {
          await api(`/api/shipments/${shipment.id}`, { method: 'DELETE' });
          toast.success(`Pengiriman ${shipment.transactionNumber} dihapus.`);
          router.push('/shipments');
        } catch (e) {
          toast.error(e.message);
          throw e;
        }
      },
    });
  }

  const rows = [
    ['Nomor Transaksi', shipment.transactionNumber],
    ['Tanggal Pengiriman', formatDate(shipment.shipmentDate)],
    ['Nama Pengirim', shipment.user.fullName],
    ['Customer', shipment.customerNameSnapshot],
    ['Alamat Tujuan', shipment.addressSnapshot],
    ['No. Telepon', shipment.phoneSnapshot || '-'],
    ['Ekspedisi', courierLabel(shipment.courier, shipment.courierService)],
    shipment.courier === 'FADIL' ? ['No. Resi', shipment.fadilResiNumber] : null,
    ['Nama Penerima', shipment.recipientName],
    ['Jenis Barang', itemTypeLabel(shipment.itemType, shipment.itemTypeOther)],
    ['Dibuat', formatDateTime(shipment.createdAt)],
    ['Terakhir Diubah', formatDateTime(shipment.updatedAt)],
  ].filter(Boolean);

  return (
    <div>
      <PageHeader
        title="Detail Pengiriman"
        description="Informasi lengkap transaksi pengiriman sampel."
        actions={
          <>
            <Link href="/shipments">
              <Button variant="secondary"><ArrowLeft size={15} /> Kembali</Button>
            </Link>
            <Link href={`/shipments/${shipment.id}/print`}>
              <Button variant="secondary"><Printer size={15} /> Cetak Bukti</Button>
            </Link>
            <Link href={`/shipments/${shipment.id}/label`}>
              <Button variant="secondary"><Tag size={15} /> Cetak Label</Button>
            </Link>
            {isAdmin && (
              <>
                <Link href={`/shipments/${shipment.id}/edit`}>
                  <Button><Pencil size={15} /> Edit</Button>
                </Link>
                <Button variant="danger" onClick={handleDelete}><Trash2 size={15} /> Hapus</Button>
              </>
            )}
          </>
        }
      />

      <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
        <Card className="p-5 lg:col-span-2">
          <table className="w-full text-sm">
            <tbody>
              {rows.map(([k, v], i) => (
                <tr key={i} className="border-b border-gray-50 last:border-0">
                  <td className="w-48 py-2.5 align-top text-gray-500">{k}</td>
                  <td className="py-2.5 font-medium text-gray-800">{v}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>

        <Card className="p-5">
          <h3 className="mb-3 font-semibold text-gray-800">Barang Sampel ({shipment.items.length})</h3>
          <ol className="space-y-2">
            {shipment.items.map((it, i) => (
              <li key={it.id} className="flex items-start gap-2 rounded-lg bg-gray-50 px-3 py-2 text-sm">
                <span className="font-semibold text-primary-600">{i + 1}.</span>
                <span className="text-gray-700">{it.itemName}</span>
              </li>
            ))}
          </ol>
        </Card>
      </div>
    </div>
  );
}
