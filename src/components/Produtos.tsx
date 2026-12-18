import { useEffect, useState } from "react";
import { Minus, Plus, X } from "lucide-react";
import { brl, type Item } from "@/data/site";
import { actions } from "@/lib/store";

/** Grade de pratos com foto grande. Tocar no cartão abre a ficha do prato (foto ampliada, quantidade, observação). */
export default function Produtos({ itens, kanji = "寿司" }: { itens: Item[]; kanji?: string }) {
  const [aberto, setAberto] = useState<Item | null>(null);
  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:gap-5 md:grid-cols-3 xl:grid-cols-4">
        {itens.map((p) => (
          <li key={p.id}>
            <article className="group relative flex h-full flex-col overflow-hidden rounded-3xl border border-border bg-card transition duration-300 hover:-translate-y-1 hover:border-primary/60 hover:shadow-[0_24px_50px_-24px] hover:shadow-primary/50">
              <button onClick={() => setAberto(p)} className="block text-left">
                <div className="relative aspect-square overflow-hidden bg-muted">
                  {p.foto ? (
                    <img src={p.foto} alt="" loading="lazy" decoding="async" width="480" height="480" className="size-full object-cover transition duration-700 group-hover:scale-110" />
                  ) : (
                    <span aria-hidden="true" className="grid size-full place-items-center font-jp text-5xl text-primary/70">{kanji}</span>
                  )}
                  <span className="absolute inset-x-0 bottom-0 h-1/2 bg-gradient-to-t from-black/70 to-transparent" aria-hidden="true" />
                  {p.pecas && <span className="absolute left-3 top-3 rounded-full bg-black/70 px-2.5 py-1 text-[11px] font-semibold backdrop-blur">{p.pecas} peças</span>}
                </div>
                <div className="px-3.5 pt-3 sm:px-4">
                  <h3 className="text-[14px] font-semibold leading-snug sm:text-[15px]">{p.nome}</h3>
                  {p.desc && <p className="mt-1 line-clamp-2 text-xs leading-snug text-muted-foreground">{p.desc}</p>}
                </div>
              </button>
              <div className="mt-auto flex items-center justify-between px-3.5 pb-3.5 pt-3 sm:px-4">
                <b className="tabular-nums">{brl(p.preco)}</b>
                <button onClick={() => actions.add({ titulo: p.nome, detalhes: [], unit: p.preco, ref: { tipo: "item", id: p.id } })} aria-label={`Adicionar ${p.nome}`}
                  className="grid size-10 place-items-center rounded-full bg-botao text-white transition hover:scale-110 active:scale-95"><Plus className="size-5" /></button>
              </div>
            </article>
          </li>
        ))}
      </ul>
      {aberto && <Ficha p={aberto} kanji={kanji} fechar={() => setAberto(null)} />}
    </>
  );
}

function Ficha({ p, kanji, fechar }: { p: Item; kanji: string; fechar: () => void }) {
  const [qtd, setQtd] = useState(1);
  const [obs, setObs] = useState("");
  useEffect(() => {
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const k = (e: KeyboardEvent) => e.key === "Escape" && fechar();
    addEventListener("keydown", k);
    return () => { document.body.style.overflow = prev; removeEventListener("keydown", k); };
  }, []);
  const colocar = () => {
    actions.add({ titulo: p.nome, detalhes: obs.trim() ? [`Obs.: ${obs.trim()}`] : [], unit: p.preco, ref: { tipo: "item", id: p.id, ...(obs.trim() && { obs: obs.trim().slice(0, 140) }) } }, qtd);
    fechar();
  };
  return (
    <div role="dialog" aria-modal="true" aria-label={p.nome} className="fixed inset-0 z-[60] flex items-end justify-center sm:items-center">
      <div className="ficha-fundo absolute inset-0 bg-black/75 backdrop-blur-sm" onClick={fechar} />
      <div className="ficha relative w-full max-w-4xl sm:min-h-[420px] overflow-hidden rounded-t-[2rem] border border-border bg-background sm:grid sm:grid-cols-2 sm:rounded-[2rem]">
        <div className="relative aspect-[4/3] bg-muted sm:aspect-auto">
          {p.foto ? <img src={p.foto.replace("/fotos/", "/fotos-g/")} onError={(e) => { (e.target as HTMLImageElement).src = p.foto!; }} alt={p.nome} className="absolute inset-0 size-full object-cover" />
            : <span aria-hidden="true" className="absolute inset-0 grid place-items-center font-jp text-7xl text-primary/70">{kanji}</span>}
          <span aria-hidden="true" className="vertical absolute right-3 top-3 font-jp text-lg font-bold tracking-[.3em] text-white/80 drop-shadow">{kanji}</span>
        </div>
        <div className="flex flex-col p-6 sm:p-8">
          <button onClick={fechar} aria-label="Fechar" className="absolute right-4 top-4 grid size-10 place-items-center rounded-full bg-black/60 backdrop-blur sm:bg-card"><X className="size-5" /></button>
          <p className="text-xs font-semibold uppercase tracking-[.2em] text-primary">{p.cat}</p>
          <h2 className="mt-2 text-2xl font-bold leading-tight">{p.nome}</h2>
          {p.pecas && <p className="mt-1 text-sm text-muted-foreground">{p.pecas} peças</p>}
          {p.desc && <p className="mt-3 text-sm leading-relaxed text-white/80">{p.desc}</p>}
          <input value={obs} onChange={(e) => setObs(e.target.value)} placeholder="Alguma observação? (opcional)" className="mt-5 w-full rounded-xl border border-border bg-card px-3.5 py-2.5 text-sm placeholder:text-muted-foreground/70" />
          <div className="mt-auto flex items-center gap-3 pt-6">
            <div className="flex items-center rounded-full border border-border">
              <button aria-label="Menos" onClick={() => setQtd((q) => Math.max(1, q - 1))} className="grid size-11 place-items-center"><Minus className="size-4" /></button>
              <span className="w-6 text-center tabular-nums" aria-live="polite">{qtd}</span>
              <button aria-label="Mais" onClick={() => setQtd((q) => q + 1)} className="grid size-11 place-items-center"><Plus className="size-4" /></button>
            </div>
            <button onClick={colocar} className="flex flex-1 items-center justify-between gap-3 whitespace-nowrap rounded-full bg-botao px-5 py-3.5 font-semibold text-white transition hover:brightness-110">
              <span>Adicionar</span><span className="tabular-nums">{brl(p.preco * qtd)}</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
