const assert = require('node:assert');
const { describe, it } = require('node:test');
const { AuthService } = require('../src/services/authService');
const { UsuarioRepository } = require('../src/repositories/usuarioRepository');

describe('T1.1 Registro de Usuário', () => {
  it('Deve registrar um novo usuário com e-mail institucional válido', async () => {
    const repo = new UsuarioRepository([]);
    const service = new AuthService(repo);

    const payload = {
      nome: 'Novo Estudante',
      email: 'novo@aluno.ufop.edu.br',
      senha: 'SenhaSegura123!'
    };

    const usuario = await service.registrar(payload);
    assert.strictEqual(usuario.emailInstitucional, 'novo@aluno.ufop.edu.br');
    assert.ok(usuario.senhaHash);
  });

  it('Deve rejeitar e-mail não institucional', async () => {
    const repo = new UsuarioRepository([]);
    const service = new AuthService(repo);

    const payload = {
      nome: 'Usuário Externo',
      email: 'externo@gmail.com',
      senha: 'SenhaSegura123!'
    };

    await assert.rejects(service.registrar(payload), {
      codigo: 'DOMINIO_INVALIDO'
    });
  });
});
