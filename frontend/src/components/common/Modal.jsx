import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faTimes } from '@fortawesome/free-solid-svg-icons';

export function Modal({ open, title, onClose, children, maxWidth = 'max-w-lg' }) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-palette-dark/65 backdrop-blur-[1px] p-4 modal-backdrop-enter"
      role="dialog"
      aria-modal="true"
    >
      <div
        className={`bg-white border border-palette-steel rounded-md shadow-elevated w-full ${maxWidth} max-h-[90vh] flex flex-col modal-panel-enter`}
      >
        <div className="px-5 py-3.5 bg-palette-dark text-white border-b border-palette-steel/40 rounded-t-md flex items-center justify-between">
          <h3 className="text-base font-bold pr-2">{title}</h3>
          <button
            type="button"
            onClick={onClose}
            className="text-palette-ice hover:text-white p-1 transition-transform duration-150 hover:scale-110"
            aria-label="Close dialog"
          >
            <FontAwesomeIcon icon={faTimes} />
          </button>
        </div>
        <div className="p-5 overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}
