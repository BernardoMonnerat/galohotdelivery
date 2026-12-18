// Estado compartilhado entre as "ilhas" React da página (carrinho e disponibilidade ao vivo).
// Módulos ES são únicos por página, então todas as ilhas enxergam o mesmo objeto.
import { useSyncExternalStore } from "react";

/** O que o servidor precisa para conferir o preço: um item do cardápio (com observação) ou um combo montado
 *  (peças avulsas → quantidade de peças). */
export type Ref = { tipo: "item"; id: string; obs?: string } | { tipo: "monte"; pecas: Record<string, number> };
export type CartLine = {
  key: string;
  titulo: string;
  detalhes: string[];
  unit: number;
  qtd: number;
  ref: Ref;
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
    // linhas de versões antigas (sem ref) não dão para conferir no servidor: ficam de fora
    if (Array.isArray(saved)) state = { ...state, cart: saved.filter((l) => l && l.ref) };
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

export { statusLoja } from "./regras.js";
