import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faSpinner } from '@fortawesome/free-solid-svg-icons';

export function Button({
  children,
  variant = 'primary',
  size = 'md',
  loading = false,
  disabled = false,
  icon = null,
  className = '',
  type = 'button',
  ...rest
}) {
  const variants = {
    primary:
      'bg-[var(--color-primary)] hover:bg-[var(--color-primary-hover)] text-white border border-[var(--color-primary-hover)] shadow-subtle',
    secondary:
      'bg-[var(--btn-secondary-bg)] hover:bg-[var(--btn-secondary-hover)] text-[var(--btn-secondary-text)] border border-[var(--btn-secondary-border)]',
    outline:
      'bg-white hover:bg-palette-ice/60 text-palette-dark border border-palette-steel',
    danger:
      'bg-red-700 hover:bg-red-800 text-white border border-red-800',
    ghost:
      'bg-transparent hover:bg-palette-ice/50 text-palette-dark border border-transparent',
  };

  const sizes = {
    sm: 'px-3.5 py-1.5 text-xs',
    md: 'px-4 py-2 text-sm',
    lg: 'px-5 py-2.5 text-sm',
  };

  return (
    <button
      type={type}
      disabled={disabled || loading}
      className={`inline-flex items-center justify-center gap-2 rounded-md font-medium transition-all duration-200 hover:scale-[1.02] active:scale-[0.98] disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100 ${variants[variant]} ${sizes[size]} ${className}`}
      {...rest}
    >
      {loading ? (
        <FontAwesomeIcon icon={faSpinner} spin />
      ) : icon ? (
        <FontAwesomeIcon icon={icon} className="transition-transform duration-200" />
      ) : null}
      <span>{children}</span>
    </button>
  );
}
