import { API_URL } from '@/lib/config';

export default function HomePage() {
  return (
    <main className="mx-auto max-w-3xl p-8">
      <h1 className="text-2xl font-semibold">Messaging Dashboard</h1>
      <p className="mt-2 text-sm text-slate-600">API: {API_URL}</p>
    </main>
  );
}
