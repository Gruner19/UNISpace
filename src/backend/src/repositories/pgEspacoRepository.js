'use strict';

/**
 * Repositorio PostgreSQL de Espacios.
 * Delega en PgReservaRepository para mantener una única fuente de verdad.
 */
class PgEspacoRepository {
  /**
   * @param {PgReservaRepository} pgReservaRepository
   */
  constructor(pgReservaRepository) {
    if (!pgReservaRepository) {
      throw new Error('PgEspacoRepository requiere una instancia de PgReservaRepository.');
    }
    this.pgReservaRepository = pgReservaRepository;
  }

  /** @returns {Promise<Array<object>>} */
  listarEspacos() {
    return this.pgReservaRepository.listarEspacos();
  }

  /** @param {string} id @returns {Promise<object|null>} */
  buscarEspacoPorId(id) {
    return this.pgReservaRepository.buscarEspacoPorId(id);
  }

  /** @param {object} dados @returns {Promise<object>} */
  criarEspaco(dados) {
    return this.pgReservaRepository.criarEspaco(dados);
  }

  /** @param {string} id @param {object} dados @returns {Promise<object|null>} */
  atualizarEspaco(id, dados) {
    return this.pgReservaRepository.atualizarEspaco(id, dados);
  }

  /** @param {string} id @returns {Promise<object|null>} */
  desativarEspaco(id) {
    return this.pgReservaRepository.desativarEspaco(id);
  }

  /** @returns {Promise<Array<object>>} */
  listarEspacosAtivos() {
    return this.pgReservaRepository.listarEspacosAtivos();
  }
}

module.exports = { PgEspacoRepository };