/**
 * AppShell.jsx — Layout shell estilo Astryx para UNISpace
 *
 * Fornece estrutura de aplicação com:
 * - Header fixo (TopNav) com marca, navegação principal, user menu
 * - Sidebar lateral (SideNav) para páginas admin
 * - Área de conteúdo responsiva
 * - Mobile-first: sidebar vira drawer em mobile
 */
import { NavLink, useNavigate, useLocation, Outlet } from 'react-router-dom';
import { useState } from 'react';
import { useAuth } from '../../context/AuthContext';
import '../../styles/app-shell.css';

export function AppShell() {
  const { usuario, sair } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isAdmin = usuario?.perfil === 'ADMINISTRADOR';
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleSair = () => {
    sair();
    navigate('/login', { replace: true });
  };

  // Determina se a rota atual é admin
  const isAdminRoute = location.pathname.startsWith('/admin');

  // Navegação principal (todos usuários)
  const mainNavLinks = [
    { path: '/agenda', label: 'Agenda', icon: '📅' },
    { path: '/minhas-reservas', label: 'Minhas Reservas', icon: '📋' },
    { path: '/perfil/avancado', label: 'Perfil', icon: '👤' },
    { path: '/notificacoes', label: 'Notificações', icon: '🔔' },
    { path: '/help/guia', label: 'Ajuda', icon: '❓' },
  ];

  // Navegação admin (sidebar)
  const adminNavLinks = [
    { path: '/admin/espacos', label: 'Espaços', icon: '⚙️' },
    { path: '/admin/aprovacoes', label: 'Aprovações', icon: '✅' },
  ];

  return (
    <div className="app-shell">
      {/* Mobile sidebar backdrop */}
      {sidebarOpen && (
        <div
          className="app-shell__backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Sidebar (SideNav) - apenas em rotas admin */}
      {isAdmin && (
        <aside
          className={`app-shell__sidebar ${sidebarOpen ? 'app-shell__sidebar--open' : ''}`}
          role="navigation"
          aria-label="Navegação administrativa"
        >
          <div className="app-shell__sidebar-header">
            <NavLink to="/admin/espacos" className="app-shell__sidebar-brand">
              <span className="app-shell__sidebar-icon">⚙️</span>
              <span>Admin UNISpace</span>
            </NavLink>
            <button
              className="app-shell__sidebar-close"
              onClick={() => setSidebarOpen(false)}
              aria-label="Fechar menu lateral"
            >
              ✕
            </button>
          </div>

          <nav className="app-shell__sidebar-nav">
            {adminNavLinks.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                className={({ isActive }) =>
                  `app-shell__sidebar-link ${isActive ? 'app-shell__sidebar-link--active' : ''}`
                }
                end={true}
                onClick={() => setSidebarOpen(false)}
              >
                <span className="app-shell__sidebar-link-icon" aria-hidden="true">{link.icon}</span>
                <span>{link.label}</span>
              </NavLink>
            ))}
          </nav>
        </aside>
      )}

      {/* Header (TopNav) */}
      <header className="app-shell__header" role="banner">
        <div className="app-shell__header-start">
          {/* Mobile menu toggle */}
          {isAdmin && (
            <button
              className="app-shell__menu-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Abrir menu lateral"
              aria-expanded={sidebarOpen}
            >
              ☰
            </button>
          )}

          <NavLink to="/agenda" className="app-shell__brand" aria-label="UNISpace - Página inicial">
            <span className="app-shell__brand-icon" aria-hidden="true">🏛️</span>
            <span className="app-shell__brand-text">UNISpace</span>
          </NavLink>
        </div>

        <nav className="app-shell__main-nav" role="navigation" aria-label="Navegação principal">
          {mainNavLinks.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              className={({ isActive }) =>
                `app-shell__nav-link ${isActive ? 'app-shell__nav-link--active' : ''}`
              }
              end={false}
            >
              <span className="app-shell__nav-link-icon" aria-hidden="true">{link.icon}</span>
              <span>{link.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="app-shell__header-end">
          {/* Admin badge & links no header (desktop only) */}
          {isAdmin && !isAdminRoute && (
            <div className="app-shell__admin-quicklinks" aria-label="Atalhos admin">
              {adminNavLinks.map((link) => (
                <NavLink
                  key={link.path}
                  to={link.path}
                  className="app-shell__admin-link"
                >
                  <span aria-hidden="true">{link.icon}</span>
                  {link.label}
                </NavLink>
              ))}
            </div>
          )}

          <div className="app-shell__user-menu">
            <span className="app-shell__user-name">{usuario?.nome}</span>
            <span
              className={`app-shell__user-badge ${isAdmin ? 'app-shell__user-badge--admin' : ''}`}
            >
              {isAdmin ? 'Admin' : 'Estudante'}
            </span>
            <button
              className="app-shell__logout-btn"
              onClick={handleSair}
              aria-label="Sair do sistema"
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      {/* Main content area */}
      <main className="app-shell__main" role="main">
        <div className="app-shell__content">
          <Outlet />
        </div>
      </main>
    </div>
  );
}

/**
 * AppShell com children (para rotas que não usam Outlet)
 */
export function AppShellWithChildren({ children }) {
  const { usuario, sair } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const isAdmin = usuario?.perfil === 'ADMINISTRADOR';
  const [sidebarOpen, setSidebarOpen] = useState(false);

  const handleSair = () => {
    sair();
    navigate('/login', { replace: true });
  };

  const isAdminRoute = location.pathname.startsWith('/admin');

  const mainNavLinks = [
    { path: '/agenda', label: 'Agenda', icon: '📅' },
    { path: '/minhas-reservas', label: 'Minhas Reservas', icon: '📋' },
    { path: '/perfil/avancado', label: 'Perfil', icon: '👤' },
    { path: '/notificacoes', label: 'Notificações', icon: '🔔' },
    { path: '/help/guia', label: 'Ajuda', icon: '❓' },
  ];

  const adminNavLinks = [
    { path: '/admin/espacos', label: 'Espaços', icon: '⚙️' },
    { path: '/admin/aprovacoes', label: 'Aprovações', icon: '✅' },
  ];

  return (
    <div className="app-shell">
      {sidebarOpen && (
        <div
          className="app-shell__backdrop"
          onClick={() => setSidebarOpen(false)}
          aria-hidden="true"
        />
      )}

      {isAdmin && (
        <aside
          className={`app-shell__sidebar ${sidebarOpen ? 'app-shell__sidebar--open' : ''}`}
          role="navigation"
          aria-label="Navegação administrativa"
        >
          <div className="app-shell__sidebar-header">
            <NavLink to="/admin/espacos" className="app-shell__sidebar-brand">
              <span className="app-shell__sidebar-icon">⚙️</span>
              <span>Admin UNISpace</span>
            </NavLink>
            <button
              className="app-shell__sidebar-close"
              onClick={() => setSidebarOpen(false)}
              aria-label="Fechar menu lateral"
            >
              ✕
            </button>
          </div>

          <nav className="app-shell__sidebar-nav">
            {adminNavLinks.map((link) => (
              <NavLink
                key={link.path}
                to={link.path}
                className={({ isActive }) =>
                  `app-shell__sidebar-link ${isActive ? 'app-shell__sidebar-link--active' : ''}`
                }
                end={true}
                onClick={() => setSidebarOpen(false)}
              >
                <span className="app-shell__sidebar-link-icon" aria-hidden="true">{link.icon}</span>
                <span>{link.label}</span>
              </NavLink>
            ))}
          </nav>
        </aside>
      )}

      <header className="app-shell__header" role="banner">
        <div className="app-shell__header-start">
          {isAdmin && (
            <button
              className="app-shell__menu-toggle"
              onClick={() => setSidebarOpen(true)}
              aria-label="Abrir menu lateral"
              aria-expanded={sidebarOpen}
            >
              ☰
            </button>
          )}

          <NavLink to="/agenda" className="app-shell__brand" aria-label="UNISpace - Página inicial">
            <span className="app-shell__brand-icon" aria-hidden="true">🏛️</span>
            <span className="app-shell__brand-text">UNISpace</span>
          </NavLink>
        </div>

        <nav className="app-shell__main-nav" role="navigation" aria-label="Navegação principal">
          {mainNavLinks.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              className={({ isActive }) =>
                `app-shell__nav-link ${isActive ? 'app-shell__nav-link--active' : ''}`
              }
              end={false}
            >
              <span className="app-shell__nav-link-icon" aria-hidden="true">{link.icon}</span>
              <span>{link.label}</span>
            </NavLink>
          ))}
        </nav>

        <div className="app-shell__header-end">
          {isAdmin && !isAdminRoute && (
            <div className="app-shell__admin-quicklinks" aria-label="Atalhos admin">
              {adminNavLinks.map((link) => (
                <NavLink
                  key={link.path}
                  to={link.path}
                  className="app-shell__admin-link"
                >
                  <span aria-hidden="true">{link.icon}</span>
                  {link.label}
                </NavLink>
              ))}
            </div>
          )}

          <div className="app-shell__user-menu">
            <span className="app-shell__user-name">{usuario?.nome}</span>
            <span
              className={`app-shell__user-badge ${isAdmin ? 'app-shell__user-badge--admin' : ''}`}
            >
              {isAdmin ? 'Admin' : 'Estudante'}
            </span>
            <button
              className="app-shell__logout-btn"
              onClick={handleSair}
              aria-label="Sair do sistema"
            >
              Sair
            </button>
          </div>
        </div>
      </header>

      <main className="app-shell__main" role="main">
        <div className="app-shell__content">
          {children}
        </div>
      </main>
    </div>
  );
}