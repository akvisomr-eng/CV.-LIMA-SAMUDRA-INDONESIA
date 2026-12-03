#!/usr/bin/env python3
"""Bundle LSI Enterprise.
   python3 build.py            -> index.html  (MODE DEMO, satu file, tanpa internet)
   python3 build.py --production -> index.html + web/index.html (MODE SUPABASE)
"""
import pathlib, sys, re

ROOT = pathlib.Path(__file__).parent
src = ROOT / "src"
PROD = "--production" in sys.argv

css = (ROOT / "styles.css").read_text()
js_files = ["data.js", "charts.js", "core.js", "m1.js", "m2.js", "m3.js", "m4.js", "m5.js"]
js = "\n\n".join(f"/* ==== {f} ==== */\n" + (src / f).read_text() for f in js_files)

head_common = """<!DOCTYPE html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>LSI Enterprise Suite — CV. Lima Samudra Indonesia</title>
<meta name="description" content="Sistem Enterprise terintegrasi: CRM, ERP, HRD & Payroll, Warehouse, Project Management untuk CV. Lima Samudra Indonesia">
{extra_head}<style>
{css}
</style>
</head>
<body>
<div id="app"></div>
"""

def write(path, prod):
    if prod:
        vendor = ROOT / "web" / "vendor" / "supabase-js.js"
        lib = "../web/vendor/supabase-js.js" if vendor.exists() else "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2"
        # Catatan: index.html hasil build ini diletakkan di AKAR repo (agar bisa dibuka
        # langsung / GitHub Pages), jadi aset dirujuk lewat ../web/ dan ../mobile/.
        extra = f"""<link rel="manifest" href="../mobile/manifest.json">
<meta name="theme-color" content="#0b3355">
<script src="{lib}"></script>
<script src="../web/config.js"></script>
"""
        script = js + "\n\n/* ==== supabase-adapter.js ==== */\n" + (src / "supabase-adapter.js").read_text()
    else:
        extra = ""
        script = js
    html = head_common.format(extra_head=extra, css=css) + f"<script>\n{script}\n</script>\n</body>\n</html>\n"
    path.write_text(html)
    return len(html.encode()) / 1024

if PROD:
    (ROOT / "web").mkdir(exist_ok=True)
    kb = write(ROOT / "index.html", True)
    print(f"✓ index.html (MODE SUPABASE / aplikasi live) — {kb:.0f} KB")
    print("  aset: ../web/config.js, ../web/vendor/supabase-js.js, ../mobile/manifest.json")
else:
    kb = write(ROOT / "index.html", False)
    print(f"✓ index.html (MODE DEMO) — {kb:.0f} KB")
    print(f"  {len(js_files)} modul js, css {len(css)/1024:.1f} KB")
    print("  untuk versi production: python3 build.py --production")
