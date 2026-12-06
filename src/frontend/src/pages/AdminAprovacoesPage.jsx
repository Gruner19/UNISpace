/**
 * AdminAprovacoesPage.jsx — Fila de Aprovação de Reservas Especiais (T9.2 / Issue #46)
 *
 * Tela administrativa que:
 * - Lista todas as reservas com status PENDENTE_APROVACAO
 * - Permite aprovar (POST /api/v1/reservas/:id/aprovar) ou rejeitar com motivo
 *   (POST /api/v1/reservas/:id/rejeitar)
 * - Atualiza a fila imediatamente após cada ação, com feedback visual claro
 */

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  listarReservasPendentes,
  aprovarReservaPendente,
  rejeitarReservaPendente,
} from '../services/aprovacaoService';

const estilos = {
  headerRow: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'center',
    flexWrap: 'wrap',
    gap: '1rem',
    marginBottom: '1.5rem',
  },
  subtitulo: {
    color: 'var(--color-text-secondary)',
    fontSize: '0.9rem',
    marginTop: '0.25rem',
  },
  statsGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))',
    gap: '1rem',
    marginBottom: '1.5rem',
  },
  statCard: {
    backgroundColor: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '0.5rem',
    padding: '1rem 1.25rem',
  },
  statLabel: {
    fontSize: '0.8rem',
    color: 'var(--color-text-muted)',
    textTransform: 'uppercase',
    letterSpacing: '0.04em',
  },
  statValue: {
    fontSize: '1.75rem',
    fontWeight: 700,
    marginTop: '0.25rem',
  },
  card: {
    backgroundColor: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '0.625rem',
    padding: '1.25rem',
    marginBottom: '1rem',
  },
  cardHeader: {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    flexWrap: 'wrap',
    gap: '0.75rem',
    marginBottom: '0.75rem',
  },
  badgePendente: {
    display: 'inline-block',
    padding: '0.25rem 0.625rem',
    borderRadius: '9999px',
    fontSize: '0.75rem',
    fontWeight: 700,
    backgroundColor: 'var(--color-warning-bg)',
    color: 'var(--color-warning)',
    border: '1px solid rgba(245, 158, 11, 0.35)',
  },
  metaGrid: {
    display: 'grid',
    gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))',
    gap: '0.5rem 1.25rem',
    fontSize: '0.875rem',
    color: 'var(--color-text-secondary)',
    marginBottom: '0.75rem',
  },
  finalidadeBox: {
    backgroundColor: 'var(--color-surface-subtle)',
    border: '1px solid var(--color-border)',
    borderRadius: '0.375rem',
    padding: '0.75rem',
    fontSize: '0.875rem',
    color: 'var(--color-text-primary)',
    marginBottom: '1rem',
  },
  actionsRow: {
    display: 'flex',
    flexWrap: 'wrap',
    gap: '0.75rem',
    alignItems: 'center',
  },
  btnAprovar: {
    padding: '0.5rem 1rem',
    backgroundColor: '#059669',
    color: '#ffffff',
    border: 'none',
    borderRadius: '0.375rem',
    fontWeight: 600,
    fontSize: '0.875rem',
    cursor: 'pointer',
  },
  btnRejeitar: {
    padding: '0.5rem 1rem',
    backgroundColor: 'var(--color-danger)',
    color: '#ffffff',
    border: 'none',
    borderRadius: '0.375rem',
    fontWeight: 600,
    fontSize: '0.875rem',
    cursor: 'pointer',
  },
  btnSecundario: {
    padding: '0.5rem 1rem',
    backgroundColor: 'var(--color-surface-subtle)',
    color: 'var(--color-text-primary)',
    border: '1px solid var(--color-border)',
    borderRadius: '0.375rem',
    fontWeight: 600,
    fontSize: '0.875rem',
    cursor: 'pointer',
  },
  rejeicaoForm: {
    marginTop: '0.75rem',
    padding: '0.875rem',
    backgroundColor: 'var(--color-surface-subtle)',
    border: '1px solid var(--color-error-border)',
    borderRadius: '0.5rem',
  },
  input: {
    width: '100%',
    padding: '0.5rem 0.75rem',
    backgroundColor: 'var(--color-bg)',
    color: 'var(--color-text-primary)',
    border: '1px solid var(--color-border)',
    borderRadius: '0.375rem',
    fontSize: '0.875rem',
    marginBottom: '0.75rem',
  },
  alertaSucesso: {
    padding: '0.75rem 1rem',
    borderRadius: '0.5rem',
    backgroundColor: 'var(--color-success-bg)',
    border: '1px solid rgba(52, 211, 153, 0.4)',
    color: 'var(--color-success)',
    marginBottom: '1rem',
    fontSize: '0.9rem',
  },
  alertaErro: {
    padding: '0.75rem 1rem',
    borderRadius: '0.5rem',
    backgroundColor: 'var(--color-error-bg)',
    border: '1px solid var(--color-error-border)',
    color: 'var(--color-error)',
    marginBottom: '1rem',
    fontSize: '0.9rem',
  },
  emptyState: {
    textAlign: 'center',
    padding: '3rem 1.5rem',
    backgroundColor: 'var(--color-surface)',
    border: '1px solid var(--color-border)',
    borderRadius: '0.625rem',
    color: 'var(--color-text-secondary)',
  },
};

