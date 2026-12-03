/* ================= MODULE: DASHBOARD ================= */
navGroup("Ringkasan");

route("dash", {
  label: "Executive Dashboard", group: "Ringkasan", icon: "◈",
  render() {
    const C = DB.CASH, S = DB.SAFETY_STATS;
    const activeProj = DB.PROJECTS.filter(p => p.status === "Berjalan");
    const totalContract = activeProj.reduce((a, p) => a + p.contract, 0);
    const totalSpent = activeProj.reduce((a, p) => a + p.spent, 0);
    const totalBudget = activeProj.reduce((a, p) => a + p.budget, 0);
    const marginRisk = DB.marginAtRisk();
    const lowStock = DB.lowStock();
    const overdue = DB.INVOICES.filter(i => i.status === "Jatuh Tempo");
    const openIssues = DB.PROJECTS.flatMap(p => p.issues).filter(i => i.status === "Terbuka");
    const pipelineValue = DB.LEADS.reduce((a, l) => a + l.value * (l.prob / 100), 0);

    const revSeries = C.monthly.map(m => m.rev);
    const costSeries = C.monthly.map(m => m.cost);

    return `
    ${pageHead("Executive Dashboard", `Ringkasan seluruh unit bisnis · ${DB.COMPANY.name}`, `
      <button class="btn" onclick="go('biAnalytics')">📊 Analitik Lengkap</button>
      <button class="btn primary" onclick="openDailyBrief()">✉ Daily Brief</button>`)}

    <div class="hero-strip">
      <h2>Selamat pagi, Pak Purwanto 👋</h2>
      <p>${activeProj.length} proyek berjalan senilai <b style="color:#fff">${fmt.rupiah(totalContract, false)}</b> · 
      ${marginRisk.length} proyek perlu perhatian margin · ${lowStock.length} material di bawah minimum · 
      ${DB.SAFETY_STATS.daysSince} hari tanpa kecelakaan kerja.</p>
      <div class="hero-kpis">
        <div><div class="k">Proyek Aktif</div><div class="v">${activeProj.length}</div></div>
        <div><div class="k">Nilai Kontrak</div><div class="v">${fmt.rupiah(totalContract, false)}</div></div>
        <div><div class="k">Pipeline (weighted)</div><div class="v">${fmt.rupiah(pipelineValue, false)}</div></div>
        <div><div class="k">Kas & Bank</div><div class="v">${fmt.rupiah(C.cashOnHand + C.bank, false)}</div></div>
        <div><div class="k">AR Outstanding</div><div class="v">${fmt.rupiah(C.totalAR, false)}</div></div>
      </div>
    </div>

    <div class="grid g4" style="margin-bottom:14px">
      ${kpi({ label: "Pendapatan Bulan Ini", icon: "💰", value: fmt.rupiah(C.mtdRevenue, true), trend: { type: "up", text: "+8,4%" }, sub: "Desember berjalan (parsial)" })}
      ${kpi({ label: "Laba Kotor", icon: "📈", value: fmt.rupiah(C.mtdRevenue - C.mtdCost, true), cls: "ok-t", trend: { type: "up", text: fmt.pct((C.mtdRevenue - C.mtdCost) / C.mtdRevenue * 100) }, sub: "Gross margin" })}
      ${kpi({ label: "Progres Rata-rata", icon: "🏗", value: fmt.pct(activeProj.reduce((a, p) => a + p.progress, 0) / activeProj.length, 0), trend: { type: "flat", text: "on track" }, sub: `${activeProj.length} proyek berjalan` })}
      ${kpi({ label: "Hari Tanpa LTI", icon: "🦺", value: S.daysSince + " hari", cls: "ok-t", trend: { type: "up", text: S.ppeCompliance + "% APD" }, sub: S.manHours.toLocaleString("id-ID") + " manhours" })}
    </div>

    <div class="grid g-3-2" style="margin-bottom:14px">
      ${card({
      title: "Tren Pendapatan vs Biaya", sub: "7 bulan terakhir (Rp juta)",
      right: `<div class="seg"><button class="active">6M</button><button onclick="toast('Filter periode 12 bulan tersedia di modul BI')">12M</button></div>`,
      body: `${CH.area([{ data: revSeries, color: "#0f766e" }, { data: costSeries, color: "#f0a71b" }], C.monthly.map(m => m.m), { h: 200 })}
        <div class="flex gap14 mt10" style="justify-content:center;font-size:11.4px">
          <span class="flex center gap6"><i style="width:9px;height:9px;border-radius:2px;background:#0f766e;display:inline-block"></i>Pendapatan</span>
          <span class="flex center gap6"><i style="width:9px;height:9px;border-radius:2px;background:#f0a71b;display:inline-block"></i>Biaya Pokok</span>
        </div>`
    })}
      ${card({
      title: "Kesehatan Portofolio Proyek", sub: "Berdasarkan progres & serapan biaya",
      body: `<div class="donut-wrap">
          ${CH.donut([
        { v: activeProj.filter(p => p.spent / p.budget <= p.progress / 100 + .05).length, c: "#16a34a" },
        { v: activeProj.filter(p => p.spent / p.budget > p.progress / 100 + .05 && p.spent / p.budget <= p.progress / 100 + .12).length, c: "#f0a71b" },
        { v: activeProj.filter(p => p.spent / p.budget > p.progress / 100 + .12).length, c: "#dc2626" }
      ], 116, 14, "proyek", activeProj.length)}
          <div class="legend" style="flex:1">
            <div><i style="background:#16a34a"></i>Sehat <b>${activeProj.filter(p => p.spent / p.budget <= p.progress / 100 + .05).length}</b></div>
            <div><i style="background:#f0a71b"></i>Waspada <b>${activeProj.filter(p => p.spent / p.budget > p.progress / 100 + .05 && p.spent / p.budget <= p.progress / 100 + .12).length}</b></div>
            <div><i style="background:#dc2626"></i>Kritis <b>${activeProj.filter(p => p.spent / p.budget > p.progress / 100 + .12).length}</b></div>
            <div style="border-top:1px solid var(--line);padding-top:6px;margin-top:2px"><i style="background:#94a3b8"></i>Serapan Biaya <b>${fmt.pct(totalSpent / totalBudget * 100, 0)}</b></div>
            <div><i style="background:#0f766e"></i>Progres Fisik <b>${fmt.pct(activeProj.reduce((a, p) => a + p.progress, 0) / activeProj.length, 0)}</b></div>
          </div>
        </div>
        <div class="divider"></div>
        <div class="small-caps mb0" style="margin-bottom:6px">Proyek perlu perhatian</div>
        ${marginRisk.length ? marginRisk.map(p => `<div class="list-row" style="padding:7px 0;cursor:pointer" onclick="openProjectDetail('${p.id}')">
          <div class="dot-ic" style="background:var(--warn-bg)">!</div>
          <div style="flex:1;min-width:0"><div class="strong f11" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(p.name)}</div>
          <div class="sub">Margin ${fmt.pct(DB.projectMargin(p))}</div></div>${chip("Review", "warn")}
        </div>`).join("") : `<div class="sub">Semua proyek dalam batas margin sehat ✓</div>`}`
    })}
    </div>

    <div class="grid g2" style="margin-bottom:14px">
      ${card({
      title: "Proyek Berjalan", sub: `${activeProj.length} proyek · total kontrak ${fmt.rupiah(totalContract, false)}`,
      right: `<button class="btn sm" onclick="go('projects')">Lihat semua →</button>`, pad: false,
      body: table([
        { label: "Proyek", render: p => avCell(p.name.length > 34 ? p.name.slice(0, 34) + "…" : p.name, p.code + " · " + DB.cust(p.customer).name.slice(0, 22)) },
        { label: "Progres", render: p => pbarRow(p.progress) },
        { label: "Nilai", cls: "r", render: p => `<span class="mono strong">${fmt.rupiah(p.contract, true)}</span>` },
        { label: "Status", cls: "c", render: p => statusChip(p.status) }
      ], activeProj.map(p => Object.assign({}, p, { __click: 1 })).slice(0, 6))
    })}
      ${card({
      title: "Stok Kritis & Perlu Reorder", sub: `${lowStock.length} item di bawah minimum`, pad: false,
      right: `<button class="btn sm gold" onclick="openPRBulk()">+ Buat PR Massal</button>`,
      body: table([
        { label: "Material", render: m => `<div class="strong f11">${esc(m.name)}</div><div class="sub">${m.sku} · ${DB.wh(m.wh).name}</div>` },
        { label: "Stok", cls: "r", render: m => `<span class="mono danger-t b7">${m.stock}</span> <span class="sub">/ ${m.min}</span>` },
        { label: "Reorder", render: m => `<span class="mono f11">${m.max - m.stock} ${m.unit}</span>` }
      ], lowStock.slice(0, 6))
    })}
    </div>

    <div class="grid g-2-1">
      <div class="grid" style="gap:14px">
        ${card({
      title: "Agenda & Tenggat Hari Ini", sub: "Kalender operasional",
      body: DB.AGENDA.sort((a, b) => a.date.localeCompare(b.date)).map(a => `
          <div class="list-row"><div class="dot-ic" style="background:var(--info-bg);font-size:10px;font-weight:800">${a.time}</div>
          <div style="flex:1"><div class="strong f12">${esc(a.title)}</div><div class="sub">${fmt.fmtDate(a.date)} · ${DB.emp(a.who).name}</div></div>${chip(a.type, "gray")}</div>`).join("")
    })}
        ${card({
      title: "Isu & Temuan Terbuka", sub: "Perlu tindak lanjut",
      body: [...openIssues.map(i => ({ t: i.title, s: "Proyek · " + i.sev, c: i.sev === "High" ? "danger" : "warn" })),
      ...DB.SAFETY_OBS.filter(s => s.status !== "Selesai" && s.status !== "Closed").map(s => ({ t: s.desc.slice(0, 60), s: "K3 · " + s.site, c: "danger" }))]
        .slice(0, 6).map(i => `<div class="list-row"><div class="dot-ic" style="background:var(--danger-bg)">⚠</div>
          <div style="flex:1;min-width:0"><div class="strong f12">${esc(i.t)}</div><div class="sub">${esc(i.s)}</div></div>${chip(i.c === "danger" ? "High" : "Medium", i.c)}</div>`).join("")
    })}
      </div>
      <div class="grid" style="gap:14px">
        ${card({
      title: "AR Jatuh Tempo", sub: "Tagihan perlu ditagih",
      body: overdue.length ? overdue.map(i => `<div class="list-row">
            <div class="dot-ic" style="background:var(--danger-bg)">Rp</div>
            <div style="flex:1;min-width:0"><div class="strong f11">${esc(DB.cust(i.customer).name.slice(0, 24))}</div>
              <div class="sub">${i.id} · ${fmt.fmtDate(i.due)}</div></div>
            <div class="tr"><div class="mono b7 f11">${fmt.rupiah(i.value, true)}</div>${chip("Late", "danger")}</div></div>`).join("")
        : `<div class="empty"><div class="ic">✓</div>Tidak ada AR jatuh tempo</div>`
    })}
        ${card({
      title: "Bobot Milestone Terdekat", sub: "7 hari ke depan",
      body: DB.PROJECTS.flatMap(p => (p.milestones || []).filter(m => !m.done).map(m => ({ p, m })))
        .sort((a, b) => a.m.due.localeCompare(b.m.due)).slice(0, 4).map(({ p, m }) => `
            <div class="list-row"><div class="dot-ic" style="background:#eef2f7;font-size:10px;font-weight:800">${m.weight}%</div>
            <div style="flex:1;min-width:0"><div class="strong f11">${esc(m.name)}</div><div class="sub">${p.code} · ${fmt.fmtDate(m.due)}</div></div>
            ${chip("Soon", "warn")}</div>`).join("")
    })}
      </div>
    </div>`;
  }
});

