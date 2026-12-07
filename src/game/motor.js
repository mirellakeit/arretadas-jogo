// src/game/motor.js
// REGRAS DO JOGO, sem nenhum HTML.
// Tudo aqui é função sobre o "estado" (um objeto simples). Por isso dá para testar com `npm test`.
// Para mudar como uma resposta afeta as barras, o valor vem do JSON; a regra de aplicação fica aqui.

const limitar = (
  valor,
  min = 0,
  max = 100,
) =>
  Math.max(min, Math.min(max, valor));

// A partir de quanto o coração de uma amiga conta como "alto" (epílogo bom e critério do final).
export const CORACAO_ALTO = 50;

// Cria o estado inicial: bem-estar 60, rede de apoio 30 e exposição 0. Os corações das amigas vêm de personagens.json.
export function criarEstado(conteudo) {
  const coracoes = {};
  for (const p of conteudo.personagens)
    coracoes[p.id] = p.coracaoInicial;
  return {
    bemEstar: 60,
    redeApoio: 30,
    exposicao: 0,
    conhecimento: 0,
    prova: 0,
    diario: [],
    coracoes,
    contador: 0, // quantas fases já foram respondidas
    agenda: [], // ecos agendados: { id, vence, rodada, aposNaRodada }
    respondidasNaRodada: 0, // fases respondidas desde o começo da rodada atual
    rodadaIndex: 0, // em qual rodada estamos (0 = primeira)
    fila: [], // ids das fases que ainda faltam nesta rodada
  };
}

export function rodadaAtual(
  conteudo,
  estado,
) {
  return (
    conteudo.rodadas[
      estado.rodadaIndex
    ] ?? null
  );
}

// Fases "normais" de uma rodada, em ordem. Fases marcadas com "agendada": true não entram aqui.
function fasesDaRodada(
  conteudo,
  rodada,
) {
  return conteudo.fases
    .filter(
      (f) =>
        f.rodada === rodada.id &&
        !f.agendada,
    )
    .sort((a, b) => a.ordem - b.ordem)
    .map((f) => f.id);
}

export function iniciarRodada(
  conteudo,
  estado,
) {
  const rodada = rodadaAtual(
    conteudo,
    estado,
  );
  estado.fila = rodada
    ? fasesDaRodada(conteudo, rodada)
    : [];
}

// Ao rejogar (quem já viu algum final), as perguntas do Round 1 que a jogadora já acertou em
// partidas anteriores são puladas: saem da fila e contam como aprendidas (barra de conhecimento
// e termo no glossário). As cenas de abertura dessas fases não somem: veja cenasDasPuladas.
// "dominadas" é a lista de ids de fases acertadas antes (guardada à parte do save, no main.js).
export function pularDominadas(
  conteudo,
  estado,
  dominadas = [],
) {
  const rodada = rodadaAtual(
    conteudo,
    estado,
  );
  estado.puladas = [];
  if (!rodada) return estado.puladas;
  for (const id of estado.fila) {
    const fase = conteudo.fasesPorId[id];
    if (
      fase?.tipo !== "diagnostica" ||
      !dominadas.includes(id)
    )
      continue;
    estado.puladas.push(id);
    estado.conhecimento += 1;
    if (
      !estado.diario.includes(
        fase.termoCorreto,
      )
    )
      estado.diario.push(
        fase.termoCorreto,
      );
  }
  estado.fila = estado.fila.filter(
    (id) => !estado.puladas.includes(id),
  );
  return estado.puladas;
}

// Cenas (cutscenes) das fases puladas, na ordem. O jogo as mostra antes de seguir,
// para a história de abertura não se perder.
export function cenasDasPuladas(
  conteudo,
  estado,
) {
  return (estado.puladas ?? []).flatMap(
    (id) =>
      conteudo.fasesPorId[id]?.cenas ??
      [],
  );
}

// Conta uma fase respondida (no jogo todo e na rodada atual).
function registrarResposta(estado) {
  estado.contador += 1;
  estado.respondidasNaRodada =
    (estado.respondidasNaRodada ?? 0) + 1;
}

// Um eco está pronto quando:
//   - tem "rodada": estamos nessa rodada e já foram respondidas "aposNaRodada" fases nela;
//   - senão: o contador geral chegou em "vence".
function ecoPronto(eco, estado, rodada) {
  if (eco.rodada)
    return (
      rodada.id === eco.rodada &&
      (estado.respondidasNaRodada ?? 0) >=
        (eco.aposNaRodada ?? 0)
    );
  return eco.vence <= estado.contador;
}

