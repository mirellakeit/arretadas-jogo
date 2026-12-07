// src/game/main.js
// TELA DO JOGO: desenha a cena, as barras e o diário, e chama o motor quando a jogadora escolhe.
// Se quiser mudar o que aparece na tela, mexa aqui. Se quiser mudar as regras, veja motor.js.
import { conteudo } from "./conteudo.js";
import iconeBemEstar from "../assets/icones/bem-estar.svg";
import iconeExposicao from "../assets/icones/exposicao.svg";
import iconeRede from "../assets/icones/rede-de-apoio.svg";
import iconeCoracao from "../assets/icones/coracao.svg";
import capaIlustracao from "../assets/figma/capa-ilustracao.svg";
import logoCapa from "../assets/figma/logo-arretadas-capa.svg";
import iconeCurtir from "../assets/figma/stat-curtir.svg";
import iconeRepostar from "../assets/figma/stat-repostar.svg";
import iconeComentar from "../assets/figma/stat-comentar.svg";
import iconeCadeado from "../assets/figma/cadeado.svg";
import {
  criarEstado,
  iniciarRodada,
  pularDominadas,
  cenasDasPuladas,
  proximaFase,
  rodadaAtual,
  responderDiagnostica,
  respostasDaFase,
  responderFase,
  responderConversa,
  podeEscolher,
  calcularFinal,
} from "./motor.js";
import {
  salvarJogo,
  carregarJogo,
} from "./salvamento.js";

const CHAVE_SAVE =
  "prototipo-misoginia-v2";
// Finais já vistos: ficam guardados à parte do save, para continuarem depois de "Jogar de novo".
const CHAVE_FINAIS =
  "prototipo-misoginia-finais";

// Perguntas do Round 1 já acertadas (em qualquer partida). Quem já viu algum final pula essas perguntas ao rejogar.
const CHAVE_ACERTOS =
  "prototipo-misoginia-acertos";

function acertosAnteriores() {
  try {
    const lista = JSON.parse(
      localStorage.getItem(
        CHAVE_ACERTOS,
      ) ?? "[]",
    );
    return Array.isArray(lista)
      ? lista
      : [];
  } catch {
    return [];
  }
}

function registrarAcerto(id) {
  const lista = acertosAnteriores();
  if (lista.includes(id)) return;
  lista.push(id);
  try {
    localStorage.setItem(
      CHAVE_ACERTOS,
      JSON.stringify(lista),
    );
  } catch {
    /* sem armazenamento: o acerto só não fica registrado */
  }
}

function finaisVistos() {
  try {
    const lista = JSON.parse(
      localStorage.getItem(
        CHAVE_FINAIS,
      ) ?? "[]",
    );
    return Array.isArray(lista)
      ? lista
      : [];
  } catch {
    return [];
  }
}

function registrarFinal(id) {
  const lista = finaisVistos();
  if (lista.includes(id)) return;
  lista.push(id);
  try {
    localStorage.setItem(
      CHAVE_FINAIS,
      JSON.stringify(lista),
    );
  } catch {
    /* sem armazenamento: o final só não fica registrado */
  }
}

const $ = (id) =>
  document.getElementById(id);
const cena = $("cena");
const barras = $("barras");
const progressoFases = $(
  "progresso-fases",
);
const opcoes = $("opcoes");
const rodadaNome = $("rodada-nome");
const diario = $("diario-termos");
const dialogoDiario = $("diario");
const botaoDiario = $("btn-diario");
const dialogoMenu = $("menu-lateral");
const botaoMenu = $("btn-menu");
const botaoMenuDiario = $(
  "diario-menu",
);
const botaoMenuCreditos = $(
  "creditos-menu",
);
const dialogoCreditos = $("creditos");
const dialogoFinais = $("finais");
const listaFinais = $("finais-lista");
const avisoDiario = $("diario-aviso");

function abrirCreditos() {
  if (!dialogoCreditos.open)
    dialogoCreditos.showModal();
}

// Galeria de finais: os já vistos abrem com imagem e texto; os outros ficam bloqueados.
function renderFinais() {
  listaFinais.innerHTML = "";
  const vistos = new Set(
    finaisVistos(),
  );
  const todos = conteudo.finais;
  listaFinais.append(
    criar(
      "p",
      { class: "finais-contagem" },
      `Você já viu ${vistos.size} de ${todos.length} finais.`,
    ),
  );
  for (const f of todos) {
    if (vistos.has(f.id)) {
      listaFinais.append(
        criar(
          "details",
          {
            class:
              "termo-glossario final-visto",
            name: "finais",
          },
          null,
          [
            criar(
              "summary",
              {},
              f.titulo,
            ),
            criar(
              "div",
              {
                class:
                  "termo-glossario-conteudo",
              },
              null,
              [
                ...(f.imagem
                  ? [
                      criar("img", {
                        class:
                          "final-miniatura",
                        src: f.imagem,
                        alt: "",
                        style: `object-position:center ${f.enquadramento ?? 30}%`,
                      }),
                    ]
                  : []),
                criar(
                  "section",
                  {
                    class:
                      "cartao-glossario",
                  },
                  null,
                  [
                    criar(
                      "p",
                      {},
                      f.texto,
                    ),
                  ],
                ),
              ],
            ),
          ],
        ),
      );
    } else {
      listaFinais.append(
        criar(
          "div",
          {
            class:
              "termo-glossario termo-bloqueado",
          },
          null,
          [
            criar(
              "span",
              {},
              "Final bloqueado",
            ),
            criar("img", {
              src: iconeCadeado.src,
              alt: "Bloqueado",
              class: "cadeado",
            }),
          ],
        ),
      );
    }
  }
}

