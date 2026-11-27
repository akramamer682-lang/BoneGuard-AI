import { useState, useEffect, useRef } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBars,
  faBell,
  faCalendarAlt,
  faChevronDown,
  faCog,
  faSearch,
  faSignOutAlt,
  faUserCircle,
} from '@fortawesome/free-solid-svg-icons';
import { useAuth } from '../../context/AuthContext';
import { dashboardService } from '../../services/dashboard.service';
import { ThemeSwitcher } from '../common/ThemeSwitcher';

const ROUTE_TITLES = [
  { prefix: '/dashboard', title: 'Clinical Dashboard', crumbs: ['Home', 'Dashboard'] },
  { prefix: '/patients/', title: 'Patient Record', crumbs: ['Home', 'Patients', 'Details'] },
  { prefix: '/patients', title: 'Patient Management', crumbs: ['Home', 'Patients'] },
  { prefix: '/studies/', title: 'Imaging Study Details', crumbs: ['Home', 'Imaging Studies', 'Study'] },
  { prefix: '/studies', title: 'Imaging Studies', crumbs: ['Home', 'Imaging Studies'] },
  { prefix: '/analysis/new', title: 'New AI Analysis', crumbs: ['Home', 'Analysis', 'New'] },
  { prefix: '/analysis/history', title: 'Analysis History', crumbs: ['Home', 'Analysis', 'History'] },
  { prefix: '/analysis/', title: 'AI Analysis Results', crumbs: ['Home', 'Analysis', 'Results'] },
  { prefix: '/reports/', title: 'Medical Report View', crumbs: ['Home', 'Reports', 'View'] },
  { prefix: '/reports', title: 'Medical Reports', crumbs: ['Home', 'Reports'] },
  { prefix: '/settings', title: 'Platform Settings', crumbs: ['Home', 'Settings'] },
  { prefix: '/profile', title: 'User Profile', crumbs: ['Home', 'Profile'] },
];

