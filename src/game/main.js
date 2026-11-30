// src/game/main.js
// TELA DO JOGO: desenha a cena, as barras e o diário, e chama o motor quando a jogadora escolhe.
// Se quiser mudar o que aparece na tela, mexa aqui. Se quiser mudar as regras, veja motor.js.
import { conteudo } from './conteudo.js';
import iconeBemEstar from '../assets/icones/bem-estar.svg';
import iconeExposicao from '../assets/icones/exposicao.svg';
import iconeRede from '../assets/icones/rede-de-apoio.svg';
import ilustracaoInicial from '../assets/ilustracao.svg';
import {
  criarEstado, iniciarRodada, proximaFase, rodadaAtual,
  responderDiagnostica, respostasDaFase, responderFase,
  responderConversa, podeEscolher, calcularFinal,
} from './motor.js';
import { salvarJogo, carregarJogo } from './salvamento.js';

const CHAVE_SAVE = 'prototipo-misoginia-v1';
const ROTULOS_TIPO_CONVERSA = { ouvir: 'Ouvir', dar_nome: 'Dar nome', agir_junto: 'Agir junto' };

const $ = (id) => document.getElementById(id);
const cena = $('cena');
const barras = $('barras');
const progressoFases = $('progresso-fases');
const opcoes = $('opcoes');
const rodadaNome = $('rodada-nome');
const diario = $('diario-termos');
const dialogoDiario = $('diario');
const botaoDiario = $('btn-diario');
const dialogoMenu = $('menu-lateral');
const botaoMenu = $('btn-menu');
const botaoMenuDiario = $('diario-menu');
const botaoMenuCreditos = $('creditos-menu');
const dialogoCreditos = $('creditos');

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
  document.querySelector('.jogo').classList.add('estado-inicial');
  barras.innerHTML = '';
  progressoFases.innerHTML = '';
  opcoes.innerHTML = '';
  rodadaNome.textContent = '';
  cena.innerHTML = '';
  const comecarBtn = criar('button', { type: 'button', class: 'botao-inicial' }, 'Começar');
  comecarBtn.addEventListener('click', comecar);
  cena.append(
    criar('h2', { class: 'titulo-inicial' }, 'Arretadas em rede'),
    criar('img', {
      class: 'ilustracao-inicial',
      src: ilustracaoInicial.src,
      alt: 'Ilustração de uma mulher cercada por elementos gráficos coloridos',
    }),
    criar('p', { class: 'texto-inicial' }, 'Uma jornada para reconhecer a misoginia e fortalecer redes de apoio.'),
    criar('p', { class: 'aviso-inicial' }, 'Esta história aborda assédio e violência de gênero online. Você pode pausar a qualquer momento.'),
    comecarBtn,
  );
  $('menu-pausar').disabled = true;
  $('menu-recomecar').disabled = true;
}

function comecar() {
  document.querySelector('.jogo').classList.remove('estado-inicial');
  estado = criarEstado(conteudo);
  iniciarRodada(conteudo, estado);
  fase = null;
  resolvida = true;
  duplaEscolhida = null;
  $('menu-pausar').disabled = false;
  $('menu-recomecar').disabled = false;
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
  renderProgressoFases();
  renderFase();
}

// Mostra o resultado da escolha, trava os botões e oferece "Continuar".
function resolverFase(textoDoResultado) {
  opcoes.querySelectorAll('button.opcao').forEach((b) => (b.disabled = true));
  resolvida = true;
  renderDiario();
  salvar();
  renderBarras();
  opcoes.append(criar('p', { class: 'feedback', role: 'status' }, textoDoResultado ?? ''));
  opcoes.append(botao('Continuar', mostrarFase));
}

function renderFase() {
  cena.innerHTML = '';
  opcoes.innerHTML = '';
  const rodada = rodadaAtual(conteudo, estado);
  atualizarNomeRodada(rodada);
  if (fase.tipo === 'diagnostica') return renderDiagnostica();
  if (fase.tipo === 'conversa') return renderConversa();
  return renderEncontro();
}

function atualizarNomeRodada(rodada) {
  if (!rodada) {
    rodadaNome.textContent = '';
    return;
  }
  const numero = estado.rodadaIndex + 1;
  const titulo = numero === 1
    ? 'Identificando misoginia'
    : rodada.nome.split('·').pop().trim();
  rodadaNome.textContent = `ROUND ${numero}\n${titulo}`;
}

