/**
 * HelpGuiaSistema.jsx — Tela de Ajuda e Guia do Sistema
 *
 * Tela informativa que fornece suporte ao usuário com tutoriais,
 * perguntas frequentes e contatos de suporte.
 *
 * Endpoints consumidos: (apenas leitura, sem alteração de estado)
 * - GET /api/v1/sistema/info (opcional)
 */

import { useAuth } from '../context/AuthContext';

export function HelpGuiaSistema() {
  const { usuario } = useAuth();

  const tutorialSteps = [
    {
      titulo: 'Passo 1: Registro',
      descricao:
        'Use seu email institucional (ex: usuario@aluno.ufop.edu.br) para se cadastrar no sistema.',
    },
    {
      titulo: 'Passo 2: Busca de Espaços',
      descricao:
        'Utilize filtros de tipo, capacidade e localização para encontrar o ambiente desejado.',
    },
    {
      titulo: 'Passo 3: Reserva',
      descricao:
        'Selecione o horário disponível e confirme sua reserva. Reserve com no mínimo 2 horas de antecedência.',
    },
    {
      titulo: 'Passo 4: Cancelamento',
      descricao:
        'Reservas podem ser canceladas até 2 horas antes do horário sem penalidade na cota semanal.',
    },
    {
      titulo: 'Passo 5: Suporte',
      descricao:
        'Em caso de dúvidas, contacte a administração ou consulte as FAQs abaixo.',
    },
  ];

  const faqs = [
    {
      pergunta: 'Como recuperar minha senha?',
      resposta:
        'Use a opção "Esqueci minha senha" na tela de login e informe seu email institucional.',
    },
    {
      pergunta: 'Como cancelar uma reserva?',
      resposta:
        'Acesse Minhas Reservas, selecione a reserva e clique em Cancelar. O cancelamento com mais de 2 horas de antecedência não conta na cota.',
    },
    {
      pergunta: 'Como solicitar um novo espaço?',
      resposta:
        'Acesse o painel administrativo ou contacte a administração para solicitar um novo ambiente.',
    },
  ];

  return (
    <div style={{ padding: '2rem', minHeight: '100vh' }}>
      <div>
        <div>
          <div>
            <h1 style={{ marginBottom: '1rem' }}>❓ UNISpace - Ajuda e Guia</h1>
            <p style={{ marginBottom: '1.5rem' }}>
              Suporte e orientação para aproveitar ao máximo o sistema UNISpace.
            </p>
          </div>
        </div>
      </div>

      {/* Seção: Tutoriais Passo a Passo */}
      <div style={{ marginBottom: '1.5rem' }}>
        <h3 style={{ marginBottom: '0.5rem' }}>{usuario ? `Olá, ${usuario.nome}` : 'Olá!'}</h3>
        {tutorialSteps.map((step) => (
          <div
            key={step.titulo}
            style={{
              marginBottom: '1rem',
              padding: '0.75rem',
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: '0.375rem',
            }}
          >
            <h4 style={{ marginBottom: '0.25rem' }}>{step.titulo}</h4>
            <p>{step.descricao}</p>
          </div>
        ))}
      </div>

      {/* Sección: FAQs */}
      <div>
        <h3 style={{ marginBottom: '0.5rem' }}>Perguntas Frequentes</h3>
        {faqs.map((faq) => (
          <div
            key={faq.pergunta}
            style={{
              marginBottom: '0.75rem',
              padding: '0.5rem',
              borderBottom: '1px solid var(--color-border)',
            }}
          >
            <strong>{faq.pergunta}</strong>
            <p>{faq.resposta}</p>
          </div>
        ))}
      </div>

      {/* Sección: Contatos */}
      <div style={{ marginTop: '1.5rem' }}>
        <h3>Contato</h3>
        <p>
          <strong>Administração UNISpace:</strong><br />
          Email: adm@unispace.university<br />
          Horário de atendimento: Segunda a Sexta, 08h às 18h
        </p>
        <p>
          <strong>Sala de TI:</strong><br />
          Email: ti@unispace.university<br />
          Respuesta en hasta 24 horas úteis
        </p>
      </div>
    </div>
  );
}