'use strict';

const { test, describe } = require('node:test');
const assert = require('node:assert/strict');
const { criarServidorReserva } = require('../src/app');
const { SEED_PADRAO } = require('../src/config/seed');

async function iniciarServidor() {
  const { server } = criarServidorReserva(SEED_PADRAO, {});
  await new Promise((resolve) => server.listen(0, resolve));
  const port = server.address().port;
  return { server, baseUrl: `http://localhost:${port}` };
}

async function loginECriarReserva(baseUrl) {
  // Login como estudante demo
  const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'demo@aluno.ufop.edu.br', senha: 'SenhaSegura123!' }),
  });
  const loginData = await loginRes.json();
  const token = loginData.dados.token;

  // Cria uma reserva
  const reservaRes = await fetch(`${baseUrl}/api/v1/reservas`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
    },
    body: JSON.stringify({
      espacoId: 'espaco-lab-01',
      data: '2026-12-13',
      horarioInicio: '10:00',
      horarioFim: '12:00',
      numeroParticipantes: 5,
      finalidade: 'Estudo em grupo para prova',
    }),
  });

  return { token, reservaRes: await reservaRes.json() };
}

async function loginAdmin(baseUrl) {
  const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: 'admin@ufop.edu.br', senha: 'AdminSeguro123!' }),
  });
  const loginData = await loginRes.json();
  return loginData.dados.token;
}

describe('T10.1 Integração — Relatório de uso', () => {
  test('Deve gerar relatório de uso com dados agregados (200)', async () => {
    const { server, baseUrl } = await iniciarServidor();
    try {
      // Cria uma reserva para ter dados
      await loginECriarReserva(baseUrl);

      // Login como admin e gera relatório
      const adminToken = await loginAdmin(baseUrl);
      const relatorioRes = await fetch(
        `${baseUrl}/api/v1/relatorios/uso?dataInicio=2026-12-01&dataFim=2026-12-31`,
        {
          headers: { 'Authorization': `Bearer ${adminToken}` },
        }
      );

      assert.equal(relatorioRes.status, 200);
      const data = await relatorioRes.json();
      assert.equal(data.sucesso, true);
      assert.ok(data.dados);
      assert.ok(data.dados.periodo);
      assert.ok(data.dados.totais);
      assert.ok(Array.isArray(data.dados.espacos));
      assert.ok(data.dados.espacos.length >= 4); // 4 espaços no seed
    } finally {
      server.close();
    }
  });

  test('Deve rejeitar acesso de estudante (403)', async () => {
    const { server, baseUrl } = await iniciarServidor();
    try {
      // Login como estudante
      const loginRes = await fetch(`${baseUrl}/api/v1/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: 'demo@aluno.ufop.edu.br', senha: 'SenhaSegura123!' }),
      });
      const loginData = await loginRes.json();
      const token = loginData.dados.token;

      const relatorioRes = await fetch(
        `${baseUrl}/api/v1/relatorios/uso?dataInicio=2026-12-01&dataFim=2026-12-31`,
        {
          headers: { 'Authorization': `Bearer ${token}` },
        }
      );

      assert.equal(relatorioRes.status, 403);
      const data = await relatorioRes.json();
      assert.equal(data.sucesso, false);
      assert.equal(data.erro.codigo, 'PERFIL_NAO_AUTORIZADO');
    } finally {
      server.close();
    }
  });

  test('Deve rejeitar período inválido (400)', async () => {
    const { server, baseUrl } = await iniciarServidor();
    try {
      const adminToken = await loginAdmin(baseUrl);
      const relatorioRes = await fetch(
        `${baseUrl}/api/v1/relatorios/uso?dataInicio=2026-12-31&dataFim=2026-12-01`,
        {
          headers: { 'Authorization': `Bearer ${adminToken}` },
        }
      );

      assert.equal(relatorioRes.status, 400);
      const data = await relatorioRes.json();
      assert.equal(data.sucesso, false);
    } finally {
      server.close();
    }
  });

  test('Deve filtrar por tipo de espaço', async () => {
    const { server, baseUrl } = await iniciarServidor();
    try {
      const adminToken = await loginAdmin(baseUrl);
      const relatorioRes = await fetch(
        `${baseUrl}/api/v1/relatorios/uso?dataInicio=2026-12-01&dataFim=2026-12-31&tipo=LABORATORIO`,
        {
          headers: { 'Authorization': `Bearer ${adminToken}` },
        }
      );

      assert.equal(relatorioRes.status, 200);
      const data = await relatorioRes.json();
      assert.equal(data.sucesso, true);
      // Deve retornar apenas laboratórios
      assert.ok(data.dados.espacos.every(e => e.tipo === 'LABORATORIO'));
    } finally {
      server.close();
    }
  });
});