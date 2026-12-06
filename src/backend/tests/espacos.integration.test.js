'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const { criarServidorReserva } = require('../src/app');

function criarSeedEspacos() {
  return {
    espacos: [
      {
        id: 'espaco-lab-01',
        codigo: 'LAB-204',
        nome: 'Laboratório de Engenharia de Software',
        tipo: 'LABORATORIO',
        capacidade: 30,
        localizacao: 'ICEB III - Sala 204',
        predio: 'ICEB III',
        duracaoMinimaMinutos: 30,
        duracaoMaximaMinutos: 180,
        blocoMinutos: 30,
        ativo: true
      },
      {
        id: 'espaco-sala-01',
        codigo: 'SALA-101',
        nome: 'Sala de Estudo da Biblioteca',
        tipo: 'SALA_ESTUDO',
        capacidade: 12,
        localizacao: 'Biblioteca Central - Sala 101',
        predio: 'Biblioteca Central',
        duracaoMinimaMinutos: 30,
        duracaoMaximaMinutos: 120,
        blocoMinutos: 30,
        ativo: true
      },
      {
        id: 'espaco-aud-01',
        codigo: 'AUD-01',
        nome: 'Auditório Principal',
        tipo: 'AUDITORIO',
        capacidade: 120,
        localizacao: 'Prédio Central - Térreo',
        predio: 'Prédio Central',
        duracaoMinimaMinutos: 60,
        duracaoMaximaMinutos: 240,
        blocoMinutos: 60,
        ativo: true
      },
      {
        id: 'espaco-quadra-01',
        codigo: 'QUADRA-01',
        nome: 'Quadra Poliesportiva',
        tipo: 'AREA_ESPORTIVA',
        capacidade: 40,
        localizacao: 'Complexo Esportivo',
        predio: 'Complexo Esportivo',
        duracaoMinimaMinutos: 60,
        duracaoMaximaMinutos: 120,
        blocoMinutos: 60,
        ativo: true
      }
    ],
    usuarios: [],
    reservas: [],
    bloqueios: []
  };
}

async function enviarGetEspacos(porta) {
  const resposta = await fetch(`http://127.0.0.1:${porta}/api/v1/espacos`);
  const json = await resposta.json();
  return { status: resposta.status, json };
}

test('T6.3 Integração — Deve listar espaços de prova com HTTP 200', async () => {
  const { server } = criarServidorReserva(criarSeedEspacos());
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const { status, json } = await enviarGetEspacos(port);

    assert.equal(status, 200);
    assert.ok(Array.isArray(json.dados));
    assert.equal(json.sucesso, true);

    // Verifica que todos os 4 espaços estão presentes
    assert.equal(json.dados.length, 4);

    // Verifica cada espaço tem os campos esperados
    const ids = json.dados.map((e) => e.id);
    assert.ok(ids.includes('espaco-lab-01'));
    assert.ok(ids.includes('espaco-sala-01'));
    assert.ok(ids.includes('espaco-aud-01'));
    assert.ok(ids.includes('espaco-quadra-01'));

    // Verifica os campos de cada espaço
    json.dados.forEach((espaco) => {
      assert.ok(espaco.id, 'Espaço deve ter id');
      assert.ok(espaco.nome, 'Espaço deve ter nome');
      assert.ok(espaco.tipo, 'Espaço deve ter tipo');
      assert.ok(espaco.capacidade !== undefined, 'Espaço deve ter capacidade');
    });
  } finally {
    server.close();
  }
});

test('T6.3 Integração — Cada espaço tem apenas os campos id, nome, tipo, capacidade na resposta', async () => {
  const { server } = criarServidorReserva(criarSeedEspacos());
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const { status, json } = await enviarGetEspacos(port);

    assert.equal(status, 200);

    // Verifica que cada espaço tem apenas os campos esperados (id, nome, tipo, capacidade)
    // e NÃO tem campos inesperados como codigo, localizacao, etc.
    json.dados.forEach((espaco) => {
      const camposPermitidos = ['id', 'nome', 'tipo', 'capacidade'];
      const camposDoObjeto = Object.keys(espaco);
      assert.deepStrictEqual(camposDoObjeto, camposPermitidos,
        `Espaço deveria ter apenas ${camposPermitidos.join(', ')}, mas tem: ${camposDoObjeto.join(', ')}`);
    });
  } finally {
    server.close();
  }
});

