"""Uji login + RLS di browser sungguhan memakai supabase-js asli.
Server: mock_supabase.mjs (:54321) -> PostgREST (:3999) -> PostgreSQL :5433
"""
import asyncio, subprocess, sys, time, os
from playwright.async_api import async_playwright

PORT = 8099
SITE = f"http://127.0.0.1:{PORT}"
RESULTS = []

def ok(cond, label, extra=""):
    RESULTS.append((bool(cond), label, extra))
    print(("  ✓ " if cond else "  ✗ ") + label + (f"  → {extra}" if extra and not cond else ""))


async def login_and_check(pw, email, password, role):
    browser = await pw.chromium.launch()
    ctx = await browser.new_context(viewport={"width": 1440, "height": 900})
    page = await ctx.new_page()
    errors, console_err = [], []
    page.on("pageerror", lambda e: errors.append(str(e)[:200]))
    page.on("console", lambda m: console_err.append(m.text[:160]) if m.type == "error" else None)

    print(f"\n=== {role.upper()} — {email} ===")
    await page.goto(SITE + "/index.html", wait_until="domcontentloaded")
    await page.wait_for_timeout(2500)

    # layar login muncul?
    has_login = await page.query_selector("#lgEmail") is not None
    ok(has_login, "layar login tampil (sesi belum ada)")
    if not has_login:
        await browser.close()
        return

    await page.fill("#lgEmail", email)
    await page.fill("#lgPass", password)
    await page.click("#lgBtn")
    await page.wait_for_timeout(4000)

    # setelah reload: dashboard terender & tidak ada form login
    still_login = await page.query_selector("#lgEmail") is not None
    ok(not still_login, "berhasil masuk (form login hilang)")
    dash = await page.inner_text("#app")
    ok("Executive Dashboard" in dash or "Dashboard" in dash, "dashboard terender")
    ok(len(errors) == 0, "tidak ada error JavaScript", "; ".join(errors[:2]))

    # sesi supabase tersimpan?
    sess = await page.evaluate("() => { try { const k = Object.keys(localStorage).find(k => k.includes('auth-token')); return k ? JSON.parse(localStorage[k]).user.email : null } catch(e) { return null } }")
    ok(sess == email, f"sesi tersimpan untuk {sess}")

    # ambil data yang benar-benar dilihat aplikasi
    data = await page.evaluate("""() => ({
        projects: (window.DB?.PROJECTS||[]).length,
        projCodes: (window.DB?.PROJECTS||[]).map(p=>p.id),
        employees: (window.DB?.EMPLOYEES||[]).length,
        payroll: (window.DB?.PAYROLL_RUNS||[]).length,
        banks: (window.DB?.CASH?.bankAccounts||[]).length,
        ar: Math.round(window.DB?.CASH?.totalAR||0),
        bank: Math.round(window.DB?.CASH?.bank||0),
        me: window.LSI?.me?.email || null,
        meRole: window.LSI?.me?.role || null,
        lowStock: (window.DB?.MATERIALS||[]).filter(m=>m.stock<m.min).length
    })""")
    print("   data:", data)
    ok(data["me"] == email, "identitas aplikasi = user login")
    ok(data["meRole"] == role, f"peran terbaca: {data['meRole']}", role)

    if role == "direktur":
        ok(data["projects"] == 7, f"7 proyek terlihat ({data['projects']})")
        ok(data["payroll"] >= 1, f"payroll terlihat ({data['payroll']})")
        ok(data["banks"] >= 1, f"rekening terlihat ({data['banks']})")
        ok(data["employees"] == 20, f"20 karyawan ({data['employees']})")
        ok(data["ar"] > 1_000_000_000, f"AR terbaca {data['ar']:,}")
    elif role == "site_manager":
        ok(data["projects"] == 4, f"hanya 4 proyek miliknya ({data['projects']})")
        ok(all(c in ("PRJ-2026-041","PRJ-2026-042","PRJ-2026-044","PRJ-2026-045") for c in data["projCodes"]),
           "proyek yang muncul = proyek penugasannya", str(data["projCodes"]))
        ok(data["payroll"] == 0, "payroll TIDAK terlihat (RLS)")
        ok(data["banks"] == 0, "rekening bank TIDAK terlihat (RLS)")
        # direktori (tanpa gaji) boleh terlihat semua staf, tabel employees tetap terbatas
        emp_direct = await page.evaluate("async () => (await window.LSI.sb.from('employees').select('nip')).data?.length ?? -1")
        ok(emp_direct == 1, f"tabel employees terbatas: {emp_direct} baris (harus 1 = dirinya)")
        ok(data["employees"] == 20, f"direktori tanpa gaji terlihat ({data['employees']})")
    elif role == "hrd":
        ok(data["employees"] == 20, f"20 karyawan ({data['employees']})")
        ok(data["payroll"] >= 1, f"payroll terlihat ({data['payroll']})")
        ok(data["banks"] == 0, "rekening bank TIDAK terlihat (RLS)")

    # navigasi beberapa modul sebagai bukti UI hidup
    for route, label in [("dash", "Dashboard"), ("projects", "Proyek"), ("finance", "Keuangan"), ("warehouse", "Gudang")]:
        try:
            await page.evaluate(f"go('{route}')")
            await page.wait_for_timeout(400)
            body = await page.inner_text("#view")
            bad = "Terjadi kesalahan render" in body
            ok(not bad, f"modul {label} terender tanpa error")
        except Exception as e:
            ok(False, f"modul {label}", str(e)[:100])

    if console_err:
        print("   console error:", console_err[:3])
    await browser.close()


async def main():
    srv = subprocess.Popen([sys.executable, "-m", "http.server", str(PORT)], cwd="/tmp/e2e2",
                           stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    time.sleep(1.5)
    try:
        async with async_playwright() as pw:
            await login_and_check(pw, "purwanto@limasamudra.co.id", "Lsi#2026", "direktur")
            await login_and_check(pw, "bambang@limasamudra.co.id", "Lsi#2026", "site_manager")
            await login_and_check(pw, "hrd@limasamudra.co.id", "Lsi#2026", "hrd")
    finally:
        srv.terminate()
    fails = [r for r in RESULTS if not r[0]]
    print(f"\n================ E2E LOGIN+RLS: {len(RESULTS)-len(fails)} lulus, {len(fails)} gagal ================")
    for f in fails:
        print("  GAGAL:", f[1], "-", f[2])
    return 1 if fails else 0


sys.exit(asyncio.run(main()))
