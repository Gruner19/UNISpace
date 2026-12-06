/**
 * relatorioService.js — Servicio de Relatórios de uso (T10.2)
 *
 * Consome:
 * - GET /api/v1/relatorios/uso
 */

const API_BASE = (import.meta.env.VITE_API_URL || '') + '/api/v1';

/**
 * Llama al endpoint de relatórios.
 * @param {Object} filtros
 * @param {string} filtros.dataInicio
 * @param {string} filtros.dataFim
 * @param {string} [filtros.tipo]
 * @param {string} [filtros.espacoId]
 * @returns {Promise<object>} Datos del relatório
 */
export async function gerarRelatorioUso({ dataInicio, dataFim, tipo = null, espacoId = null }) {
  const token = localStorage.getItem('unispace_token');
  
  // Si no hay token, buscar en sessionStorage
  const tokenFinal = token || sessionStorage.getItem('unispace_token');

  const params = new URLSearchParams({
    dataInicio,
    dataFim,
  });

  if (tipo) params.append('tipo', tipo);
  if (espacoId) params.append('espacoId', espacoId);

  const res = await fetch(`${API_BASE}/relatorios/uso?${params.toString()}`, {
    headers: {
      'Authorization': tokenFinal ? `Bearer ${tokenFinal}` : '',
      'Content-Type': 'application/json',
    },
  });

  const data = await res.json();

  if (!res.ok || !data.sucesso) {
    throw new Error(data.erro?.mensagem || 'Erro ao gerar relatório de uso.');
  }

  return data.dados;
}
