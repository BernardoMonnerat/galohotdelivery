import { useCallback, useEffect, useRef, useState } from "react";
import { Bell, BellOff, Bike, LogOut, MessageCircle, Pause, Play, Store } from "lucide-react";
import { ETAPAS, nomeDaEtapa, reais } from "@/lib/regras.js";

type Pedido = {
  id: string; numero: number; data: string; etapa: string; passos: Record<string, string>; modo: "entrega" | "retirada"; agendado: string;
  itens: { nome: string; quantidade: number; total: number; detalhes: string[] }[]; subtotal: number; taxa: number | null; total: number | null;
  obs: string; motivo?: string; previsao?: string;
  cliente: { nome: string; telefone: string; endereco?: string; bairro?: string; referencia?: string };
  pagamento: { id: string; nome: string; cartao?: string; troco?: number };
};
type Loja = { pausada: boolean; pix: string };

const hora = (iso?: string) => (iso ? new Date(iso).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit", timeZone: "America/Sao_Paulo" }) : "");
const api = async (corpo?: object) => {
  const r = await fetch("/api/painel/", corpo ? { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(corpo) } : { cache: "no-store" });
  return { ok: r.ok, status: r.status, d: await r.json().catch(() => ({})) };
};
const PREVISOES = ["30 min", "45 min", "1 hora", "1h30"];

/** Som de chegada de pedido, feito na hora (sem arquivo): três bipes. O navegador só deixa tocar depois de um toque na tela. */
function bipe(ctx: AudioContext | null) {
  if (!ctx) return;
  [0, 0.22, 0.44].forEach((t) => {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.frequency.value = 880; o.type = "sine";
    g.gain.setValueAtTime(0.0001, ctx.currentTime + t);
    g.gain.exponentialRampToValueAtTime(0.4, ctx.currentTime + t + 0.02);
    g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + t + 0.18);
    o.connect(g).connect(ctx.destination); o.start(ctx.currentTime + t); o.stop(ctx.currentTime + t + 0.2);
  });
}

