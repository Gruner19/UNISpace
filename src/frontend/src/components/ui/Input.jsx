/**
 * Input.jsx — Input base estilo Mockup
 */
import { forwardRef, useId } from 'react';

export const Input = forwardRef(function Input({
  label,
  error,
  hint,
  fullWidth = true,
  className = '',
  style = {},
  id,
  ...props
}, ref) {
  const generatedId = useId();
  const inputId = id || `input-${generatedId}`;
  const errorId = error ? `${inputId}-error` : undefined;
  const hintId = hint ? `${inputId}-hint` : undefined;

  return (
    <div style={{ width: fullWidth ? '100%' : 'auto', display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
      {label && (
        <label htmlFor={inputId} style={{ fontSize: 'var(--font-size-sm)', fontWeight: 500, color: 'var(--color-text-primary)' }}>
          {label}
        </label>
      )}
      <input
        ref={ref}
        id={inputId}
        style={{
          height: '40px',
          padding: '0 var(--space-3)',
          border: `1px solid ${error ? 'var(--color-error)' : 'var(--color-border)'}`,
          borderRadius: 'var(--radius-md)',
          fontSize: 'var(--font-size-sm)',
          fontFamily: 'inherit',
          background: 'var(--color-surface)',
          color: 'var(--color-text-primary)',
          width: '100%',
          boxSizing: 'border-box',
          outline: 'none',
          transition: 'border-color var(--transition-fast), box-shadow var(--transition-fast)',
          ...style,
        }}
        onFocus={(e) => {
          e.target.style.borderColor = error ? 'var(--color-error)' : 'var(--color-border-focus)';
          e.target.style.boxShadow = error ? 'var(--shadow-focus)' : '0 0 0 3px rgba(31, 58, 95, 0.15)';
          props.onFocus?.(e);
        }}
        onBlur={(e) => {
          e.target.style.borderColor = error ? 'var(--color-error)' : 'var(--color-border)';
          e.target.style.boxShadow = 'none';
          props.onBlur?.(e);
        }}
        aria-invalid={error ? 'true' : 'false'}
        aria-describedby={[errorId, hintId].filter(Boolean).join(' ') || undefined}
        {...props}
      />
      {error && (
        <span id={errorId} style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-error)' }}>{error}</span>
      )}
      {hint && !error && (
        <span id={hintId} style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>{hint}</span>
      )}
    </div>
  );
});

Input.displayName = 'Input';

export default Input;