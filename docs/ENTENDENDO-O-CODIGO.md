# Entendendo o código, linha por linha

Este documento foi escrito para quem está começando em programação. Ele explica:

1. as ideias básicas que aparecem no código;
2. por que o jogo é, essencialmente, um **leitor e manipulador de arquivos JSON**;
3. as estruturas de dados (como as informações são organizadas na memória);
4. cada função dos três arquivos principais, com os números de linha, para você acompanhar no editor.

Os números de linha se referem aos arquivos como estão nesta versão do projeto:
`src/game/conteudo.js`, `src/game/motor.js` e `src/game/main.js`.

Se você não sabe algo, volte ao capítulo 1. Se estiver lendo o código e algo não fizer sentido, procure no glossário, no fim do documento.

---

## Capítulo 1. Conceitos básicos

Antes de ler o código, vale entender algumas peças. Cada uma aparece várias vezes.

### 1.1 Variável

Variável é um nome que guarda um valor.

```js
const nome = 'Ana';   // const: o nome não pode ser trocado por outro valor
let pontos = 0;       // let: o valor pode mudar depois
pontos = pontos + 1;  // agora pontos vale 1
```

No projeto, quase tudo é `const`. Só usamos `let` quando o valor realmente muda.

### 1.2 Texto, número, verdadeiro e falso

```js
'olá'      // texto (string), entre aspas
10         // número
true       // verdadeiro
false      // falso
null       // "não há valor aqui"
undefined  // "ainda não foi definido"
```

### 1.3 Objeto

Objeto é um conjunto de pares **chave: valor**, entre chaves `{ }`. Pense numa ficha.

```js
const ficha = {
  nome: 'Ana',
  idade: 22,
  curso: 'SMD',
};

ficha.nome;        // 'Ana'     (acessa pelo ponto)
ficha['idade'];    // 22        (acessa pelos colchetes, útil quando o nome vem de uma variável)
```

Objetos podem ter outros objetos dentro. Isso é a base de quase todos os dados do jogo.

### 1.4 Array (lista)

Array é uma lista ordenada, entre colchetes `[ ]`. A primeira posição é a **0**.

```js
const cores = ['azul', 'verde', 'roxo'];
cores[0];          // 'azul'
cores.length;      // 3 (quantos itens tem)
```

### 1.5 Função

Função é um bloco de código com um nome, que recebe **parâmetros** (entradas) e pode devolver um **retorno** (saída).

```js
function somar(a, b) {   // a e b são parâmetros
  return a + b;          // return devolve o resultado
}

const total = somar(2, 3);   // total vale 5
```

Quando uma função não usa `return`, ela devolve `undefined`. Algumas funções fazem coisas (mudam um valor, desenham na tela) em vez de devolver algo.

### 1.6 Arrow function (função seta)

É outro jeito de escrever função, mais curto. Aparece muito no projeto.

```js
const dobrar = (n) => n * 2;      // igual a: function dobrar(n) { return n * 2; }
```

Se o corpo tem mais de uma linha, usamos chaves e `return`.

### 1.7 Condicional: `if`, `else`

```js
if (pontos >= 10) {
  console.log('passou');
} else {
  console.log('ainda não');
}
```

### 1.8 Laço: `for` e `while`

`for` repete uma coisa para cada item de uma lista:

```js
for (const cor of cores) {
  console.log(cor);     // imprime azul, verde, roxo
}
```

`while` repete enquanto a condição for verdadeira:

```js
while (pontos < 10) {
  pontos = pontos + 1;  // repete até pontos chegar a 10
}
```

### 1.9 Operadores que aparecem muito

| Símbolo | Significado | Exemplo |
|---|---|---|
| `===` | igual (com o tipo) | `3 === 3` é verdadeiro |
| `!==` | diferente | `3 !== 4` é verdadeiro |
| `>=` `<=` `>` `<` | comparação | `5 >= 5` é verdadeiro |
| `&&` | e (as duas condições) | `true && false` é falso |
| `\|\|` | ou (uma das duas) | `true \|\| false` é verdadeiro |
| `!` | não (inverte) | `!true` é falso |
| `??` | "se for vazio, use o outro" | `null ?? 5` vale 5, mas `0 ?? 5` vale 0 |
| `?.` | "acesse só se existir" | `obj?.nome` não dá erro se `obj` for `null` |
| `` `texto ${valor}` `` | texto com valores dentro | `` `Oi, ${nome}` `` |

Atenção ao `??`. Ele só troca `null` e `undefined`. Zero é um valor válido e não é trocado. Isso é importante no projeto: uma resposta com `"coracao": 0` precisa continuar valendo zero.

### 1.10 Métodos úteis de array

Um **método** é uma função que pertence a um valor. Para arrays:

| Método | O que faz | Exemplo |
|---|---|---|
| `.push(x)` | adiciona `x` no fim | `lista.push('a')` |
| `.shift()` | remove e devolve o **primeiro** item | `const primeiro = lista.shift()` |
| `.splice(i, 1)` | remove 1 item na posição `i` e devolve o removido (dentro de uma lista) | `lista.splice(2, 1)` |
| `.includes(x)` | verdadeiro se `x` está na lista | `lista.includes('a')` |
| `.filter(f)` | nova lista só com os itens em que `f` devolve verdadeiro | `lista.filter((n) => n > 2)` |
| `.map(f)` | nova lista com `f` aplicada a cada item | `lista.map((n) => n * 2)` |
| `.find(f)` | o **primeiro** item em que `f` devolve verdadeiro (ou `undefined`) | `lista.find((n) => n > 2)` |
| `.findIndex(f)` | a **posição** do primeiro item que passa em `f` (ou `-1`) | `lista.findIndex((n) => n > 2)` |
| `.sort(f)` | ordena a lista | `lista.sort((a, b) => a - b)` |
| `.every(f)` | verdadeiro se **todos** passam em `f` | `lista.every((n) => n > 0)` |

Note que `filter`, `map`, `find` e `every` **não mudam a lista original**. Já `push`, `shift` e `splice` **mudam**.

### 1.11 Módulos: `import` e `export`

Um arquivo pode "exportar" coisas para outros arquivos usarem. Esses usam o que é exportado:

```js
// motor.js
export function criarEstado() { ... }   // outros arquivos podem usar esta função

// main.js
import { criarEstado } from './motor.js';   // pega a função de outro arquivo
```

`./` significa "nesta pasta". `../` significa "uma pasta acima".

### 1.12 JSON

JSON é um formato de texto para guardar dados. Ele parece um objeto JavaScript, com algumas regras:

- as chaves e os textos ficam entre aspas duplas `"assim"`;
- não há comentário dentro;
- não pode sobrar vírgula depois do último item.

```json
{
  "nome": "Ana",
  "idade": 22,
  "tags": ["SMD", "jogos"],
  "ativa": true
}
```

Você pode ler um JSON com `JSON.parse(texto)` (de texto para objeto) e transformar um objeto em texto com `JSON.stringify(objeto)` (de objeto para texto).

### 1.13 DOM e eventos

O **DOM** é a representação da página HTML dentro do navegador. Cada elemento (um parágrafo, um botão) é um objeto que o JavaScript pode criar, mudar e remover.

```js
const p = document.createElement('p');  // cria um parágrafo
p.textContent = 'Olá';                  // coloca o texto dentro
document.body.append(p);                // coloca o parágrafo na página
```

Um **evento** é algo que acontece: um clique, por exemplo. Ligamos uma função a ele:

```js
botao.addEventListener('click', () => {
  console.log('clicou');
});
```

### 1.14 `localStorage`

É uma pequena "gaveta" do navegador, que guarda textos e continua lá quando a página é fechada e reaberta. O jogo usa essa gaveta para salvar o progresso.

---

## Capítulo 2. A ideia central: o jogo lê JSON

Esta é a decisão mais importante do projeto, e ela explica por que a organização parece estranha no começo.

### 2.1 Duas perguntas diferentes

Todo jogo responde a duas perguntas:

1. **O que acontece na história?** (texto, personagens, comentários, termos, finais)
2. **Como as coisas mudam?** (quanto sobe uma barra, quando a rodada acaba, qual final aparece)

No nosso projeto, a primeira pergunta é respondida pelos **arquivos JSON**. A segunda é respondida pelo **código** (`motor.js`). E a terceira, de como mostrar na tela, é respondida por `main.js`.

### 2.2 A analogia da receita

Pense em um restaurante:

| No restaurante | No jogo | Arquivo |
|---|---|---|
| A receita (ingredientes e passos) | O conteúdo: fases, comentários, finais | `src/data/*.json` |
| O cozinheiro, que sabe as técnicas | As regras: como uma escolha muda uma barra | `src/game/motor.js` |
| O garçom, que traz o prato à mesa | A tela: o que aparece no navegador | `src/game/main.js` |

Se você quer um prato diferente, mude a **receita**, não a técnica do cozinheiro. É exatamente isso que a equipe pode fazer: criar um JSON novo e o jogo "cozinha" a fase sozinho.

### 2.3 O que ganhamos com isso

- **Quem escreve não precisa programar.** Basta copiar um JSON e mudar os textos.
- **Dá para testar as regras sem a tela.** O `motor.js` não sabe nada de HTML.
- **Dá para revisar o conteúdo sem medo.** Um texto mal escrito não quebra o código.
- **Um mesmo motor serve para muitas histórias.** Trocar o conteúdo muda o jogo.

