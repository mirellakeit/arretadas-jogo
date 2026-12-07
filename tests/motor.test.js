// tests/motor.test.js
// Testes das regras (motor.js). Rode com: npm test
// Usam um conteúdo pequeno de exemplo, para que sejam fáceis de ler.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  criarEstado, iniciarRodada, proximaFase, responderDiagnostica,
  responderFase, responderConversa, calcularFinal, pularDominadas, cenasDasPuladas,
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

test('errar o termo também desbloqueia o glossário, sem tirar conhecimento nem repetir a fase', () => {
  const c = conteudoDeExemplo();
  const e = criarEstado(c);
  iniciarRodada(c, e);
  const f = proximaFase(c, e);
  const { acertou } = responderDiagnostica(c, e, f, 'sexismo');
  assert.equal(acertou, false);
  assert.equal(e.conhecimento, 0);
  assert.deepEqual(e.diario, ['gaslighting']);
  assert.ok(!e.fila.includes('diag'));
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

test('o final segue a barra mais longe do ideal; sem falhas, vale o padrão', () => {
  const c = conteudoDeExemplo();
  c.finais = [
    { id: 'be', titulo: 'BE', texto: '', falha: { chave: 'bemEstar', minimo: 60 } },
    { id: 'ra', titulo: 'RA', texto: '', falha: { chave: 'redeApoio', minimo: 70 } },
    { id: 'ex', titulo: 'EX', texto: '', falha: { chave: 'exposicao', maximo: 30 } },
    { id: 'ok', titulo: 'OK', texto: '', padrao: true },
  ];
  const e = criarEstado(c);
  e.bemEstar = 70; e.redeApoio = 80; e.exposicao = 10;
  assert.equal(calcularFinal(c, e).final.id, 'ok');
  e.bemEstar = 50;                       // falta 10
  assert.equal(calcularFinal(c, e).final.id, 'be');
  e.exposicao = 60;                      // falta 30: a pior
  assert.equal(calcularFinal(c, e).final.id, 'ex');
  e.redeApoio = 10;                      // falta 60: agora é a pior
  assert.equal(calcularFinal(c, e).final.id, 'ra');
});

test('o coração das amigas conta: perfeito exige pelo menos duas amigas com coração alto', () => {
  const c = conteudoDeExemplo();
  c.personagens = ['a', 'b', 'c'].map((id) => ({ id, nome: id, coracaoInicial: 30, epilogo: { alto: 'A', baixo: 'B' } }));
  c.finais = [
    { id: 'ra', titulo: 'RA', texto: '', falha: [{ chave: 'redeApoio', minimo: 70 }, { chave: 'amigasProximas', minimo: 2, peso: 8 }] },
    { id: 'ok', titulo: 'OK', texto: '', padrao: true },
  ];
  const e = criarEstado(c);
  e.redeApoio = 80;                          // as barras estão boas
  assert.equal(calcularFinal(c, e).final.id, 'ra');   // 0 amigas com coração alto
  e.coracoes.a = 70;
  assert.equal(calcularFinal(c, e).final.id, 'ra');   // 1 amiga ainda não basta
  e.coracoes.b = 50;                         // 50 já conta como alto
  assert.equal(calcularFinal(c, e).final.id, 'ok');   // 2 amigas: perfeito
});

test('responder a conversa muda o coração da amiga e só o acerto desbloqueia o termo', () => {
  const c = conteudoDeExemplo();
  const e = criarEstado(c);
  const fase = { id: 'conv', amiga: 'ana', termoCorreto: 'masculinismo' };
  const certo = { termo: 'masculinismo', coracao: 40, resposta: { texto: 'isso' } };
  const errado = { termo: 'patriarcado', coracao: -15, resposta: { texto: 'não' } };

  const r1 = responderConversa(c, e, fase, certo);
  assert.equal(r1.acertou, true);
  assert.equal(r1.fim, true);
  assert.equal(e.coracoes.ana, 90);
  assert.deepEqual(e.diario, ['masculinismo']);

  const e2 = criarEstado(c);
  const r2 = responderConversa(c, e2, fase, errado);
  assert.equal(r2.acertou, false);
  assert.deepEqual(e2.diario, []);
});

test('na conversa o primeiro erro custa metade e permite tentar de novo', () => {
  const c = conteudoDeExemplo();
  const fase = { id: 'conv', amiga: 'ana', termoCorreto: 'masculinismo' };
  const certo = { termo: 'masculinismo', coracao: 40, resposta: { texto: 'isso' } };
  const err1 = { termo: 'patriarcado', coracao: -15, resposta: { texto: 'não' } };
  const err2 = { termo: 'sexismo', coracao: -15, resposta: { texto: 'não' } };

  // erra uma vez e acerta na segunda: 50 - 7 + 30
  const e = criarEstado(c);
  const r1 = responderConversa(c, e, fase, err1);
  assert.equal(r1.fim, false);
  assert.equal(e.coracoes.ana, 43);
  assert.deepEqual(r1.errados, ['patriarcado']);
  const r2 = responderConversa(c, e, fase, certo);
  assert.equal(r2.fim, true);
  assert.equal(e.coracoes.ana, 73);
  assert.deepEqual(e.diario, ['masculinismo']);

  // erra duas vezes: a conversa termina e o segundo erro custa o valor cheio
  const f = criarEstado(c);
  responderConversa(c, f, fase, err1);
  const r3 = responderConversa(c, f, fase, err2);
  assert.equal(r3.fim, true);
  assert.equal(f.coracoes.ana, 28);
  assert.deepEqual(f.diario, []);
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

test('uma resposta pode agendar vários ecos, e um eco de rodada só aparece nela', () => {
  const fases = [
    { id: 'a', rodada: 'r1', ordem: 1, tipo: 'encontro', respostas: [] },
    { id: 'b', rodada: 'r1', ordem: 2, tipo: 'encontro', respostas: [] },
    { id: 'c', rodada: 'r2', ordem: 1, tipo: 'encontro', respostas: [] },
    { id: 'd', rodada: 'r2', ordem: 2, tipo: 'encontro', respostas: [] },
    { id: 'eco-r1', rodada: 'r1', agendada: true, tipo: 'encontro', respostas: [] },
    { id: 'eco-r2', rodada: 'r2', agendada: true, tipo: 'encontro', respostas: [] },
  ];
  const c = {
    rodadas: [{ id: 'r1' }, { id: 'r2' }],
    fases,
    fasesPorId: Object.fromEntries(fases.map((f) => [f.id, f])),
    personagens: [],
    finais: [],
    termos: {},
  };
  const e = criarEstado(c);
  iniciarRodada(c, e);
  const a = proximaFase(c, e);
  responderFase(c, e, a, {
    texto: 'x', efeitos: {}, resultado: '',
    agenda: [{ eco: 'eco-r1', apos: 1 }, { eco: 'eco-r2', rodada: 'r2', aposNaRodada: 1 }],
  });
  assert.equal(e.agenda.length, 2);
  assert.equal(proximaFase(c, e).id, 'b');          // ainda não venceu o eco da rodada 1
  responderFase(c, e, c.fasesPorId.b, { texto: 'y', efeitos: {}, resultado: '' });
  assert.equal(proximaFase(c, e).id, 'eco-r1');     // venceu: 1 fase depois da escolha
  responderFase(c, e, c.fasesPorId['eco-r1'], { texto: 'z', efeitos: {}, resultado: '' });
  assert.equal(proximaFase(c, e).id, 'c');          // rodada 2 começa; o eco dela ainda espera 1 fase
  responderFase(c, e, c.fasesPorId.c, { texto: 'w', efeitos: {}, resultado: '' });
  assert.equal(proximaFase(c, e).id, 'eco-r2');
});

test('rejogar: pergunta já acertada sai da fila, conta como aprendida e mantém as cenas', () => {
  const c = conteudoDeExemplo();
  c.fasesPorId.diag.cenas = [{ imagem: '/x.webp', texto: 'abertura' }];
  const e = criarEstado(c);
  iniciarRodada(c, e);
  const puladas = pularDominadas(c, e, ['diag']);
  assert.deepEqual(puladas, ['diag']);
  assert.equal(e.conhecimento, 1);
  assert.ok(e.diario.includes('gaslighting'));
  assert.deepEqual(e.fila, []);
  assert.equal(cenasDasPuladas(c, e).length, 1);
});

test('rejogar: sem acertos anteriores nada é pulado', () => {
  const c = conteudoDeExemplo();
  const e = criarEstado(c);
  iniciarRodada(c, e);
  assert.deepEqual(pularDominadas(c, e, []), []);
  assert.equal(e.conhecimento, 0);
  assert.deepEqual(e.fila, ['diag']);
});
