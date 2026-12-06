'use strict';

/**
 * Repositório de leitura da consulta de disponibilidade (T5.1 / CU-02).
 * Reutiliza o armazenamento do ReservaRepository, garantindo que a agenda
 * enxergue exatamente as reservas e os bloqueios gravados pelas transações.
 */
class DisponibilidadeRepository {
  /**
   * @param {import('./reservaRepository').ReservaRepository} reservaRepository
   */
  constructor(reservaRepository) {
    if (!reservaRepository) {
      throw new Error('DisponibilidadeRepository requer um ReservaRepository.');
    }
    this.reservaRepository = reservaRepository;
  }

  /**
   * @param {string} espacoId
   * @returns {Promise<object|null>}
   */
  async buscarEspacoPorId(espacoId) {
    return await this.reservaRepository.buscarEspacoPorId(espacoId);
  }

  /**
   * @returns {Promise<Array<object>>} Espaços com `ativo === true` (RN-12)
   */
  async listarEspacosAtivos() {
    return await this.reservaRepository.listarEspacosAtivos();
  }

  /**
   * @param {string} espacoId
   * @param {string} data - Formato 'YYYY-MM-DD'
   * @returns {Promise<Array<object>>} Reservas CONFIRMADAS do espaço na data (RN-01)
   */
  async listarReservasConfirmadasEspacoData(espacoId, data) {
    return await this.reservaRepository.listarReservasConfirmadasEspacoData(espacoId, data);
  }

  /**
   * @param {string} espacoId
   * @param {string} data - Formato 'YYYY-MM-DD'
   * @returns {Promise<Array<object>>} Bloqueios ATIVOS que abrangem a data (RN-06)
   */
  async listarBloqueiosAtivosEspacoData(espacoId, data) {
    return await this.reservaRepository.listarBloqueiosAtivosEspacoData(espacoId, data);
  }
}

module.exports = { DisponibilidadeRepository };