function openDailyBrief() {
  const C = DB.CASH;
  const activeProj = DB.PROJECTS.filter(p => p.status === "Berjalan");
  openModal({
    title: "Daily Executive Brief", sub: "Ringkasan otomatis · " + fmt.fmtDate(fmt.iso(new Date())), size: "wide",
    body: `<div class="doc" style="padding:0">
      ${docHead()}
      <h2>1. Ringkasan Kinerja</h2>
      <p>Perusahaan mengelola <b>${activeProj.length} proyek aktif</b> dengan total nilai kontrak <b>${fmt.rupiah(activeProj.reduce((a, p) => a + p.contract, 0))}</b>. 
      Progres fisik rata-rata <b>${fmt.pct(activeProj.reduce((a, p) => a + p.progress, 0) / activeProj.length, 0)}</b> dengan serapan biaya 
      <b>${fmt.pct(activeProj.reduce((a, p) => a + p.spent, 0) / activeProj.reduce((a, p) => a + p.budget, 0) * 100, 0)}</b>.</p>
      <h2>2. Perlu Keputusan Anda</h2>
      <ul style="padding-left:18px;font-size:11.5px">
        <li>Approve 2 PO menunggu (PO-0897 Rp 28,5 Jt, PO-0898 Rp 9,6 Jt)</li>
        <li>Approve 5 pengajuan cuti HRD</li>
        <li>Review margin <b>${DB.marginAtRisk().length} proyek</b> di bawah 15%</li>
        <li>Follow up AR jatuh tempo <b>${fmt.rupiah(DB.INVOICES.filter(i => i.status === "Jatuh Tempo").reduce((a, i) => a + i.value, 0))}</b></li>
      </ul>
      <h2>3. Risiko Tertinggi</h2>
      ${DB.RISKS.filter(r => r.level === "Tinggi").slice(0, 3).map(r => `<div style="font-size:11.5px;margin-bottom:5px">• <b>${esc(r.category)}</b> — ${esc(r.desc)} <span style="color:#b45309">(skor ${r.score})</span></div>`).join("")}
      <h2>4. K3</h2>
      <p>${DB.SAFETY_STATS.daysSince} hari tanpa Lost Time Injury · ${DB.SAFETY_STATS.manHours.toLocaleString("id-ID")} manhours · 
      kepatuhan APD ${DB.SAFETY_STATS.ppeCompliance}% · ${DB.SAFETY_OBS.filter(s => s.severity === "High").length} temuan high severity.</p>
      <div class="doc-sig"><div>Dibuat oleh<div class="line">Sistem LSI Enterprise</div></div><div>Disetujui<div class="line">Purwanto — Direktur Utama</div></div></div>
    </div>`,
    footer: `<button class="btn" onclick="closeModal()">Tutup</button><button class="btn primary" onclick="window.print()">🖨 Cetak / PDF</button>`
  });
}

