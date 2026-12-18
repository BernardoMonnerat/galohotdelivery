import { useMemo, useState } from "react";
import { Search } from "lucide-react";
import Produtos from "@/components/Produtos";
import { CATEGORIAS } from "@/data/categorias";
import { TODOS } from "@/data/site";

const norm = (s: string) => s.normalize("NFD").replace(/[̀-ͯ]/g, "").toLowerCase();

/** Cardápio inteiro numa página: todas as seções já vêm no HTML (bom para o Google e as IAs), com busca e atalhos. */
export default function Cardapio() {
  const [q, setQ] = useState("");
  const achados = useMemo(() => {
    const t = norm(q.trim());
    return t ? TODOS.filter((p) => norm(`${p.nome} ${p.desc} ${p.cat}`).includes(t)) : null;
  }, [q]);

  return (
    <div>
      <div className="sticky top-[68px] z-30 -mx-5 border-b border-border bg-background/90 px-5 py-3 backdrop-blur">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center">
          <label className="relative block shrink-0 lg:w-72">
            <span className="sr-only">Buscar no cardápio</span>
            <Search className="pointer-events-none absolute left-3.5 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
            <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Buscar: salmão, camarão, nutella…" className="w-full rounded-full border border-border bg-card py-2.5 pl-10 pr-4 text-sm placeholder:text-muted-foreground/70" />
          </label>
          {!achados && (
            <nav aria-label="Seções do cardápio" className="flex gap-2 overflow-x-auto pb-1 [scrollbar-width:none]">
              {CATEGORIAS.map((c) => (
                <a key={c.id} href={`#${c.slug}`} className="shrink-0 rounded-full bg-card px-4 py-2 text-sm text-muted-foreground transition hover:bg-botao hover:text-white">{c.titulo}</a>
              ))}
            </nav>
          )}
        </div>
      </div>

      {achados ? (
        <section className="mt-8">
          <p className="mb-5 text-sm text-muted-foreground">{achados.length} {achados.length === 1 ? "resultado" : "resultados"} para “{q}”</p>
          {achados.length ? <Produtos itens={achados} /> : <p className="text-muted-foreground">Nada encontrado. Tente “salmão”, “hot” ou “camarão”.</p>}
        </section>
      ) : (
        CATEGORIAS.map((c) => (
          <section key={c.id} id={c.slug} className="scroll-mt-40 pt-14">
            <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
              <h2 className="flex items-baseline gap-4"><span aria-hidden="true" className="font-jp text-4xl font-bold text-primary">{c.jp}</span><span className="font-display text-3xl sm:text-4xl">{c.titulo}</span></h2>
              <a href={`/cardapio/${c.slug}/`} className="inline-block py-2.5 text-sm font-semibold text-primary hover:underline">Ver página de {c.titulo.toLowerCase()} →</a>
            </div>
            <Produtos itens={c.itens} kanji={c.jp} />
          </section>
        ))
      )}
    </div>
  );
}
