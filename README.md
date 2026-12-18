# Galo Hot: site de delivery

Site da Galo Hot (restaurante japonês em Cordeiro – RJ), com cardápio, combos, "Monte sua noite", rodízio e pedido pelo WhatsApp.

- No ar: https://galo-hot.vercel.app
- Feito com Astro + React + Tailwind (componentes do 21st.dev em `src/components/ui`).

## Rodar no computador

```bash
npm install
npm run dev        # abre em http://localhost:4321
npm run build      # gera a pasta dist/
```

## Onde mexer

- Dados da loja (telefone, horário, endereço): `src/data/loja.ts`
- Cardápio: `src/data/cardapio.json` (gerado por `scripts/montar_cardapio.py` a partir do cardápio oficial)
- Textos de cada tipo de prato: `src/data/categorias.ts`
- Palavra japonesa nova no site: rode `python3 scripts/fonte_jp.py` antes de publicar
- Liberar para o Google: `indexar: true` em `src/data/loja.ts` (só com OK do restaurante)

## Publicar

A Vercel está ligada a este repositório: todo envio para a branch `main` publica o site sozinho
(em 1 a 2 minutos). Envios para outras branches geram um endereço de prévia, sem mexer no site no ar.
