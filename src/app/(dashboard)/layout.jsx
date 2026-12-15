import { redirect } from 'next/navigation';
import { getSessionUserFromCookies } from '@/lib/auth';
import Shell from '@/components/shell';

export const dynamic = 'force-dynamic';

export default async function DashboardLayout({ children }) {
  const user = await getSessionUserFromCookies();
  if (!user) redirect('/login');
  return <Shell user={user}>{children}</Shell>;
}
