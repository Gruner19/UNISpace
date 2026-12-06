/**
 * MainLayout.jsx — Layout principal com navegação compartilhada
 *
 * Fornece header com navegação para todas as funcionalidades do sistema,
 * adaptada ao perfil do usuário (ESTUDANTE ou ADMINISTRADOR).
 */
import { NavLink, useNavigate } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';

const estilos = {
  layout: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: 'var(--color-bg)',
  },
  header: {
    backgroundColor: 'var(--color-4)',
    borderBottom: '1px solid var(--color-2)',
    color: 'var(--color-text-primary)',
    padding: '0 1.5rem',
    height: '64px',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
    position: 'sticky',
    top: 0,
    zIndex: 100,
  },
  brand: {
    fontSize: '1.25rem',
    fontWeight: 800,
    letterSpacing: '-0.025em',
    textDecoration: 'none',
    color: 'var(--color-text-primary)',
  },
  nav: {
    display: 'flex',
    alignItems: 'center',
    gap: '0.5rem',
  },
  navLink: {
    padding: '0.5rem 1rem',
    borderRadius: '0.375rem',
    fontSize: '0.875rem',
    fontWeight: 600,
    color: 'var(--color-text-secondary)',
    textDecoration: 'none',
    transition: 'all 0.15s ease',
    backgroundColor: 'transparent',
    border: '1px solid transparent',
  },
  navLinkActive: {
    color: 'var(--color-primary)',
    backgroundColor: 'var(--color-primary-bg)',
    borderColor: 'var(--color-primary-border)',
  },
  navLinkAdmin: {
    backgroundColor: 'var(--color-warning-bg)',
    color: 'var(--color-warning)',
    borderColor: 'var(--color-warning-border)',
  },
  userInfo: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
    fontSize: '0.875rem',
  },
  userBadge: {
    padding: '0.125rem 0.5rem',
    borderRadius: '9999px',
    fontSize: '0.7rem',
    fontWeight: 700,
    textTransform: 'uppercase',
    letterSpacing: '0.05em',
  },
  badgeAdmin: {
    backgroundColor: 'var(--color-warning-bg)',
    color: 'var(--color-warning)',
  },
  badgeStudent: {
    backgroundColor: 'var(--color-primary-bg)',
    color: 'var(--color-primary)',
  },
  logoutBtn: {
    padding: '0.375rem 0.875rem',
    backgroundColor: 'var(--color-3)',
    border: '1px solid var(--color-1)',
    borderRadius: '0.375rem',
    color: 'var(--color-text-primary)',
    fontSize: '0.875rem',
    fontWeight: 600,
    cursor: 'pointer',
    fontFamily: 'inherit',
    transition: 'all 0.15s ease',
  },
  main: {
    flex: 1,
    padding: '2rem 1.5rem',
    maxWidth: '1200px',
    margin: '0 auto',
    width: '100%',
  },
};

function MainLayout({ children }) {
  const { usuario, sair } = useAuth();
  const navigate = useNavigate();
  const isAdmin = usuario?.perfil === 'ADMINISTRADOR';

  const handleSair = () => {
    sair();
    navigate('/login', { replace: true });
  };

  // Links de navegação base para todos os usuários
  const navLinks = [
    { path: '/agenda', label: '📅 Agenda', exact: false },
    { path: '/minhas-reservas', label: '📋 Minhas Reservas', exact: false },
    { path: '/perfil/avancado', label: '👤 Perfil', exact: false },
    { path: '/notificacoes', label: '🔔 Notificações', exact: false },
    { path: '/help/guia', label: '❓ Ajuda', exact: false },
  ];

  // Links adicionais para administradores
  const adminNavLinks = [
    { path: '/admin/espacos', label: '⚙️ Admin Espaços', exact: false },
    { path: '/admin/aprovacoes', label: '✅ Aprovações', exact: false },
  ];

  return (
    <div style={estilos.layout}>
      <header style={estilos.header} role="banner">
        <NavLink to="/agenda" style={estilos.brand} aria-label="UNISpace - Página inicial">
          🏛️ UNISpace
        </NavLink>

        <nav style={estilos.nav} role="navigation" aria-label="Navegação principal">
          {navLinks.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              style={({ isActive }) => ({
                ...estilos.navLink,
                ...(isActive ? estilos.navLinkActive : {}),
              })}
              end={link.exact}
              aria-current={link.exact ? 'page' : undefined}
            >
              {link.label}
            </NavLink>
          ))}

          {isAdmin && (
            <>
              <span style={{ borderLeft: '1px solid var(--color-border)', height: '24px', marginLeft: '0.5rem', marginRight: '0.5rem' }} aria-hidden="true" />
              {adminNavLinks.map((link) => (
                <NavLink
                  key={link.path}
                  to={link.path}
                  style={({ isActive }) => ({
                    ...estilos.navLink,
                    ...estilos.navLinkAdmin,
                    ...(isActive ? { backgroundColor: 'var(--color-warning)', color: '#fff', borderColor: 'var(--color-warning)' } : {}),
                  })}
                  end={link.exact}
                  aria-current={link.exact ? 'page' : undefined}
                >
                  {link.label}
                </NavLink>
              ))}
            </>
          )}

          <div style={estilos.userInfo}>
            <span style={{ opacity: 0.8 }}>{usuario?.nome}</span>
            <span
              style={{
                ...estilos.userBadge,
                ...(isAdmin ? estilos.badgeAdmin : estilos.badgeStudent),
              }}
            >
              {isAdmin ? 'Admin' : 'Estudante'}
            </span>
            <button style={estilos.logoutBtn} onClick={handleSair} aria-label="Sair do sistema">
              Sair
            </button>
          </div>
        </nav>
      </header>

      <main style={estilos.main} role="main">
        {children}
      </main>
    </div>
  );
}

export { MainLayout };