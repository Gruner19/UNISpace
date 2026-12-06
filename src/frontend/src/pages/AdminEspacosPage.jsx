/**
 * AdminEspacosPage.jsx — Panel administrativo de espacios y bloqueos
 *
 * Diseño Mockup:
 * - Encabezado + botón "Adicionar Espaço" (modal de cadastro)
 * - Lista de espacios con acciones Manutención / Desactivar
 * - Formulario de bloqueo de manutención (RN-06/RN-07)
 * - Lista de bloqueos activos con acciones Editar / Liberar
 *
 * Endpoints: GET/POST/PUT/DELETE /api/v1/espacos · /api/v1/bloqueios
 */
import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  listarBloqueios,
  criarBloqueio,
  atualizarBloqueio,
  removerBloqueio,
} from '../services/bloqueioService';
import { PageHeader } from '../components/ui/PageHeader';
import { Button } from '../components/ui/Button';
import { Badge } from '../components/ui/Badge';
import { Input } from '../components/ui/Input';
import { Select } from '../components/ui/Select';
import { Modal } from '../components/ui/Modal';

const API_BASE = (import.meta.env.VITE_API_URL || '') + '/api/v1';

const ESPACOS_INICIAIS = [
  {
    id: 'espaco-lab-01',
    nome: 'Laboratório de Engenharia de Software',
    tipo: 'LABORATORIO',
    capacidade: 30,
    ativo: true,
    localizacao: 'Bloco de Computação · sala 201',
    horario: '07:00 – 22:00',
    equipamentos: '30 computadores, projetor',
    responsavel: 'Coordenação de Computação',
  },
  {
    id: 'espaco-sala-01',
    nome: 'Sala de Estudo da Biblioteca',
    tipo: 'SALA_ESTUDO',
    capacidade: 20,
    ativo: true,
    localizacao: 'Biblioteca Central · 2º andar',
    horario: '08:00 – 21:00',
    equipamentos: 'Mesas com tomadas, Wi-Fi',
    responsavel: 'Biblioteca Central',
  },
  {
    id: 'espaco-aud-01',
    nome: 'Auditório Principal',
    tipo: 'AUDITORIO',
    capacidade: 120,
    ativo: true,
    localizacao: 'Bloco central · térreo',
    horario: '08:00 – 22:00',
    equipamentos: 'Projetor, sistema de som, microfones',
    responsavel: 'Secretaria Acadêmica',
  },
  {
    id: 'espaco-quadra-01',
    nome: 'Quadra Poliesportiva',
    tipo: 'AREA_ESPORTIVA',
    capacidade: 100,
    ativo: true,
    localizacao: 'Complexo Esportivo',
    horario: '07:00 – 22:00',
    equipamentos: 'Vestiários, iluminação',
    responsavel: 'Coordenação de Esportes',
  },
];

const TIPO_LABEL = {
  LABORATORIO: 'LABORATORIO',
  SALA_ESTUDO: 'SALA_ESTUDO',
  AUDITORIO: 'AUDITORIO',
  AREA_ESPORTIVA: 'AREA_ESPORTIVA',
};

function dataHojeISO() {
  return new Date().toISOString().slice(0, 10);
}

