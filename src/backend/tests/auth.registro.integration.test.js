'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');

const { criarServidorReserva } = require('../src/app');
const { SEED_PADRAO } = require('../src/config/seed');

function criarSeedTeste() {
  return JSON.parse(JSON.stringify(SEED_PADRAO));
}

async function iniciarServidorTeste(seed) {
  const { server } = criarServidorReserva(seed);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const porta = server.address().port;
  return {
    porta,
    fechar: () => new Promise((resolve) => server.close(resolve))
  };
}

async function enviarRequisicao(porta, metodo, caminho, body = null) {
  const resposta = await fetch(`http://127.0.0.1:${porta}${caminho}`, {
    method: metodo,
    headers: { 'Content-Type': 'application/json' },
    body: body ? JSON.stringify(body) : undefined
  });
  const dados = await resposta.json();
  return { status: resposta.status, dados };
}

test('T1.1 Integração — POST /api/v1/auth/registrar cria usuário e permite login em seguida', async () => {
  const seed = criarSeedTeste();
  const { porta, fechar } = await iniciarServidorTeste(seed);

  try {
    const email = 'novo.integracao@aluno.ufop.edu.br';
    const senha = 'SenhaSegura123!';

    const registro = await enviarRequisicao(porta, 'POST', '/api/v1/auth/registrar', {
      nome: 'Novo Integração',
      email,
      senha
    });

    assert.equal(registro.status, 201);
    assert.equal(registro.dados.sucesso, true);
    assert.equal(registro.dados.dados.email, email);

    // O usuário recém-registrado deve conseguir autenticar (mesmo repositório em memória)
    const login = await enviarRequisicao(porta, 'POST', '/api/v1/auth/login', {
      email,
      senha
    });

    assert.equal(login.status, 200);
    assert.ok(login.dados.dados.token);
  } finally {
    await fechar();
  }
});

test('T1.1 Integração — POST /api/v1/auth/registrar rejeita e-mail duplicado com 409', async () => {
  const seed = criarSeedTeste();
  const { porta, fechar } = await iniciarServidorTeste(seed);

  try {
    const payload = {
      nome: 'Demo Duplicado',
      email: 'demo@aluno.ufop.edu.br',
      senha: 'SenhaSegura123!'
    };

    const res = await enviarRequisicao(porta, 'POST', '/api/v1/auth/registrar', payload);

    assert.equal(res.status, 409);
    assert.equal(res.dados.erro.codigo, 'EMAIL_JA_CADASTRADO');
    assert.ok(res.dados.erro.mensagem, 'A resposta de erro deve incluir mensagem legível');
  } finally {
    await fechar();
  }
});

test('T1.1 Integração — POST /api/v1/auth/registrar rejeita domínio externo com 403', async () => {
  const seed = criarSeedTeste();
  const { porta, fechar } = await iniciarServidorTeste(seed);

  try {
    const res = await enviarRequisicao(porta, 'POST', '/api/v1/auth/registrar', {
      nome: 'Externo',
      email: 'externo@gmail.com',
      senha: 'SenhaSegura123!'
    });

    assert.equal(res.status, 403);
    assert.equal(res.dados.erro.codigo, 'EMAIL_NAO_INSTITUCIONAL');
    assert.ok(res.dados.erro.mensagem, 'A resposta de erro deve incluir mensagem legível');
  } finally {
    await fechar();
  }
});
