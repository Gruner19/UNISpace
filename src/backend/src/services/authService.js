const { randomUUID } = require('node:crypto');
const { validarPayloadLogin } = require('../validators/authValidator');
const { validarEmailInstitucional } = require('../validators/reservaValidator');
const { verificarSenha, gerarHashSenha } = require('../utils/senhaUtil');
const { gerarToken } = require('../utils/jwtUtil');
const { ErroDominioReserva } = require('../utils/errosDominio');

class AuthService {
  /**
   * @param {object} usuarioRepository
   */
  constructor(usuarioRepository) {
    this.usuarioRepository = usuarioRepository;
  }

  /**
   * Realiza a autenticação do usuário.
   * @param {object} payload - { email, senha }
   * @returns {Promise<object>} Objeto contendo o token de acesso e os dados públicos do usuário.
   */
  async login(payload) {
    const { email, senha } = validarPayloadLogin(payload);

    const usuario = await this.usuarioRepository.buscarPorEmail(email);

    // Mensagem genérica para evitar enumeração de contas
    if (!usuario) {
      throw new ErroDominioReserva(
        'CREDENCIAS_INVALIDAS',
        'E-mail institucional ou senha incorretos.',
        401
      );
    }

    if (usuario.ativo === false) {
      throw new ErroDominioReserva(
        'USUARIO_INATIVO',
        'Conta de usuário desativada. Entre em contato com a administração.',
        403
      );
    }

    if (!usuario.senhaHash) {
      throw new ErroDominioReserva(
        'CREDENCIAS_INVALIDAS',
        'E-mail institucional ou senha incorretos.',
        401
      );
    }

    const senhaCorreta = verificarSenha(senha, usuario.senhaHash);
    if (!senhaCorreta) {
      throw new ErroDominioReserva(
        'CREDENCIAS_INVALIDAS',
        'E-mail institucional ou senha incorretos.',
        401
      );
    }

    const payloadToken = {
      id: usuario.id,
      email: usuario.emailInstitucional,
      perfil: usuario.perfil || 'ESTUDANTE'
    };

    const token = gerarToken(payloadToken);

    return {
      token,
      usuario: {
        id: usuario.id,
        nome: usuario.nome,
        email: usuario.emailInstitucional,
        perfil: usuario.perfil
      }
    };
  }

  /**
   * Realiza o registro de um novo usuário.
   * @param {object} payload - { nome, email, senha }
   * @returns {Promise<object>} Dados do usuário registrado.
   */
  async registrar(payload) {
    // 1. Validação básica de campos
    if (!payload || typeof payload !== 'object') {
      throw new ErroDominioReserva(
        'CORPO_REQUISICAO_INVALIDO',
        'O corpo da requisição deve ser um objeto JSON válido.',
        400
      );
    }

    const { nome, email, senha } = payload;
    if (!nome || !email || !senha) {
      throw new ErroDominioReserva(
        'CAMPOS_OBRIGATORIOS',
        'Nome, e-mail e senha são obrigatórios.',
        400
      );
    }

    // 2. Validação de e-mail institucional (RN-02) — usa a lista oficial de domínios
    const emailNormalizado = email.trim().toLowerCase();
    validarEmailInstitucional(emailNormalizado);

    // 3. Verifica se e-mail já existe
    const usuarioExistente = await this.usuarioRepository.buscarPorEmail(emailNormalizado);
    if (usuarioExistente) {
      throw new ErroDominioReserva(
        'EMAIL_JA_CADASTRADO',
        'Este e-mail já está cadastrado no sistema.',
        409
      );
    }

    // 4. Criação e hash da senha
    const senhaHash = gerarHashSenha(senha);

    const novoUsuario = {
      id: randomUUID(),
      nome: nome.trim(),
      emailInstitucional: emailNormalizado,
      senhaHash,
      perfil: 'ESTUDANTE',
      ativo: true
    };

    return await this.usuarioRepository.inserir(novoUsuario);
  }
}

module.exports = {
  AuthService
};
