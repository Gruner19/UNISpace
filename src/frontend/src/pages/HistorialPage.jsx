/**
 * HistorialPage.jsx — Histórico de reservas
 *
 * Diseño Mockup: encabezado + filtros (desde, hasta, estado) y tabla de
 * reservas passadas/canceladas.
 */
import { useEffect, useMemo, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { getMinhasReservas } from '../services/reservationService';
import { PageHeader } from '../components/ui/PageHeader';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Badge } from '../components/ui/Badge';
import { EmptyState } from '../components/ui/EmptyState';

const STATUS_MAP = {
  CONFIRMADA: { label: 'Confirmada', variant: 'success' },
  confirmada: { label: 'Confirmada', variant: 'success' },
  PENDENTE_APROVACAO: { label: 'Pendente', variant: 'warning' },
  pendente: { label: 'Pendente', variant: 'warning' },
  CANCELADA_BLOQUEIO: { label: 'Cancelada por bloqueio', variant: 'error' },
  CANCELADA_ADMIN: { label: 'Cancelada pelo administrador', variant: 'error' },
  CANCELADA_USUARIO: { label: 'Cancelada pelo usuário', variant: 'error' },
  cancelada: { label: 'Cancelada', variant: 'error' },
  REJEITADA: { label: 'Rejeitada', variant: 'error' },
};

const thStyle = {
  padding: '12px 16px',
  fontWeight: 500,
  textAlign: 'left',
  color: 'var(--color-text-muted)',
  borderBottom: '1px solid var(--color-border)',
};

const tdStyle = {
  padding: '14px 16px',
  borderBottom: '1px solid var(--color-border-subtle)',
};

/** Converte DD/MM/AAAA para AAAA-MM-DD (para comparação com inputs date). */
function paraISODate(data) {
  if (!data) return '';
  const br = /^(\d{2})\/(\d{2})\/(\d{4})$/.exec(data);
  if (br) return `${br[3]}-${br[2]}-${br[1]}`;
  return data.slice(0, 10);
}

export function HistorialPage() {
  const { usuario } = useAuth();
  const [reservas, setReservas] = useState([]);
  const [carregando, setCarregando] = useState(true);
  const [filtros, setFiltros] = useState({ desde: '', hasta: '', estado: '' });

  useEffect(() => {
    let ativo = true;
    (async () => {
      try {
        const lista = await getMinhasReservas(true); // T7.3: modo histórico
        if (ativo) setReservas(lista);
      } catch {
        if (ativo) setReservas([]);
      } finally {
        if (ativo) setCarregando(false);
      }
    })();
    return () => {
      ativo = false;
    };
  }, []);

  const filtradas = useMemo(() => {
    return reservas.filter((reserva) => {
      const iso = paraISODate(reserva.data);
      if (filtros.desde && iso < filtros.desde) return false;
      if (filtros.hasta && iso > filtros.hasta) return false;
      if (filtros.estado) {
        const status = String(reserva.status || '').toUpperCase();
        return status.includes(filtros.estado.toUpperCase());
      }
      return true;
    });
  }, [reservas, filtros]);

  if (!usuario) return null;

  return (
    <>
      <PageHeader
        title="Histórico de reservas"
        subtitle="Reservas passadas, canceladas e rejeitadas."
        actions={<Badge variant="warning">Pendente</Badge>}
      />

      <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', alignItems: 'flex-end', marginBottom: 'var(--space-5)' }}>
        <div style={{ width: '170px' }}>
          <Input
            type="date"
            label="Desde"
            value={filtros.desde}
            onChange={(e) => setFiltros({ ...filtros, desde: e.target.value })}
          />
        </div>
        <div style={{ width: '170px' }}>
          <Input
            type="date"
            label="Até"
            value={filtros.hasta}
            onChange={(e) => setFiltros({ ...filtros, hasta: e.target.value })}
          />
        </div>
        <div style={{ width: '190px' }}>
          <Select
            label="Estado"
            value={filtros.estado}
            onChange={(e) => setFiltros({ ...filtros, estado: e.target.value })}
            options={[
              { value: '', label: 'Todos' },
              { value: 'CONFIRMADA', label: 'Confirmada' },
              { value: 'CANCELADA', label: 'Cancelada' },
              { value: 'REJEITADA', label: 'Rejeitada' },
            ]}
          />
        </div>
      </div>

      {carregando ? (
        <p style={{ color: 'var(--color-text-secondary)' }}>Carregando histórico…</p>
      ) : filtradas.length === 0 ? (
        <div style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', background: 'var(--color-surface)' }}>
          <EmptyState icon="📜" title="Sem reservas no histórico" message="Não há reservas que correspondam aos filtros selecionados." />
        </div>
      ) : (
        <div style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', background: 'var(--color-surface)', overflowX: 'auto' }}>
          <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--font-size-sm)' }}>
            <thead>
              <tr>
                <th style={thStyle}>Ambiente</th>
                <th style={thStyle}>Data</th>
                <th style={thStyle}>Horário</th>
                <th style={thStyle}>Estado</th>
              </tr>
            </thead>
            <tbody>
              {filtradas.map((reserva) => {
                const info = STATUS_MAP[reserva.status] || { label: reserva.status || '—', variant: 'neutral' };
                return (
                  <tr key={reserva.id}>
                    <td style={tdStyle}>{reserva.espacoNome || reserva.espace || reserva.espacoId}</td>
                    <td style={tdStyle}>{reserva.data}</td>
                    <td style={tdStyle}>
                      {reserva.horarioInicio} – {reserva.horarioFim}
                    </td>
                    <td style={tdStyle}>
                      <Badge variant={info.variant}>{info.label}</Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </>
  );
}

export default HistorialPage;
