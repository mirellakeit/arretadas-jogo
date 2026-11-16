# Como editar o conteúdo do jogo

Este guia mostra cada arquivo de conteúdo, com um modelo pronto e a explicação de cada campo.
Copie um modelo, troque os valores e rode `npm run validar`.

**Regras gerais dos arquivos JSON**
- Texto entre aspas duplas `"assim"`. Não use aspas duplas dentro do texto; use aspas curvas: “assim”.
- Não pode sobrar vírgula depois do último item de uma lista ou objeto.
- Os `id`s precisam ser únicos e não podem ter espaço (use hífen: `r2-colega-turma`).
- Use o validador: `npm run validar`. Ele diz o arquivo e a linha do problema.

---

## 1. Fase diagnóstica (`src/data/fases/`)

Usada no Round 1. A jogadora escolhe o termo que descreve a situação.

```json
{
  "id": "r1-exemplo",
  "rodada": "round1",
  "ordem": 5,
  "tipo": "diagnostica",
  "contexto": "Grupo da turma",
  "imagem": "/imagens/cenas/grupo.svg",
  "estimulo": "“Você sempre exagera quando fala disso.”",
  "termoCorreto": "gaslighting",
  "opcoes": ["gaslighting", "sexismo", "redpill", "estereotipo"],
  "explicacaoErro": "Essa fala faz você duvidar da sua própria percepção. Esse padrão tem nome."
}
```

| Campo | O que é |
|---|---|
| `id` | Nome único da fase |
| `rodada` | `round1`, `round2` ou `round3` |
| `ordem` | Número que define a ordem dentro da rodada (1, 2, 3…) |
| `tipo` | `diagnostica` |
| `contexto` | Texto pequeno no topo (onde acontece) |
| `imagem` | Caminho da ilustração (opcional) |
| `estimulo` | A frase que aparece na tela |
| `termoCorreto` | O `id` do termo certo, que deve existir em `termos.json` |
| `opcoes` | Os termos oferecidos (inclua o correto) |
| `explicacaoErro` | O que aparece quando a jogadora erra |

---

## 2. Fase de encontro (`src/data/fases/`)

Usada no Round 2. Um inimigo escreve algo, e a jogadora escolhe uma resposta.

```json
{
  "id": "r2-exemplo",
  "rodada": "round2",
  "ordem": 6,
  "tipo": "encontro",
  "inimigo": "colega-turma",
  "contexto": "Seu post sobre um projeto",
  "respostas": [
    {
      "texto": "Perguntar em público, com calma",
      "efeitos": { "bemEstar": 5, "exposicao": 10 },
      "resultado": "A turma toma partido. Você ganha voz, mas fica exposta."
    },
    {
      "texto": "Chamar no privado",
      "efeitos": {},
      "agenda": { "eco": "r2-eco-exemplo", "apos": 2 },
      "resultado": "Você resolveu em particular. O resultado ainda não aparece."
    }
  ]
}
```

| Campo | O que é |
|---|---|
| `inimigo` | O `id` de um arquivo em `inimigos/` |
| `respostas` | Lista de 2 ou 3 opções |
| `texto` | O que a jogadora lê no botão |
| `efeitos` | Como a resposta mexe nas barras (veja a tabela de efeitos abaixo) |
| `geraProva` | `true` faz a resposta guardar uma prova (ex.: print com data) |
| `exigeProva` | `true` deixa a opção disponível só se houver prova guardada |
| `agenda` | Agenda um eco: `eco` é o `id` da fase, `apos` é quantas fases depois ela aparece |
| `resultado` | O texto que aparece depois da escolha |

**Fase dupla** (a jogadora nomeia o padrão antes de reagir): adicione `dupla` e `respostasSemPista`.

```json
"dupla": {
  "pergunta": "Qual é o padrão nessa mensagem?",
  "opcoes": ["gaslighting", "mansplaining", "sexismo", "redpill"],
  "correto": "gaslighting"
},
"respostas": [ ... as respostas quando ela acerta ... ],
"respostasSemPista": [ ... as respostas quando ela erra, sem a informação extra ... ]
```

---

## 3. Eco (`src/data/fases/`)

Um eco é uma fase de encontro que **não entra na fila normal**: ele só aparece quando é agendado por uma resposta. Para isso, use `"agendada": true`.

```json
{
  "id": "r2-eco-exemplo",
  "rodada": "round2",
  "ordem": 0,
  "tipo": "encontro",
  "agendada": true,
  "inimigo": "conta-anonima",
  "contexto": "Uma nova onda de comentários",
  "respostas": [ ... ]
}
```

O `id` do eco precisa ser o mesmo que aparece em `agenda.eco` na fase que o agenda.

---

## 4. Conversa com uma amiga (`src/data/fases/`)

Usada no Round 3. Três tipos de opção: `ouvir`, `dar_nome` e `agir_junto`.

