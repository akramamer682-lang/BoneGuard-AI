import { useEffect, useRef, useState } from 'react';
import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCheck, faChevronDown, faPalette } from '@fortawesome/free-solid-svg-icons';
import { useTheme } from '../../context/ThemeContext';

export function ThemeSwitcher({ variant = 'navbar', className = '' }) {
  const { theme, setTheme, themes, activeTheme } = useTheme();
  const [open, setOpen] = useState(false);
  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (containerRef.current && !containerRef.current.contains(event.target)) {
        setOpen(false);
      }
    };
    const handleKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleSelect = (themeId) => {
    setTheme(themeId);
    setOpen(false);
  };

  const triggerClasses =
    variant === 'light'
      ? 'bg-white text-palette-dark border border-palette-steel/60 hover:bg-palette-mint'
      : 'bg-palette-navy text-white border border-palette-steel/60 hover:bg-palette-steel/80';

  return (
    <div className={`relative ${className}`} ref={containerRef}>
      <button
        type="button"
        onClick={() => setOpen((prev) => !prev)}
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-label={`Switch color theme (current: ${activeTheme.name})`}
        data-testid="theme-switcher-button"
        className={`inline-flex items-center gap-2 px-2.5 py-1.5 rounded-md text-xs font-medium transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-palette-ice/70 ${triggerClasses}`}
      >
        <FontAwesomeIcon icon={faPalette} className="text-xs opacity-90" />
        <span className="hidden sm:inline max-w-[100px] truncate">{activeTheme.name}</span>
        <span className="flex items-center gap-0.5" aria-hidden="true">
          {activeTheme.swatches.slice(0, 3).map((hex) => (
            <span
              key={hex}
              className="w-2.5 h-2.5 rounded-full border border-white/60"
              style={{ backgroundColor: hex }}
            />
          ))}
        </span>
        <FontAwesomeIcon
          icon={faChevronDown}
          className={`text-[10px] transition-transform duration-150 ${open ? 'rotate-180' : ''}`}
        />
      </button>

      {open && (
        <div
          role="listbox"
          aria-label="Available color themes"
          className="absolute right-0 mt-2 w-64 bg-white text-palette-dark border border-palette-steel/60 rounded-md shadow-elevated p-2 z-50 dropdown-enter"
        >
          <div className="px-2 py-1.5 mb-1 border-b border-palette-steel/25 flex items-center justify-between">
            <span className="text-[11px] font-bold uppercase tracking-wider text-palette-navy">
              Color Theme
            </span>
            <span className="text-[11px] text-palette-steel">Instant apply</span>
          </div>

          <div className="space-y-1">
            {themes.map((item) => {
              const isActive = item.id === theme;
              return (
                <button
                  key={item.id}
                  type="button"
                  role="option"
                  aria-selected={isActive}
                  data-testid={`theme-option-${item.id}`}
                  onClick={() => handleSelect(item.id)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelect(item.id);
                    }
                  }}
                  className={`w-full flex items-center justify-between gap-2.5 px-2.5 py-2 rounded-md text-left transition-colors duration-150 focus:outline-none focus:ring-2 focus:ring-palette-steel/60 ${
                    isActive
                      ? 'bg-palette-ice/65 text-palette-dark border border-palette-steel/60'
                      : 'hover:bg-palette-mint/80 text-palette-dark border border-transparent'
                  }`}
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold truncate">{item.name}</span>
                      {isActive && (
                        <span className="text-[10px] px-1.5 py-0.5 rounded bg-palette-dark text-white font-medium">
                          Active
                        </span>
                      )}
                    </div>
                    <p className="text-[11px] text-palette-steel truncate mt-0.5">
                      {item.description}
                    </p>
                    <div className="flex items-center gap-1 mt-1.5" aria-hidden="true">
                      {item.swatches.map((hex) => (
                        <span
                          key={hex}
                          className="w-4 h-2.5 rounded-sm border border-black/15"
                          style={{ backgroundColor: hex }}
                        />
                      ))}
                    </div>
                  </div>
                  <span className="w-4 flex-shrink-0 text-right text-palette-navy">
                    {isActive && <FontAwesomeIcon icon={faCheck} className="text-xs" />}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