function abrirFinais() {
  renderFinais();
  if (!dialogoFinais.open)
    dialogoFinais.showModal();
}

let estado = null; // estado do jogo (ver motor.js)
let fase = null; // fase que está na tela
let resolvida = false; // true quando a jogadora já respondeu a fase atual
let duplaEscolhida = null;
let aberturaPendente = null; // cenas das perguntas puladas, mostradas antes de seguir
let cenasVistas = false; // as cenas (cutscenes) de abertura da fase já passaram?
let perguntaVista = false; // Round 3: a amiga já fez a pergunta?

// ---------- animações (o visual fica em src/styles/animacoes.css) ----------
const reduzMovimento =
  window.matchMedia(
    "(prefers-reduced-motion: reduce)",
  );
let rodadaExibida = null; // para animar só quando a rodada muda
let indicadoresAnteriores = null; // para animar as barras e mostrar +/-
let termosConhecidos = null; // para destacar um termo recém-descoberto

// Solta estrelinhas a partir do botão (acerto no Round 1).
function explosao(origem) {
  if (reduzMovimento.matches) return;
  const total = 10;
  for (let i = 0; i < total; i += 1) {
    const angulo =
      (Math.PI * 2 * i) / total +
      Math.random() * 0.4;
    const distancia =
      46 + Math.random() * 36;
    const brilho = criar("span", {
      class: "brilho",
      "aria-hidden": "true",
    });
    brilho.style.setProperty(
      "--dx",
      `${Math.cos(angulo) * distancia}px`,
    );
    brilho.style.setProperty(
      "--dy",
      `${Math.sin(angulo) * distancia}px`,
    );
    brilho.style.setProperty(
      "--giro",
      `${Math.round(Math.random() * 180)}deg`,
    );
    brilho.addEventListener(
      "animationend",
      () => brilho.remove(),
    );
    origem.append(brilho);
  }
}

// Tira a cena atual de cena (animação de saída) e só então troca de fase.
function continuar() {
  const area =
    document.querySelector(".jogo");
  if (
    reduzMovimento.matches ||
    area.classList.contains("saindo")
  ) {
    mostrarFase();
    return;
  }
  area.classList.add("saindo");
  setTimeout(() => {
    mostrarFase();
    area.classList.remove("saindo");
  }, 220);
}

// ---------- ajudantes de tela ----------
function criar(
  tag,
  attrs = {},
  texto = null,
  filhos = [],
) {
  const no =
    document.createElement(tag);
  for (const [
    chave,
    valor,
  ] of Object.entries(attrs))
    no.setAttribute(chave, valor);
  if (texto !== null)
    no.textContent = texto;
  no.append(...filhos);
  return no;
}

function botao(
  texto,
  aoClicar,
  desabilitado = false,
) {
  const b = criar(
    "button",
    { type: "button", class: "opcao" },
    texto,
  );
  b.disabled = desabilitado;
  b.addEventListener(
    "click",
    (evento) => {
      b.classList.add("escolhida");
      aoClicar(evento);
    },
  );
  return b;
}

const nomeDoTermo = (id) =>
  conteudo.termos[id]?.nome ?? id;

// ---------- salvar e carregar (progresso fica no aparelho) ----------
function salvar() {
  try {
    localStorage.setItem(
      CHAVE_SAVE,
      salvarJogo({
        estado,
        fase,
        resolvida,
        duplaEscolhida,
      }),
    );
  } catch {
    // Se o navegador bloquear storage, o progresso não é salvo, mas o jogo segue.
  }
}

function carregar() {
  const {
    estado: estadoCarregado,
    fase: faseCarregada,
    resolvida: resolvidaCarregada,
    duplaEscolhida:
      duplaEscolhidaCarregada,
  } = carregarJogo(
    localStorage.getItem(CHAVE_SAVE),
    conteudo,
  );

  if (!estadoCarregado) return false;
  estado = estadoCarregado;
  fase = faseCarregada;
  resolvida = resolvidaCarregada;
  duplaEscolhida =
    duplaEscolhidaCarregada;
  return true;
}

// ---------- fluxo ----------
function mostrarAviso() {
  document.body.classList.remove(
    "em-cutscene",
  );
  document.body.classList.add(
    "na-capa",
  );
  document
    .querySelector(".jogo")
    .classList.add("estado-inicial");
  barras.innerHTML = "";
  progressoFases.innerHTML = "";
  opcoes.innerHTML = "";
  rodadaNome.replaceChildren();
  cena.classList.remove(
    "cena-com-imagem",
  );
  cena.innerHTML = "";
  const jogarBtn = criar(
    "button",
    {
      type: "button",
      class:
        "capa-botao capa-botao-jogar",
    },
    "JOGAR",
  );
  jogarBtn.addEventListener(
    "click",
    jogar,
  );
  const creditosBtn = criar(
    "button",
    {
      type: "button",
      class:
        "capa-botao capa-botao-creditos",
    },
    "Ver créditos",
  );
  creditosBtn.addEventListener(
    "click",
    abrirCreditos,
  );
  const finaisBtn = criar(
    "button",
    {
      type: "button",
      class:
        "capa-botao capa-botao-creditos capa-botao-finais",
    },
    "Meus finais",
  );
  finaisBtn.addEventListener(
    "click",
    abrirFinais,
  );
  cena.append(
    criar(
      "div",
      { class: "capa" },
      null,
      [
        criar("img", {
          class: "capa-ilustracao",
          src: capaIlustracao.src,
          alt: "Quatro mulheres de gerações e estilos diferentes, com formas decorativas ao fundo",
        }),
        criar("img", {
          class: "capa-logo",
          src: logoCapa.src,
          alt: "Arretadas em rede",
        }),
        criar(
          "p",
          { class: "capa-lema" },
          null,
          [
            criar(
              "span",
              {},
              "Protegendo",
            ),
            criar(
              "strong",
              {},
              "Mulheres",
            ),
          ],
        ),
        jogarBtn,
        creditosBtn,
        ...(finaisVistos().length
          ? [finaisBtn]
          : []),
        criar(
          "p",
          { class: "capa-aviso" },
          "Esta história aborda assédio e violência de gênero online. Você pode pausar a qualquer momento.",
        ),
      ],
    ),
  );
  $("menu-pausar").disabled = true;
}

