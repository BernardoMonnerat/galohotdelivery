"""Monta src/data/cardapio.json e as fotos do site a partir do cardápio oficial da Galo Hot no MenuDino.

Entrada: referencias/cardapio_bruto.json + referencias/fotos/<id>.webp (baixados de galohot.menudino.com em 17/12/2026).
Saída:   src/data/cardapio.json, public/fotos/<id>.webp (480 px) e public/pratos/<id>.webp (foto num prato, para a esteira).

Regras:
- nomes vêm em CAIXA ALTA: viram "Título" com pequenas correções de grafia (Filadélfia, cream cheese, peças...).
- descrição só quando o MenuDino tem (nada inventado).
- fora do site: aviso de Pix, taxa de desperdício, "refeição" e rodízio (rodízio é só no salão; aparece na seção própria).
- "Monte seu combo" = peças avulsas com mínimo; vira o montador por unidade.
Rodar: python3 scripts/montar_cardapio.py
"""
import json, re
from pathlib import Path
from PIL import Image, ImageDraw, ImageFilter

RAIZ = Path(__file__).resolve().parent.parent
REF = RAIZ / "referencias"
bruto = json.load(open(REF / "cardapio_bruto.json"))

MINUSC = {"de", "da", "do", "das", "dos", "e", "com", "c/", "em", "sem", "ou", "a", "o", "pra", "por"}
TROCAS = [
    (r"\bFIADELFIA\b|\bFILADELFIA\b", "FILADÉLFIA"), (r"\bCREAM CHEASE\b", "CREAM CHEESE"), (r"\bCHEASE\b", "CHEESE"),
    (r"\bSALMAO\b", "SALMÃO"), (r"\bPATE\b", "PATÊ"), (r"\bPORO\b", "PORÓ"), (r"\bMARACUJA\b", "MARACUJÁ"),
    (r"\bLIMAO\b", "LIMÃO"), (r"\bJAPONES\b", "JAPONÊS"), (r"\bGERGILIM\b", "GERGELIM"), (r"\bBABATA\b", "BATATA"),
    (r"\bTEMAI\b", "TEMAKI"), (r"\b4O\b", "40"), (r"\bHADOOK\b|\bHADOCK\b", "HADDOCK"), (r"\bTERIAKY\b|\bTERIAKI\b", "TERIYAKI"),
    (r"\bAGUA\b", "ÁGUA"), (r"\bCOBOS\b", "CUBOS"), (r"\bCASILLEIRO\b", "CASILLERO"), (r"\bACUCAR\b|\bAÇUCAR\b", "AÇÚCAR"),
    (r"\bLAMINAS\b", "LÂMINAS"), (r"\bCITRICO\b", "CÍTRICO"), (r"\bBURGUER\b", "BURGER"), (r"\bDEL VALE\b", "DEL VALLE"),
    (r"(\d+)\s*(PÇS|PÇ|PEÇAS|UNIDADES|UNIDADE|UNI|UN)\b\.?", r"\1 PÇS"), (r"\b(PÇS|UNIDADES|UNI)\s*(\d+)\b", r"\2 PÇS"),
    (r"\(\s*(\d+)\s*PÇS\s*\)", r"(\1 PÇS)"), (r"\s+", " "),
]


def limpa(t: str) -> str:
    t = (t or "").strip().upper()
    for a, b in TROCAS:
        t = re.sub(a, b, t)
    return t.strip(" -")


