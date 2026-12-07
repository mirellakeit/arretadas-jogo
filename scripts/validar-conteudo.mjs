// scripts/validar-conteudo.mjs
// Confere se o conteúdo está consistente antes de publicar. Rode com: npm run validar
// Avisa sobre: ids repetidos, rodada inexistente, inimigo/amiga/termo/eco que não existem,
// imagem que não está em public/, efeito com nome errado e finais sem fallback.
// No fim, lista as imagens marcadas como "provisoria": true, para trocar quando a arte chegar.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const ler = (caminho) => JSON.parse(readFileSync(join(raiz, caminho), 'utf8'));
const lerPasta = (pasta) =>
  readdirSync(join(raiz, pasta)).filter((f) => f.endsWith('.json')).sort()
    .map((f) => ({ arquivo: `${pasta}/${f}`, ...ler(`${pasta}/${f}`) }))
    .filter((item) => !item.obsoleta); // arquivos antigos marcados com "obsoleta": true são ignorados

const erros = [];
const provisorias = [];
const erro = (arquivo, mensagem) => erros.push(`${arquivo}: ${mensagem}`);

const rodadas = ler('src/data/rodadas.json');
const termos = ler('src/data/termos.json');
const personagens = ler('src/data/personagens.json');
const finais = ler('src/data/finais.json');
const inimigos = lerPasta('src/data/inimigos');
const fases = lerPasta('src/data/fases');

const rodadasIds = new Set(rodadas.map((r) => r.id));
const termosIds = new Set(Object.keys(termos));
const personagensIds = new Set(personagens.map((p) => p.id));
const inimigosIds = new Set(inimigos.map((i) => i.id));
const fasesIds = new Set();
const EFEITOS = new Set(['bemEstar', 'redeApoio', 'exposicao', 'conhecimento', 'prova', 'coracoes']);
const TIPOS = new Set(['diagnostica', 'encontro', 'conversa']);
const BARRAS_DO_FINAL = new Set(['bemEstar', 'redeApoio', 'exposicao', 'conhecimento', 'amigasProximas']);

const imagemExiste = (caminho) => existsSync(join(raiz, 'public', caminho));

function checarImagem(arquivo, caminho) {
  if (caminho && !imagemExiste(caminho)) erro(arquivo, `imagem não encontrada em public/: ${caminho}`);
}

function checarCenas(arquivo, cenas = [], onde = 'cenas') {
  cenas.forEach((c, i) => {
    if (!c.imagem) erro(arquivo, `${onde}[${i}]: cena sem imagem`);
    if (!c.texto) erro(arquivo, `${onde}[${i}]: cena sem texto`);
    checarImagem(arquivo, c.imagem);
    if (c.provisoria) provisorias.push(`${arquivo} (${onde}[${i}]): ${c.nota ?? c.imagem}`);
  });
}

function checarEfeitos(arquivo, efeitos = {}, onde) {
  for (const chave of Object.keys(efeitos)) {
    if (!EFEITOS.has(chave)) erro(arquivo, `${onde}: efeito desconhecido "${chave}"`);
  }
  if (efeitos.coracoes) {
    for (const id of Object.keys(efeitos.coracoes)) {
      if (!personagensIds.has(id)) erro(arquivo, `${onde}: personagem "${id}" em coracoes não existe`);
    }
  }
}

function checarResposta(arquivo, resposta, onde, todosOsEcos) {
  if (!resposta.texto) erro(arquivo, `${onde}: resposta sem texto`);
  if (!resposta.resultado) erro(arquivo, `${onde}: resposta "${resposta.texto}" sem resultado`);
  checarEfeitos(arquivo, resposta.efeitos, onde);
  for (const item of [].concat(resposta.agenda ?? [])) {
    if (!todosOsEcos.has(item.eco)) erro(arquivo, `${onde}: agenda aponta para o eco "${item.eco}", que não existe`);
    if (item.rodada && !rodadasIds.has(item.rodada)) erro(arquivo, `${onde}: agenda com rodada "${item.rodada}" que não existe`);
  }
}

// Primeiro passo: todos os ids de fase, para checar referências cruzadas.
for (const f of fases) {
  if (fasesIds.has(f.id)) erro(f.arquivo, `id repetido: ${f.id}`);
  fasesIds.add(f.id);
}
const ecosAgendados = new Set(fases.filter((f) => f.agendada).map((f) => f.id));

