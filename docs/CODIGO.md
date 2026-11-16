# Guia do código

Este documento explica como o código do protótipo está organizado, o que faz cada parte e como fazer alterações com segurança.

Para editar **conteúdo** (fases, inimigos, textos, imagens), não é preciso ler este guia: veja `docs/COMO-EDITAR.md`.
Este guia é para quem vai mexer em **regras, telas ou estrutura**.

---

## 1. Visão geral

O jogo é uma página estática gerada pelo **Astro**. Não há servidor. Quando a página abre, o navegador roda um script que:

1. carrega o conteúdo (arquivos JSON de `src/data/`);
2. cria um **estado** (um objeto JavaScript com as barras, o diário, as provas etc.);
3. mostra a tela, espera a escolha da jogadora, aplica a regra e mostra a próxima tela.

O código é dividido em três camadas, de propósito:

| Camada | Arquivo | Pode usar HTML? | Função |
|---|---|---|---|
| Regras | `src/game/motor.js` | Não | Decide o que muda quando algo acontece |
| Conteúdo | `src/data/**/*.json` | Não | O que o jogador lê e quais números usar |
| Tela | `src/game/main.js` | Sim | Desenha, captura cliques e chama o motor |

Essa separação permite testar as regras sem abrir o navegador (`npm test`), e trocar o texto sem tocar em lógica.

Arquivos de entrada e apoio:

| Arquivo | Função |
|---|---|
| `src/pages/index.astro` | Estrutura da página (áreas de barras, cena, diário e a janela de pausa) e carregamento do script |
| `src/styles/jogo.css` | Cores (variáveis no topo do arquivo) e layout |
| `src/game/conteudo.js` | Lê todos os JSON e os entrega ao jogo |
| `scripts/validar-conteudo.mjs` | Verifica o conteúdo antes de rodar |
| `tests/motor.test.js` | Testes das regras |

---

## 2. O estado do jogo

Tudo o que muda durante a partida está num único objeto, criado por `criarEstado()` em `motor.js`:

```js
{
  bemEstar: 50,        // 0 a 100
  redeApoio: 50,       // 0 a 100
  exposicao: 0,        // 0 a 100
  conhecimento: 0,     // mínimo 0, sem máximo fixo
  prova: 0,            // quantas provas guardadas
  diario: [],          // ids dos termos acertados
  coracoes: { ana: 50, bia: 50, luiza: 50 },
  contador: 0,         // quantas fases já foram respondidas
  agenda: [],          // ecos marcados: { id, vence }
  rodadaIndex: 0,      // 0 = round1, 1 = round2, 2 = round3
  fila: []             // ids das fases que ainda faltam nesta rodada
}
```

Pontos importantes:

- **O estado é um objeto simples.** Não tem classes nem funções dentro. Isso facilita salvar (vira JSON) e testar.
- **`contador` é o relógio do jogo.** Ele não é tempo real: sobe 1 a cada fase respondida. Os ecos usam esse contador para saber quando aparecer.
- **`agenda` guarda os ecos prometidos.** Cada item tem `vence`, que é o valor do contador a partir do qual o eco pode aparecer.
- **`fila` é a ordem das próximas fases da rodada.** O motor tira a primeira a cada vez.

---

## 3. O motor (`src/game/motor.js`)

Cada função recebe o **conteúdo** (`conteudo`) e o **estado** (`estado`), altera o estado quando for o caso, e devolve um resultado.

### Funções exportadas

| Função | O que faz | Quando é chamada |
|---|---|---|
| `criarEstado(conteudo)` | Cria o estado inicial | Ao clicar em "Começar" |
| `iniciarRodada(conteudo, estado)` | Monta a fila de fases da rodada atual | No início de cada rodada |
| `rodadaAtual(conteudo, estado)` | Devolve a rodada em curso (ou `null`) | Pela tela, para mostrar as barras certas |
| `proximaFase(conteudo, estado)` | Decide a próxima tela e a devolve (ou `null` quando o jogo acabou) | Depois de cada resposta |
| `responderDiagnostica(conteudo, estado, fase, termo)` | Trata a escolha de um termo | Round 1 |
| `respostasDaFase(fase, termoEscolhido)` | Devolve a lista de respostas (considera a fase dupla) | Ao montar uma fase de encontro |
| `podeEscolher(estado, opcao)` | Diz se a opção está disponível (checa prova) | Ao montar os botões |
| `responderFase(conteudo, estado, fase, resposta)` | Aplica uma resposta de encontro ou eco | Round 2 |
| `responderConversa(conteudo, estado, fase, opcao)` | Aplica uma opção de conversa e devolve o resultado | Round 3 |
| `aplicarEfeitos(estado, efeitos)` | Aplica um bloco de efeitos, com os limites | Usada nas respostas |
| `calcularFinal(conteudo, estado)` | Escolhe o final e os epílogos | Ao fim da história |
| `satisfaz(valores, condicao)` | Compara valores com regras como `">50"` | Dentro de `calcularFinal` |

