import { useState } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import toast from 'react-hot-toast';
import { Lock } from 'lucide-react';
import api from '../../services/api.js';
import { BrandLogo, Tooltip } from '../../components/common/UI.jsx';
import { PasswordInput } from '../../components/common/Controls.jsx';
import { getErrorMessage } from '../../utils/formatters.js';

export default function ResetPasswordPage() {
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const [token, setToken] = useState(params.get('token') || '');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      await api.post('/auth/reset-password', { token, password });
      toast.success('Password reset! Please log in.');
      navigate('/login');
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
          <h1 className="font-display text-2xl font-bold text-fg pt-2">Set new password</h1>
        </div>
        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="text"
            value={token}
            onChange={(e) => setToken(e.target.value)}
            placeholder="Reset token"
            className="input-field"
            required
          />
          <PasswordInput
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="New password (min 8 chars + number)"
            autoComplete="new-password"
            required
          />
          <Tooltip content="Save your new password" className="w-full">
            <button type="submit" disabled={loading} className="btn-primary w-full">
              <Lock className="h-4 w-4" /> {loading ? 'Updating...' : 'Update Password'}
            </button>
          </Tooltip>
        </form>
        <p className="text-center text-sm text-fg-muted">
          <Link to="/login" className="text-emerald-700 hover:underline">Back to login</Link>
        </p>
      </div>
    </div>
  );
}
