// src/game/conteudo.js
// CARREGA TODO O CONTEÚDO. Para adicionar fase ou inimigo, basta criar um .json na pasta certa.
// Não é preciso mexer neste arquivo.
import rodadas from '../data/rodadas.json';
import personagens from '../data/personagens.json';
import termos from '../data/termos.json';
import finais from '../data/finais.json';

// Vite lê automaticamente todos os arquivos da pasta no momento do build.
const modulosDeFases = import.meta.glob('../data/fases/*.json', { eager: true, import: 'default' });
const modulosDeInimigos = import.meta.glob('../data/inimigos/*.json', { eager: true, import: 'default' });

const porId = (lista) => Object.fromEntries(lista.map((item) => [item.id, item]));

const fases = Object.keys(modulosDeFases).sort().map((caminho) => modulosDeFases[caminho]);
const inimigos = Object.keys(modulosDeInimigos).sort().map((caminho) => modulosDeInimigos[caminho]);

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
