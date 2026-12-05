'use strict';

const { EspacoRepository } = require('../repositories/espacoRepository');

class EspacoService {
  constructor(repositorio = new EspacoRepository()) {
    this.repositorio = repositorio;
  }

  /** 
   * Lista todos os espaços do catálogo de prova.
   * Apenas os campos id, nome, tipo, capacidade (compatível com teste T6.3).
   * @returns {Array<object>} Array de espaços com { id, nome, tipo, capacidade }
   */
  listarEspacos() {
    return this.repositorio.listarEspacos();
  }

  /** 
   * Cria um novo espaço no catálogo.
   * @param {object} dados - { id, nome, tipo, capacidade, [ativo] }
   * @returns {object} O espaço criado
   */
  criarEspaco(dados) {
    return this.repositorio.criarEspaco(dados);
  }

  /** 
   * Atualiza um espaço existente.
   * @param {string} id
   * @param {object} dados - Campos a atualizar (nome, tipo, capacidade, ativo)
   * @returns {object|null} O espaço atualizado ou null se não encontrado
   */
  atualizarEspaco(id, dados) {
    return this.repositorio.atualizarEspaco(id, dados);
  }

  /** 
   * Soft delete: marca espaço como inativo (não aceita novas reservas)
   * mas preserva o registro no catálogo (histórico RN-12).
   * @param {string} id
   * @returns {object|null} O espaço marcado como inativo ou null si não encontrado
   */
  desativarEspaco(id) {
    return this.repositorio.desativarEspaco(id);
  }

  /** 
   * Lista apenas os espaços ativos (RN-12).
   * @returns {Array<object>}
   */
  listarEspacosAtivos() {
    return this.repositorio.listarEspacosAtivos();
  }
}

module.exports = { EspacoService };