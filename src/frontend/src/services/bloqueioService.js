/**
 * bloqueioService.js — Serviço de Bloqueios / Manutenção de Espaços (T8 / Issue #9)
 *
 * Consome:
 * - GET    /api/v1/bloqueios
 * - POST   /api/v1/bloqueios
 * - PUT    /api/v1/bloqueios/:id
 * - DELETE /api/v1/bloqueios/:id
 *
 * Em modo desenvolvimento (VITE_USE_REAL_AUTH !== 'true'), mantém estado em memória
 * para demonstrar marcação, edição e liberação de manutenção sem backend ativo.
 */

const API_BASE = (import.meta.env.VITE_API_URL || '') + '/api/v1';

let bloqueiosSimulados = [
  {
    id: 'bloq-demo-01',
    espacoId: 'espaco-lab-01',
    dataInicio: '2026-12-10',
    dataFim: '2026-12-10',
    horarioInicio: '08:00',
    horarioFim: '12:00',
    motivo: 'Manutenção preventiva de rede elétrica e switches',
    status: 'ATIVO',
    reservasAfetadas: [],
  },
];

export function resetarBloqueiosSimulados() {
  bloqueiosSimulados = [
    {
      id: 'bloq-demo-01',
      espacoId: 'espaco-lab-01',
      dataInicio: '2026-12-10',
      dataFim: '2026-12-10',
      horarioInicio: '08:00',
      horarioFim: '12:00',
      motivo: 'Manutenção preventiva de rede elétrica e switches',
      status: 'ATIVO',
      reservasAfetadas: [],
    },
  ];
}

function obterHeadersAuth() {
  const token = localStorage.getItem('unispace_token');
  return {
    'Content-Type': 'application/json',
    ...(token ? { Authorization: `Bearer ${token}` } : {}),
  };
}

function usarBackendReal() {
  return import.meta.env.VITE_USE_REAL_AUTH === 'true';
}

export async function listarBloqueios() {
  if (usarBackendReal()) {
    const resposta = await fetch(`${API_BASE}/bloqueios`, {
      method: 'GET',
      headers: obterHeadersAuth(),
    });
    const json = await resposta.json().catch(() => ({}));
    if (!resposta.ok || !json.sucesso) {
      throw new Error(json?.erro?.mensagem || 'Erro ao carregar bloqueios de manutenção.');
    }
    return json.dados || [];
  }

  return bloqueiosSimulados.map((b) => ({ ...b }));
}

export async function criarBloqueio(dados) {
  if (usarBackendReal()) {
    const resposta = await fetch(`${API_BASE}/bloqueios`, {
      method: 'POST',
      headers: obterHeadersAuth(),
      body: JSON.stringify(dados),
    });
    const json = await resposta.json().catch(() => ({}));
    if (!resposta.ok || !json.sucesso) {
      throw new Error(json?.erro?.mensagem || 'Não foi possível criar o bloqueio de manutenção.');
    }
    return json.dados;
  }

  const novo = {
    id: `bloq-${Math.random().toString(36).slice(2, 10)}`,
    espacoId: dados.espacoId,
    dataInicio: dados.dataInicio,
    dataFim: dados.dataFim,
    horarioInicio: dados.horarioInicio || '07:00',
    horarioFim: dados.horarioFim || '22:00',
    motivo: dados.motivo || 'Bloqueio de manutenção',
    status: 'ATIVO',
    reservasAfetadas: [],
  };
  bloqueiosSimulados = [...bloqueiosSimulados, novo];
  return { ...novo };
}

export async function atualizarBloqueio(id, dados) {
  if (usarBackendReal()) {
    const resposta = await fetch(`${API_BASE}/bloqueios/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: obterHeadersAuth(),
      body: JSON.stringify(dados),
    });
    const json = await resposta.json().catch(() => ({}));
    if (!resposta.ok || !json.sucesso) {
      throw new Error(json?.erro?.mensagem || 'Não foi possível atualizar o bloqueio de manutenção.');
    }
    return json.dados;
  }

  let atualizado = null;
  bloqueiosSimulados = bloqueiosSimulados.map((b) => {
    if (b.id !== id) return b;
    atualizado = { ...b, ...dados };
    return atualizado;
  });
  if (!atualizado) {
    throw new Error('Bloqueio não encontrado.');
  }
  return { ...atualizado };
}

export async function removerBloqueio(id) {
  if (usarBackendReal()) {
    const resposta = await fetch(`${API_BASE}/bloqueios/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: obterHeadersAuth(),
    });
    const json = await resposta.json().catch(() => ({}));
    if (!resposta.ok || !json.sucesso) {
      throw new Error(json?.erro?.mensagem || 'Não foi possível remover o bloqueio de manutenção.');
    }
    return json.dados;
  }

  bloqueiosSimulados = bloqueiosSimulados.filter((b) => b.id !== id);
  return { id, mensagem: 'Bloqueio removido com sucesso' };
}
