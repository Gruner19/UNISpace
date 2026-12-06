/**
 * AgendaPage.jsx — Tela de agenda com filtros (implementação T5.2)
 *
 * Exibe a agenda de disponibilidade de espaços com:
 * - Filtro por tipo, capacidade e localização
 * - Visualização de disponibilidade (slots livres/ocupados)
 * - Seleção de horário para reserva
 */
import { useAuth } from '../context/AuthContext';
import { useNavigate } from 'react-router-dom';
import { useState, useEffect } from 'react';
import { buscarDisponibilidade } from '../services/availabilityService';

const estilos = {
  page: {
    minHeight: '100vh',
    display: 'flex',
    flexDirection: 'column',
    backgroundColor: 'var(--color-bg)',
  },
  header: {
    backgroundColor: 'var(--color-4)',
    borderBottom: '1px solid var(--color-2)',
    color: 'var(--color-text-primary)',
    padding: '1rem 1.5rem',
    display: 'flex',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  brand: {
    fontSize: '1.25rem',
    fontWeight: 800,
    letterSpacing: '-0.025em',
  },
  nav: {
    display: 'flex',
    alignItems: 'center',
    gap: '1rem',
  },
  userInfo: {
    fontSize: '0.875rem',
    opacity: 0.9,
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
  },
  main: {
    flex: 1,
    padding: '2rem 1.5rem',
    maxWidth: '1100px',
    margin: '0 auto',
    width: '100%',
  },
  title: {
    fontSize: '1.875rem',
    fontWeight: 800,
    color: 'var(--color-text-primary)',
    marginBottom: '0.5rem',
  },
  subtitle: {
    color: 'var(--color-text-secondary)',
    marginBottom: '2rem',
  },
  filterSection: {
    backgroundColor: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '0.75rem',
    padding: '1.5rem',
    marginBottom: '2rem',
  },
  filterLabel: {
    fontSize: '0.875rem',
    fontWeight: 600,
    color: 'var(--color-text-primary)',
    marginBottom: '0.5rem',
  },
  flexRow: {
    display: 'flex',
    gap: '1rem',
    flexWrap: 'wrap',
    marginBottom: '1rem',
  },
  input: {
    padding: '0.5rem 0.75rem',
    borderRadius: '0.375rem',
    border: '1px solid var(--color-border)',
    fontSize: '0.875rem',
    backgroundColor: 'var(--color-surface-subtle)',
    color: 'var(--color-text-primary)',
  },
  button: {
    padding: '0.5rem 1rem',
    borderRadius: '0.375rem',
    border: '1px solid var(--color-primary)',
    backgroundColor: 'var(--color-primary)',
    color: '#fff',
    fontSize: '0.875rem',
    fontWeight: 600,
    cursor: 'pointer',
  },
  spaceCard: {
    backgroundColor: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '0.75rem',
    padding: '1.5rem',
    marginBottom: '1rem',
  },
  spaceHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: '1rem',
  },
  spaceName: {
    fontSize: '1.125rem',
    fontWeight: 600,
    color: 'var(--color-text-primary)',
  },
  badge: {
    padding: '0.25rem 0.75rem',
    borderRadius: '9999px',
    fontSize: '0.75rem',
    fontWeight: 600,
  },
  badgeLivre: {
    backgroundColor: 'var(--color-success-bg)',
    color: 'var(--color-success)',
  },
  badgeOcupado: {
    backgroundColor: 'var(--color-danger-bg)',
    color: '#ef4444',
  },
  badgeBloqueado: {
    backgroundColor: 'rgba(245, 158, 11, 0.15)',
    color: '#f59e0b',
  },
  slotBloqueado: {
    borderColor: '#f59e0b',
    color: '#f59e0b',
  },
  spaceInfo: {
    fontSize: '0.875rem',
    color: 'var(--color-text-secondary)',
    marginBottom: '0.5rem',
  },
  slots: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.25rem',
  },
  slot: {
    padding: '0.25rem 0.5rem',
    borderRadius: '0.25rem',
    fontSize: '0.75rem',
    backgroundColor: 'var(--color-surface-subtle)',
    border: '1px solid var(--color-border)',
    color: 'var(--color-text-primary)',
  },
};

