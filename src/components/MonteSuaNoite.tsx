import { useMemo, useState } from "react";
import { ABAS, brl, type Item } from "@/data/site";
import { actions } from "@/lib/store";

// "Monte sua noite": quantas pessoas, quanta fome e qual estilo → o site sugere combos do cardápio oficial que somem
// as peças. As peças por pessoa são só ponto de partida (o cliente ajusta no controle), não regra da casa.
const COMBOS = ABAS.find((a) => a.id === "combos")!.itens.filter((c) => c.pecas);
const BEBIDAS = ABAS.find((a) => a.id === "bebidas")!.itens;
const bebida = (re: RegExp) => BEBIDAS.find((b) => re.test(b.nome));

const FOME = [
  { id: "leve", nome: "Só beliscar", jp: "少し", pp: 12 },
  { id: "normal", nome: "Fome normal", jp: "普通", pp: 20 },
  { id: "muita", nome: "Fome de leão", jp: "大盛り", pp: 30 },
] as const;
const ESTILO = [
  { id: "salmao", nome: "Clássico em salmão", jp: "鮭", linha: "Combos em Salmão" },
  { id: "premium", nome: "Linha premium", jp: "特上", linha: "Combos Linha Premium" },
  { id: "especial", nome: "Com hot e joe", jp: "特製", linha: "Combos Especiais" },
] as const;
const OPC_BEBIDA = [
  { id: "nenhuma", nome: "Sem bebida", item: undefined, porPessoa: 0 },
  { id: "lata", nome: "Coca-Cola lata", item: bebida(/^Coca Cola Lata$/i), porPessoa: 1 },
  { id: "guaravita", nome: "Guaravita", item: bebida(/^Guaravita$/i), porPessoa: 1 },
  { id: "garrafa", nome: "Coca-Cola 1,5 l (1 a cada 3)", item: bebida(/Coca-Cola 1,5/i), porPessoa: 1 / 3 },
];

/** Escolhe de 1 a 3 combos da linha cuja soma de peças fica mais perto do alvo (pode faltar até 10%);
 *  no empate, menos combos e depois o mais barato. */
function sugerir(linha: string, alvo: number): Item[] {
  const lista = COMBOS.filter((c) => c.cat === linha);
  let melhor: Item[] = [];
  let nota = Infinity;
  const avalia = (g: Item[]) => {
    const pecas = g.reduce((s, c) => s + c.pecas!, 0);
    if (pecas < alvo * 0.9) return;
    const n = Math.abs(pecas - alvo) * 100 + g.length * 10 + g.reduce((s, c) => s + c.preco, 0) / 100;
    if (n < nota) { nota = n; melhor = g; }
  };
  lista.forEach((a, i) => {
    avalia([a]);
    lista.slice(i).forEach((b, j) => {
      avalia([a, b]);
      lista.slice(i + j).forEach((c) => avalia([a, b, c]));
    });
  });
  // alvo maior que 3 combos da linha: repete o maior
  if (!melhor.length && lista.length) {
    const maior = [...lista].sort((a, b) => b.pecas! - a.pecas!)[0];
    melhor = Array.from({ length: Math.min(6, Math.ceil(alvo / maior.pecas!)) }, () => maior);
  }
  return [...melhor].sort((a, b) => b.pecas! - a.pecas!);
}

