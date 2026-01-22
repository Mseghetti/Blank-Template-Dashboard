import { redirect } from 'next/navigation';

export default function Home() {
  // Redirect to login page - dashboard will handle its own auth check
  redirect('/login');
}
