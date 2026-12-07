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

// Arquivos antigos que não puderam ser apagados ficam marcados com "obsoleta": true e são ignorados.
const ativos = (modulos) => Object.keys(modulos).sort().map((caminho) => modulos[caminho]).filter((item) => !item.obsoleta);
const fases = ativos(modulosDeFases);
const inimigos = ativos(modulosDeInimigos);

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
