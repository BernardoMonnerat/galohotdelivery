import { useEffect, useState } from "react";
import { Check, Copy, Loader2, MessageCircle } from "lucide-react";
import { SITE } from "@/data/loja";
import { ETAPAS, nomeDaEtapa, reais } from "@/lib/regras.js";

type Pedido = {
  id: string; numero: number; etapa: string; passos: Record<string, string>; modo: "entrega" | "retirada"; agendado: string;
  itens: { nome: string; quantidade: number; total: number; detalhes: string[] }[];
  subtotal: number; taxa: number | null; total: number | null; motivo?: string; previsao?: string; pagamento: string; pix: string;
};
const hora = (iso?: string) => (iso ? new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }) : "");
const JP: Record<string, string> = { novo: "受付", preparo: "調理中", saiu: "配達中", concluido: "完了" };

/** Página do pedido: o cliente vê o andamento ao vivo (atualiza sozinha a cada 8 segundos). */
export default function Acompanhar() {
  const [p, setP] = useState<Pedido | null>(null);
  const [erro, setErro] = useState("");
  const [copiou, setCopiou] = useState(false);

  useEffect(() => {
    const id = new URLSearchParams(location.search).get("id") ?? "";
    let parar = false, t: ReturnType<typeof setTimeout>;
    const ler = async () => {
      try {
        const r = await fetch(`/api/pedido/?id=${encodeURIComponent(id)}`, { cache: "no-store" });
        const d = await r.json();
        if (!r.ok) { setErro(d.erro ?? "Pedido não encontrado."); return; }
        setP(d); setErro("");
        if (["concluido", "recusado"].includes(d.etapa)) return;
      } catch { /* sem internet: tenta de novo */ }
      if (!parar) t = setTimeout(ler, document.hidden ? 20000 : 8000);
    };
    ler();
    return () => { parar = true; clearTimeout(t); };
  }, []);

  if (erro) return (
    <div className="py-20 text-center">
      <p className="font-jp text-6xl text-primary">?</p>
      <p className="mt-4 font-display text-3xl">{erro}</p>
      <p className="mt-2 text-muted-foreground">Confira o link ou chame a Galo Hot no WhatsApp {SITE.telefoneVisivel}.</p>
    </div>
  );
  if (!p) return <div className="grid place-items-center py-24"><Loader2 className="size-8 animate-spin text-primary" /></div>;

  const recusado = p.etapa === "recusado";
  const atual = ETAPAS.indexOf(p.etapa);
  const wa = `https://wa.me/${SITE.whatsapp}?text=${encodeURIComponent(`Olá, Galo Hot! Sobre o meu pedido nº ${p.numero} feito pelo site:`)}`;
  const copiar = async () => { try { await navigator.clipboard.writeText(p.pix); setCopiou(true); setTimeout(() => setCopiou(false), 2000); } catch {} };

  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr]">
      <section aria-live="polite">
        <p className="eyebrow">Pedido nº {p.numero}</p>
        <h2 className="mt-3 font-display text-[clamp(2.1rem,10.5vw,3.75rem)] leading-[.95]">{recusado ? "Não foi aceito" : nomeDaEtapa(p.etapa, p.modo)}</h2>
        {p.agendado && p.etapa === "novo" && <p className="mt-3 text-muted-foreground">Feito com a loja fechada: entra na fila da abertura ({p.agendado.replace("Abre", "abre")}).</p>}
        {p.previsao && !recusado && p.etapa !== "concluido" && <p className="mt-3 text-lg">Previsão: <b>{p.previsao}</b></p>}
        {recusado && <p className="mt-3 text-muted-foreground">{p.motivo || "A Galo Hot não conseguiu atender este pedido."} Se quiser, chame no WhatsApp.</p>}

        {!recusado && (
          <ol className="mt-8 space-y-0">
            {ETAPAS.map((e, i) => {
              const feito = i <= atual, agora = i === atual && p.etapa !== "concluido";
              return (
                <li key={e} className="relative flex gap-4 pb-7 last:pb-0">
                  {i < ETAPAS.length - 1 && <span aria-hidden="true" className={`absolute left-[19px] top-10 h-[calc(100%-2.5rem)] w-0.5 ${i < atual ? "bg-primary" : "bg-border"}`} />}
                  <span className={`relative grid size-10 shrink-0 place-items-center rounded-full border-2 font-jp text-xs ${feito ? "border-primary bg-primary text-white" : "border-border text-muted-foreground"} ${agora ? "pedido-pulsa" : ""}`}>
                    {feito && !agora ? <Check className="size-5" /> : i + 1}
                  </span>
                  <div className="pt-1.5">
                    <p className={feito ? "font-semibold" : "text-muted-foreground"}>{nomeDaEtapa(e, p.modo)} <span className="ml-1 font-jp text-xs text-primary/80">{JP[e]}</span></p>
                    {p.passos[e] && <p className="text-xs text-muted-foreground">às {hora(p.passos[e])}</p>}
                  </div>
                </li>
              );
            })}
          </ol>
        )}

        {p.pix && (
          <div className="mt-8 rounded-3xl border border-primary/40 bg-primary/10 p-5">
            <p className="text-sm text-muted-foreground">Pague {p.total != null ? <b className="text-foreground">{reais(p.total)}</b> : "o total"} no Pix e mostre o comprovante na {p.modo === "entrega" ? "entrega" : "retirada"}:</p>
            <div className="mt-3 flex items-center gap-2">
              <code className="min-w-0 flex-1 truncate rounded-xl bg-background px-3 py-2.5 text-sm">{p.pix}</code>
              <button onClick={copiar} className="flex items-center gap-1.5 rounded-xl bg-botao px-4 py-2.5 text-sm font-semibold text-white">{copiou ? <><Check className="size-4" />Copiada</> : <><Copy className="size-4" />Copiar</>}</button>
            </div>
          </div>
        )}
        <a href={wa} target="_blank" rel="noopener" className="mt-8 inline-flex items-center gap-2 rounded-full border border-white/20 px-5 py-3 text-sm font-semibold hover:border-primary hover:text-primary"><MessageCircle className="size-4" />Falar com a Galo Hot sobre este pedido</a>
      </section>

      <aside className="h-fit rounded-3xl border border-border bg-card p-5 sm:p-6">
        <h3 className="font-display text-2xl">Resumo</h3>
        <ul className="mt-4 divide-y divide-border">
          {p.itens.map((i, k) => (
            <li key={k} className="flex justify-between gap-4 py-3 text-sm">
              <div><p>{i.quantidade}x {i.nome}</p>{i.detalhes.map((d) => <p key={d} className="text-xs text-muted-foreground">{d}</p>)}</div>
              <span className="shrink-0 tabular-nums">{reais(i.total)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1.5 border-t border-border pt-4 text-sm">
          <div className="flex justify-between"><dt className="text-muted-foreground">Itens</dt><dd className="tabular-nums">{reais(p.subtotal)}</dd></div>
          <div className="flex justify-between"><dt className="text-muted-foreground">{p.modo === "entrega" ? "Entrega" : "Retirada no restaurante"}</dt><dd className="tabular-nums">{p.modo === "retirada" ? "grátis" : p.taxa != null ? reais(p.taxa) : "a Galo Hot confirma"}</dd></div>
          <div className="flex justify-between pt-1 text-base font-semibold"><dt>Total</dt><dd className="tabular-nums">{p.total != null ? reais(p.total) : `${reais(p.subtotal)} + entrega`}</dd></div>
          <div className="flex justify-between text-muted-foreground"><dt>Pagamento</dt><dd>{p.pagamento}</dd></div>
        </dl>
      </aside>
    </div>
  );
}
