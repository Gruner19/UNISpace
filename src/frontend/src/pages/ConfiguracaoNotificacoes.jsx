/**
 * ConfiguracaoNotificacoes.jsx — Configurações de notificações (issue #15)
 *
 * Diseño Mockup: encabezado + cards con listas de toggles (tipos, frecuencia,
 * medios de entrega) y botón de guardar.
 *
 * Nota: o backend ainda não expõe PUT /api/v1/usuarios/notificacoes, por isso
 * os valores são mantidos apenas em estado local (protótipo).
 */
import { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';

const TIPOS_NOTIFICACAO = [
  { id: 'reservaLembrete', label: 'Lembrete de reserva', ativo: true },
  { id: 'aprovacao', label: 'Confirmação de aprovação', ativo: true },
  { id: 'sistema', label: 'Atualizações do sistema', ativo: true },
  { id: 'promocao', label: 'Novidades e promoções', ativo: false },
];

const FREQUENCIA_OPCOES = [
  { id: 'imediato', label: 'Imediata', valor: 'imediato' },
  { id: 'resumoDiario', label: 'Resumo diário', valor: 'resumo_diario' },
  { id: 'resumoSemanal', label: 'Resumo semanal', valor: 'resumo_semanal' },
  { id: 'nenhum', label: 'Nenhuma', valor: 'nenhum' },
];

const MEIOS_OPCOES = [
  { id: 'push', label: 'Notificações push', valor: 'push' },
  { id: 'email', label: 'Email', valor: 'email' },
  { id: 'sms', label: 'SMS', valor: 'sms' },
];

const cardStyle = {
  border: '1px solid var(--color-border)',
  borderRadius: 'var(--radius-lg)',
  background: 'var(--color-surface)',
  padding: 'var(--space-6)',
  display: 'flex',
  flexDirection: 'column',
  gap: '4px',
};

const optionRowStyle = {
  display: 'flex',
  justifyContent: 'space-between',
  alignItems: 'center',
  padding: '14px 0',
  borderTop: '1px solid var(--color-border-subtle)',
  fontSize: 'var(--font-size-sm)',
  cursor: 'pointer',
};

const checkboxStyle = {
  width: '18px',
  height: '18px',
  accentColor: 'var(--color-primary)',
  cursor: 'pointer',
  flexShrink: 0,
};

export function ConfiguracaoNotificacoes() {
  const { usuario } = useAuth();

  const [tiposSelecionados, setTiposSelecionados] = useState(
    TIPOS_NOTIFICACAO.map((t) => t.ativo)
  );
  const [frequencia, setFrequencia] = useState('imediato');
  const [meiosSelecionados, setMeiosSelecionados] = useState(['push', 'email']);
  const [mensagem, setMensagem] = useState('');

  const handleSalvar = () => {
    // Payload montado para futura integração com
    // PUT /api/v1/usuarios/notificacoes (ainda inexistente no backend).
    void {
      usuarioId: usuario?.id,
      tiposNotificacao: tiposSelecionados.map((ativo, i) => ({
        tipo: TIPOS_NOTIFICACAO[i].id,
        ativo,
      })),
      frequencia,
      meios: meiosSelecionados,
    };
    setMensagem('Configurações salvas.');
  };

  const alternarMeio = (valor, ativo) => {
    setMeiosSelecionados((antigos) =>
      ativo ? [...antigos, valor] : antigos.filter((item) => item !== valor)
    );
  };

  return (
    <>
      <PageHeader
        title="Notificações"
        subtitle="Gerencie como e quando será notificado sobre novidades do sistema."
      />

      {mensagem && (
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
          {mensagem}
        </p>
      )}

      <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-6)', maxWidth: '880px' }}>
        {/* Tipos de notificação */}
        <section style={cardStyle} aria-labelledby="titulo-tipos">
          <h2 id="titulo-tipos" style={{ margin: '0 0 var(--space-2)', fontSize: '1.0625rem', fontWeight: 600 }}>
            Tipos de Notificação
          </h2>
          {TIPOS_NOTIFICACAO.map((tipo, index) => (
            <label key={tipo.id} htmlFor={`tipo-${tipo.id}`} style={optionRowStyle}>
              <span>{tipo.label}</span>
              <input
                type="checkbox"
                id={`tipo-${tipo.id}`}
                checked={tiposSelecionados[index]}
                onChange={(e) =>
                  setTiposSelecionados((antigos) => {
                    const novos = [...antigos];
                    novos[index] = e.target.checked;
                    return novos;
                  })
                }
                style={checkboxStyle}
              />
            </label>
          ))}
        </section>

        {/* Frequência */}
        <section style={cardStyle} aria-labelledby="titulo-frequencia">
          <h2 id="titulo-frequencia" style={{ margin: '0 0 var(--space-2)', fontSize: '1.0625rem', fontWeight: 600 }}>
            Frequência
          </h2>
          {FREQUENCIA_OPCOES.map((opcao) => (
            <label key={opcao.id} htmlFor={`freq-${opcao.id}`} style={optionRowStyle}>
              <span>{opcao.label}</span>
              <input
                type="radio"
                id={`freq-${opcao.id}`}
                name="frequencia"
                value={opcao.valor}
                checked={frequencia === opcao.valor}
                onChange={() => setFrequencia(opcao.valor)}
                style={checkboxStyle}
              />
            </label>
          ))}
        </section>

        {/* Meios de entrega */}
        <section style={cardStyle} aria-labelledby="titulo-meios">
          <h2 id="titulo-meios" style={{ margin: '0 0 var(--space-2)', fontSize: '1.0625rem', fontWeight: 600 }}>
            Meios de Entrega
          </h2>
          {MEIOS_OPCOES.map((meio) => (
            <label key={meio.id} htmlFor={`meio-${meio.id}`} style={optionRowStyle}>
              <span>{meio.label}</span>
              <input
                type="checkbox"
                id={`meio-${meio.id}`}
                checked={meiosSelecionados.includes(meio.valor)}
                onChange={(e) => alternarMeio(meio.valor, e.target.checked)}
                style={checkboxStyle}
              />
            </label>
          ))}
        </section>

        <div>
          <Button onClick={handleSalvar}>Salvar configurações</Button>
        </div>
      </div>
    </>
  );
}