### 2.4 Um exemplo concreto: uma fase, três lugares

Esta é a fase `01-r1-gaslighting.json`:

```json
{
  "id": "r1-gaslighting",
  "rodada": "round1",
  "ordem": 1,
  "tipo": "diagnostica",
  "contexto": "DM privada",
  "imagem": "/imagens/cenas/dm.svg",
  "estimulo": "“Você tá surtando à toa, ninguém disse isso, para de inventar.”",
  "termoCorreto": "gaslighting",
  "opcoes": ["mansplaining", "gaslighting", "redpill", "sexismo"],
  "explicacaoErro": "Aqui a pessoa tenta fazer você duvidar do que viu."
}
```

Cada campo é lido por um lugar diferente do código:

| Campo | Quem lê | Para quê |
|---|---|---|
| `id` | `conteudo.js` e `motor.js` | Identificar a fase (é a "etiqueta" dela) |
| `rodada` | `motor.js` (`fasesDaRodada`) | Decidir em qual rodada a fase entra |
| `ordem` | `motor.js` (`fasesDaRodada`) | Decidir a ordem dentro da rodada |
| `tipo` | `main.js` (`renderFase`) | Decidir qual tela desenhar |
| `contexto`, `imagem`, `estimulo` | `main.js` (`renderDiagnostica`) | Desenhar a cena |
| `termoCorreto` | `motor.js` (`responderDiagnostica`) | Saber qual resposta conta como acerto |
| `opcoes` | `main.js` (`renderDiagnostica`) | Criar os botões |
| `explicacaoErro` | `main.js` (`onDiagnostica`) | Mostrar o motivo quando erra |

O mesmo arquivo, sem nenhuma mudança, serve para o motor decidir a ordem, para a tela desenhar e para a regra calcular o acerto. Essa é a força do modelo.

---

## Capítulo 3. As estruturas de dados

Estrutura de dados é o formato em que a informação fica guardada na memória enquanto o jogo roda. Aqui estão todas as que importam.

### 3.1 `conteudo`: tudo que foi lido dos JSON

Montado em `conteudo.js`. Tem esta forma (valores de exemplo, encurtados):

```js
conteudo = {
  rodadas: [                          // lista com 3 rodadas
    { id: 'round1', visiveis: ['conhecimento'], fim: { conhecimento: 10 }, ciclo: true, ... },
    { id: 'round2', visiveis: ['bemEstar', 'redeApoio', 'exposicao'] },
    { id: 'round3', visiveis: ['coracoes', 'bemEstar'] },
  ],
  fases: [ { id: 'r1-gaslighting', ... }, { id: 'r1-mansplaining', ... }, ... ],
  fasesPorId: { 'r1-gaslighting': { ... }, 'r2-primo': { ... }, ... },
  inimigosPorId: { 'colega-turma': { ... }, 'primo': { ... }, ... },
  personagens: [ { id: 'ana', ... }, { id: 'bia', ... }, { id: 'luiza', ... } ],
  personagensPorId: { ana: { ... }, bia: { ... }, luiza: { ... } },
  termos: { gaslighting: { nome: 'Gaslighting', definicao: '...' }, ... },
  finais: [ { id: 'final-a', ... }, { id: 'final-b', ... }, { id: 'final-c', padrao: true } ],
};
```

Repare que algumas coisas aparecem **duas vezes**: como lista (`fases`) e como dicionário por id (`fasesPorId`). A lista serve para percorrer tudo, por exemplo ao montar a fila. O dicionário serve para achar uma coisa pelo nome, com `conteudo.fasesPorId['r2-primo']`, sem percorrer a lista inteira.

### 3.2 `estado`: o que muda durante a partida

Criado em `criarEstado` (motor.js, linhas 9 a 26). Um exemplo depois de algumas jogadas:

```js
estado = {
  bemEstar: 42,
  redeApoio: 60,
  exposicao: 15,
  conhecimento: 3,
  prova: 1,
  diario: ['gaslighting', 'sexismo'],   // termos acertados
  coracoes: { ana: 60, bia: 50, luiza: 50 },
  contador: 7,                          // 7 fases já respondidas
  agenda: [ { id: 'r2-eco-colega-print', vence: 9 } ],  // ecos marcados
  rodadaIndex: 1,                       // 1 = round2
  fila: ['r2-dupla-dm', 'r2-pico']     // fases que ainda faltam
};
```

Cada campo tem um papel:

| Campo | Tipo | Quem mexe nele | Para quê |
|---|---|---|---|
| `bemEstar`, `redeApoio`, `exposicao` | número de 0 a 100 | `aplicarEfeitos`, `responderFase` | Barras principais |
| `conhecimento` | número, mínimo 0 | `responderDiagnostica`, `aplicarEfeitos` | Medir o aprendizado do Round 1 |
| `prova` | número, mínimo 0 | `responderFase`, `responderConversa` | Quantas provas a jogadora guardou |
| `diario` | lista de textos | `responderDiagnostica` | Termos já acertados |
| `coracoes` | objeto (id da amiga → número) | `responderConversa`, `aplicarEfeitos` | Relação com cada amiga |
| `contador` | número | `responderFase`, `responderConversa`, `responderDiagnostica` | Relógio do jogo (conta fases respondidas) |
| `agenda` | lista de objetos `{ id, vence }` | `responderFase` | Ecos prometidos, com o momento de aparecer |
| `rodadaIndex` | número (0, 1 ou 2) | `avancarRodada` | Em qual rodada estamos |
| `fila` | lista de textos (ids de fases) | `iniciarRodada`, `proximaFase`, `responderDiagnostica` | Próximas fases da rodada |

Note que o estado **não contém textos das fases**. Ele guarda só ids. O texto fica no `conteudo`. Essa separação evita duplicar informação e facilita salvar o progresso: o estado é pequeno e simples.

### 3.3 Fase: a estrutura mais importante

Uma fase é um objeto do JSON. Ela existe em três formas:

**a) Diagnóstica** (`tipo: "diagnostica"`): a jogadora escolhe um termo.
- campos: `termoCorreto`, `opcoes`, `estimulo`, `explicacaoErro`.

**b) Encontro** (`tipo: "encontro"`): um inimigo escreve e a jogadora escolhe uma resposta.
- campos: `inimigo`, `respostas` (lista), e opcionalmente `dupla`, `respostasSemPista`.

**c) Conversa** (`tipo: "conversa"`): uma amiga fala e a jogadora escolhe uma opção de cuidado.
- campos: `amiga`, `fala`, `opcoes` (lista), `termoCorreto`.

Fases com `"agendada": true` são fases que **não entram na fila normal**. Elas só aparecem quando um eco as agenda.

### 3.4 Resposta e efeito

Uma **resposta** (dentro de `respostas`) é um objeto assim:

```js
{
  texto: 'Perguntar em público, com calma',       // o que aparece no botão
  efeitos: { bemEstar: 5, exposicao: 10 },         // o que muda
  resultado: 'A turma toma partido.',             // o que aparece depois
  geraProva: false,                                // opcional: ganha uma prova
  exigeProva: false,                               // opcional: precisa de prova para escolher
  agenda: { eco: 'r2-eco-colega-print', apos: 2 }  // opcional: marca um eco
}
```

Um **efeito** é um par chave: valor. A chave diz **qual** coisa muda, e o valor diz **quanto**:

```js
{ bemEstar: 5 }                  // soma 5 ao bem-estar
{ bemEstar: -10 }                // subtrai 10
{ coracoes: { ana: -10 } }       // subtrai 10 do coração da Ana (note o objeto dentro)
```

### 3.5 Agenda (ecos marcados)

Cada item da agenda é:

```js
{ id: 'r2-eco-colega-print', vence: 9 }
```

- `id`: qual fase aparecer.
- `vence`: o valor que o `contador` precisa atingir para a fase aparecer.

Se a agenda tem `vence: 9` e o `contador` está em 7, a fase ainda não aparece. Quando o `contador` chega a 9, aparece.

### 3.6 Opção de conversa

```js
{
  tipo: 'dar_nome',                       // 'ouvir', 'dar_nome' ou 'agir_junto'
  termo: 'manterrupting',                 // só em dar_nome: qual termo esta opção representa
  texto: 'Nomear: interrupção repetida',
  coracao: 5,                             // quanto o coração da amiga muda (se acertar)
  coracaoErro: -10,                       // opcional: quanto muda se errar (padrão -10)
  resultado: 'Ela respira aliviada.',
  resultadoErro: 'Ela responde: “não acho que se encaixe.”',
  efeitos: { bemEstar: -2 },
  exigeProva: false
}
```

### 3.7 Rodada, final, personagem, inimigo, termo

**Rodada** (um item de `rodadas.json`):
```js
{ id: 'round1', nome: 'Round 1 · Reconhecer', visiveis: ['conhecimento'],
  fim: { conhecimento: 10 }, ciclo: true }
```
`fim` é a meta. `ciclo` diz se as fases voltam quando acabam. `visiveis` diz quais barras aparecem.

**Final**:
```js
{ id: 'final-a', titulo: 'Rede de cuidado', texto: '...',
  condicao: { bemEstar: '>50', redeApoio: '>50', exposicao: '<50' } }
```
`condicao` é um conjunto de regras em texto. O final padrão tem `padrao: true`.

