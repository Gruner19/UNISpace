'use strict';

const crypto = require('node:crypto');

/**
 * RepositÃ³rio Transacional de Reservas do UNISpace.
 * Suporta execuÃ§Ã£o atÃ´mica (tudo-ou-nada) com serializaÃ§Ã£o por espaÃ§o (mutex/FOR UPDATE)
 * para garantir a regra RN-10 (duas solicitaÃ§Ãµes simultÃ¢neas para o mesmo horÃ¡rio
 * nunca sÃ£o ambas confirmadas) e rollback integral em caso de falha.
 */
class ReservaRepository {
  constructor(dadosIniciais = {}) {
    this.espacos = new Map();
    this.usuarios = new Map();
    this.reservas = new Map();
    this.bloqueios = [];
    this.auditoria = [];
    this.notificacoes = []; // fila de notificaÃ§Ãµes disparadas por transaÃ§Ãµes (efeito colateral fire-and-forget)
    this._locksPorEspaco = new Map();
    this._falharNaAuditoriaParaTeste = false;

    this._carregarSeed(dadosIniciais);
  }

  _carregarSeed({ espacos = [], usuarios = [], reservas = [], bloqueios = [] }) {
    for (const espaco of espacos) {
      this.espacos.set(espaco.id, { ...espaco });
    }
    for (const usuario of usuarios) {
      this.usuarios.set(usuario.id, { ...usuario });
    }
    for (const reserva of reservas) {
      this.reservas.set(reserva.id, { ...reserva });
    }
    // #42: bloqueio sem horÃ¡rio explÃ­cito cobre o expediente completo do campus
    // (07:00â€“22:00, igual ao schema SQL `horario_inicio/horario_fim NOT NULL`),
    // nunca deve gerar FORMATO_HORARIO_INVALIDO ao cruzar com reservas.
    this.bloqueios = bloqueios.map((b) => ({
      horarioInicio: '07:00',
      horarioFim: '22:00',
      status: 'ATIVO',
      ...b,
      horarioInicio: b.horarioInicio || '07:00',
      horarioFim: b.horarioFim || '22:00',
      status: b.status || 'ATIVO'
    }));
  }

  /**
   * Adquire trava exclusiva (equivalente ao SELECT ... FOR UPDATE no PostgreSQL)
   * sobre o espaÃ§o fÃ­sico para serializar requisiÃ§Ãµes concorrentes (RN-10).
   */
  async _adquirirLockEspaco(espacoId) {
    while (this._locksPorEspaco.get(espacoId)) {
      await this._locksPorEspaco.get(espacoId);
    }
    let liberarLock;
    const promessaLock = new Promise((resolve) => {
      liberarLock = () => {
        this._locksPorEspaco.delete(espacoId);
        resolve();
      };
    });
    this._locksPorEspaco.set(espacoId, promessaLock);
    return liberarLock;
  }