def titulo(t: str) -> str:
    t = limpa(t)
    out = []
    for k, w in enumerate(t.split(" ")):
        lw = w.lower()
        if w == "PÇS":
            out.append("peças")
        elif re.fullmatch(r"\d+(G|ML|L)", w) or re.fullmatch(r"\d+,\d+L", w):
            out.append(lw)
        elif w in ("H2O", "ZW"):
            out.append(w)
        elif k > 0 and lw in MINUSC:
            out.append(lw)
        else:
            out.append(lw[:1].upper() + lw[1:])
    s = " ".join(out).replace("C/ ", "com ").replace("c/ ", "com ").replace("Gramas", "g")
    s = re.sub(r"(\d+) peças peças", r"\1 peças", s)
    s = re.sub(r"(\S)\((\d)", r"\1 (\2", s).replace("(5 Pçs)", "(5 unidades)").replace(" Ml", " ml").replace("Tonica", "Tônica")
    s = s.replace("+alho", "+ alho").replace("Shoyu Extra 2 peças", "Shoyu Extra (2 sachês)")
    if s.count("(") > s.count(")"):
        s += ")"
    for a in ("Bolinho", "Salgadinho", "Harumaki", "Haruhot", "Banana", "Tirinhas"):
        if s.startswith(a):
            s = s.replace(" peças", " unidades")
    return s


def frase(t: str) -> str:
    t = limpa(t).lower()
    t = re.sub(r"\s+", " ", t).strip()
    return (t[:1].upper() + t[1:]) if t else ""


# Abas do site: (id, nome, categorias do MenuDino)
ABAS = [
    ("combos", "Combos", ["COMBOS EM SALMÃO", "COMBOS ESPECIAIS", "COMBOS LINHA PREMIUM", "POCKET COMBO"]),
    ("novidades", "Novidades", ["NOVIDADES"]),
    ("hot", "Hot rolls", ["HOT ROLLS"]),
    ("uramaki", "Uramaki", ["URAMAKI"]),
    ("hossomaki", "Hossomaki", ["HOSSOMAKI"]),
    ("joe", "Joe e jow jow", ["JOE", "JOWJOW"]),
    ("niguiri", "Niguiri e sashimi", ["NIGUIRI", "SASHIMI"]),
    ("temaki", "Temaki e copomaki", ["TEMAKI", "TEMAKIS", "COPOMAKI"]),
    ("harumaki", "Harumaki e haruhot", ["HARUMAKI", "HARUHOT"]),
    ("porcoes", "Porções e burger", ["PORÇÕES", "SUSHI BURGUER"]),
    ("bebidas", "Bebidas", ["BEBIDAS"]),
    ("adicionais", "Adicionais", ["ADICIONAL"]),
]
FORA = re.compile(r"RODIZIO|REFEIÇÃO|TAXA DE DESPERD|INFORMAÇÕES PIX", re.I)

por_cat = {o["categoria"]: o["itens"] for o in bruto}
fotos_ok = {p.stem for p in (REF / "fotos").glob("*.webp")}

(RAIZ / "public/fotos").mkdir(parents=True, exist_ok=True)
(RAIZ / "public/pratos").mkdir(parents=True, exist_ok=True)
(RAIZ / "public/fotos-g").mkdir(parents=True, exist_ok=True)


def foto_site(i):
    if i["id"] not in fotos_ok:
        return None
    dst = RAIZ / "public/fotos" / f"{i['id']}.webp"
    grande = RAIZ / "public/fotos-g" / f"{i['id']}.webp"
    if not grande.exists():  # foto ampliada da ficha do prato
        g = Image.open(REF / "fotos" / f"{i['id']}.webp").convert("RGB")
        g.thumbnail((900, 900))
        g.save(grande, "WEBP", quality=80)
    if not dst.exists():
        im = Image.open(REF / "fotos" / f"{i['id']}.webp").convert("RGB")
        im.thumbnail((480, 480))
        im.save(dst, "WEBP", quality=78)
    return f"/fotos/{i['id']}.webp"


def item(i, cat):
    pecas = re.search(r"(\d+)\s*(PÇS|PEÇAS|PÇ|UNIDADES|UNI|UN)\b", limpa(i["name"]))
    return {
        "id": i["id"],
        "nome": titulo(i["name"]),
        "desc": frase(i.get("description") or ""),
        "preco": round(i["salePrice"], 2),
        "foto": foto_site(i),
        "cat": titulo(cat),
        "pecas": int(pecas.group(1)) if pecas else None,
    }