// Se houver partida salva, o JOGAR continua de onde parou; senão começa uma nova.
function jogar() {
  if (carregar()) mostrarFase();
  else comecar();
}

function comecar() {
  document.body.classList.remove(
    "na-capa",
  );
  document
    .querySelector(".jogo")
    .classList.remove("estado-inicial");
  estado = criarEstado(conteudo);
  iniciarRodada(conteudo, estado);
  aberturaPendente = null;
  // Rejogando (já viu algum final): pula as perguntas do Round 1 que já acertou.
  if (finaisVistos().length) {
    const puladas = pularDominadas(
      conteudo,
      estado,
      acertosAnteriores(),
    );
    const cenas = cenasDasPuladas(
      conteudo,
      estado,
    );
    if (puladas.length && cenas.length) {
      aberturaPendente = [...cenas];
      if (estado.fila.length === 0)
        aberturaPendente.push({
          imagem:
            cenas[cenas.length - 1]
              .imagem,
          texto:
            "Você já acertou todas as perguntas do Round 1 em outras partidas. Vamos direto para o Round 2.",
        });
    }
  }
  fase = null;
  resolvida = true;
  duplaEscolhida = null;
  $("menu-pausar").disabled = false;
  mostrarFase();
}

function mostrarFase() {
  document.body.classList.remove(
    "na-capa",
    "em-cutscene",
  );
  document
    .querySelector(".jogo")
    .classList.remove("estado-inicial");
  $("menu-pausar").disabled = false;
  if (resolvida) {
    fase = proximaFase(
      conteudo,
      estado,
    );
    resolvida = false;
    duplaEscolhida = null;
  }
  cenasVistas = false;
  perguntaVista = false;
  if (!fase) return mostrarFinal();
  salvar();
  renderBarras();
  renderDiario();
  renderProgressoFases();
  renderFase();
}

// Mostra o resultado da escolha, trava os botões e oferece "Continuar".
// "acertou" (true/false) só existe nas perguntas de termo; nas demais fica indefinido.
function resolverFase(
  textoDoResultado,
  acertou,
) {
  opcoes
    .querySelectorAll("button.opcao")
    .forEach(
      (b) => (b.disabled = true),
    );
  const escolhida =
    opcoes.querySelector(
      "button.opcao.escolhida",
    );
  if (escolhida && acertou === true) {
    escolhida.classList.add(
      "opcao-certa",
    );
    explosao(escolhida);
  } else if (
    escolhida &&
    acertou === false
  ) {
    escolhida.classList.add(
      "opcao-errada",
    );
    opcoes
      .querySelector(
        `button.opcao[data-termo="${fase.termoCorreto}"]`,
      )
      ?.classList.add("opcao-revelada");
  }
  resolvida = true;
  renderDiario();
  salvar();
  renderBarras();
  opcoes.append(
    criar(
      "p",
      {
        class: "feedback",
        role: "status",
      },
      textoDoResultado ?? "",
    ),
  );
  opcoes.append(
    botao("Continuar", continuar),
  );
}

// ---------- cenas (cutscenes): ilustração em tela cheia, texto embaixo e seta para avançar ----------
const SETA =
  '<svg viewBox="0 0 24 24" aria-hidden="true" focusable="false"><path d="M9 4.5L16.5 12L9 19.5"></path></svg>';

function mostrarCenas(
  lista,
  aoTerminar,
) {
  let indice = 0;
  const desenhar = () => {
    const atual = lista[indice];
    const ultima =
      indice === lista.length - 1;
    document.body.classList.add(
      "em-cutscene",
    );
    cena.classList.remove(
      "cena-com-imagem",
    );
    cena.innerHTML = "";
    opcoes.innerHTML = "";
    const seta = criar("button", {
      type: "button",
      class: "cutscene-seta",
      "aria-label": ultima
        ? "Continuar"
        : "Próxima cena",
    });
    seta.innerHTML = SETA;
    seta.addEventListener(
      "click",
      () => {
        if (!ultima) {
          indice += 1;
          desenhar();
          return;
        }
        aoTerminar();
      },
    );
    cena.append(
      criar(
        "div",
        { class: "cutscene" },
        null,
        [
          criar("img", {
            class: "cutscene-imagem",
            src: atual.imagem,
            alt: "",
          }),
          criar(
            "div",
            { class: "cutscene-texto" },
            null,
            [
              ...(atual.nome
                ? [
                    criar(
                      "strong",
                      {},
                      atual.nome,
                    ),
                  ]
                : []),
              criar(
                "p",
                {},
                atual.texto,
              ),
            ],
          ),
          seta,
        ],
      ),
    );
    seta.focus({ preventScroll: true });
  };
  desenhar();
}