// Aplica um bloco de efeitos, como { "bemEstar": -5, "coracoes": { "ana": 10 } }.
export function aplicarEfeitos(
  estado,
  efeitos = {},
) {
  for (const [
    chave,
    valor,
  ] of Object.entries(efeitos)) {
    if (chave === "coracoes") {
      for (const [
        id,
        delta,
      ] of Object.entries(valor)) {
        estado.coracoes[id] = limitar(
          estado.coracoes[id] + delta,
        );
      }
    } else if (
      chave === "conhecimento"
    ) {
      estado.conhecimento = Math.max(
        0,
        estado.conhecimento + valor,
      );
    } else if (chave === "prova") {
      estado.prova = Math.max(
        0,
        estado.prova + valor,
      );
    } else if (chave in estado) {
      estado[chave] = limitar(
        estado[chave] + valor,
      );
    }
  }
}

function avancarRodada(
  conteudo,
  estado,
) {
  estado.rodadaIndex += 1;
  estado.respondidasNaRodada = 0;
  iniciarRodada(conteudo, estado);
}

// Decide qual é a próxima tela. Retorna a fase, ou null quando o jogo acabou.
// Ordem de prioridade:
//   1. fim da rodada por meta;
//   2. ecos que já venceram;
//   3. próxima fase da fila ou fim da rodada por fila vazia.
export function proximaFase(
  conteudo,
  estado,
) {
  while (
    rodadaAtual(conteudo, estado)
  ) {
    const rodada = rodadaAtual(
      conteudo,
      estado,
    );

    if (
      rodada.fim &&
      estado.conhecimento >=
        rodada.fim.conhecimento
    ) {
      avancarRodada(conteudo, estado);
      continue;
    }

    const vencido =
      estado.agenda.findIndex((e) =>
        ecoPronto(e, estado, rodada),
      );
    if (vencido >= 0) {
      const [evento] =
        estado.agenda.splice(
          vencido,
          1,
        );
      return conteudo.fasesPorId[
        evento.id
      ];
    }

    if (estado.fila.length === 0) {
      const restantes = fasesDaRodada(
        conteudo,
        rodada,
      );
      if (
        rodada.ciclo &&
        restantes.length > 0
      ) {
        estado.fila = restantes;
      } else {
        avancarRodada(conteudo, estado);
        continue;
      }
    }

    return conteudo.fasesPorId[
      estado.fila.shift()
    ];
  }
  return null;
}

// --- Fase diagnóstica (escolher o termo) ---
// Acertando ou errando, o termo é desbloqueado no glossário e a explicação aparece.
// A pergunta não se repete: o Round 1 é um tutorial curto.
export function responderDiagnostica(
  conteudo,
  estado,
  fase,
  termoEscolhido,
) {
  const acertou =
    termoEscolhido ===
    fase.termoCorreto;
  if (acertou) estado.conhecimento += 1;
  if (
    !estado.diario.includes(
      fase.termoCorreto,
    )
  )
    estado.diario.push(
      fase.termoCorreto,
    );
  registrarResposta(estado);
  return { acertou };
}

// --- Fase de encontro e eco (respostas com efeitos) ---

// Na fase dupla, a resposta depende de a jogadora ter nomeado o padrão certo.
export function respostasDaFase(
  fase,
  termoEscolhido = null,
) {
  if (!fase.dupla)
    return fase.respostas;
  if (
    termoEscolhido ===
    fase.dupla.correto
  )
    return fase.respostas;
  return (
    fase.respostasSemPista ??
    fase.respostas
  );
}

// Uma opção pode exigir prova guardada (exigeProva). Sem prova, ela fica desabilitada.
export function podeEscolher(
  estado,
  opcao,
) {
  return (
    !opcao.exigeProva ||
    estado.prova > 0
  );
}

export function responderFase(
  conteudo,
  estado,
  fase,
  resposta,
) {
  if (resposta.exigeProva)
    estado.prova = Math.max(
      0,
      estado.prova - 1,
    );
  aplicarEfeitos(
    estado,
    resposta.efeitos,
  );
  if (resposta.geraProva)
    estado.prova += 1;
  registrarResposta(estado);
  // "agenda" pode ser um eco ou uma lista de ecos:
  //   { "eco": "id", "apos": 2 }                          -> depois de 2 fases respondidas no jogo
  //   { "eco": "id", "rodada": "round3", "aposNaRodada": 1 } -> na rodada 3, depois de 1 fase dela
  for (const item of [].concat(
    resposta.agenda ?? [],
  )) {
    estado.agenda.push({
      id: item.eco,
      vence:
        estado.contador +
        (item.apos ?? 2),
      rodada: item.rodada ?? null,
      aposNaRodada:
        item.aposNaRodada ?? 0,
    });
  }
}