### Funções internas (não exportadas)

- `limitar(valor, min, max)`: mantém um número entre 0 e 100.
- `fasesDaRodada(conteudo, rodada)`: lista as fases normais de uma rodada, em ordem (ignora as agendadas).
- `avancarRodada(conteudo, estado)`: passa para a próxima rodada e monta a fila.

### Como `proximaFase` decide

Essa é a função mais importante do motor. Ela segue esta ordem, a cada chamada:

1. **Rodada atual existe?** Se não, o jogo acabou e a função devolve `null`.
2. **Meta da rodada atingida?** Se a rodada tem `fim` e o conhecimento já chegou lá, avança de rodada e repete.
3. **Há eco vencido?** Se a agenda tem um item com `vence <= contador`, tira esse eco da agenda e o devolve. Ecos têm prioridade sobre a fila.
4. **A fila acabou?** Se acabou:
   - se a rodada tem `ciclo: true`, a fila é refeita com todas as fases dela (o round 1 usa isso);
   - senão, avança de rodada e repete.
5. Tira a primeira fase da fila e a devolve.

### Como uma resposta de encontro é aplicada (`responderFase`)

Na ordem:

1. Se a resposta tem `exigeProva`, gasta uma prova.
2. Aplica os `efeitos` (com limites).
3. Se tem `geraProva`, ganha uma prova.
4. Aumenta o `contador` em 1.
5. Se tem `agenda`, marca o eco com `vence = contador + apos`.

### Como uma opção de conversa é aplicada (`responderConversa`)

- Em `dar_nome`, o resultado depende de `opcao.termo === fase.termoCorreto`: acerto soma `coracao` (padrão +5), erro soma `coracaoErro` (padrão -10).
- Em `ouvir` e `agir_junto`, usa o campo `coracao` direto.
- Depois aplica `efeitos` e aumenta o contador.

### Como o final é escolhido (`calcularFinal`)

- Monta um objeto com as quatro barras principais.
- Percorre `finais` na ordem e escolhe o primeiro sem `padrao` cuja `condicao` bate.
- Se nenhum bate, usa o final com `padrao: true`.
- Cada amiga recebe o epílogo `alto` (coração ≥ 50) ou `baixo`.

---

## 4. A tela (`src/game/main.js`)

### Estado da tela

A tela guarda quatro variáveis, além de `estado`:

| Variável | Significado |
|---|---|
| `fase` | A fase que está na tela |
| `resolvida` | `true` quando a jogadora já respondeu essa fase (o próximo passo é buscar outra) |
| `duplaEscolhida` | O termo escolhido na fase dupla (guarda a primeira etapa) |

### O fluxo da tela

```
comecar()  ──► mostrarFase() ──► proximaFase() (motor)
                  │                    │
                  │                    ├─ null ──► mostrarFinal()
                  ▼
             renderBarras()
             renderDiario()
             renderFase()  ──► renderDiagnostica | renderEncontro | renderConversa
                  │
          jogadora clica numa opção
                  │
   onDiagnostica | onResposta | onConversa
                  │   (chamam o motor e mudam o estado)
                  ▼
             resolverFase(texto)  ──► mostra o resultado e o botão "Continuar"
                  │
             clique em "Continuar" ──► mostrarFase()
```

### As funções principais

| Função | O que faz |
|---|---|
| `criar(tag, attrs, texto, filhos)` | Cria um elemento HTML. Ajuda a montar a tela sem escrever HTML em texto |
| `botao(texto, aoClicar, desabilitado)` | Cria um botão com a classe `opcao` |
| `salvar()` / `carregar()` | Grava e lê o progresso no `localStorage` |
| `mostrarAviso()` | Tela inicial com o aviso de conteúdo |
| `comecar()` | Cria o estado e entra no jogo |
| `mostrarFase()` | Pede a próxima fase ao motor, ou mostra o final |
| `renderFase()` | Escolhe a função de desenho pelo `tipo` da fase |
| `renderDiagnostica()`, `renderEncontro()`, `renderConversa()` | Desenham cada tipo de tela |
| `onDiagnostica()`, `onResposta()`, `onConversa()` | Tratam o clique e chamam o motor |
| `resolverFase(texto)` | Trava os botões, salva, mostra o resultado e o botão "Continuar" |
| `renderBarras()` | Mostra só as barras de `visiveis` da rodada atual |
| `renderDiario()` | Lista os termos acertados |
| `mostrarFinal()` | Mostra o final, os epílogos e apaga o progresso salvo |
| `recomecar()` | Apaga o progresso e volta à tela inicial |