/* ================= MODULE: CRM ================= */
navGroup("CRM");

route("crmPipeline", {
  label: "Pipeline & Peluang", group: "CRM", icon: "◔",
  render() {
    const stages = ["Lead Baru", "Kualifikasi", "Penawaran", "Negosiasi", "Menang"];
    const total = DB.LEADS.reduce((a, l) => a + l.value, 0);
    const weighted = DB.LEADS.reduce((a, l) => a + l.value * l.prob / 100, 0);
    const won = DB.LEADS.filter(l => l.stage === "Menang");
    const convRate = 38.5;

    return `
    ${pageHead("Pipeline & Peluang Penjualan", "Kelola prospek jasa perkapalan dari lead sampai kontrak", `
      <button class="btn" onclick="go('crmActivities')">📅 Aktivitas</button>
      <button class="btn primary" onclick="openLeadForm()">+ Peluang Baru</button>`)}
    <div class="grid g4" style="margin-bottom:14px">
      ${kpi({ label: "Total Pipeline", value: fmt.rupiah(total, true), sub: DB.LEADS.length + " peluang aktif", icon: "◔" })}
      ${kpi({ label: "Weighted Value", value: fmt.rupiah(weighted, true), cls: "ok-t", sub: "Peluang × probabilitas", icon: "⚖" })}
      ${kpi({ label: "Conversion Rate", value: fmt.pct(convRate), sub: "Lead → Kontrak (YTD)", icon: "◎" })}
      ${kpi({ label: "Rata-rata Nilai Deal", value: fmt.rupiah(total / DB.LEADS.length, true), sub: "8 peluang berjalan", icon: "⌀" })}
    </div>

    <div class="card" style="margin-bottom:14px">
      <div class="card-head"><div><h3>Kanban Pipeline</h3><div class="sub">Drag kartu untuk memindahkan tahap (klik untuk detail)</div></div>
        <div class="right"><div class="seg"><button class="active">Kanban</button><button onclick="go('crmForecast')">Forecast</button></div></div></div>
      <div class="card-pad" style="overflow-x:auto">
        <div class="kanban">
          ${stages.map(st => {
      const items = DB.LEADS.filter(l => l.stage === st);
      const val = items.reduce((a, l) => a + l.value, 0);
      return `<div class="kcol">
              <div class="kcol-head"><span style="width:7px;height:7px;border-radius:50%;background:${st === "Menang" ? "#16a34a" : st === "Negosiasi" ? "#f0a71b" : "#2563eb"}"></span>${st}
                <span class="cnt">${items.length}</span></div>
              <div class="sub" style="padding:0 4px 4px">${fmt.rupiah(val, true)}</div>
              ${items.map(l => `<div class="kcard" onclick="openLeadDetail('${l.id}')" style="border-left-color:${l.prob > 60 ? "#16a34a" : l.prob > 35 ? "#f0a71b" : "#94a3b8"}">
                <div class="f11 b7" style="line-height:1.35">${esc(l.company)}</div>
                <div class="sub" style="margin:3px 0 6px">${esc(l.service.slice(0, 46))}</div>
                <div class="flex between center"><span class="mono f11 b7">${fmt.rupiah(l.value, true)}</span>${chip(l.prob + "%", l.prob > 60 ? "ok" : l.prob > 35 ? "warn" : "gray")}</div>
                <div class="bar thin mt6"><i style="width:${l.prob}%;background:${l.prob > 60 ? "#16a34a" : l.prob > 35 ? "#f0a71b" : "#94a3b8"}"></i></div>
                <div class="flex between mt6 sub"><span>${esc(l.source)}</span><span>${fmt.fmtDate(l.next)}</span></div>
              </div>`).join("") || `<div class="sub" style="padding:14px 4px;text-align:center;opacity:.6">Kosong</div>`}
            </div>`;
    }).join("")}
        </div>
      </div>
    </div>

    <div class="grid g-2-1">
      ${card({
      title: "Daftar Peluang", sub: "Semua peluang aktif", pad: false,
      body: table([
        { label: "Kode", render: l => `<span class="mono f11">${l.code}</span>` },
        { label: "Perusahaan", render: l => `<div class="strong f12">${esc(l.company)}</div><div class="sub">${esc(l.pic)} · ${esc(l.service.slice(0, 40))}</div>` },
        { label: "Nilai", cls: "r", render: l => `<span class="mono b7">${fmt.rupiah(l.value, true)}</span>` },
        { label: "Tahap", cls: "c", render: l => statusChip(l.stage) },
        { label: "Prob", cls: "c", render: l => pbarRow(l.prob) },
        { label: "Follow-up", render: l => `<span class="f11">${fmt.fmtDate(l.next)}</span><div class="sub">${DB.emp(l.owner).name.split(" ")[0]}</div>` }
      ], DB.LEADS.map(l => Object.assign({}, l, { __click: `openLeadDetail('${l.id}')` })))
    })}
      ${card({
      title: "Sumber Lead", sub: "Analisis kanal akuisisi",
      body: `<div class="donut-wrap" style="justify-content:center">${CH.donut(
        ["Referensi", "Tender", "Web", "Pameran", "Instagram"].map((s, i) => ({ v: DB.LEADS.filter(l => l.source === s).length, c: CH.pal[i] })), 110, 13, "lead", DB.LEADS.length
      )}<div class="legend">${["Referensi", "Tender", "Web", "Pameran", "Instagram"].map((s, i) =>
        `<div><i style="background:${CH.pal[i]}"></i>${s}<b>${DB.LEADS.filter(l => l.source === s).length}</b></div>`).join("")}</div></div>
        <div class="divider"></div>
        <div class="small-caps">Win Probability</div>
        <div class="mt6">${pbarRow(convRate, "gold")}</div>
        <div class="sub mt6">Target konversi tahun ini 45%</div>`
    })}
    </div>`;
  }
});

