import { useState } from 'react';
import { Link, useSearchParams, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBone, faKey } from '@fortawesome/free-solid-svg-icons';
import { authService } from '../../services/auth.service';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/common/Button';

export function ResetPasswordPage() {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { showToast } = useToast();

  const [token, setToken] = useState(searchParams.get('token') || '');
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    if (password !== confirm) {
      setError('Passwords do not match.');
      return;
    }
    setLoading(true);
    try {
      await authService.resetPassword({ token, password });
      showToast('Password updated. Please sign in.', 'success');
      navigate('/login');
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 text-sm rounded-md border border-palette-steel/50 bg-white text-palette-dark focus:outline-none focus:border-palette-navy focus:ring-2 focus:ring-palette-ice/70 transition-all';

  return (
    <div className="min-h-screen bg-palette-dark flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-palette-steel/40 rounded-md shadow-elevated p-7 page-enter">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-9 h-9 rounded-md bg-palette-navy text-palette-ice flex items-center justify-center">
            <FontAwesomeIcon icon={faBone} />
          </div>
          <h1 className="text-lg font-bold text-palette-dark pr-1">Set New Password</h1>
        </div>

        {error && (
          <div className="mb-3 p-3 rounded bg-red-50 border border-red-300 text-red-800 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-palette-dark mb-1">Reset Token</label>
            <input
              type="text"
              value={token}
              onChange={(e) => setToken(e.target.value)}
              className={`${inputClass} font-mono`}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-palette-dark mb-1">New Password</label>
            <input
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className={inputClass}
              required
            />
          </div>
          <div>
            <label className="block text-xs font-bold text-palette-dark mb-1">
              Confirm New Password
            </label>
            <input
              type="password"
              value={confirm}
              onChange={(e) => setConfirm(e.target.value)}
              className={inputClass}
              required
            />
          </div>
          <Button type="submit" loading={loading} icon={faKey} className="w-full">
            Reset Password
          </Button>
        </form>

        <div className="mt-4 pt-4 border-t border-palette-steel/25 text-center text-xs text-palette-steel">
          <Link to="/login" className="text-palette-navy hover:underline">
            Return to Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
