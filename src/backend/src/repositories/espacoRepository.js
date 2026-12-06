'use strict';

const crypto = require('node:crypto');

/**
 * Repositório de Espaços do UNISpace.
 * Gerencia o catálogo de espaços físicos (aulas, laboratórios, auditórios, quadras)
 * em memória para uso das camadas de serviço e controle.
 */
class EspacoRepository {
  constructor(dadosIniciais = {}) {
    this.espacos = new Map();
    this._carregarSeed(dadosIniciais);
  }

  _carregarSeed({ espacos = [] } = {}) {
    for (const espaco of espacos) {
      this.espacos.set(espaco.id, { ...espaco });
    }
  }

  /**
   * Lista todos os espaços disponíveis no catálogo.
   * Apenas os campos id, nome, tipo, capacidade (compatível com teste T6.3).
   * @returns {Array<object>} Array de objetos com { id, nome, tipo, capacidade }
   */
  listarEspacos() {
    const resultado = [];
    for (const espaco of this.espacos.values()) {
      resultado.push({
        id: espaco.id,
        nome: espaco.nome,
        tipo: espaco.tipo,
        capacidade: espaco.capacidade
      });
    }
    return resultado;
  }

  /**
   * Busca um espaço pelo ID.
   * @param {string} id
   * @returns {object|null}
   */
  buscarEspacoPorId(id) {
    if (!id) return null;
    return this.espacos.get(id) || null;
  }

  /**
   * Cria um novo espaço no catálogo.
   * @param {object} dados - { id, nome, tipo, capacidade, [opcional: outros campos] }
   * @returns {object} O espaço criado
   */
  criarEspaco(dados) {
    const id = dados.id || crypto.randomUUID();
    const espaco = {
      id,
      nome: dados.nome,
      tipo: dados.tipo,
      capacidade: dados.capacidade,
      ativo: dados.ativo !== false // por padrão ativo
    };
    this.espacos.set(id, espaco);
    return espaco;
  }

  /**
   * Atualiza um espaço existente.
   * @param {string} id
   * @param {object} dados - Campos a atualizar (nome, tipo, capacidade, ativo)
   * @returns {object|null} O espaço atualizado ou null se não encontrado
   */
  atualizarEspaco(id, dados) {
    const espaco = this.espacos.get(id);
    if (!espaco) return null;
    const dadosFiltrados = Object.fromEntries(
      Object.entries(dados || {}).filter(([, valor]) => valor !== undefined)
    );
    const atualizado = { ...espaco, ...dadosFiltrados };
    this.espacos.set(id, atualizado);
    return atualizado;
  }

  /**
   * Soft delete: marca espaço como inativo (não aceita novas reservas)
   * mas preserva o registro no catálogo (histórico RN-12).
   * @param {string} id
   * @returns {object|null} O espaço marcado como inativo ou null si no encontrado
   */
  desativarEspaco(id) {
    const espaco = this.espacos.get(id);
    if (!espaco) return null;
    espaco.ativo = false;
    return espaco;
  }

  /**
   * Lista apenas os espaços ativos (RN-12).
   * @returns {Array<object>}
   */
  listarEspacosAtivos() {
    return Array.from(this.espacos.values()).filter((espaco) => espaco.ativo === true);
  }
}

module.exports = { EspacoRepository };