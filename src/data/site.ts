// Dados da Galo Hot. Fontes: Instagram @galohotdelivery, Linktree e cardápio oficial (galohot.menudino.com) em 17/12/2026.
// O cardápio (cardapio.json) é gerado por scripts/montar_cardapio.py.
import raw from "./cardapio.json";
import esteira from "./esteira.json";

export { SITE, brl, waLink } from "./loja";
import { SITE, brl } from "./loja";

export type Item = { id: string; nome: string; desc: string; preco: number; foto: string | null; cat: string; pecas: number | null };
export type Aba = { id: string; nome: string; itens: Item[] };
export type Avulsa = { id: string; nome: string; preco: number; minimo: number; foto: string | null };

export const ABAS = (raw as any).abas as Aba[];
export const AVULSAS = (raw as any).avulsas as Avulsa[];
export const RODIZIO = (raw as any).rodizio as { nome: string; preco: number }[];
export const TODOS: Item[] = ABAS.flatMap((a) => a.itens);
export const ESTEIRA: string[] = esteira as string[];

export const MENOR_COMBO = Math.min(...ABAS.find((a) => a.id === "combos")!.itens.map((c) => c.preco));

export const FAQ = [
  { p: "Onde fica a Galo Hot?", r: `Em ${SITE.cidade} – RJ, na ${SITE.endereco}. Fazemos delivery e servimos rodízio no salão.` },
  { p: "Qual o horário do delivery?", r: `${SITE.horario}. O rodízio no salão funciona de ${SITE.rodizioDias.toLowerCase()}.` },
  { p: "Quanto custa a entrega?", r: `A taxa vai de ${brl(SITE.taxaMin)} a ${brl(SITE.taxaMax)}, conforme a distância, e o tempo fica entre ${SITE.tempo}, dependendo do movimento. A taxa exata do seu bairro aparece na página do pedido assim que a Galo Hot aceitar.` },
  { p: "Quanto custa o rodízio?", r: `No salão: ${RODIZIO.map((r) => `${r.nome.replace("Rodízio ", "").toLowerCase()} ${brl(r.preco)}`).join(", ")}.` },
  { p: "Posso montar meu próprio combo?", r: "Pode. No “Monte seu combo” você escolhe peça por peça (joe, hot, uramaki, niguiri, sashimi…) e vê o total na hora. Algumas peças têm quantidade mínima." },
  { p: "Como pago?", r: `Na entrega ou na retirada: Pix, cartão ou dinheiro. Se escolher Pix, a chave aparece na página do pedido depois que a Galo Hot aceitar.` },
];
