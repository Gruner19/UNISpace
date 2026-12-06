'use strict';

/**
 * Repositorio PostgreSQL de leitura para consulta de disponibilidade (T5.1 / CU-02).
 * Delega en PgReservaRepository para reutilizar las mismas consultas.
 */
class PgDisponibilidadeRepository {
  /**
   * @param {PgReservaRepository} pgReservaRepository
   */
  constructor(pgReservaRepository) {
    if (!pgReservaRepository) {
      throw new Error('PgDisponibilidadeRepository requiere una instancia de PgReservaRepository.');
    }
    this.pgReservaRepository = pgReservaRepository;
  }

  /** @param {string} espacoId @returns {Promise<object|null>} */
  buscarEspacoPorId(espacoId) {
    return this.pgReservaRepository.buscarEspacoPorId(espacoId);
  }

  /** @returns {Promise<Array<object>>} Espaços com ativo === true (RN-12) */
  listarEspacosAtivos() {
    return this.pgReservaRepository.listarEspacosAtivos();
  }

  /** @param {string} espacoId @param {string} data @returns {Promise<Array<object>>} */
  listarReservasConfirmadasEspacoData(espacoId, data) {
    return this.pgReservaRepository.listarReservasConfirmadasEspacoData(espacoId, data);
  }

  /** @param {string} espacoId @param {string} data @returns {Promise<Array<object>>} */
  listarBloqueiosAtivosEspacoData(espacoId, data) {
    return this.pgReservaRepository.listarBloqueiosAtivosEspacoData(espacoId, data);
  }
}

module.exports = { PgDisponibilidadeRepository };