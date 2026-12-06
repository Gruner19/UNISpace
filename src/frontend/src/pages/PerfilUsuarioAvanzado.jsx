/**
 * PerfilUsuarioAvanzado.jsx — Perfil do usuário (issue #15)
 *
 * Diseño Mockup: avatar com iniciais, cards em duas colunas (dados pessoais e
 * troca de senha), estatísticas e ações da conta.
 *
 * Nota: o backend ainda não expõe GET/PUT /api/v1/usuarios/profile, por isso a
 * edição é mantida apenas em estado local (protótipo).
 */
import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { Button } from '../components/ui/Button';
import { Input } from '../components/ui/Input';
import { getMinhasReservas } from '../services/reservationService';

const cardStyle = {
  border: '1px solid var(--color-border)',
  borderRadius: 'var(--radius-lg)',
  background: 'var(--color-surface)',
  padding: 'var(--space-6)',
  display: 'flex',
  flexDirection: 'column',
};

const rowStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  gap: 'var(--space-4)',
  padding: '14px 0',
  borderTop: '1px solid var(--color-border-subtle)',
  fontSize: 'var(--font-size-sm)',
};

function iniciais(nome) {
  if (!nome) return '?';
  return nome
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((parte) => parte[0])
    .join('')
    .toUpperCase();
}

