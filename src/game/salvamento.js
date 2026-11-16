export function salvarJogo({ estado, fase, resolvida, duplaEscolhida }) {
  const faseId = resolvida ? null : (fase?.id ?? null);
  return JSON.stringify({ estado, faseId, duplaEscolhida: duplaEscolhida ?? null });
}

export function carregarJogo(raw, conteudo = {}) {
  try {
    const salvo = JSON.parse(raw ?? 'null');
    if (!salvo?.estado) return { estado: null, fase: null, resolvida: false, duplaEscolhida: null };

    let fase = null;
    if (salvo.faseId) fase = conteudo.fasesPorId?.[salvo.faseId] ?? null;

    return {
      estado: salvo.estado,
      fase,
      resolvida: !fase,
      duplaEscolhida: salvo.duplaEscolhida ?? null,
    };
  } catch {
    return { estado: null, fase: null, resolvida: false, duplaEscolhida: null };
  }
}