### Constantes que você pode querer trocar

- `CHAVE_SAVE` (`'prototipo-misoginia-v1'`): nome da gravação no navegador. Se mudar a estrutura do estado, troque para `-v2`, senão jogadoras com progresso antigo podem ver erros.
- `ROTULOS_BARRAS`: nomes que aparecem nas barras.
- `ROTULOS_TIPO_CONVERSA`: nomes dos botões de conversa (Ouvir, Dar nome, Agir junto).

---

## 5. Conteúdo e código: como se conectam

| No JSON | No código |
|---|---|
| `rodada: "round1"` (fase) | `rodadas.json` precisa ter um item com `id: "round1"` |
| `tipo` da fase | `renderFase()` escolhe a função de desenho. Qualquer valor desconhecido cai em `renderEncontro()` |
| `efeitos: { bemEstar: 5 }` | `aplicarEfeitos()` soma o valor na chave do estado. Chaves que não existem no estado são ignoradas em silêncio (o validador avisa) |
| `visiveis: [...]` (rodada) | `renderBarras()` mostra só essas barras |
| `condicao` (final) | `satisfaz()` lê os valores montados em `calcularFinal()` |
| `inimigo`, `amiga` | `main.js` busca no conteúdo pelo `id` |

---

## 6. Como fazer alterações

Cada receita indica os arquivos a mexer, na ordem. Depois de cada uma, rode `npm test` e `npm run validar`.

### 6.1. Mudar uma regra de quando a rodada termina

- **Meta de conhecimento:** edite `"fim"` em `rodadas.json`. Não precisa mexer em código.
- **Outra regra (ex.: terminar quando o bem-estar zerar):** edite `proximaFase()` em `motor.js`, no bloco `if (rodada.fim ...)`. Adicione uma condição parecida, lendo `estado`.

### 6.2. Adicionar uma nova barra (exemplo: "cansaço")

1. `motor.js`, em `criarEstado()`: adicione `cansaco: 0,`.
   - `aplicarEfeitos()` já funciona com a nova chave, porque ela existe no estado.
2. `motor.js`, em `calcularFinal()`: adicione `cansaco: estado.cansaco,` ao objeto `valores`, para que finais possam usá-la.
3. `main.js`, em `ROTULOS_BARRAS`: adicione `cansaco: 'Cansaço',`.
4. `scripts/validar-conteudo.mjs`, no conjunto `EFEITOS`: adicione `'cansaco'`. Sem isso o validador acusa a chave.
5. `rodadas.json`: inclua `"cansaco"` em `visiveis` das rodadas em que ela deve aparecer.
6. Se ela deve ser limitada entre 0 e 100, nada a fazer: `aplicarEfeitos()` já limita qualquer chave que esteja no estado.
7. Se for usar em finais, use a chave em `condicao`, por exemplo `"cansaco": "<50"`.

### 6.3. Adicionar uma nova amiga

1. `personagens.json`: adicione o objeto com `id`, `nome`, `coracaoInicial`, `avatar` e `epilogo`.
2. Crie a imagem em `public/imagens/personagens/`.
3. Crie as fases de conversa dela (ver `docs/COMO-EDITAR.md`).

Não é preciso mexer no código: `calcularFinal()` e `renderBarras()` leem a lista de personagens.

### 6.4. Adicionar um novo tipo de opção de conversa (exemplo: "perguntar")

1. `motor.js`, em `responderConversa()`: trate o novo `tipo` se ele mudar algo além de `coracao` e `efeitos` (por exemplo, `if (opcao.tipo === 'perguntar') { ... }`).
2. `main.js`, em `ROTULOS_TIPO_CONVERSA`: adicione o nome do botão, por exemplo `perguntar: 'Perguntar'`.
3. `scripts/validar-conteudo.mjs`, no conjunto `TIPOS_CONVERSA`: adicione `'perguntar'`.

### 6.5. Adicionar um novo tipo de fase (exemplo: "minigame")

Este é o caso mais trabalhoso. Passos:

