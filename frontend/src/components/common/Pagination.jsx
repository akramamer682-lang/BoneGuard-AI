import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faChevronLeft, faChevronRight } from '@fortawesome/free-solid-svg-icons';
import { Button } from './Button';

export function Pagination({ page, totalPages, total, onPageChange }) {
  if (!totalPages || totalPages <= 1) return null;

  return (
    <div className="flex flex-wrap items-center justify-between gap-3 pt-4 border-t border-palette-steel/25 text-xs text-palette-steel">
      <span>
        Page <strong className="text-palette-dark">{page}</strong> of{' '}
        <strong className="text-palette-dark">{totalPages}</strong> ({total} total records)
      </span>
      <div className="flex items-center gap-2">
        <Button
          size="sm"
          variant="outline"
          icon={faChevronLeft}
          disabled={page <= 1}
          onClick={() => onPageChange(page - 1)}
        >
          Previous
        </Button>
        <Button
          size="sm"
          variant="outline"
          disabled={page >= totalPages}
          onClick={() => onPageChange(page + 1)}
        >
          <span>Next</span>
          <FontAwesomeIcon icon={faChevronRight} />
        </Button>
      </div>
    </div>
  );
}
