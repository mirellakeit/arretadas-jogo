# Nova história (rodadas, ecos e 4 finais)

Roteiro e ilustrações vêm da página "alta fidel" do Figma (Jogo Arretadas).

## Estrutura

- **Round 1 · Tutorial** — `src/data/fases/01…08-r1-*.json` (as de deepfakes e doxxing estão marcadas `"obsoleta": true`, o jogo as ignora; pode apagar).
  6 perguntas fixas: a definição do termo é a pergunta e a jogadora escolhe entre 3 termos.
  Acertando ou errando, a explicação aparece e o termo vai para o glossário. A primeira fase traz as 6 cenas do prólogo.
  **Só entram palavras que voltam depois:** os 6 termos do Round 1 (gaslighting, mansplaining, sexismo, bropriating, masculinismo, machosfera)
  são exatamente os que aparecem nas conversas do Round 3, e as 3 opções de cada pergunta também saem desse grupo.
  Para ter mais perguntas, copie um desses arquivos, troque o `id`, a `ordem` e o termo (`termoCorreto`, `opcoes`, `estimulo`, `explicacao`) e ajuste "Pergunta X de N" em todas.
- **Round 2 · Internet** — `10…12-r2-*.json`: Thalon, primo e ex da Dimitria. Cada reação mexe em Bem-estar, Rede de apoio e Exposição (▲ = +10, ▲▲ = +20, ▼ = −10).
- **Round 3 · Vida real** — `20…22-r3-*.json`. Para cada amiga: cena em que ela fala → tela com a barra de coração e 3 termos → cena com a reação dela.
  Acertar sobe o coração (+40) e desbloqueia o termo. Há **duas tentativas**: o primeiro erro tira só metade (−7) e a
  amiga deixa tentar de novo (acertar na segunda rende +30); o segundo erro tira o valor cheio (−15) e encerra a conversa.
  **Regra de coerência:** todo termo que aparece nas conversas do Round 3 (o certo e os dois errados) precisa ter sido ensinado
  por uma pergunta do Round 1. `npm run validar` (e `npm test`) falham com a mensagem exata se você usar um termo que não foi ensinado,
  se o Round 1 tiver um termo (certo ou nas opções) que não volta no Round 3, e se "Pergunta X de N" não bater com a quantidade real de perguntas.

## Ecos

Um eco é uma fase marcada com `"agendada": true`. Ela só aparece depois que uma resposta pede, no campo `agenda` da resposta:

```json
"agenda": { "eco": "r2-eco-thalon-print", "apos": 1 }
```

- `apos`: quantas fases respondidas depois (no jogo todo) o eco aparece.
- `{ "eco": "...", "rodada": "round3", "aposNaRodada": 1 }`: o eco só aparece na rodada indicada, depois de N fases dela.
- `agenda` também pode ser uma lista, para a mesma resposta agendar mais de um eco.

| Quem | Eco | Quando aparece |
| --- | --- | --- |
| Thalon | um eco diferente para cada reação: DM, print circulando, ataque à amiga | depois da fase seguinte (Round 2) |
| Primo | volta ao assunto no grupo da família | depois de mais 2 fases (fim do Round 2) |
| Primo | almoço de família, ao vivo | depois da 1ª conversa do Round 3 |

## Barras e finais

Começam em Bem-estar 60, Rede de apoio 30, Exposição 0 (`criarEstado`, `src/game/motor.js`).
O final é escolhido pela barra mais longe do ideal (`finais.json`, campo `falha`):

| Final | Quando |
| --- | --- |
| Bem-estar baixo | bemEstar abaixo de 60 |
| Rede de apoio baixa | redeApoio abaixo de 70, **ou** menos de 2 amigas com coração alto no Round 3 |
| Alta exposição | exposicao acima de 40 |
| Perfeito | nenhum critério falhou (`"padrao": true`): barras boas **e** pelo menos 2 das 3 amigas com coração alto |

O coração de uma amiga é "alto" a partir de 50 (`CORACAO_ALTO` em `motor.js`; é o mesmo corte do epílogo bom dela).
Acertar o termo dá +40 (+30 se for na segunda tentativa), o primeiro erro tira 7, o segundo tira 15, e todas começam em 30. Ou seja: para o final perfeito é preciso acertar
o termo de pelo menos 2 amigas. No `finais.json` isso é o critério `{ "chave": "amigasProximas", "minimo": 2, "peso": 8 }`:
o "peso" faz cada amiga que falta valer 8 pontos de barra na disputa contra as outras falhas (valor calibrado
simulando os 19.683 caminhos: com peso maior, o coração engole todos os outros finais).

Empate: vale o primeiro final da lista. Durante o Round 3 a tela mostra o coração das três amigas, com o da
amiga que está falando em destaque.

## Cenas (cutscenes)

Qualquer fase pode ter `"cenas": [{ "imagem": "...", "texto": "...", "nome": "opcional" }]`: elas aparecem em tela cheia
antes da fase, com a seta `>` para avançar. Cenas ou finais com `"provisoria": true` usam uma ilustração emprestada ou o
"insira imagem aqui"; `npm run validar` lista todas, para você trocar quando a arte chegar (basta mudar o caminho da imagem).

## Arquivos antigos

Arquivos com `"obsoleta": true` são ignorados pelo jogo e podem ser apagados (versões anteriores de fases e inimigos).

## Telas extras

- **Meus finais:** galeria aberta pelo menu (e pela capa, depois do primeiro final). Mostra os finais já vistos, com imagem e texto, e deixa
  os outros bloqueados. O registro fica no aparelho (`prototipo-misoginia-finais`) e não some com "Jogar de novo".
- **Glossário:** o botão do topo traz o nome "Glossário" e, quando um termo novo é liberado, aparece o aviso "Novo termo no glossário!".

## Rejogar pula o que já foi acertado

Depois de ver pelo menos um final, "Jogar" não repete no Round 1 as perguntas que a jogadora já acertou (em qualquer partida anterior).
Os ids acertados ficam no aparelho (`prototipo-misoginia-acertos`) e não somem com "Jogar de novo". As perguntas puladas contam como aprendidas
(barra de conhecimento e termo no glossário), saem da trilha de progresso com um marcador listrado e um aviso no topo da primeira pergunta
explica o que foi pulado. As cenas de abertura (as da primeira pergunta) continuam aparecendo. Se todas as perguntas já foram acertadas, o jogo
mostra a abertura, avisa e segue direto para o Round 2. A regra está em `pularDominadas`, no `motor.js`.
