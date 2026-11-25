import { createContext, useContext, useState, useCallback } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import {
  faCheckCircle,
  faExclamationCircle,
  faExclamationTriangle,
  faInfoCircle,
  faTimes,
} from '@fortawesome/free-solid-svg-icons';

const ToastContext = createContext(null);

const TOAST_STYLES = {
  success: {
    container: 'bg-palette-dark border-l-palette-ice border-palette-steel text-white',
    icon: faCheckCircle,
    iconColor: 'text-palette-ice',
  },
  error: {
    container: 'bg-white border-l-red-700 border-red-300 text-palette-dark',
    icon: faExclamationCircle,
    iconColor: 'text-red-700',
  },
  warning: {
    container: 'bg-palette-navy border-l-palette-ice border-palette-steel text-white',
    icon: faExclamationTriangle,
    iconColor: 'text-palette-ice',
  },
  info: {
    container: 'bg-white border-l-palette-navy border-palette-steel text-palette-dark',
    icon: faInfoCircle,
    iconColor: 'text-palette-navy',
  },
};

export function ToastProvider({ children }) {
  const [toasts, setToasts] = useState([]);

  const removeToast = useCallback((id) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  }, []);

  const showToast = useCallback(
    (message, type = 'info', duration = 4500) => {
      const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
      setToasts((prev) => [...prev, { id, message, type }]);
      if (duration > 0) {
        setTimeout(() => removeToast(id), duration);
      }
    },
    [removeToast]
  );

  return (
    <ToastContext.Provider value={{ showToast }}>
      {children}
      <div
        aria-live="polite"
        className="fixed bottom-4 right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-2"
      >
        {toasts.map((toast) => {
          const style = TOAST_STYLES[toast.type] || TOAST_STYLES.info;
          return (
            <div
              key={toast.id}
              className={`pointer-events-auto flex items-start gap-3 p-3.5 rounded-md border-l-4 border shadow-card toast-enter ${style.container}`}
            >
              <FontAwesomeIcon icon={style.icon} className={`mt-0.5 ${style.iconColor}`} />
              <p className="text-sm flex-1 leading-snug">{toast.message}</p>
              <button
                type="button"
                onClick={() => removeToast(toast.id)}
                className="opacity-75 hover:opacity-100 transition-opacity"
                aria-label="Close notification"
              >
                <FontAwesomeIcon icon={faTimes} />
              </button>
            </div>
          );
        })}
      </div>
    </ToastContext.Provider>
  );
}

export function useToast() {
  const ctx = useContext(ToastContext);
  if (!ctx) throw new Error('useToast must be used inside ToastProvider');
  return ctx;
}
