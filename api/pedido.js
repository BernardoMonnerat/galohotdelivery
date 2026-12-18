// Pedido do cliente: POST cria, GET acompanha. Preço e dados são conferidos aqui, nunca pela tela.
import { randomBytes } from "node:crypto";
import { PAGAMENTOS, LIMITES, conferirCliente, digitos, hoje, limpar, reais, statusLoja, telefoneBonito } from "../src/lib/regras.js";
import { detalhar } from "./_cardapio.js";
import { corpo, json, lerLoja, lerPedidos, mudarPedidos, protegido } from "./_base.js";

const recusa = (erro, status = 409, mais = {}) => json({ erro, ...mais }, status);

export const POST = protegido(async (req) => {
  const c = await corpo(req);
  if (!c || !Array.isArray(c.itens) || !c.cliente || typeof c.cliente !== "object" || !/^[\w-]{16,64}$/.test(c.chave ?? "")) return recusa("O pedido chegou incompleto. Recarregue a página e tente de novo.", 400);
  if ((await lerLoja()).pausada) return recusa("A Galo Hot parou de receber pedidos pelo site agora. Chame no WhatsApp.", 409);
  if (!c.itens.length || c.itens.length > LIMITES.linhas) return recusa("Confira os itens da sacola.", 400);
  const itens = c.itens.map(detalhar);
  const ruim = itens.find((i) => i.problema);
  if (ruim) return recusa(ruim.problema, 409);

  const d = c.cliente, entrega = d.modo === "entrega";
  const subtotal = itens.reduce((s, i) => s + i.total, 0);
  const troco = d.pagamento === "dinheiro" && Number.isInteger(d.troco) ? d.troco : null;
  const erros = conferirCliente({ ...d, troco }, subtotal);
  if (Object.keys(erros).length) return json({ erro: "Confira os dados marcados.", erros }, 400);
  if (c.subtotal !== subtotal) return recusa(`Um preço mudou: os itens agora somam ${reais(subtotal)}. Confira e envie de novo.`, 409);

  const data = hoje(), st = statusLoja(), telefone = telefoneBonito(d.telefone);
  const r = await mudarPedidos(data, (dia) => {
    const ja = dia.pedidos.find((p) => p.chave === c.chave);
    if (ja) return { semGravar: true, valor: ja }; // mesmo pedido enviado duas vezes (toque duplo, internet ruim)
    const abertos = dia.pedidos.filter((p) => p.etapa === "novo" && digitos(p.cliente.telefone) === digitos(telefone));
    if (abertos.length >= 3 || dia.pedidos.length >= 600) return { semGravar: true, valor: null };
    const agora = new Date().toISOString();
    const novo = {
      id: `${data}.${randomBytes(15).toString("base64url")}`, chave: c.chave, numero: ++dia.ultimo, data,
      etapa: "novo", passos: { novo: agora }, modo: entrega ? "entrega" : "retirada",
      agendado: st.aberto ? "" : st.prox, // feito com a loja fechada: fica para a abertura
      itens, subtotal, taxa: entrega ? null : 0, total: entrega ? null : subtotal,
      obs: limpar(d.obs, LIMITES.obs),
      cliente: { nome: limpar(d.nome, 80), telefone, ...(entrega && { endereco: limpar(d.endereco, 120), bairro: limpar(d.bairro, 60), referencia: limpar(d.referencia, 120) }) },
      pagamento: { id: d.pagamento, nome: PAGAMENTOS.find((p) => p.id === d.pagamento).nome, ...(d.pagamento === "cartao" && { cartao: d.cartao }), ...(troco && { troco }) },
    };
    dia.pedidos.push(novo);
    return novo;
  });
  if (!r) return recusa("Você já tem pedidos esperando resposta. Aguarde a Galo Hot aceitar.", 429);
  return json({ id: r.id, numero: r.numero }, 201);
});

/** Quem tem o código do pedido vê só o andamento e os itens, nunca endereço ou telefone. */
export const GET = protegido(async (req) => {
  const id = new URL(req.url).searchParams.get("id") ?? "";
  if (!/^\d{4}-\d{2}-\d{2}\.[\w-]{20}$/.test(id)) return recusa("Pedido não encontrado.", 404);
  const p = (await lerPedidos(id.slice(0, 10))).find((x) => x.id === id);
  if (!p) return recusa("Pedido não encontrado.", 404);
  const { numero, data, etapa, passos, modo, agendado, itens, subtotal, taxa, total, motivo, previsao } = p;
  // chave Pix só depois que o restaurante aceitou (aí o total com a taxa já está certo)
  const pix = p.pagamento.id === "pix" && ["preparo", "saiu"].includes(etapa) ? (await lerLoja()).pix || "" : "";
  return json({ id, numero, data, etapa, passos, modo, agendado, itens, subtotal, taxa, total, motivo, previsao, pagamento: p.pagamento.nome, pix });
});
