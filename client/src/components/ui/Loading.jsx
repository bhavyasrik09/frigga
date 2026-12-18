import { Loader2 } from 'lucide-react';

const SPINNER_SIZES = {
  sm: 'h-4 w-4',
  md: 'h-6 w-6',
  lg: 'h-9 w-9',
};

export function Spinner({ size = 'md', className = '' }) {
  return (
    <Loader2
      className={`animate-spin text-indigo-600 dark:text-indigo-400 ${SPINNER_SIZES[size] || SPINNER_SIZES.md} ${className}`}
      aria-label="Loading"
    />
  );
}

export function LoadingState({ label = 'Loading...', className = '' }) {
  return (
    <div
      className={`flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-slate-200 bg-white py-12 text-center dark:border-slate-800 dark:bg-slate-900 ${className}`}
    >
      <Spinner size="lg" />
      <p className="text-sm font-medium text-slate-500 dark:text-slate-400">{label}</p>
    </div>
  );
}

export function Skeleton({ className = 'h-4 w-full' }) {
  return (
    <div className={`animate-pulse rounded-md bg-slate-200/80 dark:bg-slate-800 ${className}`} />
  );
}

export function CardSkeleton() {
  return (
    <div className="space-y-3 rounded-xl border border-slate-200 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900">
      <div className="flex items-center justify-between">
        <Skeleton className="h-4 w-28" />
        <Skeleton className="h-5 w-16 rounded-full" />
      </div>
      <Skeleton className="h-3.5 w-3/4" />
      <Skeleton className="h-3.5 w-1/2" />
      <div className="flex items-center gap-2 pt-2">
        <Skeleton className="h-6 w-6 rounded-full" />
        <Skeleton className="h-3 w-24" />
      </div>
    </div>
  );
}

export default LoadingState;