function openLeadDetail(id) {
  const l = DB.LEADS.find(x => x.id === id);
  if (!l) return;
  openDrawer({
    title: l.company, body: `
      <div class="flex between center" style="margin-bottom:14px">
        <div><div class="small-caps">${l.code}</div><div class="f16 b8 mt6">${fmt.rupiah(l.value)}</div></div>
        <div>${statusChip(l.stage)}</div>
      </div>
      <div class="grid g2" style="gap:10px">
        <div><div class="small-caps">Kontak</div><div class="f12 strong">${esc(l.pic)}</div></div>
        <div><div class="small-caps">Sumber</div><div class="f12 strong">${esc(l.source)}</div></div>
        <div><div class="small-caps">Probabilitas</div><div class="f12 strong">${l.prob}%</div></div>
        <div><div class="small-caps">Follow-up</div><div class="f12 strong">${fmt.fmtDate(l.next)}</div></div>
        <div><div class="small-caps">PIC</div><div class="f12 strong">${DB.emp(l.owner).name}</div></div>
        <div><div class="small-caps">Weighted</div><div class="f12 strong ok-t">${fmt.rupiah(l.value * l.prob / 100)}</div></div>
      </div>
      <div class="divider"></div>
      <div class="small-caps">Ruang Lingkup Permintaan</div>
      <p class="f12 mt6">${esc(l.service)}</p>
      <div class="small-caps mt14">Catatan Sales</div>
      <p class="f12 mt6">${esc(l.note)}</p>
      <div class="divider"></div>
      <div class="small-caps">Aktivitas Terkait</div>
      ${DB.ACTIVITIES.filter(a => a.customer && DB.cust(a.customer).name === l.company || a.subject.toLowerCase().includes(l.company.split(" ")[0].toLowerCase())).slice(0, 3).map(a => `
        <div class="list-row"><div class="dot-ic" style="background:#eef2f7">${a.type === "Call" ? "☎" : a.type === "Meeting" ? "👥" : "📍"}</div>
        <div style="flex:1"><div class="strong f11">${esc(a.subject)}</div><div class="sub">${fmt.fmtDate(a.date)}</div></div>${statusChip(a.status)}</div>`).join("") || `<div class="sub mt10">Belum ada aktivitas</div>`}
      <div class="divider"></div>
      <div class="small-caps">Estimasi Kebutuhan Material (Auto-BOM)</div>
      <div class="tag mt6" style="display:inline-block">Plate 10mm · 24 lembar</div>
      <div class="tag mt6" style="display:inline-block">Epoxy Primer · 18 pail</div>
      <div class="tag mt6" style="display:inline-block">Abrasive G25 · 120 sak</div>
      <div class="hint mt10">Estimasi dihitung dari template pekerjaan & benchmark proyek sejenis.</div>`,
    footer: `<button class="btn" onclick="closeModal()">Tutup</button>
      <button class="btn" onclick="toast('Reminder follow-up dibuat','ok');closeModal()">⏰ Follow-up</button>
      <button class="btn gold" onclick="closeModal();go('proposalGen')">📄 Buat Proposal</button>
      <button class="btn primary" onclick="toast('Peluang dipindahkan ke Negosiasi','ok');closeModal()">→ Negosiasi</button>`
  });
}
function openLeadForm() {
  openModal({
    title: "Peluang Baru", sub: "Catat prospek jasa perkapalan",
    body: `<div class="field"><label>Perusahaan <span class="req">*</span></label><input type="text" placeholder="PT. …"></div>
      <div class="grid g2" style="gap:12px">
        <div class="field"><label>Kontak PIC</label><input type="text" placeholder="Nama PIC"></div>
        <div class="field"><label>Telepon</label><input type="text" placeholder="08xx"></div>
      </div>
      <div class="grid g2" style="gap:12px">
        <div class="field"><label>Jenis Layanan</label><select>
          <option>Docking Repair</option><option>Overhaul Engine</option><option>Blasting & Painting</option><option>Replating & Piping</option>
          <option>Cleaning Tank</option><option>Valve Installation</option><option>General Contractor</option><option>Trading</option></select></div>
        <div class="field"><label>Estimasi Nilai (Rp)</label><input type="number" placeholder="0"></div>
      </div>
      <div class="grid g2" style="gap:12px">
        <div class="field"><label>Sumber Lead</label><select><option>Referensi</option><option>Tender</option><option>Web</option><option>Pameran</option><option>Instagram</option><option>Kunjungan</option></select></div>
        <div class="field"><label>Probabilitas (%)</label><input type="number" value="30"></div>
      </div>
      <div class="field"><label>Catatan</label><textarea placeholder="Kebutuhan teknis, deadline, kompetitor…"></textarea></div>
      <div class="hint">💡 AI akan otomatis menyarankan estimasi material (auto-BOM) setelah peluang disimpan.</div>`,
    footer: `<button class="btn" onclick="closeModal()">Batal</button><button class="btn primary" onclick="toast('Peluang baru ditambahkan ke pipeline','ok');closeModal()">Simpan Peluang</button>`
  });
}