export default function MonteSuaNoite() {
  const [pessoas, setPessoas] = useState(2);
  const [fome, setFome] = useState<(typeof FOME)[number]["id"]>("normal");
  const [pp, setPp] = useState(20);
  const [estilo, setEstilo] = useState<(typeof ESTILO)[number]["id"]>("salmao");
  const [beb, setBeb] = useState("nenhuma");

  const alvo = pessoas * pp;
  const e = ESTILO.find((x) => x.id === estilo)!;
  const combos = useMemo(() => sugerir(e.linha, alvo), [e.linha, alvo]);
  const ob = OPC_BEBIDA.find((b) => b.id === beb)!;
  const qtdBeb = ob.item ? Math.ceil(pessoas * ob.porPessoa) : 0;
  const pecas = combos.reduce((s, c) => s + c.pecas!, 0);
  const total = combos.reduce((s, c) => s + c.preco, 0) + (ob.item ? ob.item.preco * qtdBeb : 0);

  const colocar = () => {
    combos.forEach((c) => actions.add({ titulo: c.nome, detalhes: [], unit: c.preco, ref: { tipo: "item", id: c.id } }, 1, true));
    if (ob.item && qtdBeb) actions.add({ titulo: ob.item.nome, detalhes: [], unit: ob.item.preco, ref: { tipo: "item", id: ob.item.id } }, qtdBeb, true);
    actions.openCart(true);
  };

  const chip = (on: boolean) => `rounded-2xl border px-4 py-3 text-left transition ${on ? "border-primary bg-primary/15 shadow-[0_10px_30px_-15px] shadow-primary" : "border-border bg-card hover:border-white/30"}`;

  return (
    <div className="grid gap-8 lg:grid-cols-[1.1fr_1fr]">
      <div className="space-y-8">
        <fieldset>
          <legend className="flex items-baseline gap-3"><span className="font-jp text-3xl text-primary">人</span><span className="font-display text-xl">Quantas pessoas?</span></legend>
          <div className="mt-4 flex flex-wrap gap-2">
            {[1, 2, 3, 4, 5, 6, 8, 10].map((n) => (
              <button key={n} onClick={() => setPessoas(n)} aria-pressed={pessoas === n}
                className={`grid size-14 place-items-center rounded-2xl border font-display text-2xl transition ${pessoas === n ? "border-primary bg-botao text-white" : "border-border bg-card hover:border-white/30"}`}>{n}</button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="flex items-baseline gap-3"><span className="font-jp text-3xl text-primary">腹</span><span className="font-display text-xl">Quanta fome?</span></legend>
          <div className="mt-4 grid grid-cols-1 gap-2 min-[360px]:grid-cols-3">
            {FOME.map((f) => (
              <button key={f.id} onClick={() => { setFome(f.id); setPp(f.pp); }} aria-pressed={fome === f.id} className={chip(fome === f.id)}>
                <span className="block font-jp text-lg text-primary">{f.jp}</span>
                <span className="block text-sm font-semibold">{f.nome}</span>
              </button>
            ))}
          </div>
          <label className="mt-4 flex items-center gap-4 text-sm text-muted-foreground">
            <span className="shrink-0">Peças por pessoa</span>
            <input type="range" min={8} max={40} value={pp} onChange={(ev) => setPp(Number(ev.target.value))} className="h-8 w-full accent-[#fc2420]" />
            <b className="w-8 shrink-0 text-right text-foreground tabular-nums">{pp}</b>
          </label>
        </fieldset>

        <fieldset>
          <legend className="flex items-baseline gap-3"><span className="font-jp text-3xl text-primary">好み</span><span className="font-display text-xl">Qual estilo?</span></legend>
          <div className="mt-4 grid grid-cols-1 gap-2 min-[360px]:grid-cols-3">
            {ESTILO.map((x) => (
              <button key={x.id} onClick={() => setEstilo(x.id)} aria-pressed={estilo === x.id} className={chip(estilo === x.id)}>
                <span className="block font-jp text-lg text-primary">{x.jp}</span>
                <span className="block text-sm font-semibold">{x.nome}</span>
              </button>
            ))}
          </div>
        </fieldset>

        <fieldset>
          <legend className="flex items-baseline gap-3"><span className="font-jp text-3xl text-primary">飲</span><span className="font-display text-xl">E para beber?</span></legend>
          <div className="mt-4 grid grid-cols-2 gap-2 sm:grid-cols-4">
            {OPC_BEBIDA.filter((b) => b.id === "nenhuma" || b.item).map((b) => (
              <button key={b.id} onClick={() => setBeb(b.id)} aria-pressed={beb === b.id} className={chip(beb === b.id)}>
                <span className="block text-sm font-semibold">{b.nome}</span>
                {b.item && <span className="text-xs text-muted-foreground">{brl(b.item.preco)}</span>}
              </button>
            ))}
          </div>
        </fieldset>
      </div>

      <aside className="noite-resultado relative h-fit overflow-hidden rounded-[2rem] border border-primary/40 bg-card lg:sticky lg:top-24" aria-live="polite">
        <div className="relative aspect-[16/10] overflow-hidden">
          {combos[0]?.foto && <img key={combos[0].id} src={combos[0].foto.replace("/fotos/", "/fotos-g/")} alt={combos[0].nome} className="noite-foto size-full object-cover" />}
          <div className="absolute inset-0 bg-gradient-to-t from-card via-card/30 to-transparent" />
          <p className="absolute bottom-4 left-6 font-jp text-sm tracking-[.4em] text-white/90">今夜のおすすめ</p>
        </div>
        <div className="p-6 pt-2 sm:p-8 sm:pt-2">
          <p className="text-sm text-muted-foreground">Para {pessoas} {pessoas === 1 ? "pessoa" : "pessoas"}, cerca de {alvo} peças</p>
          <ul className="mt-4 space-y-2">
            {combos.map((c, i) => (
              <li key={c.id + i} className="flex items-baseline justify-between gap-3 border-b border-border pb-2">
                <span className="font-semibold">{c.nome}</span><span className="shrink-0 tabular-nums">{brl(c.preco)}</span>
              </li>
            ))}
            {ob.item && qtdBeb > 0 && (
              <li className="flex items-baseline justify-between gap-3 border-b border-border pb-2">
                <span>{qtdBeb}x {ob.item.nome}</span><span className="shrink-0 tabular-nums">{brl(ob.item.preco * qtdBeb)}</span>
              </li>
            )}
          </ul>
          <div className="mt-5 flex flex-wrap items-end justify-between gap-x-4 gap-y-2">
            <div>
              <p className="font-display text-5xl leading-none tabular-nums">{pecas}<span className="ml-1 text-lg text-white/60">peças</span></p>
              <p className="mt-1 text-xs text-muted-foreground">{brl(total / pessoas)} por pessoa</p>
            </div>
            <p className="text-[clamp(1.6rem,7vw,1.875rem)] font-semibold tabular-nums">{brl(total)}</p>
          </div>
          <button onClick={colocar} className="mt-6 w-full rounded-full bg-botao px-6 py-4 font-semibold text-white transition hover:brightness-110">Quero essa noite</button>
          <p className="mt-3 text-center text-xs text-muted-foreground">Sugestão do site com os combos do cardápio. Dá para mudar tudo no pedido.</p>
        </div>
      </aside>
    </div>
  );
}