test('P1.2 Integração — CRUD de espaços (POST, PUT, DELETE soft-delete) funciona corretamente', async () => {
  const { server, espacoRepository } = criarServidorReserva(criarSeedEspacos());
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // POST /api/v1/espacos
    const resCriar = await fetch(`${baseUrl}/api/v1/espacos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nome: 'Sala Inovação', tipo: 'SALA_ESTUDO', capacidade: 18 })
    });
    assert.equal(resCriar.status, 201);
    const jsonCriar = await resCriar.json();
    assert.equal(jsonCriar.sucesso, true);
    assert.equal(jsonCriar.dados.nome, 'Sala Inovação');
    const novoId = jsonCriar.dados.id;

    // PUT /api/v1/espacos/:id
    const resAtualizar = await fetch(`${baseUrl}/api/v1/espacos/${novoId}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nome: 'Sala Inovação II', tipo: 'SALA_ESTUDO', capacidade: 25 })
    });
    assert.equal(resAtualizar.status, 200);
    const jsonAtualizar = await resAtualizar.json();
    assert.equal(jsonAtualizar.dados.nome, 'Sala Inovação II');
    assert.equal(jsonAtualizar.dados.capacidade, 25);
    assert.equal(jsonAtualizar.dados.ativo, true);

    // DELETE /api/v1/espacos/:id (soft delete RN-12)
    const resDesativar = await fetch(`${baseUrl}/api/v1/espacos/${novoId}`, {
      method: 'DELETE'
    });
    assert.equal(resDesativar.status, 200);
    const espacoNoRepo = espacoRepository.buscarEspacoPorId(novoId);
    assert.equal(espacoNoRepo.ativo, false);
  } finally {
    server.close();
  }
});

test('P2.1 / T8.1 / P8.3 Integração — Rotas /cota/saldo, /bloqueios e /avisos/afectados respondem sem erros', async () => {
  const { server } = criarServidorReserva(criarSeedEspacos());
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const { gerarToken } = require('../src/utils/jwtUtil');
  const tokenAdmin = gerarToken({
    id: 'user-admin-1',
    email: 'admin@ufop.edu.br',
    perfil: 'ADMINISTRADOR'
  });

  try {
    // GET /api/v1/cota/saldo
    const resCota = await fetch(`${baseUrl}/api/v1/cota/saldo`, {
      headers: { Authorization: `Bearer ${tokenAdmin}` }
    });
    assert.equal(resCota.status, 200);
    const jsonCota = await resCota.json();
    assert.equal(jsonCota.sucesso, true);
    assert.equal(jsonCota.dados.cotaMaximaHoras, 6);

    // GET /api/v1/avisos/afectados
    const resAvisos = await fetch(`${baseUrl}/api/v1/avisos/afectados`, {
      headers: { Authorization: `Bearer ${tokenAdmin}` }
    });
    assert.equal(resAvisos.status, 200);
    const jsonAvisos = await resAvisos.json();
    assert.equal(jsonAvisos.sucesso, true);
    assert.ok(Array.isArray(jsonAvisos.dados));

    // POST, GET, PUT, DELETE /api/v1/bloqueios
    const resBloqCriar = await fetch(`${baseUrl}/api/v1/bloqueios`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenAdmin}`
      },
      body: JSON.stringify({
        espacoId: 'espaco-lab-01',
        dataInicio: '2026-12-20',
        dataFim: '2026-12-21',
        motivo: 'Manutenção elétrica'
      })
    });
    assert.equal(resBloqCriar.status, 201);
    const jsonBloqCriar = await resBloqCriar.json();
    const bloqueioId = jsonBloqCriar.dados.id;

    const resBloqPut = await fetch(`${baseUrl}/api/v1/bloqueios/${bloqueioId}`, {
      method: 'PUT',
      headers: {
        'Content-Type': 'application/json',
        Authorization: `Bearer ${tokenAdmin}`
      },
      body: JSON.stringify({ motivo: 'Manutenção prorrogada' })
    });
    assert.equal(resBloqPut.status, 200);
    const jsonBloqPut = await resBloqPut.json();
    assert.equal(jsonBloqPut.dados.motivo, 'Manutenção prorrogada');

    const resBloqDel = await fetch(`${baseUrl}/api/v1/bloqueios/${bloqueioId}`, {
      method: 'DELETE',
      headers: { Authorization: `Bearer ${tokenAdmin}` }
    });
    assert.equal(resBloqDel.status, 200);
  } finally {
    server.close();
  }
});