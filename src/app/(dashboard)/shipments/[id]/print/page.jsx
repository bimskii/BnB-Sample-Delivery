'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Printer, Tag } from 'lucide-react';
import { api } from '@/lib/client';
import { formatDate } from '@/lib/format';
import { courierLabel, itemTypeLabel } from '@/lib/utils';
import { Button, Spinner } from '@/components/ui';

// Halaman cetak bukti pengiriman (dapat diakses Admin & User)
export default function PrintProofPage() {
  const params = useParams();
  const [shipment, setShipment] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/api/shipments/${params.id}`)
      .then((r) => {
        setShipment(r.shipment);
        setTimeout(() => window.print(), 400);
      })
      .catch((e) => setError(e.message));
  }, [params.id]);

  if (error) return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-600">{error}</p>;
  if (!shipment) return <Spinner />;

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
  ].filter(Boolean);

  return (
    <div className="mx-auto max-w-3xl">
      <style>{`
        @media print {
          @page { size: A4; margin: 15mm; }
        }
      `}</style>
      <div className="mb-4 flex justify-between no-print">
        <Link href={`/shipments/${shipment.id}`}>
          <Button variant="secondary"><ArrowLeft size={15} /> Kembali</Button>
        </Link>
        <div className="flex gap-2">
          <Link href={`/shipments/${shipment.id}/label`}>
            <Button variant="secondary"><Tag size={15} /> Cetak Label</Button>
          </Link>
          <Button onClick={() => window.print()}><Printer size={15} /> Cetak</Button>
        </div>
      </div>

      <div className="rounded-xl border border-gray-200 bg-white p-8 shadow-card print:border-0 print:shadow-none">
        <div className="flex items-center justify-between border-b-2 border-primary-500 pb-4">
          <div className="flex items-center gap-3">
            <div className="flex h-12 w-12 items-center justify-center rounded-lg bg-primary-500 text-sm font-black text-white">
              B&B
            </div>
            <div>
              <h1 className="text-lg font-black text-gray-800">B&B SAMPLE DELIVERY</h1>
              <p className="text-xs text-gray-500">Bukti Pengiriman Sampel</p>
            </div>
          </div>
          <p className="font-mono text-sm font-semibold text-primary-700">{shipment.transactionNumber}</p>
        </div>

        <table className="mt-6 w-full text-sm">
          <tbody>
            {rows.map(([k, v], i) => (
              <tr key={i} className="border-b border-gray-100">
                <td className="w-52 py-2.5 align-top text-gray-500">{k}</td>
                <td className="py-2.5 font-medium text-gray-800">{v}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <h3 className="mt-6 text-sm font-semibold text-gray-700">Barang Sampel yang Dikirim:</h3>
        <ol className="mt-2 list-inside list-decimal space-y-1 text-sm text-gray-700">
          {shipment.items.map((it) => (
            <li key={it.id}>{it.itemName}</li>
          ))}
        </ol>

        <p className="mt-8 text-center text-[10px] text-gray-300">
          Dokumen internal — dicetak dari B&B SAMPLE DELIVERY pada {formatDate(new Date().toISOString())}
        </p>
      </div>
    </div>
  );
}
