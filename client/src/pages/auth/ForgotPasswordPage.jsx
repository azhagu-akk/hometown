import { useState } from 'react';
import { Link } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Mail } from 'lucide-react';
import api from '../../services/api.js';
import { BrandLogo, Tooltip } from '../../components/common/UI.jsx';
import { getErrorMessage } from '../../utils/formatters.js';

export default function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [sent, setSent] = useState(false);
  const [devToken, setDevToken] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const res = await api.post('/auth/forgot-password', { email });
      setSent(true);
      if (res.data.data?.devResetToken) setDevToken(res.data.data.devResetToken);
      toast.success('Reset instructions generated');
    } catch (err) {
      toast.error(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg px-4 py-12">
      <div className="card-base w-full max-w-md p-8 space-y-6">
        <div className="text-center flex flex-col items-center gap-2">
          <BrandLogo />
          <h1 className="font-display text-2xl font-bold text-fg pt-2">Reset password</h1>
          <p className="text-sm text-fg-muted">Enter your account email to receive reset instructions.</p>
        </div>

        {sent ? (
          <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 p-4 text-sm text-emerald-900 dark:text-emerald-200 space-y-3">
            <p>If an account exists for <strong>{email}</strong>, a password reset link has been sent.</p>
            {devToken && (
              <Link
                to={`/reset-password?token=${devToken}`}
                className="btn-primary w-full !text-xs"
              >
                Continue to Reset Password (Dev Link)
              </Link>
            )}
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="space-y-4">
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@example.com"
              className="input-field"
              required
            />
            <Tooltip content="Send password reset instructions" className="w-full">
              <button type="submit" disabled={loading} className="btn-primary w-full">
                <Mail className="h-4 w-4" />
                {loading ? 'Sending...' : 'Send Reset Link'}
              </button>
            </Tooltip>
          </form>
        )}

        <p className="text-center text-sm text-fg-muted">
          <Link to="/login" className="text-emerald-700 dark:text-emerald-400 hover:underline">
            Back to login
          </Link>
        </p>
      </div>
    </div>
  );
}
