import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Link, useNavigate } from 'react-router-dom';
import { useDispatch, useSelector } from 'react-redux';
import toast from 'react-hot-toast';
import { UserPlus } from 'lucide-react';
import { registerThunk } from '../../store/slices/authSlice.js';
import { BrandLogo, Spinner, Tooltip } from '../../components/common/UI.jsx';
import { CustomSelect, PasswordInput } from '../../components/common/Controls.jsx';
import { INDIAN_STATES } from '../../constants/index.js';

const schema = z.object({
  fullName: z.string().min(2, 'Full name is required'),
  username: z
    .string()
    .min(3, 'At least 3 characters')
    .regex(/^[a-z0-9_]+$/i, 'Letters, numbers, and underscores only'),
  email: z.string().email('Valid email is required'),
  password: z
    .string()
    .min(8, 'Minimum 8 characters')
    .regex(/[0-9]/, 'Must include a number'),
  hometown: z.string().optional(),
  currentCity: z.string().optional(),
  state: z.string().optional(),
});

export default function RegisterPage() {
  const dispatch = useDispatch();
  const navigate = useNavigate();
  const { loading } = useSelector((state) => state.auth);

  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { state: 'Tamil Nadu' },
  });

  const onSubmit = async (values) => {
    const payload = { ...values, username: values.username.toLowerCase() };
    const result = await dispatch(registerThunk(payload));
    if (registerThunk.fulfilled.match(result)) {
      toast.success('Account created! Welcome to Hometown Hub.');
      navigate('/dashboard');
    } else {
      toast.error(result.payload || 'Registration failed');
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-bg px-4 py-12">
      <div className="card-base w-full max-w-lg p-8 space-y-6">
        <div className="text-center space-y-2 flex flex-col items-center">
          <BrandLogo />
          <h1 className="font-display text-2xl font-bold text-fg pt-2">Join your hometown</h1>
          <p className="text-sm text-fg-muted">Create your free Hometown Hub profile</p>
        </div>

        <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
          <div className="grid sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">Full name *</label>
              <input type="text" {...register('fullName')} placeholder="Ananya Murugan" className="input-field" />
              {errors.fullName && <p className="text-xs text-red-600 mt-1">{errors.fullName.message}</p>}
            </div>
            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">Username *</label>
              <input type="text" {...register('username')} placeholder="ananya_m" className="input-field" />
              {errors.username && <p className="text-xs text-red-600 mt-1">{errors.username.message}</p>}
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1">Email address *</label>
            <input type="email" {...register('email')} placeholder="you@example.com" className="input-field" />
            {errors.email && <p className="text-xs text-red-600 mt-1">{errors.email.message}</p>}
          </div>

          <div>
            <label className="block text-xs font-medium text-fg-muted mb-1">Password *</label>
            <PasswordInput {...register('password')} placeholder="Min 8 chars with a number" autoComplete="new-password" />
            {errors.password && <p className="text-xs text-red-600 mt-1">{errors.password.message}</p>}
          </div>

          <div className="grid sm:grid-cols-3 gap-3">
            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">Hometown</label>
              <input type="text" {...register('hometown')} placeholder="Kothaluthu" className="input-field" />
            </div>
            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">Current city</label>
              <input type="text" {...register('currentCity')} placeholder="Chennai" className="input-field" />
            </div>
            <div>
              <label className="block text-xs font-medium text-fg-muted mb-1">State</label>
              <Controller
                name="state"
                control={control}
                render={({ field }) => (
                  <CustomSelect
                    value={field.value}
                    onChange={field.onChange}
                    options={INDIAN_STATES}
                    placeholder="Select state"
                    searchable
                  />
                )}
              />
            </div>
          </div>

          <Tooltip content="Create your free account" className="w-full">
            <button type="submit" disabled={loading} className="btn-primary w-full !py-2.5">
              {loading ? <Spinner size="sm" className="text-white" /> : <UserPlus className="h-4 w-4" />}
              Create Account
            </button>
          </Tooltip>
        </form>

        <p className="text-center text-sm text-fg-muted">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-emerald-700 dark:text-emerald-400 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}
