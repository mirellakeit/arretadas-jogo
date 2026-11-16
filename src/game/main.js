// src/game/main.js
// TELA DO JOGO: desenha a cena, as barras e o diário, e chama o motor quando a jogadora escolhe.
// Se quiser mudar o que aparece na tela, mexa aqui. Se quiser mudar as regras, veja motor.js.
import { conteudo } from './conteudo.js';
import {
  criarEstado, iniciarRodada, proximaFase, rodadaAtual,
  responderDiagnostica, respostasDaFase, responderFase,
  responderConversa, podeEscolher, calcularFinal,
} from './motor.js';
import { salvarJogo, carregarJogo } from './salvamento.js';

const CHAVE_SAVE = 'prototipo-misoginia-v1';
const ROTULOS_BARRAS = {
  conhecimento: 'Conhecimento',
  bemEstar: 'Bem-estar',
  redeApoio: 'Rede de apoio',
  exposicao: 'Exposição',
};
const ROTULOS_TIPO_CONVERSA = { ouvir: 'Ouvir', dar_nome: 'Dar nome', agir_junto: 'Agir junto' };

const $ = (id) => document.getElementById(id);
const cena = $('cena');
const barras = $('barras');
const diario = $('diario');

let estado = null;        // estado do jogo (ver motor.js)
let fase = null;          // fase que está na tela
let resolvida = false;    // true quando a jogadora já respondeu a fase atual
let duplaEscolhida = null;

// ---------- ajudantes de tela ----------
function criar(tag, attrs = {}, texto = null, filhos = []) {
  const no = document.createElement(tag);
  for (const [chave, valor] of Object.entries(attrs)) no.setAttribute(chave, valor);
  if (texto !== null) no.textContent = texto;
  no.append(...filhos);
  return no;
}

function botao(texto, aoClicar, desabilitado = false) {
  const b = criar('button', { type: 'button', class: 'opcao' }, texto);
  b.disabled = desabilitado;
  b.addEventListener('click', aoClicar);
  return b;
}

const nomeDoTermo = (id) => conteudo.termos[id]?.nome ?? id;

// ---------- salvar e carregar (progresso fica no aparelho) ----------
function salvar() {
  try {
    localStorage.setItem(CHAVE_SAVE, salvarJogo({ estado, fase, resolvida, duplaEscolhida }));
  } catch {
    // Se o navegador bloquear storage, o progresso não é salvo, mas o jogo segue.
  }
}

function carregar() {
  const { estado: estadoCarregado, fase: faseCarregada, resolvida: resolvidaCarregada, duplaEscolhida: duplaEscolhidaCarregada } =
    carregarJogo(localStorage.getItem(CHAVE_SAVE), conteudo);

  if (!estadoCarregado) return false;
  estado = estadoCarregado;
  fase = faseCarregada;
  resolvida = resolvidaCarregada;
  duplaEscolhida = duplaEscolhidaCarregada;
  return true;
}

// ---------- fluxo ----------
function mostrarAviso() {
  cena.innerHTML = '';
  cena.append(
    criar('h2', {}, 'Antes de começar'),
    criar('p', {}, 'Esta história fala de assédio e violência de gênero online. Você pode pausar a qualquer momento e recomeçar quando quiser.'),
    botao('Começar', comecar),
  );
}

function comecar() {
  estado = criarEstado(conteudo);
  iniciarRodada(conteudo, estado);
  fase = null;
  resolvida = true;
  duplaEscolhida = null;
  mostrarFase();
}

function mostrarFase() {
  if (resolvida) {
    fase = proximaFase(conteudo, estado);
    resolvida = false;
    duplaEscolhida = null;
  }
  if (!fase) return mostrarFinal();
  salvar();
  renderBarras();
  renderDiario();
  renderFase();
}

// Mostra o resultado da escolha, trava os botões e oferece "Continuar".
function resolverFase(textoDoResultado) {
  cena.querySelectorAll('button.opcao').forEach((b) => (b.disabled = true));
  resolvida = true;
  salvar();
  renderBarras();
  cena.append(criar('p', { class: 'feedback', role: 'status' }, textoDoResultado ?? ''));
  cena.append(botao('Continuar', mostrarFase));
}

function renderFase() {
  cena.innerHTML = '';
  if (fase.tipo === 'diagnostica') return renderDiagnostica();
  if (fase.tipo === 'conversa') return renderConversa();
  return renderEncontro();
}

function cabecalhoDaCena(contexto, imagem) {
  cena.append(criar('p', { class: 'contexto' }, contexto ?? ''));
  if (imagem) cena.append(criar('img', { src: imagem, alt: '', class: 'ilustracao' }));
}

// --- diagnóstica ---
function renderDiagnostica() {
  cabecalhoDaCena(fase.contexto, fase.imagem);
  cena.append(criar('blockquote', { class: 'estimulo' }, fase.estimulo));
  cena.append(criar('p', { class: 'pergunta' }, 'Qual termo descreve essa situação?'));
  for (const termo of fase.opcoes) {
    cena.append(botao(nomeDoTermo(termo), () => onDiagnostica(termo)));
  }
}

function onDiagnostica(termo) {
  const { acertou } = responderDiagnostica(conteudo, estado, fase, termo);
  resolverFase(acertou
    ? `Isso é ${nomeDoTermo(fase.termoCorreto)}. Entrou no seu diário.`
    : fase.explicacaoErro);
}

