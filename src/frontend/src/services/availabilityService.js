/**
 * availabilityService.js — Serviço de disponibilidade do UNISpace (T5.1)
 *
 * Fornece funções para buscar disponibilidade de espaços.
 * Em modo desenvolvimento (VITE_USE_REAL_AUTH !== 'true'), opera em modo simulado.
 */

const API_BASE = (import.meta.env.VITE_API_URL || '') + '/api/v1';

/**
 * Calcula uma data no formato ISO usado pelo backend.
 * @param {Date} date
 * @param {string} startTime - HH:MM
 * @returns {object}
 */
function buildSlot(date, startTime) {
  const d = new Date(date);
  const [h, m] = startTime.split(':').map(Number);
  d.setHours(h, m, 0, 0);
  return {
    date: d.toISOString().split('T')[0],
    startTime,
  };
}

/**
 * Busca disponibilidade de espaços.
 * @param {object} filtros - { tipo, capacidadeMinima, localizacao, data, horarioInicio, horarioFim }
 * @returns {Promise<Array>} Lista de espaços disponíveis com seus slots livres
 */
export async function buscarDisponibilidade(filtros = {}) {
  const token = localStorage.getItem('unispace_token');

  // Construir query string
  const params = new URLSearchParams();
  if (filtros.tipo) params.append('tipo', filtros.tipo);
  if (filtros.capacidadeMinima) params.append('capacidadeMinima', filtros.capacidadeMinima);
  if (filtros.localizacao) params.append('localizacao', filtros.localizacao);
  if (filtros.data) params.append('data', filtros.data);
  if (filtros.horarioInicio) params.append('horarioInicio', filtros.horarioInicio);
  if (filtros.horarioFim) params.append('horarioFim', filtros.horarioFim);

  // Modo backend real
  if (import.meta.env.VITE_USE_REAL_AUTH === 'true') {
    const resposta = await fetch(
      `${API_BASE}/espacos/disponibilidade?${params.toString()}`,
      {
        method: 'GET',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      }
    );

    if (!resposta.ok) {
      throw new Error('Erro ao buscar disponibilidade.');
    }

    const dados = await resposta.json();
    // O backend responde { sucesso, mensagem, dados: { ... } }
    return dados?.dados ?? dados;
  }

  // Modo simulado
  await new Promise((resolve) => setTimeout(resolve, 500));

  // Dados simulados
  return {
    espacos: [
      {
        id: 'espaco-lab-01',
        nome: 'Laboratório de Engenharia',
        tipo: 'LABORATORIO',
        capacidade: 30,
        localizacao: 'ICEB III',
        disponivel: true,
        slotsLivres: ['09:00', '10:00', '10:30', '11:00'],
      },
      {
        id: 'espaco-sala-01',
        nome: 'Sala de Estudo A',
        tipo: 'SALA_ESTUDO',
        capacidade: 20,
        localizacao: 'Bloco A',
        disponivel: true,
        slotsLivres: ['14:00', '14:30', '15:00', '15:30'],
      },
      {
        id: 'espaco-aud-01',
        nome: 'Auditório Central',
        tipo: 'AUDITORIO',
        capacidade: 200,
        localizacao: 'Pavilhão Principal',
        disponivel: false,
        motivos: ['Bloqueio administrativo'],
      },
    ],
  };
}

/**
 * Busca disponibilidade para um único espaço.
 * @param {string} espacoId
 * @param {string} data - YYYY-MM-DD
 * @returns {Promise<object>} Informações de disponibilidade
 */
export async function getDisponibilidadeEspaco(espacoId, data) {
  const result = await buscarDisponibilidade({ data });
  const espaco = result.espacos?.find((e) => e.id === espacoId);
  return espaco || null;
}