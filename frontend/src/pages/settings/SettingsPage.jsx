import { useState, useEffect } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faUserCog,
  faKey,
  faBell,
  faSlidersH,
  faUsers,
  faServer,
  faSave,
} from '@fortawesome/free-solid-svg-icons';
import { useAuth } from '../../context/AuthContext';
import { useToast } from '../../context/ToastContext';
import { authService } from '../../services/auth.service';
import { userService } from '../../services/dashboard.service';
import { Card } from '../../components/common/Card';
import { Button } from '../../components/common/Button';
import { Badge } from '../../components/common/Badge';

const INPUT_CLASS =
  'w-full px-3 py-2 text-sm rounded-md border border-palette-steel/50 bg-white text-palette-dark focus:outline-none focus:border-palette-navy focus:ring-2 focus:ring-palette-ice/70 transition-all';

export function SettingsPage() {
  const { user, setUser, hasRole } = useAuth();
  const { showToast } = useToast();

  const [tab, setTab] = useState('account');
  const [systemInfo, setSystemInfo] = useState(null);
  const [usersList, setUsersList] = useState([]);

  // Account & Preferences state
  const [fullName, setFullName] = useState(user?.fullName || '');
  const [department, setDepartment] = useState(user?.department || '');
  const [notifications, setNotifications] = useState({
    emailNotifications: user?.preferences?.notifications?.emailNotifications ?? true,
    analysisCompleteAlert: user?.preferences?.notifications?.analysisCompleteAlert ?? true,
    failedAnalysisAlert: user?.preferences?.notifications?.failedAnalysisAlert ?? true,
    reportReadyAlert: user?.preferences?.notifications?.reportReadyAlert ?? true,
  });
  const [application, setApplication] = useState({
    defaultModality: user?.preferences?.application?.defaultModality || 'X-Ray',
    defaultViewerOpacity: user?.preferences?.application?.defaultViewerOpacity ?? 0.65,
    compactSidebar: user?.preferences?.application?.compactSidebar ?? false,
  });
  const [savingPrefs, setSavingPrefs] = useState(false);

  // Password change state
  const [pwForm, setPwForm] = useState({
    currentPassword: '',
    newPassword: '',
    confirmPassword: '',
  });
  const [changingPw, setChangingPw] = useState(false);

  useEffect(() => {
    authService
      .getSystemInfo()
      .then(setSystemInfo)
      .catch(() => {});
  }, []);

  useEffect(() => {
    if (tab === 'users' && hasRole('admin')) {
      userService
        .list()
        .then((res) => setUsersList(res.users || []))
        .catch((err) => showToast(err.message, 'error'));
    }
  }, [tab, hasRole, showToast]);

  const handleSaveSettings = async (e) => {
    e.preventDefault();
    setSavingPrefs(true);
    try {
      const updated = await authService.updateProfile({
        fullName,
        department,
        preferences: { notifications, application },
      });
      setUser(updated);
      showToast('Settings saved successfully.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setSavingPrefs(false);
    }
  };

  const handleChangePassword = async (e) => {
    e.preventDefault();
    if (pwForm.newPassword !== pwForm.confirmPassword) {
      showToast('New passwords do not match.', 'error');
      return;
    }
    setChangingPw(true);
    try {
      await authService.changePassword({
        currentPassword: pwForm.currentPassword,
        newPassword: pwForm.newPassword,
      });
      setPwForm({ currentPassword: '', newPassword: '', confirmPassword: '' });
      showToast('Password updated successfully.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    } finally {
      setChangingPw(false);
    }
  };

  const toggleUserStatus = async (targetUser) => {
    try {
      const updated = await userService.updateStatus(targetUser._id, !targetUser.isActive);
      setUsersList((prev) => prev.map((u) => (u._id === updated._id ? updated : u)));
      showToast('User status updated.', 'success');
    } catch (err) {
      showToast(err.message, 'error');
    }
  };

  const tabs = [
    { id: 'account', label: 'Account & Profile', icon: faUserCog },
    { id: 'security', label: 'Password', icon: faKey },
    { id: 'notifications', label: 'Notifications', icon: faBell },
    { id: 'app', label: 'Application', icon: faSlidersH },
    ...(hasRole('admin') ? [{ id: 'users', label: 'User Management', icon: faUsers }] : []),
    { id: 'system', label: 'System Info', icon: faServer },
  ];

  return (
    <div className="max-w-5xl space-y-5">
      <div className="flex flex-wrap gap-2 border-b border-palette-steel/30 pb-3">
        {tabs.map((t) => (
          <button
            key={t.id}
            type="button"
            onClick={() => setTab(t.id)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-md text-xs font-medium border transition-all duration-200 ${
              tab === t.id
                ? 'bg-palette-navy text-white border-palette-navy shadow-subtle'
                : 'bg-white text-palette-dark border-palette-steel/40 hover:bg-palette-ice/40 hover:scale-[1.02]'
            }`}
          >
            <FontAwesomeIcon icon={t.icon} />
            <span>{t.label}</span>
          </button>
        ))}
      </div>

      {tab === 'account' && (
        <Card title="Account Settings" subtitle="Update clinician account identity">
          <form onSubmit={handleSaveSettings} className="space-y-4 max-w-xl">
            <div>
              <label className="block text-xs font-bold text-palette-dark mb-1">Full Name</label>
              <input
                type="text"
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-palette-dark mb-1">Department</label>
              <input
                type="text"
                value={department}
                onChange={(e) => setDepartment(e.target.value)}
                className={INPUT_CLASS}
              />
            </div>
            <Button type="submit" icon={faSave} loading={savingPrefs}>
              Save Account Settings
            </Button>
          </form>
        </Card>
      )}

      {tab === 'security' && (
        <Card title="Change Password" subtitle="Ensure your password uses letters and numbers (8+ chars)">
          <form onSubmit={handleChangePassword} className="space-y-4 max-w-md">
            <div>
              <label className="block text-xs font-bold text-palette-dark mb-1">
                Current Password
              </label>
              <input
                type="password"
                value={pwForm.currentPassword}
                onChange={(e) => setPwForm({ ...pwForm, currentPassword: e.target.value })}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-palette-dark mb-1">
                New Password
              </label>
              <input
                type="password"
                value={pwForm.newPassword}
                onChange={(e) => setPwForm({ ...pwForm, newPassword: e.target.value })}
                className={INPUT_CLASS}
                required
              />
            </div>
            <div>
              <label className="block text-xs font-bold text-palette-dark mb-1">
                Confirm New Password
              </label>
              <input
                type="password"
                value={pwForm.confirmPassword}
                onChange={(e) => setPwForm({ ...pwForm, confirmPassword: e.target.value })}
                className={INPUT_CLASS}
                required
              />
            </div>
            <Button type="submit" icon={faKey} loading={changingPw}>
              Update Password
            </Button>
          </form>
        </Card>
      )}

      {tab === 'notifications' && (
        <Card title="Notification Preferences">
          <form onSubmit={handleSaveSettings} className="space-y-3 max-w-md text-sm">
            {[
              ['emailNotifications', 'Enable clinical email notifications'],
              ['analysisCompleteAlert', 'Notify when AI analysis completes'],
              ['failedAnalysisAlert', 'Notify when AI analysis fails'],
              ['reportReadyAlert', 'Notify when PDF report is generated'],
            ].map(([key, label]) => (
              <label key={key} className="flex items-center gap-2.5 text-palette-dark">
                <input
                  type="checkbox"
                  checked={notifications[key]}
                  onChange={(e) =>
                    setNotifications({ ...notifications, [key]: e.target.checked })
                  }
                  className="accent-palette-navy"
                />
                <span>{label}</span>
              </label>
            ))}
            <div className="pt-2">
              <Button type="submit" icon={faSave} loading={savingPrefs}>
                Save Preferences
              </Button>
            </div>
          </form>
        </Card>
      )}

      {tab === 'app' && (
        <Card title="Application Preferences">
          <form onSubmit={handleSaveSettings} className="space-y-4 max-w-md text-sm">
            <div>
              <label className="block text-xs font-bold text-palette-dark mb-1">
                Default Imaging Modality
              </label>
              <select
                value={application.defaultModality}
                onChange={(e) =>
                  setApplication({ ...application, defaultModality: e.target.value })
                }
                className={INPUT_CLASS}
              >
                <option value="X-Ray">X-Ray</option>
                <option value="CT">CT</option>
                <option value="MRI">MRI</option>
                <option value="DXA">DXA</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-bold text-palette-dark mb-1">
                Default Viewer Overlay Opacity ({Math.round(application.defaultViewerOpacity * 100)}%)
              </label>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={application.defaultViewerOpacity}
                onChange={(e) =>
                  setApplication({
                    ...application,
                    defaultViewerOpacity: Number(e.target.value),
                  })
                }
                className="w-full accent-palette-navy"
              />
            </div>
            <label className="flex items-center gap-2.5 text-xs text-palette-dark">
              <input
                type="checkbox"
                checked={application.compactSidebar}
                onChange={(e) =>
                  setApplication({ ...application, compactSidebar: e.target.checked })
                }
                className="accent-palette-navy"
              />
              <span>Start with compact collapsed sidebar</span>
            </label>
            <Button type="submit" icon={faSave} loading={savingPrefs}>
              Save Application Preferences
            </Button>
          </form>
        </Card>
      )}

      {tab === 'users' && hasRole('admin') && (
        <Card title="Administrator User Management">
          <div className="overflow-x-auto">
            <table className="w-full text-sm text-left">
              <thead>
                <tr className="border-b border-palette-steel/30 text-xs text-palette-steel">
                  <th className="py-2 pr-3 font-bold">Name</th>
                  <th className="py-2 pr-3 font-bold">Email</th>
                  <th className="py-2 pr-3 font-bold">Role</th>
                  <th className="py-2 pr-3 font-bold">Status</th>
                  <th className="py-2 text-right font-bold">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-palette-steel/20">
                {usersList.map((u) => (
                  <tr key={u._id} className="hover:bg-palette-ice/30 transition-colors">
                    <td className="py-2.5 pr-3 font-medium text-palette-dark">{u.fullName}</td>
                    <td className="py-2.5 pr-3 text-xs text-palette-steel">{u.email}</td>
                    <td className="py-2.5 pr-3">
                      <Badge label={u.role} />
                    </td>
                    <td className="py-2.5 pr-3">
                      <Badge
                        label={u.isActive ? 'Active' : 'Inactive'}
                        variant={u.isActive ? 'Completed' : 'Failed'}
                      />
                    </td>
                    <td className="py-2.5 text-right">
                      {u._id !== user._id && (
                        <Button
                          size="sm"
                          variant="outline"
                          onClick={() => toggleUserStatus(u)}
                        >
                          {u.isActive ? 'Deactivate' : 'Activate'}
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      {tab === 'system' && (
        <Card title="System & Integration Information">
          {!systemInfo ? (
            <p className="text-xs text-palette-steel">Loading system metadata...</p>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs">
              <div className="p-3 rounded bg-palette-ice/35 border border-palette-steel/35">
                <div className="text-palette-steel">Platform Version</div>
                <div className="font-bold text-palette-dark mt-0.5">
                  {systemInfo.platform} v{systemInfo.version}
                </div>
              </div>
              <div className="p-3 rounded bg-palette-ice/35 border border-palette-steel/35">
                <div className="text-palette-steel">Storage Abstraction</div>
                <div className="font-bold text-palette-dark mt-0.5 uppercase">
                  {systemInfo.storageProvider} (Max {systemInfo.maxFileSizeMb} MB)
                </div>
              </div>
              <div className="p-3 rounded bg-palette-ice/35 border border-palette-steel/35">
                <div className="text-palette-steel">AI Integration Provider</div>
                <div className="font-bold text-palette-dark mt-0.5 uppercase">
                  {systemInfo.ai?.provider} — {systemInfo.ai?.modeDescription}
                </div>
              </div>
              <div className="p-3 rounded bg-palette-ice/35 border border-palette-steel/35">
                <div className="text-palette-steel">Supported Formats & DICOM</div>
                <div className="font-bold text-palette-dark mt-0.5">
                  {systemInfo.supportedFormats?.join(', ')} • {systemInfo.dicomReadiness}
                </div>
              </div>
            </div>
          )}
        </Card>
      )}
    </div>
  );
}
