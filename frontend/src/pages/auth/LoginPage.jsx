import { useState } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBone, faEnvelope, faLock, faSignInAlt, faArrowLeft } from '@fortawesome/free-solid-svg-icons';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/common/Button';

export function LoginPage() {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const [form, setForm] = useState({ email: 'doctor@boneguard.demo', password: 'DemoPass123!' });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const from = location.state?.from?.pathname || '/dashboard';

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (!form.email.trim() || !form.password) {
      setError('Please enter both your email address and password.');
      return;
    }

    setSubmitting(true);
    try {
      await login(form);
      showToast('Signed in to BoneGuard AI.', 'success');
      navigate(from, { replace: true });
    } catch (err) {
      setError(err.message || 'Authentication failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-palette-dark flex flex-col items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-palette-steel/40 rounded-md shadow-elevated p-7 page-enter">
        <div className="flex items-center justify-between gap-3 mb-6">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-palette-navy text-palette-ice flex items-center justify-center shadow-subtle transition-transform duration-200 hover:scale-105">
              <FontAwesomeIcon icon={faBone} className="text-lg" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-palette-dark pr-1">BoneGuard AI</h1>
              <p className="text-xs text-palette-steel pr-1">Medical Imaging & Decision-Support Platform</p>
            </div>
          </div>
          <Link
            to="/"
            className="text-xs text-palette-steel hover:text-palette-navy inline-flex items-center gap-1 transition-colors"
          >
            <FontAwesomeIcon icon={faArrowLeft} />
            <span>Home</span>
          </Link>
        </div>

        <h2 className="text-base font-bold text-palette-dark mb-1">Clinician Sign In</h2>
        <p className="text-xs text-palette-steel mb-5">
          Sign in with your authorized hospital or research credentials.
        </p>

        {error && (
          <div className="mb-4 p-3 rounded-md bg-red-50 border border-red-300 text-red-800 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-palette-dark mb-1">
              Email Address
            </label>
            <div className="relative">
              <FontAwesomeIcon
                icon={faEnvelope}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-palette-steel text-xs"
              />
              <input
                type="email"
                value={form.email}
                onChange={(e) => setForm({ ...form, email: e.target.value })}
                placeholder="clinician@boneguard.local"
                className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-palette-steel/50 bg-white text-palette-dark focus:outline-none focus:border-palette-navy focus:ring-2 focus:ring-palette-ice/70 transition-all"
                required
              />
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="block text-xs font-bold text-palette-dark">Password</label>
              <Link
                to="/forgot-password"
                className="text-xs text-palette-navy hover:text-palette-steel hover:underline transition-colors"
              >
                Forgot password?
              </Link>
            </div>
            <div className="relative">
              <FontAwesomeIcon
                icon={faLock}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-palette-steel text-xs"
              />
              <input
                type="password"
                value={form.password}
                onChange={(e) => setForm({ ...form, password: e.target.value })}
                placeholder="Enter your password"
                className="w-full pl-9 pr-3 py-2 text-sm rounded-md border border-palette-steel/50 bg-white text-palette-dark focus:outline-none focus:border-palette-navy focus:ring-2 focus:ring-palette-ice/70 transition-all"
                required
              />
            </div>
          </div>

          <Button
            type="submit"
            loading={submitting}
            icon={faSignInAlt}
            className="w-full"
          >
            Sign In
          </Button>
        </form>

        <div className="mt-5 pt-4 border-t border-palette-steel/25 text-center text-xs text-palette-steel">
          Need an account?{' '}
          <Link to="/register" className="text-palette-navy font-bold hover:underline">
            Register Clinician Account
          </Link>
        </div>
      </div>
    </div>
  );
}
