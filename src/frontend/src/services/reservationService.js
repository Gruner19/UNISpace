/**
 * reservationService.js — Serviço de reservas do UNISpace (T7.2)
 *
 * Fornece funções para listar reservas do usuário e cancelar reservas.
 * Em modo desenvolvimento (VITE_USE_REAL_AUTH !== 'true'), opera em modo simulado.
 */

const API_BASE = (import.meta.env.VITE_API_URL || '') + '/api/v1';

/**
 * Obtém as reservas ativas do usuário autenticado.
 * @returns {Promise<Array>} Lista de reservas ativas
 */
export async function getMinhasReservas(historico = false) {
  const token = localStorage.getItem('unispace_token');

  if (!token) {
    return [];
  }

  // Modo backend real
  if (import.meta.env.VITE_USE_REAL_AUTH === 'true') {
    const url = historico
      ? `${API_BASE}/reservas?historico=true`
      : `${API_BASE}/reservas`;
    const resposta = await fetch(url, {
      method: 'GET',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    if (!resposta.ok) {
      throw new Error('Erro ao carregar reservas.');
    }

    const dados = await resposta.json();
    // Backend: { sucesso, dados: [...] } (GET /api/v1/reservas, T7.2/T7.3)
    const lista = dados.dados || dados.reservas || [];
    return lista.map((r) => ({
      ...r,
      espacoNome: r.espacoNome || r.espacoId,
      espace: r.espacoNome || r.espacoId
    }));
  }

  // Modo simulado - retorna reservas fictícias para desenvolvimento
  await new Promise((resolve) => setTimeout(resolve, 500));

  // Dados simulados - em um cenário real viriam do backend
  return [
    {
      id: 'res-001',
      espace: 'Sala de Estudo A',
      data: '20/11/2026',
      horarioInicio: '14:00',
      horarioFim: '16:00',
      codigoConfirmacao: 'CONF-1234',
      status: 'confirmada',
    },
    {
      id: 'res-002',
      espace: 'Laboratório B',
      data: '22/11/2026',
      horarioInicio: '09:00',
      horarioFim: '11:00',
      codigoConfirmacao: 'CONF-5678',
      status: 'confirmada',
    },
  ];
}

/**
 * Cria uma nova reserva (T6.3).
 *
 * @param {Object} dados
 * @param {string} dados.espacoId
 * @param {string} dados.data - YYYY-MM-DD
 * @param {string} dados.horarioInicio - HH:MM
 * @param {string} dados.horarioFim - HH:MM
 * @param {number} [dados.numeroParticipantes]
 * @param {string} [dados.finalidade]
 * @returns {Promise<Object>} Reserva criada
 */
export async function criarReserva(dados) {
  const token = localStorage.getItem('unispace_token');

  if (!token) {
    throw new Error('É necessário estar autenticado para reservar.');
  }

  // Modo backend real
  if (import.meta.env.VITE_USE_REAL_AUTH === 'true') {
    const resposta = await fetch(`${API_BASE}/reservas`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
      body: JSON.stringify(dados),
    });

    const json = await resposta.json().catch(() => ({}));
    if (!resposta.ok || !json.sucesso) {
      throw new Error(json?.erro?.mensagem || json?.mensagem || 'Não foi possível criar a reserva.');
    }
    return json.dados;
  }

  // Modo simulado
  await new Promise((resolve) => setTimeout(resolve, 400));
  return {
    id: `res-${Math.random().toString(36).slice(2, 10)}`,
    codigoConfirmacao: `CONF-${Math.random().toString(36).slice(2, 6).toUpperCase()}`,
    espacoId: dados.espacoId,
    data: dados.data,
    horarioInicio: dados.horarioInicio,
    horarioFim: dados.horarioFim,
    numeroParticipantes: dados.numeroParticipantes || 1,
    finalidade: dados.finalidade || '',
    status: 'CONFIRMADA',
  };
}

/**
 * Cancela uma reserva do usuário.
 * @param {string} reservaId - ID da reserva a ser cancelada
 * @returns {Promise<Object>} Resultado do cancelamento
 */
export async function cancelarReserva(reservaId) {
  const token = localStorage.getItem('unispace_token');

  if (!token) {
    throw new Error('Usuário não autenticado.');
  }

  // Modo backend real
  if (import.meta.env.VITE_USE_REAL_AUTH === 'true') {
    const resposta = await fetch(`${API_BASE}/reservas/${reservaId}`, {
      method: 'DELETE',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${token}`,
      },
    });

    if (!resposta.ok) {
      const erro = await resposta.json();
      throw new Error(erro.mensagem || 'Erro ao cancelar reserva.');
    }

    return await resposta.json();
  }

  // Modo simulado - simula cancelamento bem-sucedido
  await new Promise((resolve) => setTimeout(resolve, 500));

  return {
    sucesso: true,
    mensagem: 'Reserva cancelada com sucesso.',
    reservaId,
  };
}