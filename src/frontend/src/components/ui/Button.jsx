/**
 * Button.jsx — Botón base estilo Mockup
 * Variantes: primary, secondary, outline, ghost, danger
 * Tamaños: sm, md, lg
 */
import { forwardRef } from 'react';

const sizeStyles = {
  sm: { height: '32px', padding: '0 var(--space-3)', fontSize: 'var(--font-size-sm)' },
  md: { height: '40px', padding: '0 var(--space-4)', fontSize: 'var(--font-size-sm)' },
  lg: { height: '48px', padding: '0 var(--space-6)', fontSize: 'var(--font-size-base)' },
};

const variantStyles = {
  primary: {
    background: 'var(--color-primary)',
    color: '#FFFFFF',
    borderColor: 'var(--color-primary)',
  },
  secondary: {
    background: 'var(--color-surface)',
    color: 'var(--color-text-primary)',
    borderColor: 'var(--color-border)',
  },
  outline: {
    background: 'transparent',
    color: 'var(--color-primary)',
    borderColor: 'var(--color-primary)',
  },
  ghost: {
    background: 'transparent',
    color: 'var(--color-text-secondary)',
    borderColor: 'transparent',
  },
  danger: {
    background: 'var(--color-surface)',
    color: 'var(--color-error)',
    borderColor: 'var(--color-error-border)',
  },
};

const hoverStyles = {
  primary: { background: 'var(--color-primary-hover)', borderColor: 'var(--color-primary-hover)' },
  secondary: { background: 'var(--color-surface-subtle)' },
  outline: { background: 'var(--color-primary-bg)' },
  ghost: { background: 'var(--color-surface-subtle)', color: 'var(--color-text-primary)' },
  danger: { background: 'var(--color-error-bg)', borderColor: 'var(--color-error)' },
};

export const Button = forwardRef(function Button({
  variant = 'primary',
  size = 'md',
  children,
  disabled = false,
  loading = false,
  fullWidth = false,
  type = 'button',
  onClick,
  className = '',
  style = {},
  ...props
}, ref) {
  const isDisabled = disabled || loading;
  const base = variantStyles[variant] || variantStyles.primary;
  const sz = sizeStyles[size] || sizeStyles.md;

  const handleClick = (e) => {
    if (!isDisabled && onClick) onClick(e);
  };

  return (
    <button
      ref={ref}
      type={type}
      onClick={handleClick}
      disabled={isDisabled}
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 'var(--space-2)',
        fontFamily: 'inherit',
        fontWeight: 500,
        borderRadius: 'var(--radius-md)',
        border: '1px solid transparent',
        whiteSpace: 'nowrap',
        textDecoration: 'none',
        transition: 'all var(--transition-fast)',
        ...sz,
        ...base,
        ...(fullWidth ? { width: '100%' } : {}),
        opacity: isDisabled ? 0.5 : 1,
        cursor: isDisabled ? 'not-allowed' : 'pointer',
        ...style,
      }}
      onMouseEnter={(e) => {
        if (isDisabled) return;
        Object.assign(e.currentTarget.style, hoverStyles[variant] || {});
        props.onMouseEnter?.(e);
      }}
      onMouseLeave={(e) => {
        if (isDisabled) return;
        Object.assign(e.currentTarget.style, base);
        props.onMouseLeave?.(e);
      }}
      {...props}
    >
      {loading && (
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" style={{ animation: 'spin 1s linear infinite' }}>
          <circle cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="3" strokeLinecap="round" strokeDasharray="31.4 31.4" />
        </svg>
      )}
      {children}
    </button>
  );
});

Button.displayName = 'Button';

export default Button;