function renderFase() {
  if (aberturaPendente?.length) {
    const lista = aberturaPendente;
    aberturaPendente = null;
    return mostrarCenas(lista, () =>
      renderFase(),
    );
  }
  if (
    !cenasVistas &&
    fase.cenas?.length
  ) {
    return mostrarCenas(
      fase.cenas,
      () => {
        cenasVistas = true;
        renderFase();
      },
    );
  }
  document.body.classList.remove(
    "em-cutscene",
  );
  cena.classList.remove(
    "cena-com-imagem",
  );
  cena.innerHTML = "";
  opcoes.innerHTML = "";
  const rodada = rodadaAtual(
    conteudo,
    estado,
  );
  atualizarNomeRodada(rodada);
  if (fase.tipo === "diagnostica")
    return renderDiagnostica();
  if (fase.tipo === "conversa")
    return renderConversa();
  return renderEncontro();
}

function atualizarNomeRodada(rodada) {
  if (!rodada) {
    rodadaNome.replaceChildren();
    return;
  }
  const numero = estado.rodadaIndex + 1;
  const titulo =
    rodada.subtitulo ??
    rodada.nome.split("·").pop().trim();
  rodadaNome.classList.toggle(
    "rodada-nova",
    rodadaExibida !== null &&
      rodadaExibida !== rodada.id,
  );
  rodadaExibida = rodada.id;
  rodadaNome.replaceChildren(
    criar(
      "span",
      { class: "rodada-numero" },
      `ROUND ${numero}`,
    ),
    criar(
      "span",
      { class: "rodada-titulo" },
      titulo,
    ),
  );
}

function renderProgressoFases() {
  progressoFases.innerHTML = "";
  const rodada = rodadaAtual(
    conteudo,
    estado,
  );
  if (!rodada) return;

  const fases = conteudo.fases
    .filter(
      (item) =>
        item.rodada === rodada.id &&
        !item.agendada,
    )
    .sort((a, b) => a.ordem - b.ordem);
  if (fases.length === 0) return;

  const posicao = fases.findIndex(
    (item) => item.id === fase.id,
  );
  const atual =
    posicao >= 0
      ? posicao + 1
      : Math.max(
          1,
          fases.length -
            estado.fila.length,
        );
  const marcadores = fases.map(
    (item, indice) => {
      const numero = indice + 1;
      const pulada = (
        estado.puladas ?? []
      ).includes(item.id);
      const estadoMarcador = pulada
        ? "pulada"
        : numero < atual
          ? "concluida"
          : numero === atual
            ? "atual"
            : "pendente";
      return criar("span", {
        class: `marcador-fase marcador-fase-${estadoMarcador}`,
        "aria-hidden": "true",
      });
    },
  );
  const trilha = criar(
    "div",
    {
      class: "marcadores-fases",
      role: "progressbar",
      "aria-label":
        "Progresso da rodada",
      "aria-valuemin": "1",
      "aria-valuemax": String(
        fases.length,
      ),
      "aria-valuenow": String(atual),
      "aria-valuetext": `Fase ${atual} de ${fases.length}${
        estado.puladas?.length
          ? `, ${estado.puladas.length} já acertadas em outras partidas`
          : ""
      }`,
    },
    null,
    marcadores,
  );
  progressoFases.append(trilha);
}

// Cartão de "post" (a caixinha do Figma): avatar, nome, @usuário, texto e, se houver, curtidas/reposts/comentários.
function postagem({
  nome,
  handle = "",
  texto,
  avatar = "",
  contexto = "",
  stats = null,
}) {
  const estatistica = (icone, valor) =>
    criar(
      "span",
      { class: "post-stat" },
      null,
      [
        criar("img", {
          src: icone.src,
          alt: "",
          "aria-hidden": "true",
        }),
        criar(
          "span",
          {},
          String(valor),
        ),
      ],
    );
  const corpo = [
    criar(
      "strong",
      { class: "post-nome" },
      nome,
    ),
    ...(handle
      ? [
          criar(
            "span",
            { class: "post-handle" },
            handle,
          ),
        ]
      : []),
    criar(
      "p",
      { class: "post-texto" },
      texto,
    ),
  ];
  if (stats) {
    corpo.push(
      criar(
        "div",
        { class: "post-stats" },
        null,
        [
          estatistica(
            iconeCurtir,
            stats.curtidas ?? 0,
          ),
          estatistica(
            iconeRepostar,
            stats.repostagens ?? 0,
          ),
          estatistica(
            iconeComentar,
            stats.comentarios ?? 0,
          ),
        ],
      ),
    );
  }
  if (contexto)
    corpo.push(
      criar(
        "p",
        { class: "post-contexto" },
        contexto,
      ),
    );
  return criar(
    "div",
    { class: "post" },
    null,
    [
      avatar
        ? criar("img", {
            src: avatar,
            alt: "",
            class: "avatar",
          })
        : criar("span", {
            class: "avatar",
            "aria-hidden": "true",
          }),
      criar(
        "div",
        { class: "post-corpo" },
        null,
        corpo,
      ),
    ],
  );
}