route("crmCustomers", {
  label: "Pelanggan (360°)", group: "CRM", icon: "◉",
  render() {
    const list = DB.CUSTOMERS;
    const totalAR = list.reduce((a, c) => a + c.outstanding, 0);
    return `
    ${pageHead("Pelanggan — Customer 360°", "Database pelanggan galangan, pemilik kapal & offshore dengan analisis kredit", `
      <button class="btn" onclick="exportCSV('customers')">⬇ Export CSV</button>
      <button class="btn primary" onclick="openCustForm()">+ Pelanggan Baru</button>`)}
    <div class="grid g4" style="margin-bottom:14px">
      ${kpi({ label: "Total Pelanggan", value: list.length, sub: `${list.filter(c => c.segment === "Key Account").length} key account`, icon: "◉" })}
      ${kpi({ label: "Total Outstanding", value: fmt.rupiah(totalAR, true), cls: "warn-t", sub: "AR berjalan semua pelanggan", icon: "Rp" })}
      ${kpi({ label: "Rata-rata Kredit Limit", value: fmt.rupiah(list.reduce((a, c) => a + c.limit, 0) / list.length, true), sub: "Total " + fmt.rupiah(list.reduce((a, c) => a + c.limit, 0), true), icon: "◫" })}
      ${kpi({ label: "Utilisasi Kredit", value: fmt.pct(totalAR / list.reduce((a, c) => a + c.limit, 0) * 100), cls: "ok-t", sub: "Sehat (<70%)", icon: "◎" })}
    </div>
    ${card({
      title: "Database Pelanggan", sub: "Klik baris untuk melihat Customer 360°", pad: false,
      right: `<div class="seg"><button class="active">Semua</button><button onclick="toast('Filter Key Account aktif')">Key Account</button><button onclick="toast('Filter Growth aktif')">Growth</button></div>`,
      body: table([
        { label: "Pelanggan", render: c => avCell(c.name, c.code + " · " + c.city) },
        { label: "Segmen", render: c => chip(c.segment, c.segment === "Key Account" ? "gold" : c.segment === "Growth" ? "teal" : "gray") },
        { label: "PIC", render: c => `<div class="f12">${esc(c.pic)}</div><div class="sub">${esc(c.phone)}</div>` },
        { label: "Rating", cls: "c", render: c => `<span class="f12">${"★".repeat(c.rating)}<span style="color:#cbd5e1">${"★".repeat(5 - c.rating)}</span></span>` },
        { label: "Limit Kredit", cls: "r", render: c => `<span class="mono f11">${fmt.rupiah(c.limit, true)}</span>` },
        { label: "Outstanding", cls: "r", render: c => `<span class="mono b7 ${c.outstanding / c.limit > .6 ? "danger-t" : ""}">${fmt.rupiah(c.outstanding, true)}</span>
            <div style="width:70px;margin-left:auto;margin-top:3px">${bar(c.outstanding / c.limit * 100, c.outstanding / c.limit > .6 ? "danger" : "")}</div>` },
        { label: "Termin", cls: "c", render: c => `<span class="tag">${c.credit}</span>` },
        { label: "Order Terakhir", render: c => `<span class="f11">${fmt.fmtDate(c.lastOrder)}</span>` }
      ], list.map(c => Object.assign({}, c, { __click: `openCust360('${c.id}')` })))
    })}`;
  }
});