export function AdminAprovacoesPage() {
  const { usuario } = useAuth();
  const [pendentes, setPendentes] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [processandoId, setProcessandoId] = useState(null);
  const [rejeitandoId, setRejeitandoId] = useState(null);
  const [motivoRejeicao, setMotivoRejeicao] = useState('');
  const [feedback, setFeedback] = useState({ tipo: '', texto: '' });
  const [contadores, setContadores] = useState({ aprovadas: 0, rejeitadas: 0 });

  const isAdmin = usuario?.perfil === 'ADMINISTRADOR';

  const carregarFila = useCallback(async () => {
    setCarregando(true);
    setFeedback({ tipo: '', texto: '' });
    try {
      const dados = await listarReservasPendentes();
      setPendentes(dados);
    } catch (erro) {
      setFeedback({ tipo: 'erro', texto: erro.message || 'Erro ao carregar fila de aprovação.' });
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    if (usuario && isAdmin) {
      carregarFila();
    } else {
      setCarregando(false);
    }
  }, [usuario, isAdmin, carregarFila]);

  if (!usuario) {
    return null;
  }

  if (!isAdmin) {
    return (
      <section role="alert" style={estilos.alertaErro}>
        <h2>Acesso restrito a administradores</h2>
        <p style={{ marginTop: '0.5rem' }}>
          Apenas usuários com perfil de Administrador podem aprovar ou rejeitar reservas especiais.
        </p>
      </section>
    );
  }

  const handleAprovar = async (reserva) => {
    setProcessandoId(reserva.id);
    setFeedback({ tipo: '', texto: '' });
    try {
      await aprovarReservaPendente(reserva.id);
      setPendentes((atual) => atual.filter((item) => item.id !== reserva.id));
      setContadores((c) => ({ ...c, aprovadas: c.aprovadas + 1 }));
      if (rejeitandoId === reserva.id) {
        setRejeitandoId(null);
        setMotivoRejeicao('');
      }
      setFeedback({
        tipo: 'sucesso',
        texto: `Reserva ${reserva.codigoConfirmacao || reserva.id} (${reserva.espacoNome || reserva.espacoId}) aprovada e confirmada com sucesso.`,
      });
    } catch (erro) {
      setFeedback({ tipo: 'erro', texto: erro.message || 'Erro ao aprovar reserva.' });
    } finally {
      setProcessandoId(null);
    }
  };

  const handleConfirmarRejeicao = async (reserva) => {
    setProcessandoId(reserva.id);
    setFeedback({ tipo: '', texto: '' });
    try {
      await rejeitarReservaPendente(reserva.id, motivoRejeicao);
      setPendentes((atual) => atual.filter((item) => item.id !== reserva.id));
      setContadores((c) => ({ ...c, rejeitadas: c.rejeitadas + 1 }));
      setRejeitandoId(null);
      setMotivoRejeicao('');
      setFeedback({
        tipo: 'sucesso',
        texto: `Reserva ${reserva.codigoConfirmacao || reserva.id} rejeitada e solicitante notificado.`,
      });
    } catch (erro) {
      setFeedback({ tipo: 'erro', texto: erro.message || 'Erro ao rejeitar reserva.' });
    } finally {
      setProcessandoId(null);
    }
  };

  return (
    <section aria-labelledby="titulo-fila-aprovacao">
      <div style={estilos.headerRow}>
        <div>
          <h1 id="titulo-fila-aprovacao">✅ Fila de Aprovação de Reservas</h1>
          <p style={estilos.subtitulo}>
            Analise solicitações especiais com status <code>PENDENTE_APROVACAO</code> e aprove ou rejeite com justificativa.
          </p>
        </div>
        <button
          type="button"
          style={estilos.btnSecundario}
          onClick={carregarFila}
          disabled={carregando}
        >
          {carregando ? 'Atualizando...' : '🔄 Atualizar fila'}
        </button>
      </div>

      {/* Resumo de métricas da fila */}
      <div style={estilos.statsGrid}>
        <div style={estilos.statCard}>
          <div style={estilos.statLabel}>Pendentes na fila</div>
          <div style={{ ...estilos.statValue, color: 'var(--color-warning)' }} data-testid="contador-pendentes">
            {pendentes.length}
          </div>
        </div>
        <div style={estilos.statCard}>
          <div style={estilos.statLabel}>Aprovadas nesta sessão</div>
          <div style={{ ...estilos.statValue, color: 'var(--color-success)' }} data-testid="contador-aprovadas">
            {contadores.aprovadas}
          </div>
        </div>
        <div style={estilos.statCard}>
          <div style={estilos.statLabel}>Rejeitadas nesta sessão</div>
          <div style={{ ...estilos.statValue, color: 'var(--color-danger)' }} data-testid="contador-rejeitadas">
            {contadores.rejeitadas}
          </div>
        </div>
      </div>

      {feedback.texto && (
        <div
          role={feedback.tipo === 'erro' ? 'alert' : 'status'}
          style={feedback.tipo === 'erro' ? estilos.alertaErro : estilos.alertaSucesso}
        >
          {feedback.texto}
        </div>
      )}

      {carregando ? (
        <p style={{ color: 'var(--color-text-secondary)' }}>Carregando fila de aprovação...</p>
      ) : pendentes.length === 0 ? (
        <div style={estilos.emptyState}>
          <h3 style={{ color: 'var(--color-text-primary)', marginBottom: '0.5rem' }}>
            Nenhuma reserva pendente de aprovação
          </h3>
          <p>Todas as solicitações especiais foram processadas.</p>
        </div>
      ) : (
        <div>
          {pendentes.map((reserva) => {
            const emProcessamento = processandoId === reserva.id;
            const exibindoFormRejeicao = rejeitandoId === reserva.id;

            return (
              <article
                key={reserva.id}
                style={estilos.card}
                data-testid={`card-pendente-${reserva.id}`}
              >
                <div style={estilos.cardHeader}>
                  <div>
                    <h2 style={{ fontSize: '1.125rem', color: 'var(--color-text-primary)' }}>
                      {reserva.espacoNome || reserva.espacoId}
                    </h2>
                    <span style={{ fontSize: '0.8rem', color: 'var(--color-text-muted)' }}>
                      Código: <strong>{reserva.codigoConfirmacao || reserva.id}</strong>
                    </span>
                  </div>
                  <span style={estilos.badgePendente}>PENDENTE_APROVACAO</span>
                </div>

                <div style={estilos.metaGrid}>
                  <div>
                    <strong>Solicitante:</strong> {reserva.solicitanteNome || reserva.usuarioId}
                    {reserva.solicitanteEmail ? ` (${reserva.solicitanteEmail})` : ''}
                  </div>
                  <div>
                    <strong>Data:</strong> {reserva.data}
                  </div>
                  <div>
                    <strong>Horário:</strong> {reserva.horarioInicio} às {reserva.horarioFim}
                  </div>
                  <div>
                    <strong>Participantes:</strong> {reserva.numeroParticipantes} pessoas
                  </div>
                </div>

                <div style={estilos.finalidadeBox}>
                  <strong>Finalidade / Justificativa:</strong> {reserva.finalidade}
                </div>

                <div style={estilos.actionsRow}>
                  <button
                    type="button"
                    style={estilos.btnAprovar}
                    onClick={() => handleAprovar(reserva)}
                    disabled={emProcessamento}
                  >
                    {emProcessamento ? 'Processando...' : '✓ Aprovar Reserva'}
                  </button>

                  {!exibindoFormRejeicao && (
                    <button
                      type="button"
                      style={estilos.btnRejeitar}
                      onClick={() => {
                        setRejeitandoId(reserva.id);
                        setMotivoRejeicao('');
                      }}
                      disabled={emProcessamento}
                    >
                      ✕ Rejeitar Reserva
                    </button>
                  )}
                </div>

                {exibindoFormRejeicao && (
                  <div style={estilos.rejeicaoForm}>
                    <label
                      htmlFor={`motivo-${reserva.id}`}
                      style={{ display: 'block', fontSize: '0.85rem', marginBottom: '0.4rem', fontWeight: 600 }}
                    >
                      Motivo da rejeição (opcional — enviado na notificação ao solicitante):
                    </label>
                    <input
                      id={`motivo-${reserva.id}`}
                      type="text"
                      style={estilos.input}
                      value={motivoRejeicao}
                      onChange={(e) => setMotivoRejeicao(e.target.value)}
                      placeholder="Ex.: Conflito com evento institucional da reitoria"
                    />
                    <div style={estilos.actionsRow}>
                      <button
                        type="button"
                        style={estilos.btnRejeitar}
                        onClick={() => handleConfirmarRejeicao(reserva)}
                        disabled={emProcessamento}
                      >
                        {emProcessamento ? 'Rejeitando...' : 'Confirmar Rejeição'}
                      </button>
                      <button
                        type="button"
                        style={estilos.btnSecundario}
                        onClick={() => {
                          setRejeitandoId(null);
                          setMotivoRejeicao('');
                        }}
                        disabled={emProcessamento}
                      >
                        Cancelar
                      </button>
                    </div>
                  </div>
                )}
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
}