// Cena ilustrada: a imagem ocupa o cartão e o texto aparece numa faixa sobre ela.
function cenaComImagem(
  imagem,
  titulo,
  texto,
) {
  cena.classList.add("cena-com-imagem");
  return criar(
    "div",
    { class: "cena-imagem" },
    null,
    [
      criar("img", {
        src: imagem,
        alt: "",
        class: "ilustracao",
      }),
      criar(
        "div",
        { class: "legenda" },
        null,
        [
          criar("strong", {}, titulo),
          criar("p", {}, texto),
        ],
      ),
    ],
  );
}

// --- diagnóstica (Round 1): a definição é a pergunta; a jogadora escolhe o termo ---
function renderDiagnostica() {
  const puladas = estado.puladas ?? [];
  if (
    puladas.length &&
    (estado.respondidasNaRodada ?? 0) === 0
  ) {
    const total = conteudo.fases.filter(
      (f) =>
        f.rodada === fase.rodada &&
        f.tipo === "diagnostica",
    ).length;
    cena.append(
      criar(
        "p",
        {
          class: "aviso-puladas",
          role: "status",
        },
        `Você já acertou ${puladas.length} de ${total} perguntas em partidas anteriores. Pulamos essas, e os termos já estão no seu glossário.`,
      ),
    );
  }
  cena.append(
    criar(
      "div",
      { class: "pergunta-cartao" },
      null,
      [
        criar(
          "span",
          { class: "pergunta-rotulo" },
          fase.contexto,
        ),
        criar(
          "p",
          {
            class: "pergunta-definicao",
          },
          fase.estimulo,
        ),
      ],
    ),
  );
  for (const termo of fase.opcoes) {
    const b = botao(
      nomeDoTermo(termo),
      () => onDiagnostica(termo),
    );
    b.dataset.termo = termo;
    opcoes.append(b);
  }
}

function onDiagnostica(termo) {
  const { acertou } =
    responderDiagnostica(
      conteudo,
      estado,
      fase,
      termo,
    );
  if (acertou) registrarAcerto(fase.id);
  // A explicação aparece sempre, acertando ou errando, e o termo vai para o glossário.
  const abertura = acertou
    ? "Isso mesmo! "
    : `Não foi dessa vez: era ${nomeDoTermo(fase.termoCorreto)}. `;
  resolverFase(
    `${abertura}${fase.explicacao}`,
    acertou,
  );
}

// --- encontro e eco ---
function cartaoDoInimigo(
  inimigo,
  texto = inimigo.comentario,
) {
  return postagem({
    nome: inimigo.nome,
    handle: inimigo.handle,
    texto,
    avatar: inimigo.avatar,
    contexto: fase.contexto,
    // Sem @usuário (conversa ao vivo, como no almoço de família), não há curtidas nem comentários.
    stats: inimigo.handle
      ? {
          curtidas: inimigo.curtidas,
          repostagens:
            inimigo.repostagens,
          comentarios:
            inimigo.comentarios,
        }
      : null,
  });
}

function renderEncontro() {
  const inimigo =
    conteudo.inimigosPorId[
      fase.inimigo
    ];
  if (fase.imagem && inimigo)
    cena.append(
      cenaComImagem(
        fase.imagem,
        inimigo.nome,
        inimigo.comentario,
      ),
    );
  else if (inimigo)
    cena.append(
      cartaoDoInimigo(inimigo),
    );

  // Fase dupla: primeiro a jogadora nomeia o padrão, depois escolhe a reação.
  if (fase.dupla && !duplaEscolhida) {
    opcoes.append(
      criar(
        "p",
        { class: "pergunta" },
        fase.dupla.pergunta,
      ),
    );
    for (const termo of fase.dupla
      .opcoes) {
      opcoes.append(
        botao(
          nomeDoTermo(termo),
          () => {
            duplaEscolhida = termo;
            renderFase();
          },
        ),
      );
    }
    return;
  }

  for (const resposta of respostasDaFase(
    fase,
    duplaEscolhida,
  )) {
    opcoes.append(
      botao(
        resposta.texto,
        () => onResposta(resposta),
        !podeEscolher(estado, resposta),
      ),
    );
  }
}

function onResposta(resposta) {
  responderFase(
    conteudo,
    estado,
    fase,
    resposta,
  );
  resolverFase(resposta.resultado);
}

// --- conversa (Round 3): cutscene da amiga → tela de resposta → cutscene com a reação dela ---
function renderConversa() {
  const amiga =
    conteudo.personagensPorId[
      fase.amiga
    ];
  if (!perguntaVista) {
    mostrarCenas(
      [
        {
          imagem: fase.pergunta.imagem,
          nome: fase.pergunta.nome,
          texto: fase.pergunta.texto,
        },
      ],
      () => {
        perguntaVista = true;
        renderFase();
      },
    );
    return;
  }
  cena.append(
    cenaComImagem(
      fase.imagem,
      amiga.nome,
      fase.fala,
    ),
  );
  // Depois de um erro a jogadora tem outra chance: o termo errado fica apagado.
  const errados =
    estado.erros?.[fase.id] ?? [];
  if (errados.length)
    opcoes.append(
      criar(
        "p",
        {
          class: "dica-conversa",
          role: "status",
        },
        "Ainda dá para ajudar! Escolha outro termo.",
      ),
    );
  for (const opcao of fase.opcoes) {
    const jaErrou = errados.includes(
      opcao.termo,
    );
    const b = botao(
      nomeDoTermo(opcao.termo),
      () => onConversa(opcao),
      jaErrou,
    );
    if (jaErrou)
      b.classList.add("opcao-errada");
    b.dataset.termo = opcao.termo;
    opcoes.append(b);
  }
}

