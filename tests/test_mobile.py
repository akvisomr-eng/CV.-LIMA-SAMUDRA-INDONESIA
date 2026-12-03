import asyncio
from playwright.async_api import async_playwright
PAGES = ["home","lapor","progres","k3","absen","material","qc","permit","sync","dok","profil"]
async def main():
    errs=[]
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={"width":412,"height":900}, device_scale_factor=2)
        pg.on("pageerror", lambda e: errs.append(f"PAGEERROR {e}"))
        pg.on("console", lambda m: errs.append(f"CONSOLE {m.text}") if m.type=="error" else None)
        await pg.goto("file:///home/user/lsi-enterprise/mobile/index.html")
        await pg.wait_for_timeout(600)
        for name in PAGES:
            await pg.evaluate(f"nav('{name}')")
            await pg.wait_for_timeout(320)
            await pg.screenshot(path=f"/tmp/shots/m_{name}.png")
        # test submit report
        await pg.evaluate("nav('lapor')"); await pg.wait_for_timeout(200)
        await pg.fill("#lVol","120"); await pg.fill("#lNote","Coating zone A selesai, cuaca panas")
        await pg.evaluate("submitReport()"); await pg.wait_for_timeout(900)
        t = await pg.inner_text("#app")
        if "Coating Epoxy Primer" not in t and "Laporan" not in t: errs.append("report submit failed")
        await pg.evaluate("nav('home')"); await pg.wait_for_timeout(300)
        await pg.screenshot(path="/tmp/shots/m_home_after.png")
        # k3 submit
        await pg.evaluate("nav('k3')"); await pg.wait_for_timeout(200)
        await pg.fill("#kDesc","Pekerja tanpa harness di scaffold level 3 area replating")
        await pg.evaluate("submitSOR()"); await pg.wait_for_timeout(800)
        await pg.evaluate("nav('progres')"); await pg.wait_for_timeout(300)
        await pg.screenshot(path="/tmp/shots/m_progres2.png")
        await b.close()
    print("MOBILE ERRORS:", len(errs))
    for e in errs: print(" -", e[:300])
asyncio.run(main())
