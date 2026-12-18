// Preço de cada linha do pedido, sempre pelo cardápio guardado no site (nunca pelo que o navegador manda).
import cardapio from "../src/data/cardapio.json" with { type: "json" };
import { LIMITES, centavos, limpar } from "../src/lib/regras.js";

const ITENS = new Map(cardapio.abas.flatMap((a) => a.itens.map((i) => [i.id, i])));
const AVULSAS = new Map(cardapio.avulsas.map((a) => [a.id, a]));
const qtd = (v, max) => (Number.isInteger(v) && v >= 1 && v <= max ? v : 0);

/** Linha do pedido → { nome, detalhes, preco (centavos), quantidade, total } ou { problema }. */
export function detalhar(linha) {
  const quantidade = qtd(linha?.qtd, LIMITES.quantidade);
  const ref = linha?.ref;
  if (!quantidade || !ref || typeof ref !== "object") return { problema: "Confira as quantidades da sacola." };
  const pronto = (nome, preco, detalhes) => ({ nome, preco, quantidade, total: preco * quantidade, detalhes });

  if (ref.tipo === "item") {
    const i = ITENS.get(ref.id);
    if (!i) return { problema: "Um item da sacola saiu do cardápio. Tire ele e tente de novo." };
    const obs = limpar(ref.obs, LIMITES.obs);
    return pronto(i.nome, centavos(i.preco), obs ? [`Obs.: ${obs}`] : []);
  }
  if (ref.tipo === "monte" && ref.pecas && typeof ref.pecas === "object") {
    const partes = Object.entries(ref.pecas);
    if (!partes.length || partes.length > 30) return { problema: "Confira o combo montado." };
    let preco = 0, pecas = 0;
    const detalhes = [];
    for (const [id, n] of partes) {
      const a = AVULSAS.get(id);
      // peças com "mínimo 5" andam de 5 em 5 e o preço do cardápio é o do lote
      if (!a || !Number.isInteger(n) || n < a.minimo || n % a.minimo || n / a.minimo > LIMITES.lotes) return { problema: "Confira o combo montado." };
      preco += centavos(a.preco) * (n / a.minimo);
      pecas += n;
      detalhes.push(`${n}x ${a.nome}`);
    }
    return pronto(`Combo montado (${pecas} peças)`, preco, detalhes);
  }
  return { problema: "Confira os itens da sacola." };
}
