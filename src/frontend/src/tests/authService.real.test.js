/**
 * authService.real.test.js — Contrato do modo backend real (T1.1/T1.2)
 *
 * Garante que o frontend leia corretamente o envelope de resposta do backend:
 *   { sucesso, mensagem, dados: { token, usuario } }  (login)
 *   { sucesso, mensagem, dados: { id, email } }       (registro)
 */
import { describe, it, expect, beforeEach, afterEach, vi } from 'vitest';

/** Resposta fake mínima compatível com o uso de fetch no serviço. */
function respostaFake(status, body) {
  const texto = typeof body === 'string' ? body : JSON.stringify(body);
  return {
    ok: status >= 200 && status < 300,
    status,
    text: async () => texto,
  };
}

describe('authService — modo backend real', () => {
  beforeEach(() => {
    vi.resetModules();
    vi.stubEnv('VITE_USE_REAL_AUTH', 'true');
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('login lê token e usuario de dados.dados', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => respostaFake(200, {
      sucesso: true,
      mensagem: 'Autenticação realizada com sucesso.',
      dados: {
        token: 'jwt-fake',
        usuario: { id: 'u1', nome: 'Demo', email: 'demo@aluno.ufop.edu.br', perfil: 'ESTUDANTE' },
      },
    })));

    const { login } = await import('../services/authService');
    const sessao = await login('demo@aluno.ufop.edu.br', 'SenhaSegura123!');

    expect(sessao.token).toBe('jwt-fake');
    expect(sessao.usuario.email).toBe('demo@aluno.ufop.edu.br');
  });

  it('login propaga a mensagem de erro do backend', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => respostaFake(401, {
      sucesso: false,
      erro: { codigo: 'CREDENCIAIS_INVALIDAS', mensagem: 'E-mail institucional ou senha incorretos.' },
    })));

    const { login } = await import('../services/authService');

    await expect(login('demo@aluno.ufop.edu.br', 'errada')).rejects.toMatchObject({
      codigo: 'CREDENCIAIS_INVALIDAS',
      message: 'E-mail institucional ou senha incorretos.',
    });
  });

  it('login informa falha de conexão quando o fetch rejeita', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => { throw new Error('ECONNREFUSED'); }));

    const { login } = await import('../services/authService');

    await expect(login('demo@aluno.ufop.edu.br', 'x')).rejects.toMatchObject({
      codigo: 'FALHA_CONEXAO',
    });
  });

  it('registro retorna o usuário criado', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => respostaFake(201, {
      sucesso: true,
      mensagem: 'Usuário registrado com sucesso.',
      dados: { id: 'u2', email: 'novo@aluno.ufop.edu.br' },
    })));

    const { registrar } = await import('../services/authService');
    const resultado = await registrar('Novo', 'novo@aluno.ufop.edu.br', 'SenhaSegura123!');

    expect(resultado.usuario.email).toBe('novo@aluno.ufop.edu.br');
  });

  it('registro propaga mensagem legível em e-mail duplicado', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => respostaFake(409, {
      sucesso: false,
      erro: { codigo: 'EMAIL_JA_CADASTRADO', mensagem: 'Este e-mail já está cadastrado no sistema.' },
    })));

    const { registrar } = await import('../services/authService');

    await expect(registrar('X', 'demo@aluno.ufop.edu.br', 'y')).rejects.toMatchObject({
      codigo: 'EMAIL_JA_CADASTRADO',
      message: 'Este e-mail já está cadastrado no sistema.',
    });
  });

  it('registro não quebra quando a resposta não é JSON', async () => {
    vi.stubGlobal('fetch', vi.fn(async () => respostaFake(502, 'Bad Gateway')));

    const { registrar } = await import('../services/authService');

    await expect(registrar('X', 'x@ufop.edu.br', 'y')).rejects.toMatchObject({
      codigo: 'ERRO_REGISTRO',
    });
  });
});