function onConversa(opcao) {
  const { acertou, resposta, fim } =
    responderConversa(
      conteudo,
      estado,
      fase,
      opcao,
    );
  opcoes
    .querySelectorAll("button.opcao")
    .forEach(
      (b) => (b.disabled = true),
    );
  const escolhida =
    opcoes.querySelector(
      "button.opcao.escolhida",
    );
  escolhida?.classList.add(
    acertou
      ? "opcao-certa"
      : "opcao-errada",
  );
  if (acertou && escolhida)
    explosao(escolhida);
  resolvida = fim; // se ainda sobra tentativa, a conversa continua na mesma fase
  renderDiario();
  salvar();
  renderBarras(); // o coração da amiga sobe ou desce na tela
  // Dá um instante para a jogadora ver o coração mudar e então mostra a reação da amiga.
  setTimeout(
    () => {
      mostrarCenas(
        [
          {
            imagem: resposta.imagem,
            nome: resposta.nome,
            texto: resposta.texto,
          },
        ],
        fim ? continuar : renderFase,
      );
    },
    reduzMovimento.matches ? 300 : 1200,
  );
}

// --- barras, diário e final ---
// Round 2: três barras. Round 3: o coração das três amigas.
function listaDeIndicadores() {
  const rodadaId = rodadaAtual(
    conteudo,
    estado,
  )?.id;
  // Round 2, e também os ecos (encontros) que aparecem em outras rodadas, mostram as três barras.
  if (
    rodadaId === "round2" ||
    fase?.tipo === "encontro"
  ) {
    return [
      {
        chave: "bemEstar",
        rotulo: "Bem-estar",
        valor: estado.bemEstar,
        imagem: iconeBemEstar,
      },
      {
        chave: "redeApoio",
        rotulo: "Rede de apoio",
        valor: estado.redeApoio,
        imagem: iconeRede,
      },
      {
        chave: "exposicao",
        rotulo: "Exposição",
        valor: estado.exposicao,
        imagem: iconeExposicao,
      },
    ];
  }
  // Round 3: o coração das três amigas, com o da que está falando em destaque.
  if (
    rodadaId === "round3" &&
    fase?.amiga
  ) {
    return conteudo.personagens.map(
      (amiga) => ({
        chave: `coracao-${amiga.id}`,
        rotulo: `Coração de ${amiga.nome}`,
        nome: amiga.nome,
        valor:
          estado.coracoes[amiga.id],
        imagem: iconeCoracao,
        ativo: amiga.id === fase.amiga,
      }),
    );
  }
  return null;
}

function criarIndicadores(indicadores) {
  const aSerAnimado = [];

  const no = criar(
    "div",
    {
      class: `indicadores${indicadores[0].nome ? " indicadores-coracoes" : ""}`,
      "aria-label":
        "Indicadores do jogo",
    },
    null,
    indicadores.map(
      ({
        chave,
        rotulo,
        nome,
        valor,
        imagem,
        ativo,
      }) => {
        const percentual = Math.round(
          Math.max(
            0,
            Math.min(100, valor),
          ),
        );
        const anterior =
          indicadoresAnteriores?.[
            chave
          ];
        const diferenca =
          anterior === undefined
            ? 0
            : percentual - anterior;
        const preenchido = criar(
          "span",
          {
            class:
              "indicador-preenchido",
            style: `width:${diferenca && !reduzMovimento.matches ? anterior : percentual}%`,
          },
        );
        if (
          diferenca &&
          !reduzMovimento.matches
        )
          aSerAnimado.push([
            preenchido,
            percentual,
          ]);
        // Para a exposição, subir é ruim; para as outras, descer é ruim.
        const bom =
          chave === "exposicao"
            ? diferenca < 0
            : diferenca > 0;
        return criar(
          "span",
          {
            class: `indicador${diferenca ? " indicador-mudou" : ""}${ativo ? " indicador-ativo" : ""}`,
            title: `${rotulo}: ${percentual}%`,
          },
          null,
          [
            criar("img", {
              class: "indicador-icone",
              src: imagem.src,
              alt: "",
              "aria-hidden": "true",
            }),
            criar(
              "span",
              {
                class:
                  "indicador-coluna",
              },
              null,
              [
                ...(nome
                  ? [
                      criar(
                        "span",
                        {
                          class:
                            "indicador-nome",
                        },
                        nome,
                      ),
                    ]
                  : []),
                criar(
                  "span",
                  {
                    class:
                      "indicador-trilha",
                    role: "progressbar",
                    "aria-label":
                      rotulo,
                    "aria-valuemin":
                      "0",
                    "aria-valuemax":
                      "100",
                    "aria-valuenow":
                      String(
                        percentual,
                      ),
                  },
                  null,
                  [preenchido],
                ),
              ],
            ),
            ...(diferenca &&
            !reduzMovimento.matches
              ? [
                  criar(
                    "span",
                    {
                      class: `indicador-delta ${bom ? "indicador-delta-bom" : "indicador-delta-ruim"}`,
                      "aria-hidden":
                        "true",
                    },
                    `${diferenca > 0 ? "+" : ""}${diferenca}`,
                  ),
                ]
              : []),
          ],
        );
      },
    ),
  );
  // Dois quadros depois da inserção, a barra "corre" do valor antigo para o novo.
  requestAnimationFrame(() =>
    requestAnimationFrame(() => {
      for (const [
        barra,
        percentual,
      ] of aSerAnimado)
        barra.style.width = `${percentual}%`;
    }),
  );
  indicadoresAnteriores =
    Object.fromEntries(
      indicadores.map(
        ({ chave, valor }) => [
          chave,
          Math.round(
            Math.max(
              0,
              Math.min(100, valor),
            ),
          ),
        ],
      ),
    );
  return no;
}

