'use strict';

const { ErroDominioReserva } = require('../utils/errosDominio');

/**
 * RelatoroService — Gera relatórios de uso de espaços (T10.1).
 */
class RelatorioService {
  constructor(reservaRepository) {
    this.reservaRepository = reservaRepository;
  }

  /**
   * Gera relatório de uso por período, tipo e/ou espaço.
   * @param {object} filtros
   * @param {string} filtros.dataInicio - YYYY-MM-DD
   * @param {string} filtros.dataFim - YYYY-MM-DD
   * @param {string} [filtros.tipo]
   * @param {string} [filtros.espacoId]
   * @returns {Promise<object>} Relatório com totais e detalhe por espaço
   */
  async gerarRelatorioUso({ dataInicio, dataFim, tipo = null, espacoId = null }) {
    // Validações
    if (!dataInicio || !dataFim) {
      throw new ErroDominioReserva('CAMPO_OBRIGATORIO', 'dataInicio e dataFim são obrigatórios.');
    }

    const inicio = new Date(dataInicio);
    const fim = new Date(dataFim);

    if (isNaN(inicio.getTime()) || isNaN(fim.getTime())) {
      throw new ErroDominioReserva('PERIODO_INVALIDO', 'Datas inválidas.');
    }

    if (fim < inicio) {
      throw new ErroDominioReserva('PERIODO_INVALIDO', 'dataFim deve ser posterior ou igual a dataInicio.');
    }

    const diffDias = Math.floor((fim - inicio) / (1000 * 60 * 60 * 24));
    if (diffDias > 365) {
      throw new ErroDominioReserva('PERIODO_INVALIDO', 'Período máximo de 365 dias.');
    }

    const tiposValidos = ['LABORATORIO', 'SALA_ESTUDO', 'AUDITORIO', 'AREA_ESPORTIVA'];
    if (tipo && !tiposValidos.includes(tipo)) {
      throw new ErroDominioReserva('TIPO_INVALIDO', 'Tipo de espaço inválido.');
    }

    // Busca dados agregados
    const espacos = await this.reservaRepository.gerarRelatorioUso(dataInicio, dataFim, tipo, espacoId);

    // Calcula totais gerais
    const totais = espacos.reduce(
      (acc, e) => ({
        totalReservas: acc.totalReservas + e.totalReservas,
        totalHoras: acc.totalHoras + e.horasUtilizadas,
        totalCancelamentos: acc.totalCancelamentos + e.cancelamentos,
        totalConfirmadas: acc.totalConfirmadas + e.confirmadas,
        totalPendentes: acc.totalPendentes + e.pendentes,
      }),
      { totalReservas: 0, totalHoras: 0, totalCancelamentos: 0, totalConfirmadas: 0, totalPendentes: 0 }
    );

    // Ordena por horas utilizadas decrescente para o ranking
    const ordenados = [...espacos].sort((a, b) => b.horasUtilizadas - a.horasUtilizadas);

    return {
      periodo: { dataInicio, dataFim, dias: diffDias + 1 },
      filtros: { tipo, espacoId },
      totais: {
        totalReservas: totais.totalReservas,
        horasUtilizadas: Math.round(totais.totalHoras * 100) / 100,
        cancelamentos: totais.totalCancelamentos,
        confirmadas: totais.totalConfirmadas,
        pendentes: totais.totalPendentes,
        taxaCancelamento: totais.totalReservas > 0
          ? Math.round((totais.totalCancelamentos / totais.totalReservas) * 10000) / 100
          : 0,
      },
      espacos: ordenados,
    };
  }
}

module.exports = { RelatorioService };