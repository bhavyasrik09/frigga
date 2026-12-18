import { useId } from 'react';

function getFieldClasses(hasError, hasLeftIcon) {
  return [
    'w-full rounded-lg border bg-white text-sm text-slate-900 placeholder:text-slate-400',
    'dark:bg-slate-900 dark:text-slate-100 dark:placeholder:text-slate-500',
    'transition-colors duration-150 focus:outline-none focus:ring-2',
    hasLeftIcon ? 'pl-10 pr-3.5' : 'px-3.5',
    hasError
      ? 'border-rose-300 focus:border-rose-500 focus:ring-rose-500/20 dark:border-rose-700'
      : 'border-slate-300 focus:border-indigo-500 focus:ring-indigo-500/20 dark:border-slate-700 dark:focus:border-indigo-400',
    'disabled:bg-slate-50 disabled:text-slate-500 disabled:cursor-not-allowed dark:disabled:bg-slate-800/60 dark:disabled:text-slate-400',
  ].join(' ');
}

function FieldWrapper({ id, label, error, helperText, required, className = '', children }) {
  return (
    <div className={`space-y-1.5 ${className}`}>
      {label && (
        <label
          htmlFor={id}
          className="block text-sm font-medium text-slate-700 dark:text-slate-300"
        >
          {label}
          {required && <span className="ml-0.5 text-rose-500">*</span>}
        </label>
      )}
      {children}
      {error ? (
        <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{error}</p>
      ) : (
        helperText && <p className="text-xs text-slate-500 dark:text-slate-400">{helperText}</p>
      )}
    </div>
  );
}

/**
 * Standard single-line text input with label, optional leading icon, and error state.
 */
export function Input({
  id,
  label,
  error,
  helperText,
  required = false,
  leftIcon: LeftIcon,
  className = '',
  inputClassName = '',
  ...props
}) {
  const generatedId = useId();
  const fieldId = id || generatedId;

  return (
    <FieldWrapper
      id={fieldId}
      label={label}
      error={error}
      helperText={helperText}
      required={required}
      className={className}
    >
      <div className="relative">
        {LeftIcon && (
          <LeftIcon
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
            aria-hidden="true"
          />
        )}
        <input
          id={fieldId}
          required={required}
          className={`h-10 ${getFieldClasses(Boolean(error), Boolean(LeftIcon))} ${inputClassName}`}
          {...props}
        />
      </div>
    </FieldWrapper>
  );
}

/**
 * Multi-line textarea field sharing the DevTrack input styling and validation layout.
 */
export function Textarea({
  id,
  label,
  error,
  helperText,
  required = false,
  rows = 3,
  className = '',
  textareaClassName = '',
  ...props
}) {
  const generatedId = useId();
  const fieldId = id || generatedId;

  return (
    <FieldWrapper
      id={fieldId}
      label={label}
      error={error}
      helperText={helperText}
      required={required}
      className={className}
    >
      <textarea
        id={fieldId}
        rows={rows}
        required={required}
        className={`py-2.5 ${getFieldClasses(Boolean(error), false)} ${textareaClassName}`}
        {...props}
      />
    </FieldWrapper>
  );
}

/**
 * Native select dropdown styled consistently with Input and Textarea.
 */
export function Select({
  id,
  label,
  error,
  helperText,
  required = false,
  options = [],
  placeholder,
  className = '',
  selectClassName = '',
  children,
  ...props
}) {
  const generatedId = useId();
  const fieldId = id || generatedId;

  return (
    <FieldWrapper
      id={fieldId}
      label={label}
      error={error}
      helperText={helperText}
      required={required}
      className={className}
    >
      <select
        id={fieldId}
        required={required}
        className={`h-10 ${getFieldClasses(Boolean(error), false)} ${selectClassName}`}
        {...props}
      >
        {placeholder && <option value="">{placeholder}</option>}
        {options.map((opt) => (
          <option key={opt.value} value={opt.value}>
            {opt.label}
          </option>
        ))}
        {children}
      </select>
    </FieldWrapper>
  );
}

export default Input;