function renderProgressoFases() {
  progressoFases.innerHTML = '';
  const rodada = rodadaAtual(conteudo, estado);
  if (!rodada) return;

  const fases = conteudo.fases
    .filter((item) => item.rodada === rodada.id && !item.agendada)
    .sort((a, b) => a.ordem - b.ordem);
  if (fases.length === 0) return;

  const posicao = fases.findIndex((item) => item.id === fase.id);
  const atual = posicao >= 0
    ? posicao + 1
    : Math.max(1, fases.length - estado.fila.length);
  const marcadores = fases.map((_, indice) => {
    const numero = indice + 1;
    const estadoMarcador = numero < atual
      ? 'concluida'
      : numero === atual
        ? 'atual'
        : 'pendente';
    return criar('span', {
      class: `marcador-fase marcador-fase-${estadoMarcador}`,
      'aria-hidden': 'true',
    });
  });
  const trilha = criar('div', {
    class: 'marcadores-fases',
    role: 'progressbar',
    'aria-label': 'Progresso da rodada',
    'aria-valuemin': '1',
    'aria-valuemax': String(fases.length),
    'aria-valuenow': String(atual),
    'aria-valuetext': `Fase ${atual} de ${fases.length}`,
  }, null, marcadores);
  progressoFases.append(trilha);
}

function cabecalhoDaCena(contexto, imagem) {
  cena.append(criar('p', { class: 'contexto' }, contexto ?? ''));
  if (imagem) cena.append(criar('img', { src: imagem, alt: '', class: 'ilustracao' }));
}

// --- diagnóstica ---
function renderDiagnostica() {
  cabecalhoDaCena(fase.contexto, fase.imagem);
  cena.append(criar('blockquote', { class: 'estimulo' }, fase.estimulo));
  opcoes.append(criar('p', { class: 'pergunta' }, 'Qual termo descreve essa situação?'));
  for (const termo of fase.opcoes) {
    opcoes.append(botao(nomeDoTermo(termo), () => onDiagnostica(termo)));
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
    opcoes.append(criar('p', { class: 'pergunta' }, fase.dupla.pergunta));
    for (const termo of fase.dupla.opcoes) {
      opcoes.append(botao(nomeDoTermo(termo), () => {
        duplaEscolhida = termo;
        renderFase();
      }));
    }
    return;
  }

  for (const resposta of respostasDaFase(fase, duplaEscolhida)) {
    opcoes.append(botao(resposta.texto, () => onResposta(resposta), !podeEscolher(estado, resposta)));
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
    opcoes.append(botao(rotulo, () => onConversa(opcao), !podeEscolher(estado, opcao)));
  }
}

function onConversa(opcao) {
  const { resultado } = responderConversa(conteudo, estado, fase, opcao);
  resolverFase(resultado);
}

// --- barras, diário e final ---
function criarIndicadores() {
  const indicadores = [
    { chave: 'bemEstar', rotulo: 'Bem-estar', valor: estado.bemEstar, imagem: iconeBemEstar },
    { chave: 'redeApoio', rotulo: 'Rede de apoio', valor: estado.redeApoio, imagem: iconeRede },
    { chave: 'exposicao', rotulo: 'Exposição', valor: estado.exposicao, imagem: iconeExposicao },
  ];

  return criar('div', { class: 'indicadores', 'aria-label': 'Indicadores do jogo' }, null,
    indicadores
      .map(({ chave, rotulo, valor, imagem }) => {
        const percentual = Math.round(Math.max(0, Math.min(100, valor)));
        return criar('span', {
          class: 'indicador',
          title: `${rotulo}: ${percentual}%`,
        }, null, [
          criar('img', {
            class: 'indicador-icone',
            src: imagem.src,
            alt: '',
            'aria-hidden': 'true',
          }),
          criar('span', {
            class: 'indicador-trilha',
            role: 'progressbar',
            'aria-label': rotulo,
            'aria-valuemin': '0',
            'aria-valuemax': '100',
            'aria-valuenow': String(percentual),
          }, null, [
            criar('span', {
              class: 'indicador-preenchido',
              style: `width:${percentual}%`,
            }),
          ]),
        ]);
      }),
  );
}

function renderBarras() {
  barras.innerHTML = '';
  if (rodadaAtual(conteudo, estado)?.id !== 'round2') return;
  barras.append(criarIndicadores());
}