// --- Fase de conversa (Round 3) ---
// A jogadora escolhe o termo que nomeia o que a amiga viveu. Cada opção traz o quanto o
// coração da amiga muda ("coracao") e a resposta dela ("resposta"). Acertar desbloqueia o termo.
// Há duas tentativas: o primeiro erro custa só metade do coração e deixa tentar de novo; acertar
// na segunda tentativa rende 3/4 do coração; o segundo erro custa o valor inteiro e encerra a conversa.
export const TENTATIVAS_CONVERSA = 2;

export function responderConversa(
  conteudo,
  estado,
  fase,
  opcao,
) {
  estado.erros ??= {}; // saves antigos não têm este campo
  const erros = (estado.erros[fase.id] ??= []);
  const acertou =
    opcao.termo === fase.termoCorreto;
  const base =
    opcao.coracao ?? (acertou ? 40 : -15);
  let coracaoDelta = base;
  if (acertou && erros.length > 0)
    coracaoDelta = Math.round(base * 0.75);
  if (!acertou) {
    if (erros.length < TENTATIVAS_CONVERSA - 1)
      coracaoDelta = Math.trunc(base / 2);
    erros.push(opcao.termo);
  }
  estado.coracoes[fase.amiga] = limitar(
    estado.coracoes[fase.amiga] +
      coracaoDelta,
  );
  if (acertou) {
    estado.conhecimento += 1;
    if (
      !estado.diario.includes(
        fase.termoCorreto,
      )
    )
      estado.diario.push(
        fase.termoCorreto,
      );
  }
  aplicarEfeitos(estado, opcao.efeitos);
  registrarResposta(estado);
  return {
    acertou,
    coracaoDelta,
    resposta: opcao.resposta,
    // a conversa só continua se errou e ainda sobra tentativa
    fim: acertou || erros.length >= TENTATIVAS_CONVERSA,
    errados: [...erros],
  };
}

// --- Final ---

// Compara um valor com uma regra como ">50", "<=20".
export function satisfaz(
  valores,
  condicao = {},
) {
  return Object.entries(condicao).every(
    ([chave, regra]) => {
      const m =
        /^(>=|<=|>|<)\s*(-?\d+)$/.exec(
          regra,
        );
      if (!m) return false;
      const v = valores[chave];
      const n = Number(m[2]);
      switch (m[1]) {
        case ">":
          return v > n;
        case "<":
          return v < n;
        case ">=":
          return v >= n;
        case "<=":
          return v <= n;
        default:
          return false;
      }
    },
  );
}

// Escolhe o final pelo critério que está mais longe do ideal.
// Cada final de "falha" diz o que olhar e o limite, e pode trazer uma lista de critérios:
//   { "chave": "bemEstar", "minimo": 60 }       a barra deveria ficar acima do mínimo
//   { "chave": "exposicao", "maximo": 40 }      a barra deveria ficar abaixo do máximo
//   { "chave": "amigasProximas", "minimo": 2, "peso": 25 }
//       quantas amigas terminaram com o coração alto; "peso" multiplica a distância para ela
//       valer o mesmo que os pontos das barras (1 amiga a menos = 25 pontos).
// Se nenhum critério falhar, vale o final com "padrao": true. Empate: o que vem primeiro em finais.json.
export function calcularFinal(
  conteudo,
  estado,
) {
  const valores = {
    bemEstar: estado.bemEstar,
    redeApoio: estado.redeApoio,
    exposicao: estado.exposicao,
    conhecimento: estado.conhecimento,
    amigasProximas: Object.values(
      estado.coracoes,
    ).filter((v) => v >= CORACAO_ALTO)
      .length,
  };
  let final = null;
  let maiorFalta = 0;
  for (const candidato of conteudo.finais) {
    for (const falha of [].concat(
      candidato.falha ?? [],
    )) {
      const valor = valores[falha.chave];
      const distancia =
        falha.minimo !== undefined
          ? falha.minimo - valor
          : valor - falha.maximo;
      const falta =
        distancia * (falha.peso ?? 1);
      if (falta > maiorFalta) {
        maiorFalta = falta;
        final = candidato;
      }
    }
  }
  final ??= conteudo.finais.find(
    (f) => f.padrao,
  );

  const epilogos =
    conteudo.personagens.map((p) => ({
      nome: p.nome,
      texto:
        estado.coracoes[p.id] >= CORACAO_ALTO
          ? p.epilogo.alto
          : p.epilogo.baixo,
    }));
  return { final, epilogos };
}
