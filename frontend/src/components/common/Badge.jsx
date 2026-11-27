const VARIANT_MAP = {
  Completed: 'bg-palette-ice text-palette-dark border-palette-steel',
  approved: 'bg-palette-ice text-palette-dark border-palette-steel',
  reviewed: 'bg-palette-ice text-palette-navy border-palette-steel',
  real: 'bg-[var(--color-primary)] text-white border-[var(--color-primary-hover)]',
  Processing: 'bg-palette-sky/35 text-palette-dark border-palette-steel',
  Queued: 'bg-palette-sky/25 text-palette-navy border-palette-sky',
  Uploaded: 'bg-palette-ice/70 text-palette-navy border-palette-sky',
  uploaded: 'bg-palette-ice/70 text-palette-navy border-palette-sky',
  pending_review: 'bg-palette-sky/30 text-palette-dark border-palette-steel',
  in_analysis: 'bg-palette-sky/35 text-palette-dark border-palette-steel',
  mock: 'bg-palette-navy/10 text-palette-navy border-palette-steel',
  Draft: 'bg-white text-palette-steel border-palette-sky',
  draft: 'bg-white text-palette-steel border-palette-sky',
  Failed: 'bg-red-100 text-red-900 border-red-400',
  requires_revision: 'bg-red-100 text-red-900 border-red-400',
};

export function Badge({ label, variant, className = '' }) {
  const key = variant || label;
  const colors =
    VARIANT_MAP[key] || 'bg-palette-ice/50 text-palette-dark border-palette-steel/50';

  return (
    <span
      className={`inline-flex items-center px-2.5 py-0.5 rounded text-xs font-medium border transition-colors duration-150 ${colors} ${className}`}
    >
      {String(label || '').replace(/_/g, ' ')}
    </span>
  );
}
