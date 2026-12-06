/**
 * RegisterPage.jsx — Tela de Cadastro do UNISpace (T1.2)
 */
import { Link } from 'react-router-dom';
import { RegisterForm } from '../features/auth/RegisterForm';
import { WaterRippleEffect } from '../components/common/WaterRippleEffect';

import '../styles/login.css';

export function RegisterPage() {
  return (
    <main className="login-page" aria-label="Página de cadastro UNISpace">
      <WaterRippleEffect />

      <div className="login-card-container">
        <section className="login-card">
          <div className="login-brand">
            <h1 className="login-brand__title">Criar Conta no UNIspace</h1>
            <p className="login-brand__subtitle">
              Preencha os dados abaixo com seu e-mail institucional
            </p>
          </div>

          <RegisterForm />

          <div style={{ marginTop: '1.5rem', textAlign: 'center' }}>
            <span style={{ color: 'var(--color-text-muted)' }}>
              Já tem uma conta?{' '}
            </span>
            <Link to="/login" style={{ color: 'var(--color-text-primary)', fontWeight: 600, textDecoration: 'underline' }}>
              Faça login
            </Link>
          </div>
        </section>
      </div>
    </main>
  );
}
