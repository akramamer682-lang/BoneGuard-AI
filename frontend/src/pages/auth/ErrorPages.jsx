import { Link } from 'react-router-dom';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faExclamationTriangle, faLock, faServer, faArrowLeft } from '@fortawesome/free-solid-svg-icons';

function StatusScreen({ icon, code, title, description }) {
  return (
    <div className="min-h-screen bg-palette-dark flex items-center justify-center p-4">
      <div className="max-w-md w-full bg-white border border-palette-steel/40 rounded-md shadow-elevated p-8 text-center page-enter">
        <div className="w-12 h-12 rounded-full bg-palette-ice text-palette-navy flex items-center justify-center mx-auto mb-4">
          <FontAwesomeIcon icon={icon} className="text-xl" />
        </div>
        <div className="text-xs font-bold text-palette-steel uppercase tracking-wider">
          Error {code}
        </div>
        <h1 className="text-xl font-bold text-palette-dark mt-1 pr-1">{title}</h1>
        <p className="text-sm text-palette-steel mt-2 mb-6">{description}</p>
        <Link
          to="/dashboard"
          className="inline-flex items-center gap-2 px-4 py-2 rounded-md bg-palette-navy hover:bg-palette-dark text-white text-sm font-medium transition-all duration-200 hover:scale-[1.02] active:scale-[0.98]"
        >
          <FontAwesomeIcon icon={faArrowLeft} />
          <span>Return to Dashboard</span>
        </Link>
      </div>
    </div>
  );
}

export function NotFoundPage() {
  return (
    <StatusScreen
      icon={faExclamationTriangle}
      code="404"
      title="Page Not Found"
      description="The clinical workspace page you requested could not be located."
    />
  );
}

export function UnauthorizedPage() {
  return (
    <StatusScreen
      icon={faLock}
      code="403"
      title="Access Restricted"
      description="Your role does not have permission to access this resource."
    />
  );
}

export function ServerErrorPage() {
  return (
    <StatusScreen
      icon={faServer}
      code="500"
      title="Service Unavailable"
      description="An unexpected server error occurred. Please try again or contact support."
    />
  );
}