function renderBarras() {
  barras.innerHTML = "";
  const indicadores =
    listaDeIndicadores();
  if (!indicadores) {
    indicadoresAnteriores = null;
    return;
  }
  barras.append(
    criarIndicadores(indicadores),
  );
}

// Faz o ícone do diário "pular" e acende uma bolinha até a jogadora abrir o diário.
let temporizadorAviso = null;
function esconderAvisoDoDiario() {
  clearTimeout(temporizadorAviso);
  avisoDiario.hidden = true;
}

function chamarAtencaoDoDiario() {
  botaoDiario.dataset.novo = "sim";
  avisoDiario.hidden = false;
  clearTimeout(temporizadorAviso);
  temporizadorAviso = setTimeout(
    esconderAvisoDoDiario,
    5000,
  );
  if (reduzMovimento.matches) return;
  botaoDiario.classList.remove(
    "chamando",
  );
  void botaoDiario.offsetWidth; // reinicia a animação se já estiver rodando
  botaoDiario.classList.add("chamando");
  botaoDiario.addEventListener(
    "animationend",
    () =>
      botaoDiario.classList.remove(
        "chamando",
      ),
    { once: true },
  );
}

function renderDiario() {
  diario.innerHTML = "";
  const descobertos = new Set(
    estado?.diario ?? [],
  );
  // O glossário só lista termos que a jogadora pode mesmo desbloquear: os que são resposta certa de alguma fase.
  const desbloqueaveis = new Set(
    conteudo.fases
      .map((f) => f.termoCorreto)
      .filter(Boolean),
  );
  const ids = Object.keys(
    conteudo.termos,
  ).filter((id) => desbloqueaveis.has(id));
  if (ids.length === 0) {
    diario.append(
      criar(
        "p",
        { class: "vazio" },
        "Nenhum termo ainda.",
      ),
    );
    return;
  }
  // Termos já aprendidos primeiro (na ordem em que a jogadora os descobriu); os outros ficam bloqueados.
  const ordem = [...descobertos].filter(
    (id) => ids.includes(id),
  );
  const novos = termosConhecidos
    ? ordem.filter(
        (id) =>
          !termosConhecidos.has(id),
      )
    : [];
  termosConhecidos = new Set(ordem);
  if (novos.length)
    chamarAtencaoDoDiario();
  for (const id of ordem) {
    const termo = conteudo.termos[id];
    diario.append(
      criar(
        "details",
        {
          class: `termo-glossario${novos.includes(id) ? " termo-novo" : ""}`,
          name: "glossario",
        },
        null,
        [
          criar(
            "summary",
            {},
            termo?.nome ?? id,
          ),
          criar(
            "div",
            {
              class:
                "termo-glossario-conteudo",
            },
            null,
            [
              criar(
                "section",
                {
                  class:
                    "cartao-glossario",
                },
                null,
                [
                  criar(
                    "h3",
                    {
                      class:
                        "visualmente-oculto",
                    },
                    "Definição",
                  ),
                  criar(
                    "p",
                    {},
                    termo?.definicao ??
                      "",
                  ),
                ],
              ),
              criar(
                "section",
                {
                  class:
                    "cartao-glossario",
                },
                null,
                [
                  criar(
                    "h3",
                    {
                      class:
                        "visualmente-oculto",
                    },
                    "Exemplo",
                  ),
                  criar(
                    "p",
                    {
                      class:
                        "glossario-fala",
                    },
                    termo?.exemplo
                      ?.fala ?? "",
                  ),
                  criar(
                    "p",
                    {},
                    termo?.exemplo
                      ?.contexto ?? "",
                  ),
                ],
              ),
            ],
          ),
        ],
      ),
    );
  }
  for (const id of ids.filter(
    (item) => !descobertos.has(item),
  )) {
    diario.append(
      criar(
        "div",
        {
          class:
            "termo-glossario termo-bloqueado",
        },
        null,
        [
          criar(
            "span",
            {},
            conteudo.termos[id]?.nome ??
              id,
          ),
          criar("img", {
            src: iconeCadeado.src,
            alt: "Bloqueado",
            class: "cadeado",
          }),
        ],
      ),
    );
  }
}

function mostrarFinal() {
  document.body.classList.remove(
    "na-capa",
    "em-cutscene",
  );
  cena.classList.remove(
    "cena-com-imagem",
  );
  const { final, epilogos } =
    calcularFinal(conteudo, estado);
  registrarFinal(final.id);
  barras.innerHTML = "";
  progressoFases.innerHTML = "";
  opcoes.innerHTML = "";
  rodadaNome.replaceChildren();
  cena.innerHTML = "";
  cena.append(
    criar(
      "div",
      {
        class:
          "cena-final cena-final-ilustrada",
      },
      null,
      [
        ...(final.imagem
          ? [
              criar("img", {
                class: "final-imagem",
                src: final.imagem,
                alt: "",
                style: `object-position:center ${final.enquadramento ?? 30}%`,
              }),
            ]
          : []),
        criar(
          "div",
          { class: "final-texto" },
          null,
          [
            criar(
              "h2",
              {},
              final.titulo,
            ),
            criar("p", {}, final.texto),
            criar(
              "ul",
              { class: "epilogos" },
              null,
              epilogos.map((e) =>
                criar(
                  "li",
                  { class: "epilogo" },
                  e.texto,
                ),
              ),
            ),
          ],
        ),
      ],
    ),
  );
  opcoes.append(
    botao("Jogar de novo", recomecar),
  );
  const verFinais = botao(
    "Meus finais",
    abrirFinais,
  );
  verFinais.classList.add(
    "opcao-secundaria",
  );
  opcoes.append(verFinais);
  localStorage.removeItem(CHAVE_SAVE);
}

