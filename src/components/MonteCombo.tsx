import { useMemo, useState } from "react";
import { Minus, Plus } from "lucide-react";
import { AVULSAS, brl } from "@/data/site";
import { actions } from "@/lib/store";

/** Monte seu combo: peças avulsas do cardápio oficial. As que têm "mínimo 5 peças" no MenuDino custam o preço
 *  por lote de 5 (ex.: Hot Ebi R$ 15 = 5 peças), então andam de 5 em 5. q guarda o número de peças. */
export default function MonteCombo() {
  const [q, setQ] = useState<Record<string, number>>({});
  const muda = (id: string, d: number, lote: number) =>
    setQ((o) => ({ ...o, [id]: Math.max(0, (o[id] || 0) + d * lote) }));
  const preco = (a: (typeof AVULSAS)[number], n: number) => (n / a.minimo) * a.preco;

  const escolhidas = AVULSAS.filter((a) => q[a.id]);
  const pecas = escolhidas.reduce((s, a) => s + q[a.id], 0);
  const total = escolhidas.reduce((s, a) => s + preco(a, q[a.id]), 0);
  const resumo = useMemo(() => escolhidas.map((a) => `${q[a.id]}x ${a.nome}`), [q]);

  const colocar = () => {
    actions.add({ titulo: `Combo montado (${pecas} peças)`, detalhes: resumo, unit: total, ref: { tipo: "monte", pecas: Object.fromEntries(escolhidas.map((a) => [a.id, q[a.id]])) } });
    setQ({});
  };

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_340px]">
      <ul className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
        {AVULSAS.map((a) => {
          const n = q[a.id] || 0;
          return (
            <li key={a.id} className={`flex items-center gap-3 rounded-2xl border p-2.5 transition ${n ? "border-primary bg-primary/10" : "border-border bg-card"}`}>
              {a.foto ? <img src={a.foto} alt="" loading="lazy" className="size-14 shrink-0 rounded-xl object-cover" /> : <span aria-hidden="true" className="grid size-14 shrink-0 place-items-center rounded-xl bg-muted font-jp text-primary">寿司</span>}
              <div className="min-w-0 flex-1">
                <p className="text-sm font-semibold leading-tight">{a.nome}</p>
                <p className="text-xs text-muted-foreground">{a.minimo > 1 ? `${brl(a.preco)} cada ${a.minimo} peças` : `${brl(a.preco)} a peça`}</p>
              </div>
              <div className="flex items-center rounded-full border border-border bg-background">
                <button aria-label={`Menos ${a.nome}`} disabled={!n} onClick={() => muda(a.id, -1, a.minimo)} className="grid size-8 place-items-center disabled:opacity-30"><Minus className="size-3.5" /></button>
                <span className="w-6 text-center text-sm tabular-nums" aria-live="polite">{n}</span>
                <button aria-label={`Mais ${a.nome}`} onClick={() => muda(a.id, 1, a.minimo)} className="grid size-8 place-items-center"><Plus className="size-3.5" /></button>
              </div>
            </li>
          );
        })}
      </ul>

      <aside className="h-fit rounded-3xl border border-primary/40 bg-card p-6 lg:sticky lg:top-24">
        <p className="font-jp text-sm tracking-[.4em] text-primary">盛り合わせ</p>
        <p className="mt-1 font-display text-4xl leading-none">Seu combo</p>
        <div className="mt-5 flex items-end justify-between">
          <p className="text-sm text-muted-foreground"><b className="font-display text-5xl leading-none text-foreground tabular-nums">{pecas}</b> peças</p>
          <p className="text-2xl font-semibold tabular-nums">{brl(total)}</p>
        </div>
        <div className="mt-4 h-2 overflow-hidden rounded-full bg-muted" aria-hidden="true">
          <div className="h-full rounded-full bg-primary transition-all" style={{ width: `${Math.min(100, (pecas / 50) * 100)}%` }} />
        </div>
        {resumo.length > 0 && <ul className="mt-4 space-y-1 text-sm text-white/80">{resumo.map((r) => <li key={r}>{r}</li>)}</ul>}
        <button disabled={!pecas} onClick={colocar} className="mt-6 w-full rounded-full bg-botao px-6 py-3.5 font-semibold text-white transition enabled:hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40">
          Colocar no pedido
        </button>
      </aside>
    </div>
  );
}
