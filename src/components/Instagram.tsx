import { WindowGrid, type WindowItem } from "@/components/ui/window-grid";
import { SITE } from "@/data/site";

// Fotos do Instagram @galohotdelivery que "abrem como janelas" ao rolar (21st.dev: window-grid).
const ITENS: WindowItem[] = [
  { src: "/instagram/combinado.webp", alt: "Combinado de sushi da Galo Hot", title: "Combinado da casa" },
  { src: "/instagram/fachada.webp", alt: "Fachada da Galo Hot no Trade Center de Cordeiro", title: "Trade Center, Cordeiro" },
  { src: "/instagram/uramaki-palha.webp", alt: "Uramaki com batata palha", title: "Uramaki especial" },
  { src: "/instagram/salao.webp", alt: "Salão da Galo Hot com mesas vermelhas", title: "Nosso salão" },
  { src: "/instagram/uramaki-ova.webp", alt: "Uramaki com ova", title: "Uramaki com ova" },
  { src: "/instagram/letreiro.webp", alt: "Letreiro Galo Hot", title: "@galohotdelivery" },
].map((i) => ({ ...i, href: SITE.instagram }));

export default function Instagram() {
  return (
    <>
      <div className="hidden md:block"><WindowGrid items={ITENS} start={0.26} duration={1.4} external /></div>
      <ul className="swipe md:hidden">
        {ITENS.map((i) => (
          <li key={i.src}><a href={i.href} target="_blank" rel="noopener"><img src={i.src} alt={i.alt} loading="lazy" className="aspect-[4/5] w-full rounded-2xl object-cover" /><p className="mt-2 text-sm text-white/70">{i.title}</p></a></li>
        ))}
      </ul>
    </>
  );
}
