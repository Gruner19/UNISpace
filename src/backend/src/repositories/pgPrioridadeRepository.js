'use strict';

const crypto = require('node:crypto');
const { query } = require('../config/database');

/**
 * Repositorio PostgreSQL para Cursos y Escalas de Prioridad Rotativa (RN-04 / P2.2).
 */
class PgPrioridadeRepository {
  constructor() {
    // No necesita pool propio, usa el global
  }

  _chave(espacoId, semanaReferencia) {
    return `${espacoId}::${semanaReferencia}`;
  }

  /**
   * Lista todos los cursos.
   * @returns {Promise<Array<object>>}
   */
  async listarCursos() {
    const result = await query(
      `SELECT id, codigo, nome, faculdade FROM cursos ORDER BY codigo`
    );
    return result.rows.map(row => ({
      id: row.id,
      codigo: row.codigo,
      nome: row.nome,
      faculdade: row.faculdade,
    }));
  }

  /**
   * Busca un curso por ID.
   * @param {string} cursoId
   * @returns {Promise<object|null>}
   */
  async buscarCursoPorId(cursoId) {
    const result = await query(
      `SELECT id, codigo, nome, faculdade FROM cursos WHERE id = $1`,
      [cursoId]
    );
    return result.rows[0] ? {
      id: result.rows[0].id,
      codigo: result.rows[0].codigo,
      nome: result.rows[0].nome,
      faculdade: result.rows[0].faculdade,
    } : null;
  }

  /**
   * Salva (insere ou atualiza) una prioridad rotativa para un espacio y semana.
   * @param {object} dadosPrioridade
   * @returns {Promise<object>}
   */
  async salvarPrioridade(dadosPrioridade) {
    const chave = this._chave(dadosPrioridade.espacoId, dadosPrioridade.semanaReferencia);
    const id = dadosPrioridade.id || crypto.randomUUID();

    const result = await query(
      `INSERT INTO prioridades_rotativas (id, espaco_id, semana_referencia, curso_prioritario_id,
              horas_usadas_semana_anterior, janela_exclusiva_inicio, janela_exclusiva_fim,
              desempate_por_sorteio, ranking_semana_anterior, criado_em)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())
       ON CONFLICT (espaco_id, semana_referencia) DO UPDATE SET
         curso_prioritario_id = EXCLUDED.curso_prioritario_id,
         horas_usadas_semana_anterior = EXCLUDED.horas_usadas_semana_anterior,
         janela_exclusiva_inicio = EXCLUDED.janela_exclusiva_inicio,
         janela_exclusiva_fim = EXCLUDED.janela_exclusiva_fim,
         desempate_por_sorteio = EXCLUDED.desempate_por_sorteio,
         ranking_semana_anterior = EXCLUDED.ranking_semana_anterior
       RETURNING id, espaco_id, semana_referencia, curso_prioritario_id,
                 horas_usadas_semana_anterior, janela_exclusiva_inicio, janela_exclusiva_fim,
                 desempate_por_sorteio, ranking_semana_anterior, criado_em`,
      [
        id,
        dadosPrioridade.espacoId,
        dadosPrioridade.semanaReferencia,
        dadosPrioridade.cursoPrioritarioId,
        dadosPrioridade.horasUsadasSemanaAnterior,
        dadosPrioridade.janelaExclusivaInicio,
        dadosPrioridade.janelaExclusivaFim,
        dadosPrioridade.desempatePorSorteio || false,
        JSON.stringify(dadosPrioridade.rankingSemanaAnterior || []),
      ]
    );
    return this._mapearPrioridade(result.rows[0]);
  }

  /**
   * Busca la prioridad de un espacio para una semana.
   * @param {string} espacoId
   * @param {string} semanaReferencia - 'YYYY-MM-DD' (lunes)
   * @returns {Promise<object|null>}
   */
  async buscarPrioridade(espacoId, semanaReferencia) {
    const result = await query(
      `SELECT id, espaco_id, semana_referencia, curso_prioritario_id,
              horas_usadas_semana_anterior, janela_exclusiva_inicio, janela_exclusiva_fim,
              desempate_por_sorteio, ranking_semana_anterior, criado_em
       FROM prioridades_rotativas
       WHERE espaco_id = $1 AND semana_referencia = $2`,
      [espacoId, semanaReferencia]
    );
    return result.rows[0] ? this._mapearPrioridade(result.rows[0]) : null;
  }

  /**
   * Lista prioridades de una semana.
   * @param {string} semanaReferencia
   * @returns {Promise<Array<object>>}
   */
  async listarPrioridadesPorSemana(semanaReferencia) {
    const result = await query(
      `SELECT id, espaco_id, semana_referencia, curso_prioritario_id,
              horas_usadas_semana_anterior, janela_exclusiva_inicio, janela_exclusiva_fim,
              desempate_por_sorteio, ranking_semana_anterior, criado_em
       FROM prioridades_rotativas
       WHERE semana_referencia = $1
       ORDER BY espaco_id`,
      [semanaReferencia]
    );
    return result.rows.map(this._mapearPrioridade);
  }

  _mapearPrioridade(row) {
    return {
      id: row.id,
      espacoId: row.espaco_id,
      semanaReferencia: row.semana_referencia,
      cursoPrioritarioId: row.curso_prioritario_id,
      horasUsadasSemanaAnterior: row.horas_usadas_semana_anterior,
      janelaExclusivaInicio: row.janela_exclusiva_inicio,
      janelaExclusivaFim: row.janela_exclusiva_fim,
      desempatePorSorteio: row.desempate_por_sorteio,
      rankingSemanaAnterior: row.ranking_semana_anterior,
      criadoEm: row.criado_em,
    };
  }
}

module.exports = { PgPrioridadeRepository };