import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faFolderOpen, faSpinner } from '@fortawesome/free-solid-svg-icons';

export function EmptyState({ icon = faFolderOpen, title, description, action = null }) {
  return (
    <div className="text-center py-10 px-4 border border-dashed border-palette-steel/60 rounded-md bg-palette-ice/25 card-enter">
      <div className="w-11 h-11 rounded-full bg-palette-navy text-palette-ice flex items-center justify-center mx-auto mb-3 shadow-subtle">
        <FontAwesomeIcon icon={icon} className="text-lg" />
      </div>
      <h3 className="text-sm font-bold text-palette-dark">{title}</h3>
      {description && (
        <p className="text-xs text-palette-steel mt-1 max-w-md mx-auto">{description}</p>
      )}
      {action && <div className="mt-4">{action}</div>}
    </div>
  );
}

export function LoadingSpinner({ label = 'Loading data...' }) {
  return (
    <div className="flex flex-col items-center justify-center py-12 gap-2.5 text-palette-navy">
      <FontAwesomeIcon icon={faSpinner} spin className="text-2xl text-palette-steel" />
      <span className="text-sm font-medium">{label}</span>
    </div>
  );
}
