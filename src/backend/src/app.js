'use strict';

const http = require('node:http');
const { ReservaRepository } = require('./repositories/reservaRepository');
const { ReservaService } = require('./services/reservaService');
const { ReservaController } = require('./controllers/reservaController');
const { UsuarioRepository } = require('./repositories/usuarioRepository');
const { AuthService } = require('./services/authService');
const { AuthController } = require('./controllers/authController');
const { identificarUsuarioOpcional } = require('./middlewares/authMiddleware');

/**
 * Cria o servidor HTTP da API do UNISpace com os módulos de reservas e autenticação configurados.
 */
function criarServidorReserva(dadosSeed = {}) {
  const repository = new ReservaRepository(dadosSeed);
  const service = new ReservaService(repository);
  const controller = new ReservaController(service);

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

        await controller.criarReserva(req, res);
      });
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
    usuarioRepository,
    authService,
    authController
  };
}

module.exports = { criarServidorReserva };