**Personagem** (amiga):
```js
{ id: 'ana', nome: 'Ana', coracaoInicial: 50, avatar: '/imagens/personagens/ana.svg',
  epilogo: { alto: '...', baixo: '...' } }
```

**Inimigo**:
```js
{ id: 'colega-turma', nome: 'Colega da turma', handle: '@colegadaturma', curtidas: 31,
  canal: 'post do seu projeto', avatar: '/imagens/personagens/colega.svg',
  comentario: 'Muié na net kkkkkk' }
```

**Termo** (dentro de `termos.json`, que é um objeto por id):
```js
termos.gaslighting = { nome: 'Gaslighting', definicao: 'Fazer alguém duvidar...' }
```

### 3.8 Tabela de resumo

| Estrutura | Formato | Onde é definida |
|---|---|---|
| `conteudo` | objeto com listas e dicionários | `conteudo.js` |
| `estado` | objeto simples, que pode virar JSON | `motor.js` (`criarEstado`) |
| fase | objeto vindo de um arquivo `.json` | `src/data/fases/` |
| resposta | objeto dentro da lista `respostas` | dentro de uma fase |
| efeito | par chave-valor | dentro de uma resposta |
| agenda | lista de `{ id, vence }` | dentro do `estado` |
| rodada, final, personagem, inimigo, termo | objetos vindos de JSON | `src/data/` |

---

## Capítulo 4. `conteudo.js` (29 linhas)

Este arquivo tem uma única função: juntar tudo o que está nos JSON em um único objeto chamado `conteudo`.

### Linhas 4 a 8: importar os JSON pequenos

```js
import rodadas from '../data/rodadas.json';
import personagens from '../data/personagens.json';
import termos from '../data/termos.json';
import finais from '../data/finais.json';
```

- `import ... from '...'` pega o conteúdo de um arquivo.
- `rodadas` (e os outros nomes) passa a ser o conteúdo já convertido em objeto ou lista.
- `'../data/'` sobe uma pasta e entra em `data`.

Esses arquivos têm um único conteúdo fixo, por isso são importados um a um, pelo nome.

### Linhas 10 a 12: ler pastas inteiras

```js
const modulosDeFases = import.meta.glob('../data/fases/*.json', { eager: true, import: 'default' });
const modulosDeInimigos = import.meta.glob('../data/inimigos/*.json', { eager: true, import: 'default' });
```

- `import.meta.glob` é um recurso do Vite, a ferramenta que o Astro usa por baixo. Ele procura **todos** os arquivos que combinam com o padrão `*.json` dentro da pasta.
- `eager: true` quer dizer "carregue agora", e não "carregue quando precisar".
- `import: 'default'` quer dizer "traga o conteúdo do JSON, não o arquivo em si".
- O resultado é um **objeto**, em que cada chave é o caminho do arquivo e cada valor é o conteúdo dele. Exemplo:

```js
modulosDeFases = {
  '../data/fases/01-r1-gaslighting.json': { id: 'r1-gaslighting', ... },
  '../data/fases/02-r1-mansplaining.json': { id: 'r1-mansplaining', ... },
  ...
}
```

É por isso que **criar um arquivo novo na pasta basta**: o `glob` o encontra sozinho. Nenhuma linha de código precisa ser editada.

### Linha 14: a função `porId`

```js
const porId = (lista) => Object.fromEntries(lista.map((item) => [item.id, item]));
```

Lendo de dentro para fora:

1. `lista.map((item) => [item.id, item])`: para cada item da lista, cria um par `[id, item]`. Exemplo: `[['ana', {...}], ['bia', {...}]]`.
2. `Object.fromEntries(...)`: transforma essa lista de pares em um objeto. Resultado: `{ ana: {...}, bia: {...} }`.

Assim, `porId` converte uma **lista** em um **dicionário**, que permite achar um item pelo id com `dicionario['ana']`.

### Linhas 16 e 17: transformar em lista

```js
const fases = Object.keys(modulosDeFases).sort().map((caminho) => modulosDeFases[caminho]);
```

Lendo de dentro para fora:

1. `Object.keys(modulosDeFases)`: pega só os nomes das chaves (os caminhos dos arquivos), como lista de textos.
2. `.sort()`: ordena esses caminhos em ordem alfabética. Por isso os arquivos numerados (`01-`, `02-`) chegam na ordem certa, mas a ordem final de jogo é dada pelo campo `ordem`, não pelo nome.
3. `.map((caminho) => modulosDeFases[caminho])`: troca cada caminho pelo conteúdo do arquivo.

O resultado é uma **lista de fases**, sem os caminhos.

### Linhas 19 a 29: o objeto final

```js
export const conteudo = {
  rodadas,
  fases,
  fasesPorId: porId(fases),
  inimigosPorId: porId(inimigos),
  personagens,
  personagensPorId: porId(personagens),
  termos,
  finais,
};
```

- `export const conteudo` cria o objeto e o exporta, para que `motor.js` e `main.js` possam usar.
- Cada campo é um dos dados. Alguns são repetidos em duas formas: `fases` (lista) e `fasesPorId` (dicionário). A chamada `porId(fases)` cria o dicionário a partir da lista.
- A sintaxe `rodadas,` (sem `: valor`) é um atalho: quando o nome da chave e o da variável são iguais, basta escrever o nome uma vez.

---

## Capítulo 5. `motor.js` (212 linhas)

O motor é o cérebro do jogo. Ele não sabe nada de HTML. Ele recebe o `conteudo` e o `estado`, e decide o que acontece.

Vou seguir a ordem em que as funções aparecem no arquivo.

### Linha 6: `limitar`

```js
const limitar = (valor, min = 0, max = 100) => Math.max(min, Math.min(max, valor));
```

- Esta é uma função pequena, em forma de arrow function.
- `min = 0` e `max = 100` são **valores padrão**: se a função for chamada sem eles, usa esses.
- `Math.min(max, valor)`: pega o menor entre o `max` e o `valor`. Se o valor passou de 100, vira 100.
- `Math.max(min, ...)`: pega o maior entre o `min` e o resultado. Se o valor ficou abaixo de 0, vira 0.
- Resultado: o número sempre fica entre 0 e 100.

Exemplos: `limitar(120)` vale 100; `limitar(-5)` vale 0; `limitar(42)` vale 42.

### Linhas 9 a 26: `criarEstado(conteudo)`

Esta função cria o estado inicial da partida.

**Linha 9**: `export function criarEstado(conteudo)`. A função recebe o conteúdo, porque precisa dele para saber quantas amigas existem.

**Linhas 10 e 11**:
```js
const coracoes = {};
for (const p of conteudo.personagens) coracoes[p.id] = p.coracaoInicial;
```
- Cria um objeto vazio.
- Percorre a lista de personagens. Para cada uma (`p`), cria uma chave com o `id` dela, com o valor do `coracaoInicial`.
- Resultado: `{ ana: 50, bia: 50, luiza: 50 }`.

**Linhas 12 a 25**: devolve o objeto de estado com todos os campos. Os comentários ao lado explicam cada um. Note que `coracoes` aparece sem `: valor`, porque o nome da variável e o da chave são iguais.

### Linha 28 a 30: `rodadaAtual`

```js
export function rodadaAtual(conteudo, estado) {
  return conteudo.rodadas[estado.rodadaIndex] ?? null;
}
```

- Pega a rodada que está na posição `rodadaIndex` da lista `rodadas`. Se `rodadaIndex` é 0, pega a primeira.
- Se a posição não existe (por exemplo, depois da última rodada), `conteudo.rodadas[3]` vale `undefined`.
- O `?? null` troca esse `undefined` por `null`. Assim, quem chama a função sempre sabe que, se o resultado for `null`, não há mais rodada.

### Linhas 33 a 38: `fasesDaRodada` (função interna)

```js
function fasesDaRodada(conteudo, rodada) {
  return conteudo.fases
    .filter((f) => f.rodada === rodada.id && !f.agendada)
    .sort((a, b) => a.ordem - b.ordem)
    .map((f) => f.id);
}
```

Esta função é encadeada: cada `.metodo` pega o resultado do anterior.

1. `conteudo.fases.filter(...)`: mantém só as fases em que:
   - `f.rodada === rodada.id`: a fase é da rodada pedida; e
   - `!f.agendada`: a fase **não** é agendada (`!` significa "não").
2. `.sort((a, b) => a.ordem - b.ordem)`: ordena pelo campo `ordem`. Se `a.ordem` é 3 e `b.ordem` é 1, o resultado `3 - 1` é positivo e `b` vem antes. Resultado: ordem crescente.
3. `.map((f) => f.id)`: no fim, a função devolve **só os ids** das fases, na ordem certa. A fila guarda ids, não objetos inteiros.

### Linhas 40 a 43: `iniciarRodada`

```js
export function iniciarRodada(conteudo, estado) {
  const rodada = rodadaAtual(conteudo, estado);
  estado.fila = rodada ? fasesDaRodada(conteudo, rodada) : [];
}
```

