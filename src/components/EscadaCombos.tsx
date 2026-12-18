import { useState } from "react";
import { ABAS, brl } from "@/data/site";
import { actions } from "@/lib/store";

// Combos em salmão do cardápio oficial, do menor ao maior: o cliente arrasta e vê qual combo e o preço por peça.
const COMBOS = ABAS.find((a) => a.id === "combos")!.itens
  .filter((i) => i.cat === "Combos em Salmão" && i.pecas)
  .sort((a, b) => a.pecas! - b.pecas!);

export default function EscadaCombos() {
  const [k, setK] = useState(Math.min(3, COMBOS.length - 1));
  const c = COMBOS[k];
  const max = COMBOS[COMBOS.length - 1].pecas!;
  return (
    <div className="grid items-center gap-10 lg:grid-cols-[1fr_420px]">
      <div>
        <div className="flex h-56 items-end gap-1.5 sm:h-72 sm:gap-2" aria-hidden="true">
          {COMBOS.map((x, i) => (
            <button key={x.id} tabIndex={-1} onClick={() => setK(i)}
              className={`group relative flex-1 rounded-t-xl transition-all duration-500 ${i === k ? "bg-primary" : i < k ? "bg-primary/35" : "bg-white/10 hover:bg-white/20"}`}
              style={{ height: `${12 + (x.pecas! / max) * 88}%` }}>
              <span className={`absolute -top-6 left-1/2 -translate-x-1/2 text-[11px] font-semibold tabular-nums ${i === k ? "text-primary" : "text-white/50"}`}>{x.pecas}</span>
            </button>
          ))}
        </div>
        <label className="mt-6 block">
          <span className="sr-only">Quantas peças</span>
          <input type="range" min={0} max={COMBOS.length - 1} value={k} onChange={(e) => setK(Number(e.target.value))}
            aria-valuetext={`${c.pecas} peças, ${brl(c.preco)}`} className="h-8 w-full accent-[#fc2420]" />
        </label>
        <p className="mt-2 text-sm text-muted-foreground">Arraste para escolher o tamanho do combo.</p>
      </div>

      <div className="rounded-3xl border border-border bg-card p-6 sm:p-8">
        <p className="font-jp text-sm tracking-[.4em] text-primary">鮭・サーモン</p>
        <p className="mt-2 font-display text-[5.5rem] leading-none tabular-nums">{c.pecas}<span className="ml-2 text-2xl text-white/60">peças</span></p>
        <p className="mt-1 text-lg">{c.nome}</p>
        {c.desc && <p className="mt-1 text-sm text-muted-foreground">{c.desc}</p>}
        <div className="mt-6 flex flex-wrap items-end justify-between gap-x-4 gap-y-3 border-t border-border pt-5">
          <div>
            <p className="text-[clamp(1.6rem,7vw,1.875rem)] font-semibold tabular-nums">{brl(c.preco)}</p>
            <p className="text-xs text-muted-foreground">{brl(c.preco / c.pecas!)} por peça</p>
          </div>
          <button onClick={() => actions.add({ titulo: c.nome, detalhes: [], unit: c.preco, ref: { tipo: "item", id: c.id } })} className="whitespace-nowrap rounded-full bg-botao px-6 py-3 font-semibold text-white transition hover:brightness-110">Quero esse</button>
        </div>
      </div>
    </div>
  );
}
