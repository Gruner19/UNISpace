/**
 * InicioPage.jsx — Início do estudante
 *
 * Diseño Mockup: resumen de la próxima reserva, reservas de la semana, cuota
 * semanal, prioridad y acciones rápidas.
 */
import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { getMinhasReservas } from '../services/reservationService';
import { Badge } from '../components/ui/Badge';
import { Button } from '../components/ui/Button';

const cardStyle = {
  border: '1px solid var(--color-border)',
  borderRadius: 'var(--radius-lg)',
  background: 'var(--color-surface)',
  padding: 'var(--space-6)',
};

const STATUS_LABEL = {
  CONFIRMADA: { label: 'Confirmada', variant: 'success' },
  confirmada: { label: 'Confirmada', variant: 'success' },
  PENDENTE_APROVACAO: { label: 'Pendente de aprovação', variant: 'warning' },
  pendente: { label: 'Pendente de aprovação', variant: 'warning' },
  CANCELADA_BLOQUEIO: { label: 'Cancelada por bloqueio', variant: 'error' },
  CANCELADA_ADMIN: { label: 'Cancelada pelo administrador', variant: 'error' },
  CANCELADA_USUARIO: { label: 'Cancelada pelo usuário', variant: 'error' },
  cancelada: { label: 'Cancelada', variant: 'error' },
};

function statusInfo(status) {
  return STATUS_LABEL[status] || { label: status || '—', variant: 'neutral' };
}

function primeiroNome(nome) {
  return (nome || '').trim().split(/\s+/)[0] || 'estudante';
}

