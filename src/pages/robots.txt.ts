import { SITE } from "@/data/site";

// Versão de teste: bloqueia tudo. Com SITE.indexar = true libera Google e os robôs das IAs.
// pedido de cliente, painel do restaurante e funções nunca entram em busca
const FORA = ["Disallow: /pedido/", "Disallow: /painel/", "Disallow: /api/"];

export function GET() {
  const txt = SITE.indexar
    ? [...["*", "GPTBot", "OAI-SearchBot", "ChatGPT-User", "PerplexityBot", "ClaudeBot", "Google-Extended", "Applebot-Extended"].flatMap((b) => [`User-agent: ${b}`, "Allow: /", ...FORA, ""]), `Sitemap: ${SITE.url}/sitemap-index.xml`].join("\n")
    : "User-agent: *\nDisallow: /\n";
  return new Response(txt, { headers: { "Content-Type": "text/plain; charset=utf-8" } });
}
