const SIZE_MAP = {
  xs: 'h-6 w-6 text-[10px]',
  sm: 'h-8 w-8 text-xs',
  md: 'h-9 w-9 text-xs',
  lg: 'h-12 w-12 text-base',
};

/**
 * Circular initials avatar with Indigo/Violet gradient styling.
 */
export default function Avatar({ initials = 'DT', name = '', size = 'sm', className = '' }) {
  const computed =
    initials ||
    name
      .split(' ')
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0].toUpperCase())
      .join('') ||
    'DT';

  return (
    <div
      title={name || computed}
      className={[
        'inline-flex shrink-0 items-center justify-center rounded-full bg-gradient-to-br from-indigo-600 to-violet-600 font-semibold text-white',
        SIZE_MAP[size] || SIZE_MAP.sm,
        className,
      ].join(' ')}
    >
      {computed}
    </div>
  );
}