export function InicioPage() {
  const { usuario } = useAuth();
  const navigate = useNavigate();
  const [reservas, setReservas] = useState([]);
  const [carregando, setCarregando] = useState(true);

  useEffect(() => {
    let ativo = true;
    (async () => {
      try {
        const lista = await getMinhasReservas();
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

  const proxima = reservas[0];
  const usadasHoras = 6;
  const totalHoras = 15;
  const percentual = Math.min(100, Math.round((usadasHoras / totalHoras) * 100));

  return (
    <>
      <div style={{ marginBottom: 'var(--space-6)' }}>
        <h1 style={{ margin: '0 0 6px', fontSize: 'var(--font-size-3xl)', fontWeight: 600, letterSpacing: '-0.01em' }}>
          Olá, {primeiroNome(usuario?.nome)}
        </h1>
        <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
          Resumo das suas reservas e da sua cota desta semana.
        </p>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 'var(--space-6)', alignItems: 'start' }}>
        {/* Coluna principal */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
          {/* Próxima reserva */}
          <section style={cardStyle} aria-labelledby="titulo-proxima-reserva">
            <div style={{ display: 'flex', gap: 'var(--space-5)', alignItems: 'center', flexWrap: 'wrap' }}>
              <div
                aria-hidden="true"
                style={{
                  width: '200px',
                  height: '120px',
                  borderRadius: 'var(--radius-md)',
                  background: 'linear-gradient(135deg, #EEF2F6 0%, #E1E8EF 100%)',
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  fontSize: '2.5rem',
                  flexShrink: 0,
                }}
              >
                🏛️
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
                <span style={{ fontSize: 'var(--font-size-xs)', fontWeight: 500, color: 'var(--color-text-secondary)', textTransform: 'uppercase', letterSpacing: '0.04em' }}>
                  Próxima reserva
                </span>
                <h2 id="titulo-proxima-reserva" style={{ margin: 0, fontSize: 'var(--font-size-xl)', fontWeight: 600 }}>
                  {carregando ? 'Carregando…' : proxima ? proxima.espacoNome || proxima.espace || proxima.espacoId : 'Nenhuma reserva agendada'}
                </h2>
                {proxima && (
                  <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                    {proxima.data} · {proxima.horarioInicio} – {proxima.horarioFim}
                  </p>
                )}
                <div style={{ display: 'flex', gap: 'var(--space-2)', marginTop: 'var(--space-1)', flexWrap: 'wrap' }}>
                  <Button size="sm" variant="secondary" onClick={() => navigate('/minhas-reservas')}>
                    Ver detalhes
                  </Button>
                  <Button size="sm" variant="secondary" onClick={() => navigate('/minhas-reservas')}>
                    Cancelar
                  </Button>
                </div>
              </div>
            </div>
          </section>

          {/* Reservas da semana */}
          <section style={cardStyle} aria-labelledby="titulo-reservas-semana">
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 'var(--space-2)' }}>
              <h2 id="titulo-reservas-semana" style={{ margin: 0, fontSize: '1.0625rem', fontWeight: 600 }}>
                Minhas reservas da semana
              </h2>
              <Link to="/minhas-reservas" style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-primary)' }}>
                Ver todas
              </Link>
            </div>

            {carregando ? (
              <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>Carregando reservas…</p>
            ) : reservas.length === 0 ? (
              <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                Nenhuma reserva nesta semana.
              </p>
            ) : (
              <div style={{ display: 'flex', flexDirection: 'column' }}>
                {reservas.map((reserva) => {
                  const info = statusInfo(reserva.status);
                  return (
                    <div
                      key={reserva.id}
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: 'var(--space-4)',
                        flexWrap: 'wrap',
                        padding: '14px 0',
                        borderTop: '1px solid var(--color-border-subtle)',
                        fontSize: 'var(--font-size-sm)',
                      }}
                    >
                      <span style={{ fontWeight: 500 }}>{reserva.espacoNome || reserva.espace || reserva.espacoId}</span>
                      <span style={{ color: 'var(--color-text-secondary)' }}>
                        {reserva.data} · {reserva.horarioInicio} – {reserva.horarioFim}
                      </span>
                      <Badge variant={info.variant}>{info.label}</Badge>
                    </div>
                  );
                })}
              </div>
            )}
          </section>
        </div>

        {/* Coluna lateral */}
        <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)' }}>
          {/* Cota semanal */}
          <section style={cardStyle} aria-labelledby="titulo-cota">
            <h2 id="titulo-cota" style={{ margin: '0 0 var(--space-4)', fontSize: '1.0625rem', fontWeight: 600 }}>
              Cota semanal
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: 'var(--font-size-sm)' }}>
                <span>Horas usadas</span>
                <span style={{ color: 'var(--color-text-secondary)' }}>{usadasHoras} de {totalHoras} h</span>
              </div>
              <div style={{ height: '8px', borderRadius: 'var(--radius-full)', background: 'var(--color-surface-subtle)', overflow: 'hidden' }}>
                <div style={{ width: `${percentual}%`, height: '100%', background: 'var(--color-primary)' }} />
              </div>
            </div>
            <p style={{ margin: 'var(--space-4) 0 0', fontSize: 'var(--font-size-xs)', color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
              Se restabelece a cada semana. As reservas canceladas pelo usuário contam dentro da cota.
            </p>
          </section>

          {/* Prioridade */}
          <section style={cardStyle} aria-labelledby="titulo-prioridade">
            <h2 id="titulo-prioridade" style={{ margin: '0 0 var(--space-4)', fontSize: '1.0625rem', fontWeight: 600 }}>
              Prioridade desta semana
            </h2>
            <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
              Seu curso tem prioridade <strong style={{ color: 'var(--color-text-primary)' }}>2ª posição</strong> na reserva de ambientes para a semana.
            </p>
          </section>

          {/* Ações rápidas */}
          <section style={cardStyle} aria-labelledby="titulo-acoes-rapidas">
            <h2 id="titulo-acoes-rapidas" style={{ margin: '0 0 var(--space-4)', fontSize: '1.0625rem', fontWeight: 600 }}>
              Ações rápidas
            </h2>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              <Button fullWidth onClick={() => navigate('/agenda')}>Reservar um ambiente</Button>
              <Button fullWidth variant="secondary" onClick={() => navigate('/agenda')}>
                Consultar disponibilidade
              </Button>
            </div>
          </section>
        </div>
      </div>
    </>
  );
}

export default InicioPage;
