'use strict';

const crypto = require('node:crypto');
const { withTransaction, query } = require('../config/database');
const { ErroDominioReserva } = require('../utils/errosDominio');
const { intervalosConflitam } = require('../validators/reservaValidator');

/**
 * Repositorio PostgreSQL de Reservas, Espacios, Usuarios, Bloqueios y Auditoria.
 * Implementa la misma interfaz que el ReservaRepository en memoria,
 * pero usando transacciones ACID reales de PostgreSQL.
 */
class PgReservaRepository {
  constructor() {
    this._falharNaAuditoriaParaTeste = false;
  }

  // ==================== MÉTODOS DE LECTURA SIMPLES (fuera de transacción) ====================

  /**
   * Busca un espacio por ID.
   * @param {string} id
   * @returns {Promise<object|null>}
   */
  async buscarEspacoPorId(id) {
    if (!id) return null;
    const result = await query(
      `SELECT id, codigo, nome, tipo, capacidade, localizacao, predio,
              duracao_minima_minutos, duracao_maxima_minutos, bloco_minutos,
              horario_nobre_inicio, horario_nobre_fim, ativo, criado_em
       FROM espacos WHERE id = $1`,
      [id]
    );
    return result.rows[0] ? this._mapearEspaco(result.rows[0]) : null;
  }

  /**
   * Lista todos los espacios (incluye inactivos para admin).
   * @returns {Promise<Array<object>>}
   */
  async listarEspacos() {
    const result = await query(
      `SELECT id, codigo, nome, tipo, capacidade, localizacao, predio,
              duracao_minima_minutos, duracao_maxima_minutos, bloco_minutos,
              horario_nobre_inicio, horario_nobre_fim, ativo, criado_em
       FROM espacos ORDER BY nome`
    );
    return result.rows.map(this._mapearEspaco);
  }

  /**
   * Lista solo espacios activos (RN-12).
   * @returns {Promise<Array<object>>}
   */
  async listarEspacosAtivos() {
    const result = await query(
      `SELECT id, codigo, nome, tipo, capacidade, localizacao, predio,
              duracao_minima_minutos, duracao_maxima_minutos, bloco_minutos,
              horario_nobre_inicio, horario_nobre_fim, ativo, criado_em
       FROM espacos WHERE ativo = TRUE ORDER BY nome`
    );
    return result.rows.map(this._mapearEspaco);
  }

  /**
   * Relatório de uso de espaços por período.
   * @param {string} dataInicio - Data início (YYYY-MM-DD)
   * @param {string} dataFim - Data fim (YYYY-MM-DD)
   * @param {string} [tipo] - Filtro por tipo de espaço
   * @param {string} [espacoId] - Filtro por espaço específico
   * @returns {Promise<Array<object>>} Agregação por espaço
   */
  async gerarRelatorioUso(dataInicio, dataFim, tipo = null, espacoId = null) {
    const params = [dataInicio, dataFim];
    let tipoClause = '';
    let espacoClause = '';

    if (tipo) {
      tipoClause = `AND e.tipo = $${params.length + 1}`;
      params.push(tipo);
    }

    if (espacoId) {
      espacoClause = `AND e.id = $${params.length + 1}`;
      params.push(espacoId);
    }

    const sql = `
      SELECT 
        e.id, e.codigo, e.nome, e.tipo, e.capacidade,
        COUNT(r.id) AS total_reservas,
        COALESCE(SUM(
          EXTRACT(EPOCH FROM (
            (r.horario_fim::time - r.horario_inicio::time)
          )) / 3600
        ), 0) AS horas_utilizadas,
        COUNT(CASE WHEN r.status::text LIKE 'CANCELADA%' THEN 1 END) AS cancelamentos,
        COUNT(CASE WHEN r.status = 'CONFIRMADA' THEN 1 END) AS confirmadas,
        COUNT(CASE WHEN r.status = 'PENDENTE_APROVACAO' THEN 1 END) AS pendentes
      FROM espacos e
      LEFT JOIN reservas r 
        ON r.espaco_id = e.id
        AND r.data BETWEEN $1 AND $2
        ${tipoClause}
        ${espacoClause}
      WHERE e.ativo = TRUE
      GROUP BY e.id, e.codigo, e.nome, e.tipo, e.capacidade
      ORDER BY e.nome
    `;

    const result = await query(sql, params);
    return result.rows.map(row => ({
      espacoId: row.id,
      codigo: row.codigo,
      nome: row.nome,
      tipo: row.tipo,
      capacidade: row.capacidade,
      totalReservas: parseInt(row.total_reservas, 10),
      horasUtilizadas: parseFloat(row.horas_utilizadas),
      cancelamentos: parseInt(row.cancelamentos, 10),
      confirmadas: parseInt(row.confirmadas, 10),
      pendentes: parseInt(row.pendentes, 10),
    }));
  }

