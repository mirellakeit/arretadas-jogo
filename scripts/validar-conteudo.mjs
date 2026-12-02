// scripts/validar-conteudo.mjs
// Confere se o conteúdo está consistente antes de publicar. Rode com: npm run validar
// Avisa sobre: ids repetidos, rodada inexistente, inimigo/amiga/termo/eco que não existem,
// imagem que não está em public/, efeito com nome errado e finais sem fallback.
import { readFileSync, readdirSync, existsSync } from 'node:fs';
import { join, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const raiz = join(dirname(fileURLToPath(import.meta.url)), '..');
const ler = (caminho) => JSON.parse(readFileSync(join(raiz, caminho), 'utf8'));
const lerPasta = (pasta) =>
  readdirSync(join(raiz, pasta)).filter((f) => f.endsWith('.json')).sort()
    .map((f) => ({ arquivo: `${pasta}/${f}`, ...ler(`${pasta}/${f}`) }));

const erros = [];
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
const TIPOS_CONVERSA = new Set(['ouvir', 'dar_nome', 'agir_junto']);

const imagemExiste = (caminho) => existsSync(join(raiz, 'public', caminho));

function checarImagem(arquivo, caminho) {
  if (caminho && !imagemExiste(caminho)) erro(arquivo, `imagem não encontrada em public/: ${caminho}`);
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
  if (resposta.agenda && !todosOsEcos.has(resposta.agenda.eco)) {
    erro(arquivo, `${onde}: agenda aponta para o eco "${resposta.agenda.eco}", que não existe`);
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

  if (f.tipo === 'diagnostica') {
    if (f.inimigo && !inimigosIds.has(f.inimigo)) erro(arq, `inimigo "${f.inimigo}" não existe em src/data/inimigos/`);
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
    for (const o of f.opcoes ?? []) {
      if (!TIPOS_CONVERSA.has(o.tipo)) erro(arq, `tipo de opção inválido: "${o.tipo}"`);
      if (o.tipo === 'dar_nome' && !termosIds.has(o.termo)) erro(arq, `opção "${o.texto}": termo "${o.termo}" não existe`);
      if (!o.resultado && !o.resultadoErro) erro(arq, `opção "${o.texto}" sem resultado`);
      checarEfeitos(arq, o.efeitos, `opção "${o.texto}"`);
    }
  }
}

for (const i of inimigos) checarImagem(i.arquivo, i.avatar);
for (const p of personagens) checarImagem(`personagens.json (${p.id})`, p.avatar);
for (const t of Object.keys(termos)) {
  if (!termos[t].nome || !termos[t].definicao) erro('termos.json', `termo "${t}" sem nome ou definição`);
}
if (!finais.some((f) => f.padrao)) erro('finais.json', 'nenhum final com "padrao": true (fallback)');

if (erros.length) {
  console.error(`Encontrei ${erros.length} problema(s):\n`);
  for (const e of erros) console.error(`  - ${e}`);
  process.exit(1);
}
console.log(`Conteúdo OK: ${fases.length} fases, ${inimigos.length} inimigos, ${personagens.length} personagens, ${Object.keys(termos).length} termos.`);
