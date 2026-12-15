'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Printer, Tag } from 'lucide-react';
import { api } from '@/lib/client';
import { Button, Spinner } from '@/components/ui';

// Halaman cetak label pengiriman ke customer — ukuran label 100 x 50 mm.
// Berisi TO (customer, alamat, penerima, telepon) dan FROM (PT Best & Best Indonesia).
export default function PrintLabelPage() {
  const params = useParams();
  const [shipment, setShipment] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/api/shipments/${params.id}`)
      .then((r) => {
        setShipment(r.shipment);
        setTimeout(() => window.print(), 500);
      })
      .catch((e) => setError(e.message));
  }, [params.id]);

  if (error) return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-600">{error}</p>;
  if (!shipment) return <Spinner />;

  return (
    <div>
      {/* Paksa ukuran kertas label 100 x 50 mm tanpa margin saat mencetak */}
      <style>{`
        @media print {
          @page { size: 100mm 50mm; margin: 0; }
          html, body { width: 100mm; margin: 0 !important; padding: 0 !important; }
        }
      `}</style>

      <div className="mb-4 flex justify-between no-print">
        <Link href={`/shipments/${shipment.id}`}>
          <Button variant="secondary"><ArrowLeft size={15} /> Kembali</Button>
        </Link>
        <Button onClick={() => window.print()}><Printer size={15} /> Cetak Label</Button>
      </div>

      <p className="mb-3 text-center text-xs text-gray-400 no-print">
        <Tag size={12} className="mr-1 inline" />
        Pratinjau label pengiriman 100 x 50 mm — akan tercetak pada ukuran sebenarnya.
      </p>

      {/* Label 100 x 50 mm */}
      <div className="mx-auto flex h-[50mm] w-[100mm] flex-col overflow-hidden rounded-md border border-gray-300 bg-white px-[3mm] pb-[2mm] pt-[1mm] text-gray-900 shadow-card print:rounded-none print:border-0 print:shadow-none">
        {/* FROM */}
        <div className="flex items-center justify-between border-b-2 border-gray-900 pb-[1mm]">
          <p className="text-[9.5pt] font-black uppercase leading-tight tracking-wide">
            From: PT Best &amp; Best Indonesia
          </p>
        </div>

        {/* TO */}
        <div className="min-h-0 flex-1 pt-[3mm]">
          <p className="text-[13pt] font-black leading-tight">
            <span className="text-[9pt] font-bold uppercase tracking-widest text-gray-500">To: </span>
            {shipment.customerNameSnapshot}
          </p>
          <p className="line-clamp-3 whitespace-pre-line text-[10pt] leading-snug">
            {shipment.addressSnapshot}
          </p>
          <div className="mt-[1mm] flex flex-wrap gap-x-[4mm] text-[10pt] font-semibold leading-tight">
            <span>u.p. {shipment.recipientName}</span>
            {shipment.phoneSnapshot && <span>Telp: {shipment.phoneSnapshot}</span>}
          </div>
        </div>
      </div>
    </div>
  );
}
