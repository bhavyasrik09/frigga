/**
 * Elevated surface container with subtle border for grouping content in light and dark modes.
 */
export function Card({ children, className = '', padding = true, ...props }) {
  return (
    <div
      className={[
        'rounded-xl border border-slate-200/90 bg-white shadow-xs',
        'dark:border-slate-800 dark:bg-slate-900',
        padding ? 'p-5 sm:p-6' : '',
        className,
      ].join(' ')}
      {...props}
    >
      {children}
    </div>
  );
}

export function CardHeader({ children, className = '' }) {
  return <div className={`flex items-start justify-between gap-4 ${className}`}>{children}</div>;
}

export function CardTitle({ children, className = '' }) {
  return (
    <h3 className={`text-base font-semibold text-slate-900 dark:text-slate-100 ${className}`}>
      {children}
    </h3>
  );
}

export function CardDescription({ children, className = '' }) {
  return (
    <p className={`mt-1 text-sm text-slate-500 dark:text-slate-400 ${className}`}>
      {children}
    </p>
  );
}

export function CardContent({ children, className = '' }) {
  return <div className={`mt-4 ${className}`}>{children}</div>;
}

export function CardFooter({ children, className = '' }) {
  return (
    <div
      className={`mt-5 flex items-center justify-end gap-3 border-t border-slate-100 pt-4 dark:border-slate-800 ${className}`}
    >
      {children}
    </div>
  );
}

export default Card;
