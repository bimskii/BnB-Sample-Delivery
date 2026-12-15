'use client';

import { PageHeader } from '@/components/ui';
import ShipmentForm from '@/components/shipment-form';

export default function NewShipmentPage() {
  return (
    <div>
      <PageHeader
        title="Input Pengiriman Sampel"
        description="Catat transaksi pengiriman sampel baru kepada customer."
      />
      <ShipmentForm mode="create" />
    </div>
  );
}