function recomecar() {
  localStorage.removeItem(CHAVE_SAVE);
  aberturaPendente = null;
  estado = null;
  fase = null;
  resolvida = false;
  duplaEscolhida = null;
  barras.innerHTML = "";
  indicadoresAnteriores = null;
  termosConhecidos = null;
  rodadaExibida = null;
  delete botaoDiario.dataset.novo;
  esconderAvisoDoDiario();
  renderDiario();
  mostrarAviso();
}

function fecharDiario() {
  dialogoDiario.close();
  botaoDiario.setAttribute(
    "aria-expanded",
    "false",
  );
}

function abrirMenu() {
  dialogoMenu.showModal();
  botaoMenu.setAttribute(
    "aria-expanded",
    "true",
  );
  botaoMenuDiario.setAttribute(
    "aria-expanded",
    "true",
  );
  botaoMenuCreditos.setAttribute(
    "aria-expanded",
    "true",
  );
}

function fecharMenu() {
  botaoMenu.setAttribute(
    "aria-expanded",
    "false",
  );
  botaoMenuDiario.setAttribute(
    "aria-expanded",
    "false",
  );
  botaoMenuCreditos.setAttribute(
    "aria-expanded",
    "false",
  );
}

// ---------- inicialização ----------
botaoMenu.addEventListener(
  "click",
  abrirMenu,
);
botaoMenuDiario.addEventListener(
  "click",
  abrirMenu,
);
botaoMenuCreditos.addEventListener(
  "click",
  abrirMenu,
);
$("menu-fechar").addEventListener(
  "click",
  () => {
    dialogoMenu.close();
    fecharMenu();
  },
);
dialogoMenu.addEventListener(
  "close",
  fecharMenu,
);
dialogoMenu.addEventListener(
  "cancel",
  fecharMenu,
);
dialogoMenu.addEventListener(
  "click",
  (evento) => {
    if (evento.target === dialogoMenu) {
      dialogoMenu.close();
      fecharMenu();
    }
  },
);
$("menu-pausar").addEventListener(
  "click",
  () => {
    dialogoMenu.close();
    fecharMenu();
    $("pausa").showModal();
  },
);
// "Sair" volta para a capa; o progresso fica salvo e o JOGAR continua de onde parou.
$("menu-sair").addEventListener(
  "click",
  () => {
    dialogoMenu.close();
    fecharMenu();
    dialogoDiario.close();
    dialogoCreditos.close();
    dialogoFinais.close();
    mostrarAviso();
  },
);
$("menu-creditos").addEventListener(
  "click",
  () => {
    dialogoMenu.close();
    fecharMenu();
    abrirCreditos();
  },
);
$("menu-finais").addEventListener(
  "click",
  () => {
    dialogoMenu.close();
    fecharMenu();
    abrirFinais();
  },
);
$("finais-fechar").addEventListener(
  "click",
  () => dialogoFinais.close(),
);
$("finais-menu").addEventListener(
  "click",
  abrirMenu,
);
dialogoFinais.addEventListener(
  "click",
  (evento) => {
    if (evento.target === dialogoFinais)
      dialogoFinais.close();
  },
);
$("pausa-continuar").addEventListener(
  "click",
  () => $("pausa").close(),
);
$("diario-fechar").addEventListener(
  "click",
  fecharDiario,
);
botaoDiario.addEventListener(
  "click",
  () => {
    delete botaoDiario.dataset.novo;
    esconderAvisoDoDiario();
    dialogoDiario.showModal();
    botaoDiario.setAttribute(
      "aria-expanded",
      "true",
    );
  },
);
dialogoDiario.addEventListener(
  "close",
  () =>
    botaoDiario.setAttribute(
      "aria-expanded",
      "false",
    ),
);
dialogoDiario.addEventListener(
  "cancel",
  () =>
    botaoDiario.setAttribute(
      "aria-expanded",
      "false",
    ),
);
dialogoDiario.addEventListener(
  "click",
  (evento) => {
    if (evento.target === dialogoDiario)
      fecharDiario();
  },
);
$("pausa-recomecar").addEventListener(
  "click",
  () => {
    $("pausa").close();
    recomecar();
  },
);
$("creditos-fechar").addEventListener(
  "click",
  () => dialogoCreditos.close(),
);

if (carregar()) mostrarFase();
else mostrarAviso();

/* No desktop o jogo é um celular de 412x917 reduzido para caber na janela. */
function ajustarEscala() {
  const desktop =
    window.innerWidth >= 600;
  const escala = desktop
    ? Math.min(
        1,
        (window.innerHeight - 32) / 917,
        (window.innerWidth - 32) / 412,
      )
    : 1;
  document.documentElement.style.setProperty(
    "--escala",
    Math.max(escala, 0.3).toFixed(4),
  );
}
ajustarEscala();
window.addEventListener(
  "resize",
  ajustarEscala,
);
