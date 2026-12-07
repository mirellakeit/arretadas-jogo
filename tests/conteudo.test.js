// tests/conteudo.test.js
// Roda o validador no conteúdo de verdade (src/data). Pega, por exemplo, um termo do Round 3
// que nenhuma pergunta do Round 1 ensina, imagens que sumiram e referências quebradas.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

test('o conteúdo do jogo passa no validador (inclui: todo termo do Round 3 é ensinado no Round 1)', () => {
  const script = fileURLToPath(new URL('../scripts/validar-conteudo.mjs', import.meta.url));
  const r = spawnSync(process.execPath, [script], { encoding: 'utf8' });
  assert.equal(r.status, 0, r.stderr || r.stdout);
});
