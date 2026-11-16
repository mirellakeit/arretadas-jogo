# Protótipo do jogo sobre misoginia digital

Este é um protótipo jogável, feito com **Astro** (que gera páginas estáticas), **HTML**, **CSS** e **JavaScript**.
Ele não tem servidor nem banco de dados: o progresso fica salvo no próprio navegador.

O objetivo do protótipo é testar **a mecânica e o conteúdo**, e deixar a equipe editar fases, inimigos e ilustrações sem programar.

---

## Como rodar

Você precisa ter o **Node.js** instalado (versão 20 ou superior, em https://nodejs.org).

No terminal, dentro da pasta do projeto:

```bash
npm install        # instala as dependências (só na primeira vez)
npm run dev        # abre o jogo em http://localhost:4321
```

Outros comandos:

| Comando | O que faz |
|---|---|
| `npm run dev` | Roda o jogo no seu computador, com atualização automática ao salvar |
| `npm run validar` | Confere o conteúdo: ids repetidos, imagens que faltam, referências quebradas |
| `npm test` | Roda os testes das regras do jogo |
| `npm run build` | Gera a versão final na pasta `dist/` (pronta para hospedar) |

Sempre que você mudar algum JSON ou imagem, rode `npm run validar`. Ele diz exatamente o que está errado e em qual arquivo.

---

## Mapa do projeto

```
prototipo-misoginia/
├── src/
│   ├── data/                  ← O CONTEÚDO. Quase tudo que você vai editar está aqui.
│   │   ├── rodadas.json       ← As três rodadas e as barras que aparecem em cada uma
│   │   ├── fases/             ← Uma fase por arquivo (cenas, encontros, conversas)
│   │   ├── inimigos/          ← Os comentários maldosos (um arquivo por inimigo)
│   │   ├── personagens.json   ← As amigas (Ana, Bia, Luiza) e seus epílogos
│   │   ├── termos.json        ← Os termos do diário e suas definições
│   │   ├── recuperacao.json   ← A tela de bem-estar baixo e suas atividades
│   │   └── finais.json        ← Os finais e as condições para cada um
│   ├── game/                  ← O CÓDIGO. Só mexa aqui se a regra precisar mudar.
│   │   ├── motor.js           ← As regras (como as barras mudam, quando termina um round…)
│   │   ├── conteudo.js        ← Carrega os JSON. Não precisa mexer.
│   │   └── main.js            ← A tela (o que aparece e como)
│   ├── pages/index.astro      ← A página única do jogo (estrutura HTML)
│   └── styles/jogo.css        ← As cores e o layout
├── public/imagens/            ← AS ILUSTRAÇÕES. Coloque suas imagens aqui.
│   ├── cenas/                 ← Fundos das cenas (dm.svg, feed.svg…)
│   └── personagens/           ← Avatares de inimigos e amigas
├── scripts/validar-conteudo.mjs   ← O verificador do conteúdo
├── tests/motor.test.js        ← Testes das regras
└── docs/                      ← Documentação extra
```

**Regra de ouro:** para mudar o que o jogador lê, veja a pasta `src/data/`. Para mudar como o jogo funciona, veja `src/game/motor.js`.

---

## O fluxo do jogo, passo a passo

Esta é a sequência exata que o código segue. Cada passo indica o arquivo que o controla.

**1. Aviso de conteúdo** (`main.js`, função `mostrarAviso`)
A tela inicial avisa sobre o tema e tem o botão "Começar". Não há tutorial.

**2. Round 1 · Reconhecer** (`rodadas.json` → `round1`)
- Cada fase vem de um arquivo em `fases/` com `"rodada": "round1"`, na ordem do campo `ordem`.
- A jogadora escolhe um termo entre as opções.
- **Acerto:** conhecimento +1 e o termo entra no diário.
- **Erro:** conhecimento -1 (nunca abaixo de 0), aparece a explicação (`explicacaoErro`), e a mesma situação volta mais tarde.
- Quando a fila acaba, o round volta às cenas (`"ciclo": true`) até o conhecimento chegar a 10 (`"fim"`).
- Nesse round só aparece a barra de conhecimento (`"visiveis"`).

**3. Round 2 · Reagir** (`rodadas.json` → `round2`)
- Cada fase é um **encontro**: um comentário de um inimigo (`inimigos/`) e 2 ou 3 respostas.
- Cada resposta altera bem-estar, rede de apoio, exposição e outras barras (`efeitos`).
- Se a resposta tem `agenda`, um **eco** é marcado e aparece algumas fases depois, com a consequência.
- Se a fase tem `dupla`, a jogadora primeiro escolhe o padrão (ex.: gaslighting). Se acerta, recebe as respostas com pista (`respostas`); se erra, recebe as respostas sem pista (`respostasSemPista`).
- Se o bem-estar chega a 5 ou menos, aparece a **tela de recuperação** (`recuperacao.json`) antes da próxima fase. Ela tem a opção de não recuperar.
- O round acaba quando a fila de fases acaba.

**4. Passagem para o Round 3**
As barras de exposição e rede de apoio saem da tela, e entram as barras de cada amiga.

**5. Round 3 · Cuidar** (`rodadas.json` → `round3`)
- Cada fase é uma **conversa** com uma amiga (`personagens.json`).
- As opções são de três tipos: **ouvir**, **dar nome** (escolher o termo certo) e **agir junto**.
- "Dar nome" com o termo certo sobe o coração da amiga; com o termo errado, ela diz "não acho que se encaixe" e o coração desce.
- "Agir junto" pode exigir uma prova guardada (`exigeProva`) no Round 2. Sem prova, a opção fica desabilitada.
- Cada conversa costuma custar um pouco de bem-estar da protagonista.

**6. Final** (`finais.json`)
- O jogo testa os finais na ordem do arquivo e mostra **o primeiro cuja condição bate**.
- O último final tem `"padrao": true` e é usado quando nenhum outro bate.
- Depois, cada amiga aparece com um epílogo: o alto se o coração for 50 ou mais, o baixo se for menos.

**Progresso salvo:** a cada passo o jogo grava o estado no navegador. Fechar e reabrir retoma do mesmo ponto. O botão "Pausar" (sempre visível) tem a opção "Recomeçar".

---

## Como adicionar coisas (sem programar)

Os modelos prontos, com cada campo explicado, estão em **docs/COMO-EDITAR.md**.

Em resumo:

- **Nova fase:** copie um arquivo de `src/data/fases/`, dê um novo `id` e ajuste os campos. A fase entra sozinha no jogo, desde que a `rodada` exista.
- **Novo inimigo:** copie um arquivo de `src/data/inimigos/` e use o `id` dele no campo `inimigo` de uma fase.
- **Nova imagem:** coloque o arquivo em `public/imagens/` e escreva o caminho no JSON, começando com `/imagens/`. Veja a seção de imagens abaixo.
- **Novo termo:** adicione uma entrada em `termos.json`. Ela pode então aparecer em opções de fases.
- **Nova amiga:** adicione em `personagens.json` e crie um avatar.

Depois de cada mudança, rode `npm run validar`.

---

## Imagens e ilustrações

- Formatos aceitos: **SVG** (recomendado, fica nítido em qualquer tela), PNG, JPG ou WebP.
- Tamanho sugerido: 800 × 500 px para cenas, 120 × 120 px para avatares.
- Os arquivos atuais são **placeholders** (imagens de exemplo com o nome da cena). Basta trocar o arquivo, mantendo o mesmo nome, ou trocar o caminho no JSON.
- Se o campo `imagem` estiver ausente, a cena simplesmente não mostra ilustração.
- Quem não tem imagem ainda pode deixar o campo de fora, sem quebrar nada.

---

## O que este protótipo ainda não faz

Para a equipe saber o que testar e o que decidir:

- **Não está testado num navegador real.** Foi verificado com o build do Astro, com testes das regras e com uma partida simulada. Recomenda-se abrir `npm run dev` e jogar uma vez antes de qualquer apresentação.
- **Reação da família (Luiza):** o enunciado sugere que a reação da prima muda conforme a resposta dada ao primo. Hoje há uma só versão da conversa. Dá para criar variantes, mas isso ainda não está implementado.
- **Número de fases:** o Round 2 tem 5 encontros e 2 ecos. A especificação previa 7 encontros no total, com o eco do primo no Round 3. Ajuste pelos arquivos de `fases/`.
- **Calibragem de valores:** os números (efeitos, limiares, corações) são palpites iniciais para testar a sensação do jogo. Eles devem ser ajustados com jogadoras reais.
- **Canais de ajuda:** a página de pausa tem o texto `[inserir canais de ajuda]`. Precisa ser substituído por contatos reais e revisados antes de qualquer teste com público.
- **Acessibilidade:** as cores e o contraste foram pensados, mas ainda não foram medidos.
- **Final:** os textos dos finais e epílogos são exemplos.
