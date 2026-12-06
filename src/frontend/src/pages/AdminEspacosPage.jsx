/** AdminEspacosPage.jsx — Painel administrativo de espaços e bloqueios de manutenção
 *
 * Tela exclusiva para administradores com:
 * - Listagem de espaços (ativos/inativos e badge de manutenção ativa)
 * - Formulário de cadastro/edição de espaços
 * - Botão de desativar/ativar espaço (soft delete - RN-12)
 * - T8 (#9): Marcar ambiente em manutenção (criar/editar/remover bloqueios RN-06/RN-07)
 *
 * Endpoints consumidos:
 * - GET/POST/PUT/DELETE /api/v1/espacos
 * - GET/POST/PUT/DELETE /api/v1/bloqueios
 */

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';
import {
  listarBloqueios,
  criarBloqueio,
  atualizarBloqueio,
  removerBloqueio,
} from '../services/bloqueioService';

const API_BASE = '/api/v1';

const ESPACOS_INICIAIS = [
  { id: 'espaco-lab-01', nome: 'Laboratório', tipo: 'LABORATORIO', capacidade: 30, ativo: true },
  { id: 'espaco-sala-01', nome: 'Sala de Aula', tipo: 'SALA_ESTUDO', capacidade: 20, ativo: true },
  { id: 'espaco-aud-01', nome: 'Auditório', tipo: 'AUDITORIO', capacidade: 50, ativo: true },
  { id: 'espaco-quadra-01', nome: 'Quadra', tipo: 'AREA_ESPORTIVA', capacidade: 100, ativo: true },
];

function dataHojeISO() {
  return new Date().toISOString().slice(0, 10);
}

