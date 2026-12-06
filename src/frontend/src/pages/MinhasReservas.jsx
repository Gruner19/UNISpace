/**
 * MinhasReservas.jsx — "Minhas reservas" (T7.2)
 *
 * Tabla de reservas activas con opción de cancelar (modal de confirmación).
 * Diseño Mockup: encabezado + tabla con estados.
 */
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { cancelarReserva, getMinhasReservas } from '../services/reservationService';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Modal } from '../components/ui/Modal';
import { EmptyState } from '../components/ui/EmptyState';

const STATUS_MAP = {
  CONFIRMADA: { label: 'Confirmada', variant: 'success' },
  confirmada: { label: 'Confirmada', variant: 'success' },
  PENDENTE_APROVACAO: { label: 'Pendiente de aprobación', variant: 'warning' },
  pendente: { label: 'Pendiente de aprobación', variant: 'warning' },
  CANCELADA_BLOQUEIO: { label: 'Cancelada por bloqueo', variant: 'error' },
  CANCELADA_ADMIN: { label: 'Cancelada por el administrador', variant: 'error' },
  CANCELADA_USUARIO: { label: 'Cancelada', variant: 'error' },
  cancelada: { label: 'Cancelada', variant: 'error' },
};

function statusInfo(status) {
  return STATUS_MAP[status] || { label: status || '—', variant: 'neutral' };
}

export function MinhasReservas() {
  const { usuario } = useAuth();
  const [reservas, setReservas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [abrirModal, setAbrirModal] = useState(false);
  const [reservaParaCancelar, setReservaParaCancelar] = useState(null);
  const [feedback, setFeedback] = useState({ tipo: '', texto: '' });
  const [cancelando, setCancelando] = useState(false);

  const carregarReservas = useCallback(async () => {
    setCarregando(true);
    try {
      const reservasUsuario = await getMinhasReservas();
      setReservas(reservasUsuario);
    } catch (erro) {
      setFeedback({ tipo: 'erro', texto: erro.message || 'Erro ao carregar reservas.' });
    } finally {
      setCarregando(false);
    }
  }, []);

  useEffect(() => {
    if (usuario) carregarReservas();
  }, [usuario, carregarReservas]);

  const handleCancelar = (reserva) => {
    setReservaParaCancelar(reserva);
    setAbrirModal(true);
  };

  const confirmarCancelamento = async () => {
    if (!reservaParaCancelar) return;
    setCancelando(true);
    try {
      const resultado = await cancelarReserva(reservaParaCancelar.id);
      setReservas((prev) => prev.filter((res) => res.id !== reservaParaCancelar.id));
      setAbrirModal(false);
      setFeedback({ tipo: 'sucesso', texto: resultado?.mensagem || 'Reserva cancelada com sucesso.' });
    } catch (erro) {
      setFeedback({ tipo: 'erro', texto: erro.message || 'Erro ao cancelar reserva. Tente novamente.' });
    } finally {
      setCancelando(false);
      setReservaParaCancelar(null);
    }
  };

  if (!usuario) return null;

  return (
    <>
      <PageHeader
        title="Minhas reservas"
        subtitle="Reservas activas. Puede cancelar con al menos 2 horas de anticipación."
      />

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
        <p style={{ color: 'var(--color-text-secondary)' }}>Carregando reservas…</p>
      ) : reservas.length === 0 ? (
        <div style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', background: 'var(--color-surface)' }}>
          <EmptyState icon="📋" title="Sin reservas activas" message="No hay reservas activas en este momento." />
        </div>
      ) : (
        <div style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', background: 'var(--color-surface)', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--font-size-sm)' }}>
            <thead>
              <tr style={{ color: 'var(--color-text-muted)', borderBottom: '1px solid var(--color-border)' }}>
                <th style={{ padding: '14px 20px', fontWeight: 500, textAlign: 'left' }}>Ambiente</th>
                <th style={{ padding: '14px 20px', fontWeight: 500, textAlign: 'left' }}>Fecha</th>
                <th style={{ padding: '14px 20px', fontWeight: 500, textAlign: 'left' }}>Horario</th>
                <th style={{ padding: '14px 20px', fontWeight: 500, textAlign: 'left' }}>Estado</th>
                <th style={{ padding: '14px 20px', fontWeight: 500, textAlign: 'right' }} aria-label="Acciones"></th>
              </tr>
            </thead>
            <tbody>
              {reservas.map((reserva) => {
                const info = statusInfo(reserva.status);
                return (
                  <tr key={reserva.id} style={{ borderBottom: '1px solid var(--color-border-subtle)' }}>
                    <td style={{ padding: '16px 20px', fontWeight: 500 }}>
                      {reserva.espacoNome || reserva.espace || reserva.espacoId}
                    </td>
                    <td style={{ padding: '16px 20px' }}>{reserva.data}</td>
                    <td style={{ padding: '16px 20px' }}>{reserva.horarioInicio} – {reserva.horarioFim}</td>
                    <td style={{ padding: '16px 20px' }}><Badge variant={info.variant}>{info.label}</Badge></td>
                    <td style={{ padding: '16px 20px', textAlign: 'right' }}>
                      <Button variant="secondary" size="sm" onClick={() => handleCancelar(reserva)}>
                        Cancelar
                      </Button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        isOpen={abrirModal}
        onClose={() => { if (!cancelando) { setAbrirModal(false); setReservaParaCancelar(null); } }}
        title="Confirmar cancelación"
        size="sm"
        footer={
          <>
            <Button variant="secondary" onClick={() => { setAbrirModal(false); setReservaParaCancelar(null); }} disabled={cancelando}>
              Volver
            </Button>
            <Button variant="danger" onClick={confirmarCancelamento} loading={cancelando}>
              Confirmar
            </Button>
          </>
        }
      >
        <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>
          ¿Desea cancelar esta reserva? El espacio será liberado y las horas serán devueltas a su cuota semanal.
        </p>
      </Modal>
    </>
  );
}