for (const f of fases) {
  const arq = f.arquivo;
  if (!f.agendada && !rodadasIds.has(f.rodada)) erro(arq, `rodada "${f.rodada}" não existe em rodadas.json`);
  if (!f.agendada && typeof f.ordem !== 'number') erro(arq, 'fase sem "ordem" (número)');
  if (!TIPOS.has(f.tipo)) erro(arq, `tipo inválido: "${f.tipo}"`);
  checarImagem(arq, f.imagem);
  checarCenas(arq, f.cenas);

  if (f.tipo === 'diagnostica') {
    if (!f.estimulo) erro(arq, 'diagnóstica sem "estimulo" (a definição que vira pergunta)');
    if (!f.explicacao) erro(arq, 'diagnóstica sem "explicacao" (aparece sempre depois da resposta)');
    if (!termosIds.has(f.termoCorreto)) erro(arq, `termoCorreto "${f.termoCorreto}" não existe em termos.json`);
    for (const t of f.opcoes ?? []) if (!termosIds.has(t)) erro(arq, `opção "${t}" não existe em termos.json`);
    if (!f.opcoes?.includes(f.termoCorreto)) erro(arq, 'termoCorreto precisa estar entre as opções');
  }

  if (f.tipo === 'encontro') {
    if (!inimigosIds.has(f.inimigo)) erro(arq, `inimigo "${f.inimigo}" não existe em src/data/inimigos/`);
    if (f.dupla) {
      for (const t of f.dupla.opcoes) if (!termosIds.has(t)) erro(arq, `dupla: "${t}" não existe em termos.json`);
      if (!termosIds.has(f.dupla.correto)) erro(arq, `dupla.correto "${f.dupla.correto}" não existe`);
    }
    if (!f.respostas?.length) erro(arq, 'encontro sem respostas');
    for (const r of f.respostas ?? []) checarResposta(arq, r, 'respostas', ecosAgendados);
    for (const r of f.respostasSemPista ?? []) checarResposta(arq, r, 'respostasSemPista', ecosAgendados);
  }

  if (f.tipo === 'conversa') {
    if (!personagensIds.has(f.amiga)) erro(arq, `amiga "${f.amiga}" não existe em personagens.json`);
    if (!termosIds.has(f.termoCorreto)) erro(arq, `termoCorreto "${f.termoCorreto}" não existe em termos.json`);
    if (!f.imagem) erro(arq, 'conversa sem "imagem" (cartão da tela de resposta)');
    if (!f.fala) erro(arq, 'conversa sem "fala"');
    if (!f.pergunta?.texto) erro(arq, 'conversa sem "pergunta" (a cutscene em que a amiga fala)');
    checarImagem(arq, f.pergunta?.imagem);
    if (!f.opcoes?.some((o) => o.termo === f.termoCorreto)) erro(arq, 'termoCorreto precisa estar entre as opções');
    for (const o of f.opcoes ?? []) {
      if (!termosIds.has(o.termo)) erro(arq, `opção: termo "${o.termo}" não existe em termos.json`);
      if (!o.resposta?.texto) erro(arq, `opção "${o.termo}" sem resposta da amiga`);
      checarImagem(arq, o.resposta?.imagem);
      checarEfeitos(arq, o.efeitos, `opção "${o.termo}"`);
    }
  }
}

// Coerência do ensino: só a Rodada 1 ensina termos, e ela é obrigatória (toda jogadora passa por todas as perguntas).
// Logo, todo termo que aparece nas conversas do Round 3 (o certo e os enganadores) precisa ter sido ensinado ali.
const perguntasR1 = fases.filter((f) => f.rodada === 'round1' && f.tipo === 'diagnostica');
const ensinados = new Set(perguntasR1.map((f) => f.termoCorreto));
for (const f of fases.filter((x) => x.tipo === 'conversa')) {
  const usados = new Set([f.termoCorreto, ...(f.opcoes ?? []).map((o) => o.termo)]);
  for (const t of usados) {
    if (!ensinados.has(t)) {
      erro(f.arquivo, `o termo "${t}" aparece na conversa, mas nenhuma pergunta do Round 1 ensina ele (crie uma fase diagnóstica ou troque o termo)`);
    }
  }
}
// O Round 1 só ensina palavras que voltam depois: cada termo (certo ou nas opções) precisa aparecer no Round 3.
const voltamNoRound3 = new Set(
  fases.filter((x) => x.tipo === 'conversa').flatMap((f) => [f.termoCorreto, ...(f.opcoes ?? []).map((o) => o.termo)]),
);
for (const f of perguntasR1) {
  for (const t of new Set([f.termoCorreto, ...(f.opcoes ?? [])])) {
    if (!voltamNoRound3.has(t)) {
      erro(f.arquivo, `o termo "${t}" está no Round 1, mas não volta no Round 3 (o Round 1 só pode ter palavras que voltam depois)`);
    }
  }
}
// "Pergunta X de N" precisa bater com a quantidade real de perguntas do Round 1.
for (const f of perguntasR1) {
  const m = /Pergunta (\d+) de (\d+)/.exec(f.contexto ?? '');
  if (m && (Number(m[2]) !== perguntasR1.length || Number(m[1]) !== f.ordem)) {
    erro(f.arquivo, `contexto diz "${f.contexto}", mas são ${perguntasR1.length} perguntas e esta é a de ordem ${f.ordem}`);
  }
}

for (const i of inimigos) checarImagem(i.arquivo, i.avatar);
for (const p of personagens) checarImagem(`personagens.json (${p.id})`, p.avatar);
for (const t of Object.keys(termos)) {
  if (!termos[t].nome || !termos[t].definicao) erro('termos.json', `termo "${t}" sem nome ou definição`);
}
if (finais.filter((f) => f.padrao).length !== 1) erro('finais.json', 'precisa haver exatamente um final com "padrao": true (o final perfeito)');
for (const f of finais) {
  const onde = `finais.json (${f.id})`;
  checarImagem(onde, f.imagem);
  if (f.provisoria) provisorias.push(`${onde}: ${f.nota ?? f.imagem}`);
  if (!f.padrao) {
    const falhas = [].concat(f.falha ?? []);
    if (falhas.length === 0) erro(onde, 'final sem "falha" (um critério ou uma lista deles)');
    for (const falha of falhas) {
      if (!BARRAS_DO_FINAL.has(falha.chave)) erro(onde, `"falha" com "chave" inválida: ${falha.chave}`);
      else if (falha.minimo === undefined && falha.maximo === undefined) erro(onde, '"falha" precisa de "minimo" ou "maximo"');
    }
  }
}

if (erros.length) {
  console.error(`Encontrei ${erros.length} problema(s):\n`);
  for (const e of erros) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`Conteúdo OK: ${fases.length} fases, ${inimigos.length} inimigos, ${personagens.length} personagens, ${Object.keys(termos).length} termos, ${finais.length} finais.`);
if (provisorias.length) {
  console.log(`\nImagens provisórias (trocar quando a arte chegar):`);
  for (const p of provisorias) console.log(`  - ${p}`);
}
