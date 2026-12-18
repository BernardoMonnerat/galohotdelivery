// Dados fixos da loja (sem o cardápio): usados pelo pedido e pelo selo "aberto", que aparecem em todas as páginas.
// O cardápio fica em site.ts, para não pesar nas páginas que não precisam dele.

export const SITE = {
  url: "https://galo-hot.vercel.app", // trocar quando tiver domínio próprio
  // false = versão de teste, fora do Google e das IAs. Trocar para true quando a Galo Hot aprovar o site.
  indexar: false,
  nome: "Galo Hot",
  japones: "ガロ・ホット",
  whatsapp: "5522997626851",
  telefoneVisivel: "(22) 99762-6851",
  instagram: "https://www.instagram.com/galohotdelivery/",
  menudino: "https://galohot.menudino.com",
  cidade: "Cordeiro",
  uf: "RJ",
  endereco: "Rua Werveton Vieira Soares, Trade Center",
  horario: "Quinta a domingo, das 18h30 às 23h",
  rodizioDias: "Quarta a domingo",
  // 0=dom ... 6=sáb (delivery, pela bio do Instagram)
  dias: [0, 4, 5, 6],
  abre: "18:30",
  fecha: "23:00",
  // no MenuDino a taxa vai de R$ 5 a R$ 30 conforme a distância, e o tempo de 30 a 140 min
  taxaMin: 5,
  taxaMax: 30,
  tempo: "30 a 140 min",
};

export const brl = (n: number) => n.toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

export function waLink(texto: string) {
  return `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(texto)}`;
}