abas = []
vistos = set()
for aid, nome, cats in ABAS:
    itens = []
    for c in cats:
        for i in por_cat.get(c, []):
            if FORA.search(i["name"]) or i.get("isPaused"):
                continue
            # Novidades repetem itens de outras abas pelo nome: mostra uma vez só (na aba de origem)
            chave = limpa(i["name"])
            if aid == "novidades" and any(limpa(x["name"]) == chave for cc, xs in por_cat.items() if cc != "NOVIDADES" for x in xs):
                continue
            if chave in vistos and aid != "novidades":
                continue
            vistos.add(chave)
            itens.append(item(i, c))
    abas.append({"id": aid, "nome": nome, "itens": itens})

avulsas = []
for i in por_cat["MONTE SEU COMBO"]:
    nome = limpa(i["name"])
    m = re.search(r"MINIMO (\d+)", nome)
    nome = re.sub(r"\s*MINIMO \d+ PÇS|\s*UNIDADE\b", "", nome)
    avulsas.append({"id": i["id"], "nome": titulo(nome), "preco": i["salePrice"], "minimo": int(m.group(1)) if m else 1, "foto": foto_site(i)})

rodizio = []
for i in por_cat["NOVIDADES"]:
    if re.search(r"RODIZIO", i["name"], re.I):
        rodizio.append({"nome": titulo(i["name"]).replace("Rodizio", "Rodízio"), "preco": i["salePrice"]})
rodizio.sort(key=lambda r: r["preco"])

json.dump({"fonte": "galohot.menudino.com, lido em 17/12/2026", "abas": abas, "avulsas": avulsas, "rodizio": rodizio},
          open(RAIZ / "src/data/cardapio.json", "w"), ensure_ascii=False, indent=1)


# Pratos da esteira: a foto do item recortada em círculo sobre um prato de cerâmica preta com friso vermelho.
def prato(id_, dst):
    S = 640
    base = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    d = ImageDraw.Draw(base)
    d.ellipse((8, 8, S - 8, S - 8), fill=(22, 20, 22, 255))
    d.ellipse((22, 22, S - 22, S - 22), outline=(252, 36, 32, 255), width=7)
    d.ellipse((40, 40, S - 40, S - 40), fill=(14, 13, 15, 255))
    im = Image.open(REF / "fotos" / f"{id_}.webp").convert("RGB")
    w, h = im.size
    q = min(w, h)
    im = im.crop(((w - q) // 2, (h - q) // 2, (w + q) // 2, (h + q) // 2)).resize((S - 120, S - 120), Image.LANCZOS)
    m = Image.new("L", im.size, 0)
    ImageDraw.Draw(m).ellipse((0, 0, im.size[0], im.size[1]), fill=255)
    m = m.filter(ImageFilter.GaussianBlur(2))
    base.paste(im, (60, 60), m)
    hl = Image.new("RGBA", (S, S), (0, 0, 0, 0))
    ImageDraw.Draw(hl).arc((14, 14, S - 14, S - 14), 200, 300, fill=(255, 255, 255, 70), width=5)
    Image.alpha_composite(base, hl).save(dst, "WEBP", quality=82)


todos = {x["id"]: x for a in abas for x in a["itens"]}
ESTEIRA = []
for a in abas:
    if a["id"] in ("bebidas", "adicionais", "novidades"):
        continue
    for x in a["itens"]:
        if x["foto"] and sum(1 for e in ESTEIRA if todos[e]["cat"] == x["cat"]) < 2:
            ESTEIRA.append(x["id"])
for e in ESTEIRA:
    dst = RAIZ / "public/pratos" / f"{e}.webp"
    if not dst.exists():
        prato(e, dst)
json.dump(ESTEIRA, open(RAIZ / "src/data/esteira.json", "w"))

n = sum(len(a["itens"]) for a in abas)
print(f"{n} itens em {len(abas)} abas, {len(avulsas)} peças avulsas, rodízio {rodizio}, esteira {len(ESTEIRA)}")
for a in abas:
    print(f"  {a['nome']}: {len(a['itens'])}  ex.: {a['itens'][0]['nome'] if a['itens'] else '-'}")