function openCust360(id) {
  const c = DB.CUSTOMERS.find(x => x.id === id);
  const projs = DB.PROJECTS.filter(p => p.customer === id);
  const invs = DB.INVOICES.filter(i => i.customer === id);
  const totalRev = projs.reduce((a, p) => a + p.contract, 0);
  openDrawer({
    title: c.name, body: `
      <div class="flex gap10 center" style="margin-bottom:14px">
        ${av(c.name, "av-xl")}
        <div style="flex:1"><div class="f14 b8">${esc(c.name)}</div><div class="sub">${c.code} · ${c.city} · sejak ${fmt.fmtDate(c.since)}</div></div>
        ${chip(c.segment, "gold")}
      </div>
      <div class="grid g3" style="gap:10px">
        <div class="kpi" style="padding:11px"><div class="lbl">Total Kontrak</div><div class="val" style="font-size:15px">${fmt.rupiah(totalRev, true)}</div></div>
        <div class="kpi" style="padding:11px"><div class="lbl">Outstanding</div><div class="val" style="font-size:15px;color:var(--warn)">${fmt.rupiah(c.outstanding, true)}</div></div>
        <div class="kpi" style="padding:11px"><div class="lbl">Proyek</div><div class="val" style="font-size:15px">${projs.length}</div></div>
      </div>
      <div class="section-title">Informasi & Legalitas</div>
      <div class="grid g2" style="gap:10px">
        <div><div class="small-caps">PIC</div><div class="f12 strong">${esc(c.pic)}</div></div>
        <div><div class="small-caps">Telepon</div><div class="f12 strong">${esc(c.phone)}</div></div>
        <div><div class="small-caps">Email</div><div class="f12">${esc(c.email)}</div></div>
        <div><div class="small-caps">NPWP</div><div class="f12">${esc(c.npwp)}</div></div>
      </div>
      <div class="section-title">Credit Health Check</div>
      <div class="flex between f12"><span>Utilisasi kredit</span><b>${fmt.pct(c.outstanding / c.limit * 100, 0)}</b></div>
      <div class="mt6">${bar(c.outstanding / c.limit * 100, c.outstanding / c.limit > .6 ? "danger" : "gold")}</div>
      <div class="hint mt6">Limit ${fmt.rupiah(c.limit)} · Termin ${c.credit} · Rating ${c.rating}/5</div>
      <div class="section-title">Riwayat Proyek</div>
      ${projs.map(p => `<div class="list-row"><div class="dot-ic" style="background:var(--info-bg)">🏗</div>
        <div style="flex:1;min-width:0"><div class="strong f11">${esc(p.name)}</div><div class="sub">${p.code} · ${fmt.rupiah(p.contract, true)}</div></div>
        <div style="width:64px">${pbarRow(p.progress)}</div></div>`).join("") || `<div class="sub">Belum ada proyek</div>`}
      <div class="section-title">Riwayat Tagihan</div>
      ${invs.map(i => `<div class="list-row"><div class="dot-ic" style="background:#eef2f7">Rp</div>
        <div style="flex:1"><div class="strong f11">${i.id}</div><div class="sub">${fmt.fmtDate(i.date)} · ${i.term}</div></div>
        <div class="tr"><div class="mono b7 f11">${fmt.rupiah(i.value, true)}</div>${statusChip(i.status)}</div></div>`).join("") || `<div class="sub">Belum ada tagihan</div>`}
      <div class="section-title">Catatan Internal</div>
      <div class="card" style="padding:11px;background:#fffbeb;border-color:#fde68a">
        <div class="f11">Owner minta laporan progres foto harian via WhatsApp. Pembayaran selalu tepat waktu untuk termin 1 & 2. 
        Perlu perhatian pada kelengkapan dokumen BA agar tidak menunda pembayaran.</div>
      </div>`,
    footer: `<button class="btn" onclick="closeModal()">Tutup</button>
      <button class="btn" onclick="toast('Membuka WhatsApp…')">💬 WhatsApp</button>
      <button class="btn primary" onclick="closeModal();go('projects')">Lihat Proyek</button>`
  });
}
function openCustForm() {
  openModal({
    title: "Pelanggan Baru", sub: "Daftarkan pelanggan / mitra",
    body: `<div class="field"><label>Nama Perusahaan <span class="req">*</span></label><input type="text"></div>
      <div class="grid g2" style="gap:12px">
        <div class="field"><label>Tipe</label><select><option>Shipyard</option><option>Shipping</option><option>Offshore</option><option>Trading</option><option>Others</option></select></div>
        <div class="field"><label>Kota</label><input type="text"></div>
      </div>
      <div class="grid g2" style="gap:12px">
        <div class="field"><label>PIC</label><input type="text"></div><div class="field"><label>Telepon</label><input type="text"></div>
      </div>
      <div class="grid g2" style="gap:12px">
        <div class="field"><label>Limit Kredit (Rp)</label><input type="number"></div>
        <div class="field"><label>Termin Pembayaran</label><select><option>COD</option><option>NET 14</option><option>NET 30</option><option>NET 45</option></select></div>
      </div>
      <div class="field"><label>NPWP</label><input type="text" placeholder="00.000.000.0-000.000"></div>`,
    footer: `<button class="btn" onclick="closeModal()">Batal</button><button class="btn primary" onclick="toast('Pelanggan baru tersimpan','ok');closeModal()">Simpan</button>`
  });
}

