/**
 * ReportesPage.jsx — Relatórios de uso (admin)
 *
 * Diseño Mockup: encabezado + filtros (período, tipo, espaço) + gráfico
 * placeholder + tabela de uso por ambiente.
 */
import { useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Button } from '../components/ui/Button';
import { Select } from '../components/ui/Select';
import { PageHeader } from '../components/ui/PageHeader';
import { Badge } from '../components/ui/Badge';

const cardStyle = {
  border: '1px solid var(--color-border)',
  borderRadius: 'var(--radius-lg)',
  background: 'var(--color-surface)',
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

const ESPACOS = [
  { id: 'espaco-lab-01', nome: 'Laboratório de Engenharia de Software' },
  { id: 'espaco-sala-01', nome: 'Sala de Estudo da Biblioteca' },
  { id: 'espaco-aud-01', nome: 'Auditório Principal' },
  { id: 'espaco-quadra-01', nome: 'Quadra Poliesportiva' },
];

export function ReportesPage() {
  const { usuario } = useAuth();
  const [filtros, setFiltros] = useState({ periodo: 'ultimo-mes', tipo: '', espaco: '' });
  const [gerado, setGerado] = useState(false);

  useEffect(() => {
    setGerado(false);
  }, [filtros]);

  const isAdmin = usuario?.perfil === 'ADMINISTRADOR';

  if (!usuario) return null;

  if (!isAdmin) {
    return (
      <section
        role="alert"
        style={{
          padding: 'var(--space-5)',
          borderRadius: 'var(--radius-lg)',
          background: 'var(--color-error-bg)',
          border: '1px solid var(--color-error-border)',
          color: 'var(--color-error)',
        }}
      >
        <h2 style={{ marginTop: 0 }}>Acesso restrito a administradores</h2>
        <p style={{ margin: 0 }}>Apenas usuários administradores podem acessar os relatórios de uso.</p>
      </section>
    );
  }

  return (
    <>
      <PageHeader
        title="Relatórios de uso"
        subtitle="Ocupação de ambientes por período, tipo e espaço."
        actions={<Badge variant="warning">Pendente</Badge>}
      />

      <div style={{ display: 'flex', gap: 'var(--space-3)', flexWrap: 'wrap', alignItems: 'flex-end', marginBottom: 'var(--space-5)' }}>
        <div style={{ width: '180px' }}>
          <Select
            label="Período"
            value={filtros.periodo}
            onChange={(e) => setFiltros({ ...filtros, periodo: e.target.value })}
            options={[
              { value: 'ultimo-mes', label: 'Último mês' },
              { value: 'semestre', label: 'Semestre' },
              { value: 'personalizado', label: 'Personalizado' },
            ]}
          />
        </div>
        <div style={{ width: '200px' }}>
          <Select
            label="Tipo"
            value={filtros.tipo}
            onChange={(e) => setFiltros({ ...filtros, tipo: e.target.value })}
            options={[
              { value: '', label: 'Todos' },
              { value: 'LABORATORIO', label: 'Laboratório' },
              { value: 'SALA_ESTUDO', label: 'Sala de estudo' },
              { value: 'AUDITORIO', label: 'Auditório' },
              { value: 'AREA_ESPORTIVA', label: 'Área esportiva' },
            ]}
          />
        </div>
        <div style={{ width: '240px' }}>
          <Select
            label="Espaço"
            value={filtros.espaco}
            onChange={(e) => setFiltros({ ...filtros, espaco: e.target.value })}
            options={[{ value: '', label: 'Todos' }, ...ESPACOS.map((e) => ({ value: e.id, label: e.nome }))]}
          />
        </div>
        <Button onClick={() => setGerado(true)}>Gerar</Button>
      </div>

      <div
        style={{
          border: '1px dashed var(--color-border)',
          borderRadius: 'var(--radius-lg)',
          background: 'var(--color-surface)',
          height: '240px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          color: 'var(--color-text-secondary)',
          fontSize: 'var(--font-size-sm)',
          marginBottom: 'var(--space-5)',
        }}
      >
        Gráfico de uso por ambiente {gerado ? '(sem dados)' : '(selecione os filtros e gere o relatório)'}
      </div>

      <div style={{ ...cardStyle, overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--font-size-sm)' }}>
          <thead>
            <tr>
              <th style={thStyle}>Ambiente</th>
              <th style={thStyle}>Reservas</th>
              <th style={thStyle}>Horas utilizadas</th>
              <th style={thStyle}>Cancelamentos</th>
            </tr>
          </thead>
          <tbody>
            {ESPACOS.map((espaco) => (
              <tr key={espaco.id}>
                <td style={tdStyle}>{espaco.nome}</td>
                <td style={tdStyle}>—</td>
                <td style={tdStyle}>—</td>
                <td style={tdStyle}>—</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default ReportesPage;
