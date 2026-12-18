import { useEffect, useMemo, useState } from "react";
import SushiConveyorMenu, { type ConveyorDish, type DishTier } from "@/components/ui/sushi-conveyor-menu";
import { TODOS, ESTEIRA, brl } from "@/data/site";
import { actions, loadLive, useStore } from "@/lib/store";

// Esteira de sushi (21st.dev: sushi-conveyor-menu). Como nos restaurantes de esteira, a cor do aro do prato
// mostra a faixa de preço.
const tierOf = (p: number): DishTier => (p < 25 ? 1 : p < 30 ? 2 : p < 40 ? 3 : p < 80 ? 4 : 5);
const LEGEND = { 1: "até R$ 24", 2: "R$ 25–29", 3: "R$ 30–39", 4: "R$ 40–79", 5: "R$ 80+" };

export default function Esteira() {
  const fora = useStore((s) => s.pausados);
  useEffect(() => { loadLive(); }, []);
  const [narrow, setNarrow] = useState(false);
  useEffect(() => {
    const m = matchMedia("(max-width: 640px)");
    const up = () => setNarrow(m.matches);
    up(); m.addEventListener("change", up);
    return () => m.removeEventListener("change", up);
  }, []);

  const items: ConveyorDish[] = useMemo(
    () =>
      ESTEIRA.map((id) => TODOS.find((p) => p.id === id)!)
        .filter((p) => p && !fora.has(p.id))
        // um de cada tipo primeiro, para a esteira ficar variada
        .sort((a, b) => ESTEIRA.indexOf(a.id) % 2 - ESTEIRA.indexOf(b.id) % 2)
        .slice(0, narrow ? 7 : 12)
        .map((p) => ({
          id: p.id,
          name: p.nome,
          price: brl(p.preco),
          tier: tierOf(p.preco),
          description: p.desc || `${p.cat}${p.pecas ? ` · ${p.pecas} peças` : ""}.`,
          image: `/pratos/${p.id}.webp`,
          details: [p.cat, ...(p.pecas ? [`${p.pecas} peças`] : [])],
        })),
    [fora, narrow],
  );

  return (
    <SushiConveyorMenu
      items={items}
      legend={LEGEND}
      eyebrow="回転寿司 · esteira da casa"
      heading="Pega o prato que passar."
      caption="Passe o mouse para parar, arraste para girar e toque num prato para colocar no pedido."
      autoplay
      speed={28}
      onAdd={(item) => {
        const p = TODOS.find((x) => x.id === item.id)!;
        actions.add({ titulo: p.nome, detalhes: [], unit: p.preco, ref: { tipo: "item", id: p.id } });
      }}
      labels={{ add: "Colocar no pedido", close: "Fechar", previous: "Prato anterior", next: "Próximo prato", pause: "Pausar esteira" }}
      action={
        <a href="/cardapio/" className="inline-flex items-center gap-2 rounded-full bg-botao px-6 py-3 text-sm font-semibold text-white shadow-[0_10px_30px_-10px] shadow-primary/70 transition hover:-translate-y-0.5">
          Ver cardápio completo
        </a>
      }
    />
  );
}
