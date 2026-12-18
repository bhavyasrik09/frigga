import { ChevronLeft, ChevronRight } from 'lucide-react';
import Button from './Button';

/**
 * Server-driven pagination bar showing current item range and page controls.
 */
export default function Pagination({ pagination, onPageChange }) {
  if (!pagination || pagination.total === 0) return null;

  const { page, limit, total, totalPages, hasPrevPage, hasNextPage } = pagination;
  const start = (page - 1) * limit + 1;
  const end = Math.min(page * limit, total);
  const pages = Array.from({ length: totalPages }, (_, index) => index + 1);

  return (
    <div className="flex flex-col items-center justify-between gap-3 rounded-xl border border-slate-200 bg-white px-4 py-3 sm:flex-row dark:border-slate-800 dark:bg-slate-900">
      <p className="text-xs text-slate-500 dark:text-slate-400">
        Showing <span className="font-semibold text-slate-700 dark:text-slate-200">{start}</span> to{' '}
        <span className="font-semibold text-slate-700 dark:text-slate-200">{end}</span> of{' '}
        <span className="font-semibold text-slate-700 dark:text-slate-200">{total}</span> results
      </p>

      <div className="flex flex-wrap items-center gap-1.5">
        <Button
          variant="outline"
          size="sm"
          leftIcon={ChevronLeft}
          disabled={!hasPrevPage}
          onClick={() => onPageChange(page - 1)}
        >
          Prev
        </Button>

        {pages.map((pageNum) => (
          <button
            key={pageNum}
            type="button"
            onClick={() => onPageChange(pageNum)}
            aria-current={pageNum === page ? 'page' : undefined}
            className={[
              'h-8 min-w-8 rounded-lg px-2.5 text-xs font-medium transition-colors cursor-pointer',
              pageNum === page
                ? 'bg-indigo-600 text-white dark:bg-indigo-500'
                : 'border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 dark:border-slate-700 dark:bg-slate-900 dark:text-slate-300 dark:hover:bg-slate-800',
            ].join(' ')}
          >
            {pageNum}
          </button>
        ))}

        <Button
          variant="outline"
          size="sm"
          rightIcon={ChevronRight}
          disabled={!hasNextPage}
          onClick={() => onPageChange(page + 1)}
        >
          Next
        </Button>
      </div>
    </div>
  );
}
