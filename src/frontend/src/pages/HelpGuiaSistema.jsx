/**
 * HelpGuiaSistema.jsx — Ajuda e Guia do Sistema
 *
 * Diseño Mockup: encabezado + grid de 5 passos + FAQ (accordion) e card de
 * contato em duas colunas.
 */
import { useAuth } from '../context/AuthContext';
import { PageHeader } from '../components/ui/PageHeader';

const cardStyle = {
  border: '1px solid var(--color-border)',
  borderRadius: 'var(--radius-lg)',
  background: 'var(--color-surface)',
  padding: 'var(--space-5)',
};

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
    <>
      <PageHeader
        title="Ajuda"
        subtitle="Suporte e orientação para aproveitar ao máximo o sistema UNISpace."
      />

      {usuario?.nome && (
        <p style={{ margin: '0 0 var(--space-6)', fontSize: 'var(--font-size-base)', fontWeight: 500 }}>
          Olá, {usuario.nome}
        </p>
      )}

      {/* Passo a passo */}
      <section
        aria-label="Tutoriais passo a passo"
        style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 'var(--space-4)', marginBottom: 'var(--space-6)' }}
      >
        {tutorialSteps.map((step) => (
          <article key={step.titulo} style={{ ...cardStyle, padding: 'var(--space-5)', display: 'flex', flexDirection: 'column', gap: 'var(--space-2)' }}>
            <h3 style={{ margin: 0, fontSize: '0.9375rem', fontWeight: 600 }}>{step.titulo}</h3>
            <p style={{ margin: 0, fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', lineHeight: 1.5 }}>
              {step.descricao}
            </p>
          </article>
        ))}
      </section>

      <div style={{ display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 'var(--space-6)', alignItems: 'start' }}>
        {/* FAQ */}
        <section style={{ ...cardStyle, padding: 'var(--space-6)' }} aria-labelledby="titulo-faq">
          <h2 id="titulo-faq" style={{ margin: '0 0 var(--space-2)', fontSize: '1.0625rem', fontWeight: 600 }}>
            Perguntas Frequentes
          </h2>
          {faqs.map((faq) => (
            <details
              key={faq.pergunta}
              style={{ borderBottom: '1px solid var(--color-border-subtle)', padding: 'var(--space-4) 0' }}
            >
              <summary style={{ cursor: 'pointer', fontSize: '0.9375rem', fontWeight: 500 }}>
                {faq.pergunta}
              </summary>
              <p style={{ margin: '10px 0 0', fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)', lineHeight: 1.6 }}>
                {faq.resposta}
              </p>
            </details>
          ))}
        </section>

        {/* Contato */}
        <section style={{ ...cardStyle, padding: 'var(--space-6)', display: 'flex', flexDirection: 'column', gap: 'var(--space-5)' }} aria-labelledby="titulo-contato">
          <h2 id="titulo-contato" style={{ margin: 0, fontSize: '1.0625rem', fontWeight: 600 }}>
            Contato
          </h2>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: 'var(--font-size-sm)' }}>
            <span style={{ fontWeight: 500 }}>Administração UNISpace:</span>
            <span style={{ color: 'var(--color-text-secondary)' }}>Email: adm@unispace.university</span>
            <span style={{ color: 'var(--color-text-secondary)' }}>Horário de atendimento: Segunda a Sexta, 08h às 18h</span>
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', fontSize: 'var(--font-size-sm)', borderTop: '1px solid var(--color-border-subtle)', paddingTop: 'var(--space-5)' }}>
            <span style={{ fontWeight: 500 }}>Sala de TI:</span>
            <span style={{ color: 'var(--color-text-secondary)' }}>Email: ti@unispace.university</span>
            <span style={{ color: 'var(--color-text-secondary)' }}>Resposta em até 24 horas úteis</span>
          </div>
        </section>
      </div>
    </>
  );
}