route("crmActivities", {
  label: "Aktivitas & Follow-up", group: "CRM", icon: "◷",
  render() {
    return `${pageHead("Aktivitas Sales & Follow-up", "Semua interaksi dengan pelanggan tercatat dalam satu timeline", `
      <button class="btn primary" onclick="openActForm()">+ Catat Aktivitas</button>`)}
    <div class="grid g4" style="margin-bottom:14px">
      ${kpi({ label: "Aktivitas Minggu Ini", value: 14, sub: "9 selesai · 5 terjadwal", icon: "◷" })}
      ${kpi({ label: "Site Visit", value: 4, sub: "2 proyek baru disurvey", icon: "📍" })}
      ${kpi({ label: "Komplain Terbuka", value: 1, sub: "Klaim coating blister", cls: "danger-t", icon: "⚠" })}
      ${kpi({ label: "Rata-rata Response", value: "2,4 jam", cls: "ok-t", sub: "Target < 4 jam", icon: "⚡" })}
    </div>
    <div class="grid g-2-1">
      ${card({
      title: "Timeline Aktivitas", sub: "Terbaru di atas", pad: false,
      body: `<div class="card-pad">${DB.ACTIVITIES.map(a => `<div class="list-row">
          <div class="dot-ic" style="background:${a.type === "Complaint" ? "var(--danger-bg)" : a.type === "Site Visit" ? "var(--ok-bg)" : a.type === "Tender" ? "var(--warn-bg)" : "var(--info-bg)"}">
            ${a.type === "Call" ? "☎" : a.type === "Meeting" ? "👥" : a.type === "Site Visit" ? "📍" : a.type === "Tender" ? "📑" : "⚠"}</div>
          <div style="flex:1;min-width:0">
            <div class="flex between"><div class="strong f12">${esc(a.subject)}</div>${statusChip(a.status)}</div>
            <div class="sub">${esc(DB.cust(a.customer).name)} · ${fmt.fmtDate(a.date)} · ${DB.emp(a.who).name}</div>
            <div class="f12 muted mt6" style="background:#f8fafc;padding:7px 9px;border-radius:7px">${esc(a.note)}</div>
          </div></div>`).join("")}</div>`
    })}
      ${card({
      title: "Aktivitas per Jenis", sub: "30 hari terakhir",
      body: CH.hbars([
        { k: "Site Visit", v: 11, c: "#16a34a" }, { k: "Meeting", v: 8, c: "#2563eb" }, { k: "Call / WA", v: 26, c: "#0f766e" },
        { k: "Tender Submission", v: 4, c: "#7c3aed" }, { k: "Presentation", v: 3, c: "#f0a71b" }, { k: "Komplain", v: 1, c: "#dc2626" }
      ]) + `<div class="divider"></div>
        <div class="small-caps">Target Aktivitas / Sales / Bulan</div>
        <div class="flex between mt6 f12"><span>Realisasi</span><b>53 / 60</b></div>
        <div class="mt6">${bar(53 / 60 * 100, "gold")}</div>`
    })}
    </div>`;
  }
});
function openActForm() {
  openModal({
    title: "Catat Aktivitas", sub: "Log interaksi dengan pelanggan",
    body: `<div class="field"><label>Pelanggan</label><select>${DB.CUSTOMERS.map(c => `<option>${c.name}</option>`).join("")}</select></div>
      <div class="grid g2" style="gap:12px">
        <div class="field"><label>Jenis</label><select><option>Call / WA</option><option>Meeting</option><option>Site Visit</option><option>Tender Submission</option><option>Presentation</option><option>Komplain</option></select></div>
        <div class="field"><label>Tanggal</label><input type="date" value="${fmt.iso(new Date())}"></div>
      </div>
      <div class="field"><label>Subjek</label><input type="text" placeholder="Ringkasan singkat"></div>
      <div class="field"><label>Catatan / Hasil</label><textarea placeholder="Detail diskusi, kebutuhan teknis, komitmen…"></textarea></div>
      <div class="field"><label>Follow-up Berikutnya</label><input type="date"></div>`,
    footer: `<button class="btn" onclick="closeModal()">Batal</button><button class="btn primary" onclick="toast('Aktivitas tercatat','ok');closeModal()">Simpan</button>`
  });
}

