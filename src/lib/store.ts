// Estado compartilhado entre as "ilhas" React da página (carrinho e disponibilidade ao vivo).
// Módulos ES são únicos por página, então todas as ilhas enxergam o mesmo objeto.
import { useSyncExternalStore } from "react";
import { SITE } from "@/data/loja";

export type CartLine = {
  key: string;
  titulo: string;
  detalhes: string[];
  unit: number;
  qtd: number;
};

type State = {
  cart: CartLine[];
  cartOpen: boolean;
  pausados: Set<string>; // itens pausados agora no MenuDino
  aberta: boolean | null; // loja aberta no MenuDino (null = não deu para ler)
  vivo: boolean;
};

const initial: State = { cart: [], cartOpen: false, pausados: new Set(), aberta: null, vivo: false };
let state: State = initial;
const subs = new Set<() => void>();
const emit = () => subs.forEach((f) => f());

function set(patch: Partial<State>) {
  state = { ...state, ...patch };
  if (patch.cart) {
    try { localStorage.setItem("galohot-cart", JSON.stringify(patch.cart)); } catch {}
  }
  emit();
}

if (typeof window !== "undefined") {
  try {
    const saved = JSON.parse(localStorage.getItem("galohot-cart") || "[]");
    if (Array.isArray(saved)) state = { ...state, cart: saved };
  } catch {}
}

export function useStore<T>(pick: (s: State) => T): T {
  return useSyncExternalStore(
    (f) => { subs.add(f); return () => subs.delete(f); },
    () => pick(state),
    () => pick(initial),
  );
}

export const actions = {
  add(line: Omit<CartLine, "key" | "qtd">, qtd = 1, silencioso = false) {
    const key = line.titulo + "|" + line.detalhes.join("|");
    const found = state.cart.find((l) => l.key === key);
    const cart = found
      ? state.cart.map((l) => (l.key === key ? { ...l, qtd: l.qtd + qtd } : l))
      : [...state.cart, { ...line, key, qtd }];
    set({ cart });
    if (!silencioso) toast(`${line.titulo} no pedido`);
  },
  qtd(key: string, delta: number) {
    set({ cart: state.cart.map((l) => (l.key === key ? { ...l, qtd: l.qtd + delta } : l)).filter((l) => l.qtd > 0) });
  },
  clear() { set({ cart: [] }); },
  openCart(v: boolean) { set({ cartOpen: v }); },
};

export const subtotal = (cart: CartLine[]) => cart.reduce((s, l) => s + l.unit * l.qtd, 0);

function toast(msg: string) {
  if (typeof document === "undefined") return;
  const el = document.createElement("div");
  el.setAttribute("role", "status");
  el.textContent = msg;
  el.className = "galo-toast";
  document.body.appendChild(el);
  setTimeout(() => el.classList.add("out"), 2200);
  setTimeout(() => el.remove(), 2700);
}

// Status ao vivo do MenuDino: tentado em 17/12/2026, mas o MenuDino recusa leitura vinda dos servidores da Vercel (403).
// Por isso aberto/fechado sai do horário de delivery (statusLoja). Mantido como função vazia para as ilhas não mudarem.
export async function loadLive() {}

/** Aberto agora pelo horário de delivery? Calculado no fuso de Brasília. */
export function statusLoja(now = new Date()) {
  const parts = new Intl.DateTimeFormat("en-US", { timeZone: "America/Sao_Paulo", weekday: "short", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(now);
  const get = (t: string) => parts.find((p) => p.type === t)?.value || "";
  const dia = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(get("weekday"));
  const min = Number(get("hour")) * 60 + Number(get("minute"));
  const toMin = (h: string) => Number(h.slice(0, 2)) * 60 + Number(h.slice(3));
  const aberto = SITE.dias.includes(dia) && min >= toMin(SITE.abre) && min < toMin(SITE.fecha);
  let prox = "";
  if (!aberto) {
    const nomes = ["domingo", "segunda", "terça", "quarta", "quinta", "sexta", "sábado"];
    const h = SITE.abre.replace(":", "h");
    for (let k = 0; k < 8; k++) {
      const d = (dia + k) % 7;
      if (SITE.dias.includes(d) && (k > 0 || min < toMin(SITE.abre))) {
        prox = k === 0 ? `Abre hoje às ${h}` : k === 1 ? `Abre amanhã às ${h}` : `Abre ${nomes[d]} às ${h}`;
        break;
      }
    }
  }
  return { aberto, prox };
}
