/**
 * RegisterForm.jsx — Formulário de cadastro de usuário (T1.2)
 *
 * Permite que um novo usuário da comunidade acadêmica crie uma conta.
 */
import { useState, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

import { registrar, validarEmailInstitucional, validarSenha } from '../../services/authService';
import { FormField } from '../../components/common/FormField';
import { AlertErro } from '../../components/common/AlertErro';
import { AlertSucesso } from '../../components/common/AlertSucesso';

function IconeUsuario() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M19 21v-2a4 4 0 0 0-4-4H9a4 4 0 0 0-4 4v2" />
      <circle cx="12" cy="7" r="4" />
    </svg>
  );
}

function IconeEmail() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="20" height="16" x="2" y="4" rx="2" />
      <path d="m22 7-8.97 5.7a1.94 1.94 0 0 1-2.06 0L2 7" />
    </svg>
  );
}

function IconeSenha() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
      <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
      <path d="M7 11V7a5 5 0 0 1 10 0v4" />
    </svg>
  );
}

const ESTADO_INICIAL = {
  nome: '',
  email: '',
  senha: '',
};

const ERROS_INICIAIS = {
  nome: '',
  email: '',
  senha: '',
};

export function RegisterForm() {
  const navigate = useNavigate();

  const [campos, setCampos] = useState(ESTADO_INICIAL);
  const [errosCampo, setErrosCampo] = useState(ERROS_INICIAIS);
  const [tocados, setTocados] = useState({ nome: false, email: false, senha: false });
  const [carregando, setCarregando] = useState(false);
  const [erroGlobal, setErroGlobal] = useState('');
  const [sucesso, setSucesso] = useState('');

  const validarCampo = useCallback((nome, valor) => {
    if (nome === 'nome') {
      return valor.trim() ? '' : 'O nome é obrigatório.';
    }
    if (nome === 'email') {
      const { valido, mensagem } = validarEmailInstitucional(valor);
      return valido ? '' : mensagem;
    }
    if (nome === 'senha') {
      const { valido, mensagem } = validarSenha(valor);
      return valido ? '' : mensagem;
    }
    return '';
  }, []);

  const handleChange = useCallback((e) => {
    const { name, value } = e.target;
    setCampos((prev) => ({ ...prev, [name]: value }));
    setErroGlobal('');

    if (tocados[name]) {
      setErrosCampo((prev) => ({
        ...prev,
        [name]: validarCampo(name, value),
      }));
    }
  }, [tocados, validarCampo]);

  const handleBlur = useCallback((e) => {
    const { name, value } = e.target;
    setTocados((prev) => ({ ...prev, [name]: true }));
    setErrosCampo((prev) => ({
      ...prev,
      [name]: validarCampo(name, value),
    }));
  }, [validarCampo]);

  const handleSubmit = useCallback(async (e) => {
    e.preventDefault();
    setTocados({ nome: true, email: true, senha: true });

    const erros = {
      nome: validarCampo('nome', campos.nome),
      email: validarCampo('email', campos.email),
      senha: validarCampo('senha', campos.senha),
    };
    setErrosCampo(erros);

    if (erros.nome || erros.email || erros.senha) return;

    setCarregando(true);
    try {
      await registrar(campos.nome, campos.email, campos.senha);
      setSucesso('Conta criada com sucesso! Faça login para continuar.');
      setTimeout(() => navigate('/login'), 1500);
    } catch (err) {
      setErroGlobal(err.message || 'Erro ao realizar cadastro.');
    } finally {
      setCarregando(false);
    }
  }, [campos, validarCampo, navigate]);

  return (
    <form onSubmit={handleSubmit} noValidate className="login-form">
      {erroGlobal && <AlertErro titulo="Falha no cadastro" mensagem={erroGlobal} />}
      {sucesso && <AlertSucesso titulo="Sucesso" mensagem={sucesso} />}

      <div className="login-form__fields">
        <FormField
          id="nome"
          label="Nome completo"
          required
          type="text"
          value={campos.nome}
          onChange={(e) => handleChange({ target: { name: 'nome', value: e.target.value } })}
          onBlur={(e) => handleBlur({ target: { name: 'nome', value: e.target.value } })}
          placeholder="Seu nome completo"
          error={tocados.nome ? errosCampo.nome : ''}
          icon={<IconeUsuario />}
        />

        <FormField
          id="email"
          label="E-mail institucional"
          required
          type="email"
          value={campos.email}
          onChange={(e) => handleChange({ target: { name: 'email', value: e.target.value } })}
          onBlur={(e) => handleBlur({ target: { name: 'email', value: e.target.value } })}
          placeholder="usuario@ufop.edu.br"
          error={tocados.email ? errosCampo.email : ''}
          icon={<IconeEmail />}
        />

        <FormField
          id="senha"
          label="Senha"
          required
          type="password"
          value={campos.senha}
          onChange={(e) => handleChange({ target: { name: 'senha', value: e.target.value } })}
          onBlur={(e) => handleBlur({ target: { name: 'senha', value: e.target.value } })}
          placeholder="••••••••"
          error={tocados.senha ? errosCampo.senha : ''}
          icon={<IconeSenha />}
        />
      </div>

      <button
        type="submit"
        className="btn btn--primary btn--full"
        disabled={carregando}
      >
        {carregando ? 'Cadastrando...' : 'Criar Conta'}
      </button>
    </form>
  );
}
