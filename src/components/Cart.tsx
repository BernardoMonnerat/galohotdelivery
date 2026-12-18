import { useEffect, useRef, useState } from "react";
import { ShoppingBag, X, Minus, Plus, Bike, Store, Loader2, ChevronRight } from "lucide-react";
import { SITE, brl } from "@/data/loja";
import { actions, subtotal, useStore, statusLoja } from "@/lib/store";
import { PAGAMENTOS } from "@/lib/regras.js";

/** Pedidos feitos neste aparelho (só o código e o número), para o cliente voltar à página de acompanhar. */
export type MeuPedido = { id: string; numero: number; quando: number };
export const meusPedidos = (): MeuPedido[] => {
  try { return JSON.parse(localStorage.getItem("galohot-pedidos") || "[]"); } catch { return []; }
};
const guardar = (p: MeuPedido) => {
  try { localStorage.setItem("galohot-pedidos", JSON.stringify([p, ...meusPedidos()].slice(0, 10))); } catch {}
};
const dadosSalvos = () => {
  try { return JSON.parse(localStorage.getItem("galohot-cliente") || "{}"); } catch { return {}; }
};
const emCentavos = (t: string) => { const n = Number(t.replace(/[^\d,]/g, "").replace(",", ".")); return n ? Math.round(n * 100) : null; };
const novaChave = () => Array.from(crypto.getRandomValues(new Uint8Array(18)), (b) => b.toString(16).padStart(2, "0")).join("");

