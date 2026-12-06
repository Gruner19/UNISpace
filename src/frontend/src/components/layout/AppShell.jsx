/**
 * AppShell.jsx — Layout principal estilo Mockup
 *
 * Header fijo con marca, navegación principal, usuario y logout.
 * El contenido de la ruta se inyecta vía <Outlet /> (o children).
 */
import { NavLink, useNavigate, Outlet } from 'react-router-dom';
import { useAuth } from '../../context/AuthContext';
import '../../styles/app-shell.css';

export function AppShell({ children }) {
  const { usuario, sair } = useAuth();
  const navigate = useNavigate();
  const isAdmin = usuario?.perfil === 'ADMINISTRADOR';

  const handleSair = () => {
    sair();
    navigate('/login', { replace: true });
  };

  const links = [
    { path: '/inicio', label: 'Início' },
    { path: '/agenda', label: 'Agenda' },
    { path: '/minhas-reservas', label: 'Minhas reservas' },
    { path: '/historico', label: 'Histórico' },
    ...(isAdmin
      ? [
          { path: '/admin/espacos', label: 'Administração' },
          { path: '/admin/aprovacoes', label: 'Aprovações' },
          { path: '/admin/relatorios', label: 'Relatórios' },
        ]
      : []),
    { path: '/perfil/avancado', label: 'Perfil' },
    { path: '/help/guia', label: 'Ajuda' },
  ];

  return (
    <div className="app-shell">
      <header className="app-shell__header" role="banner">
        <NavLink to="/inicio" className="app-shell__brand" aria-label="UNISpace — Início">
          UNISpace
        </NavLink>

        <nav className="app-shell__nav" aria-label="Navegação principal">
          {links.map((link) => (
            <NavLink
              key={link.path}
              to={link.path}
              className={({ isActive }) =>
                `app-shell__nav-link${isActive ? ' app-shell__nav-link--active' : ''}`
              }
            >
              {link.label}
            </NavLink>
          ))}
        </nav>

        <div className="app-shell__user">
          {usuario?.nome && (
            <span className="app-shell__user-name" title={usuario.nome}>
              {usuario.nome}
            </span>
          )}
          <button type="button" className="app-shell__logout" onClick={handleSair}>
            Sair
          </button>
        </div>
      </header>

      <main className="app-shell__main" role="main">
        {children || <Outlet />}
      </main>

      {/* Botão flutuante de ajuda (mockup) */}
      <NavLink to="/help/guia" className="app-shell__help" aria-label="Ajuda">
        ?
      </NavLink>
    </div>
  );
}

export default AppShell;