- Descobre a rodada atual.
- Se existe (`rodada ?` é verdadeiro), preenche a `fila` com as fases dela. Se não existe, a fila fica vazia (`[]`).
- A linha usa o **operador ternário**: `condição ? valor_se_verdadeiro : valor_se_falso`.
- Note que a função **muda** `estado.fila`. Por isso não tem `return`.

### Linhas 46 a 60: `aplicarEfeitos`

Esta função aplica os efeitos de uma resposta. Ela é o coração das mudanças de barras.

```js
export function aplicarEfeitos(estado, efeitos = {}) {
  for (const [chave, valor] of Object.entries(efeitos)) {
```

- `efeitos = {}` é o padrão: se ninguém passar efeitos, a função recebe um objeto vazio e não faz nada.
- `Object.entries(efeitos)` transforma o objeto em uma lista de pares. Exemplo: `{ bemEstar: 5, exposicao: 10 }` vira `[['bemEstar', 5], ['exposicao', 10]]`.
- `for (const [chave, valor] of ...)`: percorre a lista. O `[chave, valor]` **desmonta** cada par em duas variáveis. Isso se chama *desestruturação*.

Agora, o corpo, caso por caso:

**Linhas 48 a 51** (`coracoes`):
```js
if (chave === 'coracoes') {
  for (const [id, delta] of Object.entries(valor)) {
    estado.coracoes[id] = limitar(estado.coracoes[id] + delta);
  }
}
```
- `valor` aqui é um objeto, por exemplo `{ ana: -10 }`.
- Um segundo `for` percorre cada amiga. `id` é `'ana'`, `delta` é `-10`.
- `estado.coracoes[id]` acessa a amiga pelo id: `estado.coracoes['ana']`.
- Soma o `delta` e limita o resultado entre 0 e 100.

**Linhas 52 e 53** (`conhecimento`): soma, mas não deixa o valor ficar negativo, com `Math.max(0, ...)`. Note que **não há limite superior**: conhecimento pode passar de 10 (a meta só impede a rodada de continuar).

**Linhas 54 e 55** (`prova`): mesma ideia, sem ficar abaixo de 0.

**Linhas 56 e 57** (todas as outras):
```js
} else if (chave in estado) {
  estado[chave] = limitar(estado[chave] + valor);
}
```
- `chave in estado` é verdadeiro se a chave existe no estado. Por exemplo, `'bemEstar' in estado` é verdadeiro.
- Se existe, soma e limita entre 0 e 100.
- Se a chave **não existe** (por exemplo, um erro de digitação como `bemestar`), a condição é falsa e o efeito é ignorado sem aviso. É exatamente o problema que o validador existe para evitar.

Um detalhe importante: `in` também funcionaria para chaves como `diario`, que não são números. Por isso o validador só aceita as chaves numéricas e `coracoes`.

### Linhas 62 a 65: `avancarRodada` (interna)

```js
function avancarRodada(conteudo, estado) {
  estado.rodadaIndex += 1;
  iniciarRodada(conteudo, estado);
}
```

- `+= 1` é o mesmo que `estado.rodadaIndex = estado.rodadaIndex + 1`. Passa para a próxima rodada.
- Em seguida, monta a fila da nova rodada.

### Linhas 67 a 106: `proximaFase`, a função mais importante

Esta função responde à pergunta "qual é a próxima tela?". Ela devolve um objeto de fase, ou `null` quando não há mais nada.

**Linha 74**: o laço principal.
```js
while (rodadaAtual(conteudo, estado)) {
```
- Repete enquanto houver rodada atual. O laço é necessário porque, em alguns casos, a função avança de rodada e precisa tentar de novo na nova rodada, sem ser chamada outra vez.

**Linha 75**: `const rodada = rodadaAtual(conteudo, estado);` pega a rodada da vez.

**Linhas 77 a 80**: a meta da rodada.
```js
if (rodada.fim && estado.conhecimento >= rodada.fim.conhecimento) {
  avancarRodada(conteudo, estado);
  continue;
}
```
- `rodada.fim &&`: só entra se a rodada **tem** `fim` (algumas não têm).
- Se o conhecimento chegou à meta, avança e `continue` volta para o início do laço, agora com a nova rodada.

**Linhas 82 a 90**: os ecos vencidos.
```js
const vencido = estado.agenda.findIndex((e) => e.vence <= estado.contador);
if (vencido >= 0) {
  const [evento] = estado.agenda.splice(vencido, 1);
  return conteudo.fasesPorId[evento.id];
}
```
- `findIndex` procura a **posição** do primeiro eco cujo `vence` já foi atingido. Se não encontra, devolve `-1`.
- `vencido >= 0` significa "encontrou".
- `splice(vencido, 1)` remove **um** item daquela posição e devolve uma lista com o item removido.
- `const [evento] = ...` pega o primeiro item dessa lista (o eco removido).
- `conteudo.fasesPorId[evento.id]` transforma o id no objeto da fase e devolve.

**Linhas 92 a 102**: fila vazia.
```js
if (estado.fila.length === 0) {
  const restantes = fasesDaRodada(conteudo, rodada);
  if (rodada.ciclo && restantes.length > 0) {
    estado.fila = restantes;
  } else {
    avancarRodada(conteudo, estado);
    continue;
  }
}
```
- Se não há mais fases na fila, a função pergunta: essa rodada **cicla**? (`ciclo: true`).
- Se sim, refaz a fila com todas as fases da rodada. É isso que faz a rodada 1 voltar às cenas erradas.
- Se não, avança de rodada.

**Linha 104**: a entrega normal.
```js
return conteudo.fasesPorId[estado.fila.shift()];
```
- `shift()` remove o **primeiro** id da fila e o devolve.
- `fasesPorId[...]` troca o id pelo objeto da fase.
- O `return` encerra a função. A fase é devolvida.

**Linha 106**: `return null;`. Só chega aqui se o `while` terminou, ou seja, não há mais rodada. Isso significa que o jogo acabou.

#### Como ler `proximaFase` sem se perder

A ordem das verificações importa. Pense assim, em cada chamada:

1. Ainda há rodada? Se não, acabou.
2. A meta foi atingida? Se sim, muda de rodada e recomeça.
3. Há eco vencido? Devolve o eco.
4. A fila acabou? Refaz (se cicla) ou muda de rodada.
5. Devolve a próxima da fila.

Ecos têm prioridade sobre a fila. Isso faz a consequência aparecer na hora certa, no meio da rodada.

### Linhas 109 a 120: `responderDiagnostica`

```js
export function responderDiagnostica(conteudo, estado, fase, termoEscolhido) {
  const acertou = termoEscolhido === fase.termoCorreto;
```
- Compara o termo escolhido com o correto. `===` compara o valor e o tipo. O resultado (`true` ou `false`) vai para `acertou`.

**Linhas 111 a 113** (acerto):
```js
if (acertou) {
  estado.conhecimento += 1;
  if (!estado.diario.includes(fase.termoCorreto)) estado.diario.push(fase.termoCorreto);
}
```
- Sobe o conhecimento em 1.
- Adiciona o termo ao diário, mas **só se ainda não estiver lá**. `includes` verifica se o termo já está na lista, e `!` inverte. Assim o termo não aparece duas vezes.

**Linhas 114 a 117** (erro):
```js
} else {
  estado.conhecimento = Math.max(0, estado.conhecimento - 1);
  estado.fila.push(fase.id);
}
```
- Desce o conhecimento em 1, sem ir abaixo de 0.
- `push(fase.id)` coloca a mesma fase **no fim da fila**. Ela volta mais tarde.

**Linha 118**: `estado.contador += 1;`. Conta a fase como respondida. Note que isso acontece nos dois casos, acerto e erro.

**Linha 119**: `return { acertou };`. Devolve um objeto com `acertou`. Usar `{ acertou }` é o mesmo que `{ acertou: acertou }`. Quem chama usa esse valor para escolher a mensagem.

### Linhas 125 a 129: `respostasDaFase`

```js
export function respostasDaFase(fase, termoEscolhido = null) {
  if (!fase.dupla) return fase.respostas;
  if (termoEscolhido === fase.dupla.correto) return fase.respostas;
  return fase.respostasSemPista ?? fase.respostas;
}
```

- Fase comum (sem `dupla`): devolve as respostas normais.
- Fase dupla: se a jogadora nomeou o padrão certo, devolve as respostas normais, que são as "com pista".
- Caso contrário, devolve `respostasSemPista`. Se a fase não tem esse campo, `??` usa `respostas` como reserva.

### Linhas 132 a 134: `podeEscolher`

```js
export function podeEscolher(estado, opcao) {
  return !opcao.exigeProva || estado.prova > 0;
}
```

Lendo em português: a opção pode ser escolhida se ela **não exige** prova, **ou** se a jogadora tem mais de zero provas. O `||` é "ou". Note o `!`: `!opcao.exigeProva` é verdadeiro quando `exigeProva` é `false` ou ausente.

### Linhas 136 a 154: `responderFase`

Usada nas fases de encontro e de eco. A ordem das linhas importa:

```js
export function responderFase(conteudo, estado, fase, resposta) {
  if (resposta.exigeProva) estado.prova = Math.max(0, estado.prova - 1);   // 1. gasta a prova
  aplicarEfeitos(estado, resposta.efeitos);                                // 2. aplica efeitos
  if (resposta.geraProva) estado.prova += 1;                               // 3. ganha prova
  estado.contador += 1;                                                    // 4. conta a fase
  if (resposta.agenda) {                                                   // 5. marca eco
    estado.agenda.push({
      id: resposta.agenda.eco,
      vence: estado.contador + (resposta.agenda.apos ?? 2),
    });
  }
}
```

