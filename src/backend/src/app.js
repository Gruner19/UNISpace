'use strict';

const http = require('node:http');
const { config } = require('./config/env');
const { REGRAS_NEGOCIO } = require('./config/regrasNegocio');
const { SEED_PADRAO } = require('./config/seed');
const {
  intervalosConflitam,
  converterHorarioParaMinutos
} = require('./validators/reservaValidator');
const { identificarUsuarioOpcional, autorizarPerfil } = require('./middlewares/authMiddleware');

// Repositorios en memoria (fallback para tests)
const { ReservaRepository } = require('./repositories/reservaRepository');
const { PrioridadeRepository } = require('./repositories/prioridadeRepository');
const { DisponibilidadeRepository } = require('./repositories/disponibilidadeRepository');
const { UsuarioRepository } = require('./repositories/usuarioRepository');
const { EspacoRepository } = require('./repositories/espacoRepository');

// Repositorios PostgreSQL (para producción)
const { PgReservaRepository } = require('./repositories/pgReservaRepository');
const { PgPrioridadeRepository } = require('./repositories/pgPrioridadeRepository');
const { PgDisponibilidadeRepository } = require('./repositories/pgDisponibilidadeRepository');
const { PgUsuarioRepository } = require('./repositories/pgUsuarioRepository');
const { PgEspacoRepository } = require('./repositories/pgEspacoRepository');

// Servicios
const { ReservaService } = require('./services/reservaService');
const { ReservaController } = require('./controllers/reservaController');
const { PrioridadeService } = require('./services/prioridadeService');
const { PrioridadeController } = require('./controllers/prioridadeController');
const { DisponibilidadeService } = require('./services/disponibilidadeService');
const { DisponibilidadeController } = require('./controllers/disponibilidadeController');
const { AuthService } = require('./services/authService');
const { AuthController } = require('./controllers/authController');
const { EspacoService } = require('./services/espacoService');
const { EspacoController } = require('./controllers/espacoController');
const { RelatorioService } = require('./services/relatorioService');
const { RelatorioController } = require('./controllers/relatorioController');

/**
 * Lê o corpo JSON da requisição (compatível com o servidor HTTP nativo).
 * @param {object} req
 * @returns {Promise<object>}
 */
function lerCorpoJson(req) {
  return new Promise((resolve, reject) => {
    let rawBody = '';
    req.on('data', (chunk) => {
      rawBody += chunk;
    });
    req.on('end', () => {
      try {
        resolve(rawBody ? JSON.parse(rawBody) : {});
      } catch {
        reject(new Error('JSON_INVALIDO'));
      }
    });
    req.on('error', reject);
  });
}

/**
 * Envia uma resposta HTTP JSON padronizada.
 * @param {object} res
 * @param {number} statusCode
 * @param {object} payload
 */
function enviarJson(res, statusCode, payload) {
  const corpo = JSON.stringify(payload);
  res.writeHead(statusCode, {
    'Content-Type': 'application/json; charset=utf-8',
    'Content-Length': Buffer.byteLength(corpo)
  });
  res.end(corpo);
}

/**
 * Preenche req.usuario a partir dos cabeçalhos de desenvolvimento quando não há JWT.
 * Mantém o mesmo fluxo de fallback usado por criarReserva (x-usuario-id/email/perfil).
 * @param {object} req
 */
function popularUsuarioPorCabecalhosDev(req) {
  if (req.usuario) return;
  req.usuario = {
    id: req.headers['x-usuario-id'],
    email: req.headers['x-usuario-email'],
    perfil: req.headers['x-usuario-perfil'] || 'ESTUDANTE',
    ip: req.socket?.remoteAddress || '127.0.0.1'
  };
}

/**
 * Cria o servidor HTTP da API do UNISpace.
 * @param {object} [dadosSeed] - Dados de seed (usados só em modo memória)
 * @param {object} [opcoesServidor] - Opções do servidor
 * @param {boolean} [opcoesServidor.usarPostgres] - Usar repositorios PostgreSQL
 */
