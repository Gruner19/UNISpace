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

test('T6.3 Integração — Cada espaço expõe id, nome, tipo, capacidade (e ativo, #57) na resposta', async () => {
  const { server } = criarServidorReserva(criarSeedEspacos());
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  try {
    const { status, json } = await enviarGetEspacos(port);

    assert.equal(status, 200);

    // #55/#57: superconjunto do contrato T6.3 — o painel admin precisa de
    // `ativo` (e do catálogo completo) para distinguir espaços desativados.
    json.dados.forEach((espaco) => {
      for (const campo of ['id', 'nome', 'tipo', 'capacidade', 'ativo']) {
        assert.ok(campo in espaco, `Espaço deveria ter o campo "${campo}"`);
      }
    });
  } finally {
    server.close();
  }
});

test('P1.2 Integração — CRUD de espaços (POST, PUT, DELETE soft-delete) funciona corretamente', async () => {
  const { server, espacoRepository, repository } = criarServidorReserva(criarSeedEspacos());
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const { gerarToken } = require('../src/utils/jwtUtil');
  const headersAdmin = {
    'Content-Type': 'application/json',
    Authorization: `Bearer ${gerarToken({ id: 'user-admin-1', email: 'admin@ufop.edu.br', perfil: 'ADMINISTRADOR' })}`
  };

  try {
    // #55: sem perfil ADMINISTRADOR, POST /espacos é negado (403)
    const resSemPermissao = await fetch(`${baseUrl}/api/v1/espacos`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ nome: 'Sala Inovação', tipo: 'SALA_ESTUDO', capacidade: 18 })
    });
    assert.equal(resSemPermissao.status, 403);

    // POST /api/v1/espacos
    const resCriar = await fetch(`${baseUrl}/api/v1/espacos`, {
      method: 'POST',
      headers: headersAdmin,
      body: JSON.stringify({ nome: 'Sala Inovação', tipo: 'SALA_ESTUDO', capacidade: 18 })
    });
    assert.equal(resCriar.status, 201);
    const jsonCriar = await resCriar.json();
    assert.equal(jsonCriar.sucesso, true);
    assert.equal(jsonCriar.dados.nome, 'Sala Inovação');
    const novoId = jsonCriar.dados.id;

    // #55: o espaço criado via CRUD está no MESMO catálogo das reservas
    assert.ok(repository.espacos.has(novoId), 'Espaço criado deve existir no catálogo do ReservaRepository');
    assert.deepEqual(await repository.buscarEspacoPorId(novoId), await espacoRepository.buscarEspacoPorId(novoId));

    // PUT /api/v1/espacos/:id
    const resAtualizar = await fetch(`${baseUrl}/api/v1/espacos/${novoId}`, {
      method: 'PUT',
      headers: headersAdmin,
      body: JSON.stringify({ nome: 'Sala Inovação II', tipo: 'SALA_ESTUDO', capacidade: 25 })
    });
    assert.equal(resAtualizar.status, 200);
    const jsonAtualizar = await resAtualizar.json();
    assert.equal(jsonAtualizar.dados.nome, 'Sala Inovação II');
    assert.equal(jsonAtualizar.dados.capacidade, 25);
    assert.equal(jsonAtualizar.dados.ativo, true);

    // DELETE /api/v1/espacos/:id (soft delete RN-12)
    const resDesativar = await fetch(`${baseUrl}/api/v1/espacos/${novoId}`, {
      method: 'DELETE',
      headers: headersAdmin
    });
    assert.equal(resDesativar.status, 200);
    const espacoNoRepo = await espacoRepository.buscarEspacoPorId(novoId);
    assert.equal(espacoNoRepo.ativo, false);
    // #55: desativado some da disponibilidade (catálogo compartilhado)
    const dataFutura = new Date(Date.now() + 7 * 86400000).toISOString().split('T')[0];
    const resDisp = await fetch(`${baseUrl}/api/v1/espacos/disponibilidade?espacoId=${novoId}&data=${dataFutura}`);
    assert.equal(resDisp.status, 404);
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

