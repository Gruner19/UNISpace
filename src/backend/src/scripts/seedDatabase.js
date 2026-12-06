'use strict';

/**
 * Script para poblar la base de datos PostgreSQL con datos iniciales (SEED).
 * Ejecutar: node src/scripts/seedDatabase.js
 */

require('dotenv').config({ path: require('path').resolve(__dirname, '..', '..', '.env') });

const { randomUUID } = require('node:crypto');
const { gerarHashSenha } = require('../utils/senhaUtil');
const { withTransaction, query, closePool } = require('../config/database');

// UUIDs determinísticos pregenerados (usando randomUUID una vez y guardándolos)
const CURSO_IDS = {
  'curso-bcc': 'a1b2c3d4-e5f6-7890-abcd-ef1234567890',
  'curso-ec': 'b2c3d4e5-f6a7-8901-bcde-f23456789012',
  'curso-si': 'c3d4e5f6-a7b8-9012-cdef-345678901234',
};

const ESPACO_IDS = {
  'espaco-lab-01': 'd4e5f6a7-b8c9-0123-defa-456789012345',
  'espaco-sala-01': 'e5f6a7b8-c9d0-1234-efab-567890123456',
  'espaco-aud-01': 'f6a7b8c9-d0e1-2345-fabc-678901234567',
  'espaco-quadra-01': 'a7b8c9d0-e1f2-3456-abcd-789012345678',
};

const USUARIO_IDS = {
  'user-demo-1': 'b8c9d0e1-f2a3-4567-bcde-890123456789',
  'user-admin-1': 'c9d0e1f2-a3b4-5678-cdef-901234567890',
};

const SEED_CURSOS = [
  {
    id: CURSO_IDS['curso-bcc'],
    codigo: 'BCC',
    nome: 'Ciência da Computação',
    faculdade: 'ICEB',
  },
  {
    id: CURSO_IDS['curso-ec'],
    codigo: 'ENG-COMP',
    nome: 'Engenharia de Computação',
    faculdade: 'ICEA',
  },
  {
    id: CURSO_IDS['curso-si'],
    codigo: 'SI',
    nome: 'Sistemas de Informação',
    faculdade: 'ICEA',
  },
];

const SEED_ESPACOS = [
  {
    id: ESPACO_IDS['espaco-lab-01'],
    codigo: 'LAB-204',
    nome: 'Laboratório de Engenharia de Software',
    tipo: 'LABORATORIO',
    capacidade: 30,
    localizacao: 'ICEB III - Sala 204',
    predio: 'ICEB III',
    duracaoMinimaMinutos: 30,
    duracaoMaximaMinutos: 180,
    blocoMinutos: 30,
    horarioNobreInicio: '18:00',
    horarioNobreFim: '22:00',
    ativo: true,
  },
  {
    id: ESPACO_IDS['espaco-sala-01'],
    codigo: 'SALA-101',
    nome: 'Sala de Estudo da Biblioteca',
    tipo: 'SALA_ESTUDO',
    capacidade: 12,
    localizacao: 'Biblioteca Central - Sala 101',
    predio: 'Biblioteca Central',
    duracaoMinimaMinutos: 30,
    duracaoMaximaMinutos: 120,
    blocoMinutos: 30,
    ativo: true,
  },
  {
    id: ESPACO_IDS['espaco-aud-01'],
    codigo: 'AUD-01',
    nome: 'Auditório Principal',
    tipo: 'AUDITORIO',
    capacidade: 120,
    localizacao: 'Prédio Central - Térreo',
    predio: 'Prédio Central',
    duracaoMinimaMinutos: 60,
    duracaoMaximaMinutos: 240,
    blocoMinutos: 60,
    ativo: true,
  },
  {
    id: ESPACO_IDS['espaco-quadra-01'],
    codigo: 'QUADRA-01',
    nome: 'Quadra Poliesportiva',
    tipo: 'AREA_ESPORTIVA',
    capacidade: 40,
    localizacao: 'Complexo Esportivo',
    predio: 'Complexo Esportivo',
    duracaoMinimaMinutos: 60,
    duracaoMaximaMinutos: 120,
    blocoMinutos: 60,
    ativo: true,
  },
];

