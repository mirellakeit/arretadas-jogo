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

// Cria o estado inicial. Barras começam em 50; conhecimento e exposição começam em 0.
export function criarEstado(conteudo) {
  const coracoes = {};
  for (const p of conteudo.personagens)
    coracoes[p.id] = p.coracaoInicial;
  return {
    bemEstar: 50,
    redeApoio: 50,
    exposicao: 0,
    conhecimento: 0,
    prova: 0,
    diario: [],
    coracoes,
    contador: 0, // quantas fases já foram respondidas
    agenda: [], // ecos agendados: { id, vence }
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
      estado.agenda.findIndex(
        (e) =>
          e.vence <= estado.contador,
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
export function responderDiagnostica(
  conteudo,
  estado,
  fase,
  termoEscolhido,
) {
  const acertou =
    termoEscolhido ===
    fase.termoCorreto;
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
  } else {
    estado.conhecimento = Math.max(
      0,
      estado.conhecimento - 1,
    );
    estado.fila.push(fase.id); // a mesma ideia volta mais tarde, em outra cena
  }
  estado.contador += 1;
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
  estado.contador += 1;
  if (resposta.agenda) {
    estado.agenda.push({
      id: resposta.agenda.eco,
      vence:
        estado.contador +
        (resposta.agenda.apos ?? 2),
    });
  }
}

// --- Fase de conversa (Round 3) ---
export function responderConversa(
  conteudo,
  estado,
  fase,
  opcao,
) {
  let coracaoDelta = opcao.coracao ?? 0;
  let resultado = opcao.resultado ?? "";

  if (opcao.tipo === "dar_nome") {
    const acertou =
      opcao.termo === fase.termoCorreto;
    coracaoDelta = acertou
      ? (opcao.coracao ?? 5)
      : (opcao.coracaoErro ?? -10);
    resultado = acertou
      ? opcao.resultado
      : opcao.resultadoErro;
  }

  if (opcao.exigeProva)
    estado.prova = Math.max(
      0,
      estado.prova - 1,
    );
  estado.coracoes[fase.amiga] = limitar(
    estado.coracoes[fase.amiga] +
      coracaoDelta,
  );
  aplicarEfeitos(estado, opcao.efeitos);
  estado.contador += 1;
  return { resultado, coracaoDelta };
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

// Escolhe o primeiro final cuja condição bate. Se nenhum bater, usa o final com "padrao": true.
export function calcularFinal(
  conteudo,
  estado,
) {
  const valores = {
    bemEstar: estado.bemEstar,
    redeApoio: estado.redeApoio,
    exposicao: estado.exposicao,
    conhecimento: estado.conhecimento,
  };
  const final =
    conteudo.finais.find(
      (f) =>
        !f.padrao &&
        satisfaz(valores, f.condicao),
    ) ??
    conteudo.finais.find(
      (f) => f.padrao,
    );

  const epilogos =
    conteudo.personagens.map((p) => ({
      nome: p.nome,
      texto:
        estado.coracoes[p.id] >= 50
          ? p.epilogo.alto
          : p.epilogo.baixo,
    }));
  return { final, epilogos };
}
