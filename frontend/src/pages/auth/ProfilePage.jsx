import { useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSave, faUserCircle } from '@fortawesome/free-solid-svg-icons';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authService } from '../../services/auth.service';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';

export function ProfilePage() {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();

  const [fullName, setFullName] = useState(user?.fullName || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [saving, setSaving] = useState(false);

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    try {
      const updated = await authService.updateProfile({ fullName, department });
      setUser(updated);
      showToast('Profile information updated.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="max-w-3xl space-y-5">
      <Card
        title="Clinician Profile"
        subtitle="Manage your personal identity and department details"
      >
        <div className="flex flex-wrap items-center gap-4 pb-5 mb-5 border-b border-palette-steel/25">
          <div className="w-16 h-16 rounded-full bg-palette-ice text-palette-navy border border-palette-sky/50 flex items-center justify-center transition-transform duration-200 hover:scale-105">
            <FontAwesomeIcon icon={faUserCircle} className="text-3xl" />
          </div>
          <div>
            <h3 className="text-base font-bold text-palette-dark pr-1">{user?.fullName}</h3>
            <p className="text-xs text-palette-steel">{user?.email}</p>
            <div className="flex items-center gap-2 mt-2">
              <Badge label={user?.role} />
              <Badge
                label={user?.isActive ? 'Active' : 'Inactive'}
                variant={user?.isActive ? 'Completed' : 'Failed'}
              />
            </div>
          </div>
        </div>

        <form onSubmit={handleSave} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-palette-dark mb-1">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-md border border-palette-steel/50 bg-white text-palette-dark focus:outline-none focus:border-palette-navy focus:ring-2 focus:ring-palette-ice/70 transition-all"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-palette-dark mb-1">Department</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className="w-full px-3 py-2 text-sm rounded-md border border-palette-steel/50 bg-white text-palette-dark focus:outline-none focus:border-palette-navy focus:ring-2 focus:ring-palette-ice/70 transition-all"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-palette-steel bg-palette-ice/40 p-3.5 rounded-md border border-palette-steel/30">
            <div>
              <span className="font-bold text-palette-dark">Account Email:</span> {user?.email}
            </div>
            <div>
              <span className="font-bold text-palette-dark">Last Login:</span>{' '}
              {user?.lastLoginAt ? new Date(user.lastLoginAt).toLocaleString() : 'Current session'}
            </div>
          </div>

          <div className="flex justify-end">
            <Button type="submit" loading={saving} icon={faSave}>
              Save Profile
            </Button>
          </div>
        </form>
      </Card>
    </div>
  );
}
