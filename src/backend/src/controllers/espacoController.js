'use strict';

const { EspacoService } = require('../services/espacoService');
const { identificarUsuarioOpcional } = require('../middlewares/authMiddleware');

class EspacoController {
  constructor(espacoService) {
    this.espacoService = espacoService;
    this.listarEspacos = this.listarEspacos.bind(this);
    this.criarEspaco = this.criarEspaco.bind(this);
    this.atualizarEspaco = this.atualizarEspaco.bind(this);
    this.desativarEspaco = this.desativarEspaco.bind(this);
  }

  /** 
   * Handler para GET /api/v1/espacos.
   * Retorna o catálogo de espaços de teste para a tela de agenda do frontend.
   */
  async listarEspacos(req, res) {
    try {
      const espaços = this.espacoService.listarEspacos();
      return this._enviarJson(res, 200, {
        sucesso: true,
        dados: espaços
      });
    } catch (erro) {
      return this._enviarJson(res, 500, {
        sucesso: false,
        erro: {
          codigo: 'ERRO_INTERNO_LISTAR_ESPACOS',
          mensagem: 'Ocorreu um erro interno ao listar os espaços.'
        }
      });
    }
  }

  /** 
   * Handler para POST /api/v1/espacos.
   * Cria um novo espaço no catálogo.
   * Requer autenticação (campos x-usuario-* ou JWT).
   */
  async criarEspaco(req, res) {
    try {
      // Identificar usuário (mesmo padrão de outras rotas)
      identificarUsuarioOpcional(req);

      const { nome, tipo, capacidade } = req.body || {};
      if (!nome || !tipo || capacidade === undefined) {
        return this._enviarJson(res, 400, {
          sucesso: false,
          erro: {
            codigo: 'CAMPO_OBRIGATORIO',
            mensagem: 'Campos obrigatórios: nome, tipo e capacidade.'
          }
        });
      }

      const dados = {
        id: req.body.id || `espaco-${Date.now()}`,
        nome,
        tipo,
        capacidade,
        ativo: req.body.ativo !== false
      };

      const espacoCriado = this.espacoService.criarEspaco(dados);
      return this._enviarJson(res, 201, {
        sucesso: true,
        dados: espacoCriado
      });
    } catch (erro) {
      return this._enviarJson(res, 500, {
        sucesso: false,
        erro: {
          codigo: 'ERRO_INTERNO_CRIAR_ESPACO',
          mensagem: 'Ocorreu um erro interno ao criar o espaço.'
        }
      });
    }
  }

  /** 
   * Handler para PUT /api/v1/espacos/:id.
   * Atualiza um espaço existente.
   * Requer autenticação.
   */
  async atualizarEspaco(req, res) {
    try {
      identificarUsuarioOpcional(req);
      const id = req.params.id;

      const { nome, tipo, capacidade, ativo } = req.body || {};
      if (!nome || !tipo || capacidade === undefined) {
        return this._enviarJson(res, 400, {
          sucesso: false,
          erro: {
            codigo: 'CAMPO_OBRIGATORIO',
            mensagem: 'Campos obrigatórios: nome, tipo e capacidade.'
          }
        });
      }

      const dados = {
        nome,
        tipo,
        capacidade,
        ...(ativo !== undefined ? { ativo } : {})
      };

      const espacoAtualizado = this.espacoService.atualizarEspaco(id, dados);
      if (!espacoAtualizado) {
        return this._enviarJson(res, 404, {
          sucesso: false,
          erro: {
            codigo: 'ESPACO_NAO_ENCONTRADO',
            mensagem: 'Espaço não encontrado.'
          }
        });
      }

      return this._enviarJson(res, 200, {
        sucesso: true,
        dados: espacoAtualizado
      });
    } catch (erro) {
      return this._enviarJson(res, 500, {
        sucesso: false,
        erro: {
          codigo: 'ERRO_INTERNO_ATUALIZAR_ESPACO',
          mensagem: 'Ocorreu um erro interno ao atualizar o espaço.'
        }
      });
    }
  }

  /** 
   * Handler para DELETE /api/v1/espacos/:id.
   * Soft delete: marca espaço como inativo (não aceita novas reservas)
   * mas preserva o registro no catálogo (histórico RN-12).
   * Requer autenticação.
   */
  async desativarEspaco(req, res) {
    try {
      identificarUsuarioOpcional(req);
      const id = req.params.id;

      const espacoDesativado = this.espacoService.desativarEspaco(id);
      if (!espacoDesativado) {
        return this._enviarJson(res, 404, {
          sucesso: false,
          erro: {
            codigo: 'ESPACO_NAO_ENCONTRADO',
            mensagem: 'Espaço não encontrado.'
          }
        });
      }

      return this._enviarJson(res, 200, {
        sucesso: true,
        dados: {
          id,
          mensagem: 'Espaço desativado com sucesso. O histórico é mantido (RN-12).'
        }
      });
    } catch (erro) {
      return this._enviarJson(res, 500, {
        sucesso: false,
        erro: {
          codigo: 'ERRO_INTERNO_DESATIVAR_ESPACO',
          mensagem: 'Ocorreu um erro interno ao desativar o espaço.'
        }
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

module.exports = { EspacoController };