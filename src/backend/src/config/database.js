'use strict';

const { Pool } = require('pg');
const { config } = require('./env');

/**
 * Pool de conexiones PostgreSQL.
 * Se inicializa perezoso cuando se accede a `pool`.
 */
let _pool = null;

/**
 * Obtiene (o crea) el pool de conexiones.
 * @returns {Pool}
 */
function getPool() {
  if (!_pool) {
    if (!config.databaseUrl) {
      throw new Error('DATABASE_URL no configurada. Define DATABASE_URL en .env para usar PostgreSQL.');
    }
    _pool = new Pool({
      connectionString: config.databaseUrl,
      max: 20,
      idleTimeoutMillis: 30000,
      connectionTimeoutMillis: 5000,
    });

    _pool.on('error', (err) => {
      console.error('[PG] Error inesperado en cliente idle:', err.message);
    });
  }
  return _pool;
}

/**
 * Ejecuta una consulta simple (para healthcheck).
 * @returns {Promise<object>}
 */
async function healthCheck() {
  const pool = getPool();
  const client = await pool.connect();
  try {
    const result = await client.query('SELECT 1 AS ok, NOW() AS server_time');
    return { ok: true, serverTime: result.rows[0].server_time };
  } finally {
    client.release();
  }
}

/**
 * Cierra el pool (para tests o apagado graceful).
 */
async function closePool() {
  if (_pool) {
    await _pool.end();
    _pool = null;
  }
}

/**
 * Ejecuta una función dentro de una transacción con cliente dedicado.
 * Maneja BEGIN/COMMIT/ROLLBACK automáticamente.
 * @param {Function} callback - Recibe `client` (pg PoolClient)
 * @returns {Promise<any>}
 */
async function withTransaction(callback) {
  const pool = getPool();
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await callback(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

/**
 * Ejecuta una consulta sin transacción (solo lectura).
 * @param {string} text
 * @param {any[]} [params]
 * @returns {Promise<import('pg').QueryResult>}
 */
async function query(text, params) {
  const pool = getPool();
  return pool.query(text, params);
}

module.exports = {
  getPool,
  healthCheck,
  closePool,
  withTransaction,
  query,
};