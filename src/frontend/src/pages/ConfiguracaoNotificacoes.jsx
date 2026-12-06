/**
 * ConfiguracaoNotificacoes.jsx — Tela de configurações de notificações (issue #15)
 *
 * Permite ao usuário configurar quais tipos de notificações recebe,
 * a frequência e o meio de entrega (push, email, SMS).
 *
 * Nota: o backend ainda não expõe PUT /api/v1/usuarios/notificacoes,
 * por isso os valores são mantidos apenas em estado local (protótipo).
 */

import { useState } from 'react';
import { useAuth } from '../context/AuthContext';

const TIPOS_NOTIFICACAO = [
  { id: 'reservaLembrete', label: 'Lembrete de reserva', ativo: true },
  { id: 'aprovacao', label: 'Confirmação de aprovação', ativo: false },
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

const rowStyle = {
  display: 'flex',
  alignItems: 'center',
  gap: '0.75rem',
  padding: '0.625rem 0.75rem',
  backgroundColor: 'var(--color-surface)',
  border: '1px solid var(--color-border)',
  borderRadius: '0.375rem',
  marginBottom: '0.5rem',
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

  return (
    <div style={{ padding: '2rem', minHeight: '100vh' }}>
      <h1 style={{ marginBottom: '1rem' }}>🔔 UNISpace - Configurações de Notificações</h1>
      <p style={{ marginBottom: '1.5rem' }}>
        Gerencie como e quando será notificado sobre novidades do sistema.
      </p>

      {mensagem && (
        <p style={{ marginBottom: '1rem' }} role="status">
          {mensagem}
        </p>
      )}

      {/* Seção: Tipos de Notificação */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ marginBottom: '0.5rem' }}>Tipos de Notificação</h3>
        {TIPOS_NOTIFICACAO.map((tipo, index) => (
          <div key={tipo.id} style={rowStyle}>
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
            />
            <label htmlFor={`tipo-${tipo.id}`} style={{ flexGrow: 1 }}>
              {tipo.label}
            </label>
          </div>
        ))}
      </div>

      {/* Seção: Frequência (radio: apenas uma opção) */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ marginBottom: '0.5rem' }}>Frequência</h3>
        {FREQUENCIA_OPCOES.map((opcao) => (
          <div key={opcao.id} style={rowStyle}>
            <input
              type="radio"
              id={`freq-${opcao.id}`}
              name="frequencia"
              value={opcao.valor}
              checked={frequencia === opcao.valor}
              onChange={() => setFrequencia(opcao.valor)}
            />
            <label htmlFor={`freq-${opcao.id}`}>{opcao.label}</label>
          </div>
        ))}
      </div>

      {/* Seção: Meios */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ marginBottom: '0.5rem' }}>Meios de Entrega</h3>
        {MEIOS_OPCOES.map((meio) => (
          <div key={meio.id} style={rowStyle}>
            <input
              type="checkbox"
              id={`meio-${meio.id}`}
              checked={meiosSelecionados.includes(meio.valor)}
              onChange={(e) => {
                setMeiosSelecionados((antigos) => {
                  if (e.target.checked) {
                    return [...antigos, meio.valor];
                  }
                  return antigos.filter((valor) => valor !== meio.valor);
                });
              }}
            />
            <label htmlFor={`meio-${meio.id}`}>{meio.label}</label>
          </div>
        ))}
      </div>

      {/* Botão de Salvar */}
      <div style={{ marginTop: '2rem' }}>
        <button
          type="button"
          style={{
            width: '100%',
            marginBottom: '0.5rem',
            padding: '0.625rem 1rem',
            backgroundColor: 'var(--color-primary)',
            color: 'var(--color-text-white)',
            border: '1px solid var(--color-border)',
            borderRadius: '0.375rem',
            fontWeight: 600,
          }}
          onClick={handleSalvar}
        >
          Salvar configurações
        </button>
      </div>
    </div>
  );
}