function dataFuturaLocal(dias) {
  const d = new Date(Date.now() + dias * 86400000);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

test('#42/#44 Integração — Bloqueio sem horários cancela reservas atingidas, audita e avisa (RN-06/RN-07/RN-13)', async () => {
  const data = dataFuturaLocal(7);
  const seed = criarSeedEspacos();
  seed.usuarios = [
    { id: 'user-1', nome: 'Estudante Um', emailInstitucional: 'um@aluno.ufop.edu.br', perfil: 'ESTUDANTE', ativo: true }
  ];
  seed.reservas = [
    {
      id: 'res-bloq-1', codigoConfirmacao: 'RES-TEST1', espacoId: 'espaco-lab-01',
      usuarioId: 'user-1', data, horarioInicio: '09:00', horarioFim: '10:00',
      duracaoMinutos: 60, numeroParticipantes: 5, finalidade: 'Estudo em grupo',
      status: 'CONFIRMADA', contabilizaCota: true
    }
  ];
  const { server, repository } = criarServidorReserva(seed);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const { gerarToken } = require('../src/utils/jwtUtil');
  const tokenAdmin = gerarToken({ id: 'user-admin-1', email: 'admin@ufop.edu.br', perfil: 'ADMINISTRADOR' });
  const tokenUser = gerarToken({ id: 'user-1', email: 'um@aluno.ufop.edu.br', perfil: 'ESTUDANTE' });

  try {
    const res = await fetch(`${baseUrl}/api/v1/bloqueios`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${tokenAdmin}` },
      body: JSON.stringify({ espacoId: 'espaco-lab-01', dataInicio: data, dataFim: data, motivo: 'Manutenção' })
    });
    assert.equal(res.status, 201);
    const json = await res.json();
    // Sem horarioInicio/horarioFim no payload, default = expediente completo
    assert.equal(json.dados.horarioInicio, '07:00');
    assert.equal(json.dados.horarioFim, '22:00');
    assert.deepEqual(json.dados.reservasAfetadas, ['res-bloq-1']);

    const cancelada = await repository.buscarReservaPorId('res-bloq-1');
    assert.equal(cancelada.status, 'CANCELADA_BLOQUEIO');
    assert.equal(cancelada.contabilizaCota, false);

    // RN-13: auditoria do bloqueio e do cancelamento em cascata
    assert.ok(repository.auditoria.some((a) => a.acao === 'CRIACAO_BLOQUEIO'));
    assert.ok(repository.auditoria.some((a) => a.acao === 'CANCELAMENTO_POR_BLOQUEIO' && a.reservaId === 'res-bloq-1'));

    // RN-07: aviso ao usuário afetado
    const resAvisos = await fetch(`${baseUrl}/api/v1/avisos/afectados`, {
      headers: { Authorization: `Bearer ${tokenUser}` }
    });
    assert.equal(resAvisos.status, 200);
    const avisos = (await resAvisos.json()).dados;
    assert.ok(avisos.some((a) => a.tipo === 'RESERVA_CANCELADA_BLOQUEIO' && a.usuarioId === 'user-1'));

    // E reservar no período bloqueado retorna 409 (não 400 FORMATO_HORARIO_INVALIDO)
    const resReserva = await fetch(`${baseUrl}/api/v1/reservas`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-usuario-id': 'user-1',
        'x-usuario-email': 'um@aluno.ufop.edu.br',
        'x-usuario-perfil': 'ESTUDANTE'
      },
      body: JSON.stringify({
        espacoId: 'espaco-lab-01', data, horarioInicio: '14:00', horarioFim: '15:00',
        numeroParticipantes: 3, finalidade: 'Estudo individual orientado'
      })
    });
    assert.equal(resReserva.status, 409);
    assert.equal((await resReserva.json()).erro.codigo, 'ESPACO_BLOQUEADO_ADMIN');
  } finally {
    server.close();
  }
});

test('#58/#40 Integração — Cota conta cancelada tardia (RN-05) e GET /reservas lista só as do usuário', async () => {
  const seed = criarSeedEspacos();
  seed.reservas = [
    {
      id: 'res-cota-1', codigoConfirmacao: 'RES-COTA1', espacoId: 'espaco-lab-01', usuarioId: 'user-1',
      data: dataFuturaLocal(2), horarioInicio: '09:00', horarioFim: '10:00', duracaoMinutos: 60,
      numeroParticipantes: 3, finalidade: 'Estudo em grupo', status: 'CONFIRMADA', contabilizaCota: true
    },
    {
      id: 'res-cota-2', codigoConfirmacao: 'RES-COTA2', espacoId: 'espaco-sala-01', usuarioId: 'user-1',
      data: dataFuturaLocal(3), horarioInicio: '09:00', horarioFim: '10:00', duracaoMinutos: 60,
      numeroParticipantes: 3, finalidade: 'Estudo em grupo', status: 'CANCELADA_USUARIO', contabilizaCota: true
    },
    {
      id: 'res-cota-3', codigoConfirmacao: 'RES-COTA3', espacoId: 'espaco-lab-01', usuarioId: 'user-2',
      data: dataFuturaLocal(2), horarioInicio: '11:00', horarioFim: '12:00', duracaoMinutos: 60,
      numeroParticipantes: 3, finalidade: 'Estudo em grupo', status: 'CONFIRMADA', contabilizaCota: true
    }
  ];
  const { server } = criarServidorReserva(seed);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();
  const baseUrl = `http://127.0.0.1:${port}`;
  const { gerarToken } = require('../src/utils/jwtUtil');
  const tokenUser = gerarToken({ id: 'user-1', email: 'um@aluno.ufop.edu.br', perfil: 'ESTUDANTE' });

  try {
    const resCota = await fetch(`${baseUrl}/api/v1/cota/saldo`, {
      headers: { Authorization: `Bearer ${tokenUser}` }
    });
    assert.equal(resCota.status, 200);
    const cota = (await resCota.json()).dados;
    // 1h confirmada + 1h cancelada tardia (conta na cota, RN-05) = 2.0h usadas
    assert.equal(cota.horasUsadas, '2.0');
    assert.equal(cota.reservasAtivas, 1);

    const resReservas = await fetch(`${baseUrl}/api/v1/reservas`, {
      headers: { Authorization: `Bearer ${tokenUser}` }
    });
    assert.equal(resReservas.status, 200);
    const minhas = (await resReservas.json()).dados;
    assert.equal(minhas.length, 1);
    assert.equal(minhas[0].id, 'res-cota-1');
    assert.ok(minhas[0].espacoNome, 'GET /reservas deve trazer espacoNome para a tela Minhas Reservas');

    const resSemAuth = await fetch(`${baseUrl}/api/v1/reservas`);
    assert.equal(resSemAuth.status, 401);
  } finally {
    server.close();
  }
});