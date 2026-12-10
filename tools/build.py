#!/usr/bin/env python3
"""Build assets/brands/* and data.js from brand manifests.

Usage: python3 tools/build.py /path/to/zc-brands
Each brand dir holds manifest.json + product images + logo (see README).
Outputs per product: <slug>.webp (≤1400px, background removed when it was plain white)
and <slug>-t.webp (thumb, 360px)."""
import json, os, sys, shutil
import numpy as np
from PIL import Image
from scipy import ndimage

SRC = sys.argv[1] if len(sys.argv) > 1 else "/workspace/work/zc-brands"
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "assets", "brands")

# order on the shelf + design overrides (band colour, accent, hero product)
BRANDS = [
    ("fanbeauty", dict(colors=["#1A1A1A", "#177BA0"], hero="seagrape", side=["dragons-blood", "vc-orange-duo"], cn="美黎汎", credit="Yami 亚米 FAN BEAUTY DIARY 商品页官方渲染图")),
    ("kefumei",   dict(colors=["#0088A8", "#1FA6CA"], hero="recombinant-collagen-dressing", cn="可复美", en="KOMFYMED", credit="可复美马来西亚官方商城 komfymed.com.my 等")),
    ("fuerjia",   dict(colors=["#2260EF", "#009361"], hero="white-mask", side=["black-mask", "collagen-iii-dressing"], en="VOOLGA", credit="Yami 亚米 VOOLGA 敷尔佳 商品页官方渲染图")),
    ("yiyezi",    dict()),
    ("mediheal",  dict(colors=["#1D2088", "#204FC2"], hero="nmf-ampoule", cn="美迪惠尔", credit="MEDIHEAL 美国官方商城 mediheal.com")),
    ("mbd",       dict(colors=["#D94B76", "#3C3737"], hero="black-pearl", cn="我的美丽日记", en="MY BEAUTY DIARY", credit="我的美丽日记授权经销商（Living Store、PChome 官方店等）")),
]

def trim(im):
    """crop to content: non-transparent and non-near-white pixels"""
    a = np.asarray(im.convert("RGBA")).astype(np.int16)
    rgb, al = a[..., :3], a[..., 3]
    content = (al > 12) & ~((rgb.min(-1) > 244))
    ys, xs = np.where(content)
    if len(xs) == 0:
        return im
    pad = 6
    x0, x1 = max(0, xs.min() - pad), min(im.width, xs.max() + pad + 1)
    y0, y1 = max(0, ys.min() - pad), min(im.height, ys.max() + pad + 1)
    return im.crop((x0, y0, x1, y1))

def cutout(im):
    """remove a plain white / light-grey studio background by flood fill from the border.
    returns (RGBA image, ok)"""
    rgb = np.asarray(im.convert("RGB")).astype(np.int16)
    mn, mx = rgb.min(-1), rgb.max(-1)
    bgish = (mn > 232) & ((mx - mn) < 14)
    lab, _ = ndimage.label(bgish)
    border = set(np.unique(np.concatenate([lab[0], lab[-1], lab[:, 0], lab[:, -1]]))) - {0}
    if not border:
        return im.convert("RGBA"), False
    bg = np.isin(lab, list(border))
    frac = bg.mean()
    if frac < 0.08 or frac > 0.9:
        return im.convert("RGBA"), False
    # soft edge: distance-based feather 1.5px
    dist = ndimage.distance_transform_edt(~bg)
    alpha = np.clip(dist / 1.5, 0, 1)
    # keep inner holes (bg pixels not touching border are already kept)
    out = np.dstack([rgb.astype(np.uint8), (alpha * 255).astype(np.uint8)])
    return Image.fromarray(out, "RGBA"), True

def fit(im, longest):
    s = longest / max(im.size)
    if s < 1:
        im = im.resize((round(im.width * s), round(im.height * s)), Image.LANCZOS)
    return im

def main():
    if os.path.isdir(OUT):
        shutil.rmtree(OUT)
    os.makedirs(OUT)
    data = []
    for bid, ov in BRANDS:
        d = os.path.join(SRC, bid)
        mf = os.path.join(d, "manifest.json")
        if not os.path.exists(mf):
            print("skip", bid); continue
        m = json.load(open(mf))
        od = os.path.join(OUT, bid); os.makedirs(od)
        prods = []
        for p in m["products"]:
            fp = os.path.join(d, p["file"])
            if not os.path.exists(fp):
                print("  missing", fp); continue
            im = Image.open(fp)
            im.load()
            has_alpha = im.mode in ("RGBA", "LA") or (im.mode == "P" and "transparency" in im.info)
            if has_alpha:
                im = im.convert("RGBA"); cut = True
            else:
                im, cut = im.convert("RGB"), False
            im = trim(im)
            full = fit(im, 1400)
            thumb = fit(im, 360)
            if not cut:
                full = full.convert("RGB"); thumb = thumb.convert("RGB")
            full.save(os.path.join(od, p["slug"] + ".webp"), "WEBP", quality=86, method=4)
            thumb.save(os.path.join(od, p["slug"] + "-t.webp"), "WEBP", quality=82, method=4)
            prods.append(dict(
                slug=p["slug"], cn=p["name_cn"], en=p.get("name_en") or "", eff=p.get("effect_cn") or "",
                pieces=p.get("pieces_per_box"), price=p.get("price_cny"),
                img=f"assets/brands/{bid}/{p['slug']}.webp", thumb=f"assets/brands/{bid}/{p['slug']}-t.webp",
                cut=cut, w=full.width, h=full.height, src=p.get("source_url")))
            print(f"  {bid}/{p['slug']}: {full.size} cut={cut}")
        # logo
        logo = None
        lf = m.get("logo")
        for cand in ([lf] if lf else []) + ["logo.svg", "logo.png", "logo-transparent.png"]:
            if cand and os.path.exists(os.path.join(d, cand)):
                if bid == "kefumei" and os.path.exists(os.path.join(d, "logo-transparent.png")):
                    cand = "logo-transparent.png"
                ext = os.path.splitext(cand)[1]
                if ext == ".svg":
                    shutil.copy(os.path.join(d, cand), os.path.join(od, "logo.svg")); logo = f"assets/brands/{bid}/logo.svg"
                else:
                    li = fit(trim(Image.open(os.path.join(d, cand)).convert("RGBA")), 900)
                    li.save(os.path.join(od, "logo.webp"), "WEBP", quality=90); logo = f"assets/brands/{bid}/logo.webp"
                break
        slugs = [p["slug"] for p in prods]
        hero = slugs.index(ov["hero"]) if ov.get("hero") in slugs else 0
        # put hero + its two side products first-ish for the sleeve; keep catalogue order otherwise
        side = [slugs.index(s) for s in ov.get("side", []) if s in slugs]
        data.append(dict(
            id=bid, cn=ov.get("cn") or m.get("brand_cn"), en=ov.get("en") or m.get("brand_en"),
            tagline=m.get("tagline_cn") or "", colors=ov.get("colors") or (m.get("colors") or ["#444444"])[:2],
            logo=logo, hero=hero, side=side or None, credit=ov.get("credit") or "品牌官方 / 授权零售商商品图", products=prods))
    js = "/* generated by tools/build.py — do not edit by hand */\nwindow.BRANDS = " + json.dumps(data, ensure_ascii=False, indent=1) + ";\n"
    open(os.path.join(ROOT, "data.js"), "w").write(js)
    print("brands:", len(data), "products:", sum(len(b["products"]) for b in data))

if __name__ == "__main__":
    main()
