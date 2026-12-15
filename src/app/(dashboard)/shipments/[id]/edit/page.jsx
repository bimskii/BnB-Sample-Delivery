'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { api } from '@/lib/client';
import { PageHeader, Spinner } from '@/components/ui';
import ShipmentForm from '@/components/shipment-form';
import { useUser } from '@/components/shell';

export default function EditShipmentPage() {
  const params = useParams();
  const user = useUser();
  const [shipment, setShipment] = useState(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api(`/api/shipments/${params.id}`)
      .then((r) => setShipment(r.shipment))
      .catch((e) => setError(e.message));
  }, [params.id]);

  if (error) return <p className="rounded-lg bg-red-50 p-4 text-sm text-red-600">{error}</p>;
  if (!shipment) return <Spinner />;

  if (user?.role !== 'ADMIN') {
    return (
      <p className="rounded-lg bg-red-50 p-4 text-sm text-red-600">
        Akses ditolak. Hanya Admin yang dapat mengedit data pengiriman.
      </p>
    );
  }

  return (
    <div>
      <PageHeader
        title={`Edit Pengiriman`}
        description={`Ubah data transaksi ${shipment.transactionNumber}. Nomor transaksi tidak berubah.`}
      />
      <ShipmentForm mode="edit" initial={shipment} />
    </div>
  );
}
