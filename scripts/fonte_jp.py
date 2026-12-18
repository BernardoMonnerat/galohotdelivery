"""Fonte japonesa enxuta: junta todos os caracteres japoneses usados no site (src/) e baixa do Google Fonts
só esses desenhos da Noto Serif JP (pesos 700 e 900), em public/fontes/. Gera src/styles/fonte-jp.css.
Rodar de novo sempre que entrar palavra japonesa nova no site: python3 scripts/fonte_jp.py
"""
import re, urllib.request, urllib.parse
from pathlib import Path

RAIZ = Path(__file__).resolve().parent.parent
texto = "".join(p.read_text(encoding="utf-8") for p in (RAIZ / "src").rglob("*") if p.suffix in {".ts", ".tsx", ".astro", ".json"} and "fonte-jp" not in p.name)
jp = sorted(set(c for c in texto if re.match(r"[\u3000-\u30ff\u3400-\u9fff\uff00-\uffef]", c)))
chars = "".join(jp)
print(len(chars), "caracteres:", chars)

UA = "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36"
css_out = ["/* Gerado por scripts/fonte_jp.py: só os caracteres japoneses usados no site. */"]
for peso in (700, 900):
    url = "https://fonts.googleapis.com/css2?" + urllib.parse.urlencode({"family": f"Noto Serif JP:wght@{peso}", "text": chars, "display": "swap"})
    css = urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": UA})).read().decode()
    fontes = re.findall(r"url\((https://[^)]+)\)", css)
    assert len(fontes) == 1, css
    dados = urllib.request.urlopen(urllib.request.Request(fontes[0], headers={"User-Agent": UA})).read()
    nome = f"noto-serif-jp-{peso}.woff2"
    (RAIZ / "public/fontes" / nome).write_bytes(dados)
    print(nome, len(dados), "bytes")
    css_out.append(f'@font-face {{ font-family: "Noto Serif JP"; font-style: normal; font-weight: {peso}; font-display: swap; src: url("/fontes/{nome}") format("woff2"); }}')
(RAIZ / "src/styles/fonte-jp.css").write_text("\n".join(css_out) + "\n", encoding="utf-8")
