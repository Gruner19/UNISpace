'use strict';

/**
 * T6.4 — Testes de concorrência (HU-03, HU-04 · RN-01, RN-02, RN-10 · CU T6).
 *
 * Simula requisições simultâneas contra o servidor HTTP real para garantir que
 * a serialização transacional por espaço (equivalente a SELECT ... FOR UPDATE)
 * impede a confirmação de duas reservas sobrepostas e que falhas/rollbacks não
 * deixam a trava presa nem estado parcial.
 */

const test = require('node:test');
const assert = require('node:assert/strict');
const { criarServidorReserva } = require('../src/app');

function criarSeedPadrao() {
  return {
    espacos: [
      {
        id: 'espaco-lab-01',
        codigo: 'LAB-204',
        nome: 'Laboratório de Engenharia de Software',
        tipo: 'LABORATORIO',
        capacidade: 30,
        localizacao: 'ICEB III - Sala 204',
        ativo: true
      },
      {
        id: 'espaco-sala-01',
        codigo: 'SALA-101',
        nome: 'Sala de Estudos 101',
        tipo: 'SALA_ESTUDO',
        capacidade: 12,
        localizacao: 'Biblioteca Central',
        ativo: true
      },
      {
        id: 'espaco-aud-01',
        codigo: 'AUD-01',
        nome: 'Auditório Principal',
        tipo: 'AUDITORIO',
        capacidade: 200,
        localizacao: 'Bloco A',
        ativo: true
      },
      {
        id: 'espaco-quadra-01',
        codigo: 'QUADRA-01',
        nome: 'Quadra Poliesportiva',
        tipo: 'AREA_ESPORTIVA',
        capacidade: 60,
        localizacao: 'Complexo Esportivo',
        ativo: true
      }
    ],
    usuarios: [],
    bloqueios: []
  };
}

function usuario(indice) {
  return {
    id: `user-concorrente-${indice}`,
    email: `concorrente${indice}@aluno.ufop.edu.br`
  };
}

function payloadReserva(overrides = {}) {
  return {
    espacoId: 'espaco-lab-01',
    data: '2027-04-14',
    horarioInicio: '10:00',
    horarioFim: '11:00',
    numeroParticipantes: 10,
    finalidade: 'Teste de concorrência do T6.4',
    ...overrides
  };
}

async function iniciarServidor(dadosSeed = criarSeedPadrao()) {
  const { server, repository } = criarServidorReserva(dadosSeed);
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address();

  return {
    repository,
    porta: port,
    async encerrar() {
      await new Promise((resolve) => server.close(resolve));
    }
  };
}

async function enviarReserva(porta, body, quem) {
  const resposta = await fetch(`http://127.0.0.1:${porta}/api/v1/reservas`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'x-usuario-id': quem.id,
      'x-usuario-email': quem.email
    },
    body: JSON.stringify(body)
  });
  return { status: resposta.status, json: await resposta.json() };
}

test('T6.4 — Duas requisições simultâneas para o mesmo horário: apenas uma confirma (RN-01/RN-10)', async () => {
  const { porta, repository, encerrar } = await iniciarServidor();

  try {
    const payload = payloadReserva();

    const [resp1, resp2] = await Promise.all([
      enviarReserva(porta, payload, usuario(1)),
      enviarReserva(porta, payload, usuario(2))
    ]);

    const respostas = [resp1, resp2];
    const sucessos = respostas.filter((r) => r.status === 201);
    const conflitos = respostas.filter((r) => r.status === 409);

    assert.equal(sucessos.length, 1, 'Exatamente uma requisição deve ser confirmada');
    assert.equal(conflitos.length, 1, 'A outra requisição deve receber conflito');
    assert.equal(conflitos[0].json.erro.codigo, 'CONFLITO_HORARIO_RESERVA');

    assert.equal(repository.reservas.size, 1);
    assert.equal(repository.auditoria.length, 1);
    assert.equal(repository.auditoria[0].acao, 'CRIACAO_RESERVA');
  } finally {
    await encerrar();
  }
});

test('T6.4 — Rajada de 8 requisições simultâneas no mesmo slot confirma somente a primeira', async () => {
  const { porta, repository, encerrar } = await iniciarServidor();

  try {
    const payload = payloadReserva({ horarioInicio: '14:00', horarioFim: '15:00' });

    const respostas = await Promise.all(
      Array.from({ length: 8 }, (_, i) => enviarReserva(porta, payload, usuario(i + 1)))
    );

    const sucessos = respostas.filter((r) => r.status === 201);
    const conflitos = respostas.filter((r) => r.status === 409);

    assert.equal(sucessos.length, 1);
    assert.equal(conflitos.length, 7);
    assert.ok(
      conflitos.every((r) => r.json.erro.codigo === 'CONFLITO_HORARIO_RESERVA'),
      'Todas as requisições perdedoras devem retornar CONFLITO_HORARIO_RESERVA'
    );

    assert.equal(repository.reservas.size, 1);
    assert.equal(repository.auditoria.length, 1);
  } finally {
    await encerrar();
  }
});

