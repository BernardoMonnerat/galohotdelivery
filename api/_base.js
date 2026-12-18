// Onde os pedidos ficam guardados (Vercel Blob privado, um arquivo por dia) e o acesso do restaurante ao painel.
// Copiado do Velho Armazém, onde já funciona com pedidos simultâneos.
import { createHash, createHmac, timingSafeEqual } from 'node:crypto';
export const LOJA_PADRAO = { pausada: false, pix: "" };

const LOCAL = process.env.GALO_LOCAL; // pasta usada só no computador, para testar sem a Vercel
export class Ocupado extends Error {}

async function ler(arq) {
  if (LOCAL) {
    const { readFile } = await import('node:fs/promises');
    const t = await readFile(`${LOCAL}/${arq}`, 'utf8').catch((e) => { if (e.code === 'ENOENT') return null; throw e; });
    return t === null ? null : { dados: JSON.parse(t), versao: createHash('sha1').update(t).digest('hex') };
  }
  const { get } = await import('@vercel/blob');
  const r = await get(arq, { access: 'private', useCache: false });
  // Arquivo maior vem compactado e com "W/" na etiqueta; a gravação só aceita a etiqueta sem isso.
  return r ? { dados: JSON.parse(await new Response(r.stream).text()), versao: r.blob.etag.replace(/^W\//, '') } : null;
}
/** Só grava se ninguém mexeu no arquivo desde a leitura. */
async function gravar(arq, dados, versao, dias) {
  const texto = JSON.stringify(dados);
  if (LOCAL) {
    const { mkdir, writeFile } = await import('node:fs/promises');
    if (((await ler(arq))?.versao ?? null) !== versao) throw new Ocupado();
    await mkdir(`${LOCAL}/${arq}`.replace(/\/[^/]+$/, ''), { recursive: true });
    return writeFile(`${LOCAL}/${arq}`, texto);
  }
  const { put, BlobPreconditionFailedError } = await import('@vercel/blob');
  try {
    await put(arq, texto, { access: 'private', addRandomSuffix: false, contentType: 'application/json', cacheControlMaxAge: 60, ...(dias && { ttlDays: dias }), ...(versao ? { allowOverwrite: true, ifMatch: versao } : { allowOverwrite: false }) });
  } catch (e) {
    if (e instanceof BlobPreconditionFailedError || /already exists|conflict/i.test(e.message)) throw new Ocupado();
    throw e;
  }
}
/** Lê, muda e grava. Se dois pedidos chegarem juntos, o segundo lê de novo e tenta outra vez. */
async function mudar(arq, padrao, fn, dias) {
  for (let i = 0; ; i++) {
    const atual = await ler(arq);
    const dados = atual?.dados ?? structuredClone(padrao);
    const volta = await fn(dados);
    if (volta?.semGravar) return volta.valor;
    try { await gravar(arq, dados, atual?.versao ?? null, dias); return volta; } catch (e) {
      if (!(e instanceof Ocupado) || i > 6) throw e;
      await new Promise((ok) => setTimeout(ok, 60 + Math.random() * 180 * (i + 1)));
    }
  }
}
const DIA = (data) => `pedidos/${data}.json`;
const GUARDAR_DIAS = 90; // depois disso os dados dos clientes somem sozinhos
export const lerLoja = async () => (await ler('loja.json'))?.dados ?? LOJA_PADRAO;
export const mudarLoja = (fn) => mudar('loja.json', LOJA_PADRAO, fn);
export const lerPedidos = async (data) => (await ler(DIA(data)))?.dados.pedidos ?? [];
export const mudarPedidos = (data, fn) => mudar(DIA(data), { ultimo: 0, pedidos: [] }, fn, GUARDAR_DIAS);

export const json = (d, status = 200, mais = {}) => new Response(JSON.stringify(d), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...mais } });
/** Corpo em JSON e pequeno; qualquer outra coisa é recusada. */
export async function corpo(req) {
  if (!req.headers.get('content-type')?.startsWith('application/json')) return null;
  const t = await req.text();
  try { const d = t.length < 30000 ? JSON.parse(t) : null; return d && typeof d === 'object' ? d : null; } catch { return null; }
}
export const protegido = (fn) => async (req) => {
  try { return await fn(req); } catch (e) { console.error(e); return json({ erro: 'Não deu certo agora. Tente de novo em instantes.' }, 503); }
};

// Acesso do painel (chave na variável PAINEL_CHAVE da Vercel): a chave vira um cookie assinado que vale 30 dias.
const igual = (a, b) => { const h = (t) => createHash('sha256').update(String(t)).digest(); return timingSafeEqual(h(a), h(b)); };
const assinar = (ate) => createHmac('sha256', process.env.PAINEL_CHAVE).update(`painel:${ate}`).digest('base64url');
const COOKIE = 'galohot_painel';
export const chaveCerta = (c) => !!process.env.PAINEL_CHAVE && igual(c ?? '', process.env.PAINEL_CHAVE);
export function cookie(entrar) {
  const ate = Date.now() + 30 * 864e5;
  return `${COOKIE}=${entrar ? `${ate}.${assinar(ate)}` : ''}; Path=/api/painel; HttpOnly; SameSite=Strict; Max-Age=${entrar ? 30 * 86400 : 0}${LOCAL ? '' : '; Secure'}`;
}
export function doRestaurante(req) {
  const [ate, ass] = (req.headers.get('cookie') ?? '').match(new RegExp(`${COOKIE}=([^;]+)`))?.[1].split('.') ?? [];
  return !!process.env.PAINEL_CHAVE && Number(ate) > Date.now() && igual(ass, assinar(ate));
}
