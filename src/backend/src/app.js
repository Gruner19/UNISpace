'use strict';

const http = require('node:http');
const { ReservaRepository } = require('./repositories/reservaRepository');
const { ReservaService } = require('./services/reservaService');
const { ReservaController } = require('./controllers/reservaController');
const { DisponibilidadeRepository } = require('./repositories/disponibilidadeRepository');
const { DisponibilidadeService } = require('./services/disponibilidadeService');
const { DisponibilidadeController } = require('./controllers/disponibilidadeController');
const { UsuarioRepository } = require('./repositories/usuarioRepository');
const { AuthService } = require('./services/authService');
const { AuthController } = require('./controllers/authController');
const { PrioridadeRepository } = require('./repositories/prioridadeRepository');
const { PrioridadeService } = require('./services/prioridadeService');
const { PrioridadeController } = require('./controllers/prioridadeController');
const { identificarUsuarioOpcional, autorizarPerfil } = require('./middlewares/authMiddleware');
const { REGRAS_NEGOCIO } = require('./config/regrasNegocio');
const { EspacoRepository } = require('./repositories/espacoRepository');
const { EspacoService } = require('./services/espacoService');
const { EspacoController } = require('./controllers/espacoController');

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
 * Cria o servidor HTTP da API do UNISpace com os módulos de reservas e autenticação configurados.
 */
function criarServidorReserva(dadosSeed = {}, opcoesServidor = {}) {
  const repository = new ReservaRepository(dadosSeed);
  const prioridadeRepository = new PrioridadeRepository({
    cursos: dadosSeed.cursos || [],
    prioridadesRotativas: dadosSeed.prioridadesRotativas || []
  });
  const prioridadeService = new PrioridadeService(prioridadeRepository, repository);
  const prioridadeController = new PrioridadeController(prioridadeService);

  const service = new ReservaService(repository, prioridadeService);
  const controller = new ReservaController(service);
  const obterAgora = typeof opcoesServidor.obterAgora === 'function' ? opcoesServidor.obterAgora : null;

  // T5.1: consulta de disponibilidade compartilha o mesmo armazenamento de reservas/bloqueios
  const disponibilidadeRepository = new DisponibilidadeRepository(repository);
  const disponibilidadeService = new DisponibilidadeService(disponibilidadeRepository);
  const disponibilidadeController = new DisponibilidadeController(disponibilidadeService);

  // P1.2: catálogo de espaços (GET /api/v1/espacos)
  const espacoRepository = new EspacoRepository(dadosSeed);
  const espacoService = new EspacoService(espacoRepository);
  const espacoController = new EspacoController(espacoService);

  const usuarioRepository = new UsuarioRepository(dadosSeed.usuarios || []);
  const authService = new AuthService(usuarioRepository);
  const authController = new AuthController(authService);

  const server = http.createServer((req, res) => {
    // Healthcheck
    if (req.method === 'GET' && (req.url === '/health' || req.url === '/api/v1/health')) {
      res.writeHead(200, { 'Content-Type': 'application/json; charset=utf-8' });
      res.end(
        JSON.stringify({
          sucesso: true,
          status: 'ok',
          servico: 'unispace-backend',
          espacosCarregados: repository.espacos.size,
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
        await espacoController.criarEspaco(req, res);
      })();
      return;
    }

    // P1.2: PUT /api/v1/espacos/:id (atualizar espaço)
    if (req.method === 'PUT' && urlObj.pathname.startsWith('/api/v1/espacos/')) {
      (async () => {
        const id = urlObj.pathname.split('/')[3];
        req.params = { id };
        await espacoController.atualizarEspaco(req, res);
      })();
      return;
    }

    // P1.2: DELETE /api/v1/espacos/:id (desativar espaço - soft delete)
    if (req.method === 'DELETE' && urlObj.pathname.startsWith('/api/v1/espacos/')) {
      (async () => {
        const id = urlObj.pathname.split('/')[3];
        req.params = { id };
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

    // P2.1: GET /api/v1/cota/saldo (saldo semanal de horas do usuário)
    if (req.method === 'GET' && urlObj.pathname === '/api/v1/cota/saldo') {
      (async () => {
        identificarUsuarioOpcional(req);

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
        const reservasDoUsuario = reservaRepository.listarReservasConfirmadasPorUsuario(usuarioId);

        const minutosUsadosNaSemana = reservasDoUsuario.reduce(
          (acc, r) => acc + (r.duracaoMinutos || 0),
          0
        );
        const horasUsadasNaSemana = minutosUsadosNaSemana / 60;
        const cotaMaximaHoras = REGRAS_NEGOCIO.COTA_SEMANAL_MAXIMA_HORAS;
        const maxReservasAtivas = REGRAS_NEGOCIO.MAX_RESERVAS_ATIVAS_FUTURAS;
        const reservasAtivasCount = reservasDoUsuario.length;

        return this._enviarJson(res, 200, {
          sucesso: true,
          dados: {
            cotaMaximaHoras,
            horasUsadas: horasUsadasNaSemana.toFixed(1),
            horasDisponiveis: (cotaMaximaHoras - horasUsadasNaSemana).toFixed(1),
            reservasAtivas: reservasAtivasCount,
            maxReservasAtivas,
            dentroDaCota: horasUsadasNaSemana <= cotaMaximaHoras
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
    repository,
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
