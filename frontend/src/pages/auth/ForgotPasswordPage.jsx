import { useState } from 'react';
import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBone, faPaperPlane } from '@fortawesome/free-solid-svg-icons';
import { authService } from '../../services/auth.service';
import { Button } from '../../components/common/Button';

export function ForgotPasswordPage() {
  const [email, setEmail] = useState('');
  const [message, setMessage] = useState('');
  const [devToken, setDevToken] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setDevToken('');
    setLoading(true);
    try {
      const res = await authService.forgotPassword(email);
      setMessage(res.message);
      if (res.data?.devResetToken) {
        setDevToken(res.data.devResetToken);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-palette-dark flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-palette-steel/40 rounded-md shadow-elevated p-7 page-enter">
        <div className="flex items-center gap-3 mb-5">
          <div className="w-9 h-9 rounded-md bg-palette-navy text-palette-ice flex items-center justify-center">
            <FontAwesomeIcon icon={faBone} />
          </div>
          <h1 className="text-lg font-bold text-palette-dark pr-1">Reset Password Request</h1>
        </div>

        <p className="text-xs text-palette-steel mb-4">
          Enter your registered email address to request a password reset token.
        </p>

        {error && (
          <div className="mb-3 p-3 rounded bg-red-50 border border-red-300 text-red-800 text-xs">
            {error}
          </div>
        )}
        {message && (
          <div className="mb-3 p-3 rounded bg-emerald-50 border border-emerald-300 text-emerald-900 text-xs space-y-2">
            <p>{message}</p>
            {devToken && (
              <div className="p-2 rounded bg-palette-ice/50 border border-palette-steel/35 text-palette-dark break-all">
                <div className="font-bold mb-1">Development Reset Token:</div>
                <code>{devToken}</code>
                <div className="mt-2">
                  <Link
                    to={`/reset-password?token=${encodeURIComponent(devToken)}`}
                    className="text-palette-navy font-bold underline"
                  >
                    Proceed to Reset Password
                  </Link>
                </div>
              </div>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-bold text-palette-dark mb-1">Email Address</label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full px-3 py-2 text-sm rounded-md border border-palette-steel/50 bg-white text-palette-dark focus:outline-none focus:border-palette-navy focus:ring-2 focus:ring-palette-ice/70 transition-all"
              required
            />
          </div>
          <Button type="submit" loading={loading} icon={faPaperPlane} className="w-full">
            Request Reset Link
          </Button>
        </form>

        <div className="mt-4 pt-4 border-t border-palette-steel/25 flex justify-between text-xs text-palette-steel">
          <Link to="/login" className="text-palette-navy hover:underline">
            Back to Sign In
          </Link>
          <Link to="/reset-password" className="text-palette-navy hover:underline">
            Have a token?
          </Link>
        </div>
      </div>
    </div>
  );
}