- A linha 5 calcula `vence` **depois** de somar o contador (linha 4). Por isso, com `apos: 2`, o eco aparece depois de mais duas fases respondidas.
- `apos ?? 2` usa 2 se o campo não existir.
- O parâmetro `fase` não é usado dentro da função. Ele fica na assinatura para manter a mesma forma das outras funções. Isso é comum e não é um erro.

### Linhas 158 a 174: `responderConversa`

```js
export function responderConversa(conteudo, estado, fase, opcao) {
  let coracaoDelta = opcao.coracao ?? 0;
  let resultado = opcao.resultado ?? '';
```
- `let` porque os valores podem mudar logo abaixo.
- Valores padrão: sem coração, muda 0; sem resultado, texto vazio.

```js
  if (opcao.tipo === 'dar_nome') {
    const acertou = opcao.termo === fase.termoCorreto;
    coracaoDelta = acertou ? (opcao.coracao ?? 5) : (opcao.coracaoErro ?? -10);
    resultado = acertou ? opcao.resultado : opcao.resultadoErro;
  }
```
- Só para `dar_nome`: compara o termo da opção com o correto da fase.
- Se acertou, o coração sobe pelo `coracao` (ou 5). Se errou, desce pelo `coracaoErro` (ou -10).
- O resultado também muda: `resultado` se acertou, `resultadoErro` se errou.

```js
  if (opcao.exigeProva) estado.prova = Math.max(0, estado.prova - 1);
  estado.coracoes[fase.amiga] = limitar(estado.coracoes[fase.amiga] + coracaoDelta);
  aplicarEfeitos(estado, opcao.efeitos);
  estado.contador += 1;
  return { resultado, coracaoDelta };
}
```
- Gasta prova, se preciso.
- `estado.coracoes[fase.amiga]` acessa o coração da amiga da fase (por exemplo, `'ana'`).
- Aplica os efeitos extras e conta a fase.
- Devolve o resultado e a variação do coração, para a tela mostrar.

### Linhas 179 a 193: `satisfaz`

Esta função lê uma regra em texto, como `">50"`, e diz se um valor cumpre a regra.

```js
export function satisfaz(valores, condicao = {}) {
  return Object.entries(condicao).every(([chave, regra]) => {
```
- `Object.entries(condicao)` transforma a condição em pares. Exemplo: `{ bemEstar: '>50', exposicao: '<50' }` vira `[['bemEstar', '>50'], ['exposicao', '<50']]`.
- `.every(...)` devolve verdadeiro se **todas** as regras passarem.

```js
    const m = /^(>=|<=|>|<)\s*(-?\d+)$/.exec(regra);
    if (!m) return false;
```
- Isto é uma **expressão regular** (regex). Ela descreve um padrão de texto:
  - `^` começo do texto; `$` fim do texto.
  - `(>=|<=|>|<)`: um dos operadores. A ordem importa: `>=` vem antes de `>`, senão `>=` seria lido como `>` seguido de `=`.
  - `\s*`: zero ou mais espaços.
  - `(-?\d+)`: um sinal de menos opcional e um número.
- `.exec(regra)` devolve `null` se o texto não bate com o padrão. Nesse caso, `m` é `null` e a regra é inválida.
- `m[1]` é o operador, `m[2]` é o número.

```js
    const v = valores[chave];
    const n = Number(m[2]);
    switch (m[1]) {
      case '>': return v > n;
      ...
      default: return false;
    }
```
- `v` é o valor atual da barra. `n` é o número da regra, convertido de texto para número.
- `switch` escolhe o caminho pelo operador. Cada `case` devolve a comparação correspondente.
- `default` cobre qualquer operador que não esteja na lista.

Se `valores[chave]` não existe (por exemplo, uma barra que não está em `calcularFinal`), `v` vale `undefined` e todas as comparações dão falso. A regra falha em silêncio.

### Linhas 196 a 211: `calcularFinal`

```js
export function calcularFinal(conteudo, estado) {
  const valores = { bemEstar: estado.bemEstar, redeApoio: estado.redeApoio,
                    exposicao: estado.exposicao, conhecimento: estado.conhecimento };
```
- Monta um objeto só com as barras que os finais podem usar.

```js
  const final =
    conteudo.finais.find((f) => !f.padrao && satisfaz(valores, f.condicao)) ??
    conteudo.finais.find((f) => f.padrao);
```
- Primeiro tenta achar um final que não seja o padrão **e** cuja condição seja satisfeita. `find` devolve o primeiro que passa.
- Se nenhum passa (`find` devolveu `undefined`), o `??` usa o final com `padrao: true`.
- A **ordem** dos finais no arquivo importa: o primeiro que bate ganha.

```js
  const epilogos = conteudo.personagens.map((p) => ({
    nome: p.nome,
    texto: estado.coracoes[p.id] >= 50 ? p.epilogo.alto : p.epilogo.baixo,
  }));
  return { final, epilogos };
}
```
- Para cada amiga, cria um objeto com o nome e o texto do epílogo.
- `? ... : ...` escolhe o texto alto se o coração estiver em 50 ou mais, e o baixo caso contrário.
- Devolve os dois resultados em um único objeto.

---

## Capítulo 6. `main.js` (286 linhas)

Este arquivo é a tela. Ele desenha, espera cliques e chama o motor. Não contém regras.

### Linhas 4 a 9: importações

```js
import { conteudo } from './conteudo.js';
import { criarEstado, iniciarRodada, ... } from './motor.js';
```
Pega o conteúdo e as funções que vai usar. Note que `main.js` importa **as funções do motor**, mas nunca mexe diretamente nas regras.

### Linhas 11 a 18: constantes

```js
const CHAVE_SAVE = 'prototipo-misoginia-v1';
const ROTULOS_BARRAS = { conhecimento: 'Conhecimento', bemEstar: 'Bem-estar', ... };
const ROTULOS_TIPO_CONVERSA = { ouvir: 'Ouvir', dar_nome: 'Dar nome', agir_junto: 'Agir junto' };
```

- `const` porque não mudam.
- `CHAVE_SAVE` é o "nome da gaveta" no navegador. Trocar este texto invalida o progresso antigo, por isso ele tem `-v1`.
- `ROTULOS_BARRAS` converte o nome técnico (`bemEstar`) no nome que aparece na tela (`Bem-estar`). Assim o código fica em um padrão e o texto visível, em outro.

### Linhas 20 a 23: pegar elementos da página

```js
const $ = (id) => document.getElementById(id);
const cena = $('cena');
const barras = $('barras');
const diario = $('diario');
```

- `document.getElementById('cena')` procura, no HTML, o elemento com `id="cena"`.
- `$` é um atalho para não repetir `document.getElementById` toda vez.
- `cena`, `barras` e `diario` guardam as três áreas da página. Assim o código não precisa procurar de novo.

### Linhas 25 a 28: variáveis de controle da tela

```js
let estado = null;
let fase = null;
let resolvida = false;
let duplaEscolhida = null;
```

São as memórias da **tela**, separadas do estado do jogo:

| Variável | Significado |
|---|---|
| `estado` | O estado da partida (a memória do motor) |
| `fase` | A fase que está na tela agora |
| `resolvida` | `true` quando a jogadora já respondeu essa fase. Indica que é hora de buscar a próxima |
| `duplaEscolhida` | O termo que a jogadora escolheu na primeira etapa de uma fase dupla |

Essas variáveis começam em `null` porque ainda não há partida.

### Linhas 31 a 37: `criar`

```js
function criar(tag, attrs = {}, texto = null, filhos = []) {
  const no = document.createElement(tag);
  for (const [chave, valor] of Object.entries(attrs)) no.setAttribute(chave, valor);
  if (texto !== null) no.textContent = texto;
  no.append(...filhos);
  return no;
}
```

Esta é a função que monta elementos de HTML sem escrever HTML em texto:

- `tag`: o tipo do elemento (`'p'`, `'button'`, `'img'`).
- `attrs`: atributos, como `{ class: 'contexto' }`. `attrs = {}` é o padrão, ou seja, sem atributos.
- `texto`: o texto dentro do elemento.
- `filhos`: outros elementos que ficam dentro deste. `...filhos` (com três pontos) "espalha" a lista em itens soltos.

Linha por linha:
1. `createElement(tag)` cria o elemento vazio.
2. O `for` coloca cada atributo nele. `setAttribute('class', 'contexto')` faz o equivalente a `class="contexto"` no HTML.
3. Se há texto, coloca. `textContent` é seguro: não interpreta HTML dentro do texto.
4. Coloca os filhos dentro.
5. Devolve o elemento pronto. Quem chama ainda precisa colocá-lo na página com `append`.

Exemplo de uso:
```js
criar('p', { class: 'feedback' }, 'Muito bem!')
// equivale a: <p class="feedback">Muito bem!</p>
```

### Linhas 39 a 44: `botao`

```js
function botao(texto, aoClicar, desabilitado = false) {
  const b = criar('button', { type: 'button', class: 'opcao' }, texto);
  b.disabled = desabilitado;
  b.addEventListener('click', aoClicar);
  return b;
}
```

