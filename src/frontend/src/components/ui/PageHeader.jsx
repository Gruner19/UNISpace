/**
 * PageHeader.jsx — Encabezado de página estilo Mockup
 */
export function PageHeader({ title, subtitle, actions, children, style = {} }) {
  return (
    <div
      style={{
        display: 'flex',
        justifyContent: 'space-between',
        alignItems: 'flex-start',
        gap: 'var(--space-4)',
        flexWrap: 'wrap',
        marginBottom: 'var(--space-6)',
        ...style,
      }}
    >
      <div style={{ flex: 1, minWidth: '200px' }}>
        <h1 style={{ margin: '0 0 var(--space-1)', fontSize: 'var(--font-size-3xl)', fontWeight: 600, letterSpacing: '-0.01em', color: 'var(--color-text-primary)' }}>
          {title}
        </h1>
        {subtitle && (
          <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
            {subtitle}
          </p>
        )}
        {children}
      </div>
      {actions && <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-3)', flexWrap: 'wrap' }}>{actions}</div>}
    </div>
  );
}

export default PageHeader;