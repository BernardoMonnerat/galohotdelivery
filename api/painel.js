// Painel do restaurante: ver os pedidos, aceitar (com a taxa do bairro), avançar, recusar, pausar e chave Pix.
import { ETAPAS, hoje, limpar } from "../src/lib/regras.js";
import { chaveCerta, cookie, corpo, doRestaurante, json, lerLoja, lerPedidos, mudarLoja, mudarPedidos, protegido } from "./_base.js";

const semChave = ({ chave, ...p }) => p;
const ontem = () => hoje(new Date(Date.now() - 864e5));

/** Pedidos de hoje e de ontem (o pedido feito tarde da noite ou agendado não some na virada do dia). */
export const GET = protegido(async (req) => {
  if (!doRestaurante(req)) return json({ erro: "Entre com a chave." }, 401);
  const [loja, a, b] = await Promise.all([lerLoja(), lerPedidos(ontem()), lerPedidos(hoje())]);
  return json({ pedidos: [...a, ...b].map(semChave), loja });
});

export const POST = protegido(async (req) => {
  const c = await corpo(req);
  if (!c) return json({ erro: "Pedido inválido." }, 400);
  if (c.acao === "entrar") return chaveCerta(c.chave) ? json({ ok: true }, 200, { "set-cookie": cookie(true) }) : json({ erro: "Chave errada." }, 401);
  if (c.acao === "sair") return json({ ok: true }, 200, { "set-cookie": cookie(false) });
  if (!doRestaurante(req)) return json({ erro: "Entre com a chave." }, 401);

  if (c.acao === "etapa") {
    const recusar = c.etapa === "recusado";
    if (!/^\d{4}-\d{2}-\d{2}\./.test(c.id ?? "") || (!recusar && !ETAPAS.includes(c.etapa))) return json({ erro: "Pedido inválido." }, 400);
    const taxa = c.taxa;
    if (c.etapa === "preparo" && taxa != null && !(Number.isInteger(taxa) && taxa >= 0 && taxa <= 20000)) return json({ erro: "Taxa inválida." }, 400);
    const p = await mudarPedidos(c.id.slice(0, 10), (dia) => {
      const x = dia.pedidos.find((y) => y.id === c.id);
      // Só anda uma etapa por vez, e recusar só antes de sair: um segundo toque não pula etapa.
      const pode = x && (recusar ? ["novo", "preparo"].includes(x.etapa) : ETAPAS.indexOf(c.etapa) === ETAPAS.indexOf(x.etapa) + 1 && x.etapa !== "recusado");
      if (!pode) return { semGravar: true, valor: x ?? null };
      if (c.etapa === "preparo" && x.modo === "entrega") {
        if (taxa == null) return { semGravar: true, valor: { erro: "Escreva a taxa de entrega do bairro." } };
        x.taxa = taxa; x.total = x.subtotal + taxa;
      }
      if (c.etapa === "preparo") x.previsao = limpar(c.previsao, 40);
      x.etapa = c.etapa; x.passos[c.etapa] = new Date().toISOString();
      if (recusar) x.motivo = limpar(c.motivo, 140);
      return x;
    });
    if (p?.erro) return json(p, 400);
    return p ? json({ pedido: semChave(p) }) : json({ erro: "Pedido não encontrado." }, 404);
  }
  if (c.acao === "loja") {
    return json({ loja: await mudarLoja((l) => {
      if (typeof c.pausada === "boolean") l.pausada = c.pausada;
      if (typeof c.pix === "string") l.pix = limpar(c.pix, 120);
      return l;
    }) });
  }
  return json({ erro: "Ação desconhecida." }, 400);
});
