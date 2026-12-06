'use strict';

const { criarServidorReserva } = require('./app');
const { config } = require('./config/env');
const { SEED_PADRAO } = require('./config/seed');
const { healthCheck, closePool } = require('./config/database');

// Determinar si usamos PostgreSQL o modo en memoria
const usarPostgres = Boolean(config.databaseUrl && config.databaseUrl.includes('postgresql://'));

async function iniciarServidor() {
  let server;

  if (usarPostgres) {
    console.log('🐘 Modo PostgreSQL activado. Conectando a la base de datos...');
    try {
      await healthCheck();
      console.log('✅ Conexión con PostgreSQL establecida correctamente.');
    } catch (error) {
      console.error('❌ Error conectando a PostgreSQL:', error.message);
      console.log('⚠️ Cayendo al modo en memoria...');
    }
  } else {
    console.log('💾 Modo en memoria activado (sin DATABASE_URL configurada).');
  }

  const { server: srv } = criarServidorReserva(SEED_PADRAO, { usarPostgres });
  server = srv;

  server.listen(config.porta, config.host, () => {
    const hostExibicao = config.host === '0.0.0.0' ? 'localhost' : config.host;

    console.log(`UNISpace API iniciada em http://${hostExibicao}:${config.porta}`);
    console.log(`Ambiente: ${config.nodeEnv}`);
    console.log(`Modo de armazenamento: ${usarPostgres ? 'PostgreSQL' : 'En memoria'}`);
    console.log(
      'Endpoints disponíveis: GET /health | GET /api/v1/espacos | GET /api/v1/espacos/disponibilidade | POST /api/v1/auth/login | POST /api/v1/auth/registrar | POST /api/v1/reservas | GET /api/v1/prioridades/atual | POST /api/v1/prioridades/calcular'
    );
  });

  function encerrar(sinal) {
    console.log(`\nRecebido ${sinal}. Encerrando o servidor...`);
    server.close(async () => {
      if (usarPostgres) {
        await closePool();
      }
      process.exit(0);
    });
  }

  process.on('SIGINT', () => encerrar('SIGINT'));
  process.on('SIGTERM', () => encerrar('SIGTERM'));
}

iniciarServidor();
