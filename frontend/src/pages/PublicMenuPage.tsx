import { Link, useParams } from 'react-router-dom';
import { QrCode, UtensilsCrossed } from 'lucide-react';
import PublicMenuShell from '../components/menu-themes/PublicMenuShell';
import { useMenuData } from '../hooks/useMenuData';

export default function PublicMenuPage() {
  const { slug } = useParams<{ slug: string }>();
  const { data, loading, error, status } = useMenuData(slug);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#0b0b0d] px-5 py-10">
        <div className="mx-auto max-w-md animate-pulse space-y-4">
          <div className="h-40 rounded-3xl bg-white/5" />
          <div className="h-12 rounded-full bg-white/5" />
          {[0, 1, 2, 3].map((n) => (
            <div key={n} className="h-20 rounded-2xl bg-white/5" />
          ))}
        </div>
      </div>
    );
  }

  if (error || !data) {
    const title =
      status === 403
        ? 'This menu is temporarily unavailable'
        : status === 404
          ? 'Menu not found'
          : 'Something went wrong';
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#0b0b0d] px-6 text-center">
        <div className="flex h-16 w-16 items-center justify-center rounded-2xl bg-white/5 text-amber-400">
          <UtensilsCrossed size={28} />
        </div>
        <h1 className="text-xl font-bold text-white">{title}</h1>
        <p className="max-w-xs text-sm text-slate-400">
          {error ?? 'The menu could not be loaded. Please try again later.'}
        </p>
        <Link
          to="/login"
          className="mt-2 inline-flex items-center gap-2 rounded-full bg-amber-400 px-5 py-2 text-sm font-semibold text-black transition hover:bg-amber-300"
        >
          <QrCode size={15} /> QR Menu home
        </Link>
      </div>
    );
  }

  return <PublicMenuShell data={data} />;
}