- Cria um `<button>` com a classe `opcao` (que dá aparência de botão grande).
- `disabled` deixa o botão inativo se for `true`.
- `addEventListener('click', aoClicar)` diz: quando o botão for clicado, execute a função `aoClicar`.
- Devolve o botão. Note que a função **recebe** outra função como parâmetro (`aoClicar`). Isso é normal em JavaScript e aparece muito.

### Linha 46: `nomeDoTermo`

```js
const nomeDoTermo = (id) => conteudo.termos[id]?.nome ?? id;
```

- `conteudo.termos['gaslighting']` pega o termo.
- `?.nome` pega o nome, sem dar erro se o termo não existir.
- `?? id` usa o próprio id como reserva. Assim, em caso de erro, a tela mostra `gaslighting` e não algo vazio.

### Linhas 49 a 52: `salvar`

```js
function salvar() {
  const faseId = resolvida ? null : (fase?.id ?? null);
  localStorage.setItem(CHAVE_SAVE, JSON.stringify({ estado, faseId }));
}
```

- Se a fase já foi respondida (`resolvida`), salva `faseId` como `null`: na próxima vez, o jogo escolhe uma nova fase.
- Se a fase ainda está aberta, salva o id dela, para que a mesma fase reapareça ao recarregar.
- `JSON.stringify({ estado, faseId })` transforma o objeto em texto JSON.
- `localStorage.setItem` guarda esse texto na gaveta do navegador.

### Linhas 54 a 66: `carregar`

```js
function carregar() {
  try {
    const salvo = JSON.parse(localStorage.getItem(CHAVE_SAVE));
    if (!salvo?.estado) return false;
    estado = salvo.estado;
    fase = salvo.faseId ? (conteudo.fasesPorId[salvo.faseId] ?? null) : null;
    resolvida = !fase;
    return true;
  } catch {
    return false;
  }
}
```

- `try { ... } catch { ... }`: tenta executar. Se der erro (texto corrompido, por exemplo), executa o `catch` em vez de travar o jogo.
- `localStorage.getItem` devolve o texto salvo, ou `null` se não há nada.
- `JSON.parse` transforma o texto em objeto. Se o texto for `null`, o resultado também é `null`.
- `if (!salvo?.estado) return false;`: sem estado salvo, avisa que não carregou.
- A linha 60 busca a fase pelo id. Se não existe, vira `null`.
- `resolvida = !fase;`: se não há fase aberta, a próxima chamada de `mostrarFase` deve buscar uma nova.

### Linhas 69 a 76: `mostrarAviso`

```js
function mostrarAviso() {
  cena.innerHTML = '';
  cena.append(
    criar('h2', {}, 'Antes de começar'),
    criar('p', {}, '...'),
    botao('Começar', comecar),
  );
}
```

- `cena.innerHTML = ''` apaga tudo que estava dentro da cena. É a forma de "limpar a tela".
- `append(...)` coloca vários elementos de uma vez.
- Note `botao('Começar', comecar)`: passa a **função** `comecar`, sem os parênteses. Se escrevesse `comecar()`, a função rodaria na hora, e não ao clicar. Essa diferença é uma das primeiras armadilhas de JavaScript.

### Linhas 78 a 84: `comecar`

```js
function comecar() {
  estado = criarEstado(conteudo);
  iniciarRodada(conteudo, estado);
  fase = null;
  resolvida = true;
  mostrarFase();
}
```

- Cria o estado inicial e monta a primeira fila.
- `resolvida = true` com `fase = null` faz `mostrarFase` buscar a primeira fase, porque a condição `if (resolvida)` é verdadeira.

### Linhas 86 a 97: `mostrarFase`

```js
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
```

- Esta é a "central" da tela. Quase tudo passa por aqui.
- Se a fase anterior foi resolvida, pede a próxima ao motor e limpa a escolha da dupla.
- `if (!fase) return mostrarFinal();`: se o motor devolveu `null`, o jogo acabou. `return` encerra aqui.
- Caso contrário, salva, atualiza as barras e o diário, e desenha a fase.

### Linhas 100 a 107: `resolverFase`

```js
function resolverFase(textoDoResultado) {
  cena.querySelectorAll('button.opcao').forEach((b) => (b.disabled = true));
  resolvida = true;
  salvar();
  renderBarras();
  cena.append(criar('p', { class: 'feedback', role: 'status' }, textoDoResultado ?? ''));
  cena.append(botao('Continuar', mostrarFase));
}
```

- `querySelectorAll('button.opcao')` acha todos os botões de opção dentro da cena. `forEach` desativa cada um, para que a jogadora não possa responder duas vezes.
- Marca a fase como resolvida, salva e atualiza as barras (a resposta pode ter mudado alguma).
- Mostra o texto do resultado e um botão "Continuar", que chama `mostrarFase`.

É por isso que o jogo tem um passo extra depois de cada escolha: a jogadora sempre lê o resultado antes de avançar.

### Linhas 109 a 115: `renderFase`

```js
function renderFase() {
  cena.innerHTML = '';
  if (fase.tipo === 'diagnostica') return renderDiagnostica();
  if (fase.tipo === 'conversa') return renderConversa();
  return renderEncontro();
}
```

É um **despachante**: olha o `tipo` e chama a função certa. O último `return renderEncontro()` funciona como "todo o resto". Por isso um tipo com erro de digitação cai em encontro (isso é uma limitação conhecida).

### Linhas 117 a 120: `cabecalhoDaCena`

Coloca o contexto (texto pequeno) e, se houver, a imagem. `contexto ?? ''` evita o texto `undefined` aparecer na tela.

### Linhas 123 a 130: `renderDiagnostica`

```js
function renderDiagnostica() {
  cabecalhoDaCena(fase.contexto, fase.imagem);
  cena.append(criar('blockquote', { class: 'estimulo' }, fase.estimulo));
  cena.append(criar('p', { class: 'pergunta' }, 'Qual termo descreve essa situação?'));
  for (const termo of fase.opcoes) {
    cena.append(botao(nomeDoTermo(termo), () => onDiagnostica(termo)));
  }
}
```

- Desenha o cabeçalho, a frase do inimigo e a pergunta.
- O `for` cria um botão para cada termo em `fase.opcoes`.
- Note `() => onDiagnostica(termo)`: é uma função nova, criada para cada botão, que lembra o termo daquele botão. Sem isso, todos os botões mandariam o mesmo termo.

### Linhas 132 a 137: `onDiagnostica`

```js
function onDiagnostica(termo) {
  const { acertou } = responderDiagnostica(conteudo, estado, fase, termo);
  resolverFase(acertou
    ? `Isso é ${nomeDoTermo(fase.termoCorreto)}. Entrou no seu diário.`
    : fase.explicacaoErro);
}
```

- Chama o motor (`responderDiagnostica`), que muda o estado.
- `const { acertou } = ...` pega só o campo `acertou` do objeto devolvido.
- Escolhe a mensagem com `? :`, e passa para `resolverFase`.

Esse é o padrão do projeto: **a tela pede ao motor, o motor muda o estado, a tela mostra o resultado.**

### Linhas 140 a 149: `cartaoDoInimigo`

Monta o cartão do comentário: avatar, nome, @, curtidas, canal e o texto. Note como as chamadas `criar` ficam **aninhadas**: um `criar` dentro de outro, formando uma árvore que espelha o HTML.

### Linhas 151 a 171: `renderEncontro`

```js
function renderEncontro() {
  const inimigo = conteudo.inimigosPorId[fase.inimigo];
  cabecalhoDaCena(fase.contexto, fase.imagem);
  if (inimigo) cena.append(cartaoDoInimigo(inimigo));
```
- Busca o inimigo pelo id e mostra o cartão, se ele existir.

```js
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
```
- Se é dupla e a jogadora ainda não escolheu o padrão, mostra a pergunta e os termos.
- Ao escolher, guarda em `duplaEscolhida` e chama `renderFase()` de novo. Como `duplaEscolhida` agora tem valor, o `if` acima não entra, e as respostas aparecem.
- `return;` encerra a função, para não desenhar as respostas ainda.

```js
  for (const resposta of respostasDaFase(fase, duplaEscolhida)) {
    cena.append(botao(resposta.texto, () => onResposta(resposta), !podeEscolher(estado, resposta)));
  }
}
```
- Desenha um botão por resposta. O terceiro argumento desativa o botão se a resposta exige prova que a jogadora não tem.

### Linhas 173 a 176: `onResposta`

```js
function onResposta(resposta) {
  responderFase(conteudo, estado, fase, resposta);
  resolverFase(resposta.resultado);
}
```
Chama o motor e mostra o resultado. Mesmo padrão de `onDiagnostica`.

### Linhas 179 a 193: `renderConversa`

- Busca a amiga pelo id, em `personagensPorId`.
- Mostra o cartão com o avatar, o nome e a fala.
- Para cada opção, cria um botão com o rótulo `"Dar nome: ..."`, `"Ouvir: ..."` etc. `ROTULOS_TIPO_CONVERSA[opcao.tipo] ?? ''` traduz o tipo, e `?? ''` evita texto `undefined`.

### Linhas 195 a 198: `onConversa`

