/**
 * EmptyState.jsx — Estado vacío estilo Mockup
 */
export function EmptyState({ icon = '📭', title = 'Sin datos', message, action }) {
  return (
    <div
      style={{
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 'var(--space-12) var(--space-6)',
        textAlign: 'center',
      }}
    >
      <div style={{ fontSize: '2.5rem', marginBottom: 'var(--space-3)', opacity: 0.6 }} aria-hidden="true">{icon}</div>
      <h3 style={{ margin: '0 0 var(--space-2)', fontSize: 'var(--font-size-base)', fontWeight: 600, color: 'var(--color-text-secondary)' }}>
        {title}
      </h3>
      {message && (
        <p style={{ margin: '0 0 var(--space-4)', fontSize: 'var(--font-size-sm)', color: 'var(--color-text-muted)', maxWidth: '360px', lineHeight: 1.5 }}>
          {message}
        </p>
      )}
      {action}
    </div>
  );
}

export default EmptyState;