1. `motor.js`: crie a regra de resposta, por exemplo `responderMinigame(conteudo, estado, fase, escolha)`, que altera o `estado` e incrementa `contador`.
2. `main.js`: crie `renderMinigame()` que monta a tela, e chame-a em `renderFase()`:
   ```js
   if (fase.tipo === 'minigame') return renderMinigame();
   ```
   O handler de clique chama o motor e depois `resolverFase(texto)`, que já mostra o botão "Continuar".
3. `scripts/validar-conteudo.mjs`: adicione o tipo em `TIPOS` e confira os campos específicos dele.
4. `tests/motor.test.js`: escreva um teste para a nova regra.

### 6.6. Mudar cores e fontes

Tudo está no topo de `src/styles/jogo.css`, nas variáveis `--fundo`, `--painel`, `--texto`, `--suave` e `--destaque`. Trocar aqui muda o jogo inteiro.

### 6.7. Mudar textos fixos da tela

Textos que não estão no JSON (botões "Começar", "Continuar", "Pausar", o aviso inicial, o título "Diário") estão em `main.js` e `index.astro`. Procure a string, altere e rode `npm run dev`.

---

## 7. Testes

Os testes ficam em `tests/motor.test.js` e usam o módulo nativo do Node (`node:test`), sem instalar nada a mais.

Estrutura de um teste:

```js
test('descrição do que deve acontecer', () => {
  const c = conteudoDeExemplo();     // conteúdo mínimo, só para o teste
  const e = criarEstado(c);          // estado inicial
  iniciarRodada(c, e);
  // ... chamar as funções do motor ...
  assert.equal(e.conhecimento, 1);   // verificar o resultado
});
```

Recomenda-se escrever um teste **antes** de mudar uma regra. Assim, se a mudança quebrar outra parte, o teste avisa.

Rode com `npm test`.

---

## 8. Depuração

- **Abra o console do navegador** (F12, aba "Console"). Erros de JavaScript aparecem ali com o arquivo e a linha.
- **Conteúdo não aparece depois de criar um arquivo:** pare o `npm run dev` (Ctrl+C) e rode de novo. O Vite carrega a lista de arquivos ao iniciar.
- **Quer ver o estado durante a partida:** no console, digite `localStorage.getItem('prototipo-misoginia-v1')`. Mostra o estado salvo.
- **Quer zerar o progresso:** no console, `localStorage.removeItem('prototipo-misoginia-v1')` e recarregue a página.
- **Erro de conteúdo:** rode `npm run validar`. Ele diz o arquivo e o problema.

---

## 9. Limitações conhecidas do código

Estas limitações estão no código hoje. Vale conhecer antes de mexer.

1. **`salvar()` não trata erro.** Se o navegador bloquear o `localStorage` (alguns modos privados), `salvar()` lança exceção e o jogo para. `carregar()` já trata o erro; o `salvar()` precisa do mesmo tratamento.
2. **`calcularFinal()` só conhece quatro barras.** Se uma condição de final usar `cansaco` ou outra barra nova, é preciso incluí-la em `valores` (ver receita 6.2).
3. **Chaves de efeito erradas são ignoradas.** Um `"bemestar"` (com letra minúscula) não dá erro na partida, apenas não faz nada. O validador pega esse caso.
4. **Tipo de fase desconhecido vira encontro.** `renderFase()` usa `renderEncontro()` como padrão. Um erro de digitação no `tipo` faz a fase aparecer de forma errada, sem aviso. O validador pega esse caso.
5. **Não há teste de tela.** Os testes cobrem só as regras. Ver a tela depende de rodar o jogo.
6. **Reação da Luiza sem variantes.** A conversa tem uma só versão. Para criar variantes, seria preciso uma regra nova no motor.
7. **Os números são palpites.** Efeitos, limiares e corações devem ser ajustados com teste de pessoas.

---

## 10. Boas práticas para quem mexe no código

- Mude uma coisa de cada vez e rode `npm test` e `npm run validar` após cada mudança.
- Não coloque HTML dentro de `motor.js`. Se a regra precisar de um texto, o texto vai no JSON.
- Não coloque regra de jogo dentro de `main.js`. A tela só mostra e chama o motor.
- Ao mudar a forma do estado (novo campo, campo renomeado), troque a `CHAVE_SAVE`, para que progressos antigos não quebrem.
- Comente o motivo de uma regra, não o que o código faz. Ex.: "// Ecos vencidos têm prioridade sobre a fila." é útil; "// soma 1 no contador" não é.
