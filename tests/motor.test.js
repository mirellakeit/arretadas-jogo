// tests/motor.test.js
// Testes das regras (motor.js). Rode com: npm test
// Usam um conteúdo pequeno de exemplo, para que sejam fáceis de ler.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  criarEstado, iniciarRodada, proximaFase, responderDiagnostica,
  responderFase, calcularFinal,
} from '../src/game/motor.js';
import { carregarJogo, salvarJogo } from '../src/game/salvamento.js';

function conteudoDeExemplo() {
  const fases = [
    { id: 'diag', rodada: 'r1', ordem: 1, tipo: 'diagnostica', termoCorreto: 'gaslighting', opcoes: ['gaslighting', 'sexismo'] },
    { id: 'enc', rodada: 'r2', ordem: 1, tipo: 'encontro', respostas: [{ texto: 'x', efeitos: { bemEstar: -60 }, resultado: 'r' }] },
    { id: 'enc2', rodada: 'r2', ordem: 2, tipo: 'encontro', respostas: [{ texto: 'continua', efeitos: {}, resultado: '' }] },
    { id: 'eco', rodada: 'r2', ordem: 0, agendada: true, tipo: 'encontro', respostas: [{ texto: 'y', efeitos: {}, resultado: 'e' }] },
  ];
  const personagens = [{ id: 'ana', nome: 'Ana', coracaoInicial: 50, epilogo: { alto: 'A', baixo: 'B' } }];
  return {
    rodadas: [
      { id: 'r1', visiveis: ['conhecimento'], fim: { conhecimento: 2 }, ciclo: true },
      { id: 'r2', visiveis: [] },
    ],
    fases,
    fasesPorId: Object.fromEntries(fases.map((f) => [f.id, f])),
    personagens,
    finais: [
      { id: 'a', titulo: 'A', texto: '', condicao: { bemEstar: '>50' } },
      { id: 'c', titulo: 'C', texto: '', padrao: true },
    ],
    termos: {},
  };
}

test('acertar o termo soma conhecimento e entra no diário', () => {
  const c = conteudoDeExemplo();
  const e = criarEstado(c);
  iniciarRodada(c, e);
  const f = proximaFase(c, e);
  assert.equal(f.id, 'diag');
  responderDiagnostica(c, e, f, 'gaslighting');
  assert.equal(e.conhecimento, 1);
  assert.deepEqual(e.diario, ['gaslighting']);
});

test('errar o termo tira conhecimento e a mesma fase volta', () => {
  const c = conteudoDeExemplo();
  const e = criarEstado(c);
  iniciarRodada(c, e);
  const f = proximaFase(c, e);
  responderDiagnostica(c, e, f, 'sexismo');
  assert.equal(e.conhecimento, 0);
  assert.ok(e.fila.includes('diag'));
});

test('bem-estar baixo não interrompe a fila normal de fases', () => {
  const c = conteudoDeExemplo();
  const e = criarEstado(c);
  e.conhecimento = 2;                 // encerra a rodada 1
  iniciarRodada(c, e);
  const f = proximaFase(c, e);
  assert.equal(f.id, 'enc');
  responderFase(c, e, f, f.respostas[0]);   // bem-estar cai para 0
  assert.equal(e.bemEstar, 0);
  assert.equal(proximaFase(c, e).id, 'enc2');
});

test('um eco agendado aparece quando o contador chega ao prazo', () => {
  const c = conteudoDeExemplo();
  const e = criarEstado(c);
  e.conhecimento = 2;
  iniciarRodada(c, e);
  const f = proximaFase(c, e);
  responderFase(c, e, f, { texto: 'z', efeitos: {}, resultado: '', agenda: { eco: 'eco', apos: 1 } });
  e.contador += 1;                    // simula mais uma fase respondida: o prazo chega
  assert.equal(proximaFase(c, e).id, 'eco');
});

test('o final escolhido é o primeiro cuja condição bate; senão, o padrão', () => {
  const c = conteudoDeExemplo();
  const e = criarEstado(c);
  e.bemEstar = 60;
  assert.equal(calcularFinal(c, e).final.id, 'a');
  e.bemEstar = 30;
  assert.equal(calcularFinal(c, e).final.id, 'c');
});

test('a escolha da fase dupla sobrevive a salvar e carregar', () => {
  const conteudo = {
    fasesPorId: {
      dupla: { id: 'dupla', tipo: 'encontro', dupla: { correto: 'gaslighting' } },
    },
  };

  const salvo = salvarJogo({
    estado: { bemEstar: 45 },
    fase: conteudo.fasesPorId.dupla,
    resolvida: false,
    duplaEscolhida: 'gaslighting',
  });

  const restaurado = carregarJogo(salvo, conteudo);
  assert.equal(restaurado.duplaEscolhida, 'gaslighting');
  assert.equal(restaurado.fase.id, 'dupla');
  assert.equal(restaurado.resolvida, false);
});

test('salvar sem dupla escolhida limpa o valor persistido', () => {
  const conteudo = { fasesPorId: { dupla: { id: 'dupla', tipo: 'encontro' } } };
  const salvo = salvarJogo({
    estado: { bemEstar: 45 },
    fase: conteudo.fasesPorId.dupla,
    resolvida: false,
    duplaEscolhida: null,
  });

  const restaurado = carregarJogo(salvo, conteudo);
  assert.equal(restaurado.duplaEscolhida, null);
  assert.equal(restaurado.fase.id, 'dupla');
});

test('a rodada diagnóstica não repete as fases depois de respondê-las corretamente', () => {
  const fases = [
    { id: 'g', rodada: 'round1', ordem: 1, tipo: 'diagnostica', termoCorreto: 'gaslighting' },
    { id: 'm', rodada: 'round1', ordem: 2, tipo: 'diagnostica', termoCorreto: 'mansplaining' },
  ];
  const conteudo = {
    rodadas: [{ id: 'round1', visiveis: ['conhecimento'], fim: { conhecimento: 10 }, ciclo: false }],
    fases,
    fasesPorId: Object.fromEntries(fases.map((f) => [f.id, f])),
    personagens: [],
    finais: [],
    termos: {},
  };

  const estado = criarEstado(conteudo);
  iniciarRodada(conteudo, estado);

  for (const fase of [conteudo.fasesPorId.g, conteudo.fasesPorId.m]) {
    const proxima = proximaFase(conteudo, estado);
    assert.equal(proxima.id, fase.id);
    responderDiagnostica(conteudo, estado, proxima, proxima.termoCorreto);
  }

  assert.equal(proximaFase(conteudo, estado)?.id, undefined);
});
