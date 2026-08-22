import { redirect } from 'next/navigation';
import { ROLE_HOME } from '@/lib/constants';
import { getCurrentUser } from '@/features/auth/lib/guards';

export default async function HomePage() {
  const user = await getCurrentUser();
  if (!user) {
    redirect('/login');
  }
  redirect(ROLE_HOME[user.role]);
}