function criarServidorReserva(dadosSeed = {}, opcoesServidor = {}) {
  const usarPostgres = opcoesServidor.usarPostgres === true;

  // ==================== CORS ====================
  const corsOrigin = opcoesServidor.corsOrigin || '*';

  function setCorsHeaders(res) {
    res.setHeader('Access-Control-Allow-Origin', corsOrigin);
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
    res.setHeader('Access-Control-Allow-Credentials', 'true');
  }

  function handlePreflight(req, res) {
    if (req.method === 'OPTIONS') {
      setCorsHeaders(res);
      res.writeHead(204);
      res.end();
      return true;
    }
    return false;
  }

  // ==================== REPOSITORIOS ====================
  let reservaRepository, prioridadeRepository, espacoRepository, usuarioRepository;

  if (usarPostgres) {
    // Repositorios PostgreSQL (usam pool de conexões e transações reais)
    reservaRepository = new PgReservaRepository();
    prioridadeRepository = new PgPrioridadeRepository();
    espacoRepository = new PgEspacoRepository(reservaRepository);
    usuarioRepository = new PgUsuarioRepository();
  } else {
    // Repositorios en memoria (fallback para tests unitários)
    reservaRepository = new ReservaRepository(dadosSeed);
    prioridadeRepository = new PrioridadeRepository({
      cursos: dadosSeed.cursos || [],
      prioridadesRotativas: dadosSeed.prioridadesRotativas || []
    });
    espacoRepository = new EspacoRepository(dadosSeed, reservaRepository.espacos);
    usuarioRepository = new UsuarioRepository(dadosSeed.usuarios || []);
  }

  // ==================== SERVICIOS ====================
  const prioridadeService = new PrioridadeService(prioridadeRepository, reservaRepository);
  const prioridadeController = new PrioridadeController(prioridadeService);

  const service = new ReservaService(reservaRepository, prioridadeService);
  const controller = new ReservaController(service);
  const obterAgora = typeof opcoesServidor.obterAgora === 'function' ? opcoesServidor.obterAgora : null;

  // T5.1: consulta de disponibilidad compartilha o mesmo armazenamento de reservas/bloqueios
  const disponibilidadeRepository = new DisponibilidadeRepository(reservaRepository);
  const disponibilidadeService = new DisponibilidadeService(disponibilidadeRepository);
  const disponibilidadeController = new DisponibilidadeController(disponibilidadeService);

  // T10.1: relatórios de uso
  const relatorioService = new RelatorioService(reservaRepository);
  const relatorioController = new RelatorioController(relatorioService);

  // EspacoService usa el repositorio de espacios
  const espacoService = new EspacoService(espacoRepository);
  const espacoController = new EspacoController(espacoService);

  // AuthService usa el repositorio de usuarios
  const authService = new AuthService(usuarioRepository);
  const authController = new AuthController(authService);

  /**
   * #42/#44 (RN-06, RN-07, RN-13): ao criar/ampliar um bloqueio, cancela em
   * cascata as reservas ativas atingidas (status CANCELADA_BLOQUEIO, sem
   * contabilizar cota), audita o bloqueio e cada cancelamento, e avisa
   * cada usuário afetado (fila consultada em GET /api/v1/avisos/afectados).
   * @returns {string[]} ids das reservas canceladas
   */
  async function aplicarBloqueioNasReservas(bloqueio, usuarioAdmin, ipSolicitante) {
    const horarioInicio = bloqueio.horarioInicio || '07:00';
    const horarioFim = bloqueio.horarioFim || '22:00';
    const afetadas = await reservaRepository
      .listarReservasAtivasEspacoPeriodo(bloqueio.espacoId, bloqueio.dataInicio, bloqueio.dataFim)
      .then(reservas => reservas.filter((r) =>
        intervalosConflitam(r.horarioInicio, r.horarioFim, horarioInicio, horarioFim)
      ));

    for (const reserva of afetadas) {
      await reservaRepository.atualizarStatusReserva(reserva.id, {
        status: 'CANCELADA_BLOQUEIO',
        contabilizaCota: false,
        canceladaEm: new Date().toISOString(),
        motivoCancelamento: `Cancelada por bloqueio de manutenção: ${bloqueio.motivo}`
      });
      await reservaRepository.registrarAuditoria({
        reservaId: reserva.id,
        bloqueioId: bloqueio.id,
        usuarioId: usuarioAdmin?.id || null,
        acao: 'CANCELAMENTO_POR_BLOQUEIO',
        statusAnterior: reserva.status,
        statusNovo: 'CANCELADA_BLOQUEIO',
        ipSolicitante,
        detalhes: {
          espacoId: reserva.espacoId,
          data: reserva.data,
          horarioInicio: reserva.horarioInicio,
          horarioFim: reserva.horarioFim,
          motivoBloqueio: bloqueio.motivo
        }
      });
      await reservaRepository.registrarNotificacao({
        usuarioId: reserva.usuarioId,
        reservaId: reserva.id,
        tipo: 'RESERVA_CANCELADA_BLOQUEIO',
        assunto: 'Sua reserva foi cancelada por bloqueio de manutenção',
        corpo: `Sua reserva do espaço ${reserva.espacoId} em ${reserva.data} das ${reserva.horarioInicio} às ${reserva.horarioFim} foi cancelada por um bloqueio de manutenção. Motivo: ${bloqueio.motivo}`,
        ipSolicitante
      });
    }
    return afetadas.map((r) => r.id);
  }

  const server = http.createServer((req, res) => {
    // CORS headers for all responses
    setCorsHeaders(res);

    // Handle preflight
    if (handlePreflight(req, res)) return;

    // Healthcheck
    if (req.method === 'GET' && (req.url === '/health' || req.url === '/api/v1/health')) {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(
        JSON.stringify({
          sucesso: true,
          status: 'ok',
          servico: 'unispace-backend',
          modo: usarPostgres ? 'postgresql' : 'memoria',
          dataHora: new Date().toISOString()
        })
      );
      return;
    }

    // T5.1: GET /api/v1/espacos/disponibilidade (consulta pública; token é opcional)
    if (req.method === 'GET') {
      const url = new URL(req.url, 'http://localhost');
      if (url.pathname === '/api/v1/espacos/disponibilidade') {
        (async () => {
          req.query = Object.fromEntries(url.searchParams.entries());
          identificarUsuarioOpcional(req);
          await disponibilidadeController.consultarDisponibilidade(req, res);
        })();
        return;
      }
    }

    // POST /api/v1/auth/login
    if (req.method === 'POST' && req.url === '/api/v1/auth/login') {
      let rawBody = '';
      req.on('data', (chunk) => {
        rawBody += chunk;
      });
      req.on('end', async () => {
        try {
          req.body = rawBody ? JSON.parse(rawBody) : {};
        } catch {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(
            JSON.stringify({
              sucesso: false,
              erro: { codigo: 'JSON_INVALIDO', mensagem: 'Corpo JSON malformado.' }
            })
          );
          return;
        }
        await authController.login(req, res);
      });
      return;
    }

    // POST /api/v1/auth/registrar
    if (req.method === 'POST' && req.url === '/api/v1/auth/registrar') {
      let rawBody = '';
      req.on('data', (chunk) => {
        rawBody += chunk;
      });
      req.on('end', async () => {
        try {
          req.body = rawBody ? JSON.parse(rawBody) : {};
        } catch {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(
            JSON.stringify({
              sucesso: false,
              erro: { codigo: 'JSON_INVALIDO', mensagem: 'Corpo JSON malformado.' }
            })
          );
          return;
        }
        await authController.registrar(req, res);
      });
      return;
    }

    // POST /api/v1/reservas
    if (req.method === 'POST' && req.url === '/api/v1/reservas') {
      let rawBody = '';
      req.on('data', (chunk) => {
        rawBody += chunk;
      });
      req.on('end', async () => {
        try {
          req.body = rawBody ? JSON.parse(rawBody) : {};
        } catch {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(
            JSON.stringify({
              sucesso: false,
              erro: { codigo: 'JSON_INVALIDO', mensagem: 'Corpo JSON malformado.' }
            })
          );
          return;
        }

        // Tenta identificar o usuário via token JWT no cabeçalho Authorization
        identificarUsuarioOpcional(req);
        if (obterAgora) {
          req.body = { ...req.body, dataHoraReferencia: obterAgora() };
        }

        await controller.criarReserva(req, res);
      });
      return;
    }

    // T7.1: DELETE /api/v1/reservas/:reservaId  |  PUT /api/v1/reservas/:reservaId/cancelar
    const pathname = req.url.split('?')[0];
    const mCancelamentoDelete =
      req.method === 'DELETE' && pathname.match(/^\/api\/v1\/reservas\/([^\/]+)$/);
    const mCancelamentoPut =
      req.method === 'PUT' && pathname.match(/^\/api\/v1\/reservas\/([^\/]+)\/cancelar$/);
    const mCancelamento = mCancelamentoDelete || mCancelamentoPut;

    if (mCancelamento) {
      (async () => {
        let corpo = {};
        try {
          corpo = await lerCorpoJson(req);
        } catch {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(
            JSON.stringify({
              sucesso: false,
              erro: { codigo: 'JSON_INVALIDO', mensagem: 'Corpo JSON malformado.' }
            })
          );
          return;
        }
        req.body = corpo;
        req.params = { reservaId: decodeURIComponent(mCancelamento[1]) };
        if (obterAgora) {
          req.dataHoraReferencia = obterAgora();
        }
        identificarUsuarioOpcional(req);

        await controller.cancelarReserva(req, res);
      })();
      return;
    }

    // P2.2: GET /api/v1/prioridades/atual?espacoId=...&semana=YYYY-MM-DD
    const urlObj = new URL(req.url, 'http://localhost');
    if (req.method === 'GET' && urlObj.pathname === '/api/v1/prioridades/atual') {
      req.query = {
        espacoId: urlObj.searchParams.get('espacoId') || undefined,
        semana: urlObj.searchParams.get('semana') || undefined
      };
      if (obterAgora) {
        req.dataHoraReferencia = obterAgora();
      }
      prioridadeController.consultarPrioridadeAtual(req, res);
      return;
    }

    // P8.3: GET /api/v1/avisos/afectados (avisos disparados por transações;
    // #44: inclui os de bloqueio. Cada usuário vê os seus; admin vê todos.)
    if (req.method === 'GET' && urlObj.pathname === '/api/v1/avisos/afectados') {
      (async () => {
        identificarUsuarioOpcional(req);
        popularUsuarioPorCabecalhosDev(req);

        if (!req.usuario || !req.usuario.id) {
          res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(
            JSON.stringify({
              sucesso: false,
              erro: { codigo: 'USUARIO_NAO_AUTENTICADO', mensagem: 'É necessário estar autenticado para consultar avisos.' }
            })
          );
          return;
        }

        const avisos = await reservaRepository
          .listarAvisos()
          .then(avisos => avisos.filter(
            (a) =>
              req.usuario.perfil === 'ADMINISTRADOR' || a.usuarioId === req.usuario.id
          ));
        return enviarJson(res, 200, {
          sucesso: true,
          dados: avisos
        });
      })();
      return;
    }

    // T8.1: Bloqueios manutenção
    const bloqueioPath = urlObj.pathname.match(/^\/api\/v1\/bloqueios(\/([0-9a-fA-F\-]+))?$/);
    if (bloqueioPath) {
      const metodo = req.method;
      const bloqueioId = bloqueioPath[2];

      // GET /api/v1/bloqueios - listar todos os bloqueios ativos
      if (metodo === 'GET' && !bloqueioId) {
        (async () => {
          identificarUsuarioOpcional(req);
          const bloqueios = await reservaRepository.listarBloqueios();
          return enviarJson(res, 200, {
            sucesso: true,
            dados: bloqueios
          });
        })();
        return;
      }

      // POST /api/v1/bloqueios - criar novo bloque (apenas admin)
      if (metodo === 'POST' && !bloqueioId) {
        (async () => {
          identificarUsuarioOpcional(req);
          popularUsuarioPorCabecalhosDev(req);

          if (!req.usuario || req.usuario.perfil !== 'ADMINISTRADOR') {
            res.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(
              JSON.stringify({
                sucesso: false,
                erro: { codigo: 'PERFIL_NAO_AUTORIZADO', mensagem: 'Apenas administradores podem criar blocos de manutenção.' }
              })
            );
            return;
          }

          let corpo;
          try {
            corpo = await lerCorpoJson(req);
          } catch {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(
              JSON.stringify({
                sucesso: false,
                erro: { codigo: 'JSON_INVALIDO', mensagem: 'Corpo JSON malformado.' }
              })
            );
            return;
          }

          const { espacoId, dataInicio, dataFim } = corpo;
          if (!espacoId || !dataInicio || !dataFim) {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(
              JSON.stringify({
                sucesso: false,
                erro: { codigo: 'CAMPO_OBRIGATORIO', mensagem: 'Campos obrigatórios: espacoId, dataInicio, dataFim.' }
              })
            );
            return;
          }
          if (dataFim < dataInicio) {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(
              JSON.stringify({
                sucesso: false,
                erro: { codigo: 'PERIODO_INVALIDO', mensagem: 'dataFim deve ser igual ou posterior a dataInicio.' }
              })
            );
            return;
          }
          // #42: horários são opcionais (default = expediente 07:00–22:00 no
          // repositório); quando informados, devem ser HH:MM coerentes.
          const horarioInicio = corpo.horarioInicio || '07:00';
          const horarioFim = corpo.horarioFim || '22:00';
          try {
            if (converterHorarioParaMinutos(horarioFim) <= converterHorarioParaMinutos(horarioInicio)) {
              throw new Error('INTERVALO_HORARIO_INCOERENTE');
            }
          } catch {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(
              JSON.stringify({
                sucesso: false,
                erro: { codigo: 'HORARIO_INVALIDO', mensagem: 'Informe horarioInicio/horarioFim em HH:MM, com fim posterior ao início.' }
              })
            );
            return;
          }

          const bloqueioCriado = await reservaRepository.criarBloqueio({
            espacoId,
            dataInicio,
            dataFim,
            horarioInicio,
            horarioFim,
            motivo: corpo.motivo || 'Bloqueio de manutenção',
            administradorId: req.usuario?.id
          });

          // #42/#44: cancela reservas atingidas, audita o bloqueio (RN-13)
          // e avisa os usuários afetados (RN-07).
          const reservasAfetadas = await aplicarBloqueioNasReservas(
            bloqueioCriado, req.usuario, req.usuario?.ip || req.socket?.remoteAddress
          );
          await reservaRepository.registrarAuditoria({
            reservaId: null,
            bloqueioId: bloqueioCriado.id,
            usuarioId: req.usuario?.id || null,
            acao: 'CRIACAO_BLOQUEIO',
            statusAnterior: null,
            statusNovo: 'ATIVO',
            ipSolicitante: req.usuario?.ip || req.socket?.remoteAddress,
            detalhes: {
              espacoId, dataInicio, dataFim, horarioInicio, horarioFim,
              motivo: bloqueioCriado.motivo,
              reservasAfetadas
            }
          });

          return enviarJson(res, 201, {
            sucesso: true,
            dados: { ...bloqueioCriado, reservasAfetadas }
          });
        })();
        return;
      }

      // PUT /api/v1/bloqueios/:id - atualizar bloqueio (apenas admin)
      if (metodo === 'PUT' && bloqueioId) {
        (async () => {
          identificarUsuarioOpcional(req);
          popularUsuarioPorCabecalhosDev(req);

          if (!req.usuario || req.usuario.perfil !== 'ADMINISTRADOR') {
            res.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(
              JSON.stringify({
                sucesso: false,
                erro: { codigo: 'PERFIL_NAO_AUTORIZADO', mensagem: 'Apenas administradores podem atualizar blocos de manutenção.' }
              })
            );
            return;
          }

          let corpo;
          try {
            corpo = await lerCorpoJson(req);
          } catch {
            res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(
              JSON.stringify({
                sucesso: false,
                erro: { codigo: 'JSON_INVALIDO', mensagem: 'Corpo JSON malformado.' }
              })
            );
            return;
          }

          const bloqueioAtualizado = await reservaRepository.atualizarBloqueio(bloqueioId, corpo);
          if (!bloqueioAtualizado) {
            res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(
              JSON.stringify({
                sucesso: false,
                erro: { codigo: 'BLOQUEIO_NAO_ENCONTRADO', mensagem: 'Bloqueio não encontrado.' }
              })
            );
            return;
          }

          // #42: se a ampliação passou a atingir reservas, cancela/avisa/audita.
          const reservasAfetadas = await aplicarBloqueioNasReservas(
            bloqueioAtualizado, req.usuario, req.usuario?.ip || req.socket?.remoteAddress
          );

          return enviarJson(res, 200, {
            sucesso: true,
            dados: { ...bloqueioAtualizado, reservasAfetadas }
          });
        })();
        return;
      }

      // DELETE /api/v1/bloqueios/:id - remover bloqueio (apenas admin)
      if (metodo === 'DELETE' && bloqueioId) {
        (async () => {
          identificarUsuarioOpcional(req);
          popularUsuarioPorCabecalhosDev(req);

          if (!req.usuario || req.usuario.perfil !== 'ADMINISTRADOR') {
            res.writeHead(403, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(
              JSON.stringify({
                sucesso: false,
                erro: { codigo: 'PERFIL_NAO_AUTORIZADO', mensagem: 'Apenas administradores podem remover blocos de manutenção.' }
              })
            );
            return;
          }

          const bloqueioRemovido = await reservaRepository.removerBloqueio(bloqueioId);
          if (!bloqueioRemovido) {
            res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
            res.end(
              JSON.stringify({
                sucesso: false,
                erro: { codigo: 'BLOQUEIO_NAO_ENCONTRADO', mensagem: 'Bloqueio não encontrado.' }
              })
            );
            return;
          }

          return enviarJson(res, 200, {
            sucesso: true,
            dados: { id: bloqueioId, mensagem: 'Bloqueio removido com sucesso' }
          });
        })();
        return;
      }
    }

    // P2.2: POST /api/v1/prioridades/calcular (apenas administrador)
    if (req.method === 'POST' && urlObj.pathname === '/api/v1/prioridades/calcular') {
      (async () => {
        let corpo;
        try {
          corpo = await lerCorpoJson(req);
        } catch {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(
            JSON.stringify({
              sucesso: false,
              mensagem: 'Corpo JSON malformado.',
              erro: { codigo: 'JSON_INVALIDO', mensagem: 'Corpo JSON malformado.' }
            })
          );
          return;
        }
        req.body = corpo;
        if (obterAgora) {
          req.dataHoraReferencia = obterAgora();
        }
        identificarUsuarioOpcional(req);
        popularUsuarioPorCabecalhosDev(req);

        if (!autorizarPerfil('ADMINISTRADOR')(req, res)) return;

        await prioridadeController.calcularPrioridadeSemanal(req, res);
      })();
      return;
    }

    // T9.2: GET /api/v1/reservas/pendentes — fila de reservas com status PENDENTE_APROVACAO (apenas administrador)
    if (req.method === 'GET' && urlObj.pathname === '/api/v1/reservas/pendentes') {
      (async () => {
        identificarUsuarioOpcional(req);
        popularUsuarioPorCabecalhosDev(req);

        if (!autorizarPerfil('ADMINISTRADOR')(req, res)) return;

        const pendentesRaw = await reservaRepository.listarReservasPendentesAprovacao();
        const pendentes = await Promise.all(pendentesRaw.map(async (r) => {
          const espaco = await reservaRepository.buscarEspacoPorId(r.espacoId);
          const solicitante = await reservaRepository.buscarUsuarioPorId(r.usuarioId);
          return {
            ...r,
            espacoNome: espaco?.nome || r.espacoId,
            espacoTipo: espaco?.tipo || null,
            solicitanteNome: solicitante?.nome || r.usuarioId,
            solicitanteEmail: solicitante?.emailInstitucional || null
          };
        }));

        return enviarJson(res, 200, {
          sucesso: true,
          dados: pendentes
        });
      })();
      return;
    }

    // T10.1: GET /api/v1/relatorios/uso — relatório de uso de espaços (apenas administrador)
    if (req.method === 'GET' && urlObj.pathname === '/api/v1/relatorios/uso') {
      (async () => {
        req.query = Object.fromEntries(urlObj.searchParams);
        await relatorioController.gerarRelatorioUso(req, res);
      })();
      return;
    }

    // T9.1: POST /api/v1/reservas/:reservaId/aprovar  |  POST /api/v1/reservas/:reservaId/rejeitar  (apenas administrador)
    const mAprovacao = req.url.match(/^\/api\/v1\/reservas\/([^\/]+)\/(aprovar|rejeitar)$/);
    if (req.method === 'POST' && mAprovacao) {
      (async () => {
        let corpo;
        try {
          corpo = await lerCorpoJson(req);
        } catch {
          res.writeHead(400, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(
            JSON.stringify({
              sucesso: false,
              erro: { codigo: 'JSON_INVALIDO', mensagem: 'Corpo JSON malformado.' }
            })
          );
          return;
        }
        req.body = corpo;
        req.params = { reservaId: mAprovacao[1] };

        identificarUsuarioOpcional(req);
        popularUsuarioPorCabecalhosDev(req);

        if (!autorizarPerfil('ADMINISTRADOR')(req, res)) return;

        try {
          if (mAprovacao[2] === 'aprovar') {
            await controller.aprovarReserva(req, res);
          } else {
            await controller.rejeitarReserva(req, res);
          }
        } catch (erro) {
          const corpoErro = JSON.stringify({
            sucesso: false,
            erro: {
              codigo: 'ERRO_INTERNO_SERVIDOR',
              mensagem: 'Ocorreu um erro interno ao processar a solicitação.'
            }
          });
          res.writeHead(500, {
            'Content-Type': 'application/json; charset=utf-8',
            'Content-Length': Buffer.byteLength(corpoErro)
          });
          res.end(corpoErro);
        }
      })();
      return;
    }

    // P1.2: POST /api/v1/espacos (criar espaço)
    if (req.method === 'POST' && urlObj.pathname === '/api/v1/espacos') {
      (async () => {
        try {
          req.body = await lerCorpoJson(req);
        } catch {
          return enviarJson(res, 400, {
            sucesso: false,
            erro: { codigo: 'JSON_INVALIDO', mensagem: 'Corpo JSON malformado.' }
          });
        }
        await espacoController.criarEspaco(req, res);
      })();
      return;
    }

    // P1.2: PUT /api/v1/espacos/:id (atualizar espaço)
    const mEspacoId = urlObj.pathname.match(/^\/api\/v1\/espacos\/([^/]+)$/);
    if (req.method === 'PUT' && mEspacoId) {
      (async () => {
        try {
          req.body = await lerCorpoJson(req);
        } catch {
          return enviarJson(res, 400, {
            sucesso: false,
            erro: { codigo: 'JSON_INVALIDO', mensagem: 'Corpo JSON malformado.' }
          });
        }
        req.params = { id: decodeURIComponent(mEspacoId[1]) };
        await espacoController.atualizarEspaco(req, res);
      })();
      return;
    }

    // P1.2: DELETE /api/v1/espacos/:id (desativar espaço - soft delete)
    if (req.method === 'DELETE' && mEspacoId) {
      (async () => {
        req.params = { id: decodeURIComponent(mEspacoId[1]) };
        await espacoController.desativarEspaco(req, res);
      })();
      return;
    }

    // P1.2: GET /api/v1/espacos (catálogo de espaços)
    if (req.method === 'GET' && urlObj.pathname === '/api/v1/espacos') {
      (async () => {
        await espacoController.listarEspacos(req, res);
      })();
      return;
    }

    // T7.2: GET /api/v1/reservas — reservas ativas do usuário autenticado
    // ("Minhas reservas"); sem isto a tela só funcionava com dados simulados.
    // T7.3: historico=true retorna todas as reservas (incluindo canceladas/rejeitadas)
    // com filtro opcional por período (desde/hasta).
    if (req.method === 'GET' && urlObj.pathname === '/api/v1/reservas') {
      (async () => {
        identificarUsuarioOpcional(req);
        popularUsuarioPorCabecalhosDev(req);

        if (!req.usuario || !req.usuario.id) {
          return enviarJson(res, 401, {
            sucesso: false,
            erro: { codigo: 'USUARIO_NAO_AUTENTICADO', mensagem: 'É necessário estar autenticado para listar suas reservas.' }
          });
        }

        const historico = urlObj.searchParams.get('historico') === 'true';
        const statusParam = urlObj.searchParams.get('status');
        const statuses = statusParam
          ? statusParam.split(',').map((s) => s.trim()).filter(Boolean)
          : undefined;
        const desde = urlObj.searchParams.get('desde') || undefined;
        const hasta = urlObj.searchParams.get('hasta') || undefined;
        const reservasRaw = await reservaRepository.listarReservasPorUsuario(req.usuario.id, statuses, historico);
        const reservas = await Promise.all(reservasRaw.map(async (r) => ({
          ...r,
          espacoNome: (await reservaRepository.buscarEspacoPorId(r.espacoId))?.nome || r.espacoId
        })));

        // Aplicar filtro de período no cliente (frontend já faz isso),
        // mas também podemos filtrar aqui para consistência
        const filtradas = historico
          ? reservas.filter((r) => {
              const iso = r.data.slice(0, 10);
              return (!desde || iso >= desde) && (!hasta || iso <= hasta);
            })
          : reservas;

        return enviarJson(res, 200, { sucesso: true, dados: filtradas });
      })();
      return;
    }

    // P2.1 (#58): GET /api/v1/cota/saldo — mesma contabilização de RN-03/RN-05
    // usada ao criar a reserva (inclui canceladas tardias < 2h que contam na
    // cota), não apenas as CONFIRMADA.
    if (req.method === 'GET' && urlObj.pathname === '/api/v1/cota/saldo') {
      (async () => {
        identificarUsuarioOpcional(req);
        popularUsuarioPorCabecalhosDev(req);

        if (!req.usuario || !req.usuario.id) {
          res.writeHead(401, { 'Content-Type': 'application/json; charset=utf-8' });
          res.end(
            JSON.stringify({
              sucesso: false,
              erro: { codigo: 'USUARIO_NAO_AUTENTICADO', mensagem: 'É necessário estar autenticado para consultar a cota.' }
            })
          );
          return;
        }

        const usuarioId = req.usuario.id;
        const contabilizadas = await reservaRepository.listarReservasContabilizadasPorUsuario(usuarioId);
        const confirmadas = await reservaRepository.listarReservasConfirmadasPorUsuario(usuarioId);

        const minutosUsados = contabilizadas.reduce(
          (acc, r) => acc + (r.duracaoMinutos || 0),
          0
        );
        const horasUsadas = minutosUsados / 60;
        const cotaMaximaHoras = REGRAS_NEGOCIO.COTA_SEMANAL_MAXIMA_HORAS;
        const maxReservasAtivas = REGRAS_NEGOCIO.MAX_RESERVAS_ATIVAS_FUTURAS;

        // Semana atual (segunda–domingo) da data de referência, como recorte informativo.
        const referencia = obterAgora ? new Date(obterAgora()) : new Date();
        const diaSemana = (referencia.getDay() + 6) % 7; // 0 = segunda
        const inicioSemana = new Date(referencia);
        inicioSemana.setDate(referencia.getDate() - diaSemana);
        const fimSemana = new Date(inicioSemana);
        fimSemana.setDate(inicioSemana.getDate() + 6);
        const iso = (d) =>
          `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        const semanaInicio = iso(inicioSemana);
        const semanaFim = iso(fimSemana);
        const minutosNaSemanaAtual = contabilizadas
          .filter((r) => r.data >= semanaInicio && r.data <= semanaFim)
          .reduce((acc, r) => acc + (r.duracaoMinutos || 0), 0);

        return enviarJson(res, 200, {
          sucesso: true,
          dados: {
            cotaMaximaHoras,
            horasUsadas: horasUsadas.toFixed(1),
            horasDisponiveis: (cotaMaximaHoras - horasUsadas).toFixed(1),
            horasUsadasNaSemanaAtual: (minutosNaSemanaAtual / 60).toFixed(1),
            semanaInicio,
            semanaFim,
            reservasAtivas: confirmadas.length,
            maxReservasAtivas,
            dentroDaCota: horasUsadas <= cotaMaximaHoras
          }
        });
      })();
      return;
    }

    res.writeHead(404, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ sucesso: false, erro: { codigo: 'ROTA_NAO_ENCONTRADA' } }));
  });

  return {
    server,
    repository: reservaRepository,
    service,
    controller,
    disponibilidadeRepository,
    disponibilidadeService,
    disponibilidadeController,
    usuarioRepository,
    authService,
    authController,
    prioridadeRepository,
    prioridadeService,
    prioridadeController,
    espacoRepository,
    espacoService,
    espacoController
  };
}

module.exports = { criarServidorReserva };