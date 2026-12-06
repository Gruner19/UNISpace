/**
 * AgendaPage.jsx — Agenda de disponibilidad + flujo de reserva (T5.2 / T6.3)
 *
 * Diseño Mockup:
 * - Encabezado de página + subtítulo
 * - Fila de filtros (fecha, tipo, capacidad mínima, turno)
 * - Grid de tarjetas de ambientes con badge de estado y botón "Reservar"
 * - Modal "Reservar ambiente" conectado al backend (POST /api/v1/reservas)
 */
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { buscarDisponibilidade } from '../services/availabilityService';
import { criarReserva } from '../services/reservationService';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Textarea } from '../components/ui/Textarea';
import { Modal } from '../components/ui/Modal';
import { EmptyState } from '../components/ui/EmptyState';

const TIPOS = [
  { value: '', label: 'Todos' },
  { value: 'LABORATORIO', label: 'Laboratório' },
  { value: 'SALA_ESTUDO', label: 'Sala de estudo' },
  { value: 'AUDITORIO', label: 'Auditório' },
  { value: 'AREA_ESPORTIVA', label: 'Área esportiva' },
];

const TIPO_LABEL = {
  LABORATORIO: 'Laboratório',
  SALA_ESTUDO: 'Sala de estudo',
  AUDITORIO: 'Auditório',
  AREA_ESPORTIVA: 'Área esportiva',
};

const TIPO_ICON = {
  LABORATORIO: '🔬',
  SALA_ESTUDO: '📚',
  AUDITORIO: '🎭',
  AREA_ESPORTIVA: '🏟️',
};

const cardStyle = {
  border: '1px solid var(--color-border)',
  borderRadius: 'var(--radius-lg)',
  background: 'var(--color-surface)',
  padding: 'var(--space-5)',
  display: 'flex',
  flexDirection: 'column',
  gap: 'var(--space-3)',
};

const thumbStyle = {
  width: '100%',
  height: '120px',
  borderRadius: 'var(--radius-md)',
  background: 'linear-gradient(135deg, #EEF2F6 0%, #E1E8EF 100%)',
  display: 'flex',
  alignItems: 'center',
  justifyContent: 'center',
  fontSize: '2.5rem',
};

function hojeISO() {
  return new Date().toISOString().split('T')[0];
}

