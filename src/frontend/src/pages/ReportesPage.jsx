/**
 * ReportesPage.jsx — Relatórios de uso (admin) (T10.2)
 *
 * Consume GET /api/v1/relatorios/uso via relatorioService.
 */
import { useEffect, useState, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import { gerarRelatorioUso } from '../services/relatorioService';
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

export function ReportesPage() {
  const { usuario } = useAuth();
  const [filtros, setFiltros] = useState({ periodo: 'ultimo-mes', tipo: '', espaco: '' });
  const [relatorio, setRelatorio] = useState(null);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState(null);
  const [espacos, setEspacos] = useState([]);

  useEffect(() => {
    setRelatorio(null);
    setErro(null);
  }, [filtros]);

  const gerarRelatorio = useCallback(async () => {
    setCarregando(true);
    setErro(null);
    try {
      // Calcular datas según período seleccionado
      const hoje = new Date();
      let dataInicio, dataFim;
      
      if (filtros.periodo === 'ultimo-mes') {
        dataFim = hoje.toISOString().split('T')[0];
        const inicio = new Date(hoje);
        inicio.setMonth(inicio.getMonth() - 1);
        dataInicio = inicio.toISOString().split('T')[0];
      } else if (filtros.periodo === 'semestre') {
        dataFim = hoje.toISOString().split('T')[0];
        const inicio = new Date(hoje);
        inicio.setMonth(inicio.getMonth() - 6);
        dataInicio = inicio.toISOString().split('T')[0];
      } else {
        // personalizado - últimos 30 días por defecto
        dataFim = hoje.toISOString().split('T')[0];
        const inicio = new Date(hoje);
        inicio.setDate(inicio.getDate() - 30);
        dataInicio = inicio.toISOString().split('T')[0];
      }

      const dados = await gerarRelatorioUso({
        dataInicio,
        dataFim,
        tipo: filtros.tipo || null,
        espacoId: filtros.espaco || null,
      });

      setRelatorio(dados);
      // Cargar espacios para el selector
      if (dados.espacos && dados.espacos.length > 0) {
        setEspacos(dados.espacos.map(e => ({ id: e.espacoId, nome: e.nome })));
      }
    } catch (e) {
      setErro(e.message || 'Erro ao gerar relatório.');
    } finally {
      setCarregando(false);
    }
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
        actions={relatorio ? <Badge variant="success">Gerado</Badge> : <Badge variant="warning">Pendente</Badge>}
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
            options={[{ value: '', label: 'Todos' }, ...espacos.map((e) => ({ value: e.id, label: e.nome }))]}
          />
        </div>
        <Button onClick={gerarRelatorio} disabled={carregando}>
          {carregando ? 'Gerando...' : 'Gerar'}
        </Button>
      </div>

      {erro && (
        <div
          role="alert"
          style={{
            padding: 'var(--space-4)',
            borderRadius: 'var(--radius-lg)',
            background: 'var(--color-error-bg)',
            border: '1px solid var(--color-error-border)',
            color: 'var(--color-error)',
            marginBottom: 'var(--space-5)',
          }}
        >
          <p style={{ margin: 0 }}>{erro}</p>
        </div>
      )}

      {relatorio && (
        <>
          <div style={{ ...cardStyle, padding: 'var(--space-5)', marginBottom: 'var(--space-5)' }}>
            <h3 style={{ marginTop: 0, marginBottom: 'var(--space-4)' }}>Resumo do período</h3>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: 'var(--space-4)' }}>
              <div>
                <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: 'var(--font-size-sm)' }}>Total de reservas</p>
                <p style={{ margin: 'var(--space-1) 0 0', fontSize: 'var(--font-size-xl)', fontWeight: 600 }}>{relatorio.totais.totalReservas}</p>
              </div>
              <div>
                <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: 'var(--font-size-sm)' }}>Horas utilizadas</p>
                <p style={{ margin: 'var(--space-1) 0 0', fontSize: 'var(--font-size-xl)', fontWeight: 600 }}>{relatorio.totais.horasUtilizadas}h</p>
              </div>
              <div>
                <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: 'var(--font-size-sm)' }}>Cancelamentos</p>
                <p style={{ margin: 'var(--space-1) 0 0', fontSize: 'var(--font-size-xl)', fontWeight: 600 }}>{relatorio.totais.cancelamentos}</p>
              </div>
              <div>
                <p style={{ margin: 0, color: 'var(--color-text-muted)', fontSize: 'var(--font-size-sm)' }}>Taxa de cancelamento</p>
                <p style={{ margin: 'var(--space-1) 0 0', fontSize: 'var(--font-size-xl)', fontWeight: 600 }}>{relatorio.totais.taxaCancelamento}%</p>
              </div>
            </div>
            <p style={{ margin: 'var(--space-3) 0 0', color: 'var(--color-text-muted)', fontSize: 'var(--font-size-sm)' }}>
              Período: {relatorio.periodo.dataInicio} a {relatorio.periodo.dataFim} ({relatorio.periodo.dias} dias)
            </p>
          </div>

          <div style={{ ...cardStyle, padding: 'var(--space-5)', marginBottom: 'var(--space-5)' }}>
            <h3 style={{ marginTop: 0, marginBottom: 'var(--space-4)' }}>Uso por ambiente</h3>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-3)' }}>
              {relatorio.espacos.map((espaco) => {
                const maxHoras = Math.max(...relatorio.espacos.map(e => e.horasUtilizadas), 1);
                const porcentagem = (espaco.horasUtilizadas / maxHoras) * 100;
                return (
                  <div key={espaco.espacoId}>
                    <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 'var(--space-1)' }}>
                      <span style={{ fontWeight: 500 }}>{espaco.nome}</span>
                      <span style={{ color: 'var(--color-text-muted)' }}>{espaco.horasUtilizadas}h</span>
                    </div>
                    <div style={{ height: '8px', background: 'var(--color-border-subtle)', borderRadius: 'var(--radius-sm)', overflow: 'hidden' }}>
                      <div
                        style={{
                          width: `${porcentagem}%`,
                          height: '100%',
                          background: 'var(--color-primary)',
                          transition: 'width 0.3s ease',
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}

      {!relatorio && !carregando && (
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
          Selecione os filtros e clique em "Gerar" para ver o relatório
        </div>
      )}

      <div style={{ ...cardStyle, overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--font-size-sm)' }}>
          <thead>
            <tr>
              <th style={thStyle}>Ambiente</th>
              <th style={thStyle}>Reservas</th>
              <th style={thStyle}>Horas utilizadas</th>
              <th style={thStyle}>Cancelamentos</th>
              <th style={thStyle}>Confirmadas</th>
              <th style={thStyle}>Pendentes</th>
            </tr>
          </thead>
          <tbody>
            {relatorio ? (
              relatorio.espacos.map((espaco) => (
                <tr key={espaco.espacoId}>
                  <td style={tdStyle}>{espaco.nome}</td>
                  <td style={tdStyle}>{espaco.totalReservas}</td>
                  <td style={tdStyle}>{espaco.horasUtilizadas}h</td>
                  <td style={tdStyle}>{espaco.cancelamentos}</td>
                  <td style={tdStyle}>{espaco.confirmadas}</td>
                  <td style={tdStyle}>{espaco.pendentes}</td>
                </tr>
              ))
            ) : (
              <tr>
                <td style={tdStyle} colSpan={6}>Gere o relatório para ver os dados</td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </>
  );
}

export default ReportesPage;