export function AdminEspacosPage() {
  const { usuario } = useAuth();
  const usarBackendReal = import.meta.env.VITE_USE_REAL_AUTH === 'true';

  const [espacos, setEspacos] = useState(usarBackendReal ? [] : ESPACOS_INICIAIS);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');

  // Modal de cadastro
  const [modalCadastro, setModalCadastro] = useState(false);
  const [nome, setNome] = useState('');
  const [tipo, setTipo] = useState('LABORATORIO');
  const [capacidade, setCapacidade] = useState(30);
  const [localizacao, setLocalizacao] = useState('');
  const [equipamentos, setEquipamentos] = useState('');
  const [responsavel, setResponsavel] = useState('');
  const [salvandoEspaco, setSalvandoEspaco] = useState(false);

  // Bloqueos
  const [bloqueios, setBloqueios] = useState([]);
  const [bloqueioEspacoId, setBloqueioEspacoId] = useState('');
  const [bloqueioDataInicio, setBloqueioDataInicio] = useState(dataHojeISO());
  const [bloqueioDataFim, setBloqueioDataFim] = useState(dataHojeISO());
  const [bloqueioHorarioInicio, setBloqueioHorarioInicio] = useState('07:00');
  const [bloqueioHorarioFim, setBloqueioHorarioFim] = useState('22:00');
  const [bloqueioMotivo, setBloqueioMotivo] = useState('');
  const [editandoBloqueioId, setEditandoBloqueioId] = useState(null);
  const [exibirFormManutencao, setExibirFormManutencao] = useState(false);
  const [salvandoBloqueio, setSalvandoBloqueio] = useState(false);
  const [mensagemManutencao, setMensagemManutencao] = useState('');

  const obterHeaders = useCallback(() => {
    const token = localStorage.getItem('unispace_token');
    return {
      'Content-Type': 'application/json',
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };
  }, []);

  const carregarEspacos = useCallback(async () => {
    if (!usarBackendReal) return;
    setCarregando(true);
    setErro('');
    try {
      const resposta = await fetch(`${API_BASE}/espacos`, { headers: obterHeaders() });
      const json = await resposta.json();
      if (!resposta.ok || !json.sucesso) throw new Error(json?.erro?.mensagem || 'Erro ao carregar espaços.');
      setEspacos((json.dados || []).map((e) => ({ ...e, ativo: e.ativo !== false })));
    } catch (e) {
      setErro(e.message || 'Erro ao carregar espaços.');
    } finally {
      setCarregando(false);
    }
  }, [usarBackendReal, obterHeaders]);

  const carregarBloqueios = useCallback(async () => {
    try {
      setBloqueios(await listarBloqueios());
    } catch (e) {
      setErro(e.message || 'Erro ao carregar bloqueios de manutenção.');
    }
  }, []);

  useEffect(() => {
    if (usuario) {
      carregarEspacos();
      carregarBloqueios();
    }
  }, [usuario, carregarEspacos, carregarBloqueios]);

  if (!usuario) return null;

  const resetFormCadastro = () => {
    setNome('');
    setTipo('LABORATORIO');
    setCapacidade(30);
    setLocalizacao('');
    setEquipamentos('');
    setResponsavel('');
  };

  const handleAdicionar = async (e) => {
    e.preventDefault();
    if (!nome.trim() || !Number.isFinite(capacidade) || capacidade < 1) {
      setErro('Informe nome válido e capacidade maior que zero.');
      return;
    }
    setErro('');

    const extras = { localizacao, equipamentos, responsavel };

    if (!usarBackendReal) {
      const novo = {
        id: `espaco-${Math.random().toString(36).slice(2, 11)}`,
        nome: nome.trim(),
        tipo,
        capacidade,
        ativo: true,
        ...extras,
      };
      setEspacos((antigos) => [...antigos, novo]);
      resetFormCadastro();
      setModalCadastro(false);
      return;
    }

    setSalvandoEspaco(true);
    try {
      const resposta = await fetch(`${API_BASE}/espacos`, {
        method: 'POST',
        headers: obterHeaders(),
        body: JSON.stringify({ nome: nome.trim(), tipo, capacidade }),
      });
      const json = await resposta.json();
      if (!resposta.ok || !json.sucesso) throw new Error(json?.erro?.mensagem || 'Erro ao criar espaço.');
      setEspacos((antigos) => [...antigos, { ...json.dados, ativo: json.dados.ativo !== false, ...extras }]);
      resetFormCadastro();
      setModalCadastro(false);
    } catch (err) {
      setErro(err.message || 'Erro ao criar espaço.');
    } finally {
      setSalvandoEspaco(false);
    }
  };

  const handleDesativar = async (id) => {
    setErro('');
    if (!usarBackendReal) {
      setEspacos((antigos) => antigos.map((e) => (e.id === id ? { ...e, ativo: false } : e)));
      return;
    }
    try {
      const resposta = await fetch(`${API_BASE}/espacos/${encodeURIComponent(id)}`, {
        method: 'DELETE',
        headers: obterHeaders(),
      });
      const json = await resposta.json();
      if (!resposta.ok || !json.sucesso) throw new Error(json?.erro?.mensagem || 'Erro ao desativar espaço.');
      setEspacos((antigos) => antigos.map((e) => (e.id === id ? { ...e, ativo: false } : e)));
    } catch (err) {
      setErro(err.message || 'Erro ao desativar espaço.');
    }
  };

  const handleAtivar = async (espaco) => {
    if (espaco.ativo) {
      await handleDesativar(espaco.id);
      return;
    }
    setErro('');
    if (!usarBackendReal) {
      setEspacos((antigos) => antigos.map((e) => (e.id === espaco.id ? { ...e, ativo: true } : e)));
      return;
    }
    try {
      const resposta = await fetch(`${API_BASE}/espacos/${encodeURIComponent(espaco.id)}`, {
        method: 'PUT',
        headers: obterHeaders(),
        body: JSON.stringify({ nome: espaco.nome, tipo: espaco.tipo, capacidade: espaco.capacidade, ativo: true }),
      });
      const json = await resposta.json();
      if (!resposta.ok || !json.sucesso) throw new Error(json?.erro?.mensagem || 'Erro ao reativar espaço.');
      setEspacos((antigos) => antigos.map((e) => (e.id === espaco.id ? { ...json.dados, ativo: true } : e)));
    } catch (err) {
      setErro(err.message || 'Erro ao reativar espaço.');
    }
  };

  const handleAbrirManutencao = (espaco) => {
    setErro('');
    setMensagemManutencao('');
    setEditandoBloqueioId(null);
    setBloqueioEspacoId(espaco.id);
    setBloqueioDataInicio(dataHojeISO());
    setBloqueioDataFim(dataHojeISO());
    setBloqueioHorarioInicio('07:00');
    setBloqueioHorarioFim('22:00');
    setBloqueioMotivo('');
    setExibirFormManutencao(true);
  };

  const handleEditarBloqueio = (bloqueio) => {
    setErro('');
    setMensagemManutencao('');
    setEditandoBloqueioId(bloqueio.id);
    setBloqueioEspacoId(bloqueio.espacoId);
    setBloqueioDataInicio(bloqueio.dataInicio);
    setBloqueioDataFim(bloqueio.dataFim);
    setBloqueioHorarioInicio(bloqueio.horarioInicio || '07:00');
    setBloqueioHorarioFim(bloqueio.horarioFim || '22:00');
    setBloqueioMotivo(bloqueio.motivo || '');
    setExibirFormManutencao(true);
  };

  const handleSalvarBloqueio = async (e) => {
    e.preventDefault();
    setErro('');
    setMensagemManutencao('');

    if (!bloqueioEspacoId || !bloqueioDataInicio || !bloqueioDataFim) {
      setErro('Selecione o espaço e informe o período do bloqueio de manutenção.');
      return;
    }
    if (bloqueioDataFim < bloqueioDataInicio) {
      setErro('A data final deve ser igual ou posterior à data inicial.');
      return;
    }
    if (bloqueioHorarioFim <= bloqueioHorarioInicio) {
      setErro('O horário final deve ser posterior ao horário inicial.');
      return;
    }
    if (!bloqueioMotivo.trim()) {
      setErro('Informe o motivo técnico da manutenção (obrigatório pela RN-07).');
      return;
    }

    setSalvandoBloqueio(true);
    try {
      const payload = {
        espacoId: bloqueioEspacoId,
        dataInicio: bloqueioDataInicio,
        dataFim: bloqueioDataFim,
        horarioInicio: bloqueioHorarioInicio,
        horarioFim: bloqueioHorarioFim,
        motivo: bloqueioMotivo.trim(),
      };

      if (editandoBloqueioId) {
        const atualizado = await atualizarBloqueio(editandoBloqueioId, payload);
        setBloqueios((atuais) => atuais.map((b) => (b.id === editandoBloqueioId ? atualizado : b)));
        const qtd = atualizado?.reservasAfetadas?.length || 0;
        setMensagemManutencao(`Bloqueio de manutenção atualizado com sucesso.${qtd > 0 ? ` ${qtd} reserva(s) conflitante(s) cancelada(s) e usuário(s) notificado(s) (RN-07).` : ''}`);
      } else {
        const criado = await criarBloqueio(payload);
        setBloqueios((atuais) => [...atuais, criado]);
        const qtd = criado?.reservasAfetadas?.length || 0;
        setMensagemManutencao(`Ambiente marcado em manutenção com sucesso (RN-06).${qtd > 0 ? ` ${qtd} reserva(s) conflitante(s) cancelada(s) e usuário(s) notificado(s) (RN-07).` : ''}`);
      }

      setExibirFormManutencao(false);
      setEditandoBloqueioId(null);
      setBloqueioMotivo('');
    } catch (err) {
      setErro(err.message || 'Erro ao salvar bloqueio de manutenção.');
    } finally {
      setSalvandoBloqueio(false);
    }
  };

  const handleRemoverBloqueio = async (id) => {
    setErro('');
    setMensagemManutencao('');
    try {
      await removerBloqueio(id);
      setBloqueios((atuais) => atuais.filter((b) => b.id !== id));
      setMensagemManutencao('Bloqueio removido e ambiente liberado novamente para reservas.');
    } catch (err) {
      setErro(err.message || 'Erro ao remover bloqueio de manutenção.');
    }
  };

  const obterNomeEspaco = (id) => espacos.find((e) => e.id === id)?.nome || id;
  const espacosEmManutencao = new Set(bloqueios.map((b) => b.espacoId));

  const rowStyle = {
    display: 'flex',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
    gap: 'var(--space-4)',
    padding: 'var(--space-4) 0',
    borderTop: '1px solid var(--color-border-subtle)',
  };

  return (
    <>
      <PageHeader
        title="Painel Administrativo — Espaços"
        subtitle="Gerencie o cadastro de ambientes, manutenções e disponibilidade."
        actions={<Button onClick={() => setModalCadastro(true)}>Adicionar Espaço</Button>}
      />

      {erro && (
        <p role="alert" style={{ marginBottom: 'var(--space-3)', color: 'var(--color-error)' }}>{erro}</p>
      )}

      {mensagemManutencao && (
        <p
          role="status"
          style={{
            marginBottom: 'var(--space-3)',
            padding: 'var(--space-3) var(--space-4)',
            borderRadius: 'var(--radius-md)',
            background: 'var(--color-success-bg)',
            border: '1px solid var(--color-success-border)',
            color: 'var(--color-success)',
            fontSize: 'var(--font-size-sm)',
          }}
        >
          {mensagemManutencao}
        </p>
      )}

      {/* Lista de espaços */}
      <section aria-labelledby="titulo-espacos" style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', background: 'var(--color-surface)', padding: 'var(--space-5)', marginBottom: 'var(--space-6)' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 'var(--space-4)', paddingBottom: 'var(--space-2)' }}>
          <h2 id="titulo-espacos" style={{ margin: 0, fontSize: 'var(--font-size-lg)', fontWeight: 600 }}>Espaços Cadastrados</h2>
        </div>

        {carregando && <p style={{ color: 'var(--color-text-secondary)' }}>Carregando espaços…</p>}

        {espacos.map((espaco) => {
          const emManutencao = espacosEmManutencao.has(espaco.id);
          return (
            <div key={espaco.id} data-testid={`espaco-row-${espaco.id}`} style={rowStyle}>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-1)', minWidth: 0 }}>
                <span style={{ fontSize: '0.9375rem', fontWeight: 500 }}>{espaco.nome}</span>
                <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                  {TIPO_LABEL[espaco.tipo] || espaco.tipo} · Capacidade: {espaco.capacidade} ·{' '}
                  <span style={{ color: espaco.ativo ? 'var(--color-success)' : 'var(--color-error)' }}>
                    {espaco.ativo ? 'Ativo' : 'Inativo'}
                  </span>
                </span>
                {(espaco.localizacao || espaco.horario) && (
                  <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                    {espaco.localizacao ? `Local: ${espaco.localizacao}` : ''}
                    {espaco.localizacao && espaco.horario ? ' · ' : ''}
                    {espaco.horario ? `Horário: ${espaco.horario}` : ''}
                  </span>
                )}
                {(espaco.equipamentos || espaco.responsavel) && (
                  <span style={{ fontSize: 'var(--font-size-sm)', color: 'var(--color-text-secondary)' }}>
                    {espaco.equipamentos ? `Equipamentos: ${espaco.equipamentos}` : ''}
                    {espaco.equipamentos && espaco.responsavel ? ' · ' : ''}
                    {espaco.responsavel ? `Responsável: ${espaco.responsavel}` : ''}
                  </span>
                )}
                {emManutencao && (
                  <span style={{ marginTop: 'var(--space-1)' }}>
                    <Badge variant="warning">Em Manutenção</Badge>
                  </span>
                )}
              </div>

              <div style={{ display: 'flex', gap: 'var(--space-2)', alignItems: 'center', flexShrink: 0, flexWrap: 'wrap' }}>
                <Button size="sm" variant="secondary" onClick={() => handleAbrirManutencao(espaco)}>
                  Manutenção
                </Button>
                <Button
                  size="sm"
                  variant={espaco.ativo ? 'secondary' : 'primary'}
                  onClick={() => handleAtivar(espaco)}
                >
                  {espaco.ativo ? 'Desativar' : 'Ativar'}
                </Button>
                <span style={{ fontSize: 'var(--font-size-xs)', color: 'var(--color-text-muted)' }}>RN-12</span>
              </div>
            </div>
          );
        })}

        {!carregando && espacos.length === 0 && (
          <p style={{ textAlign: 'center', color: 'var(--color-text-secondary)', padding: 'var(--space-6) 0' }}>Nenhum espaço cadastrado.</p>
        )}
      </section>

      {/* Formulario de manutención */}
      {exibirFormManutencao && (
        <form
          onSubmit={handleSalvarBloqueio}
          data-testid="form-manutencao"
          style={{ marginBottom: 'var(--space-6)', padding: 'var(--space-5)', background: 'var(--color-surface)', border: '1px solid var(--color-warning-border)', borderRadius: 'var(--radius-lg)' }}
        >
          <h3 style={{ margin: '0 0 var(--space-4)', fontSize: 'var(--font-size-lg)', color: 'var(--color-warning)' }}>
            {editandoBloqueioId ? 'Editar Bloqueio de Manutenção' : 'Marcar Ambiente em Manutenção (RN-06 / RN-07)'}
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: 'var(--space-4)', marginBottom: 'var(--space-4)' }}>
            <Select
              label="Espaço"
              value={bloqueioEspacoId}
              onChange={(e) => setBloqueioEspacoId(e.target.value)}
              options={espacos.map((e) => ({ value: e.id, label: e.nome }))}
              placeholder="Selecione…"
            />
            <Input type="date" label="Data Início" value={bloqueioDataInicio} onChange={(e) => setBloqueioDataInicio(e.target.value)} />
            <Input type="date" label="Data Fim" value={bloqueioDataFim} onChange={(e) => setBloqueioDataFim(e.target.value)} />
            <Input type="time" label="Horário Início" value={bloqueioHorarioInicio} onChange={(e) => setBloqueioHorarioInicio(e.target.value)} />
            <Input type="time" label="Horário Fim" value={bloqueioHorarioFim} onChange={(e) => setBloqueioHorarioFim(e.target.value)} />
          </div>

          <Input
            label="Motivo da Manutenção (enviado aos usuários com reservas afetadas — RN-07)"
            value={bloqueioMotivo}
            onChange={(e) => setBloqueioMotivo(e.target.value)}
            placeholder="Ex.: Manutenção preventiva de ar-condicionado e rede elétrica"
          />

          <div style={{ display: 'flex', gap: 'var(--space-3)', marginTop: 'var(--space-4)' }}>
            <Button type="submit" loading={salvandoBloqueio}>
              {editandoBloqueioId ? 'Salvar Alterações do Bloqueio' : 'Confirmar Bloqueio de Manutenção'}
            </Button>
            <Button
              type="button"
              variant="secondary"
              onClick={() => { setExibirFormManutencao(false); setEditandoBloqueioId(null); }}
            >
              Cancelar
            </Button>
          </div>
        </form>
      )}

      {/* Bloqueos activos */}
      <section aria-labelledby="titulo-bloqueios" style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-lg)', background: 'var(--color-surface)', padding: 'var(--space-5)' }}>
        <h2 id="titulo-bloqueios" style={{ margin: '0 0 var(--space-3)', fontSize: 'var(--font-size-lg)', fontWeight: 600 }}>
          Bloqueios de Manutenção Ativos ({bloqueios.length})
        </h2>

        {bloqueios.length === 0 ? (
          <p style={{ color: 'var(--color-text-secondary)', fontSize: 'var(--font-size-sm)' }}>Nenhum bloqueio de manutenção ativo no momento.</p>
        ) : (
          <div style={{ border: '1px solid var(--color-border)', borderRadius: 'var(--radius-md)', overflow: 'hidden' }}>
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 'var(--font-size-sm)' }}>
              <thead>
                <tr style={{ color: 'var(--color-text-muted)', borderBottom: '1px solid var(--color-border)' }}>
                  <th style={{ padding: '12px 16px', fontWeight: 500, textAlign: 'left' }}>Espaço</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500, textAlign: 'left' }}>Data</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500, textAlign: 'left' }}>Horário</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500, textAlign: 'left' }}>Motivo</th>
                  <th style={{ padding: '12px 16px', fontWeight: 500, textAlign: 'right' }} aria-label="Acciones"></th>
                </tr>
              </thead>
              <tbody>
                {bloqueios.map((bloq) => (
                  <tr key={bloq.id} data-testid={`bloqueio-row-${bloq.id}`} style={{ borderBottom: '1px solid var(--color-border-subtle)' }}>
                    <td style={{ padding: '14px 16px', fontWeight: 500 }}>{obterNomeEspaco(bloq.espacoId)}</td>
                    <td style={{ padding: '14px 16px' }}>{bloq.dataInicio === bloq.dataFim ? bloq.dataInicio : `${bloq.dataInicio} a ${bloq.dataFim}`}</td>
                    <td style={{ padding: '14px 16px' }}>{bloq.horarioInicio || '07:00'} – {bloq.horarioFim || '22:00'}</td>
                    <td style={{ padding: '14px 16px' }}>{bloq.motivo}</td>
                    <td style={{ padding: '14px 16px', textAlign: 'right' }}>
                      <div style={{ display: 'flex', gap: 'var(--space-2)', justifyContent: 'flex-end', flexWrap: 'wrap' }}>
                        <Button size="sm" variant="secondary" onClick={() => handleEditarBloqueio(bloq)}>Editar Bloqueio</Button>
                        <Button size="sm" variant="danger" onClick={() => handleRemoverBloqueio(bloq.id)}>Liberar Espaço</Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Modal de cadastro */}
      <Modal
        isOpen={modalCadastro}
        onClose={() => { if (!salvandoEspaco) setModalCadastro(false); }}
        title="Cadastrar Novo Espaço"
        size="md"
        footer={
          <>
            <Button variant="secondary" onClick={() => setModalCadastro(false)} disabled={salvandoEspaco}>Cancelar</Button>
            <Button onClick={handleAdicionar} loading={salvandoEspaco}>Salvar espaço</Button>
          </>
        }
      >
        <form onSubmit={handleAdicionar} style={{ display: 'flex', flexDirection: 'column', gap: 'var(--space-4)' }}>
          <Input label="Nome" value={nome} onChange={(e) => setNome(e.target.value)} placeholder="Nome do espaço" required />
          <Select
            label="Tipo"
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
            options={[
              { value: 'LABORATORIO', label: 'Laboratório' },
              { value: 'SALA_ESTUDO', label: 'Sala de Estudo' },
              { value: 'AUDITORIO', label: 'Auditório' },
              { value: 'AREA_ESPORTIVA', label: 'Área Esportiva' },
            ]}
          />
          <Input type="number" min={1} label="Capacidade" value={capacidade} onChange={(e) => setCapacidade(Number(e.target.value))} required />
          <Input label="Localização (opcional)" value={localizacao} onChange={(e) => setLocalizacao(e.target.value)} placeholder="Ex.: Bloco A · sala 12" />
          <Input label="Equipamentos (opcional)" value={equipamentos} onChange={(e) => setEquipamentos(e.target.value)} placeholder="Ex.: projetor, 20 computadores" />
          <Input label="Responsável (opcional)" value={responsavel} onChange={(e) => setResponsavel(e.target.value)} placeholder="Ex.: Coordenação de Computação" />
        </form>
      </Modal>
    </>
  );
}