Mesmo padrão: chama `responderConversa`, pega o `resultado` e mostra.

### Linhas 216 a 224: `barra`

```js
function barra(rotulo, valor) {
  const pct = Math.max(0, Math.min(100, valor));
  barras.append(criar('div', { class: 'barra' }, null, [
    criar('span', {}, rotulo),
    criar('div', { class: 'trilha' }, null, [
      criar('div', { class: 'preenchimento', style: `width:${pct}%` }),
    ]),
  ]));
}
```

- `pct` garante que o valor fica entre 0 e 100.
- A barra é uma `div` com um nome (`span`) e uma trilha que contém o preenchimento.
- O preenchimento é uma `div` cuja largura é definida pelo atributo `style`: `width:42%`. A largura da barra é o único "desenho" que o código faz.

### Linhas 227 a 240: `renderBarras`

```js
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
```

- Limpa as barras e pega a rodada atual.
- `rodada?.visiveis ?? []` lista as barras que a rodada mostra. Se a rodada não existe, a lista é vazia.
- Cada `chave` vira uma barra, com um tratamento especial:
  - `coracoes`: uma barra por amiga.
  - `conhecimento`: multiplicado por 10, porque a meta é 10 e a barra precisa ir até 100.
  - as demais: lê o valor direto do estado (`estado[chave]`).
- Note a volta da técnica do `[chave]`: `estado[chave]` lê a propriedade cujo nome está em `chave`. É a mesma ideia de `estado['bemEstar']`.

### Linhas 242 a 255: `renderDiario`

- Limpa o diário, coloca o título.
- Se a lista está vazia, mostra "Nenhum termo ainda".
- Para cada id em `estado.diario`, cria um item sanfona (`details`): o `summary` é o nome, e o `p` é a definição. Clicar abre a definição.

### Linhas 257 a 265: `mostrarFinal`

```js
function mostrarFinal() {
  const { final, epilogos } = calcularFinal(conteudo, estado);
```
- `calcularFinal` devolve um objeto com dois campos. A linha usa **desestruturação** para pegar os dois de uma vez.

```js
  barras.innerHTML = '';
  cena.innerHTML = '';
  cena.append(criar('h2', {}, final.titulo), criar('p', {}, final.texto));
  for (const e of epilogos) cena.append(criar('p', { class: 'epilogo' }, `${e.nome}: ${e.texto}`));
  cena.append(botao('Jogar de novo', recomecar));
  localStorage.removeItem(CHAVE_SAVE);
}
```
- Limpa as barras e a cena, mostra o título, o texto do final e um epílogo por amiga.
- Por fim, apaga o progresso salvo: a partida acabou.

### Linhas 267 a 275: `recomecar`

Apaga o progresso, zera as variáveis da tela, limpa barras e diário e volta à tela inicial.

### Linhas 278 a 286: inicialização

```js
$('btn-pausa').addEventListener('click', () => $('pausa').showModal());
```
- Liga o botão Pausar à janela de pausa. `showModal()` abre a janela por cima do jogo.
- A seta `() => ...` é uma função sem nome que só chama `showModal`.

```js
if (carregar()) mostrarFase();
else mostrarAviso();
```
- Ao abrir a página, a primeira coisa é tentar carregar um progresso salvo.
- Se conseguiu, retoma a partida. Se não, mostra a tela inicial.
- Esta é a última linha que roda automaticamente. Todo o resto só roda quando alguém clica.

---

## Capítulo 7. Os JSON, campo por campo

Você já viu a fase diagnóstica no capítulo 2. Aqui estão os outros tipos, com o significado de cada campo.

### 7.1 Encontro

```json
{
  "id": "r2-colega-turma",
  "rodada": "round2",
  "ordem": 1,
  "tipo": "encontro",
  "inimigo": "colega-turma",
  "contexto": "Seu post sobre um projeto da turma",
  "respostas": [
    {
      "texto": "Perguntar em público, com calma: “qual é a graça?”",
      "efeitos": { "bemEstar": 5, "exposicao": 10 },
      "resultado": "A turma toma partido. Você ganha voz, mas fica mais exposta."
    },
    {
      "texto": "Chamar no privado",
      "efeitos": {},
      "agenda": { "eco": "r2-eco-colega-print", "apos": 2 },
      "resultado": "Você resolveu em particular. O resultado ainda não aparece."
    }
  ]
}
```

| Linha | Campo | Significado |
|---|---|---|
| `"id"` | nome da fase | Serve para achar a fase no dicionário |
| `"rodada"` | em qual rodada entra | Tem que ser `round1`, `round2` ou `round3` |
| `"ordem"` | posição na rodada | Número. A menor vem primeiro |
| `"tipo"` | qual tela desenhar | `"encontro"` faz `renderEncontro` |
| `"inimigo"` | quem escreve | Um `id` de `inimigos/` |
| `"respostas"` | as opções | Uma lista de objetos |
| `"efeitos"` da resposta | o que muda | Par chave-valor. Vazio `{}` não muda nada |
| `"agenda"` da resposta | eco marcado | Ao escolher esta resposta, marca o eco para daqui a 2 fases |

### 7.2 Eco

Igual a um encontro, com `"agendada": true`. Essa única palavra muda o comportamento: a fase deixa de entrar na fila normal (`fasesDaRodada` a ignora) e só aparece quando um eco a agenda.

### 7.3 Conversa

Exemplo parcial:

```json
{
  "id": "r3-ana-estagio",
  "rodada": "round3",
  "ordem": 1,
  "tipo": "conversa",
  "amiga": "ana",
  "contexto": "Intervalo do estágio",
  "fala": "Um colega me interrompeu durante a reunião. Pela terceira vez essa semana.",
  "termoCorreto": "manterrupting",
  "opcoes": [
    {
      "tipo": "ouvir",
      "texto": "Ouvir e perguntar o que aconteceu",
      "coracao": 10,
      "efeitos": { "bemEstar": -2 },
      "resultado": "Ela conta que ele repetiu a ideia dela como se fosse dele."
    },
    {
      "tipo": "dar_nome",
      "termo": "manterrupting",
      "texto": "Nomear: interrupção repetida",
      "coracao": 5,
      "resultado": "Ela respira aliviada.",
      "resultadoErro": "Ela responde: “não acho que se encaixe, mas obrigada.”",
      "efeitos": { "bemEstar": -2 }
    }
  ]
}
```

- `"amiga"`: aponta para a personagem.
- `"termoCorreto"`: usado só pela opção `dar_nome`, comparando com o `termo` daquela opção.
- Cada opção tem um `"tipo"`, que decide a regra em `responderConversa`.

### 7.4 Rodada

```json
{
  "id": "round1",
  "nome": "Round 1 · Reconhecer",
  "visiveis": ["conhecimento"],
  "fim": { "conhecimento": 10 },
  "ciclo": true
}
```

- `visiveis` é uma **lista** de textos. Cada texto é uma barra que aparece.
- `fim` é um **objeto** com a meta. A chave `conhecimento` precisa ser o nome de uma barra.
- `ciclo: true` faz a fila se refazer quando termina.

### 7.5 Final

```json
{
  "id": "final-a",
  "titulo": "Rede de cuidado",
  "texto": "Você não está sozinha.",
  "condicao": { "bemEstar": ">50", "redeApoio": ">50", "exposicao": "<50" }
}
```

- `condicao` é um objeto. Cada chave é uma barra e cada valor é uma regra em texto, como `">50"`.
- `satisfaz` lê essas regras, com a expressão regular do capítulo 5.
- O final padrão não tem `condicao`: tem `"padrao": true`.

### 7.6 Inimigo, personagem, termo

Já vistos no capítulo 3. O que importa é o **id**: ele é a ponte entre os arquivos. Por exemplo, o `"inimigo": "colega-turma"` da fase só funciona se existir um arquivo com `"id": "colega-turma"`.

Essa é a regra mais importante ao criar conteúdo: **todo id citado precisa existir em algum lugar**. O validador (`npm run validar`) confere isso para você.

---

## Capítulo 8. Uma partida passo a passo

Vou acompanhar uma jogada completa, como o computador a executa. É o melhor jeito de entender como as peças se encaixam.

### 8.1 Começar

1. A página abre. `main.js` roda a última linha (286): `carregar()` não encontra nada e retorna `false`.
2. Então executa `mostrarAviso()` (linha 69). A tela mostra o botão "Começar".
3. A jogadora clica. O botão chama `comecar` (linha 78).
4. `comecar` cria o estado com `criarEstado` (motor.js, linha 9). O estado tem `conhecimento: 0`, `fila: []` etc.
5. `iniciarRodada` (linha 40) pega a rodada 0 (`round1`) e monta a fila com os ids das fases diagnósticas, em ordem: `['r1-gaslighting', 'r1-mansplaining', 'r1-sexismo', 'r1-estereotipo']`.
6. `mostrarFase` (linha 86) vê `resolvida = true` e chama `proximaFase`.

### 8.2 Primeira fase

