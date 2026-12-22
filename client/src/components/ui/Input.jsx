import { forwardRef } from 'react';

export const Input = forwardRef(
  ({ label, error, icon: Icon, rightElement, className = '', containerClass = '', ...props }, ref) => {
    return (
      <div className={`w-full ${containerClass}`}>
        {label && (
          <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {Icon && (
            <Icon className="w-4 h-4 text-slate-400 absolute left-3.5 pointer-events-none" />
          )}
          <input
            ref={ref}
            className={`input-field ${Icon ? 'pl-10' : ''} ${rightElement ? 'pr-11' : ''} ${error ? '!border-rose-500/70 focus:!shadow-[0_0_0_3px_rgba(244,63,94,0.18)]' : ''} ${className}`}
            {...props}
          />
          {rightElement && <div className="absolute right-2.5 flex items-center">{rightElement}</div>}
        </div>
        {error && <p className="mt-1 text-xs text-rose-400 font-medium">{error}</p>}
      </div>
    );
  }
);
Input.displayName = 'Input';

export const Textarea = forwardRef(
  ({ label, error, className = '', containerClass = '', rows = 3, ...props }, ref) => (
    <div className={`w-full ${containerClass}`}>
      {label && (
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
          {label}
        </label>
      )}
      <textarea
        ref={ref}
        rows={rows}
        className={`input-field resize-y ${error ? '!border-rose-500/70' : ''} ${className}`}
        {...props}
      />
      {error && <p className="mt-1 text-xs text-rose-400 font-medium">{error}</p>}
    </div>
  )
);
Textarea.displayName = 'Textarea';

export const Select = forwardRef(
  ({ label, error, options = [], children, className = '', containerClass = '', ...props }, ref) => (
    <div className={`w-full ${containerClass}`}>
      {label && (
        <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1.5">
          {label}
        </label>
      )}
      <select
        ref={ref}
        className={`input-field cursor-pointer ${error ? '!border-rose-500/70' : ''} ${className}`}
        {...props}
      >
        {options.length > 0
          ? options.map((opt) => (
              <option
                key={opt.value}
                value={opt.value}
                className="bg-white text-slate-900 dark:bg-slate-900 dark:text-slate-100"
              >
                {opt.label}
              </option>
            ))
          : children}
      </select>
      {error && <p className="mt-1 text-xs text-rose-400 font-medium">{error}</p>}
    </div>
  )
);
Select.displayName = 'Select';
