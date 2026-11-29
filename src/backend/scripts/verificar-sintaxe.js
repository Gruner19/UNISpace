<<<<<<< HEAD
'use strict';

const { execFileSync } = require('node:child_process');
const fs = require('node:fs');
const path = require('node:path');

const raiz = path.resolve(__dirname, '..');
const diretorios = ['src', 'tests'];
const arquivos = [];

function coletarArquivosJavaScript(diretorio) {
  for (const entrada of fs.readdirSync(diretorio, { withFileTypes: true })) {
    const caminho = path.join(diretorio, entrada.name);
    if (entrada.isDirectory()) {
      coletarArquivosJavaScript(caminho);
    } else if (entrada.name.endsWith('.js')) {
      arquivos.push(caminho);
    }
  }
}

for (const diretorio of diretorios) {
  const caminho = path.join(raiz, diretorio);
  if (fs.existsSync(caminho)) {
    coletarArquivosJavaScript(caminho);
  }
}

for (const arquivo of arquivos) {
  execFileSync(process.execPath, ['--check', arquivo], { stdio: 'inherit' });
}

console.log(`Sintaxe JavaScript validada em ${arquivos.length} arquivo(s).`);
=======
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
>>>>>>> main
