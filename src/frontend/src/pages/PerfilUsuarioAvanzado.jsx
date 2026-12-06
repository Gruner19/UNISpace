/** PerfilUsuarioAvanzado.jsx — Tela de perfil de usuario avanzado (issue #15)
 *
 * Exibe as informações do usuário logado e fornece ações
 * de edição de perfil e configurações da conta.
 *
 * Nota: o backend ainda não expõe GET/PUT /api/v1/usuarios/profile,
 * por isso a edição é mantida apenas em estado local (protótipo).
 */

import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';

const inputStyle = {
  width: '100%',
  marginBottom: '0.75rem',
  padding: '0.5rem',
  backgroundColor: 'var(--color-surface-subtle)',
  color: 'var(--color-text-primary)',
  border: '1px solid var(--color-border)',
  borderRadius: '0.375rem',
  boxSizing: 'border-box',
};

const primaryBtnStyle = {
  width: '100%',
  padding: '0.625rem 1rem',
  backgroundColor: 'var(--color-primary)',
  color: 'var(--color-text-white)',
  border: '1px solid var(--color-border)',
  borderRadius: '0.375rem',
  fontWeight: 600,
};

const secondaryBtnStyle = {
  width: '100%',
  marginTop: '0.5rem',
  padding: '0.625rem 1rem',
  backgroundColor: 'var(--color-surface-subtle)',
  color: 'var(--color-text-primary)',
  border: '1px solid var(--color-border)',
  borderRadius: '0.375rem',
  fontWeight: 600,
};

export function PerfilUsuarioAvanzado() {
  const { usuario, sair } = useAuth();
  const navigate = useNavigate();

  // Hooks sempre antes de qualquer retorno condicional (Rules of Hooks).
  const [editando, setEditando] = useState(false);
  const [nome, setNome] = useState(usuario?.nome || '');
  const [email, setEmail] = useState(usuario?.emailInstitucional || '');
  const [telefone, setTelefone] = useState(usuario?.telefone || '');
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [erroSenha, setErroSenha] = useState('');
  const [salvo, setSalvo] = useState(false);

  if (!usuario) {
    return null;
  }

  const handleSalvarPerfil = (e) => {
    e.preventDefault();
    setSalvo(true);
    setEditando(false);
  };

  const handleTrocarSenha = (e) => {
    e.preventDefault();
    if (novaSenha !== confirmarSenha) {
      setErroSenha('As senhas não coincidem.');
      return;
    }
    if (novaSenha.length < 6) {
      setErroSenha('A senha deve ter no mínimo 6 caracteres.');
      return;
    }
    setErroSenha('');
    setSenhaAtual('');
    setNovaSenha('');
    setConfirmarSenha('');
    setSalvo(true);
  };

  return (
    <div style={{ padding: '2rem', minHeight: '100vh' }}>
      <div style={{ textAlign: 'center', marginBottom: '2rem' }}>
        <img
          src={`https://ui-avatars.com/api/?name=${encodeURIComponent(
            usuario.nome || 'Usuario'
          )}&background=0075ca&color=fff`}
          alt={usuario.nome || ''}
          style={{ width: '100px', height: '100px', borderRadius: '50%', objectFit: 'cover' }}
        />
        <h2 style={{ marginTop: '1rem', textAlign: 'center' }}>{usuario.nome}</h2>
        <p style={{ textAlign: 'center', color: 'var(--color-text-secondary)', marginBottom: '2rem' }}>
          {usuario.emailInstitucional}
        </p>
      </div>

      {salvo && (
        <p style={{ textAlign: 'center', marginBottom: '1rem' }} role="status">
          Alterações salvas.
        </p>
      )}

      {/* Seção: Informações Pessoais */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ marginBottom: '0.75rem' }}>Informações Pessoais</h3>
        {editando ? (
          <form onSubmit={handleSalvarPerfil}>
            <input
              style={inputStyle}
              type="text"
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Nome"
              required
            />
            <input
              style={inputStyle}
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Email institucional"
              required
            />
            <input
              style={inputStyle}
              type="tel"
              value={telefone}
              onChange={(e) => setTelefone(e.target.value)}
              placeholder="Telefone"
            />
            <button style={primaryBtnStyle} type="submit">
              Salvar alterações
            </button>
            <button
              style={secondaryBtnStyle}
              type="button"
              onClick={() => setEditando(false)}
            >
              Cancelar
            </button>
          </form>
        ) : (
          <div>
            <div style={{ display: 'flex', gap: '0.5rem', fontWeight: 600, marginBottom: '0.5rem' }}>
              <div style={{ width: '30%' }}>Nome</div>
              <div style={{ width: '30%' }}>Email</div>
              <div style={{ width: '25%' }}>Telefone</div>
              <div style={{ width: '15%' }}>Ações</div>
            </div>
            <div style={{ display: 'flex', gap: '0.5rem', alignItems: 'center' }}>
              <div style={{ width: '30%' }}>{nome || '—'}</div>
              <div style={{ width: '30%' }}>{email || '—'}</div>
              <div style={{ width: '25%' }}>{telefone || '—'}</div>
              <div style={{ width: '15%' }}>
                <button
                  type="button"
                  style={{ ...primaryBtnStyle, display: 'block', padding: '0.45rem 0.75rem' }}
                  onClick={() => setEditando(true)}
                >
                  Editar
                </button>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Seção: Trocar senha */}
      <form onSubmit={handleTrocarSenha} style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ marginBottom: '0.75rem' }}>Trocar senha</h3>
        <input
          style={inputStyle}
          type="password"
          value={senhaAtual}
          onChange={(e) => setSenhaAtual(e.target.value)}
          placeholder="Senha atual"
          autoComplete="current-password"
        />
        <input
          style={inputStyle}
          type="password"
          value={novaSenha}
          onChange={(e) => setNovaSenha(e.target.value)}
          placeholder="Nova senha"
          autoComplete="new-password"
        />
        <input
          style={inputStyle}
          type="password"
          value={confirmarSenha}
          onChange={(e) => setConfirmarSenha(e.target.value)}
          placeholder="Confirmar nova senha"
          autoComplete="new-password"
        />
        {erroSenha && (
          <p style={{ marginBottom: '0.75rem' }} role="alert">
            {erroSenha}
          </p>
        )}
        <button style={primaryBtnStyle} type="submit">
          Alterar senha
        </button>
      </form>

      {/* Seção: Estatísticas Rápidas (valores de exemplo do protótipo) */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ marginBottom: '0.75rem', textAlign: 'center' }}>Estatísticas</h3>
        <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem' }}>
          <div>
            <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--color-primary)' }}>12</div>
            <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>Reservas realizadas</div>
          </div>
          <div>
            <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--color-primary)' }}>3</div>
            <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>Espaços favoritos</div>
          </div>
          <div>
            <div style={{ fontSize: '2rem', fontWeight: 'bold', color: 'var(--color-primary)' }}>15/11/2026</div>
            <div style={{ fontSize: '0.875rem', color: 'var(--color-text-secondary)' }}>Última conexão</div>
          </div>
        </div>
      </div>

      {/* Seção: Ações */}
      <div>
        <button type="button" style={{ width: '100%', marginBottom: '0.5rem' }} onClick={() => setEditando(true)}>
          Editar perfil
        </button>
        <button type="button" style={{ width: '100%', color: 'var(--color-primary)' }} onClick={() => navigate('/notificacoes')}>
          Configurar notificações
        </button>
        <button type="button" style={{ width: '100%', marginTop: '0.5rem', color: 'var(--color-danger)' }} onClick={sair}>
          Encerrar sessão
        </button>
      </div>
    </div>
  );
}