/** Botão flutuante + sacola + pedido enviado direto ao painel da Galo Hot (sem passar pelo WhatsApp). */
export default function Cart() {
  const cart = useStore((s) => s.cart);
  const open = useStore((s) => s.cartOpen);
  const itens = cart.reduce((n, l) => n + l.qtd, 0);
  const sub = subtotal(cart);
  const subCent = cart.reduce((s, l) => s + Math.round(l.unit * 100) * l.qtd, 0);

  const [modo, setModo] = useState<"entrega" | "retirada">("entrega");
  const [f, setF] = useState({ nome: "", telefone: "", bairro: "", endereco: "", referencia: "", pag: "pix", cartao: "", troco: "", obs: "" });
  const [erros, setErros] = useState<Record<string, string>>({});
  const [erro, setErro] = useState("");
  const [enviando, setEnviando] = useState(false);
  const [pausada, setPausada] = useState(false);
  const [ultimo, setUltimo] = useState<MeuPedido | null>(null);
  const [bump, setBump] = useState(false);
  const [mounted, setMounted] = useState(false);
  const chave = useRef("");

  useEffect(() => {
    setMounted(true);
    const d = dadosSalvos();
    if (d.nome) setF((o) => ({ ...o, ...d }));
    if (d.modo) setModo(d.modo);
  }, []);

  useEffect(() => {
    if (!itens) return;
    setBump(true);
    const t = setTimeout(() => setBump(false), 450);
    return () => clearTimeout(t);
  }, [itens]);

  useEffect(() => {
    if (!open) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && actions.openCart(false);
    addEventListener("keydown", onKey);
    // o pedido mais recente das últimas 6 horas, para acompanhar; e se a cozinha pausou os pedidos
    setUltimo(meusPedidos().find((p) => Date.now() - p.quando < 6 * 36e5) ?? null);
    fetch("/api/loja/").then((r) => r.json()).then((l) => setPausada(!!l.pausada)).catch(() => {});
    return () => { document.body.style.overflow = prev; removeEventListener("keydown", onKey); };
  }, [open]);

  // qualquer mudança no pedido gera um código novo de envio (o mesmo código = mesmo pedido, sem duplicar)
  useEffect(() => { chave.current = ""; }, [cart, modo, f]);

  const st = mounted ? statusLoja() : { aberto: true, prox: "" };
  const muda = (k: keyof typeof f) => (e: { target: { value: string } }) => { setF({ ...f, [k]: e.target.value }); setErros((o) => ({ ...o, [k === "pag" ? "pagamento" : k]: "" })); };

  const enviar = async () => {
    setErro("");
    chave.current ||= novaChave();
    const cliente = {
      nome: f.nome, telefone: f.telefone, modo, pagamento: f.pag, obs: f.obs,
      ...(modo === "entrega" && { endereco: f.endereco, bairro: f.bairro, referencia: f.referencia }),
      ...(f.pag === "cartao" && { cartao: f.cartao }),
      ...(f.pag === "dinheiro" && { troco: emCentavos(f.troco) }),
    };
    setEnviando(true);
    try {
      const r = await fetch("/api/pedido/", {
        method: "POST", headers: { "content-type": "application/json" },
        body: JSON.stringify({ chave: chave.current, subtotal: subCent, cliente, itens: cart.map((l) => ({ ref: l.ref, qtd: l.qtd })) }),
      });
      const d = await r.json().catch(() => ({ erro: "Sem resposta do servidor. Tente de novo." }));
      if (!r.ok) { setErros(d.erros ?? {}); setErro(d.erro ?? "Não deu certo agora. Tente de novo."); return; }
      try { localStorage.setItem("galohot-cliente", JSON.stringify({ nome: f.nome, telefone: f.telefone, bairro: f.bairro, endereco: f.endereco, referencia: f.referencia, modo })); } catch {}
      guardar({ id: d.id, numero: d.numero, quando: Date.now() });
      actions.clear();
      actions.openCart(false);
      location.href = `/pedido/?id=${encodeURIComponent(d.id)}`;
    } catch {
      setErro("Sem internet agora. Confira a conexão e toque em enviar de novo (o pedido não será duplicado).");
    } finally {
      setEnviando(false);
    }
  };

  const input = (campo?: string) => `w-full rounded-xl border bg-background px-3.5 py-2.5 text-sm placeholder:text-muted-foreground/70 ${campo && erros[campo] ? "border-primary" : "border-border"}`;
  const Erro = ({ c }: { c: string }) => (erros[c] ? <p className="mt-1 text-xs text-red-300">{erros[c]}</p> : null);
  const chip = (on: boolean) => `rounded-2xl border px-3 py-2.5 text-sm font-medium transition ${on ? "border-primary bg-primary/15" : "border-border bg-card hover:border-white/30"}`;

  return (
    <>
      <button onClick={() => actions.openCart(true)} data-pedido
        className={`fixed bottom-[max(1.25rem,env(safe-area-inset-bottom))] right-5 z-50 flex items-center gap-3 rounded-full bg-botao py-3 pl-4 pr-5 font-semibold text-white shadow-[0_18px_40px_-12px] shadow-primary/60 transition ${bump ? "scale-110" : "scale-100"}`}>
        <ShoppingBag className="size-5" />
        <span className="tabular-nums">{itens ? <><span className="sr-only">Seu pedido: </span>{itens} · {brl(sub)}</> : "Seu pedido"}</span>
      </button>

      {open && (
        <div role="dialog" aria-modal="true" aria-label="Seu pedido" className="fixed inset-0 z-[55] flex justify-end">
          <div className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={() => actions.openCart(false)} />
          <aside className="relative flex h-full w-full max-w-md flex-col border-l border-border bg-background">
            <header className="flex items-center justify-between border-b border-border px-5 py-4">
              <h2 className="font-display text-3xl">Seu pedido <span className="font-jp text-base text-primary">ご注文</span></h2>
              <button onClick={() => actions.openCart(false)} aria-label="Fechar" className="grid size-10 place-items-center rounded-full bg-card"><X className="size-5" /></button>
            </header>

            <div className="flex-1 space-y-6 overflow-y-auto px-5 py-5">
              {ultimo && (
                <a href={`/pedido/?id=${encodeURIComponent(ultimo.id)}`} onClick={() => actions.openCart(false)} className="flex items-center justify-between rounded-2xl border border-primary/40 bg-primary/10 px-4 py-3 text-sm">
                  <span>Acompanhar o pedido <b>nº {ultimo.numero}</b></span><ChevronRight className="size-4" />
                </a>
              )}
              {cart.length === 0 ? (
                <div className="py-16 text-center text-muted-foreground">
                  <p className="font-jp text-5xl text-primary">空</p>
                  <p className="mt-3 font-display text-3xl text-foreground">Seu pedido está vazio</p>
                  <p className="mt-2 text-sm">Pegue um prato da esteira ou abra o cardápio.</p>
                  <a href="/cardapio/" onClick={() => actions.openCart(false)} className="mt-6 inline-block rounded-full bg-botao px-6 py-3 font-semibold text-white">Ver cardápio</a>
                </div>
              ) : (
                <>
                  <ul className="space-y-3">
                    {cart.map((l) => (
                      <li key={l.key} className="rounded-2xl border border-border bg-card p-4">
                        <p className="text-sm font-medium leading-snug">{l.titulo}</p>
                        {l.detalhes.map((d) => <p key={d} className="text-xs text-muted-foreground">{d}</p>)}
                        <div className="mt-3 flex items-center justify-between">
                          <div className="flex items-center rounded-full border border-border">
                            <button aria-label={`Diminuir ${l.titulo}`} onClick={() => actions.qtd(l.key, -1)} className="grid size-8 place-items-center"><Minus className="size-3.5" /></button>
                            <span className="w-6 text-center text-sm tabular-nums">{l.qtd}</span>
                            <button aria-label={`Aumentar ${l.titulo}`} onClick={() => actions.qtd(l.key, 1)} className="grid size-8 place-items-center"><Plus className="size-3.5" /></button>
                          </div>
                          <b className="tabular-nums">{brl(l.unit * l.qtd)}</b>
                        </div>
                      </li>
                    ))}
                  </ul>

                  <fieldset className="space-y-3">
                    <legend className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Como você quer receber?</legend>
                    <div className="grid grid-cols-2 gap-2">
                      {([["entrega", "Entrega", Bike], ["retirada", "Retirar", Store]] as const).map(([v, t, Icon]) => (
                        <button key={v} onClick={() => setModo(v)} aria-pressed={modo === v} className={`flex items-center justify-center gap-2 ${chip(modo === v)}`}>
                          <Icon className="size-4" />{t}
                        </button>
                      ))}
                    </div>
                  </fieldset>

                  <fieldset className="space-y-3">
                    <legend className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Seus dados</legend>
                    <div><input className={input("nome")} placeholder="Seu nome" value={f.nome} onChange={muda("nome")} autoComplete="name" aria-label="Seu nome" /><Erro c="nome" /></div>
                    <div><input className={input("telefone")} placeholder="WhatsApp com DDD" inputMode="tel" value={f.telefone} onChange={muda("telefone")} autoComplete="tel" aria-label="WhatsApp com DDD" /><Erro c="telefone" /></div>
                    {modo === "entrega" && (
                      <>
                        <div><input className={input("endereco")} placeholder="Rua e número" value={f.endereco} onChange={muda("endereco")} autoComplete="street-address" aria-label="Rua e número" /><Erro c="endereco" /></div>
                        <div><input className={input("bairro")} placeholder={`Bairro (${SITE.cidade})`} value={f.bairro} onChange={muda("bairro")} aria-label="Bairro" /><Erro c="bairro" /></div>
                        <input className={input()} placeholder="Ponto de referência (opcional)" value={f.referencia} onChange={muda("referencia")} aria-label="Ponto de referência" />
                      </>
                    )}
                  </fieldset>

                  <fieldset className="space-y-3">
                    <legend className="mb-2 text-xs font-semibold uppercase tracking-widest text-muted-foreground">Pagamento na {modo === "entrega" ? "entrega" : "retirada"}</legend>
                    <div className="grid grid-cols-3 gap-2">
                      {PAGAMENTOS.map((p) => (
                        <button key={p.id} onClick={() => { setF({ ...f, pag: p.id }); setErros((o) => ({ ...o, pagamento: "" })); }} aria-pressed={f.pag === p.id} className={chip(f.pag === p.id)}>{p.id === "cartao" ? "Cartão" : p.nome}</button>
                      ))}
                    </div>
                    <Erro c="pagamento" />
                    {f.pag === "cartao" && (
                      <div><div className="grid grid-cols-2 gap-2">
                        {["Crédito", "Débito"].map((c) => <button key={c} onClick={() => { setF({ ...f, cartao: c }); setErros((o) => ({ ...o, cartao: "" })); }} aria-pressed={f.cartao === c} className={chip(f.cartao === c)}>{c}</button>)}
                      </div><Erro c="cartao" /></div>
                    )}
                    {f.pag === "dinheiro" && <div><input className={input("troco")} placeholder="Troco para quanto? (opcional)" inputMode="decimal" value={f.troco} onChange={muda("troco")} aria-label="Troco para quanto" /><Erro c="troco" /></div>}
                    {f.pag === "pix" && <p className="text-xs text-muted-foreground">A chave Pix aparece na página do pedido assim que a Galo Hot aceitar, já com o valor da entrega.</p>}
                    <input className={input()} placeholder="Observação (ex.: sem cebolinha)" value={f.obs} onChange={muda("obs")} aria-label="Observação" />
                  </fieldset>
                  {modo === "entrega" && <p className="text-xs text-muted-foreground">A Galo Hot confirma a taxa do seu bairro ao aceitar o pedido, e ela aparece na página de acompanhar.</p>}
                  {SITE.pedidosEmTeste && <p className="rounded-xl border border-white/10 px-3 py-2 text-xs text-muted-foreground">Versão de demonstração: os pedidos chegam no painel de teste da Galo Hot e ainda não são preparados.</p>}
                </>
              )}
            </div>

            {cart.length > 0 && (
              <footer className="space-y-2.5 border-t border-border bg-card px-5 py-3.5 pb-[max(.875rem,env(safe-area-inset-bottom))]">
                <dl className="space-y-1 text-sm">
                  <div className="flex justify-between text-base font-semibold"><dt>Itens</dt><dd className="tabular-nums">{brl(sub)}</dd></div>
                  <div className="flex justify-between gap-3 text-muted-foreground"><dt>{modo === "entrega" ? "Entrega" : "Retirada"}</dt><dd className="text-right">{modo === "entrega" ? `${brl(SITE.taxaMin)} a ${brl(SITE.taxaMax)}, pelo bairro` : "grátis"}</dd></div>
                </dl>
                {pausada ? (
                  <p className="rounded-xl bg-primary/15 px-3 py-2 text-xs text-red-200">A Galo Hot pausou os pedidos pelo site agora. Chame no WhatsApp {SITE.telefoneVisivel}.</p>
                ) : !st.aberto && (
                  <p className="text-xs text-red-200">Fechado agora{st.prox ? ` · ${st.prox.replace("Abre", "abre")}` : ""}: o pedido entra na fila da abertura.</p>
                )}
                {erro && <p role="alert" className="rounded-xl bg-primary/15 px-3 py-2 text-sm text-red-200">{erro}</p>}
                <button disabled={enviando || pausada} onClick={enviar}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-botao px-6 py-3.5 font-semibold text-white transition enabled:hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-50">
                  {enviando ? <><Loader2 className="size-4 animate-spin" /> Enviando…</> : <>Fazer pedido · {brl(sub)}</>}
                </button>
              </footer>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