route("crmForecast", {
  label: "Sales Forecast", group: "CRM", icon: "◭",
  render() {
    const months = ["Des 25", "Jan 26", "Feb 26", "Mar 26"];
    const f = [
      { m: "Des 2026", commit: 1850000000, best: 2450000000, pipe: 5200000000 },
      { m: "Jan 2026", commit: 2400000000, best: 3850000000, pipe: 6100000000 },
      { m: "Feb 2026", commit: 1200000000, best: 2900000000, pipe: 4800000000 },
      { m: "Mar 2026", commit: 800000000, best: 2100000000, pipe: 3900000000 }
    ];
    return `${pageHead("Sales Forecast", "Proyeksi pendapatan berbasis pipeline & kontrak berjalan", `<button class="btn primary" onclick="toast('Forecast dikirim ke Direksi','ok')">✉ Kirim ke Direksi</button>`)}
    <div class="grid g3" style="margin-bottom:14px">
      ${kpi({ label: "Commit (90% confidence)", value: fmt.rupiah(f.reduce((a, x) => a + x.commit, 0), true), cls: "ok-t", sub: "4 bulan ke depan" })}
      ${kpi({ label: "Best Case (50%)", value: fmt.rupiah(f.reduce((a, x) => a + x.best, 0), true), sub: "Termasuk negosiasi" })}
      ${kpi({ label: "Total Pipeline", value: fmt.rupiah(f.reduce((a, x) => a + x.pipe, 0), true), sub: "Semua tahap", cls: "muted" })}
    </div>
    ${card({
      title: "Forecast per Bulan", sub: "Commit vs Best Case vs Pipeline", pad: false,
      body: table([
        { label: "Bulan", render: x => `<span class="strong">${x.m}</span>` },
        { label: "Commit", cls: "r", render: x => `<span class="mono ok-t b7">${fmt.rupiah(x.commit, true)}</span>` },
        { label: "Best Case", cls: "r", render: x => `<span class="mono">${fmt.rupiah(x.best, true)}</span>` },
        { label: "Pipeline", cls: "r", render: x => `<span class="mono muted">${fmt.rupiah(x.pipe, true)}</span>` },
        { label: "Visual", render: x => `<div style="min-width:160px">${pbarRow(x.commit / x.pipe * 100)}</div>` }
      ], f)
    })}
    <div class="grid g2 mt14">
      ${card({ title: "Target vs Realisasi 2026", body: `<div class="flex between f12"><span>Target Tahunan</span><b>${fmt.rupiah(62000000000, true)}</b></div>
        <div class="flex between f12 mt6"><span>Realisasi YTD</span><b class="ok-t">${fmt.rupiah(57800000000, true)}</b></div>
        <div class="mt10">${bar(57800000000 / 62000000000 * 100, "gold")}</div>
        <div class="hint mt6">Achivement 93,2% — proyeksi akhir tahun 104%</div>` })}
      ${card({ title: "Sumber Informasi Forecast", body: CH.hbars([
        { k: "Kontrak berjalan (pasti)", v: 100, c: "#16a34a" }, { k: "Negosiasi aktif", v: 62, c: "#0f766e" },
        { k: "Penawaran terkirim", v: 38, c: "#f0a71b" }, { k: "Kualifikasi / tender", v: 18, c: "#94a3b8" }
      ]) })}
    </div>`;
  }
});