```json
{
  "id": "r3-exemplo",
  "rodada": "round3",
  "ordem": 3,
  "tipo": "conversa",
  "amiga": "ana",
  "contexto": "Intervalo do estágio",
  "fala": "Um colega me interrompeu durante a reunião.",
  "termoCorreto": "manterrupting",
  "opcoes": [
    {
      "tipo": "ouvir",
      "texto": "Ouvir e perguntar o que aconteceu",
      "coracao": 10,
      "efeitos": { "bemEstar": -2 },
      "resultado": "Ela conta mais detalhes."
    },
    {
      "tipo": "dar_nome",
      "termo": "manterrupting",
      "texto": "Nomear: interrupção repetida",
      "coracao": 5,
      "resultado": "Ela respira aliviada.",
      "resultadoErro": "Ela responde: “não acho que se encaixe, mas obrigada.”",
      "efeitos": { "bemEstar": -2 }
    },
    {
      "tipo": "agir_junto",
      "texto": "Agir junto: levar o caso à coordenação",
      "exigeProva": true,
      "coracao": 15,
      "efeitos": { "bemEstar": -3, "redeApoio": 5 },
      "resultado": "Vocês levam o caso juntas."
    }
  ]
}
```

| Campo | O que é |
|---|---|
| `amiga` | O `id` de `personagens.json` |
| `fala` | O que a amiga diz |
| `tipo` da opção | `ouvir`, `dar_nome` ou `agir_junto` |
| `termo` | Só em `dar_nome`: o termo que essa opção representa |
| `coracao` | Quanto o coração da amiga muda (ex.: 10 sobe, -10 desce) |
| `coracaoErro` | Só em `dar_nome` errado: quanto o coração desce (padrão: -10) |
| `resultadoErro` | Só em `dar_nome` errado: a reação da amiga |

---

## 5. Inimigo (`src/data/inimigos/`)

Um arquivo por inimigo. É o "comentário maldoso" que aparece no card.

```json
{
  "id": "colega-turma",
  "nome": "Colega da turma",
  "handle": "@colegadaturma",
  "curtidas": 31,
  "canal": "post do seu projeto",
  "avatar": "/imagens/personagens/colega.svg",
  "comentario": "Muié na net kkkkkk"
}
```

Use o mesmo `id` no campo `inimigo` das fases.

---

## 6. Amiga (`personagens.json`)

Uma lista. Cada amiga tem o coração inicial e dois epílogos.

```json
{
  "id": "ana",
  "nome": "Ana",
  "coracaoInicial": 50,
  "avatar": "/imagens/personagens/ana.svg",
  "epilogo": {
    "alto": "Ana voltou a participar das reuniões.",
    "baixo": "Ana se afastou dos grupos."
  }
}
```

O epílogo `alto` aparece se o coração for 50 ou mais no fim, e o `baixo` se for menos.

---

## 7. Termo (`termos.json`)

Um objeto onde a chave é o `id` do termo.

```json
"sexismo": {
  "nome": "Sexismo",
  "definicao": "Tratar pessoas de forma desigual ou hostil por causa do gênero."
}
```

---

## 8. Rodada (`rodadas.json`)

Uma lista com três rodadas, na ordem em que acontecem.

| Campo | O que é |
|---|---|
| `id` | `round1`, `round2` ou `round3` (é o que as fases usam em `rodada`) |
| `nome` | O nome mostrado |
| `visiveis` | Quais barras aparecem: `conhecimento`, `bemEstar`, `redeApoio`, `exposicao`, `coracoes` |
| `fim` | Meta que encerra a rodada, ex.: `{ "conhecimento": 10 }` |
| `ciclo` | `true` faz as fases voltarem quando acabam (usado na rodada 1) |

---

## 9. Finais (`finais.json`)

Uma lista. O jogo escolhe o **primeiro** final cuja condição bate.

```json
{
  "id": "final-a",
  "titulo": "Rede de cuidado",
  "texto": "Você não está sozinha.",
  "condicao": { "bemEstar": ">50", "redeApoio": ">50", "exposicao": "<50" }
}
```

- Valores possíveis em `condicao`: `bemEstar`, `redeApoio`, `exposicao`, `conhecimento`.
- Operadores: `>`, `<`, `>=`, `<=`. Ex.: `">=60"`.
- Deve existir um final com `"padrao": true`, usado quando nenhum outro bate.
- Ordem importa: coloque os finais mais específicos antes.

---

## Tabela de efeitos

| Chave | Efeito | Limite |
|---|---|---|
| `bemEstar` | Bem-estar da protagonista | 0 a 100 |
| `redeApoio` | Rede de apoio | 0 a 100 |
| `exposicao` | Exposição pública | 0 a 100 |
| `conhecimento` | Conhecimento (só faz sentido no Round 1) | mínimo 0 |
| `prova` | Quantas provas guardadas (mínimo 0) | — |
| `coracoes` | Objeto com o `id` da amiga e o quanto muda, ex.: `{ "ana": 10 }` | 0 a 100 |

Valores positivos somam, negativos subtraem. Os valores são palpites iniciais: ajuste pelo teste com pessoas.

---

## Imagens

- Coloque o arquivo em `public/imagens/cenas/` (fundos) ou `public/imagens/personagens/` (avatares).
- No JSON, escreva o caminho começando com `/imagens/`. Exemplo: `"imagem": "/imagens/cenas/dm.svg"`.
- Formatos: SVG (preferido), PNG, JPG, WebP. Tamanho sugerido: 800 × 500 px (cenas) e 120 × 120 px (avatares).
- Se o campo `imagem` não existir, a cena fica sem ilustração.