export function PerfilUsuarioAvanzado() {
  const { usuario, sair } = useAuth();
  const navigate = useNavigate();

  const [editando, setEditando] = useState(false);
  const [nome, setNome] = useState(usuario?.nome || '');
  const [email, setEmail] = useState(usuario?.emailInstitucional || '');
  const [telefone, setTelefone] = useState(usuario?.telefone || '');
  const [senhaAtual, setSenhaAtual] = useState('');
  const [novaSenha, setNovaSenha] = useState('');
  const [confirmarSenha, setConfirmarSenha] = useState('');
  const [erroSenha, setErroSenha] = useState('');
  const [salvo, setSalvo] = useState(false);
  const [stats, setStats] = useState({ reservasRealizadas: 0, espacosFavoritos: 0, ultimaConexao: '—' });
  const [carregandoStats, setCarregandoStats] = useState(true);

  useEffect(() => {
    const carregarEstatisticas = async () => {
      try {
        const reservas = await getMinhasReservas(true);
        const reservasArray = Array.isArray(reservas) ? reservas : reservas.dados || [];
        
        // Reservas realizadas: count of CONFIRMED + CANCELLED (not including PENDING)
        const realizadas = reservasArray.filter(r => 
          ['CONFIRMED', 'CANCELLED', 'CANCELLED_BY_BLOCK'].includes(r.status) ||
          ['CONFIRMADA', 'CANCELADA', 'CANCELADA_BLOQUEIO'].includes(r.status)
        ).length;
        
        // Espacios favoritos: unique spaces reserved (CONFIRMED status)
        const espacosUnicos = new Set(
          reservasArray
            .filter(r => r.status === 'CONFIRMADA' || r.status === 'CONFIRMED')
            .map(r => r.espacoId)
        ).size;
        
        // Última conexión: format user's criadoEm date or use today
        const ultimaConexao = usuario?.criadoEm 
          ? new Date(usuario.criadoEm).toLocaleDateString('pt-BR')
          : new Date().toLocaleDateString('pt-BR');
        
        setStats({
          reservasRealizadas: realizadas,
          espacosFavoritos: espacosUnicos,
          ultimaConexao
        });
      } catch (e) {
        // Keep default values on error
        console.error('Error loading stats:', e);
      } finally {
        setCarregandoStats(false);
      }
    };
    
    if (usuario) {
      carregarEstatisticas();
    }
  }, [usuario]);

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
    <>
      {/* Encabezado con avatar e iniciais */}
      <div style={{ display: 'flex', alignItems: 'center', gap: 'var(--space-5)', marginBottom: 'var(--space-6)' }}>
        <div
          aria-hidden="true"
          style={{
            width: '64px',
            height: '64px',
            borderRadius: '50%',
            background: 'var(--color-primary)',
            color: '#FFFFFF',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            fontSize: '1.375rem',
            fontWeight: 600,
            flexShrink: 0,
          }}
        >
          {iniciais(usuario.nome)}
        </div>
        <div>
          <h1 style={{ margin: '0 0 4px', fontSize: '1.625rem', fontWeight: 600 }}>{usuario.nome}</h1>
          <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
            Perfil de {usuario.perfil === 'ADMINISTRADOR' ? 'administrador' : 'estudante'} ·{' '}
            {usuario.emailInstitucional}
          </p>
        </div>
      </div>

      {salvo && (
        <p
          role="status"
          style={{
            marginBottom: 'var(--space-4)',
            padding: 'var(--space-3) var(--space-4)',
            borderRadius: 'var(--radius-md)',
            background: 'var(--color-success-bg)',
            border: '1px solid var(--color-success-border)',
            color: 'var(--color-success)',
            fontSize: 'var(--font-size-sm)',
          }}
        >
          Alterações salvas.
        </p>
      )}

      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-6)', alignItems: 'start', marginBottom: 'var(--space-6)' }}>
        {/* Informações pessoais */}
        <section style={cardStyle} aria-labelledby="titulo-info-pessoais">
          <h2 id="titulo-info-pessoais" style={{ margin: '0 0 var(--space-3)', fontSize: '1.0625rem', fontWeight: 600 }}>
            Informações Pessoais
          </h2>

          {editando ? (
            <form onSubmit={handleSalvarPerfil} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              <Input label="Nome" value={nome} onChange={(e) => setNome(e.target.value)} required />
              <Input type="email" label="Email" value={email} onChange={(e) => setEmail(e.target.value)} required />
              <Input type="tel" label="Telefone" value={telefone} onChange={(e) => setTelefone(e.target.value)} placeholder="(00) 00000-0000" />
              <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-2)' }}>
                <Button type="submit">Salvar alterações</Button>
                <Button type="button" variant="secondary" onClick={() => setEditando(false)}>
                  Cancelar
                </Button>
              </div>
            </form>
          ) : (
            <>
              <div style={rowStyle}>
                <span style={{ color: 'var(--color-text-secondary)' }}>Nome</span>
                <span style={{ textAlign: 'right' }}>{nome || '—'}</span>
              </div>
              <div style={rowStyle}>
                <span style={{ color: 'var(--color-text-secondary)' }}>Email</span>
                <span style={{ textAlign: 'right' }}>{email || '—'}</span>
              </div>
              <div style={rowStyle}>
                <span style={{ color: 'var(--color-text-secondary)' }}>Telefone</span>
                <span style={{ textAlign: 'right' }}>{telefone || '—'}</span>
              </div>
              <div style={{ marginTop: 'var(--space-3)' }}>
                <Button onClick={() => setEditando(true)}>Editar</Button>
              </div>
            </>
          )}
        </section>

        {/* Ações / troca de senha */}
        <section style={cardStyle} aria-labelledby="titulo-acoes">
          <h2 id="titulo-acoes" style={{ margin: '0 0 var(--space-3)', fontSize: '1.0625rem', fontWeight: 600 }}>
            Ações
          </h2>
          <form onSubmit={handleTrocarSenha} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
            <h3 style={{ margin: 0, fontSize: 'var(--font-size-sm)', fontWeight: 500, color: 'var(--color-text-secondary)' }}>
              Trocar senha
            </h3>
            <Input
              type="password"
              label="Senha atual"
              value={senhaAtual}
              onChange={(e) => setSenhaAtual(e.target.value)}
              autoComplete="current-password"
            />
            <Input
              type="password"
              label="Nova senha"
              value={novaSenha}
              onChange={(e) => setNovaSenha(e.target.value)}
              autoComplete="new-password"
            />
            <Input
              type="password"
              label="Confirmar nova senha"
              value={confirmarSenha}
              onChange={(e) => setConfirmarSenha(e.target.value)}
              autoComplete="new-password"
              error={erroSenha}
            />
            <div>
              <Button type="submit">Alterar senha</Button>
            </div>
          </form>
        </section>
      </div>

      {/* Estatísticas */}
      <section style={{ marginBottom: 'var(--space-6)' }} aria-labelledby="titulo-estatisticas">
        <h2 id="titulo-estatisticas" style={{ margin: '0 0 var(--space-3)', fontSize: '1.0625rem', fontWeight: 600 }}>
          Estatísticas
        </h2>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 'var(--space-6)' }}>
          {[
            { valor: carregandoStats ? '—' : stats.reservasRealizadas, label: 'Reservas realizadas' },
            { valor: carregandoStats ? '—' : stats.espacosFavoritos, label: 'Espaços favoritos' },
            { valor: carregandoStats ? '—' : stats.ultimaConexao, label: 'Última conexão' },
          ].map((item) => (
            <div key={item.label} style={{ ...cardStyle, padding: 'var(--space-6)' }}>
              <div style={{ fontSize: '2rem', fontWeight: 600 }}>{item.valor}</div>
              <div style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', marginTop: '4px' }}>
                {item.label}
              </div>
            </div>
          ))}
        </div>
      </section>

      {/* Ações da conta */}
      <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap' }}>
        <Button onClick={() => setEditando(true)}>Editar perfil</Button>
        <Button variant="secondary" onClick={() => navigate('/notificacoes')}>
          Configurar notificações
        </Button>
        <Button
          variant="danger"
          onClick={() => {
            sair();
            navigate('/login', { replace: true });
          }}
        >
          Encerrar sessão
        </Button>
      </div>
    </>
  );
}
