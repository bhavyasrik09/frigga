import { Link } from 'react-router-dom';
import { ChevronRight, Home } from 'lucide-react';

/**
 * Breadcrumb trail for hierarchical navigation across workspace pages.
 */
export default function Breadcrumbs({ items = [] }) {
  if (!items.length) return null;

  return (
    <nav
      aria-label="Breadcrumb"
      className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400"
    >
      <Link
        to="/dashboard"
        className="inline-flex items-center gap-1 rounded px-1 py-0.5 transition-colors hover:text-indigo-600 dark:hover:text-indigo-400"
      >
        <Home className="h-3.5 w-3.5" />
        <span className="sr-only">Dashboard</span>
      </Link>

      {items.map((item, idx) => {
        const isLast = idx === items.length - 1;
        return (
          <div key={`${item.label}-${idx}`} className="flex items-center gap-1.5 min-w-0">
            <ChevronRight className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
            {item.to && !isLast ? (
              <Link
                to={item.to}
                className="truncate font-medium transition-colors hover:text-indigo-600 dark:hover:text-indigo-400"
              >
                {item.label}
              </Link>
            ) : (
              <span
                className="truncate font-semibold text-slate-700 dark:text-slate-200"
                aria-current="page"
              >
                {item.label}
              </span>
            )}
          </div>
        );
      })}
    </nav>
  );
}