export function AdminEspacosPage() {
  const { usuario } = useAuth();
  const usarBackendReal = import.meta.env.VITE_USE_REAL_AUTH === 'true';

  // Hooks sempre antes de qualquer retorno condicional (Rules of Hooks).
  const [espacos, setEspacos] = useState(usarBackendReal ? [] : ESPACOS_INICIAIS);
  const [nome, setNome] = useState('');
  const [tipo, setTipo] = useState('LABORATORIO');
  const [capacidade, setCapacidade] = useState(30);
  const [carregando, setCarregando] = useState(false);
  const [erro, setErro] = useState('');

  // Estado T8 (#9): Bloqueios de manutenção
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
      const resposta = await fetch(`${API_BASE}/espacos`, {
        headers: obterHeaders(),
      });
      const json = await resposta.json();
      if (!resposta.ok || !json.sucesso) {
        throw new Error(json?.erro?.mensagem || 'Erro ao carregar espaços.');
      }
      setEspacos(
        (json.dados || []).map((e) => ({
          ...e,
          ativo: e.ativo !== false,
        }))
      );
    } catch (e) {
      setErro(e.message || 'Erro ao carregar espaços.');
    } finally {
      setCarregando(false);
    }
  }, [usarBackendReal, obterHeaders]);

  const carregarBloqueios = useCallback(async () => {
    try {
      const lista = await listarBloqueios();
      setBloqueios(lista);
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

  if (!usuario) {
    return null;
  }

  const handleAdicionar = async (e) => {
    e.preventDefault();
    if (!nome.trim() || !Number.isFinite(capacidade) || capacidade < 1) {
      setErro('Informe nome válido e capacidade maior que zero.');
      return;
    }

    setErro('');
    if (!usarBackendReal) {
      const novoEspaco = {
        id: `espaco-${Math.random().toString(36).slice(2, 11)}`,
        nome: nome.trim(),
        tipo,
        capacidade,
        ativo: true,
      };
      setEspacos((antigos) => [...antigos, novoEspaco]);
      setNome('');
      setTipo('LABORATORIO');
      setCapacidade(30);
      return;
    }

    try {
      const resposta = await fetch(`${API_BASE}/espacos`, {
        method: 'POST',
        headers: obterHeaders(),
        body: JSON.stringify({ nome: nome.trim(), tipo, capacidade }),
      });
      const json = await resposta.json();
      if (!resposta.ok || !json.sucesso) {
        throw new Error(json?.erro?.mensagem || 'Erro ao criar espaço.');
      }
      setEspacos((antigos) => [...antigos, { ...json.dados, ativo: json.dados.ativo !== false }]);
      setNome('');
      setTipo('LABORATORIO');
      setCapacidade(30);
    } catch (err) {
      setErro(err.message || 'Erro ao criar espaço.');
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
      if (!resposta.ok || !json.sucesso) {
        throw new Error(json?.erro?.mensagem || 'Erro ao desativar espaço.');
      }
      setEspacos((antigos) => antigos.map((e) => (e.id === id ? { ...e, ativo: false } : e)));
    } catch (err) {
      setErro(err.message || 'Erro ao desativar espaço.');
    }
  };

  const handleAtivar = async (espaco) => {
    const proximoAtivo = !espaco.ativo;
    if (!proximoAtivo) {
      await handleDesativar(espaco.id);
      return;
    }

    setErro('');
    if (!usarBackendReal) {
      setEspacos((antigos) =>
        antigos.map((e) => (e.id === espaco.id ? { ...e, ativo: true } : e))
      );
      return;
    }

    try {
      const resposta = await fetch(`${API_BASE}/espacos/${encodeURIComponent(espaco.id)}`, {
        method: 'PUT',
        headers: obterHeaders(),
        body: JSON.stringify({
          nome: espaco.nome,
          tipo: espaco.tipo,
          capacidade: espaco.capacidade,
          ativo: true,
        }),
      });
      const json = await resposta.json();
      if (!resposta.ok || !json.sucesso) {
        throw new Error(json?.erro?.mensagem || 'Erro ao reativar espaço.');
      }
      setEspacos((antigos) =>
        antigos.map((e) => (e.id === espaco.id ? { ...json.dados, ativo: true } : e))
      );
    } catch (err) {
      setErro(err.message || 'Erro ao reativar espaço.');
    }
  };

  // T8 (#9): Abrir formulário de manutenção para um espaço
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
        setBloqueios((atuais) =>
          atuais.map((b) => (b.id === editandoBloqueioId ? atualizado : b))
        );
        const qtdAfetadas = atualizado?.reservasAfetadas?.length || 0;
        setMensagemManutencao(
          `Bloqueio de manutenção atualizado com sucesso.${
            qtdAfetadas > 0
              ? ` ${qtdAfetadas} reserva(s) conflitante(s) cancelada(s) e usuário(s) notificado(s) (RN-07).`
              : ''
          }`
        );
      } else {
        const criado = await criarBloqueio(payload);
        setBloqueios((atuais) => [...atuais, criado]);
        const qtdAfetadas = criado?.reservasAfetadas?.length || 0;
        setMensagemManutencao(
          `Ambiente marcado em manutenção com sucesso (RN-06).${
            qtdAfetadas > 0
              ? ` ${qtdAfetadas} reserva(s) conflitante(s) cancelada(s) e usuário(s) notificado(s) (RN-07).`
              : ''
          }`
        );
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

  const estiloInput = {
    flex: 1,
    padding: '0.5rem',
    backgroundColor: 'var(--color-surface-subtle)',
    color: 'var(--color-text-primary)',
    border: '1px solid var(--color-border)',
    borderRadius: '0.375rem',
  };

  return (
    <>
      <h1 style={{ marginBottom: '1.5rem' }}>📊 Painel Administrativo - Espaços</h1>

      {erro && (
        <p role="alert" style={{ marginBottom: '1rem', color: 'var(--color-danger)' }}>
          {erro}
        </p>
      )}

      {mensagemManutencao && (
        <p
          role="status"
          style={{
            marginBottom: '1rem',
            padding: '0.75rem 1rem',
            borderRadius: '0.5rem',
            backgroundColor: 'var(--color-success-bg)',
            border: '1px solid rgba(52, 211, 153, 0.4)',
            color: 'var(--color-success)',
          }}
        >
          {mensagemManutencao}
        </p>
      )}

      {/* Formulário de cadastro */}
      <form
        onSubmit={handleAdicionar}
        style={{
          marginBottom: '1.5rem',
          padding: '1rem',
          backgroundColor: 'var(--color-surface)',
          border: '1px solid var(--color-border)',
          borderRadius: '0.5rem',
        }}
      >
        <h3 style={{ marginBottom: '0.75rem' }}>Cadastrar Novo Espaço</h3>
        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '0.75rem' }}>
          <input
            style={estiloInput}
            type="text"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Nome do espaço"
            required
          />
          <select
            style={estiloInput}
            value={tipo}
            onChange={(e) => setTipo(e.target.value)}
          >
            <option value="LABORATORIO">Laboratório</option>
            <option value="SALA_ESTUDO">Sala de Estudo</option>
            <option value="AUDITORIO">Auditório</option>
            <option value="AREA_ESPORTIVA">Área Esportiva</option>
          </select>
        </div>
        <input
          style={{ ...estiloInput, width: '100%' }}
          type="number"
          min={1}
          value={capacidade}
          onChange={(e) => setCapacidade(Number(e.target.value))}
          placeholder="Capacidade"
          required
        />
        <button
          type="submit"
          style={{
            marginTop: '0.5rem',
            padding: '0.5rem 1rem',
            backgroundColor: 'var(--color-primary)',
            color: 'white',
            border: 'none',
            borderRadius: '0.375rem',
            cursor: 'pointer',
          }}
        >
          Adicionar Espaço
        </button>
      </form>

      {/* Formulário T8 (#9): Marcar Ambiente em Manutenção */}
      {exibirFormManutencao && (
        <form
          onSubmit={handleSalvarBloqueio}
          data-testid="form-manutencao"
          style={{
            marginBottom: '1.5rem',
            padding: '1rem',
            backgroundColor: 'var(--color-surface)',
            border: '1px solid var(--color-warning)',
            borderRadius: '0.5rem',
          }}
        >
          <h3 style={{ marginBottom: '0.75rem', color: 'var(--color-warning)' }}>
            🛠️ {editandoBloqueioId ? 'Editar Bloqueio de Manutenção' : 'Marcar Ambiente em Manutenção (RN-06 / RN-07)'}
          </h3>

          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '0.75rem', marginBottom: '0.75rem' }}>
            <div>
              <label htmlFor="manutencao-espaco" style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
                Espaço
              </label>
              <select
                id="manutencao-espaco"
                style={{ ...estiloInput, width: '100%' }}
                value={bloqueioEspacoId}
                onChange={(e) => setBloqueioEspacoId(e.target.value)}
                required
              >
                <option value="">Selecione...</option>
                {espacos.map((e) => (
                  <option key={e.id} value={e.id}>
                    {e.nome}
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label htmlFor="manutencao-data-inicio" style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
                Data Início
              </label>
              <input
                id="manutencao-data-inicio"
                type="date"
                style={{ ...estiloInput, width: '100%' }}
                value={bloqueioDataInicio}
                onChange={(e) => setBloqueioDataInicio(e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="manutencao-data-fim" style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
                Data Fim
              </label>
              <input
                id="manutencao-data-fim"
                type="date"
                style={{ ...estiloInput, width: '100%' }}
                value={bloqueioDataFim}
                onChange={(e) => setBloqueioDataFim(e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="manutencao-hora-inicio" style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
                Horário Início
              </label>
              <input
                id="manutencao-hora-inicio"
                type="time"
                style={{ ...estiloInput, width: '100%' }}
                value={bloqueioHorarioInicio}
                onChange={(e) => setBloqueioHorarioInicio(e.target.value)}
                required
              />
            </div>
            <div>
              <label htmlFor="manutencao-hora-fim" style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
                Horário Fim
              </label>
              <input
                id="manutencao-hora-fim"
                type="time"
                style={{ ...estiloInput, width: '100%' }}
                value={bloqueioHorarioFim}
                onChange={(e) => setBloqueioHorarioFim(e.target.value)}
                required
              />
            </div>
          </div>

          <div style={{ marginBottom: '0.75rem' }}>
            <label htmlFor="manutencao-motivo" style={{ display: 'block', fontSize: '0.8rem', marginBottom: '0.25rem' }}>
              Motivo da Manutenção (enviado aos usuários com reservas afetadas — RN-07)
            </label>
            <input
              id="manutencao-motivo"
              type="text"
              style={{ ...estiloInput, width: '100%' }}
              value={bloqueioMotivo}
              onChange={(e) => setBloqueioMotivo(e.target.value)}
              placeholder="Ex.: Manutenção preventiva de ar-condicionado e rede elétrica"
              required
            />
          </div>

          <div style={{ display: 'flex', gap: '0.5rem' }}>
            <button
              type="submit"
              disabled={salvandoBloqueio}
              style={{
                padding: '0.5rem 1rem',
                backgroundColor: '#D97706',
                color: 'white',
                border: 'none',
                borderRadius: '0.375rem',
                fontWeight: 600,
                cursor: 'pointer',
              }}
            >
              {salvandoBloqueio
                ? 'Salvando...'
                : editandoBloqueioId
                  ? 'Salvar Alterações do Bloqueio'
                  : 'Confirmar Bloqueio de Manutenção'}
            </button>
            <button
              type="button"
              onClick={() => {
                setExibirFormManutencao(false);
                setEditandoBloqueioId(null);
              }}
              style={{
                padding: '0.5rem 1rem',
                backgroundColor: 'var(--color-surface-subtle)',
                color: 'var(--color-text-primary)',
                border: '1px solid var(--color-border)',
                borderRadius: '0.375rem',
                cursor: 'pointer',
              }}
            >
              Cancelar
            </button>
          </div>
        </form>
      )}

      {/* Lista de espaços */}
      <div style={{ marginBottom: '2rem' }}>
        <h3 style={{ marginBottom: '0.75rem' }}>Espaços Cadastrados</h3>
        {carregando && <p>Carregando espaços...</p>}
        {espacos.map((espaco) => {
          const emManutencao = espacosEmManutencao.has(espaco.id);
          return (
            <div
              key={espaco.id}
              data-testid={`espaco-row-${espaco.id}`}
              style={{
                marginBottom: '0.75rem',
                padding: '0.75rem',
                backgroundColor: 'var(--color-surface)',
                border: '1px solid var(--color-border)',
                borderRadius: '0.375rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.5rem',
              }}
            >
              <div style={{ flex: 1 }}>
                <strong>{espaco.nome}</strong>{' '}
                <span style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>
                  {espaco.tipo} - Capacidade: {espaco.capacidade} ({espaco.ativo ? 'Ativo' : 'Inativo'})
                </span>
                {emManutencao && (
                  <span
                    style={{
                      marginLeft: '0.5rem',
                      padding: '0.15rem 0.5rem',
                      borderRadius: '9999px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      backgroundColor: 'var(--color-warning-bg)',
                      color: 'var(--color-warning)',
                    }}
                  >
                    🛠️ Em Manutenção
                  </span>
                )}
              </div>
              <div style={{ display: 'flex', gap: '0.5rem', flexWrap: 'wrap' }}>
                <button
                  type="button"
                  style={{
                    padding: '0.3rem 0.7rem',
                    backgroundColor: '#D97706',
                    color: 'white',
                    border: 'none',
                    borderRadius: '0.25rem',
                    fontSize: '0.875rem',
                    cursor: 'pointer',
                  }}
                  onClick={() => handleAbrirManutencao(espaco)}
                >
                  🛠️ Manutenção
                </button>
                <button
                  type="button"
                  style={{
                    padding: '0.3rem 0.7rem',
                    backgroundColor: 'var(--color-primary)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '0.25rem',
                    fontSize: '0.875rem',
                    cursor: 'pointer',
                  }}
                  onClick={() => handleAtivar(espaco)}
                >
                  {espaco.ativo ? 'Desativar' : 'Ativar'}
                </button>
                <button
                  type="button"
                  style={{
                    padding: '0.3rem 0.7rem',
                    backgroundColor: 'var(--color-danger)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '0.25rem',
                    fontSize: '0.875rem',
                    cursor: 'pointer',
                  }}
                  onClick={() => handleDesativar(espaco.id)}
                  disabled={!espaco.ativo}
                >
                  Desativar (RN-12)
                </button>
              </div>
            </div>
          );
        })}
        {!carregando && espacos.length === 0 && (
          <p style={{ textAlign: 'center', color: 'var(--color-text-secondary)' }}>
            Nenhum espaço cadastrado
          </p>
        )}
      </div>

      {/* Lista T8 (#9): Bloqueios de Manutenção Ativos */}
      <section aria-labelledby="titulo-bloqueios-manutencao">
        <h3 id="titulo-bloqueios-manutencao" style={{ marginBottom: '0.75rem' }}>
          🛠️ Bloqueios de Manutenção Ativos ({bloqueios.length})
        </h3>
        {bloqueios.length === 0 ? (
          <p style={{ color: 'var(--color-text-secondary)', fontSize: '0.9rem' }}>
            Nenhum bloqueio de manutenção ativo no momento.
          </p>
        ) : (
          bloqueios.map((bloq) => (
            <div
              key={bloq.id}
              data-testid={`bloqueio-row-${bloq.id}`}
              style={{
                marginBottom: '0.75rem',
                padding: '0.75rem 1rem',
                backgroundColor: 'var(--color-surface)',
                border: '1px solid rgba(245, 158, 11, 0.35)',
                borderRadius: '0.375rem',
                display: 'flex',
                justifyContent: 'space-between',
                alignItems: 'center',
                flexWrap: 'wrap',
                gap: '0.75rem',
              }}
            >
              <div>
                <strong>{obterNomeEspaco(bloq.espacoId)}</strong>
                <div style={{ fontSize: '0.85rem', color: 'var(--color-text-secondary)', marginTop: '0.2rem' }}>
                  📅 {bloq.dataInicio} a {bloq.dataFim} · 🕒 {bloq.horarioInicio || '07:00'}–{bloq.horarioFim || '22:00'}
                </div>
                <div style={{ fontSize: '0.85rem', color: 'var(--color-text-primary)', marginTop: '0.2rem' }}>
                  <strong>Motivo:</strong> {bloq.motivo}
                </div>
              </div>
              <div style={{ display: 'flex', gap: '0.5rem' }}>
                <button
                  type="button"
                  style={{
                    padding: '0.3rem 0.7rem',
                    backgroundColor: 'var(--color-primary)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '0.25rem',
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                  }}
                  onClick={() => handleEditarBloqueio(bloq)}
                >
                  Editar Bloqueio
                </button>
                <button
                  type="button"
                  style={{
                    padding: '0.3rem 0.7rem',
                    backgroundColor: 'var(--color-danger)',
                    color: 'white',
                    border: 'none',
                    borderRadius: '0.25rem',
                    fontSize: '0.85rem',
                    cursor: 'pointer',
                  }}
                  onClick={() => handleRemoverBloqueio(bloq.id)}
                >
                  Liberar Espaço
                </button>
              </div>
            </div>
          ))
        )}
      </section>
    </>
  );
}
