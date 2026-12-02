// src/game/main.js
// TELA DO JOGO: desenha a cena, as barras e o diário, e chama o motor quando a jogadora escolhe.
// Se quiser mudar o que aparece na tela, mexa aqui. Se quiser mudar as regras, veja motor.js.
import { conteudo } from './conteudo.js';
import iconeBemEstar from '../assets/icones/bem-estar.svg';
import iconeExposicao from '../assets/icones/exposicao.svg';
import iconeRede from '../assets/icones/rede-de-apoio.svg';
import capaIlustracao from '../assets/figma/capa-ilustracao.svg';
import logoCapa from '../assets/figma/logo-arretadas-capa.svg';
import iconeCurtir from '../assets/figma/stat-curtir.svg';
import iconeRepostar from '../assets/figma/stat-repostar.svg';
import iconeComentar from '../assets/figma/stat-comentar.svg';
import iconeCadeado from '../assets/figma/cadeado.svg';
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

function abrirCreditos() {
  if (!dialogoCreditos.open) dialogoCreditos.showModal();
}

let estado = null;        // estado do jogo (ver motor.js)
let fase = null;          // fase que está na tela
let resolvida = false;    // true quando a jogadora já respondeu a fase atual
let duplaEscolhida = null;

// ---------- animações (o visual fica em src/styles/animacoes.css) ----------
const reduzMovimento = window.matchMedia('(prefers-reduced-motion: reduce)');
let rodadaExibida = null;          // para animar só quando a rodada muda
let indicadoresAnteriores = null;  // para animar as barras e mostrar +/-
let termosConhecidos = null;       // para destacar um termo recém-descoberto

// Solta estrelinhas a partir do botão (acerto no Round 1).
function explosao(origem) {
  if (reduzMovimento.matches) return;
  const total = 10;
  for (let i = 0; i < total; i += 1) {
    const angulo = (Math.PI * 2 * i) / total + Math.random() * 0.4;
    const distancia = 46 + Math.random() * 36;
    const brilho = criar('span', { class: 'brilho', 'aria-hidden': 'true' });
    brilho.style.setProperty('--dx', `${Math.cos(angulo) * distancia}px`);
    brilho.style.setProperty('--dy', `${Math.sin(angulo) * distancia}px`);
    brilho.style.setProperty('--giro', `${Math.round(Math.random() * 180)}deg`);
    brilho.addEventListener('animationend', () => brilho.remove());
    origem.append(brilho);
  }
}

// Tira a cena atual de cena (animação de saída) e só então troca de fase.
function continuar() {
  const area = document.querySelector('.jogo');
  if (reduzMovimento.matches || area.classList.contains('saindo')) {
    mostrarFase();
    return;
  }
  area.classList.add('saindo');
  setTimeout(() => {
    mostrarFase();
    area.classList.remove('saindo');
  }, 220);
}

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
  b.addEventListener('click', (evento) => {
    b.classList.add('escolhida');
    aoClicar(evento);
  });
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
  document.body.classList.add('na-capa');
  document.querySelector('.jogo').classList.add('estado-inicial');
  barras.innerHTML = '';
  progressoFases.innerHTML = '';
  opcoes.innerHTML = '';
  rodadaNome.replaceChildren();
  cena.classList.remove('cena-com-imagem');
  cena.innerHTML = '';
  const jogarBtn = criar('button', { type: 'button', class: 'capa-botao capa-botao-jogar' }, 'JOGAR');
  jogarBtn.addEventListener('click', jogar);
  const creditosBtn = criar('button', { type: 'button', class: 'capa-botao capa-botao-creditos' }, 'ver créditos');
  creditosBtn.addEventListener('click', abrirCreditos);
  cena.append(criar('div', { class: 'capa' }, null, [
    criar('img', {
      class: 'capa-ilustracao',
      src: capaIlustracao.src,
      alt: 'Quatro mulheres de gerações e estilos diferentes, com formas decorativas ao fundo',
    }),
    criar('img', { class: 'capa-logo', src: logoCapa.src, alt: 'Arretadas em rede' }),
    criar('p', { class: 'capa-lema' }, null, [
      criar('span', {}, 'Protegendo'),
      criar('strong', {}, 'Mulheres'),
    ]),
    jogarBtn,
    creditosBtn,
    criar('p', { class: 'capa-aviso' }, 'Esta história aborda assédio e violência de gênero online. Você pode pausar a qualquer momento.'),
  ]));
  $('menu-pausar').disabled = true;
}

