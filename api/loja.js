// O que a sacola precisa saber antes de deixar enviar: se o restaurante pausou os pedidos pelo site.
import { json, lerLoja, protegido } from "./_base.js";
export const GET = protegido(async () => json({ pausada: !!(await lerLoja()).pausada }, 200, { "cache-control": "public, max-age=0, s-maxage=15" }));
