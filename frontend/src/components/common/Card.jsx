export function Card({
  title,
  subtitle,
  actions,
  children,
  className = '',
  interactive = false,
}) {
  return (
    <div
      className={`bg-white border border-palette-steel/35 rounded-md shadow-subtle card-enter transition-all duration-200 ${
        interactive ? 'hover:scale-[1.015] hover:shadow-card hover:border-palette-sky' : ''
      } ${className}`}
    >
      {(title || actions) && (
        <div className="px-5 py-3.5 border-b border-palette-steel/25 bg-palette-ice/25 flex flex-wrap items-center justify-between gap-2 rounded-t-md">
          <div>
            {title && (
              <h2 className="text-base font-bold text-palette-dark pr-1">{title}</h2>
            )}
            {subtitle && (
              <p className="text-xs text-palette-steel mt-0.5 pr-1">{subtitle}</p>
            )}
          </div>
          {actions && <div className="flex items-center gap-2">{actions}</div>}
        </div>
      )}
      <div className="p-5">{children}</div>
    </div>
  );
}