export function AgendaPage() {
  const { usuario } = useAuth();

  const [filtros, setFiltros] = useState({
    data: hojeISO(),
    tipo: '',
    capacidadeMinima: '',
    turno: '',
  });
  const [disponibilidade, setDisponibilidade] = useState(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');

  // Modal de reserva
  const [espacoSelecionado, setEspacoSelecionado] = useState(null);
  const [formReserva, setFormReserva] = useState({ inicio: '08:00', fim: '10:00', participantes: 1, finalidade: '' });
  const [reservando, setReservando] = useState(false);
  const [feedback, setFeedback] = useState({ tipo: '', texto: '' });

  const carregarDisponibilidade = useCallback(async () => {
    setCarregando(true);
    setErro('');
    try {
      const params = { data: filtros.data };
      if (filtros.tipo) params.tipo = filtros.tipo;
      if (filtros.capacidadeMinima) params.capacidadeMinima = Number(filtros.capacidadeMinima);
      const result = await buscarDisponibilidade(params);
      setDisponibilidade(result);
    } catch (e) {
      setErro(e.message || 'Erro ao carregar disponibilidade.');
    } finally {
      setCarregando(false);
    }
  }, [filtros]);

  useEffect(() => {
    carregarDisponibilidade();
  }, [carregarDisponibilidade]);

  const handleFilterChange = (e) => {
    setFiltros({ ...filtros, [e.target.name]: e.target.value });
  };

  const espacos = disponibilidade?.espacos || [];

  // Normaliza los slots de cada espacio (soporta backend real y modo simulado)
  const obterSlots = (espaco) => {
    const dia = (espaco.dias || []).find((d) => d.data === filtros.data) || (espaco.dias || [])[0];
    if (dia?.slots) return dia.slots;
    if (Array.isArray(espaco.slotsLivres)) {
      return espaco.slotsLivres.map((h) => ({ horarioInicio: h, horarioFim: h, status: 'LIVRE' }));
    }
    return [];
  };

  const avaliarEspaco = (espaco) => {
    const slots = obterSlots(espaco);
    const livres = slots.filter((s) => s.status === 'LIVRE');
    const bloqueados = slots.filter((s) => s.status === 'BLOQUEADO');
    if (espaco.disponivel === false) return { status: 'BLOQUEADO', podeReservar: false, livres };
    if (espaco.totalmenteLivre) return { status: 'LIVRE', podeReservar: true, livres };
    if (livres.length > 0) return { status: 'LIVRE', podeReservar: true, livres };
    if (bloqueados.length > 0) return { status: 'BLOQUEADO', podeReservar: false, livres };
    return { status: 'OCUPADO', podeReservar: false, livres };
  };

  const abrirReserva = (espaco) => {
    setFeedback({ tipo: '', texto: '' });
    setEspacoSelecionado(espaco);
    setFormReserva({ inicio: '08:00', fim: '10:00', participantes: 1, finalidade: '', especial: false });
  };

  const fecharReserva = useCallback(() => {
    if (reservando) return;
    setEspacoSelecionado(null);
  }, [reservando]);

  const handleConfirmarReserva = async () => {
    if (!espacoSelecionado) return;
    if (formReserva.fim <= formReserva.inicio) {
      setFeedback({ tipo: 'erro', texto: 'O horário final deve ser posterior ao horário inicial.' });
      return;
    }
    if (!formReserva.finalidade.trim()) {
      setFeedback({ tipo: 'erro', texto: 'Informe o motivo da reserva.' });
      return;
    }
    if (Number(formReserva.participantes) > Number(espacoSelecionado.capacidade)) {
      setFeedback({ tipo: 'erro', texto: `O número de participantes excede a capacidade (${espacoSelecionado.capacidade}).` });
      return;
    }

    setReservando(true);
    setFeedback({ tipo: '', texto: '' });
    try {
      const status = formReserva.especial ? 'PENDENTE_APROVACAO' : 'CONFIRMADA';
      const criada = await criarReserva({
        espacoId: espacoSelecionado.espacoId || espacoSelecionado.id,
        data: filtros.data,
        horarioInicio: formReserva.inicio,
        horarioFim: formReserva.fim,
        numeroParticipantes: Number(formReserva.participantes),
        finalidade: formReserva.finalidade.trim(),
        status,
      });
      setEspacoSelecionado(null);
      const msg = status === 'PENDENTE_APROVACAO'
        ? 'Reserva especial enviada para aprovação do administrador!'
        : `Reserva confirmada! Código: ${criada?.codigoConfirmacao || criada?.id || 'OK'}.`;
      setFeedback({ tipo: 'sucesso', texto: msg });
      carregarDisponibilidade();
    } catch (e) {
      setFeedback({ tipo: 'erro', texto: e.message || 'Erro ao criar reserva.' });
    } finally {
      setReservando(false);
    }
  };

  const nomeEspacoSel = espacoSelecionado?.nome || '';
  const capacidadeSel = espacoSelecionado?.capacidade;

  return (
    <>
      <PageHeader
        title="Disponibilidad de ambientes"
        subtitle="Consulte y reserve espacios disponibles para una fecha y horario."
      />

      {feedback.texto && !espacoSelecionado && (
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

      {/* Filtros */}
      <div style={{ display: 'flex', gap: 'var(--space-4)', flexWrap: 'wrap', alignItems: 'flex-end', marginBottom: 'var(--space-6)' }}>
        <div style={{ width: '180px' }}>
          <Input type="date" name="data" label="Fecha" value={filtros.data} onChange={handleFilterChange} />
        </div>
        <div style={{ width: '200px' }}>
          <Select name="tipo" label="Tipo" value={filtros.tipo} onChange={handleFilterChange} options={TIPOS} />
        </div>
        <div style={{ width: '160px' }}>
          <Input type="number" name="capacidadeMinima" label="Capacidad mínima" placeholder="10" value={filtros.capacidadeMinima} onChange={handleFilterChange} />
        </div>
        <div style={{ width: '170px' }}>
          <Select
            name="turno"
            label="Turno"
            value={filtros.turno}
            onChange={handleFilterChange}
            options={[
              { value: '', label: 'Todos' },
              { value: 'manha', label: 'Mañana' },
              { value: 'tarde', label: 'Tarde' },
              { value: 'noite', label: 'Noche' },
            ]}
          />
        </div>
      </div>

      {/* Resultados */}
      {carregando && <p style={{ color: 'var(--color-text-secondary)' }}>Cargando disponibilidad…</p>}

      {erro && <p role="alert" style={{ color: 'var(--color-error)' }}>{erro}</p>}

      {!carregando && espacos.length === 0 && !erro && (
        <EmptyState icon="🗓️" title="Sin ambientes" message="No hay ambientes que coincidan con los filtros seleccionados." />
      )}

      {espacos.length > 0 && (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))', gap: 'var(--space-5)' }}>
          {espacos.map((espaco) => {
            const id = espaco.espacoId || espaco.id;
            const { status, podeReservar } = avaliarEspaco(espaco);
            const badgeVariant = status === 'LIVRE' ? 'success' : status === 'BLOQUEADO' ? 'error' : 'neutral';
            const badgeLabel = status === 'LIVRE' ? 'Libre' : status === 'BLOQUEADO' ? 'Bloqueado' : 'Ocupado';
            return (
              <article key={id} style={cardStyle} data-testid={`agenda-card-${id}`}>
                <div style={thumbStyle} aria-hidden="true">{TIPO_ICON[espaco.tipo] || '🏛️'}</div>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-2)' }}>
                  <h2 style={{ margin: 0, fontSize: 'var(--font-size-lg)', fontWeight: 600 }}>{espaco.nome}</h2>
                  <Badge variant={badgeVariant}>{badgeLabel}</Badge>
                </div>
                <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                  {TIPO_LABEL[espaco.tipo] || espaco.tipo} · Capacidad {espaco.capacidade}
                </p>
                {espaco.localizacao && (
                  <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-text-muted)' }}>
                    {espaco.localizacao}
                  </p>
                )}
                {podeReservar ? (
                  <Button fullWidth onClick={() => abrirReserva(espaco)}>Reservar</Button>
                ) : (
                  <Button fullWidth variant="secondary" disabled>No disponible</Button>
                )}
              </article>
            );
          })}
        </div>
      )}

      {/* Modal Reservar ambiente */}
      <Modal
        isOpen={Boolean(espacoSelecionado)}
        onClose={fecharReserva}
        title="Reservar ambiente"
        size="lg"
        footer={
          <>
            <Button variant="secondary" onClick={fecharReserva} disabled={reservando}>Cancelar</Button>
            <Button onClick={handleConfirmarReserva} loading={reservando}>Confirmar reserva</Button>
          </>
        }
      >
        {espacoSelecionado && (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
            <div style={{ display: 'flex', gap: 'var(--space-4)', alignItems: 'center', padding: 'var(--space-3)', border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)' }}>
              <div style={{ ...thumbStyle, width: '120px', height: '80px', flexShrink: 0 }} aria-hidden="true">
                {TIPO_ICON[espacoSelecionado.tipo] || '🏛️'}
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)' }}>
                <span style={{ fontSize: 'var(--font-size-base)', fontWeight: 600 }}>{nomeEspacoSel}</span>
                <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                  {TIPO_LABEL[espacoSelecionado.tipo] || espacoSelecionado.tipo} · Capacidad {capacidadeSel}
                </span>
                {espacoSelecionado.localizacao && (
                  <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-muted)' }}>{espacoSelecionado.localizacao}</span>
                )}
              </div>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 'var(--space-4)' }}>
              <Input type="date" label="Fecha" value={filtros.data} onChange={(e) => setFiltros({ ...filtros, data: e.target.value })} />
              <Input type="time" label="Inicio" value={formReserva.inicio} onChange={(e) => setFormReserva({ ...formReserva, inicio: e.target.value })} />
              <Input type="time" label="Fin" value={formReserva.fim} onChange={(e) => setFormReserva({ ...formReserva, fim: e.target.value })} />
            </div>

            <Input
              type="number"
              min={1}
              max={capacidadeSel}
              label="Número de participantes"
              value={formReserva.participantes}
              onChange={(e) => setFormReserva({ ...formReserva, participantes: e.target.value })}
            />

            <Textarea
              label="Motivo de la reserva"
              rows={2}
              placeholder="Ej.: práctica de laboratorio del grupo"
              value={formReserva.finalidade}
              onChange={(e) => setFormReserva({ ...formReserva, finalidade: e.target.value })}
            />

            <label style={{ display: 'flex', alignItems: 'flex-start', gap: 'var(--space-2)', fontSize: 'var(--font-size-sm)', cursor: 'pointer' }}>
              <input
                type="checkbox"
                checked={formReserva.especial}
                onChange={(e) => setFormReserva({ ...formReserva, especial: e.target.checked })}
                style={{ marginTop: '2px', accentColor: 'var(--color-warning)' }}
              />
              <div>
                <strong style={{ color: 'var(--color-text-primary)' }}>Reserva especial (requer aprobación del administrador)</strong>
                <p style={{ margin: '2px 0 0', color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-xs)' }}>
                  No cuenta en tu cota semanal hasta ser aprobada. Entrará en la cola de aprobación del admin.
                </p>
              </div>
            </label>

            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: 'var(--space-3) var(--space-4)', borderRadius: 'var(--radius-md)', background: 'var(--color-surface-subtle)', fontSize: 'var(--font-size-sm)' }}>
              <span>
                <strong>Resumen:</strong> {nomeEspacoSel} · {filtros.data} · {formReserva.inicio} – {formReserva.fim}
              </span>
              <span style={{ color: 'var(--color-success)' }}>Disponible</span>
            </div>

            {feedback.tipo === 'erro' && feedback.texto && (
              <p role="alert" style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-error)' }}>{feedback.texto}</p>
            )}
          </div>
        )}
      </Modal>
    </>
  );
}