const tiposEspacos = ['LABORATORIO', 'SALA_ESTUDO', 'AUDITORIO', 'AREA_ESPORTIVA'];

export function AgendaPage() {
  const { usuario, sair } = useAuth();
  const navigate = useNavigate();

  const [filtros, setFiltros] = useState({
    data: new Date().toISOString().split('T')[0],
    tipo: '',
    capacidadeMinima: '',
    horarioInicio: '',
    horarioFim: '',
  });
  const [disponibilidade, setDisponibilidade] = useState(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');

  const handleSair = () => {
    sair();
    navigate('/login', { replace: true });
  };

  useEffect(() => {
    const carregarDisponibilidade = async () => {
      setCarregando(true);
      setErro('');
      try {
        const params = {
          data: filtros.data,
        };
        if (filtros.tipo) params.tipo = filtros.tipo;
        if (filtros.capacidadeMinima) params.capacidadeMinima = Number(filtros.capacidadeMinima);
        // #34: filtro por janela de horário (o backend exige início+fim juntos)
        if (filtros.horarioInicio && filtros.horarioFim) {
          params.horarioInicio = filtros.horarioInicio;
          params.horarioFim = filtros.horarioFim;
        }

        const result = await buscarDisponibilidade(params);
        setDisponibilidade(result);
      } catch (e) {
        setErro(e.message || 'Erro ao carregar disponibilidade.');
      } finally {
        setCarregando(false);
      }
    };

    carregarDisponibilidade();
  }, [filtros]);

  const handleFilterChange = (e) => {
    setFiltros({ ...filtros, [e.target.name]: e.target.value });
  };

  const perfilLabel = usuario?.perfil === 'ADMINISTRADOR' ? 'Administrador' : 'Estudante';

  return (
    <div style={estilos.page}>
      {/* Header */}
      <header style={estilos.header}>
        <span style={estilos.brand}>🏛️ UNISpace</span>
        <nav style={estilos.nav}>
          <span style={estilos.userInfo}>
            {usuario?.nome} · {perfilLabel}
          </span>
          <button style={estilos.logoutBtn} onClick={handleSair}>
            Sair
          </button>
        </nav>
      </header>

      {/* Main Content */}
      <main style={estilos.main}>
        <h1 style={estilos.title}>Agenda de Espaços</h1>
        <p style={estilos.subtitle}>
          Bem-vindo(a), <strong>{usuario?.nome}</strong>! Consulte a disponibilidade
          e reserve o espaço que precisar.
        </p>

        {/* Filtros */}
        <section style={estilos.filterSection}>
          <h3 style={estilos.filterLabel}>Filtros</h3>

          <div style={estilos.flexRow}>
            <input
              type="date"
              name="data"
              value={filtros.data}
              onChange={handleFilterChange}
              style={estilos.input}
            />
            <select
              name="tipo"
              value={filtros.tipo}
              onChange={handleFilterChange}
              style={estilos.input}
            >
              <option value="">Tipo qualquer</option>
              {tiposEspacos.map((t) => (
                <option key={t} value={t}>
                  {t.replace('_', ' ')}
                </option>
              ))}
            </select>
            <input
              type="number"
              name="capacidadeMinima"
              value={filtros.capacidadeMinima}
              onChange={handleFilterChange}
              placeholder="Cap. mínima"
              style={estilos.input}
            />
            <input
              type="time"
              name="horarioInicio"
              aria-label="Horário de início"
              value={filtros.horarioInicio}
              onChange={handleFilterChange}
              style={estilos.input}
            />
            <span aria-hidden="true">–</span>
            <input
              type="time"
              name="horarioFim"
              aria-label="Horário de fim"
              value={filtros.horarioFim}
              onChange={handleFilterChange}
              style={estilos.input}
            />
            <button onClick={() => setFiltros({ data: filtros.data, tipo: '', capacidadeMinima: '', horarioInicio: '', horarioFim: '' })}>
              Limpar filtros
            </button>
          </div>
        </section>

        {/* Resultados */}
        {carregando && <p>Carregando disponibilidade...</p>}

        {erro && <p style={{ color: '#ef4444' }}>{erro}</p>}

        {disponibilidade && (
          <div>
            <h3>
              Espaços disponíveis para{' '}
              {new Date(filtros.data).toLocaleDateString('pt-BR')}
            </h3>

            {(!disponibilidade.espacos || disponibilidade.espacos.length === 0) && (
              <p>Nenhum espaço disponível para os filtros selecionados.</p>
            )}

            {disponibilidade.espacos?.map((espaco) => {
              const dia =
                (espaco.dias || []).find((d) => d.data === filtros.data) ||
                (espaco.dias || [])[0];
              const slots = dia?.slots || [];
              const slotsLivres = slots.filter((s) => s.status === 'LIVRE');
              // #34: OCUPADO (reserva) e BLOQUEADO (manutenção) são exibidos separados
              const slotsOcupados = slots.filter((s) => s.status === 'OCUPADO');
              const slotsBloqueados = slots.filter((s) => s.status === 'BLOQUEADO');

              return (
                <div key={espaco.espacoId} style={estilos.spaceCard}>
                  <div style={estilos.spaceHeader}>
                    <span style={estilos.spaceName}>{espaco.nome}</span>
                    <span
                      style={{
                        ...estilos.badge,
                        ...(espaco.totalmenteLivre ? estilos.badgeLivre : estilos.badgeOcupado),
                      }}
                    >
                      {espaco.totalmenteLivre ? 'Livre' : 'Ocupado'}
                    </span>
                  </div>

                  <div style={estilos.spaceInfo}>
                    <p>
                      <strong>Tipo:</strong> {espaco.tipo?.replace('_', ' ')}
                    </p>
                    <p>
                      <strong>Capacidade:</strong> {espaco.capacidade} pessoas
                    </p>
                    <p>
                      <strong>Localização:</strong> {espaco.localizacao}
                    </p>
                  </div>

                  <div>
                    <p style={{ fontSize: '0.875rem', marginBottom: '0.5rem' }}>
                      <strong>Horários livres:</strong>
                    </p>
                    <div style={estilos.slots}>
                      {slotsLivres.length > 0 ? (
                        slotsLivres.map((s) => (
                          <span key={`${s.horarioInicio}-${s.horarioFim}`} style={estilos.slot}>
                            {s.horarioInicio} - {s.horarioFim}
                          </span>
                        ))
                      ) : (
                        <span style={{ fontSize: '0.875rem', color: '#ef4444' }}>
                          Nenhum horário livre neste período.
                        </span>
                      )}
                    </div>

                    {slotsOcupados.length > 0 && (
                      <p style={{ fontSize: '0.875rem', marginTop: '0.75rem', color: '#ef4444' }}>
                        <strong>Horários ocupados:</strong>{' '}
                        {slotsOcupados.map((s) => `${s.horarioInicio}-${s.horarioFim}`).join(', ')}
                      </p>
                    )}
                    {slotsBloqueados.length > 0 && (
                      <p style={{ fontSize: '0.875rem', marginTop: '0.75rem', color: '#f59e0b' }}>
                        <strong>Horários bloqueados (manutenção):</strong>{' '}
                        {slotsBloqueados.map((s) => `${s.horarioInicio}-${s.horarioFim}`).join(', ')}
                      </p>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </main>
    </div>
  );
}