// Se houver partida salva, o JOGAR continua de onde parou; senão começa uma nova.
function jogar() {
  if (carregar()) mostrarFase();
  else comecar();
}

function comecar() {
  document.body.classList.remove('na-capa');
  document.querySelector('.jogo').classList.remove('estado-inicial');
  estado = criarEstado(conteudo);
  iniciarRodada(conteudo, estado);
  fase = null;
  resolvida = true;
  duplaEscolhida = null;
  $('menu-pausar').disabled = false;
  mostrarFase();
}

function mostrarFase() {
  document.body.classList.remove('na-capa');
  document.querySelector('.jogo').classList.remove('estado-inicial');
  $('menu-pausar').disabled = false;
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
// "acertou" (true/false) só existe nas perguntas de termo; nas demais fica indefinido.
function resolverFase(textoDoResultado, acertou) {
  opcoes.querySelectorAll('button.opcao').forEach((b) => (b.disabled = true));
  const escolhida = opcoes.querySelector('button.opcao.escolhida');
  if (escolhida && acertou === true) {
    escolhida.classList.add('opcao-certa');
    explosao(escolhida);
  } else if (escolhida && acertou === false) {
    escolhida.classList.add('opcao-errada');
    opcoes.querySelector(`button.opcao[data-termo="${fase.termoCorreto}"]`)?.classList.add('opcao-revelada');
  }
  resolvida = true;
  renderDiario();
  salvar();
  renderBarras();
  opcoes.append(criar('p', { class: 'feedback', role: 'status' }, textoDoResultado ?? ''));
  opcoes.append(botao('Continuar', continuar));
}

function renderFase() {
  cena.classList.remove('cena-com-imagem');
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
    rodadaNome.replaceChildren();
    return;
  }
  const numero = estado.rodadaIndex + 1;
  const titulo = rodada.subtitulo ?? rodada.nome.split('·').pop().trim();
  rodadaNome.classList.toggle('rodada-nova', rodadaExibida !== null && rodadaExibida !== rodada.id);
  rodadaExibida = rodada.id;
  rodadaNome.replaceChildren(
    criar('span', { class: 'rodada-numero' }, `ROUND ${numero}`),
    criar('span', { class: 'rodada-titulo' }, titulo),
  );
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

// Cartão de "post" (a caixinha do Figma): avatar, nome, @usuário, texto e, se houver, curtidas/reposts/comentários.
function postagem({ nome, handle = '', texto, avatar = '', contexto = '', stats = null }) {
  const estatistica = (icone, valor) => criar('span', { class: 'post-stat' }, null, [
    criar('img', { src: icone.src, alt: '', 'aria-hidden': 'true' }),
    criar('span', {}, String(valor)),
  ]);
  const corpo = [
    criar('strong', { class: 'post-nome' }, nome),
    ...(handle ? [criar('span', { class: 'post-handle' }, handle)] : []),
    criar('p', { class: 'post-texto' }, texto),
  ];
  if (stats) {
    corpo.push(criar('div', { class: 'post-stats' }, null, [
      estatistica(iconeCurtir, stats.curtidas ?? 0),
      estatistica(iconeRepostar, stats.repostagens ?? 0),
      estatistica(iconeComentar, stats.comentarios ?? 0),
    ]));
  }
  if (contexto) corpo.push(criar('p', { class: 'post-contexto' }, contexto));
  return criar('div', { class: 'post' }, null, [
    avatar
      ? criar('img', { src: avatar, alt: '', class: 'avatar' })
      : criar('span', { class: 'avatar', 'aria-hidden': 'true' }),
    criar('div', { class: 'post-corpo' }, null, corpo),
  ]);
}

// Cena ilustrada: a imagem ocupa o cartão e o texto aparece numa faixa sobre ela.
function cenaComImagem(imagem, titulo, texto) {
  cena.classList.add('cena-com-imagem');
  return criar('div', { class: 'cena-imagem' }, null, [
    criar('img', { src: imagem, alt: '', class: 'ilustracao' }),
    criar('div', { class: 'legenda' }, null, [
      criar('strong', {}, titulo),
      criar('p', {}, texto),
    ]),
  ]);
}

// --- diagnóstica ---
function renderDiagnostica() {
  const autor = conteudo.inimigosPorId[fase.inimigo];
  if (fase.imagem) cena.append(cenaComImagem(fase.imagem, autor?.nome ?? fase.contexto, fase.estimulo));
  else if (autor) cena.append(cartaoDoInimigo(autor, fase.estimulo));
  else cena.append(postagem({ nome: fase.contexto, texto: fase.estimulo }));
  opcoes.append(criar('p', { class: 'pergunta' }, 'Qual termo descreve essa situação?'));
  for (const termo of fase.opcoes) {
    const b = botao(nomeDoTermo(termo), () => onDiagnostica(termo));
    b.dataset.termo = termo;
    opcoes.append(b);
  }
}

function onDiagnostica(termo) {
  const { acertou } = responderDiagnostica(conteudo, estado, fase, termo);
  resolverFase(acertou
    ? `Isso é ${nomeDoTermo(fase.termoCorreto)}. Entrou no seu diário.`
    : fase.explicacaoErro, acertou);
}

// --- encontro e eco ---
function cartaoDoInimigo(inimigo, texto = inimigo.comentario) {
  return postagem({
    nome: inimigo.nome,
    handle: inimigo.handle,
    texto,
    avatar: inimigo.avatar,
    contexto: fase.contexto,
    stats: {
      curtidas: inimigo.curtidas,
      repostagens: inimigo.repostagens,
      comentarios: inimigo.comentarios,
    },
  });
}

function renderEncontro() {
  const inimigo = conteudo.inimigosPorId[fase.inimigo];
  if (fase.imagem && inimigo) cena.append(cenaComImagem(fase.imagem, inimigo.nome, inimigo.comentario));
  else if (inimigo) cena.append(cartaoDoInimigo(inimigo));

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
  cena.append(fase.imagem
    ? cenaComImagem(fase.imagem, amiga.nome, fase.fala)
    : postagem({ nome: amiga.nome, texto: fase.fala, avatar: amiga.avatar, contexto: fase.contexto }));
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
  const aSerAnimado = [];

  const no = criar('div', { class: 'indicadores', 'aria-label': 'Indicadores do jogo' }, null,
    indicadores
      .map(({ chave, rotulo, valor, imagem }) => {
        const percentual = Math.round(Math.max(0, Math.min(100, valor)));
        const anterior = indicadoresAnteriores?.[chave];
        const diferenca = anterior === undefined ? 0 : percentual - anterior;
        const preenchido = criar('span', {
          class: 'indicador-preenchido',
          style: `width:${diferenca && !reduzMovimento.matches ? anterior : percentual}%`,
        });
        if (diferenca && !reduzMovimento.matches) aSerAnimado.push([preenchido, percentual]);
        // Para a exposição, subir é ruim; para as outras, descer é ruim.
        const bom = chave === 'exposicao' ? diferenca < 0 : diferenca > 0;
        return criar('span', {
          class: `indicador${diferenca ? ' indicador-mudou' : ''}`,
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
          }, null, [preenchido]),
          ...(diferenca && !reduzMovimento.matches
            ? [criar('span', {
              class: `indicador-delta ${bom ? 'indicador-delta-bom' : 'indicador-delta-ruim'}`,
              'aria-hidden': 'true',
            }, `${diferenca > 0 ? '+' : ''}${diferenca}`)]
            : []),
        ]);
      }),
  );
  // Dois quadros depois da inserção, a barra "corre" do valor antigo para o novo.
  requestAnimationFrame(() => requestAnimationFrame(() => {
    for (const [barra, percentual] of aSerAnimado) barra.style.width = `${percentual}%`;
  }));
  indicadoresAnteriores = Object.fromEntries(
    indicadores.map(({ chave, valor }) => [chave, Math.round(Math.max(0, Math.min(100, valor)))]),
  );
  return no;
}