7. `proximaFase` (linha 73): a rodada existe, a meta não foi atingida, não há eco vencido e a fila tem itens. Ela tira o primeiro id com `shift()` (linha 103): `'r1-gaslighting'`. A fila agora é `['r1-mansplaining', 'r1-sexismo', 'r1-estereotipo']`.
8. Devolve o objeto da fase, buscado em `fasesPorId`.
9. De volta a `mostrarFase`: `salvar()` grava o estado. `renderBarras()` mostra a barra de conhecimento em 0%. `renderDiario()` mostra "Nenhum termo ainda". `renderFase()` escolhe `renderDiagnostica` (linha 109).
10. `renderDiagnostica` (linha 123) desenha o contexto, a imagem, a frase e quatro botões.

### 8.3 Errar

11. A jogadora clica em "sexismo". O botão chama `onDiagnostica('sexismo')` (linha 132).
12. `responderDiagnostica` (motor.js, linha 109): `acertou` é `false`, porque `'sexismo' !== 'gaslighting'`.
13. Como errou (linha 114): `conhecimento` vai de 0 para `Math.max(0, -1)`, que é `0`. A fila recebe o id da mesma fase no fim: `['r1-mansplaining', 'r1-sexismo', 'r1-estereotipo', 'r1-gaslighting']`.
14. `contador` sobe para 1. A função devolve `{ acertou: false }`.
15. `onDiagnostica` escolhe a mensagem `fase.explicacaoErro` e chama `resolverFase` (linha 100).
16. `resolverFase` desativa os botões, marca `resolvida = true`, salva, atualiza as barras e mostra a explicação, com o botão "Continuar".

### 8.4 Acertar

17. A jogadora clica "Continuar". Isso chama `mostrarFase`, que agora vê `resolvida = true` e pede a próxima fase.
18. `proximaFase` tira `'r1-mansplaining'` da fila.
19. A jogadora clica em "mansplaining", que é o termo correto. `onDiagnostica` chama `responderDiagnostica`, que devolve `acertou: true`.
20. Agora (linhas 111 a 113): `conhecimento` vira 1 e `'mansplaining'` entra em `estado.diario`.
21. `resolverFase` mostra "Isso é Mansplaining. Entrou no seu diário."
22. Na próxima rodada de `mostrarFase`, `renderDiario` (linha 242) mostra o termo com a definição escondida numa sanfona.

### 8.5 Fim da rodada

23. Depois de 10 acertos, `conhecimento` chega a 10. Na próxima chamada de `proximaFase`, a linha 82 detecta a meta: `rodada.fim` existe e `10 >= 10`. Chama `avancarRodada` (linha 62), que passa para a rodada 1 (`round2`).
24. O laço (linha 79) repete com a nova rodada. Sem meta, sem eco, a fila da round2 tem as fases de encontro. Então devolve a primeira.
25. Se a jogadora não tiver mais fases, `proximaFase` devolve `null`. `mostrarFase` vê `!fase` (linha 92) e chama `mostrarFinal`.

### 8.6 Um encontro com eco

Agora um caso mais complexo: a jogadora escolhe "Chamar no privado" na fase `r2-colega-turma`.

26. `renderEncontro` (linha 151) desenha as respostas. Como essa fase não é dupla, pula o bloco da linha 157.
27. A jogadora clica. Chama `onResposta` (linha 173), que chama `responderFase` (motor.js, linha 143) com a resposta escolhida.
28. Linha 144: a resposta não exige prova, pula. Linha 145: `aplicarEfeitos` com `{}` não faz nada. Linha 146: não gera prova. Linha 147: `contador` vai de 4 para 5 (exemplo).
29. Linha 148: a resposta tem `agenda`. Entra `{ id: 'r2-eco-colega-print', vence: 5 + 2 }`, ou seja, `vence: 7`.
30. Quando a jogadora responder mais duas fases, o `contador` chega a 7. Na próxima chamada de `proximaFase`, a linha 87 acha o eco: `vence (7) <= contador (7)`.
31. O eco é tirado da agenda (linha 89) e devolvido antes de qualquer fase da fila, porque a verificação de eco vem antes da fila.
32. O `main.js` desenha a fase `r2-eco-colega-print`, que é um encontro comum, com o mesmo código de tela.

Esse exemplo mostra por que o motor separa "decidir a próxima tela" (`proximaFase`) de "marcar consequências" (`responderFase`). Uma escolha pode só marcar algo, e outra chamada decide quando aparece.

---

## Capítulo 9. Experimentos guiados

A melhor forma de aprender é mudar algo e prever o resultado antes de rodar. Faça cada experimento, antes de olhar a resposta.

### Experimento 1: mudar um texto

Abra `src/data/fases/01-r1-gaslighting.json` e troque o `explicacaoErro`. Salve e recarregue a página. Sem mexer em código, a mensagem muda.

**Pergunta:** por que nenhum arquivo `.js` precisou ser alterado?
**Resposta:** porque `onDiagnostica` lê `fase.explicacaoErro` do objeto da fase, e esse objeto vem do JSON.

### Experimento 2: encurtar a rodada

Em `rodadas.json`, troque `"fim": { "conhecimento": 10 }` por `"fim": { "conhecimento": 2 }`.

**Previsão:** a rodada 1 termina depois de 2 acertos, e não de 10.
**Por que:** a linha 82 de `motor.js` compara `estado.conhecimento >= rodada.fim.conhecimento`. A meta é só um número.

### Experimento 3: desligar o ciclo

Apague a linha `"ciclo": true` de `rodadas.json` (e a vírgula que a precede, para o JSON continuar válido).

**Previsão:** quando as 4 fases acabarem, a rodada 1 termina mesmo sem chegar a 10.
**Por que:** a linha 95 só refaz a fila se `rodada.ciclo` for verdadeiro. Senão, cai no `else` da linha 97 e avança de rodada.

### Experimento 4: mudar a ordem

Troque o `"ordem": 1` de `01-r1-gaslighting.json` para `"ordem": 4`, e o de `04-r1-estereotipo.json` para `"ordem": 1`.

**Previsão:** o estereótipo aparece antes do gaslighting.
**Por que:** `fasesDaRodada` ordena pelo campo `ordem` (linha 36). O nome do arquivo não importa para a ordem de jogo.

### Experimento 5: quebrar de propósito

Em um efeito de `01-r2-...`, escreva `"bemestar": 5` (com `e` minúsculo).

**Previsão:** nada muda no jogo, e nenhum erro aparece.
**Por que:** `aplicarEfeitos` testa `chave in estado` (linha 56). `'bemestar'` não existe, então o efeito é ignorado.
**Como confirmar:** `npm run validar` acusa o efeito desconhecido.

Esse experimento mostra por que o validador existe.

---

## Capítulo 10. Glossário

**Arrow function**: forma curta de escrever função, como `(x) => x * 2`.

**Array**: lista ordenada de valores, entre colchetes `[ ]`. A primeira posição é 0.

**Boolean (verdadeiro ou falso)**: `true` ou `false`. Usado em condições.

**Callback**: função passada como parâmetro para outra. Ex.: `botao(texto, aoClicar)`, em que `aoClicar` é um callback.

**Chave (key)**: o nome de um campo de um objeto. Em `{ nome: 'Ana' }`, `nome` é a chave.

**Componente**: parte de uma tela que se repete. No projeto, a função `criar` monta componentes simples.

**Desestruturação**: pegar campos de um objeto ou itens de uma lista e guardá-los em variáveis numa só linha. Ex.: `const { acertou } = resultado;`.

**DOM**: a representação da página HTML dentro do navegador, que o JavaScript pode ler e mudar.

**Estado**: o conjunto de valores que mudam durante a partida.

**Evento**: algo que acontece com um elemento, como um clique.

**Expressão regular (regex)**: um padrão de texto usado para procurar ou validar. Em `satisfaz`, serve para ler regras como `>50`.

**Função**: bloco de código com nome, que recebe parâmetros e pode devolver um valor.

**Id**: um identificador único. Serve para achar um item numa lista de muitos.

**Import / export**: mecanismo para um arquivo usar coisas de outro.

**JSON**: formato de texto para guardar dados estruturados, com chaves e valores entre aspas.

**Laço (loop)**: estrutura que repete um bloco. `for` e `while`.

**Método**: função que pertence a um valor. Ex.: `lista.push(x)`.

**Null e undefined**: duas formas de "sem valor". `null` é uma escolha de quem programa; `undefined` é o que o programa devolve quando algo não existe.

**Objeto**: conjunto de pares chave-valor entre chaves `{ }`.

**Parâmetro**: valor que uma função recebe para trabalhar. Em `somar(a, b)`, `a` e `b` são parâmetros.

**Retorno**: valor que uma função devolve com `return`.

**Template string**: texto com valores dentro, entre crases, com `${ }`. Ex.: `` `Oi, ${nome}` ``.

**Variável**: nome que guarda um valor. `const` não pode ser trocado; `let` pode.

---

## Resumo final

O projeto é uma máquina de três peças:

1. **Os JSON** dizem **o que** existe: as fases, os inimigos, as amigas, os finais.
2. **O motor** (`motor.js`) diz **como** as coisas mudam: as barras, a fila, os ecos, a meta.
3. **A tela** (`main.js`) diz **como** mostrar: os botões, as barras, o diário.

Quando você quer mudar a história, mexe nos JSON. Quando quer mudar uma regra, mexe no motor. Quando quer mudar o visual ou o comportamento de um botão, mexe na tela. Cada uma dessas peças só conversa com as outras por meio de estruturas de dados bem definidas, e essa separação é o que deixa o projeto fácil de manter.
