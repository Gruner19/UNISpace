const assert = require('node:assert');
const { describe, it } = require('node:test');
const { AuthService } = require('../src/services/authService');
const { UsuarioRepository } = require('../src/repositories/usuarioRepository');

describe('T1.1 Registro de Usuário', () => {
  it('Deve registrar um novo usuário com e-mail institucional válido', async () => {
    const repo = new UsuarioRepository([]);
    const service = new AuthService(repo);

    const usuario = await service.registrar({
      nome: 'Novo Estudante',
      email: 'novo@aluno.ufop.edu.br',
      senha: 'SenhaSegura123!'
    });

    assert.strictEqual(usuario.emailInstitucional, 'novo@aluno.ufop.edu.br');
    assert.ok(usuario.senhaHash);
    assert.strictEqual(usuario.perfil, 'ESTUDANTE');
    assert.strictEqual(usuario.ativo, true);
  });

  it('Deve normalizar o e-mail para minúsculas', async () => {
    const repo = new UsuarioRepository([]);
    const service = new AuthService(repo);

    const usuario = await service.registrar({
      nome: 'Aluno Maiúsculo',
      email: 'ALUNO@UFOP.EDU.BR',
      senha: 'SenhaSegura123!'
    });

    assert.strictEqual(usuario.emailInstitucional, 'aluno@ufop.edu.br');
  });

  it('Deve aceitar todos os domínios institucionais oficiais', async () => {
    const dominios = [
      'ufop.edu.br',
      'aluno.ufop.edu.br',
      'unitru.edu.pe',
      'universidade.br',
      'unispace.edu.br'
    ];

    for (const dominio of dominios) {
      const repo = new UsuarioRepository([]);
      const service = new AuthService(repo);
      const usuario = await service.registrar({
        nome: 'Teste Dominio',
        email: `teste@${dominio}`,
        senha: 'SenhaSegura123!'
      });
      assert.strictEqual(usuario.emailInstitucional, `teste@${dominio}`);
    }
  });

  it('Deve rejeitar e-mail não institucional', async () => {
    const repo = new UsuarioRepository([]);
    const service = new AuthService(repo);

    await assert.rejects(
      service.registrar({
        nome: 'Usuário Externo',
        email: 'externo@gmail.com',
        senha: 'SenhaSegura123!'
      }),
      { codigo: 'EMAIL_NAO_INSTITUCIONAL' }
    );
  });

  it('Deve rejeitar e-mail já cadastrado', async () => {
    const repo = new UsuarioRepository([]);
    const service = new AuthService(repo);

    const payload = {
      nome: 'Duplicado',
      email: 'duplicado@aluno.ufop.edu.br',
      senha: 'SenhaSegura123!'
    };

    await service.registrar(payload);
    await assert.rejects(service.registrar(payload), {
      codigo: 'EMAIL_JA_CADASTRADO'
    });
  });

  it('Deve exigir nome, e-mail e senha', async () => {
    const repo = new UsuarioRepository([]);
    const service = new AuthService(repo);

    await assert.rejects(
      service.registrar({ nome: '', email: 'x@ufop.edu.br', senha: 'abc123' }),
      { codigo: 'CAMPOS_OBRIGATORIOS' }
    );
  });
});
