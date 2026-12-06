/**
 * Badge.jsx — Badge de estado estilo Mockup
 * Variantes: success (Livre/Confirmada), warning (Pendiente), error (Bloqueado/Cancelada), neutral (Ocupado), info (Admin/Estudante)
 */
const variants = {
  success: {
    color: 'var(--color-success)',
    background: 'var(--color-success-bg)',
    border: 'var(--color-success-border)',
  },
  warning: {
    color: 'var(--color-warning)',
    background: 'var(--color-warning-bg)',
    border: 'var(--color-warning-border)',
  },
  error: {
    color: 'var(--color-error)',
    background: 'var(--color-error-bg)',
    border: 'var(--color-error-border)',
  },
  neutral: {
    color: 'var(--color-text-secondary)',
    background: 'var(--color-surface-subtle)',
    border: 'var(--color-border)',
  },
  info: {
    color: 'var(--color-primary)',
    background: 'var(--color-primary-bg)',
    border: 'var(--color-primary-border)',
  },
};

export function Badge({ children, variant = 'neutral', className = '', style = {}, ...props }) {
  const v = variants[variant] || variants.neutral;
  return (
    <span
      className={className}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        padding: 'var(--space-1) var(--space-3)',
        borderRadius: 'var(--radius-full)',
        fontSize: 'var(--font-size-xs)',
        fontWeight: 500,
        color: v.color,
        backgroundColor: v.background,
        border: `1px solid ${v.border}`,
        whiteSpace: 'nowrap',
        ...style,
      }}
      {...props}
    >
      {children}
    </span>
  );
}

export default Badge;