function renderDiario() {
  diario.innerHTML = '';
  if (!estado || estado.diario.length === 0) {
    diario.append(criar('p', { class: 'vazio' }, 'Nenhum termo ainda.'));
    return;
  }
  for (const id of estado.diario) {
    const termo = conteudo.termos[id];
    diario.append(criar('details', { class: 'termo-glossario', name: 'glossario' }, null, [
      criar('summary', {}, termo?.nome ?? id),
      criar('div', { class: 'termo-glossario-conteudo' }, null, [
        criar('section', { class: 'cartao-glossario' }, null, [
          criar('h3', {}, 'DEFINIÇÃO'),
          criar('p', {}, termo?.definicao ?? ''),
        ]),
        criar('section', { class: 'cartao-glossario' }, null, [
          criar('h3', {}, 'EXEMPLO'),
          criar('p', { class: 'glossario-fala' }, termo?.exemplo?.fala ?? ''),
          criar('p', {}, termo?.exemplo?.contexto ?? ''),
        ]),
      ]),
    ]));
  }
}

function mostrarFinal() {
  const { final, epilogos } = calcularFinal(conteudo, estado);
  barras.innerHTML = '';
  progressoFases.innerHTML = '';
  opcoes.innerHTML = '';
  rodadaNome.textContent = '';
  cena.innerHTML = '';
  cena.append(criar('h2', {}, final.titulo), criar('p', {}, final.texto));
  for (const e of epilogos) cena.append(criar('p', { class: 'epilogo' }, `${e.nome}: ${e.texto}`));
  opcoes.append(botao('Jogar de novo', recomecar));
  localStorage.removeItem(CHAVE_SAVE);
}

function recomecar() {
  localStorage.removeItem(CHAVE_SAVE);
  estado = null;
  fase = null;
  resolvida = false;
  duplaEscolhida = null;
  barras.innerHTML = '';
  renderDiario();
  mostrarAviso();
}

function fecharDiario() {
  dialogoDiario.close();
  botaoDiario.setAttribute('aria-expanded', 'false');
}

function abrirMenu() {
  dialogoMenu.showModal();
  botaoMenu.setAttribute('aria-expanded', 'true');
  botaoMenuDiario.setAttribute('aria-expanded', 'true');
  botaoMenuCreditos.setAttribute('aria-expanded', 'true');
}

function fecharMenu() {
  botaoMenu.setAttribute('aria-expanded', 'false');
  botaoMenuDiario.setAttribute('aria-expanded', 'false');
  botaoMenuCreditos.setAttribute('aria-expanded', 'false');
}

// ---------- inicialização ----------
botaoMenu.addEventListener('click', abrirMenu);
botaoMenuDiario.addEventListener('click', abrirMenu);
botaoMenuCreditos.addEventListener('click', abrirMenu);
$('menu-fechar').addEventListener('click', () => {
  dialogoMenu.close();
  fecharMenu();
});
dialogoMenu.addEventListener('close', fecharMenu);
dialogoMenu.addEventListener('cancel', fecharMenu);
dialogoMenu.addEventListener('click', (evento) => {
  if (evento.target === dialogoMenu) {
    dialogoMenu.close();
    fecharMenu();
  }
});
$('menu-pausar').addEventListener('click', () => {
  dialogoMenu.close();
  fecharMenu();
  $('pausa').showModal();
});
$('menu-recomecar').addEventListener('click', () => {
  dialogoMenu.close();
  fecharMenu();
  recomecar();
});
$('menu-creditos').addEventListener('click', () => {
  dialogoMenu.close();
  fecharMenu();
  if (!dialogoCreditos.open) dialogoCreditos.showModal();
});
$('pausa-continuar').addEventListener('click', () => $('pausa').close());
$('diario-fechar').addEventListener('click', fecharDiario);
botaoDiario.addEventListener('click', () => {
  dialogoDiario.showModal();
  botaoDiario.setAttribute('aria-expanded', 'true');
});
dialogoDiario.addEventListener('close', () => botaoDiario.setAttribute('aria-expanded', 'false'));
dialogoDiario.addEventListener('cancel', () => botaoDiario.setAttribute('aria-expanded', 'false'));
dialogoDiario.addEventListener('click', (evento) => {
  if (evento.target === dialogoDiario) fecharDiario();
});
$('pausa-recomecar').addEventListener('click', () => {
  $('pausa').close();
  recomecar();
});
$('creditos-fechar').addEventListener('click', () => dialogoCreditos.close());

if (carregar()) mostrarFase();
else mostrarAviso();