  /**
   * Busca un usuario por ID.
   * @param {string} id
   * @returns {Promise<object|null>}
   */
  async buscarUsuarioPorId(id) {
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
   * Busca un usuario por email institucional.
   * @param {string} email
   * @returns {Promise<object|null>}
   */
  async buscarUsuarioPorEmail(email) {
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
   * Lista reservas CONFIRMADAS de un espacio en una fecha (RN-01).
   * @param {string} espacoId
   * @param {string} data - 'YYYY-MM-DD'
   * @returns {Promise<Array<object>>}
   */
  async listarReservasConfirmadasEspacoData(espacoId, data) {
    const result = await query(
      `SELECT id, codigo_confirmacao, espaco_id, usuario_id, curso_id,
              data, horario_inicio, horario_fim,
              EXTRACT(EPOCH FROM (horario_fim - horario_inicio)) / 60 AS duracao_minutos,
              numero_participantes, finalidade, status, contabiliza_cota,
              cancelada_em, motivo_cancelamento, ip_solicitante, criado_em
       FROM reservas
       WHERE espaco_id = $1 AND data = $2 AND status = 'CONFIRMADA'
       ORDER BY horario_inicio`,
      [espacoId, data]
    );
    return result.rows.map(this._mapearReserva);
  }

  /**
   * Lista bloqueios ATIVOS que abarcan una fecha (RN-06).
   * @param {string} espacoId
   * @param {string} data - 'YYYY-MM-DD'
   * @returns {Promise<Array<object>>}
   */
  async listarBloqueiosAtivosEspacoData(espacoId, data) {
    const result = await query(
      `SELECT id, espaco_id, administrador_id, data_inicio, data_fim,
              horario_inicio, horario_fim, motivo, status, criado_em
       FROM bloqueios
       WHERE espaco_id = $1 AND status = 'ATIVO'
         AND data_inicio <= $2 AND data_fim >= $2
       ORDER BY data_inicio, horario_inicio`,
      [espacoId, data]
    );
    return result.rows.map(this._mapearBloqueio);
  }

  /**
   * Busca una reserva por ID.
   * @param {string} id
   * @returns {Promise<object|null>}
   */
  async buscarReservaPorId(id) {
    if (!id) return null;
    const result = await query(
      `SELECT id, codigo_confirmacao, espaco_id, usuario_id, curso_id,
              data, horario_inicio, horario_fim,
              EXTRACT(EPOCH FROM (horario_fim - horario_inicio)) / 60 AS duracao_minutos,
              numero_participantes, finalidade, status, contabiliza_cota,
              cancelada_em, motivo_cancelamento, ip_solicitante, criado_em
       FROM reservas WHERE id = $1`,
      [id]
    );
    return result.rows[0] ? this._mapearReserva(result.rows[0]) : null;
  }

  /**
   * Lista reservas con status PENDENTE_APROVACAO (cola admin - T9.2).
   * @returns {Promise<Array<object>>}
   */
  async listarReservasPendentesAprovacao() {
    const result = await query(
      `SELECT id, codigo_confirmacao, espaco_id, usuario_id, curso_id,
              data, horario_inicio, horario_fim,
              EXTRACT(EPOCH FROM (horario_fim - horario_inicio)) / 60 AS duracao_minutos,
              numero_participantes, finalidade, status, contabiliza_cota,
              cancelada_em, motivo_cancelamento, ip_solicitante, criado_em
       FROM reservas
       WHERE status = 'PENDENTE_APROVACAO'
       ORDER BY data, horario_inicio`
    );
    return result.rows.map(this._mapearReserva);
  }

  /**
   * Lista reservas CONFIRMADAS de un usuario.
   * @param {string} usuarioId
   * @returns {Promise<Array<object>>}
   */
  async listarReservasConfirmadasPorUsuario(usuarioId) {
    const result = await query(
      `SELECT id, codigo_confirmacao, espaco_id, usuario_id, curso_id,
              data, horario_inicio, horario_fim,
              EXTRACT(EPOCH FROM (horario_fim - horario_inicio)) / 60 AS duracao_minutos,
              numero_participantes, finalidade, status, contabiliza_cota,
              cancelada_em, motivo_cancelamento, ip_solicitante, criado_em
       FROM reservas
       WHERE usuario_id = $1 AND status = 'CONFIRMADA'
       ORDER BY data, horario_inicio`,
      [usuarioId]
    );
    return result.rows.map(this._mapearReserva);
  }

  /**
   * Lista reservas que contabilizan en la cota (RN-03/RN-05).
   * @param {string} usuarioId
   * @returns {Promise<Array<object>>}
   */
  async listarReservasContabilizadasPorUsuario(usuarioId) {
    const result = await query(
      `SELECT id, codigo_confirmacao, espaco_id, usuario_id, curso_id,
              data, horario_inicio, horario_fim,
              EXTRACT(EPOCH FROM (horario_fim - horario_inicio)) / 60 AS duracao_minutos,
              numero_participantes, finalidade, status, contabiliza_cota,
              cancelada_em, motivo_cancelamento, ip_solicitante, criado_em
       FROM reservas
       WHERE usuario_id = $1
         AND contabiliza_cota = TRUE
         AND status IN ('CONFIRMADA', 'CONCLUIDA', 'CANCELADA_USUARIO')
       ORDER BY data, horario_inicio`,
      [usuarioId]
    );
    return result.rows.map(this._mapearReserva);
  }

  /**
   * Lista reservas de un usuario (para GET /api/v1/reservas - T7.2/T7.3).
   * @param {string} usuarioId
   * @param {string[]} [statuses] - default: ativas
   * @param {boolean} [historico] - false = solo activas, true = todas
   * @returns {Promise<Array<object>>}
   */
  async listarReservasPorUsuario(usuarioId, statuses = ['CONFIRMADA', 'PENDENTE_APROVACAO'], historico = false) {
    let sql = `
      SELECT id, codigo_confirmacao, espaco_id, usuario_id, curso_id,
             data, horario_inicio, horario_fim,
             EXTRACT(EPOCH FROM (horario_fim - horario_inicio)) / 60 AS duracao_minutos,
             numero_participantes, finalidade, status, contabiliza_cota,
             cancelada_em, motivo_cancelamento, ip_solicitante, criado_em
      FROM reservas
      WHERE usuario_id = $1
    `;
    const params = [usuarioId];

    if (!historico && statuses && statuses.length > 0) {
      const placeholders = statuses.map((_, i) => `$${i + 2}`).join(', ');
      sql += ` AND status IN (${placeholders})`;
      params.push(...statuses);
    }

    sql += ` ORDER BY data, horario_inicio`;

    const result = await query(sql, params);
    return result.rows.map(this._mapearReserva);
  }

  /**
   * Reservas activas de un espacio en un período (para cancelación en cascada por bloqueio - #42/#44).
   * @param {string} espacoId
   * @param {string} dataInicio - 'YYYY-MM-DD'
   * @param {string} dataFim - 'YYYY-MM-DD'
   * @returns {Promise<Array<object>>}
   */
  async listarReservasAtivasEspacoPeriodo(espacoId, dataInicio, dataFim) {
    const result = await query(
      `SELECT id, codigo_confirmacao, espaco_id, usuario_id, curso_id,
              data, horario_inicio, horario_fim,
              EXTRACT(EPOCH FROM (horario_fim - horario_inicio)) / 60 AS duracao_minutos,
              numero_participantes, finalidade, status, contabiliza_cota,
              cancelada_em, motivo_cancelamento, ip_solicitante, criado_em
       FROM reservas
       WHERE espaco_id = $1
         AND status IN ('CONFIRMADA', 'PENDENTE_APROVACAO')
         AND data >= $2 AND data <= $3
       ORDER BY data, horario_inicio`,
      [espacoId, dataInicio, dataFim]
    );
    return result.rows.map(this._mapearReserva);
  }

  /**
   * Lista todos los bloqueios activos.
   * @returns {Promise<Array<object>>}
   */
  async listarBloqueios() {
    const result = await query(
      `SELECT id, espaco_id, administrador_id, data_inicio, data_fim,
              horario_inicio, horario_fim, motivo, status, criado_em
       FROM bloqueios WHERE status = 'ATIVO'
       ORDER BY data_inicio, horario_inicio`
    );
    return result.rows.map(this._mapearBloqueio);
  }

  /**
   * Lista avisos/notificaciones (para GET /api/v1/avisos/afectados).
   * @returns {Promise<Array<object>>}
   */
  async listarAvisos() {
    // En PostgreSQL podríamos tener una tabla de notificaciones, por ahora array vacío
    // ya que las notificaciones son fire-and-forget en memoria.
    // Si se necesita persistencia, se crea tabla notificaciones.
    return [];
  }

  // ==================== MÉTODOS DE ESCRITURA (usan transacción) ====================

  /**
   * Ejecuta un bloque transaccional atómico serializado por espacio (equivalente a FOR UPDATE).
   * @param {string} espacoId
   * @param {Function} operacaoTransacional - Recibe objeto `tx` con métodos de la transacción
   * @returns {Promise<any>}
   */
  async executarEmTransacaoAtomica(espacoId, operacaoTransacional) {
    return withTransaction(async (client) => {
      // Serialización por espacio: SELECT ... FOR UPDATE en una fila dummy o lock advisory
      // Usamos pg_advisory_xact_lock para serializar sin tocar tablas reales
      const lockKey = this._hashEspacoId(espacoId);
      await client.query('SELECT pg_advisory_xact_lock($1)', [lockKey]);

      // Construir objeto de transacción con métodos que usan `client`
      const tx = {
        buscarEspacoPorId: (id) => this._txBuscarEspacoPorId(client, id),
        buscarUsuarioPorId: (id) => this._txBuscarUsuarioPorId(client, id),
        buscarReservaPorId: (id) => this._txBuscarReservaPorId(client, id),
        listarReservasConfirmadasEspacoData: (eId, data) =>
          this._txListarReservasConfirmadasEspacoData(client, eId, data),
        listarBloqueiosAtivosEspacoData: (eId, data) =>
          this._txListarBloqueiosAtivosEspacoData(client, eId, data),
        listarReservasContabilizadasUsuario: (usuarioId) =>
          this._txListarReservasContabilizadasUsuario(client, usuarioId),
        inserirReserva: (dados) => this._txInserirReserva(client, dados),
        inserirAuditoria: (dados) => this._txInserirAuditoria(client, dados),
        atualizarStatusReserva: (id, alteracoes) =>
          this._txAtualizarStatusReserva(client, id, alteracoes),
        listarReservasAtivasEspacoPeriodo: (eId, dIni, dFim) =>
          this._txListarReservasAtivasEspacoPeriodo(client, eId, dIni, dFim),
      };

      return operacaoTransacional(tx);
    });
  }

  /**
   * Crea un nuevo bloqueio de mantenimiento.
   * @param {object} dados - { espacoId, dataInicio, dataFim, horarioInicio, horarioFim, motivo, administradorId }
   * @returns {Promise<object>}
   */
  async criarBloqueio(dados) {
    const id = dados.id || crypto.randomUUID();
    const result = await query(
      `INSERT INTO bloqueios (id, espaco_id, administrador_id, data_inicio, data_fim,
              horario_inicio, horario_fim, motivo, status, criado_em)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, 'ATIVO', NOW())
       RETURNING id, espaco_id, administrador_id, data_inicio, data_fim,
                 horario_inicio, horario_fim, motivo, status, criado_em`,
      [
        id,
        dados.espacoId,
        dados.administradorId || null,
        dados.dataInicio,
        dados.dataFim,
        dados.horarioInicio || '07:00',
        dados.horarioFim || '22:00',
        dados.motivo || 'Bloqueio de manutenção',
      ]
    );
    return this._mapearBloqueio(result.rows[0]);
  }

  /**
   * Atualiza un bloqueio existente.
   * @param {string} id
   * @param {object} dados - campos a atualizar
   * @returns {Promise<object|null>}
   */
  async atualizarBloqueio(id, dados) {
    const sets = [];
    const params = [id];
    let paramIdx = 2;

    if (dados.dataInicio) {
      sets.push(`data_inicio = $${paramIdx++}`);
      params.push(dados.dataInicio);
    }
    if (dados.dataFim) {
      sets.push(`data_fim = $${paramIdx++}`);
      params.push(dados.dataFim);
    }
    if (dados.horarioInicio) {
      sets.push(`horario_inicio = $${paramIdx++}`);
      params.push(dados.horarioInicio);
    }
    if (dados.horarioFim) {
      sets.push(`horario_fim = $${paramIdx++}`);
      params.push(dados.horarioFim);
    }
    if (dados.motivo) {
      sets.push(`motivo = $${paramIdx++}`);
      params.push(dados.motivo);
    }

    if (sets.length === 0) return this.buscarBloqueioPorId(id);

    const sql = `UPDATE bloqueios SET ${sets.join(', ')} WHERE id = $1
                 RETURNING id, espaco_id, administrador_id, data_inicio, data_fim,
                           horario_inicio, horario_fim, motivo, status, criado_em`;
    const result = await query(sql, params);
    return result.rows[0] ? this._mapearBloqueio(result.rows[0]) : null;
  }

  /**
   * Busca un bloqueio por ID.
   * @param {string} id
   * @returns {Promise<object|null>}
   */
  async buscarBloqueioPorId(id) {
    if (!id) return null;
    const result = await query(
      `SELECT id, espaco_id, administrador_id, data_inicio, data_fim,
              horario_inicio, horario_fim, motivo, status, criado_em
       FROM bloqueios WHERE id = $1`,
      [id]
    );
    return result.rows[0] ? this._mapearBloqueio(result.rows[0]) : null;
  }

  /**
   * Remove (desactiva) un bloqueio.
   * @param {string} id
   * @returns {Promise<object|null>}
   */
  async removerBloqueio(id) {
    const result = await query(
      `UPDATE bloqueios SET status = 'CANCELADO' WHERE id = $1
       RETURNING id, espaco_id, administrador_id, data_inicio, data_fim,
                 horario_inicio, horario_fim, motivo, status, criado_em`,
      [id]
    );
    return result.rows[0] ? this._mapearBloqueio(result.rows[0]) : null;
  }

  /**
   * Registra un evento de auditoría (fuera de transacción, ej. creación de bloqueio).
   * @param {object} dados
   * @returns {Promise<object>}
   */
  async registrarAuditoria(dados) {
    if (this._falharNaAuditoriaParaTeste) {
      throw new Error('FALHA_SIMULADA_PERSISTENCIA_AUDITORIA');
    }
    const id = crypto.randomUUID();
    await query(
      `INSERT INTO auditoria_reservas (id, reserva_id, bloqueio_id, usuario_id, acao,
              status_anterior, status_novo, detalhes, ip_solicitante, data_hora)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())`,
      [
        id,
        dados.reservaId || null,
        dados.bloqueioId || null,
        dados.usuarioId,
        dados.acao,
        dados.statusAnterior || null,
        dados.statusNovo || null,
        JSON.stringify(dados.detalhes || {}),
        dados.ipSolicitante || '127.0.0.1',
      ]
    );
    return { id, ...dados, dataHora: new Date().toISOString() };
  }

  /**
   * Registra una notificación (fire-and-forget, no transaccional).
   * @param {object} notificacao
   * @returns {Promise<object>}
   */
  async registrarNotificacao(notificacao) {
    // En PostgreSQL real, aquí insertaríamos en tabla notificaciones.
    // Por compatibilidad con la interfaz en memoria, devolvemos el objeto.
    return { ...notificacao };
  }

  /**
   * Atualiza o status e campos relacionados de uma reserva existente (fuera de transação).
   * @param {string} id
   * @param {object} alteracoes - ex.: { status, motivoCancelamento, canceladaEm, contabilizaCota }
   * @returns {Promise<object|null>}
   */
  async atualizarStatusReserva(id, alteracoes) {
    const sets = [];
    const params = [id];
    let paramIdx = 2;

    const camposPermitidos = {
      status: 'status',
      contabilizaCota: 'contabiliza_cota',
      canceladaEm: 'cancelada_em',
      motivoCancelamento: 'motivo_cancelamento',
    };

    for (const [campoEntrada, campoDb] of Object.entries(camposPermitidos)) {
      if (alteracoes[campoEntrada] !== undefined) {
        sets.push(`${campoDb} = $${paramIdx++}`);
        params.push(alteracoes[campoEntrada]);
      }
    }

    if (sets.length === 0) return this.buscarReservaPorId(id);

    const sql = `UPDATE reservas SET ${sets.join(', ')} WHERE id = $1
                 RETURNING id, codigo_confirmacao, espaco_id, usuario_id, curso_id,
                           data, horario_inicio, horario_fim,
                           EXTRACT(EPOCH FROM (horario_fim - horario_inicio)) / 60 AS duracao_minutos,
                           numero_participantes, finalidade, status, contabiliza_cota,
                           cancelada_em, motivo_cancelamento, ip_solicitante, criado_em`;
    const result = await query(sql, params);
    return result.rows[0] ? this._mapearReserva(result.rows[0]) : null;
  }

  /**
   * Crea un nuevo espacio.
   * @param {object} dados
   * @returns {Promise<object>}
   */
  async criarEspaco(dados) {
    const id = dados.id || crypto.randomUUID();
    const codigo = dados.codigo || `ESP-${crypto.randomUUID().slice(0, 8).toUpperCase()}`.slice(0, 30);
    const result = await query(
      `INSERT INTO espacos (id, codigo, nome, tipo, capacidade, localizacao, predio,
              duracao_minima_minutos, duracao_maxima_minutos, bloco_minutos,
              horario_nobre_inicio, horario_nobre_fim, ativo, criado_em)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW())
       RETURNING id, codigo, nome, tipo, capacidade, localizacao, predio,
                 duracao_minima_minutos, duracao_maxima_minutos, bloco_minutos,
                 horario_nobre_inicio, horario_nobre_fim, ativo, criado_em`,
      [
        id,
        codigo,
        dados.nome,
        dados.tipo,
        dados.capacidade,
        dados.localizacao,
        dados.predio || null,
        dados.duracaoMinimaMinutos || 30,
        dados.duracaoMaximaMinutos || 180,
        dados.blocoMinutos || 30,
        dados.horarioNobreInicio || null,
        dados.horarioNobreFim || null,
        dados.ativo !== false,
      ]
    );
    return this._mapearEspaco(result.rows[0]);
  }

  /**
   * Actualiza un espacio existente.
   * @param {string} id
   * @param {object} dados
   * @returns {Promise<object|null>}
   */
  async atualizarEspaco(id, dados) {
    const sets = [];
    const params = [id];
    let paramIdx = 2;

    const camposPermitidos = {
      codigo: 'codigo',
      nome: 'nome',
      tipo: 'tipo',
      capacidade: 'capacidade',
      localizacao: 'localizacao',
      predio: 'predio',
      duracaoMinimaMinutos: 'duracao_minima_minutos',
      duracaoMaximaMinutos: 'duracao_maxima_minutos',
      blocoMinutos: 'bloco_minutos',
      horarioNobreInicio: 'horario_nobre_inicio',
      horarioNobreFim: 'horario_nobre_fim',
      ativo: 'ativo',
    };

    for (const [campoEntrada, campoDb] of Object.entries(camposPermitidos)) {
      if (dados[campoEntrada] !== undefined) {
        sets.push(`${campoDb} = $${paramIdx++}`);
        params.push(dados[campoEntrada]);
      }
    }

    if (sets.length === 0) return this.buscarEspacoPorId(id);

    const sql = `UPDATE espacos SET ${sets.join(', ')} WHERE id = $1
                 RETURNING id, codigo, nome, tipo, capacidade, localizacao, predio,
                           duracao_minima_minutos, duracao_maxima_minutos, bloco_minutos,
                           horario_nobre_inicio, horario_nobre_fim, ativo, criado_em`;
    const result = await query(sql, params);
    return result.rows[0] ? this._mapearEspaco(result.rows[0]) : null;
  }

  /**
   * Soft delete: marca espacio como inactivo.
   * @param {string} id
   * @returns {Promise<object|null>}
   */
  async desativarEspaco(id) {
    const result = await query(
      `UPDATE espacos SET ativo = FALSE WHERE id = $1
       RETURNING id, codigo, nome, tipo, capacidade, localizacao, predio,
                 duracao_minima_minutos, duracao_maxima_minutos, bloco_minutos,
                 horario_nobre_inicio, horario_nobre_fim, ativo, criado_em`,
      [id]
    );
    return result.rows[0] ? this._mapearEspaco(result.rows[0]) : null;
  }

  /**
   * Inserta un usuario (para registro).
   * @param {object} usuario
   * @returns {Promise<object>}
   */
  async inserirUsuario(usuario) {
    const result = await query(
      `INSERT INTO usuarios (id, nome, email_institucional, senha_hash, perfil,
              cota_semanal_horas, no_shows_ultimos_30_dias, suspenso_ate, ativo, curso_id, criado_em)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, NOW())
       RETURNING id, nome, email_institucional, senha_hash, perfil,
                 cota_semanal_horas, no_shows_ultimos_30_dias, suspenso_ate,
                 ativo, curso_id, criado_em`,
      [
        usuario.id,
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

  // ==================== MÉTODOS INTERNOS DE TRANSACCIÓN (usan `client`) ====================

  async _txBuscarEspacoPorId(client, id) {
    if (!id) return null;
    const result = await client.query(
      `SELECT id, codigo, nome, tipo, capacidade, localizacao, predio,
              duracao_minima_minutos, duracao_maxima_minutos, bloco_minutos,
              horario_nobre_inicio, horario_nobre_fim, ativo, criado_em
       FROM espacos WHERE id = $1`,
      [id]
    );
    return result.rows[0] ? this._mapearEspaco(result.rows[0]) : null;
  }

  async _txBuscarUsuarioPorId(client, id) {
    if (!id) return null;
    const result = await client.query(
      `SELECT id, nome, email_institucional, senha_hash, perfil,
              cota_semanal_horas, no_shows_ultimos_30_dias, suspenso_ate,
              ativo, curso_id, criado_em
       FROM usuarios WHERE id = $1`,
      [id]
    );
    return result.rows[0] ? this._mapearUsuario(result.rows[0]) : null;
  }

  async _txBuscarReservaPorId(client, id) {
    if (!id) return null;
    const result = await client.query(
      `SELECT id, codigo_confirmacao, espaco_id, usuario_id, curso_id,
              data, horario_inicio, horario_fim,
              EXTRACT(EPOCH FROM (horario_fim - horario_inicio)) / 60 AS duracao_minutos,
              numero_participantes, finalidade, status, contabiliza_cota,
              cancelada_em, motivo_cancelamento, ip_solicitante, criado_em
       FROM reservas WHERE id = $1`,
      [id]
    );
    return result.rows[0] ? this._mapearReserva(result.rows[0]) : null;
  }

  async _txListarReservasConfirmadasEspacoData(client, espacoId, data) {
    const result = await client.query(
      `SELECT id, codigo_confirmacao, espaco_id, usuario_id, curso_id,
              data, horario_inicio, horario_fim,
              EXTRACT(EPOCH FROM (horario_fim - horario_inicio)) / 60 AS duracao_minutos,
              numero_participantes, finalidade, status, contabiliza_cota,
              cancelada_em, motivo_cancelamento, ip_solicitante, criado_em
       FROM reservas
       WHERE espaco_id = $1 AND data = $2 AND status = 'CONFIRMADA'
       ORDER BY horario_inicio`,
      [espacoId, data]
    );
    return result.rows.map(this._mapearReserva);
  }

  async _txListarBloqueiosAtivosEspacoData(client, espacoId, data) {
    const result = await client.query(
      `SELECT id, espaco_id, administrador_id, data_inicio, data_fim,
              horario_inicio, horario_fim, motivo, status, criado_em
       FROM bloqueios
       WHERE espaco_id = $1 AND status = 'ATIVO'
         AND data_inicio <= $2 AND data_fim >= $2
       ORDER BY data_inicio, horario_inicio`,
      [espacoId, data]
    );
    return result.rows.map(this._mapearBloqueio);
  }

  async _txListarReservasContabilizadasUsuario(client, usuarioId) {
    const result = await client.query(
      `SELECT id, codigo_confirmacao, espaco_id, usuario_id, curso_id,
              data, horario_inicio, horario_fim,
              EXTRACT(EPOCH FROM (horario_fim - horario_inicio)) / 60 AS duracao_minutos,
              numero_participantes, finalidade, status, contabiliza_cota,
              cancelada_em, motivo_cancelamento, ip_solicitante, criado_em
       FROM reservas
       WHERE usuario_id = $1
         AND contabiliza_cota = TRUE
         AND status IN ('CONFIRMADA', 'CONCLUIDA', 'CANCELADA_USUARIO')
       ORDER BY data, horario_inicio`,
      [usuarioId]
    );
    return result.rows.map(this._mapearReserva);
  }

  async _txListarReservasAtivasEspacoPeriodo(client, espacoId, dataInicio, dataFim) {
    const result = await client.query(
      `SELECT id, codigo_confirmacao, espaco_id, usuario_id, curso_id,
              data, horario_inicio, horario_fim,
              EXTRACT(EPOCH FROM (horario_fim - horario_inicio)) / 60 AS duracao_minutos,
              numero_participantes, finalidade, status, contabiliza_cota,
              cancelada_em, motivo_cancelamento, ip_solicitante, criado_em
       FROM reservas
       WHERE espaco_id = $1
         AND status IN ('CONFIRMADA', 'PENDENTE_APROVACAO')
         AND data >= $2 AND data <= $3
       ORDER BY data, horario_inicio`,
      [espacoId, dataInicio, dataFim]
    );
    return result.rows.map(this._mapearReserva);
  }

  async _txInserirReserva(client, dados) {
    const id = dados.id || crypto.randomUUID();
    const codigoConfirmacao = dados.codigoConfirmacao || `RES-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const result = await client.query(
      `INSERT INTO reservas (id, codigo_confirmacao, espaco_id, usuario_id, curso_id,
              data, horario_inicio, horario_fim,
              numero_participantes, finalidade, status, contabiliza_cota,
              ip_solicitante, criado_em)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW())
       RETURNING id, codigo_confirmacao, espaco_id, usuario_id, curso_id,
                 data, horario_inicio, horario_fim,
                 EXTRACT(EPOCH FROM (horario_fim - horario_inicio)) / 60 AS duracao_minutos,
                 numero_participantes, finalidade, status, contabiliza_cota,
                 cancelada_em, motivo_cancelamento, ip_solicitante, criado_em`,
      [
        id,
        codigoConfirmacao,
        dados.espacoId,
        dados.usuarioId,
        dados.cursoId ?? null,
        dados.data,
        dados.horarioInicio,
        dados.horarioFim,
        dados.numeroParticipantes,
        dados.finalidade,
        dados.status ?? 'CONFIRMADA',
        dados.contabilizaCota ?? true,
        dados.ipSolicitante || '127.0.0.1',
      ]
    );
    return this._mapearReserva(result.rows[0]);
  }

  async _txInserirAuditoria(client, dados) {
    if (this._falharNaAuditoriaParaTeste) {
      throw new Error('FALHA_SIMULADA_PERSISTENCIA_AUDITORIA');
    }
    const id = crypto.randomUUID();
    await client.query(
      `INSERT INTO auditoria_reservas (id, reserva_id, bloqueio_id, usuario_id, acao,
              status_anterior, status_novo, detalhes, ip_solicitante, data_hora)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())`,
      [
        id,
        dados.reservaId || null,
        dados.bloqueioId || null,
        dados.usuarioId,
        dados.acao,
        dados.statusAnterior || null,
        dados.statusNovo || null,
        JSON.stringify(dados.detalhes || {}),
        dados.ipSolicitante || '127.0.0.1',
      ]
    );
    return { id, ...dados, dataHora: new Date().toISOString() };
  }

  async _txAtualizarStatusReserva(client, id, alteracoes) {
    const sets = [];
    const params = [id];
    let paramIdx = 2;

    const camposPermitidos = {
      status: 'status',
      contabilizaCota: 'contabiliza_cota',
      canceladaEm: 'cancelada_em',
      motivoCancelamento: 'motivo_cancelamento',
    };

    for (const [campoEntrada, campoDb] of Object.entries(camposPermitidos)) {
      if (alteracoes[campoEntrada] !== undefined) {
        sets.push(`${campoDb} = $${paramIdx++}`);
        params.push(alteracoes[campoEntrada]);
      }
    }

    if (sets.length === 0) return this._txBuscarReservaPorId(client, id);

    const sql = `UPDATE reservas SET ${sets.join(', ')} WHERE id = $1
                 RETURNING id, codigo_confirmacao, espaco_id, usuario_id, curso_id,
                           data, horario_inicio, horario_fim,
                           EXTRACT(EPOCH FROM (horario_fim - horario_inicio)) / 60 AS duracao_minutos,
                           numero_participantes, finalidade, status, contabiliza_cota,
                           cancelada_em, motivo_cancelamento, ip_solicitante, criado_em`;
    const result = await client.query(sql, params);
    return result.rows[0] ? this._mapearReserva(result.rows[0]) : null;
  }

  // ==================== MAPIERS ====================

  _mapearEspaco(row) {
    return {
      id: row.id,
      codigo: row.codigo,
      nome: row.nome,
      tipo: row.tipo,
      capacidade: row.capacidade,
      localizacao: row.localizacao,
      predio: row.predio,
      duracaoMinimaMinutos: row.duracao_minima_minutos,
      duracaoMaximaMinutos: row.duracao_maxima_minutos,
      blocoMinutos: row.bloco_minutos,
      horarioNobreInicio: row.horario_nobre_inicio ? row.horario_nobre_inicio.slice(0, 5) : row.horario_nobre_inicio,
      horarioNobreFim: row.horario_nobre_fim ? row.horario_nobre_fim.slice(0, 5) : row.horario_nobre_fim,
      ativo: row.ativo,
      criadoEm: row.criado_em,
    };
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

  _mapearReserva(row) {
    return {
      id: row.id,
      codigoConfirmacao: row.codigo_confirmacao,
      espacoId: row.espaco_id,
      usuarioId: row.usuario_id,
      cursoId: row.curso_id,
      data: row.data instanceof Date ? row.data.toISOString().slice(0, 10) : row.data,
      horarioInicio: row.horario_inicio ? row.horario_inicio.slice(0, 5) : row.horario_inicio,
      horarioFim: row.horario_fim ? row.horario_fim.slice(0, 5) : row.horario_fim,
      duracaoMinutos: row.duracao_minutos,
      numeroParticipantes: row.numero_participantes,
      finalidade: row.finalidade,
      status: row.status,
      contabilizaCota: row.contabiliza_cota,
      canceladaEm: row.cancelada_em,
      motivoCancelamento: row.motivo_cancelamento,
      ipSolicitante: row.ip_solicitante,
      criadoEm: row.criado_em,
    };
  }

  _mapearBloqueio(row) {
    return {
      id: row.id,
      espacoId: row.espaco_id,
      administradorId: row.administrador_id,
      dataInicio: row.data_inicio instanceof Date ? row.data_inicio.toISOString().slice(0, 10) : row.data_inicio,
      dataFim: row.data_fim instanceof Date ? row.data_fim.toISOString().slice(0, 10) : row.data_fim,
      horarioInicio: row.horario_inicio ? row.horario_inicio.slice(0, 5) : row.horario_inicio,
      horarioFim: row.horario_fim ? row.horario_fim.slice(0, 5) : row.horario_fim,
      motivo: row.motivo,
      status: row.status,
      criadoEm: row.criado_em,
    };
  }

  _hashEspacoId(espacoId) {
    // Convierte UUID a entero 64-bit para pg_advisory_xact_lock
    let hash = 0;
    for (let i = 0; i < espacoId.length; i++) {
      hash = ((hash << 5) - hash) + espacoId.charCodeAt(i);
      hash |= 0; // Convert to 32bit integer
    }
    return hash;
  }
}

module.exports = { PgReservaRepository };