import { useEffect, useState } from "react";
import { ShoppingBag, X, Minus, Plus, Bike, Store } from "lucide-react";
import { SITE, brl, waLink } from "@/data/loja";
import { actions, subtotal, useStore, statusLoja } from "@/lib/store";

/** Botão flutuante + gaveta do pedido + envio pelo WhatsApp da Galo Hot. */
export default function Cart() {
  const cart = useStore((s) => s.cart);
  const open = useStore((s) => s.cartOpen);
  const aberta = useStore((s) => s.aberta);
  const itens = cart.reduce((n, l) => n + l.qtd, 0);
  const sub = subtotal(cart);

  const [modo, setModo] = useState<"entrega" | "retirada">("entrega");
  const [f, setF] = useState({ nome: "", bairro: "", endereco: "", ref: "", pag: "Pix", troco: "", obs: "" });
  const [bump, setBump] = useState(false);
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);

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
    return () => { document.body.style.overflow = prev; removeEventListener("keydown", onKey); };
  }, [open]);

  const faltaDados = !f.nome.trim() || (modo === "entrega" && (!f.bairro.trim() || !f.endereco.trim()));
  const st = mounted ? statusLoja() : { aberto: true, prox: "" };
  const fechado = aberta === false || !st.aberto;

  const enviar = () => {
    const linhas = cart.map((l) => `• ${l.qtd}x ${l.titulo} — ${brl(l.unit * l.qtd)}${l.detalhes.map((d) => `\n   ${d}`).join("")}`);
    const msg = [
      `Olá, Galo Hot! Quero fazer um pedido pelo site:`,
      ``,
      ...linhas,
      ``,
      `*Subtotal: ${brl(sub)}*`,
      modo === "entrega" ? `Entrega: taxa conforme o bairro (me confirmem, por favor)` : `Vou retirar no restaurante`,
      ``,
      `Nome: ${f.nome}`,
      ...(modo === "entrega" ? [`Endereço: ${f.endereco}, ${f.bairro} – ${SITE.cidade}`, ...(f.ref ? [`Referência: ${f.ref}`] : [])] : []),
      `Pagamento: ${f.pag}${f.pag === "Dinheiro" && f.troco ? ` (troco para ${f.troco})` : ""}${f.pag === "Pix" ? " (envio o comprovante aqui)" : ""}`,
      ...(f.obs ? [`Observação: ${f.obs}`] : []),
    ].join("\n");
    window.open(waLink(msg), "_blank", "noopener");
  };

  const input = "w-full rounded-xl border border-border bg-background px-3.5 py-2.5 text-sm placeholder:text-muted-foreground/70";

  return (
    <>
      <button onClick={() => actions.openCart(true)} data-pedido
        className={`fixed bottom-5 right-5 z-50 flex items-center gap-3 rounded-full bg-botao py-3 pl-4 pr-5 font-semibold text-white shadow-[0_18px_40px_-12px] shadow-primary/60 transition ${bump ? "scale-110" : "scale-100"}`}>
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
                            <button aria-label="Diminuir" onClick={() => actions.qtd(l.key, -1)} className="grid size-8 place-items-center"><Minus className="size-3.5" /></button>
                            <span className="w-6 text-center text-sm tabular-nums">{l.qtd}</span>
                            <button aria-label="Aumentar" onClick={() => actions.qtd(l.key, 1)} className="grid size-8 place-items-center"><Plus className="size-3.5" /></button>
                          </div>
                          <b className="tabular-nums">{brl(l.unit * l.qtd)}</b>
                        </div>
                      </li>
                    ))}
                  </ul>

                  <div className="grid grid-cols-2 gap-2">
                    {([["entrega", "Entrega", Bike], ["retirada", "Retirar", Store]] as const).map(([v, t, Icon]) => (
                      <button key={v} onClick={() => setModo(v)} aria-pressed={modo === v}
                        className={`flex items-center justify-center gap-2 rounded-2xl border px-3 py-3 text-sm font-medium ${modo === v ? "border-primary bg-primary/15" : "border-border bg-card"}`}>
                        <Icon className="size-4" />{t}
                      </button>
                    ))}
                  </div>

                  <div className="space-y-3">
                    <input className={input} placeholder="Seu nome" value={f.nome} onChange={(e) => setF({ ...f, nome: e.target.value })} autoComplete="name" />
                    {modo === "entrega" && (
                      <>
                        <input className={input} placeholder={`Bairro (${SITE.cidade})`} value={f.bairro} onChange={(e) => setF({ ...f, bairro: e.target.value })} />
                        <input className={input} placeholder="Rua e número" value={f.endereco} onChange={(e) => setF({ ...f, endereco: e.target.value })} autoComplete="street-address" />
                        <input className={input} placeholder="Ponto de referência (opcional)" value={f.ref} onChange={(e) => setF({ ...f, ref: e.target.value })} />
                      </>
                    )}
                    <div className="grid grid-cols-2 gap-2">
                      <select className={input} value={f.pag} onChange={(e) => setF({ ...f, pag: e.target.value })} aria-label="Forma de pagamento">
                        {["Pix", "Cartão na entrega", "Dinheiro"].map((p) => <option key={p}>{p}</option>)}
                      </select>
                      {f.pag === "Dinheiro" && <input className={input} placeholder="Troco para…" value={f.troco} onChange={(e) => setF({ ...f, troco: e.target.value })} />}
                    </div>
                    <input className={input} placeholder="Observação (ex.: sem cebolinha)" value={f.obs} onChange={(e) => setF({ ...f, obs: e.target.value })} />
                  </div>
                </>
              )}
            </div>

            {cart.length > 0 && (
              <footer className="space-y-3 border-t border-border bg-card px-5 py-4">
                <dl className="space-y-1 text-sm">
                  <div className="flex justify-between text-base font-semibold"><dt>Subtotal</dt><dd className="tabular-nums">{brl(sub)}</dd></div>
                  <div className="flex justify-between text-muted-foreground"><dt>{modo === "entrega" ? "Entrega" : "Retirada"}</dt><dd>{modo === "entrega" ? `${brl(SITE.taxaMin)} a ${brl(SITE.taxaMax)}, conforme o bairro` : "grátis"}</dd></div>
                </dl>
                {fechado && <p className="rounded-xl bg-primary/10 px-3 py-2 text-xs text-red-200">Estamos fechados agora{st.prox ? `. ${st.prox}` : ""}. Você pode mandar o pedido e ele será visto na abertura.</p>}
                <button disabled={faltaDados} onClick={enviar}
                  className="flex w-full items-center justify-center gap-2 rounded-full bg-[#25d366] px-6 py-3.5 font-semibold text-black transition enabled:hover:brightness-110 disabled:cursor-not-allowed disabled:opacity-40">
                  Enviar pedido pelo WhatsApp
                </button>
                {faltaDados && <p className="text-center text-xs text-muted-foreground">Preencha nome{modo === "entrega" ? ", bairro e endereço" : ""} para enviar.</p>}
              </footer>
            )}
          </aside>
        </div>
      )}
    </>
  );
}
