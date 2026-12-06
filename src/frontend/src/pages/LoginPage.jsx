/**
 * LoginPage.jsx — Autenticación Institucional UNISpace
 *
 * Layout split estilo mockup: panel azul marino con la marca + panel de formulario.
 */
import { useEffect } from 'react';
import { useNavigate, useLocation, Link } from 'react-router-dom';

import { useAuth } from '../context/AuthContext';
import { LoginForm } from '../features/auth/LoginForm';

import '../styles/login.css';

export function LoginPage() {
  const { autenticado } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (autenticado) {
      const destino = location.state?.from?.pathname || '/agenda';
      navigate(destino, { replace: true });
    }
  }, [autenticado, navigate, location]);

  if (autenticado) return null;

  return (
    <main className="auth-layout" aria-label="Página de login UNISpace">
      {/* Panel de marca */}
      <section className="auth-hero" aria-label="Presentación UNISpace">
        <div className="auth-hero__brand">UNISpace</div>
        <div className="auth-hero__body">
          <h1 className="auth-hero__title">Bem-vindo ao UNISpace</h1>
          <p className="auth-hero__text">
            Gestión y reserva de ambientes universitarios. Consulte disponibilidad,
            reserve espacios y gestione bloqueos en un solo lugar.
          </p>
        </div>
        <div className="auth-hero__footer">Acceso exclusivo con correo institucional</div>
      </section>

      {/* Panel de formulario */}
      <section className="auth-main">
        <div className="login-card-container">
          <div className="login-card">
            <div className="login-brand">
              <h2 className="login-brand__title">Iniciar sesión</h2>
              <p className="login-brand__subtitle">
                Ingrese con su cuenta institucional para continuar
              </p>
            </div>

            <LoginForm />

            <div style={{ textAlign: 'center', fontSize: 'var(--font-size-sm)' }}>
              <span style={{ color: 'var(--color-text-muted)' }}>¿Aún no tiene cuenta? </span>
              <Link to="/registrar" style={{ color: 'var(--color-primary)', fontWeight: 600 }}>
                Crear cuenta
              </Link>
            </div>

            <aside className="institutional-badge" aria-label="Información institucional">
              <svg
                className="institutional-badge__icon"
                width="16"
                height="16"
                viewBox="0 0 24 24"
                fill="none"
                stroke="currentColor"
                strokeWidth="2"
                strokeLinecap="round"
                strokeLinejoin="round"
                aria-hidden="true"
              >
                <circle cx="12" cy="12" r="10" />
                <path d="M12 16v-4" />
                <path d="M12 8h.01" />
              </svg>
              <span>
                Acesso exclusivo para discentes e docentes cadastrados (ex.:{' '}
                <code>@ufop.edu.br</code> ou <code>@unitru.edu.pe</code>).
              </span>
            </aside>
          </div>

          <footer className="login-footer">
            <p className="login-footer__text">
              © {new Date().getFullYear()} UNISpace — Sistema de Gestão e Reserva de Espaços
            </p>
            <p className="login-footer__subtext">Plataforma Acadêmica Centralizada</p>
          </footer>
        </div>
      </section>
    </main>
  );
}
