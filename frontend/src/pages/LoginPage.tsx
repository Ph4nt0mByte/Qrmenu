import { useState, type FormEvent } from 'react';
import { Navigate, useNavigate } from 'react-router-dom';
import { ArrowRight, Eye, EyeOff, Loader2, Lock, Mail, Moon, QrCode, Sun } from 'lucide-react';
import { useAuth } from '../context/AuthContext';
import { useThemeMode } from '../context/ThemeContext';
import { roleHome } from '../components/ProtectedRoute';

export default function LoginPage() {
  const { user, loading, login } = useAuth();
  const { mode, toggle } = useThemeMode();
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  if (!loading && user) {
    return <Navigate to={roleHome(user.role)} replace />;
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const loggedIn = await login(email.trim(), password);
      navigate(roleHome(loggedIn.role), { replace: true });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to sign in');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="flex min-h-screen flex-col lg:flex-row">
      <div className="relative hidden flex-1 overflow-hidden bg-[#0b0b0d] lg:flex">
        <div className="absolute -left-20 top-10 h-72 w-72 rounded-full bg-[#FF5722]/25 blur-3xl" />
        <div className="absolute bottom-0 right-0 h-80 w-80 rounded-full bg-[#FF9800]/15 blur-3xl" />
        <div className="relative z-10 flex flex-col justify-between p-12 text-white">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#FF5722] text-white shadow-lg shadow-[#FF5722]/30">
              <QrCode size={22} />
            </div>
            <span className="text-lg font-bold tracking-tight">Cibet QR Menu</span>
          </div>

          <div>
            <h1 className="max-w-md text-4xl font-black leading-tight">
              Your menu, <span className="text-[#FF5722]">one scan</span> away.
            </h1>
            <p className="mt-4 max-w-sm text-sm leading-relaxed text-slate-400">
              Multi-tenant QR menus with beautiful themes, multilingual dishes and a direct
              delivery bridge for your restaurant.
            </p>
            <div className="mt-8 grid max-w-sm grid-cols-3 gap-3 text-center">
              {['5 Themes', '3 Languages', 'QR Studio'].map((label) => (
                <div key={label} className="rounded-xl border border-white/10 bg-white/5 px-2 py-3">
                  <p className="text-xs font-semibold text-slate-200">{label}</p>
                </div>
              ))}
            </div>
          </div>

          <p className="text-xs text-slate-600">© {new Date().getFullYear()} QR Menu</p>
        </div>
      </div>

      <div className="relative flex flex-1 items-center justify-center bg-slate-100 px-6 py-12 dark:bg-slate-950">
        <button
          type="button"
          onClick={toggle}
          aria-label="Toggle theme"
          className="absolute right-5 top-5 flex h-9 w-9 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-100 dark:border-slate-800 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800"
        >
          {mode === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
        </button>

        <div className="w-full max-w-sm">
          <div className="mb-8 flex items-center gap-3 lg:hidden">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#FF5722] text-white">
              <QrCode size={20} />
            </div>
            <span className="text-lg font-bold dark:text-white">Cibet QR Menu</span>
          </div>

          <h2 className="text-2xl font-bold text-slate-900 dark:text-white">Welcome back</h2>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Sign in to manage your restaurant menu.
          </p>

          <form onSubmit={handleSubmit} className="mt-8 space-y-4">
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Phone
              </span>
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 focus-within:border-[#FF5722] focus-within:ring-2 focus-within:ring-[#FF5722]/20 dark:border-slate-800 dark:bg-slate-900">
                <Mail size={16} className="text-slate-400" />
                <input
                  type="text"
                  required
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  placeholder="091 234 5678"
                  className="w-full bg-transparent text-sm outline-none dark:text-white"
                  autoComplete="username"
                />
              </div>
            </label>

            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-slate-600 dark:text-slate-300">
                Password
              </span>
              <div className="flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2.5 focus-within:border-[#FF5722] focus-within:ring-2 focus-within:ring-[#FF5722]/20 dark:border-slate-800 dark:bg-slate-900">
                <Lock size={16} className="text-slate-400" />
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  value={password}
                  onChange={(event) => setPassword(event.target.value)}
                  placeholder="••••••••"
                  className="w-full bg-transparent text-sm outline-none dark:text-white"
                  autoComplete="current-password"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  className="text-slate-400 transition hover:text-slate-600 dark:hover:text-slate-200"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </label>

            {error ? (
              <p className="rounded-lg bg-red-50 px-3 py-2 text-xs font-medium text-red-600 dark:bg-red-950/50 dark:text-red-400">
                {error}
              </p>
            ) : null}

            <button
              type="submit"
              disabled={submitting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#FF5722] px-4 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-[#E64A19] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {submitting ? <Loader2 size={16} className="animate-spin" /> : null}
              {submitting ? 'Signing in…' : 'Sign in'}
              {!submitting ? <ArrowRight size={16} /> : null}
            </button>
          </form>

          <p className="mt-6 text-center text-xs text-slate-400">
            Need access? Ask your QR Menu administrator.
          </p>
        </div>
      </div>
    </div>
  );
}