function renderBarras() {
  barras.innerHTML = '';
  if (rodadaAtual(conteudo, estado)?.id !== 'round2') {
    indicadoresAnteriores = null;
    return;
  }
  barras.append(criarIndicadores());
}

// Faz o ícone do diário "pular" e acende uma bolinha até a jogadora abrir o diário.
function chamarAtencaoDoDiario() {
  botaoDiario.dataset.novo = 'sim';
  if (reduzMovimento.matches) return;
  botaoDiario.classList.remove('chamando');
  void botaoDiario.offsetWidth; // reinicia a animação se já estiver rodando
  botaoDiario.classList.add('chamando');
  botaoDiario.addEventListener('animationend', () => botaoDiario.classList.remove('chamando'), { once: true });
}

function renderDiario() {
  diario.innerHTML = '';
  const descobertos = new Set(estado?.diario ?? []);
  const ids = Object.keys(conteudo.termos);
  if (ids.length === 0) {
    diario.append(criar('p', { class: 'vazio' }, 'Nenhum termo ainda.'));
    return;
  }
  // Termos já aprendidos primeiro (na ordem em que a jogadora os descobriu); os outros ficam bloqueados.
  const ordem = [...descobertos].filter((id) => ids.includes(id));
  const novos = termosConhecidos ? ordem.filter((id) => !termosConhecidos.has(id)) : [];
  termosConhecidos = new Set(ordem);
  if (novos.length) chamarAtencaoDoDiario();
  for (const id of ordem) {
    const termo = conteudo.termos[id];
    diario.append(criar('details', { class: `termo-glossario${novos.includes(id) ? ' termo-novo' : ''}`, name: 'glossario' }, null, [
      criar('summary', {}, termo?.nome ?? id),
      criar('div', { class: 'termo-glossario-conteudo' }, null, [
        criar('section', { class: 'cartao-glossario' }, null, [
          criar('h3', { class: 'visualmente-oculto' }, 'Definição'),
          criar('p', {}, termo?.definicao ?? ''),
        ]),
        criar('section', { class: 'cartao-glossario' }, null, [
          criar('h3', { class: 'visualmente-oculto' }, 'Exemplo'),
          criar('p', { class: 'glossario-fala' }, termo?.exemplo?.fala ?? ''),
          criar('p', {}, termo?.exemplo?.contexto ?? ''),
        ]),
      ]),
    ]));
  }
  for (const id of ids.filter((item) => !descobertos.has(item))) {
    diario.append(criar('div', { class: 'termo-glossario termo-bloqueado' }, null, [
      criar('span', {}, conteudo.termos[id]?.nome ?? id),
      criar('img', { src: iconeCadeado.src, alt: 'Bloqueado', class: 'cadeado' }),
    ]));
  }
}

