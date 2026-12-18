// Regras do pedido pelo site, usadas pela tela e pelo servidor (api/). JavaScript puro, sem dependências,
// para as funções da Vercel conseguirem importar sem passar pelo Astro.

/** Delivery pela bio do Instagram: quinta a domingo, 18h30 às 23h (horário de Brasília). 0 = domingo. */
export const HORARIO = { dias: [0, 4, 5, 6], abre: "18:30", fecha: "23:00", fuso: "America/Sao_Paulo" };

/** Aberto agora? Se não, quando abre ("Abre amanhã às 18h30"). */
export function statusLoja(agora = new Date()) {
  const partes = new Intl.DateTimeFormat("en-US", { timeZone: HORARIO.fuso, weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(agora);
  const pega = (t) => partes.find((p) => p.type === t)?.value || "";
  const dia = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(pega("weekday"));
  const min = Number(pega("hour")) * 60 + Number(pega("minute"));
  const emMin = (h) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3));
  const aberto = HORARIO.dias.includes(dia) && min >= emMin(HORARIO.abre) && min < emMin(HORARIO.fecha);
  let prox = "";
  if (!aberto) {
    const nomes = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
    const h = HORARIO.abre.replace(":", "h");
    for (let k = 0; k < 8; k++) {
      const d = (dia + k) % 7;
      if (HORARIO.dias.includes(d) && (k > 0 || min < emMin(HORARIO.abre))) {
        prox = k === 0 ? `Abre hoje às ${h}` : k === 1 ? `Abre amanhã às ${h}` : `Abre ${nomes[d]} às ${h}`;
        break;
      }
    }
  }
  return { aberto, prox };
}

/** Data de hoje no fuso da loja, como 2026-12-18. */
export const hoje = (agora = new Date()) => new Intl.DateTimeFormat("en-CA", { timeZone: HORARIO.fuso }).format(agora);

/** Formas de pagamento (a confirmar com a Galo Hot: só o Pix é certo). Tudo é pago na entrega ou na retirada. */
export const PAGAMENTOS = [
  { id: "pix", nome: "Pix" },
  { id: "cartao", nome: "Cartão na entrega" },
  { id: "dinheiro", nome: "Dinheiro" },
];
export const LIMITES = { linhas: 40, quantidade: 50, lotes: 40, obs: 140 };

export const limpar = (t, max) => String(t ?? "").replace(/\s+/g, " ").trim().slice(0, max);
export const digitos = (t) => String(t ?? "").replace(/\D/g, "");
export const centavos = (reais) => Math.round(reais * 100);
export const reais = (c) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
export function telefoneBonito(t) {
  const d = digitos(t);
  return d.length === 11 ? `(${d.slice(0, 2)}) ${d.slice(2, 7)}-${d.slice(7)}` : d.length === 10 ? `(${d.slice(0, 2)}) ${d.slice(2, 6)}-${d.slice(6)}` : d;
}

/** Confere os dados de quem pede. Devolve os erros por campo (vazio = tudo certo). Valores em centavos. */
export function conferirCliente(d, total) {
  const e = {};
  if (limpar(d.nome, 80).length < 2) e.nome = "Escreva o seu nome.";
  if (![10, 11].includes(digitos(d.telefone).length)) e.telefone = "Telefone com DDD, como (22) 99999-9999.";
  if (d.modo === "entrega") {
    if (limpar(d.endereco, 120).length < 5) e.endereco = "Escreva a rua e o número.";
    if (limpar(d.bairro, 60).length < 2) e.bairro = "Escreva o bairro.";
  } else if (d.modo !== "retirada") e.modo = "Escolha entrega ou retirada.";
  if (!PAGAMENTOS.some((p) => p.id === d.pagamento)) e.pagamento = "Escolha como vai pagar.";
  if (d.pagamento === "cartao" && !["Crédito", "Débito"].includes(d.cartao)) e.cartao = "Escolha crédito ou débito.";
  if (d.pagamento === "dinheiro" && d.troco != null && !(Number.isInteger(d.troco) && d.troco >= total)) e.troco = `O troco precisa ser para ${reais(total)} ou mais.`;
  return e;
}

/** Caminho do pedido. O restaurante avança uma etapa por vez; pode recusar antes de sair. */
export const ETAPAS = ["novo", "preparo", "saiu", "concluido"];
export const nomeDaEtapa = (etapa, modo) => ({
  novo: "Enviado ao restaurante",
  preparo: "Aceito, em preparo",
  saiu: modo === "entrega" ? "Saiu para entrega" : "Pronto para retirar",
  concluido: modo === "entrega" ? "Entregue" : "Retirado",
  recusado: "Não foi aceito",
})[etapa];
