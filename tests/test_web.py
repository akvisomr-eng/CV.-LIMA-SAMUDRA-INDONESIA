import asyncio, sys, pathlib
from playwright.async_api import async_playwright

ROOT = pathlib.Path("/home/user/lsi-enterprise")
ROUTES = ["dash", "crmPipeline", "crmCustomers", "crmActivities", "crmForecast",
          "projects", "projectProgress", "projectTimeline", "rabGen", "proposalGen",
          "variationOrder", "riskRegister", "finance", "arAp", "cashflow", "budgetControl",
          "expenses", "warehouse", "purchasing", "receiving", "stockOpname",
          "employees", "attendance", "payroll", "leave", "recruitment",
          "safety", "documents", "fleet", "ai", "biAnalytics", "audit", "mobilePreview", "settings"]

async def main():
    errors = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={"width": 1440, "height": 950})
        pg.on("console", lambda m: errors.append(f"CONSOLE {m.type}: {m.text}") if m.type == "error" else None)
        pg.on("pageerror", lambda e: errors.append(f"PAGEERROR: {e}"))
        await pg.goto(f"file://{ROOT}/index.html")
        await pg.wait_for_timeout(700)
        for r in ROUTES:
            await pg.evaluate(f"go('{r}')")
            await pg.wait_for_timeout(260)
            body = await pg.inner_text("#view")
            if "Terjadi kesalahan render" in body:
                snippet = body[:400].replace("\n", " ")
                errors.append(f"RENDER {r}: {snippet}")
            if len(body) < 120:
                errors.append(f"SHORT {r}: {body[:120]!r}")
            await pg.screenshot(path=f"/tmp/shots/{r}.png", full_page=False)
        # interactive checks
        await pg.evaluate("go('rabGen')")
        await pg.wait_for_timeout(200)
        await pg.evaluate("loadRABTemplate()")
        await pg.wait_for_timeout(300)
        t = await pg.inner_text("#view")
        if "Tidak ada data" in t or "Item RAB" not in t:
            errors.append("RAB template load failed")
        await pg.evaluate("go('ai')")
        await pg.wait_for_timeout(200)
        await pg.evaluate("aiAsk('berapa margin proyek yang rendah')")
        await pg.wait_for_timeout(800)
        await pg.evaluate("go('proposalGen')")
        await pg.wait_for_timeout(200)
        await pg.evaluate("buildProposal()")
        await pg.wait_for_timeout(400)
        await pg.screenshot(path="/tmp/shots/_proposal_modal.png")
        await pg.evaluate("closeModal()")
        await pg.evaluate("openProjectDetail('P001')")
        await pg.wait_for_timeout(300)
        await pg.screenshot(path="/tmp/shots/_project_drawer.png")
        await pg.evaluate("closeModal()")
        await pg.evaluate("go('mobilePreview')")
        await pg.wait_for_timeout(300)
        await pg.screenshot(path="/tmp/shots/_mobile.png", full_page=True)
        await b.close()
    print("ERRORS:", len(errors))
    for e in errors:
        print(" -", e[:500])

try:
    asyncio.run(main())
except Exception as ex:
    print("TEST ABORTED:", ex)
