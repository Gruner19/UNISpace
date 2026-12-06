/**
 * aprovacaoService.js — Serviço da Fila de Aprovação de Reservas Especiais (T9.2)
 *
 * Consome:
 * - GET  /api/v1/reservas/pendentes
 * - POST /api/v1/reservas/:id/aprovar
 * - POST /api/v1/reservas/:id/rejeitar
 *
 * Em modo desenvolvimento (VITE_USE_REAL_AUTH !== 'true'), opera com fila simulada
 * para permitir demonstração e testes locais sem backend ativo.
 */

const API_BASE = (import.meta.env.VITE_API_URL || '') + '/api/v1';

const PENDENTES_SIMULADAS_INICIAIS = [
  {
    id: 'res-especial-01',
    codigoConfirmacao: 'RES-ESP01',
    espacoId: 'espaco-aud-01',
    espacoNome: 'Auditório Principal',
    espacoTipo: 'AUDITORIO',
    usuarioId: 'user-docente-1',
    solicitanteNome: 'Prof.ª Ana Beatriz Silva (Grupo de Pesquisa IA)',
    solicitanteEmail: 'ana.silva@ufop.edu.br',
    data: '2026-12-12',
    horarioInicio: '18:00',
    horarioFim: '21:00',
    duracaoMinutos: 180,
    numeroParticipantes: 85,
    finalidade: 'Seminário aberto do Grupo de Pesquisa em Inteligência Artificial',
    status: 'PENDENTE_APROVACAO',
    criadoEm: '2026-12-05T14:30:00.000Z',
  },
  {
    id: 'res-especial-02',
    codigoConfirmacao: 'RES-ESP02',
    espacoId: 'espaco-lab-01',
    espacoNome: 'Laboratório de Engenharia de Software',
    espacoTipo: 'LABORATORIO',
    usuarioId: 'user-demo-1',
    solicitanteNome: 'Estudante Demonstração (Centro Acadêmico)',
    solicitanteEmail: 'demo@aluno.ufop.edu.br',
    data: '2026-12-14',
    horarioInicio: '14:00',
    horarioFim: '17:00',
    duracaoMinutos: 180,
    numeroParticipantes: 28,
    finalidade: 'Maratona interna de programação e testes integrados',
    status: 'PENDENTE_APROVACAO',
    criadoEm: '2026-12-05T16:10:00.000Z',
  },
  {
    id: 'res-especial-03',
    codigoConfirmacao: 'RES-ESP03',
    espacoId: 'espaco-quadra-01',
    espacoNome: 'Quadra Poliesportiva',
    espacoTipo: 'AREA_ESPORTIVA',
    usuarioId: 'user-atletica-1',
    solicitanteNome: 'Coordenação Atlética Universitária',
    solicitanteEmail: 'atletica@aluno.ufop.edu.br',
    data: '2026-12-16',
    horarioInicio: '19:00',
    horarioFim: '21:00',
    duracaoMinutos: 120,
    numeroParticipantes: 40,
    finalidade: 'Torneio amistoso intercursos de encerramento de semestre',
    status: 'PENDENTE_APROVACAO',
    criadoEm: '2026-12-06T09:00:00.000Z',
  },
];

let filaSimulada = PENDENTES_SIMULADAS_INICIAIS.map((item) => ({ ...item }));

export function resetarFilaSimulada() {
  filaSimulada = PENDENTES_SIMULADAS_INICIAIS.map((item) => ({ ...item }));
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

/**
 * Lista todas as reservas com status PENDENTE_APROVACAO.
 * @returns {Promise<Array>}
 */
export async function listarReservasPendentes() {
  if (usarBackendReal()) {
    const resposta = await fetch(`${API_BASE}/reservas/pendentes`, {
      method: 'GET',
      headers: obterHeadersAuth(),
    });
    const json = await resposta.json().catch(() => ({}));
    if (!resposta.ok || !json.sucesso) {
      throw new Error(json?.erro?.mensagem || json?.mensagem || 'Erro ao carregar fila de aprovação.');
    }
    return json.dados || [];
  }

  return filaSimulada.map((r) => ({ ...r }));
}

/**
 * Aprova uma reserva pendente (POST /api/v1/reservas/:id/aprovar).
 * @param {string} reservaId
 * @returns {Promise<Object>}
 */
export async function aprovarReservaPendente(reservaId) {
  if (usarBackendReal()) {
    const resposta = await fetch(
      `${API_BASE}/reservas/${encodeURIComponent(reservaId)}/aprovar`,
      {
        method: 'POST',
        headers: obterHeadersAuth(),
      }
    );
    const json = await resposta.json().catch(() => ({}));
    if (!resposta.ok || !json.sucesso) {
      throw new Error(json?.erro?.mensagem || json?.mensagem || 'Não foi possível aprovar a reserva.');
    }
    return json.dados;
  }

  const encontrada = filaSimulada.find((r) => r.id === reservaId);
  if (!encontrada) {
    throw new Error('Reserva não encontrada na fila de aprovação.');
  }
  filaSimulada = filaSimulada.filter((r) => r.id !== reservaId);
  return { ...encontrada, status: 'CONFIRMADA' };
}

/**
 * Rejeita uma reserva pendente com justificativa opcional (POST /api/v1/reservas/:id/rejeitar).
 * @param {string} reservaId
 * @param {string} [motivo]
 * @returns {Promise<Object>}
 */
export async function rejeitarReservaPendente(reservaId, motivo = '') {
  const motivoLimpo = typeof motivo === 'string' ? motivo.trim() : '';

  if (usarBackendReal()) {
    const resposta = await fetch(
      `${API_BASE}/reservas/${encodeURIComponent(reservaId)}/rejeitar`,
      {
        method: 'POST',
        headers: obterHeadersAuth(),
        body: JSON.stringify(motivoLimpo ? { motivo: motivoLimpo } : {}),
      }
    );
    const json = await resposta.json().catch(() => ({}));
    if (!resposta.ok || !json.sucesso) {
      throw new Error(json?.erro?.mensagem || json?.mensagem || 'Não foi possível rejeitar a reserva.');
    }
    return json.dados;
  }

  const encontrada = filaSimulada.find((r) => r.id === reservaId);
  if (!encontrada) {
    throw new Error('Reserva não encontrada na fila de aprovação.');
  }
  filaSimulada = filaSimulada.filter((r) => r.id !== reservaId);
  return {
    ...encontrada,
    status: 'CANCELADA_ADMIN',
    motivoCancelamento: motivoLimpo || 'Rejeitada pelo administrador',
  };
}
