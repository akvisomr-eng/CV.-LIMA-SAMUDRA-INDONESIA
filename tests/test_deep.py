"""Deep interaction test: buka banyak modal/drawer, pastikan tabrakan nama tidak ada."""
import asyncio
from playwright.async_api import async_playwright

ROOT = "file:///home/user/lsi-enterprise/"

ACTIONS = [
    # (route, js to execute)
    ("dash", "openDailyBrief()"),
    ("dash", "openNotifs()"),
    ("dash", "openProfile()"),
    ("dash", "openSearch()"),
    ("dash", "gsRun('samudra')"),
    ("crmPipeline", "openLeadDetail('L001')"),
    ("crmPipeline", "openLeadForm()"),
    ("crmCustomers", "openCust360('C001')"),
    ("crmCustomers", "openCustForm()"),
    ("crmActivities", "openActForm()"),
    ("projects", "openProjectDetail('P003')"),
    ("projects", "openProjectForm()"),
    ("projectProgress", "openProgressForm()"),
    ("rabGen", "loadRABTemplate()"),
    ("rabGen", "openAddRABItem()"),
    ("rabGen", "openRABTemplate()"),
    ("rabGen", "printRAB()"),
    ("proposalGen", "openProposalTemplate()"),
    ("proposalGen", "buildProposal()"),
    ("finance", "openJournal()"),
    ("arAp", "openInvoiceForm()"),
    ("expenses", "openExpForm()"),
    ("warehouse", "openMaterialForm()"),
    ("warehouse", "openPRBulk()"),
    ("warehouse", "filterMat('pipe')"),
    ("purchasing", "openPOForm()"),
    ("receiving", "openGRForm()"),
    ("employees", "openEmpForm()"),
    ("employees", "filterEmp('bud')"),
    ("payroll", "runPayroll()"),
    ("payroll", "openSlipGaji('E008')"),
    ("ai", "aiAsk('berapa AR jatuh tempo')"),
    ("ai", "aiAsk('siapa yang lembur minggu ini')"),
    ("ai", "aiAsk('stok material rendah')"),
    ("ai", "aiAsk('proyek overrun')"),
    ("ai", "aiAsk('kondisi kas')"),
    ("ai", "aiAsk('produktivitas sdm')"),
    ("ai", "aiAsk('risiko tinggi')"),
    ("audit", "toast('ok','ok')"),
    ("fleet", "toast('ok')"),
    ("safety", "toast('ok')"),
    ("documents", "toast('ok')"),
    ("settings", "exportCSV('customers')"),
]

async def main():
    errs = []
    async with async_playwright() as p:
        b = await p.chromium.launch()
        pg = await b.new_page(viewport={"width": 1440, "height": 950})
        pg.on("pageerror", lambda e: errs.append(f"PAGEERROR: {e}"))
        pg.on("console", lambda m: errs.append(f"CONSOLE: {m.text}") if m.type == "error" else None)
        await pg.goto(ROOT + "index.html")
        await pg.wait_for_timeout(600)
        for route, js in ACTIONS:
            await pg.evaluate(f"go('{route}')")
            await pg.wait_for_timeout(180)
            try:
                await pg.evaluate(js)
            except Exception as e:
                errs.append(f"EXEC FAIL [{route}] {js}: {str(e)[:160]}")
            await pg.wait_for_timeout(200)
            # close all
            for _ in range(4):
                try:
                    await pg.evaluate("closeModal()")
                except Exception:
                    pass
            await pg.wait_for_timeout(60)
        # check undefined-render artefacts
        for r in ["dash","projects","payroll","warehouse","ai","biAnalytics"]:
            await pg.evaluate(f"go('{r}')")
            await pg.wait_for_timeout(250)
            body = await pg.inner_text("#view")
            for bad in ["undefined", "NaN", "null", "[object Object]"]:
                if bad in body:
                    idx = body.find(bad)
                    errs.append(f"ARTEFACT[{r}] '{bad}' → …{body[max(0,idx-70):idx+40]}…")
        await b.close()
    print("DEEP ERRORS:", len(errs))
    for e in errs:
        print(" -", e[:400])

asyncio.run(main())
