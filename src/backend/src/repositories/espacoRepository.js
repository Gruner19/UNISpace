'use strict';

const crypto = require('node:crypto');

/**
 * Repositório de Espaços do UNISpace.
 * Gerencia o catálogo de espaços físicos (aulas, laboratórios, auditórios, quadras)
 * em memória para uso das camadas de serviço e controle.
 */
class EspacoRepository {
  /**
   * @param {object} [dadosIniciais]
   * @param {Map} [espacosCompartilhados] - Map do ReservaRepository (#55):
   * quando informado, é a ÚNICA fonte de espaços (reservas, disponibilidade
   * e CRUD /api/v1/espacos leem/escrevem o mesmo catálogo). O seed já foi
   * carregado pelo ReservaRepository, por isso não é recarregado aqui.
   */
  constructor(dadosIniciais = {}, espacosCompartilhados = null) {
    if (espacosCompartilhados instanceof Map) {
      this.espacos = espacosCompartilhados;
    } else {
      this.espacos = new Map();
      this._carregarSeed(dadosIniciais);
    }
  }

  _carregarSeed({ espacos = [] } = {}) {
    for (const espaco of espacos) {
      this.espacos.set(espaco.id, { ...espaco });
    }
  }

  /**
   * Lista todos os espaços disponíveis no catálogo (inclui inativos, para o
   * painel admin #57 distinguir ativo/inativo pela flag `ativo` — RN-12).
   * Superconjunto de { id, nome, tipo, capacidade } (contrato T6.3 mantido).
   * @returns {Array<object>}
   */
  async listarEspacos() {
    return Array.from(this.espacos.values(), (espaco) => ({ ...espaco }));
  }

  /**
   * Busca um espaço pelo ID.
   * @param {string} id
   * @returns {object|null}
   */
  async buscarEspacoPorId(id) {
    if (!id) return null;
    return this.espacos.get(id) || null;
  }

  /**
   * Cria um novo espaço no catálogo.
   * @param {object} dados - { id, nome, tipo, capacidade, [opcional: outros campos] }
   * @returns {object} O espaço criado
   */
  async criarEspaco(dados) {
    const id = dados.id || crypto.randomUUID();
    // #55: preservar os campos do catálogo (codigo, localizacao, durações,
    // horário nobre...) para que um espaço criado via API seja reservável
    // e apareça na disponibilidade, e não só { id, nome, tipo, capacidade }.
    const espaco = {
      ...dados,
      id,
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
  async atualizarEspaco(id, dados) {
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
  async desativarEspaco(id) {
    const espaco = this.espacos.get(id);
    if (!espaco) return null;
    espaco.ativo = false;
    return espaco;
  }

  /**
   * Lista apenas os espaços ativos (RN-12).
   * @returns {Array<object>}
   */
  async listarEspacosAtivos() {
    return Array.from(this.espacos.values()).filter((espaco) => espaco.ativo === true);
  }
}

module.exports = { EspacoRepository };