'use strict';

class EspacoService {
  constructor(repositorio) {
    this.repositorio = repositorio;
  }

  /** 
   * Lista todos os espaços do catálogo de prova.
   * Apenas os campos id, nome, tipo, capacidade (compatível com teste T6.3).
   * @returns {Promise<Array<object>>} Array de espaços com { id, nome, tipo, capacidade }
   */
  async listarEspacos() {
    return await this.repositorio.listarEspacos();
  }

  /** 
   * Cria um novo espaço no catálogo.
   * @param {object} dados - { id, nome, tipo, capacidade, [ativo] }
   * @returns {Promise<object>} O espaço criado
   */
  async criarEspaco(dados) {
    return await this.repositorio.criarEspaco(dados);
  }

  /** 
   * Atualiza um espaço existente.
   * @param {string} id
   * @param {object} dados - Campos a atualizar (nome, tipo, capacidade, ativo)
   * @returns {Promise<object|null>} O espaço atualizado ou null se não encontrado
   */
  async atualizarEspaco(id, dados) {
    return await this.repositorio.atualizarEspaco(id, dados);
  }

  /** 
   * Soft delete: marca espaço como inativo (não aceita novas reservas)
   * mas preserva o registro no catálogo (histórico RN-12).
   * @param {string} id
   * @returns {Promise<object|null>} O espaço marcado como inativo ou null si não encontrado
   */
  async desativarEspaco(id) {
    return await this.repositorio.desativarEspaco(id);
  }

  /** 
   * Lista apenas os espaços ativos (RN-12).
   * @returns {Promise<Array<object>>}
   */
  async listarEspacosAtivos() {
    return await this.repositorio.listarEspacosAtivos();
  }
}

module.exports = { EspacoService };