  /**
   * Executa um bloco transacional atÃ´mico (ACID) com snapshot de rollback.
   * Se qualquer operaÃ§Ã£o falhar dentro do callback, o estado do banco retorna
   * exatamente ao estado anterior ao inÃ­cio da transaÃ§Ã£o.
   */
  async executarEmTransacaoAtomica(espacoId, operacaoTransacional) {
    const liberarLock = await this._adquirirLockEspaco(espacoId);

    // Snapshot para garantir atomicidade (Rollback integral em caso de erro)
    const snapshotReservas = new Map(
      Array.from(this.reservas.entries(), ([k, v]) => [k, { ...v }])
    );
    const snapshotAuditoria = this.auditoria.map((a) => ({ ...a }));

    try {
      const resultado = await operacaoTransacional({
        buscarEspacoPorId: (id) => this.buscarEspacoPorId(id),
        buscarUsuarioPorId: (id) => this.usuarios.get(id) || null,
        // T9.1: consultas de reserva dentro da transaÃ§Ã£o (leitura consistente com o snapshot)
        buscarReservaPorId: (id) => this.reservas.get(id) || null,
        atualizarStatusReserva: (id, alteracoes) => {
          const reserva = this.reservas.get(id);
          if (!reserva) return null;
          const atualizada = { ...reserva, ...alteracoes };
          this.reservas.set(id, atualizada);
          return { ...atualizada };
        },
        listarReservasConfirmadasEspacoData: (idEspaco, data) =>
          this.listarReservasConfirmadasEspacoData(idEspaco, data),
        listarBloqueiosAtivosEspacoData: (idEspaco, data) =>
          this.listarBloqueiosAtivosEspacoData(idEspaco, data),
        listarReservasContabilizadasUsuario: (usuarioId) =>
          Array.from(this.reservas.values()).filter(
            (r) =>
              r.usuarioId === usuarioId &&
              r.contabilizaCota === true &&
              (r.status === 'CONFIRMADA' ||
                r.status === 'CONCLUIDA' ||
                r.status === 'CANCELADA_USUARIO')
          ),
        inserirReserva: (dadosReserva) => {
          const id = dadosReserva.id || crypto.randomUUID();
          const codigoConfirmacao =
            dadosReserva.codigoConfirmacao ||
            `RES-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
          const novaReserva = {
            id,
            codigoConfirmacao,
            espacoId: dadosReserva.espacoId,
            usuarioId: dadosReserva.usuarioId,
            cursoId: dadosReserva.cursoId ?? null,
            data: dadosReserva.data,
            horarioInicio: dadosReserva.horarioInicio,
            horarioFim: dadosReserva.horarioFim,
            duracaoMinutos: dadosReserva.duracaoMinutos,
            numeroParticipantes: dadosReserva.numeroParticipantes,
            finalidade: dadosReserva.finalidade,
            ipSolicitante: dadosReserva.ipSolicitante,
            // T9.1: reserva especial pode nascer com status PENDENTE_APROVACAO;
            // o default mantÃ©m o comportamento atual (CONFIRMADA) da T6.2.
            status: dadosReserva.status ?? 'CONFIRMADA',
            contabilizaCota: dadosReserva.contabilizaCota ?? true,
            criadoEm: new Date().toISOString()
          };
          this.reservas.set(id, novaReserva);
          return { ...novaReserva };
        },
        inserirAuditoria: (dadosAuditoria) => {
          if (this._falharNaAuditoriaParaTeste) {
            throw new Error('FALHA_SIMULADA_PERSISTENCIA_AUDITORIA');
          }
          const registro = {
            id: crypto.randomUUID(),
            ...dadosAuditoria,
            dataHora: new Date().toISOString()
          };
          this.auditoria.push(registro);
          return { ...registro };
        }
      });

      return resultado;
    } catch (erro) {
      // ROLLBACK: restaura integralmente os snapshots
      this.reservas = snapshotReservas;
      this.auditoria = snapshotAuditoria;
      throw erro;
    } finally {
      liberarLock();
    }
  }

  /**
   * Busca um espaÃ§o pelo ID (fora de transaÃ§Ã£o; leitura para consulta de disponibilidade).
   * @param {string} id
   * @returns {object|null}
   */
  async buscarEspacoPorId(id) {
    if (!id) return null;
    return this.espacos.get(id) || null;
  }

  /**
   * Lista os espaÃ§os ativos do catÃ¡logo (RN-12).
   * @returns {Array<object>}
   */
  async listarEspacosAtivos() {
    return Array.from(this.espacos.values()).filter((espaco) => espaco.ativo === true);
  }

  /**
   * Busca um usuário pelo ID (fora de transação; leitura para consulta).
   * @param {string} id
   * @returns {Promise<object|null>}
   */
  async buscarUsuarioPorId(id) {
    if (!id) return null;
    return this.usuarios.get(id) || null;
  }

  /**
   * Lista as reservas CONFIRMADAS de um espaÃ§o em uma data (RN-01).
   * @param {string} espacoId
   * @param {string} data - Formato 'YYYY-MM-DD'
   * @returns {Array<object>}
   */
  async listarReservasConfirmadasEspacoData(espacoId, data) {
    return Array.from(this.reservas.values()).filter(
      (reserva) =>
        reserva.espacoId === espacoId &&
        reserva.data === data &&
        reserva.status === 'CONFIRMADA'
    );
  }

  /**
   * Lista os bloqueios ATIVOS que abrangem uma data (RN-06).
   * @param {string} espacoId
   * @param {string} data - Formato 'YYYY-MM-DD'
   * @returns {Array<object>}
   */
  async listarBloqueiosAtivosEspacoData(espacoId, data) {
    return this.bloqueios.filter(
      (bloqueio) =>
        bloqueio.espacoId === espacoId &&
        bloqueio.status === 'ATIVO' &&
        bloqueio.dataInicio <= data &&
        bloqueio.dataFim >= data
    );
  }

  /**
   * Busca uma reserva pelo ID (fora de transaÃ§Ã£o; uso em validaÃ§Ãµes prÃ©vias e testes).
   * @param {string} id
   * @returns {object|null}
   */
  async buscarReservaPorId(id) {
    if (!id) return null;
    return this.reservas.get(id) || null;
  }

  /**
   * Lista reservas com status PENDENTE_APROVACAO (fila do administrador â€” suporte ao T9.2).
   * @returns {Array<object>}
   */
  async listarReservasPendentesAprovacao() {
    return Array.from(this.reservas.values()).filter(
      (r) => r.status === 'PENDENTE_APROVACAO'
    );
  }

  /**
   * Lista as reservas CONFIRMADAS de um usuÃ¡rio especÃ­fico (fuera de transaÃ§Ã£o;
   * usado para consultas de cota/saldo).
   * @param {string} usuarioId
   * @returns {Array<object>}
   */
  async listarReservasConfirmadasPorUsuario(usuarioId) {
    return Array.from(this.reservas.values()).filter(
      (reserva) =>
        reserva.usuarioId === usuarioId && reserva.status === 'CONFIRMADA'
    );
  }

  /**
   * Reservas que contabilizam na cota (RN-03/RN-05): CONFIRMADA, CONCLUIDA ou
   * CANCELADA_USUARIO tardia (< 2h) com contabilizaCota = true. Ã‰ a mesma
   * seleÃ§Ã£o usada por `criarReservaAtomica` dentro da transaÃ§Ã£o, para que
   * GET /api/v1/cota/saldo (#58) reflita a regra que efetivamente bloqueia.
   * @param {string} usuarioId
   * @returns {Array<object>}
   */
  async listarReservasContabilizadasPorUsuario(usuarioId) {
    return Array.from(this.reservas.values()).filter(
      (reserva) =>
        reserva.usuarioId === usuarioId &&
        reserva.contabilizaCota === true &&
        (reserva.status === 'CONFIRMADA' ||
          reserva.status === 'CONCLUIDA' ||
          reserva.status === 'CANCELADA_USUARIO')
    );
  }

  /**
   * Reservas de um usuÃ¡rio (para GET /api/v1/reservas â€” T7.2 "Minhas reservas").
   * @param {string} usuarioId
   * @param {string[]} [statuses] - padrÃ£o: ativas (CONFIRMADA, PENDENTE_APROVACAO)
   * @returns {Array<object>} ordenadas por data e horÃ¡rio de inÃ­cio
   */
  async listarReservasPorUsuario(
    usuarioId,
    statuses = ['CONFIRMADA', 'PENDENTE_APROVACAO'],
    historico = false
  ) {
    const filtrarPorStatus = !historico;
    return Array.from(this.reservas.values())
      .filter(
        (reserva) =>
          reserva.usuarioId === usuarioId &&
          (filtrarPorStatus ? statuses.includes(reserva.status) : true)
      )
      .sort((a, b) =>
        `${a.data}T${a.horarioInicio}`.localeCompare(`${b.data}T${b.horarioInicio}`)
      );
  }

  /**
   * Reservas ativas de um espaÃ§o num perÃ­odo (candidatas ao cancelamento
   * automÃ¡tico quando um bloqueio Ã© criado/ampliado â€” #42/#44, RN-06/RN-07).
   * @param {string} espacoId
   * @param {string} dataInicio - 'YYYY-MM-DD'
   * @param {string} dataFim - 'YYYY-MM-DD'
   * @returns {Array<object>}
   */
  async listarReservasAtivasEspacoPeriodo(espacoId, dataInicio, dataFim) {
    return Array.from(this.reservas.values()).filter(
      (reserva) =>
        reserva.espacoId === espacoId &&
        (reserva.status === 'CONFIRMADA' || reserva.status === 'PENDENTE_APROVACAO') &&
        reserva.data >= dataInicio &&
        reserva.data <= dataFim
    );
  }

  /**
   * Registra um evento de auditoria fora de transaÃ§Ã£o (RN-13), ex.: criaÃ§Ã£o
   * de bloqueio e seu cancelamento em cascata de reservas afetadas.
   * @param {object} dados - { reservaId, bloqueioId?, usuarioId, acao, statusAnterior, statusNovo, ipSolicitante, detalhes }
   * @returns {object}
   */
  async registrarAuditoria(dados) {
    const registro = {
      id: crypto.randomUUID(),
      reservaId: null,
      bloqueioId: null,
      ...dados,
      dataHora: new Date().toISOString()
    };
    this.auditoria.push(registro);
    return registro;
  }

  /**
   * Registra uma notificaÃ§Ã£o na fila em memÃ³ria (efeito colateral fire-and-forget;
   * nÃ£o entra no rollback de reservas/auditoria).
   * @param {object} notificacao
   * @returns {object}
   */
  async registrarNotificacao(notificacao) {
    this.notificacoes.push({ ...notificacao });
    return { ...notificacao };
  }

  /**
   * Lista as notificaÃ§Ãµes registradas na fila (para API de avisos a afetados).
   * RetÃ©m todas as notificaÃ§Ãµes disparadas por transaÃ§Ãµes atÃ´micas (fire-and-forget).
   * @returns {Array<object>}
   */
  async listarAvisos() {
    return Array.from(this.notificacoes).map((n) => ({ ...n }));
  }

  /**
   * Atualiza o status e campos relacionados de uma reserva existente.
   * Destinado a ser chamado dentro de `executarEmTransacaoAtomica`; use
   * `tx.atualizarStatusReserva` para consistÃªncia com o snapshot/rollback.
   * @param {string} id
   * @param {object} alteracoes - ex.: { status, motivoCancelamento, canceladaEm }
   * @returns {object|null}
   */
  async atualizarStatusReserva(id, alteracoes) {
    const reserva = this.reservas.get(id);
    if (!reserva) return null;
    const atualizada = { ...reserva, ...alteracoes };
    this.reservas.set(id, atualizada);
    return { ...atualizada };
  }

  /** 
   * Lista todos os bloqueios ativos do sistema. 
   * @returns {Array<object>}
   */
  async listarBloqueios() {
    return this.bloqueios.filter((b) => b.status === 'ATIVO');
  }

  /**
   * Cria um novo bloqueio de manutenÃ§Ã£o.
   * #42: `horarioInicio`/`horarioFim` sÃ£o opcionais; sem eles, o bloqueio
   * cobre todo o expediente (07:00â€“22:00), como no schema SQL (NOT NULL).
   * @param {object} dados - { espacoId, dataInicio, dataFim, [horarioInicio, horarioFim,] motivo, [administradorId] }
   * @returns {object} O bloqueio criado
   */
  async criarBloqueio(dados) {
    const id = dados.id || crypto.randomUUID();
    const bloqueio = {
      id,
      espacoId: dados.espacoId,
      dataInicio: dados.dataInicio,
      dataFim: dados.dataFim,
      horarioInicio: dados.horarioInicio || '07:00',
      horarioFim: dados.horarioFim || '22:00',
      motivo: dados.motivo || 'Bloqueio de manutenÃ§Ã£o',
      status: 'ATIVO',
      criadoEm: new Date().toISOString()
    };
    if (dados.administradorId) bloqueio.administradorId = dados.administradorId;
    this.bloqueios.push(bloqueio);
    return bloqueio;
  }

  /** 
   * Atualiza um bloqueio existente.
   * @param {string} id
   * @param {object} dados - campos a atualizar (dataFim, motivo)
   * @returns {object|null} O bloqueio actualizado ou null si no encontrado
   */
  async atualizarBloqueio(id, dados) {
    const bloqueio = this.bloqueios.find((b) => b.id === id);
    if (!bloqueio) return null;
    // #42: permitir ampliar o perÃ­odo/horÃ¡rio (a rota dispara o cancelamento
    // em cascata das reservas que passarem a ser atingidas).
    if (dados.dataInicio) bloqueio.dataInicio = dados.dataInicio;
    bloqueio.dataFim = dados.dataFim || bloqueio.dataFim;
    if (dados.horarioInicio) bloqueio.horarioInicio = dados.horarioInicio;
    if (dados.horarioFim) bloqueio.horarioFim = dados.horarioFim;
    bloqueio.motivo = dados.motivo || bloqueio.motivo;
    return bloqueio;
  }

  /** 
   * Remove (desactiva) um bloqueio existente.
   * @param {string} id
   * @returns {object|null} O bloqueio removido ou null si no encontrado
   */
  async removerBloqueio(id) {
    const indice = this.bloqueios.findIndex((b) => b.id === id);
    if (indice === -1) return null;
    const bloqueioRemovido = this.bloqueios[indice];
    bloqueioRemovido.status = 'CANCELADO';
    return bloqueioRemovido;
  }

  /**
   * Relatório de uso de espaços por período (memória).
   * @param {string} dataInicio - Data início (YYYY-MM-DD)
   * @param {string} dataFim - Data fim (YYYY-MM-DD)
   * @param {string} [tipo] - Filtro por tipo de espaço
   * @param {string} [espacoId] - Filtro por espaço específico
   * @returns {Promise<Array<object>>} Agregação por espaço
   */
  async gerarRelatorioUso(dataInicio, dataFim, tipo = null, espacoId = null) {
    const espacos = Array.from(this.espacos.values()).filter(e => e.ativo !== false);
    
    if (tipo) {
      const filtrados = espacos.filter(e => e.tipo === tipo);
      espacos.length = 0;
      espacos.push(...filtrados);
    }
    if (espacoId) {
      const filtrados = espacos.filter(e => e.id === espacoId);
      espacos.length = 0;
      espacos.push(...filtrados);
    }

    const resultado = [];
    for (const e of espacos) {
      const reservasEspaco = Array.from(this.reservas.values()).filter(r => 
        r.espacoId === e.id && 
        r.data >= dataInicio && 
        r.data <= dataFim
      );

      const totalReservas = reservasEspaco.length;
      let horasUtilizadas = 0;
      let cancelamentos = 0;
      let confirmadas = 0;
      let pendentes = 0;

      for (const r of reservasEspaco) {
        const inicio = r.horarioInicio.split(':').map(Number);
        const fim = r.horarioFim.split(':').map(Number);
        const horas = (fim[0] * 60 + fim[1] - inicio[0] * 60 - inicio[1]) / 60;
        horasUtilizadas += horas;

        if (r.status?.startsWith('CANCELADA')) cancelamentos++;
        else if (r.status === 'CONFIRMADA') confirmadas++;
        else if (r.status === 'PENDENTE_APROVACAO') pendentes++;
      }

      resultado.push({
        espacoId: e.id,
        codigo: e.codigo,
        nome: e.nome,
        tipo: e.tipo,
        capacidade: e.capacidade,
        totalReservas,
        horasUtilizadas: Math.round(horasUtilizadas * 100) / 100,
        cancelamentos,
        confirmadas,
        pendentes,
      });
    }

    return resultado.sort((a, b) => b.horasUtilizadas - a.horasUtilizadas);
  }
}

module.exports = { ReservaRepository };