export default function Painel() {
  const [entrou, setEntrou] = useState<boolean | null>(null);
  const [chave, setChave] = useState("");
  const [erro, setErro] = useState("");
  const [pedidos, setPedidos] = useState<Pedido[]>([]);
  const [loja, setLoja] = useState<Loja>({ pausada: false, pix: "" });
  const [som, setSom] = useState(false);
  const [offline, setOffline] = useState(false);
  const vistos = useRef<Set<string> | null>(null);
  const audio = useRef<AudioContext | null>(null);

  const ler = useCallback(async () => {
    try {
      const { ok, status, d } = await api();
      if (status === 401) { setEntrou(false); return; }
      if (!ok) { setOffline(true); return; }
      setOffline(false); setEntrou(true); setLoja(d.loja); setPedidos(d.pedidos);
      const novos = (d.pedidos as Pedido[]).filter((p) => p.etapa === "novo").map((p) => p.id);
      if (vistos.current && novos.some((id) => !vistos.current!.has(id))) bipe(audio.current);
      vistos.current = new Set(novos);
      document.title = novos.length ? `(${novos.length}) Pedido novo! | Painel Galo Hot` : "Painel Galo Hot";
    } catch { setOffline(true); }
  }, []);

  useEffect(() => {
    ler();
    const t = setInterval(ler, 8000);
    return () => clearInterval(t);
  }, [ler]);

  const entrar = async (e: React.FormEvent) => {
    e.preventDefault(); setErro("");
    const { ok, d } = await api({ acao: "entrar", chave });
    if (!ok) { setErro(d.erro ?? "Não deu certo."); return; }
    setChave(""); ler();
  };
  const ligarSom = () => {
    if (!audio.current) audio.current = new AudioContext();
    audio.current.resume(); bipe(audio.current); setSom(true);
  };
  const acao = async (corpo: object) => {
    const { ok, d } = await api(corpo);
    if (!ok) { alertar(d.erro ?? "Não deu certo. Tente de novo."); return false; }
    await ler(); return true;
  };
  const [aviso, setAviso] = useState("");
  const alertar = (t: string) => { setAviso(t); setTimeout(() => setAviso(""), 4000); };

  if (entrou === null) return <p className="p-10 text-center text-muted-foreground">Carregando…</p>;
  if (!entrou) return (
    <form onSubmit={entrar} className="mx-4 mt-24 max-w-sm space-y-4 sm:mx-auto rounded-3xl border border-border bg-card p-8">
      <p className="font-jp text-3xl text-primary">厨房</p>
      <h1 className="font-display text-3xl">Painel da Galo Hot</h1>
      <p className="text-sm text-muted-foreground">Os pedidos feitos pelo site chegam aqui. Entre com a chave do restaurante.</p>
      <input type="password" value={chave} onChange={(e) => setChave(e.target.value)} placeholder="Chave do painel" autoComplete="current-password" aria-label="Chave do painel" className="w-full rounded-xl border border-border bg-background px-4 py-3" />
      {erro && <p className="text-sm text-red-300">{erro}</p>}
      <button className="w-full rounded-full bg-botao py-3 font-semibold text-white">Entrar</button>
    </form>
  );

  const col = (etapas: string[]) => pedidos.filter((p) => etapas.includes(p.etapa)).sort((a, b) => (a.passos.novo < b.passos.novo ? -1 : 1));
  const fechados = pedidos.filter((p) => ["concluido", "recusado"].includes(p.etapa)).sort((a, b) => (a.passos.novo > b.passos.novo ? -1 : 1));
  const faturado = fechados.filter((p) => p.etapa === "concluido").reduce((s, p) => s + (p.total ?? p.subtotal), 0);

  return (
    <div className="mx-auto max-w-[1500px] px-4 py-5">
      <header className="flex flex-wrap items-center gap-3 border-b border-border pb-4">
        <h1 className="mr-auto font-display text-2xl">Painel <span className="text-primary">Galo Hot</span> <span className="font-jp text-base text-primary/80">厨房</span></h1>
        {offline && <span className="rounded-full bg-amber-500/20 px-3 py-1.5 text-xs text-amber-200">Sem conexão, tentando de novo…</span>}
        <button onClick={som ? () => setSom(false) : ligarSom} className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${som ? "bg-card" : "animate-pulse bg-amber-400 text-black"}`}>
          {som ? <><Bell className="size-4" />Som ligado</> : <><BellOff className="size-4" />Ligar som de pedido</>}
        </button>
        <button onClick={() => acao({ acao: "loja", pausada: !loja.pausada })} className={`flex items-center gap-2 rounded-full px-4 py-2 text-sm font-semibold ${loja.pausada ? "bg-botao text-white" : "bg-emerald-500/20 text-emerald-200"}`}>
          {loja.pausada ? <><Play className="size-4" />Pausado: voltar a receber</> : <><Pause className="size-4" />Recebendo: pausar</>}
        </button>
        <ChavePix atual={loja.pix} salvar={(pix) => acao({ acao: "loja", pix })} />
        <button onClick={async () => { await api({ acao: "sair" }); setEntrou(false); }} aria-label="Sair do painel" className="grid size-9 place-items-center rounded-full bg-card"><LogOut className="size-4" /></button>
      </header>
      {aviso && <p role="alert" className="mt-3 rounded-xl bg-primary/20 px-4 py-2 text-sm">{aviso}</p>}

      <div className="mt-5 grid gap-4 lg:grid-cols-3">
        {([["Novos", ["novo"], "受付"], ["Em preparo", ["preparo"], "調理中"], ["Saiu / pronto", ["saiu"], "配達中"]] as const).map(([t, e, jp]) => {
          const lista = col([...e]);
          return (
            <section key={t} className="rounded-3xl border border-border bg-card/40 p-3">
              <h2 className="flex items-center justify-between px-2 pb-3 pt-1 font-display text-xl">{t} <span className="font-jp text-sm text-primary">{jp} · {lista.length}</span></h2>
              <div className="space-y-3">
                {lista.length ? lista.map((p) => <Cartao key={p.id} p={p} acao={acao} />) : <p className="px-2 py-8 text-center text-sm text-muted-foreground">Nenhum pedido.</p>}
              </div>
            </section>
          );
        })}
      </div>

      <details className="mt-6 rounded-3xl border border-border p-4">
        <summary className="cursor-pointer font-semibold">Encerrados ({fechados.length}) · entregues somam {reais(faturado)}</summary>
        <ul className="mt-3 divide-y divide-border text-sm">
          {fechados.map((p) => (
            <li key={p.id} className="flex flex-wrap justify-between gap-2 py-2">
              <span>nº {p.numero} · {hora(p.passos.novo)} · {p.cliente.nome}</span>
              <span className={p.etapa === "recusado" ? "text-red-300" : "text-muted-foreground"}>{p.etapa === "recusado" ? `Recusado${p.motivo ? `: ${p.motivo}` : ""}` : `${nomeDaEtapa(p.etapa, p.modo)} · ${reais(p.total ?? p.subtotal)}`}</span>
            </li>
          ))}
        </ul>
      </details>
    </div>
  );
}

function ChavePix({ atual, salvar }: { atual: string; salvar: (p: string) => Promise<boolean> }) {
  const [aberto, setAberto] = useState(false);
  const [v, setV] = useState(atual);
  useEffect(() => setV(atual), [atual]);
  if (!aberto) return <button onClick={() => setAberto(true)} className="rounded-full bg-card px-4 py-2 text-sm">{atual ? "Chave Pix ✓" : "Cadastrar chave Pix"}</button>;
  return (
    <form onSubmit={async (e) => { e.preventDefault(); if (await salvar(v)) setAberto(false); }} className="flex items-center gap-2">
      <input value={v} onChange={(e) => setV(e.target.value)} placeholder="Chave Pix (CNPJ, telefone, e-mail…)" aria-label="Chave Pix" className="w-64 rounded-full border border-border bg-background px-4 py-2 text-sm" />
      <button className="rounded-full bg-botao px-4 py-2 text-sm font-semibold text-white">Salvar</button>
    </form>
  );
}

function Cartao({ p, acao }: { p: Pedido; acao: (c: object) => Promise<boolean> }) {
  const [taxa, setTaxa] = useState("");
  const [prev, setPrev] = useState(PREVISOES[1]);
  const [recusando, setRecusando] = useState(false);
  const [motivo, setMotivo] = useState("");
  const [ocupado, setOcupado] = useState(false);
  const proxima = ETAPAS[ETAPAS.indexOf(p.etapa) + 1];
  const vai = async (c: object) => { setOcupado(true); await acao(c); setOcupado(false); };
  const wa = `https://wa.me/55${p.cliente.telefone.replace(/\D/g, "")}?text=${encodeURIComponent(`Olá, ${p.cliente.nome.split(" ")[0]}! Aqui é da Galo Hot, sobre o seu pedido nº ${p.numero}:`)}`;
  const aceitar = () => {
    const t = Number(taxa.replace(",", "."));
    if (p.modo === "entrega" && (taxa.trim() === "" || !(t >= 0))) return acao({ acao: "etapa", id: p.id, etapa: "preparo" }); // o servidor avisa que falta a taxa
    vai({ acao: "etapa", id: p.id, etapa: "preparo", previsao: prev, ...(p.modo === "entrega" && { taxa: Math.round(t * 100) }) });
  };

  return (
    <article className={`rounded-2xl border bg-background p-4 ${p.etapa === "novo" ? "border-primary shadow-[0_0_0_3px] shadow-primary/20" : "border-border"}`}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-display text-3xl leading-none">nº {p.numero}</p>
          <p className="mt-1 text-xs text-muted-foreground">feito às {hora(p.passos.novo)}{p.previsao ? ` · previsão ${p.previsao}` : ""}</p>
        </div>
        <span className={`flex items-center gap-1.5 rounded-full px-3 py-1 text-xs font-semibold ${p.modo === "entrega" ? "bg-sky-500/20 text-sky-200" : "bg-violet-500/20 text-violet-200"}`}>
          {p.modo === "entrega" ? <><Bike className="size-3.5" />Entrega</> : <><Store className="size-3.5" />Retirada</>}
        </span>
      </div>
      {p.agendado && p.etapa === "novo" && <p className="mt-2 rounded-lg bg-amber-500/15 px-2.5 py-1 text-xs text-amber-200">Feito com a loja fechada ({p.agendado.toLowerCase()})</p>}

      <div className="mt-3 text-sm">
        <p className="font-semibold">{p.cliente.nome}</p>
        <a href={wa} target="_blank" rel="noopener" className="inline-flex items-center gap-1 text-emerald-300 underline-offset-2 hover:underline"><MessageCircle className="size-3.5" />{p.cliente.telefone}</a>
        {p.modo === "entrega" && <p className="mt-1">{p.cliente.endereco} · <b>{p.cliente.bairro}</b>{p.cliente.referencia ? <span className="text-muted-foreground"> · {p.cliente.referencia}</span> : null}</p>}
      </div>

      <ul className="mt-3 space-y-1 border-t border-border pt-3 text-sm">
        {p.itens.map((i, k) => (
          <li key={k}><b>{i.quantidade}x</b> {i.nome}{i.detalhes.map((d) => <span key={d} className="block pl-6 text-xs text-muted-foreground">{d}</span>)}</li>
        ))}
      </ul>
      {p.obs && <p className="mt-2 rounded-lg bg-white/5 px-2.5 py-1.5 text-sm">Obs.: {p.obs}</p>}
      <p className="mt-3 border-t border-border pt-3 text-sm">
        <b>{reais(p.total ?? p.subtotal)}</b>{p.total == null && p.modo === "entrega" ? " + entrega" : ""} · {p.pagamento.nome}{p.pagamento.cartao ? ` (${p.pagamento.cartao})` : ""}{p.pagamento.troco ? ` · troco para ${reais(p.pagamento.troco)}` : ""}
      </p>

      {p.etapa === "novo" && !recusando && (
        <div className="mt-3 space-y-2">
          <div className="grid grid-cols-2 gap-2">
            {p.modo === "entrega" && <label className="text-xs text-muted-foreground">Taxa do bairro (R$)<input value={taxa} onChange={(e) => setTaxa(e.target.value)} inputMode="decimal" placeholder="ex.: 8" className="mt-1 w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground" /></label>}
            <label className="text-xs text-muted-foreground">Previsão<select value={prev} onChange={(e) => setPrev(e.target.value)} className="mt-1 w-full rounded-lg border border-border bg-card px-3 py-2 text-sm text-foreground">{PREVISOES.map((x) => <option key={x}>{x}</option>)}</select></label>
          </div>
          <div className="flex gap-2">
            <button disabled={ocupado} onClick={aceitar} className="flex-1 rounded-full bg-emerald-500 py-2.5 text-sm font-bold text-black disabled:opacity-50">Aceitar</button>
            <button onClick={() => setRecusando(true)} className="rounded-full border border-border px-4 py-2.5 text-sm">Recusar</button>
          </div>
        </div>
      )}
      {recusando && (
        <div className="mt-3 space-y-2">
          <input value={motivo} onChange={(e) => setMotivo(e.target.value)} placeholder="Motivo (o cliente vê). Ex.: fora da área de entrega" aria-label="Motivo da recusa" className="w-full rounded-lg border border-border bg-card px-3 py-2 text-sm" />
          <div className="flex gap-2">
            <button disabled={ocupado} onClick={() => vai({ acao: "etapa", id: p.id, etapa: "recusado", motivo })} className="flex-1 rounded-full bg-botao py-2.5 text-sm font-bold text-white">Recusar pedido</button>
            <button onClick={() => setRecusando(false)} className="rounded-full border border-border px-4 py-2.5 text-sm">Voltar</button>
          </div>
        </div>
      )}
      {["preparo", "saiu"].includes(p.etapa) && !recusando && (
        <div className="mt-3 flex gap-2">
          <button disabled={ocupado} onClick={() => vai({ acao: "etapa", id: p.id, etapa: proxima })} className="flex-1 rounded-full bg-emerald-500 py-2.5 text-sm font-bold text-black disabled:opacity-50">{nomeDaEtapa(proxima, p.modo)}</button>
          {p.etapa === "preparo" && <button onClick={() => setRecusando(true)} className="rounded-full border border-border px-4 py-2.5 text-sm">Cancelar</button>}
        </div>
      )}
    </article>
  );
}
