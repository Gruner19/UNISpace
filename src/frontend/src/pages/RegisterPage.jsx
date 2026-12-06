/**
 * RegisterPage.jsx — Tela de Cadastro do UNISpace (T1.2)
 * Layout split consistente con el login.
 */
import { Link } from 'react-router-dom';
import { RegisterForm } from '../features/auth/RegisterForm';

import '../styles/login.css';

export function RegisterPage() {
  return (
    <main className="auth-layout" aria-label="Página de cadastro UNISpace">
      <section className="auth-hero" aria-label="Presentación UNISpace">
        <div className="auth-hero__brand">UNISpace</div>
        <div className="auth-hero__body">
          <h1 className="auth-hero__title">Crie sua conta</h1>
          <p className="auth-hero__text">
            Regístrese con su correo institucional para reservar ambientes,
            consultar disponibilidad y gestionar sus reservas.
          </p>
        </div>
        <div className="auth-hero__footer">Acceso exclusivo con correo institucional</div>
      </section>

      <section className="auth-main">
        <div className="login-card-container">
          <div className="login-card">
            <div className="login-brand">
              <h2 className="login-brand__title">Criar conta no UNISpace</h2>
              <p className="login-brand__subtitle">
                Preencha os dados abaixo com seu e-mail institucional
              </p>
            </div>

            <RegisterForm />

            <div style={{ textAlign: 'center', fontSize: 'var(--font-size-sm)' }}>
              <span style={{ color: 'var(--color-text-muted)' }}>Já tem uma conta? </span>
              <Link to="/login" style={{ color: 'var(--color-primary)', fontWeight: 600 }}>
                Faça login
              </Link>
            </div>
          </div>
        </div>
      </section>
    </main>
  );
}