test('T6.4 — Intervalos diferentes porém sobrepostos: somente um é confirmado', async () => {
  const { porta, repository, encerrar } = await iniciarServidor();

  try {
    // Todos os intervalos contêm o instante 10:45, portanto são conflitantes entre si.
    const intervalos = [
      ['10:00', '11:00'],
      ['10:15', '11:15'],
      ['10:30', '11:30'],
      ['10:45', '11:45'],
      ['10:00', '12:00']
    ];

    const respostas = await Promise.all(
      intervalos.map(([inicio, fim], i) =>
        enviarReserva(
          porta,
          payloadReserva({ horarioInicio: inicio, horarioFim: fim }),
          usuario(i + 1)
        )
      )
    );

    const sucessos = respostas.filter((r) => r.status === 201);
    const conflitos = respostas.filter((r) => r.status === 409);

    assert.equal(sucessos.length, 1);
    assert.equal(conflitos.length, intervalos.length - 1);
    assert.equal(repository.reservas.size, 1);
  } finally {
    await encerrar();
  }
});

test('T6.4 — Requisições simultâneas em espaços diferentes são confirmadas em paralelo', async () => {
  const { porta, repository, encerrar } = await iniciarServidor();

  try {
    const pedidos = [
      ['espaco-lab-01', usuario(1)],
      ['espaco-sala-01', usuario(2)],
      ['espaco-aud-01', usuario(3)],
      ['espaco-quadra-01', usuario(4)]
    ];

    const respostas = await Promise.all(
      pedidos.map(([espacoId, quem]) =>
        enviarReserva(
          porta,
          payloadReserva({ espacoId, horarioInicio: '16:00', horarioFim: '17:00' }),
          quem
        )
      )
    );

    assert.deepEqual(
      respostas.map((r) => r.status),
      [201, 201, 201, 201],
      'A serialização é por espaço; espaços distintos não devem se bloquear'
    );
    assert.equal(repository.reservas.size, 4);
  } finally {
    await encerrar();
  }
});

test('T6.4 — Mesmo usuário em requisições simultâneas respeita o limite de 5 reservas ativas (RN-03)', async () => {
  const { porta, repository, encerrar } = await iniciarServidor();

  try {
    const quem = usuario(1);

    const horarios = [
      ['08:00', '08:30'],
      ['08:30', '09:00'],
      ['09:00', '09:30'],
      ['09:30', '10:00'],
      ['10:00', '10:30'],
      ['10:30', '11:00'],
      ['11:00', '11:30']
    ];

    const respostas = await Promise.all(
      horarios.map(([inicio, fim]) =>
        enviarReserva(
          porta,
          payloadReserva({ horarioInicio: inicio, horarioFim: fim }),
          quem
        )
      )
    );

    const sucessos = respostas.filter((r) => r.status === 201);
    const excedidos = respostas.filter((r) => r.status === 422);

    assert.equal(sucessos.length, 5, 'A cota de reservas ativas deve valer sob concorrência');
    assert.equal(excedidos.length, 2);
    assert.ok(
      excedidos.every((r) => r.json.erro.codigo === 'LIMITE_RESERVAS_ATIVAS_EXCEDIDO')
    );
    assert.equal(repository.reservas.size, 5);
  } finally {
    await encerrar();
  }
});

test('T6.4 — Falha de validação concorrente não trava o espaço nem deixa estado parcial', async () => {
  const { porta, repository, encerrar } = await iniciarServidor();

  try {
    const pedidoInvalido = payloadReserva({
      horarioInicio: '09:00',
      horarioFim: '10:00',
      numeroParticipantes: 999
    });
    const pedidoValido = payloadReserva({
      horarioInicio: '09:00',
      horarioFim: '10:00'
    });

    const [respInvalida, respValida] = await Promise.all([
      enviarReserva(porta, pedidoInvalido, usuario(1)),
      enviarReserva(porta, pedidoValido, usuario(2))
    ]);

    assert.equal(respInvalida.status, 422);
    assert.equal(respInvalida.json.erro.codigo, 'CAPACIDADE_EXCEDIDA');
    assert.equal(respValida.status, 201);

    assert.equal(repository.reservas.size, 1);
    assert.equal(repository.auditoria.length, 1);
  } finally {
    await encerrar();
  }
});

test('T6.4 — Após a disputa, a trava é liberada para um novo horário não conflitante', async () => {
  const { porta, repository, encerrar } = await iniciarServidor();

  try {
    const payload = payloadReserva({ horarioInicio: '10:00', horarioFim: '11:00' });

    const respostas = await Promise.all([
      enviarReserva(porta, payload, usuario(1)),
      enviarReserva(porta, payload, usuario(2))
    ]);
    assert.equal(respostas.filter((r) => r.status === 201).length, 1);

    const posterior = await enviarReserva(
      porta,
      payloadReserva({ horarioInicio: '11:00', horarioFim: '12:00' }),
      usuario(3)
    );

    assert.equal(posterior.status, 201, 'O lock deve ser liberado após a transação');
    assert.equal(repository.reservas.size, 2);
  } finally {
    await encerrar();
  }
});