function mostrarFinal() {
  document.body.classList.remove('na-capa');
  cena.classList.remove('cena-com-imagem');
  const { final, epilogos } = calcularFinal(conteudo, estado);
  barras.innerHTML = '';
  progressoFases.innerHTML = '';
  opcoes.innerHTML = '';
  rodadaNome.replaceChildren();
  cena.innerHTML = '';
  cena.append(
    criar('div', { class: 'cena-final' }, null, [
      criar('h2', {}, final.titulo),
      criar('p', {}, final.texto),
      ...epilogos.map((e) => criar('p', { class: 'epilogo' }, `${e.nome}: ${e.texto}`)),
    ]),
  );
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
  indicadoresAnteriores = null;
  termosConhecidos = null;
  rodadaExibida = null;
  delete botaoDiario.dataset.novo;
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
// "Sair" volta para a capa; o progresso fica salvo e o JOGAR continua de onde parou.
$('menu-sair').addEventListener('click', () => {
  dialogoMenu.close();
  fecharMenu();
  dialogoDiario.close();
  dialogoCreditos.close();
  mostrarAviso();
});
$('menu-creditos').addEventListener('click', () => {
  dialogoMenu.close();
  fecharMenu();
  abrirCreditos();
});
$('pausa-continuar').addEventListener('click', () => $('pausa').close());
$('diario-fechar').addEventListener('click', fecharDiario);
botaoDiario.addEventListener('click', () => {
  delete botaoDiario.dataset.novo;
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

/* No desktop o jogo é um celular de 412x917 reduzido para caber na janela. */
function ajustarEscala() {
  const desktop = window.innerWidth >= 600;
  const escala = desktop
    ? Math.min(1, (window.innerHeight - 32) / 917, (window.innerWidth - 32) / 412)
    : 1;
  document.documentElement.style.setProperty('--escala', Math.max(escala, 0.3).toFixed(4));
}
ajustarEscala();
window.addEventListener('resize', ajustarEscala);
