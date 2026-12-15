import './globals.css';
import { Providers } from '@/components/providers';

export const metadata = {
  title: 'B&B SAMPLE DELIVERY',
  description: 'Sistem Pencatatan Pengiriman Sampel - B&B',
};

export default function RootLayout({ children }) {
  return (
    <html lang="id">
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
