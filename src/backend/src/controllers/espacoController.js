'use strict';

const { EspacoService } = require('../services/espacoService');
const { identificarUsuarioOpcional } = require('../middlewares/authMiddleware');

/**
 * #55: POST/PUT/DELETE /api/v1/espacos exigem ADMINISTRADOR (JWT ou, em
 * desenvolvimento, os cabeçalhos x-usuario-* — mesmo fallback das rotas de
 * bloqueios/reservas). Retorna a resposta de erro já enviada (true) ou o
 * usuário autorizado (false = prosseguir).
 */
function barrarSeNaoAdmin(req, res, controller) {
  identificarUsuarioOpcional(req);
  if (!req.usuario?.id && req.headers['x-usuario-id']) {
    req.usuario = {
      id: req.headers['x-usuario-id'],
      email: req.headers['x-usuario-email'],
      perfil: req.headers['x-usuario-perfil'] || 'ESTUDANTE'
    };
  }
  if (!req.usuario || req.usuario.perfil !== 'ADMINISTRADOR') {
    controller._enviarJson(res, 403, {
      sucesso: false,
      erro: {
        codigo: 'PERFIL_NAO_AUTORIZADO',
        mensagem: 'Apenas administradores podem cadastrar, editar ou desativar espaços.'
      }
    });
    return true;
  }
  return false;
}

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
      const espacos = await this.espacoService.listarEspacos();
      return this._enviarJson(res, 200, {
        sucesso: true,
        dados: espacos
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
      if (barrarSeNaoAdmin(req, res, this)) return;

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

      // Repassar o catálogo completo (#55); id ausente é gerado no repositório.
      const {
        id, codigo, localizacao, predio, duracaoMinimaMinutos,
        duracaoMaximaMinutos, blocoMinutos, horarioNobreInicio, horarioNobreFim, ativo
      } = req.body;
      const dados = {
        nome, tipo, capacidade,
        ...(id !== undefined ? { id } : {}),
        ...(codigo !== undefined ? { codigo } : {}),
        ...(localizacao !== undefined ? { localizacao } : {}),
        ...(predio !== undefined ? { predio } : {}),
        ...(duracaoMinimaMinutos !== undefined ? { duracaoMinimaMinutos } : {}),
        ...(duracaoMaximaMinutos !== undefined ? { duracaoMaximaMinutos } : {}),
        ...(blocoMinutos !== undefined ? { blocoMinutos } : {}),
        ...(horarioNobreInicio !== undefined ? { horarioNobreInicio } : {}),
        ...(horarioNobreFim !== undefined ? { horarioNobreFim } : {}),
        ativo: ativo !== false
      };

      const espacoCriado = await this.espacoService.criarEspaco(dados);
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
      if (barrarSeNaoAdmin(req, res, this)) return;
      const id = req.params.id;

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

      const dados = { nome, tipo, capacidade };
      const opcionais = [
        'ativo', 'codigo', 'localizacao', 'predio', 'duracaoMinimaMinutos',
        'duracaoMaximaMinutos', 'blocoMinutos', 'horarioNobreInicio', 'horarioNobreFim'
      ];
      for (const campo of opcionais) {
        if (req.body[campo] !== undefined) dados[campo] = req.body[campo];
      }

      const espacoAtualizado = await this.espacoService.atualizarEspaco(id, dados);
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
      if (barrarSeNaoAdmin(req, res, this)) return;
      const id = req.params.id;

      const espacoDesativado = await this.espacoService.desativarEspaco(id);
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