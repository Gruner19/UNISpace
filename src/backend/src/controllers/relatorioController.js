'use strict';

const { RelatorioService } = require('../services/relatorioService');
const { identificarUsuarioOpcional } = require('../middlewares/authMiddleware');

/**
 * Verifica se o usuário é administrador.
 * Retorna true se bloqueou (resposta enviada), false se pode prosseguir.
 */
function barrarSeNaoAdmin(req, res, controller) {
  identificarUsuarioOpcional(req);
  if (!req.usuario?.id && req.headers['x-usuario-id']) {
    req.usuario = {
      id: req.headers['x-usuario-id'],
      email: req.headers['x-usuario-email'],
      perfil: req.headers['x-usuario-perfil'] || 'ESTUDANTE',
    };
  }
  if (!req.usuario || req.usuario.perfil !== 'ADMINISTRADOR') {
    controller._enviarJson(res, 403, {
      sucesso: false,
      erro: {
        codigo: 'PERFIL_NAO_AUTORIZADO',
        mensagem: 'Apenas administradores podem acessar relatórios de uso.',
      },
    });
    return true;
  }
  return false;
}

class RelatorioController {
  constructor(relatorioService) {
    this.relatorioService = relatorioService;
    this.gerarRelatorioUso = this.gerarRelatorioUso.bind(this);
  }

  /**
   * GET /api/v1/relatorios/uso
   * Query params:
   *   - dataInicio (YYYY-MM-DD, obrigatório)
   *   - dataFim (YYYY-MM-DD, obrigatório)
   *   - tipo (opcional: LABORATORIO, SALA_ESTUDO, AUDITORIO, AREA_ESPORTIVA)
   *   - espacoId (opcional: UUID)
   */
  async gerarRelatorioUso(req, res) {
    try {
      if (barrarSeNaoAdmin(req, res, this)) return;

      const { dataInicio, dataFim, tipo, espacoId } = req.query;

      const relatorio = await this.relatorioService.gerarRelatorioUso({
        dataInicio,
        dataFim,
        tipo: tipo || null,
        espacoId: espacoId || null,
      });

      return this._enviarJson(res, 200, {
        sucesso: true,
        dados: relatorio,
      });
    } catch (erro) {
      console.error('ERRO_RELATORIO:', erro);
      if (erro.codigo) {
        return this._enviarJson(res, 400, {
          sucesso: false,
          erro: { codigo: erro.codigo, mensagem: erro.message },
        });
      }
      return this._enviarJson(res, 500, {
        sucesso: false,
        erro: {
          codigo: 'ERRO_INTERNO_RELATORIO',
          mensagem: 'Ocorreu um erro interno ao gerar o relatório.',
        },
      });
    }
  }

  _enviarJson(res, statusCode, payload) {
    if (typeof res.status === 'function' && typeof res.json === 'function') {
      return res.status(statusCode).json(payload);
    }
    res.writeHead(statusCode, { 'Content-Type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify(payload));
  }
}

module.exports = { RelatorioController };