import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { LogIn } from 'lucide-react';
import { loginThunk } from '../../store/slices/authSlice.js';
import { BrandLogo, Spinner, Tooltip } from '../../components/common/UI.jsx';
import { PasswordInput } from '../../components/common/Controls.jsx';

const schema = z.object({
  email: z.string().email('Enter a valid email address'),
  password: z.string().min(1, 'Password is required'),
});

export default function LoginPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const location = useLocation();
  const { loading } = useSelector((state) => state.auth);
  const from = location.state?.from?.pathname || '/dashboard';

  const {
    register,
    handleSubmit,
    setValue,
    formState: { errors },
  } = useForm({ resolver: zodResolver(schema) });

  const demoAccounts = import.meta.env.DEV
    ? [
        { role: 'Super Admin', email: 'admin@hometownhub.com' },
        { role: 'Community Admin', email: 'community@hometownhub.com' },
        { role: 'Moderator', email: 'moderator@hometownhub.com' },
        { role: 'Member (User)', email: 'user@hometownhub.com' },
      ]
    : [];

  const onSubmit = async (values) => {
    const result = await dispatch(loginThunk(values));
    if (loginThunk.fulfilled.match(result)) {
      toast.success(`Welcome back, ${result.payload.fullName}!`);
      navigate(from, { replace: true });
    } else {
      toast.error(result.payload || 'Login failed');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg px-4 py-12">
      <div className="card-base w-full max-w-md p-8 space-y-6">
        <div className="text-center space-y-2 flex flex-col items-center">
          <BrandLogo />
          <h1 className="font-display text-2xl font-bold text-fg pt-2">Welcome back</h1>
          <p className="text-sm text-fg-muted">Log in to reconnect with your hometown community</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1">Email address</label>
            <input type="email" {...register('email')} placeholder="you@example.com" className="input-field" />
            {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-fg-muted">Password</label>
              <Link to="/forgot-password" className="text-xs text-emerald-700 dark:text-emerald-400 hover:underline">
                Forgot password?
              </Link>
            </div>
            <PasswordInput {...register('password')} placeholder="••••••••" autoComplete="current-password" />
            {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password.message}</p>}
          </div>

          <Tooltip content="Sign in to your Hometown Hub account" className="w-full">
            <button type="submit" disabled={loading} className="btn-primary w-full !py-2.5">
              {loading ? <Spinner size="sm" className="text-white" /> : <LogIn className="h-4 w-4" />}
              Sign In
            </button>
          </Tooltip>
        </form>

        {demoAccounts.length > 0 && (
          <div className="rounded-xl border border-emerald-200 dark:border-emerald-800/60 bg-emerald-50/70 dark:bg-emerald-950/30 p-3.5 space-y-2">
            <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-800 dark:text-emerald-300">
              Dev Sample Accounts (click to fill email)
            </p>
            <div className="grid grid-cols-2 gap-1.5">
              {demoAccounts.map((acc) => (
                <button
                  key={acc.email}
                  type="button"
                  onClick={() => setValue('email', acc.email, { shouldValidate: true })}
                  className="text-left rounded-lg border border-border bg-surface px-2.5 py-1.5 text-[11px] hover:border-emerald-500 transition-colors cursor-pointer"
                >
                  <span className="font-semibold text-fg block">{acc.role}</span>
                  <span className="text-fg-muted truncate block">{acc.email}</span>
                </button>
              ))}
            </div>
            <p className="text-[10px] text-fg-muted">
              Use the <code className="font-mono">SEED_DEFAULT_PASSWORD</code> from <code className="font-mono">server/.env</code>. Hidden in production builds.
            </p>
          </div>
        )}

        <p className="text-center text-sm text-fg-muted">
          New to Hometown Hub?{' '}
          <Link to="/register" className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline">
            Create an account
          </Link>
        </p>
      </div>
    </div>
  );
}
