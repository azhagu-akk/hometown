import { useEffect, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCircle2, XCircle } from 'lucide-react';
import api from '../../services/api.js';
import { BrandLogo, Spinner } from '../../components/common/UI.jsx';

export default function VerifyEmailPage() {
  const [params] = useSearchParams();
  const token = params.get('token');
  const [state, setState] = useState('loading');

  useEffect(() => {
    if (!token) {
      setState('error');
      return;
    }
    api
      .post('/auth/verify-email', { token })
      .then(() => setState('success'))
      .catch(() => setState('error'));
  }, [token]);

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg px-4">
      <div className="card-base w-full max-w-md p-8 text-center space-y-4">
        <div className="flex justify-center"><BrandLogo /></div>
        {state === 'loading' && <div className="flex justify-center py-6"><Spinner size="lg" /></div>}
        {state === 'success' && (
          <>
            <CheckCircle2 className="h-12 w-12 text-emerald-600 mx-auto" />
            <h1 className="font-display text-xl font-bold text-fg">Email verified!</h1>
            <Link to="/dashboard" className="btn-primary inline-flex">Go to Dashboard</Link>
          </>
        )}
        {state === 'error' && (
          <>
            <XCircle className="h-12 w-12 text-red-500 mx-auto" />
            <h1 className="font-display text-xl font-bold text-fg">Verification link invalid or expired</h1>
            <Link to="/login" className="btn-secondary inline-flex">Back to Login</Link>
          </>
        )}
      </div>
    </div>
  );
}
