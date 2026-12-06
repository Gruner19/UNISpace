'use strict';

const { query } = require('../config/database');

/**
 * Repositorio PostgreSQL de Usuarios.
 * Implementa la misma interfaz que UsuarioRepository en memoria.
 */
class PgUsuarioRepository {
  /**
   * Busca un usuario por email institucional (case-insensitive).
   * @param {string} email
   * @returns {Promise<object|null>}
   */
  async buscarPorEmail(email) {
    if (!email) return null;
    const result = await query(
      `SELECT id, nome, email_institucional, senha_hash, perfil,
              cota_semanal_horas, no_shows_ultimos_30_dias, suspenso_ate,
              ativo, curso_id, criado_em
       FROM usuarios WHERE LOWER(email_institucional) = LOWER($1)`,
      [email.trim()]
    );
    return result.rows[0] ? this._mapearUsuario(result.rows[0]) : null;
  }

  /**
   * Busca un usuario por ID.
   * @param {string} id
   * @returns {Promise<object|null>}
   */
  async buscarPorId(id) {
    if (!id) return null;
    const result = await query(
      `SELECT id, nome, email_institucional, senha_hash, perfil,
              cota_semanal_horas, no_shows_ultimos_30_dias, suspenso_ate,
              ativo, curso_id, criado_em
       FROM usuarios WHERE id = $1`,
      [id]
    );
    return result.rows[0] ? this._mapearUsuario(result.rows[0]) : null;
  }

  /**
   * Lista todos los usuarios.
   * @returns {Promise<Array<object>>}
   */
  async listarTodos() {
    const result = await query(
      `SELECT id, nome, email_institucional, senha_hash, perfil,
              cota_semanal_horas, no_shows_ultimos_30_dias, suspenso_ate,
              ativo, curso_id, criado_em
       FROM usuarios ORDER BY nome`
    );
    return result.rows.map(this._mapearUsuario);
  }

  /**
   * Inserta un nuevo usuario.
   * @param {object} usuario
   * @returns {Promise<object>}
   */
  async inserir(usuario) {
    const crypto = require('node:crypto');
    const id = usuario.id || crypto.randomUUID();
    const result = await query(
      `INSERT INTO usuarios (id, nome, email_institucional, senha_hash, perfil,
              cota_semanal_horas, no_shows_ultimos_30_dias, suspenso_ate, ativo, curso_id, criado_em)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())
       RETURNING id, nome, email_institucional, senha_hash, perfil,
                 cota_semanal_horas, no_shows_ultimos_30_dias, suspenso_ate,
                 ativo, curso_id, criado_em`,
      [
        id,
        usuario.nome,
        usuario.emailInstitucional,
        usuario.senhaHash,
        usuario.perfil || 'ESTUDANTE',
        usuario.cotaSemanalHoras || 6.0,
        usuario.noShowsUltimos30Dias || 0,
        usuario.suspensoAte || null,
        usuario.ativo !== false,
        usuario.cursoId || null,
      ]
    );
    return this._mapearUsuario(result.rows[0]);
  }

  _mapearUsuario(row) {
    return {
      id: row.id,
      nome: row.nome,
      emailInstitucional: row.email_institucional,
      senhaHash: row.senha_hash,
      perfil: row.perfil,
      cotaSemanalHoras: row.cota_semanal_horas,
      noShowsUltimos30Dias: row.no_shows_ultimos_30_dias,
      suspensoAte: row.suspenso_ate,
      ativo: row.ativo,
      cursoId: row.curso_id,
      criadoEm: row.criado_em,
    };
  }
}

module.exports = { PgUsuarioRepository };