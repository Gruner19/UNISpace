/**
 * AdminAprovacoesPage.jsx — Fila de aprobación de reservas especiales (T9.2)
 *
 * Diseño Mockup: encabezado + tabla de solicitudes con acciones Aprobar / Rechazar.
 */
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  listarReservasPendentes,
  aprovarReservaPendente,
  rejeitarReservaPendente,
} from '../services/aprovacaoService';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { EmptyState } from '../components/ui/EmptyState';

const thStyle = { padding: '12px 16px', fontWeight: 500, textAlign: 'left', color: 'var(--color-text-muted)', borderBottom: '1px solid var(--color-border)' };
const tdStyle = { padding: '14px 16px', borderBottom: '1px solid var(--color-border-subtle)', verticalAlign: 'top' };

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
    if (usuario && isAdmin) carregarFila();
    else setCarregando(false);
  }, [usuario, isAdmin, carregarFila]);

  if (!usuario) return null;

  if (!isAdmin) {
    return (
      <section role="alert" style={{ padding: 'var(--space-5)', borderRadius: 'var(--radius-lg)', background: 'var(--color-error-bg)', border: '1px solid var(--color-error-border)', color: 'var(--color-error)' }}>
        <h2 style={{ marginTop: 0 }}>Acesso restrito a administradores</h2>
        <p style={{ margin: 0 }}>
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
      setRejeitandoId(null);
      setMotivoRejeicao('');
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
      <PageHeader
        title="Aprovação de reservas especiais"
        subtitle="Solicitudes en estado PENDENTE_APROVACAO."
        actions={<Badge variant="warning">Pendente</Badge>}
      />

      {/* Métricas */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 'var(--space-4)', marginBottom: 'var(--space-5)' }}>
        <div style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', background: 'var(--color-surface)', padding: 'var(--space-4) var(--space-5)' }}>
          <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Pendientes en la fila</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--color-warning)' }} data-testid="contador-pendentes">{pendentes.length}</div>
        </div>
        <div style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', background: 'var(--color-surface)', padding: 'var(--space-4) var(--space-5)' }}>
          <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Aprobadas en la sesión</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--color-success)' }} data-testid="contador-aprovadas">{contadores.aprovadas}</div>
        </div>
        <div style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', background: 'var(--color-surface)', padding: 'var(--space-4) var(--space-5)' }}>
          <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>Rechazadas en la sesión</div>
          <div style={{ fontSize: '1.75rem', fontWeight: 700, color: 'var(--color-error)' }} data-testid="contador-rejeitadas">{contadores.rejeitadas}</div>
        </div>
      </div>

      {feedback.texto && (
        <div
          role={feedback.tipo === 'erro' ? 'alert' : 'status'}
          style={{
            marginBottom: 'var(--space-4)',
            padding: 'var(--space-3) var(--space-4)',
            borderRadius: 'var(--radius-md)',
            fontSize: 'var(--font-size-sm)',
            background: feedback.tipo === 'erro' ? 'var(--color-error-bg)' : 'var(--color-success-bg)',
            border: `1px solid ${feedback.tipo === 'erro' ? 'var(--color-error-border)' : 'var(--color-success-border)'}`,
            color: feedback.tipo === 'erro' ? 'var(--color-error)' : 'var(--color-success)',
          }}
        >
          {feedback.texto}
        </div>
      )}

      {carregando ? (
        <p style={{ color: 'var(--color-text-secondary)' }}>Carregando fila de aprovação…</p>
      ) : pendentes.length === 0 ? (
        <div style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', background: 'var(--color-surface)' }}>
          <EmptyState icon="✅" title="Nenhuma reserva pendente de aprovação" message="Todas las solicitudes especiales fueron procesadas." />
        </div>
      ) : (
        <div style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', background: 'var(--color-surface)', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--font-size-sm)' }}>
            <thead>
              <tr>
                <th style={thStyle}>Solicitante</th>
                <th style={thStyle}>Ambiente</th>
                <th style={thStyle}>Fecha y horario</th>
                <th style={thStyle}>Motivo</th>
                <th style={thStyle} aria-label="Acciones"></th>
              </tr>
            </thead>
            <tbody>
              {pendentes.map((reserva) => {
                const emProcessamento = processandoId === reserva.id;
                const exibindoFormRejeicao = rejeitandoId === reserva.id;
                return (
                  <tr key={reserva.id} data-testid={`card-pendente-${reserva.id}`}>
                    <td style={tdStyle}>
                      <div style={{ fontWeight: 500 }}>{reserva.solicitanteNome || reserva.usuarioId}</div>
                      {reserva.solicitanteEmail && (
                        <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>{reserva.solicitanteEmail}</div>
                      )}
                    </td>
                    <td style={tdStyle}>
                      <div style={{ fontWeight: 500 }}>{reserva.espacoNome || reserva.espacoId}</div>
                      <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
                        {reserva.numeroParticipantes} participantes
                      </div>
                    </td>
                    <td style={tdStyle}>
                      {reserva.data}
                      <div style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>
                        {reserva.horarioInicio}–{reserva.horarioFim}
                      </div>
                    </td>
                    <td style={{ ...tdStyle, maxWidth: '260px' }}>{reserva.finalidade}</td>
                    <td style={tdStyle}>
                      <div style={{ display: 'flex', gap: 'var(--space-2)', flexWrap: 'wrap' }}>
                        <Button size="sm" variant="secondary" onClick={() => handleAprovar(reserva)} disabled={emProcessamento}>
                          {emProcessamento ? 'Procesando…' : 'Aprovar reserva'}
                        </Button>
                        {!exibindoFormRejeicao && (
                          <Button
                            size="sm"
                            variant="danger"
                            onClick={() => { setRejeitandoId(reserva.id); setMotivoRejeicao(''); }}
                            disabled={emProcessamento}
                          >
                            Rejeitar reserva
                          </Button>
                        )}
                      </div>

                      {exibindoFormRejeicao && (
                        <div style={{ marginTop: 'var(--space-3)', padding: 'var(--space-3)', background: 'var(--color-surface-subtle)', border: '1px solid var(--color-error-border)', borderRadius: 'var(--radius-md)', minWidth: '240px' }}>
                          <Input
                            label="Motivo da rejeição (opcional)"
                            placeholder="Ej.: conflicto con evento institucional"
                            value={motivoRejeicao}
                            onChange={(e) => setMotivoRejeicao(e.target.value)}
                          />
                          <div style={{ display: 'flex', gap: 'var(--space-2)', marginTop: 'var(--space-2)' }}>
                            <Button size="sm" variant="danger" onClick={() => handleConfirmarRejeicao(reserva)} disabled={emProcessamento}>
                              {emProcessamento ? 'Rechazando…' : 'Confirmar rejeição'}
                            </Button>
                            <Button size="sm" variant="secondary" onClick={() => { setRejeitandoId(null); setMotivoRejeicao(''); }} disabled={emProcessamento}>
                              Cancelar
                            </Button>
                          </div>
                        </div>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
