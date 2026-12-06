/** AdminEspacosPage.jsx — Painel administrativo de espaços
 *
 * Tela exclusiva para administradores com:
 * - Listagem de espaços (ativos/inativos)
 * - Formulário de cadastro/edição
 * - Botão de desativar/ativar espaço (soft delete - RN-12)
 * - Badges de status e indicadores visuais
 *
 * Endpoints consumidos:
 * - GET /api/v1/espacos (listar)
 * - POST /api/v1/espacos (criar)
 * - PUT /api/v1/espacos/:id (atualizar)
 * - DELETE /api/v1/espacos/:id (desativar - soft delete)
 */

import { useState, useEffect, useCallback } from 'react';
import { useAuth } from '../context/AuthContext';

const API_BASE = '/api/v1';

const ESPACOS_INICIAIS = [
  { id: 'espaco-lab-01', nome: 'Laboratório', tipo: 'LABORATORIO', capacidade: 30, ativo: true },
  { id: 'espaco-sala-01', nome: 'Sala de Aula', tipo: 'SALA_ESTUDO', capacidade: 20, ativo: true },
  { id: 'espaco-aud-01', nome: 'Auditório', tipo: 'AUDITORIO', capacidade: 50, ativo: true },
  { id: 'espaco-quadra-01', nome: 'Quadra', tipo: 'AREA_ESPORTIVA', capacidade: 100, ativo: true },
];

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

  useEffect(() => {
    if (usuario) {
      carregarEspacos();
    }
  }, [usuario, carregarEspacos]);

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

  return (
    <div style={{ padding: '2rem', minHeight: '100vh', maxWidth: '800px', margin: '0 auto' }}>
      <h1 style={{ marginBottom: '1.5rem' }}>📊 Painel Administrativo - Espaços</h1>

      {erro && (
        <p role="alert" style={{ marginBottom: '1rem', color: 'var(--color-danger)' }}>
          {erro}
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
            style={{
              flex: 1,
              padding: '0.5rem',
              backgroundColor: 'var(--color-surface-subtle)',
              color: 'var(--color-text-primary)',
              border: '1px solid var(--color-border)',
              borderRadius: '0.375rem',
            }}
            type="text"
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Nome do espaço"
            required
          />
          <select
            style={{
              flex: 1,
              padding: '0.5rem',
              backgroundColor: 'var(--color-surface-subtle)',
              color: 'var(--color-text-primary)',
              border: '1px solid var(--color-border)',
              borderRadius: '0.375rem',
            }}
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
          style={{
            width: '100%',
            padding: '0.5rem',
            backgroundColor: 'var(--color-surface-subtle)',
            color: 'var(--color-text-primary)',
            border: '1px solid var(--color-border)',
            borderRadius: '0.375rem',
          }}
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

      {/* Lista de espaços */}
      <div>
        <h3 style={{ marginBottom: '0.75rem' }}>Espaços Cadastrados</h3>
        {carregando && <p>Carregando espaços...</p>}
        {espacos.map((espaco) => (
          <div
            key={espaco.id}
            style={{
              marginBottom: '0.75rem',
              padding: '0.75rem',
              backgroundColor: 'var(--color-surface)',
              border: '1px solid var(--color-border)',
              borderRadius: '0.375rem',
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
            }}
          >
            <div style={{ flex: 1 }}>
              <strong>{espaco.nome}</strong>{' '}
              <span style={{ color: 'var(--color-text-secondary)', fontSize: '0.875rem' }}>
                {espaco.tipo} - Capacidade: {espaco.capacidade} ({espaco.ativo ? 'Ativo' : 'Inativo'})
              </span>
            </div>
            <div>
              <button
                type="button"
                style={{
                  marginRight: '0.5rem',
                  padding: '0.3rem 0.7rem',
                  backgroundColor: 'var(--color-primary)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '0.25rem',
                  fontSize: '0.875rem',
                }}
                onClick={() => handleAtivar(espaco)}
              >
                {espaco.ativo ? 'Desativar' : 'Ativar'}
              </button>
              <button
                type="button"
                style={{
                  marginRight: '0.5rem',
                  padding: '0.3rem 0.7rem',
                  backgroundColor: 'var(--color-danger)',
                  color: 'white',
                  border: 'none',
                  borderRadius: '0.25rem',
                  fontSize: '0.875rem',
                }}
                onClick={() => handleDesativar(espaco.id)}
                disabled={!espaco.ativo}
              >
                Desativar (RN-12)
              </button>
            </div>
          </div>
        ))}
        {!carregando && espacos.length === 0 && (
          <p style={{ textAlign: 'center', color: 'var(--color-text-secondary)' }}>
            Nenhum espaço cadastrado
          </p>
        )}
      </div>
    </div>
  );
}