export function TopBar({ onOpenMobileMenu }) {
  const { user, logout } = useAuth();
  const location = useLocation();
  const navigate = useNavigate();

  const [quickSearch, setQuickSearch] = useState('');
  const [notifOpen, setNotifOpen] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [notifications, setNotifications] = useState([]);

  const notifRef = useRef(null);
  const menuRef = useRef(null);

  const meta =
    ROUTE_TITLES.find((r) => location.pathname.startsWith(r.prefix)) || {
      title: 'BoneGuard AI',
      crumbs: ['Home'],
    };

  const todayFormatted = new Date().toLocaleDateString('en-US', {
    weekday: 'short',
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (notifRef.current && !notifRef.current.contains(e.target)) setNotifOpen(false);
      if (menuRef.current && !menuRef.current.contains(e.target)) setMenuOpen(false);
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const toggleNotifications = async () => {
    const next = !notifOpen;
    setNotifOpen(next);
    if (next) {
      try {
        const items = await dashboardService.getRecentActivity();
        setNotifications(items || []);
      } catch {
        setNotifications([]);
      }
    }
  };

  const handleSearchSubmit = (e) => {
    e.preventDefault();
    const term = quickSearch.trim();
    if (!term) return;
    navigate(`/patients?search=${encodeURIComponent(term)}`);
    setQuickSearch('');
  };

  const initials = (user?.fullName || 'U')
    .split(' ')
    .map((p) => p[0])
    .join('')
    .slice(0, 2)
    .toUpperCase();

  return (
    <header className="sticky top-0 z-30 h-16 bg-palette-dark text-white border-b border-palette-steel/40 px-4 lg:px-6 flex items-center justify-between gap-4 shadow-subtle">
      <div className="flex items-center gap-3 min-w-0">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          className="lg:hidden p-2 rounded-md text-palette-ice hover:bg-palette-navy transition-colors"
          aria-label="Open navigation menu"
        >
          <FontAwesomeIcon icon={faBars} />
        </button>
        <div className="min-w-0">
          <h1 className="text-base sm:text-lg font-bold text-white truncate pr-1">
            {meta.title}
          </h1>
          <div className="hidden sm:flex items-center gap-1.5 text-xs text-palette-sky">
            {meta.crumbs.map((c, idx) => (
              <span key={c} className="flex items-center gap-1.5">
                {idx > 0 && <span>/</span>}
                <span className={idx === meta.crumbs.length - 1 ? 'text-palette-ice font-semibold' : ''}>
                  {c}
                </span>
              </span>
            ))}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-2 sm:gap-3">
        {/* Quick Patient Search */}
        <form onSubmit={handleSearchSubmit} className="hidden md:flex items-center relative">
          <FontAwesomeIcon
            icon={faSearch}
            className="absolute left-3 text-palette-sky text-xs"
          />
          <input
            type="text"
            value={quickSearch}
            onChange={(e) => setQuickSearch(e.target.value)}
            placeholder="Search patient..."
            className="pl-8 pr-3 py-1.5 w-48 lg:w-60 text-sm rounded-md border border-palette-steel/60 bg-palette-navy text-white placeholder:text-palette-sky/80 focus:outline-none focus:border-palette-ice transition-colors"
          />
        </form>

        {/* Theme Switcher */}
        <ThemeSwitcher />

        {/* Current Date */}
        <div className="hidden xl:flex items-center gap-2 text-xs text-palette-ice px-2.5 py-1.5 rounded-md bg-palette-navy border border-palette-steel/50">
          <FontAwesomeIcon icon={faCalendarAlt} className="text-palette-sky" />
          <span>{todayFormatted}</span>
        </div>

        {/* Notifications */}
        <div className="relative" ref={notifRef}>
          <button
            type="button"
            onClick={toggleNotifications}
            className="w-9 h-9 rounded-md border border-palette-steel/60 bg-palette-navy hover:bg-palette-steel text-palette-ice flex items-center justify-center transition-all duration-200 hover:scale-105"
            aria-label="Notifications"
          >
            <FontAwesomeIcon icon={faBell} />
          </button>
          {notifOpen && (
            <div className="absolute right-0 mt-2 w-80 bg-white text-palette-dark border border-palette-steel rounded-md shadow-elevated p-3 z-50 dropdown-enter">
              <div className="flex items-center justify-between pb-2 mb-2 border-b border-palette-steel/30">
                <span className="text-xs font-bold text-palette-navy uppercase tracking-wider">
                  Recent Activity
                </span>
                <span className="text-[11px] text-palette-steel">Latest updates</span>
              </div>
              {notifications.length === 0 ? (
                <p className="text-xs text-palette-steel py-4 text-center">
                  No recent notifications recorded.
                </p>
              ) : (
                <ul className="space-y-2 max-h-64 overflow-y-auto">
                  {notifications.slice(0, 8).map((n) => (
                    <li
                      key={n._id}
                      className="text-xs p-2 rounded bg-palette-ice/35 border border-palette-steel/25 transition-colors hover:bg-palette-ice/60"
                    >
                      <div className="font-semibold text-palette-dark">
                        {String(n.action || '').replace(/_/g, ' ')}
                      </div>
                      <div className="text-[11px] text-palette-steel mt-0.5">
                        {n.resourceType} • {new Date(n.timestamp).toLocaleString()}
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>
          )}
        </div>

        {/* User Account Dropdown */}
        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen(!menuOpen)}
            className="flex items-center gap-2.5 pl-1.5 pr-2.5 py-1 rounded-md border border-palette-steel/60 bg-palette-navy hover:bg-palette-steel/80 transition-all duration-200"
          >
            <div className="w-7 h-7 rounded-full bg-palette-ice text-palette-dark text-xs font-bold flex items-center justify-center not-italic">
              {initials}
            </div>
            <div className="hidden sm:block text-left">
              <div className="text-xs font-semibold text-white leading-tight max-w-[120px] truncate pr-1">
                {user?.fullName}
              </div>
              <div className="text-[11px] text-palette-ice capitalize leading-tight">
                {user?.role}
              </div>
            </div>
            <FontAwesomeIcon icon={faChevronDown} className="text-[10px] text-palette-ice" />
          </button>

          {menuOpen && (
            <div className="absolute right-0 mt-2 w-48 bg-white text-palette-dark border border-palette-steel rounded-md shadow-elevated py-1 z-50 dropdown-enter">
              <Link
                to="/profile"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 text-sm text-palette-dark hover:bg-palette-ice/60 transition-colors"
              >
                <FontAwesomeIcon icon={faUserCircle} className="text-palette-navy w-4" />
                <span>User Profile</span>
              </Link>
              <Link
                to="/settings"
                onClick={() => setMenuOpen(false)}
                className="flex items-center gap-2.5 px-3 py-2 text-sm text-palette-dark hover:bg-palette-ice/60 transition-colors"
              >
                <FontAwesomeIcon icon={faCog} className="text-palette-navy w-4" />
                <span>Settings</span>
              </Link>
              <div className="my-1 border-t border-palette-steel/25" />
              <button
                type="button"
                onClick={logout}
                className="w-full flex items-center gap-2.5 px-3 py-2 text-sm text-red-700 hover:bg-red-50 transition-colors"
              >
                <FontAwesomeIcon icon={faSignOutAlt} className="w-4" />
                <span>Sign Out</span>
              </button>
            </div>
          )}
        </div>
      </div>
    </header>
  );
}
