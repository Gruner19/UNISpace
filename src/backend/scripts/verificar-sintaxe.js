#!/usr/bin/env node
/**
 * verificar-sintaxe.js
 * Verifica a sintaxe de todos os arquivos .js do backend.
 * Script ejecutado por `npm run build`.
 */

const { execSync } = require('child_process');
const path = require('path');
const fs = require('fs');

function verificarSintaxe(arquivo) {
  try {
    require('vm').createScript(fs.readFileSync(arquivo, 'utf8'), {
      filename: arquivo,
    });
    console.log(`✓ ${arquivo}`);
    return true;
  } catch (erro) {
    console.error(`✗ ${arquivo}`);
    console.error(`  Erro: ${erro.message}`);
    return false;
  }
}

const srcDir = path.join(__dirname, '..', 'src');
let erros = 0;

console.log('Verificando sintaxe do backend...\n');

for (const file of fs.readdirSync(srcDir).flatMap(dir => {
  const fullPath = path.join(srcDir, dir);
  if (fs.statSync(fullPath).isDirectory()) {
    return fs.readdirSync(fullPath).map(f => path.join(fullPath, f)).filter(f => f.endsWith('.js') || f.endsWith('.mjs'));
  }
  return [];
})) {
  if (!verificarSintaxe(file)) erros++;
}

if (erros > 0) {
  console.error(`\nBuild falhou: ${erros} erro(s) de sintaxe.`);
  process.exit(1);
}

console.log('\n✓ Sintaxe OK - Build passou.');
process.exit(0);