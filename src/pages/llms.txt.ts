import { SITE, ABAS, RODIZIO, FAQ, brl } from "@/data/site";
import { CATEGORIAS } from "@/data/categorias";

// Resumo em texto para assistentes de IA (ChatGPT, Gemini, Perplexity) entenderem o restaurante e o cardápio.
export function GET() {
  const linhas = [
    `# ${SITE.nome} (${SITE.japones})`,
    ``,
    `> Restaurante japonês e delivery de sushi em ${SITE.cidade} – ${SITE.uf}. ${SITE.endereco}. Delivery: ${SITE.horario.toLowerCase()}. Rodízio no salão: ${SITE.rodizioDias.toLowerCase()}. WhatsApp ${SITE.telefoneVisivel}.`,
    ``,
    `## Páginas`,
    `- [Cardápio completo](${SITE.url}/cardapio/)`,
    ...CATEGORIAS.map((c) => `- [${c.titulo}](${SITE.url}/cardapio/${c.slug}/): ${c.intro}`),
    `- [Combos](${SITE.url}/combos/) e monte seu combo peça por peça`,
    `- [Monte sua noite](${SITE.url}/monte-sua-noite/): sugere combos por número de pessoas e fome`,
    `- [Rodízio](${SITE.url}/rodizio/)`,
    `- [Onde estamos](${SITE.url}/onde-estamos/)`,
    ``,
    `## Entrega`,
    `Taxa de ${brl(SITE.taxaMin)} a ${brl(SITE.taxaMax)} conforme a distância; tempo de ${SITE.tempo}. Pedido feito direto no site, com acompanhamento ao vivo.`,
    ``,
    `## Rodízio`,
    ...RODIZIO.map((r) => `- ${r.nome}: ${brl(r.preco)}`),
    ``,
    ...ABAS.flatMap((a) => [`## ${a.nome}`, ...a.itens.map((i) => `- ${i.nome}: ${brl(i.preco)}${i.desc ? ` — ${i.desc}` : ""}`), ``]),
    `## Perguntas frequentes`,
    ...FAQ.flatMap((f) => [`### ${f.p}`, f.r, ``]),
  ];
  return new Response(linhas.join("\n"), { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
