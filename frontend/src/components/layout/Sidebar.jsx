import { NavLink } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faBone,
  faChartLine,
  faUserInjured,
  faXRay,
  faBrain,
  faHistory,
  faFileMedical,
  faCog,
  faUserCircle,
  faSignOutAlt,
  faChevronLeft,
  faChevronRight,
  faTimes,
} from '@fortawesome/free-solid-svg-icons';
import { useAuth } from '../../context/AuthContext';

const NAV_ITEMS = [
  { to: '/dashboard', label: 'Dashboard', icon: faChartLine },
  { to: '/patients', label: 'Patients', icon: faUserInjured },
  { to: '/studies', label: 'Imaging Studies', icon: faXRay },
  { to: '/analysis/new', label: 'New Analysis', icon: faBrain },
  { to: '/analysis/history', label: 'Analysis History', icon: faHistory },
  { to: '/reports', label: 'Medical Reports', icon: faFileMedical },
  { to: '/settings', label: 'Settings', icon: faCog },
  { to: '/profile', label: 'User Profile', icon: faUserCircle },
];

export function Sidebar({
  collapsed,
  onToggleCollapse,
  mobileOpen,
  onCloseMobile,
}) {
  const { logout } = useAuth();

  const linkClass = ({ isActive }) =>
    `group flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium transition-all duration-200 ${
      isActive
        ? 'bg-palette-navy text-white border-l-4 border-palette-ice shadow-subtle'
        : 'text-palette-ice/85 hover:bg-palette-sky/20 hover:text-white border-l-4 border-transparent'
    } ${collapsed ? 'justify-center px-2' : ''}`;

  const content = (
    <div className="flex flex-col h-full bg-palette-dark text-white border-r border-palette-steel/35">
      {/* Brand Header */}
      <div className="h-16 px-4 border-b border-palette-steel/35 flex items-center justify-between">
        <div className="flex items-center gap-2.5 overflow-hidden">
          <div className="w-8 h-8 rounded-md bg-palette-navy border border-palette-steel text-palette-ice flex items-center justify-center flex-shrink-0 transition-transform duration-200 hover:scale-105">
            <FontAwesomeIcon icon={faBone} />
          </div>
          {!collapsed && (
            <div className="truncate pr-1">
              <div className="text-sm font-bold text-white tracking-wide">
                BoneGuard AI
              </div>
              <div className="text-[11px] text-palette-sky leading-none">
                Orthopedic Imaging
              </div>
            </div>
          )}
        </div>
        <button
          type="button"
          onClick={onToggleCollapse}
          className="hidden lg:inline-flex items-center justify-center w-7 h-7 rounded text-palette-sky hover:bg-palette-navy hover:text-palette-ice transition-all duration-200"
          aria-label={collapsed ? 'Expand sidebar' : 'Collapse sidebar'}
        >
          <FontAwesomeIcon icon={collapsed ? faChevronRight : faChevronLeft} className="text-xs" />
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          className="lg:hidden text-palette-ice hover:text-white p-1"
          aria-label="Close menu"
        >
          <FontAwesomeIcon icon={faTimes} />
        </button>
      </div>

      {/* Navigation */}
      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {NAV_ITEMS.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            onClick={onCloseMobile}
            title={collapsed ? item.label : undefined}
            className={linkClass}
          >
            <FontAwesomeIcon
              icon={item.icon}
              className="w-4 flex-shrink-0 transition-transform duration-200 group-hover:scale-110"
            />
            {!collapsed && <span className="truncate pr-1">{item.label}</span>}
          </NavLink>
        ))}
      </nav>

      {/* Logout */}
      <div className="p-3 border-t border-palette-steel/35">
        <button
          type="button"
          onClick={logout}
          title={collapsed ? 'Logout' : undefined}
          className={`group w-full flex items-center gap-3 px-3 py-2.5 rounded-md text-sm font-medium text-palette-ice hover:bg-red-900/40 hover:text-white transition-all duration-200 ${
            collapsed ? 'justify-center' : ''
          }`}
        >
          <FontAwesomeIcon
            icon={faSignOutAlt}
            className="w-4 flex-shrink-0 transition-transform duration-200 group-hover:scale-110"
          />
          {!collapsed && <span>Logout</span>}
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Sidebar */}
      <aside
        className={`hidden lg:block flex-shrink-0 transition-all duration-200 ${
          collapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div className="sticky top-0 h-screen">{content}</div>
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex modal-backdrop-enter">
          <div
            className="fixed inset-0 bg-palette-dark/70"
            onClick={onCloseMobile}
          />
          <aside className="relative z-50 w-64 h-full">{content}</aside>
        </div>
      )}
    </>
  );
}
