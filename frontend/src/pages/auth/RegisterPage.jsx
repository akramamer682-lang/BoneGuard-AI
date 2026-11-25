import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faBone, faUserPlus, faArrowLeft } from '@fortawesome/free-solid-svg-icons';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { Button } from '../../components/common/Button';

export function RegisterPage() {
  const { register } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();

  const [form, setForm] = useState({
    fullName: '',
    email: '',
    password: '',
    confirmPassword: '',
    role: 'doctor',
    department: 'Orthopedic Radiology',
  });
  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    if (form.password.length < 8 || !/(?=.*[A-Za-z])(?=.*\d)/.test(form.password)) {
      setError('Password must be at least 8 characters and include letters and numbers.');
      return;
    }
    if (form.password !== form.confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setSubmitting(true);
    try {
      await register({
        fullName: form.fullName,
        email: form.email,
        password: form.password,
        role: form.role,
        department: form.department,
      });
      showToast('Account registered successfully.', 'success');
      navigate('/dashboard', { replace: true });
    } catch (err) {
      setError(err.message || 'Registration failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const inputClass =
    'w-full px-3 py-2 text-sm rounded-md border border-palette-steel/50 bg-white text-palette-dark focus:outline-none focus:border-palette-navy focus:ring-2 focus:ring-palette-ice/70 transition-all';

  return (
    <div className="min-h-screen bg-palette-dark flex items-center justify-center p-4">
      <div className="w-full max-w-md bg-white border border-palette-steel/40 rounded-md shadow-elevated p-7 page-enter">
        <div className="flex items-center justify-between gap-3 mb-5">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-md bg-palette-navy text-palette-ice flex items-center justify-center shadow-subtle transition-transform duration-200 hover:scale-105">
              <FontAwesomeIcon icon={faBone} className="text-lg" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-palette-dark pr-1">BoneGuard AI</h1>
              <p className="text-xs text-palette-steel pr-1">Create Clinician or Researcher Account</p>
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

        {error && (
          <div className="mb-4 p-3 rounded-md bg-red-50 border border-red-300 text-red-800 text-xs">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-3.5">
          <div>
            <label className="block text-xs font-bold text-palette-dark mb-1">Full Name</label>
            <input
              type="text"
              value={form.fullName}
              onChange={(e) => setForm({ ...form, fullName: e.target.value })}
              placeholder="Dr. Nadia Mansour"
              className={inputClass}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-palette-dark mb-1">Email Address</label>
            <input
              type="email"
              value={form.email}
              onChange={(e) => setForm({ ...form, email: e.target.value })}
              placeholder="name@hospital.org"
              className={inputClass}
              required
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-bold text-palette-dark mb-1">Role</label>
              <select
                value={form.role}
                onChange={(e) => setForm({ ...form, role: e.target.value })}
                className={inputClass}
              >
                <option value="doctor">Doctor</option>
                <option value="radiologist">Radiologist</option>
                <option value="researcher">Researcher</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-palette-dark mb-1">Department</label>
              <input
                type="text"
                value={form.department}
                onChange={(e) => setForm({ ...form, department: e.target.value })}
                className={inputClass}
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-bold text-palette-dark mb-1">Password</label>
            <input
              type="password"
              value={form.password}
              onChange={(e) => setForm({ ...form, password: e.target.value })}
              placeholder="Min 8 chars, letters + numbers"
              className={inputClass}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-bold text-palette-dark mb-1">
              Confirm Password
            </label>
            <input
              type="password"
              value={form.confirmPassword}
              onChange={(e) => setForm({ ...form, confirmPassword: e.target.value })}
              className={inputClass}
              required
            />
          </div>

          <Button type="submit" loading={submitting} icon={faUserPlus} className="w-full">
            Create Account
          </Button>
        </form>

        <div className="mt-4 pt-4 border-t border-palette-steel/25 text-center text-xs text-palette-steel">
          Already registered?{' '}
          <Link to="/login" className="text-palette-navy font-bold hover:underline">
            Sign In
          </Link>
        </div>
      </div>
    </div>
  );
}
