// Uma página por aba do cardápio (/cardapio/<slug>/): nome em japonês para a abertura animada, título para o Google
// e um texto curto que explica o prato. Os textos descrevem o tipo de prato (o que é um hot roll, um temaki…),
// sem inventar nada da casa; o que é da Galo Hot (itens e preços) vem do cardápio oficial.
import { ABAS, type Aba } from "./site";

type Info = { slug: string; jp: string; leitura: string; titulo: string; intro: string; busca: string };

const INFO: Record<string, Info> = {
  combos: { slug: "combos", jp: "セット", leitura: "setto", titulo: "Combos de sushi", busca: "combo de sushi", intro: "Combinados prontos com várias peças no mesmo barco: em salmão de 15 a 200 peças, combos especiais, linha premium e pocket combo com bebida." },
  novidades: { slug: "novidades", jp: "新作", leitura: "shinsaku", titulo: "Novidades", busca: "novidades de sushi", intro: "O que entrou por último no cardápio: joes com cobertura, niguiris maçaricados, harumakis doces, bolinhos e sobremesas." },
  hot: { slug: "hot-roll", jp: "ホット", leitura: "hotto", titulo: "Hot roll", busca: "hot roll", intro: "Hot roll é o sushi empanado na farinha panko e frito: crocante por fora, quentinho por dentro. Tem filadélfia, camarão, kani e versões doces com Nutella." },
  uramaki: { slug: "uramaki", jp: "裏巻き", leitura: "uramaki", titulo: "Uramaki", busca: "uramaki", intro: "Uramaki é o sushi “ao contrário”: o arroz fica por fora e a alga por dentro, envolvendo o recheio. Aqui com salmão, camarão, kani, crispy e coberturas da casa." },
  hossomaki: { slug: "hossomaki", jp: "細巻き", leitura: "hosomaki", titulo: "Hossomaki", busca: "hossomaki", intro: "Hossomaki é o rolinho fino, com a alga por fora e um recheio principal: salmão, kani, pepino, camarão empanado ou filadélfia." },
  joe: { slug: "joe", jp: "ジョー", leitura: "jō", titulo: "Joe e jow jow", busca: "joe de salmão", intro: "No joe, uma lâmina de salmão abraça o bolinho de arroz e por cima vai a cobertura: cream cheese, geleias, cebola crispy, tartar de camarão e outras." },
  niguiri: { slug: "niguiri-e-sashimi", jp: "握り・刺身", leitura: "nigiri · sashimi", titulo: "Niguiri e sashimi", busca: "sashimi", intro: "Niguiri é o bolinho de arroz moldado à mão com uma fatia por cima. Sashimi são só as fatias do peixe, sem arroz, como o lombo de salmão." },
  temaki: { slug: "temaki", jp: "手巻き", leitura: "temaki", titulo: "Temaki e copomaki", busca: "temaki", intro: "Temaki é o cone de alga recheado com arroz, salmão e cream cheese. O copomaki é a mesma ideia servida no copo de 300 ml." },
  harumaki: { slug: "harumaki", jp: "春巻き", leitura: "harumaki", titulo: "Harumaki e haruhot", busca: "harumaki", intro: "Harumaki é o rolinho primavera crocante. Tem salgado (salmão, camarão, frango com catupiry) e doce (banana nevada, churros, Romeu e Julieta)." },
  porcoes: { slug: "porcoes", jp: "一品", leitura: "ippin", titulo: "Porções e sushi burger", busca: "ceviche e porções japonesas", intro: "Para acompanhar ou dividir: ceviche, carpaccio de salmão, poke, sunomono, camarão empanado, bolinhos e o sushi burger." },
  bebidas: { slug: "bebidas", jp: "飲み物", leitura: "nomimono", titulo: "Bebidas", busca: "bebidas", intro: "Refrigerantes, sucos, água, cervejas long neck, vinhos, saquê e doses." },
  adicionais: { slug: "adicionais", jp: "追加", leitura: "tsuika", titulo: "Adicionais", busca: "molhos e adicionais", intro: "Shoyu extra, teriyaki, cream cheese, wasabi, gengibre, geleias e o clip de hashi para quem está começando." },
};

export type Categoria = Aba & Info;
export const CATEGORIAS: Categoria[] = ABAS.map((a) => ({ ...a, ...INFO[a.id] }));
export const porSlug = (slug: string) => CATEGORIAS.find((c) => c.slug === slug)!;
// capa: de preferência um prato de salmão/filadélfia (fica mais bonito que bebida ou doce)
export const capaDe = (c: Categoria) =>
  (c.itens.find((i) => i.foto && /salm|filad/i.test(i.nome) && !/nutella|banana|doce/i.test(i.nome)) ?? c.itens.find((i) => i.foto))?.foto ?? "/og.jpg";
