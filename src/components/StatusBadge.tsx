import { useEffect, useState } from "react";
import { statusLoja, loadLive, useStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { SITE } from "@/data/loja";

/** "Aberto agora" / "Abre quinta às 18h30": horário de Brasília + status ao vivo do MenuDino quando disponível. */
export default function StatusBadge({ className = "" }: { className?: string }) {
  const [st, setSt] = useState<{ aberto: boolean; prox: string } | null>(null);
  const aberta = useStore((s) => s.aberta);
  useEffect(() => {
    loadLive();
    const up = () => setSt(statusLoja());
    up();
    const t = setInterval(up, 60_000);
    return () => clearInterval(t);
  }, []);
  if (!st) return <span className={cn("inline-flex h-8 items-center rounded-full bg-white/10 px-3 text-xs", className)}>Qui a dom · 18h30–23h</span>;
  const aberto = aberta ?? st.aberto;
  return (
    <span className={cn("inline-flex h-8 items-center gap-2 rounded-full px-3 text-xs font-semibold", aberto ? "bg-green-500/15 text-green-300" : "bg-white/10 text-white/80", className)}>
      <span className={`size-2 rounded-full ${aberto ? "animate-pulse bg-green-400" : "bg-white/50"}`} />
      {aberto ? `Aberto agora · até ${SITE.fecha.replace(":00", "h")}` : st.aberto && aberta === false ? "Cozinha fechada no momento" : st.prox || "Fechado agora"}
    </span>
  );
}