// --- encontro e eco ---
function cartaoDoInimigo(inimigo) {
  return criar('div', { class: 'cartao' }, null, [
    criar('img', { src: inimigo.avatar, alt: '', class: 'avatar' }),
    criar('div', {}, null, [
      criar('strong', {}, inimigo.nome),
      criar('span', { class: 'handle' }, `${inimigo.handle} · ${inimigo.curtidas} curtidas · ${inimigo.canal}`),
      criar('p', { class: 'comentario' }, inimigo.comentario),
    ]),
  ]);
}

function renderEncontro() {
  const inimigo = conteudo.inimigosPorId[fase.inimigo];
  cabecalhoDaCena(fase.contexto, fase.imagem);
  if (inimigo) cena.append(cartaoDoInimigo(inimigo));

  // Fase dupla: primeiro a jogadora nomeia o padrão, depois escolhe a reação.
  if (fase.dupla && !duplaEscolhida) {
    cena.append(criar('p', { class: 'pergunta' }, fase.dupla.pergunta));
    for (const termo of fase.dupla.opcoes) {
      cena.append(botao(nomeDoTermo(termo), () => {
        duplaEscolhida = termo;
        renderFase();
      }));
    }
    return;
  }

  for (const resposta of respostasDaFase(fase, duplaEscolhida)) {
    cena.append(botao(resposta.texto, () => onResposta(resposta), !podeEscolher(estado, resposta)));
  }
}

function onResposta(resposta) {
  responderFase(conteudo, estado, fase, resposta);
  resolverFase(resposta.resultado);
}

// --- conversa (Round 3) ---
function renderConversa() {
  const amiga = conteudo.personagensPorId[fase.amiga];
  cabecalhoDaCena(fase.contexto, fase.imagem);
  cena.append(criar('div', { class: 'cartao' }, null, [
    criar('img', { src: amiga.avatar, alt: '', class: 'avatar' }),
    criar('div', {}, null, [
      criar('strong', {}, amiga.nome),
      criar('p', { class: 'comentario' }, fase.fala),
    ]),
  ]));
  for (const opcao of fase.opcoes) {
    const rotulo = `${ROTULOS_TIPO_CONVERSA[opcao.tipo] ?? ''}: ${opcao.texto}`;
    cena.append(botao(rotulo, () => onConversa(opcao), !podeEscolher(estado, opcao)));
  }
}

function onConversa(opcao) {
  const { resultado } = responderConversa(conteudo, estado, fase, opcao);
  resolverFase(resultado);
}

// --- barras, diário e final ---
function barra(rotulo, valor) {
  const pct = Math.round(Math.max(0, Math.min(100, valor)));
  barras.append(criar('div', { class: 'barra' }, null, [
    criar('div', { class: 'barra-cabecalho' }, null, [
      criar('span', { class: 'barra-rotulo' }, rotulo),
      criar('span', { class: 'barra-valor' }, `${pct}%`),
    ]),
    criar('div', { class: 'trilha' }, null, [
      criar('div', { class: 'preenchimento', style: `width:${pct}%` }),
    ]),
  ]));
}

// Cada rodada mostra só as barras dela (campo "visiveis" em rodadas.json).
function renderBarras() {
  barras.innerHTML = '';
  const rodada = rodadaAtual(conteudo, estado);
  for (const chave of rodada?.visiveis ?? []) {
    if (chave === 'coracoes') {
      for (const p of conteudo.personagens) barra(`Coração · ${p.nome}`, estado.coracoes[p.id]);
    } else if (chave === 'conhecimento') {
      barra(ROTULOS_BARRAS.conhecimento, estado.conhecimento * 10);
    } else {
      barra(ROTULOS_BARRAS[chave] ?? chave, estado[chave]);
    }
  }
  barras.append(criar('p', { class: 'provas' }, `Provas guardadas: ${estado.prova}`));
}

function renderDiario() {
  diario.innerHTML = '';
  diario.append(criar('h2', {}, 'Diário'));
  if (estado.diario.length === 0) {
    diario.append(criar('p', { class: 'vazio' }, 'Nenhum termo ainda.'));
  }
  for (const id of estado.diario) {
    const termo = conteudo.termos[id];
    diario.append(criar('details', {}, null, [
      criar('summary', {}, termo?.nome ?? id),
      criar('p', {}, termo?.definicao ?? ''),
    ]));
  }
}

function mostrarFinal() {
  const { final, epilogos } = calcularFinal(conteudo, estado);
  barras.innerHTML = '';
  cena.innerHTML = '';
  cena.append(criar('h2', {}, final.titulo), criar('p', {}, final.texto));
  for (const e of epilogos) cena.append(criar('p', { class: 'epilogo' }, `${e.nome}: ${e.texto}`));
  cena.append(botao('Jogar de novo', recomecar));
  localStorage.removeItem(CHAVE_SAVE);
}

function recomecar() {
  localStorage.removeItem(CHAVE_SAVE);
  estado = null;
  fase = null;
  resolvida = false;
  duplaEscolhida = null;
  barras.innerHTML = '';
  diario.innerHTML = '';
  mostrarAviso();
}

// ---------- inicialização ----------
$('btn-pausa').addEventListener('click', () => $('pausa').showModal());
$('pausa-continuar').addEventListener('click', () => $('pausa').close());
$('pausa-recomecar').addEventListener('click', () => {
  $('pausa').close();
  recomecar();
});

if (carregar()) mostrarFase();
else mostrarAviso();
