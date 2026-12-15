import { redirect } from 'next/navigation';
import { getSessionUserFromCookies } from '@/lib/auth';

export const dynamic = 'force-dynamic';

export default async function Home() {
  const user = await getSessionUserFromCookies();
  redirect(user ? '/dashboard' : '/login');
}