const SEED_USUARIOS = [
  {
    id: USUARIO_IDS['user-demo-1'],
    nome: 'Estudante Demonstração',
    emailInstitucional: 'demo@aluno.ufop.edu.br',
    senhaHash: gerarHashSenha('SenhaSegura123!'),
    perfil: 'ESTUDANTE',
    cotaSemanalHoras: 6.0,
    noShowsUltimos30Dias: 0,
    suspensoAte: null,
    ativo: true,
    cursoId: CURSO_IDS['curso-bcc'],
  },
  {
    id: USUARIO_IDS['user-admin-1'],
    nome: 'Administrador UNISpace',
    emailInstitucional: 'admin@ufop.edu.br',
    senhaHash: gerarHashSenha('AdminSeguro123!'),
    perfil: 'ADMINISTRADOR',
    cotaSemanalHoras: 6.0,
    noShowsUltimos30Dias: 0,
    suspensoAte: null,
    ativo: true,
    cursoId: null,
  },
];

async function seedDatabase() {
  console.log('🌱 Iniciando seed de la base de datos PostgreSQL...');

  try {
    // 1. Insertar cursos
    console.log('  📚 Insertando cursos...');
    for (const curso of SEED_CURSOS) {
      await query(
        `INSERT INTO cursos (id, codigo, nome, faculdade) VALUES ($1, $2, $3, $4)
         ON CONFLICT (id) DO NOTHING`,
        [curso.id, curso.codigo, curso.nome, curso.faculdade]
      );
    }

    // 2. Insertar espacios
    console.log('  🏢 Insertando espacios...');
    for (const espaco of SEED_ESPACOS) {
      await query(
        `INSERT INTO espacos (id, codigo, nome, tipo, capacidade, localizacao, predio,
                duracao_minima_minutos, duracao_maxima_minutos, bloco_minutos,
                horario_nobre_inicio, horario_nobre_fim, ativo)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
         ON CONFLICT (id) DO NOTHING`,
        [
          espaco.id,
          espaco.codigo,
          espaco.nome,
          espaco.tipo,
          espaco.capacidade,
          espaco.localizacao,
          espaco.predio,
          espaco.duracaoMinimaMinutos,
          espaco.duracaoMaximaMinutos,
          espaco.blocoMinutos,
          espaco.horarioNobreInicio || null,
          espaco.horarioNobreFim || null,
          espaco.ativo,
        ]
      );
    }

    // 3. Insertar usuarios
    console.log('  👥 Insertando usuarios...');
    for (const usuario of SEED_USUARIOS) {
      await query(
        `INSERT INTO usuarios (id, nome, email_institucional, senha_hash, perfil,
                cota_semanal_horas, no_shows_ultimos_30_dias, suspenso_ate, ativo, curso_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         ON CONFLICT (id) DO NOTHING`,
        [
          usuario.id,
          usuario.nome,
          usuario.emailInstitucional,
          usuario.senhaHash,
          usuario.perfil,
          usuario.cotaSemanalHoras,
          usuario.noShowsUltimos30Dias,
          usuario.suspensoAte,
          usuario.ativo,
          usuario.cursoId,
        ]
      );
    }

    console.log('✅ Seed completado con éxito!');
    console.log(`   - ${SEED_CURSOS.length} cursos`);
    console.log(`   - ${SEED_ESPACOS.length} espacios`);
    console.log(`   - ${SEED_USUARIOS.length} usuarios`);

    // Print the UUID mapping for reference
    console.log('\n📋 Mapeo de IDs para referencia:');
    console.log('  Cursos:', CURSO_IDS);
    console.log('  Espacios:', ESPACO_IDS);
    console.log('  Usuarios:', USUARIO_IDS);

  } catch (error) {
    console.error('❌ Error durante el seed:', error.message);
    throw error;
  } finally {
    await closePool();
  }
}

// Ejecutar si se llama directamente
if (require.main === module) {
  seedDatabase()
    .then(() => process.exit(0))
    .catch(() => process.exit(1));
}

module.exports = { seedDatabase, CURSO_IDS, ESPACO_IDS, USUARIO_IDS };