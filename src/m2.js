/* ================= MODULE: PROJECT MANAGEMENT ================= */
navGroup("Project Management");

route("projects", {
  label: "Daftar Proyek", group: "Project Management", icon: "🏗",
  render() {
    const ps = DB.PROJECTS;
    const run = ps.filter(p => p.status === "Berjalan");
    const done = ps.filter(p => p.status === "Selesai");
    return `${pageHead("Manajemen Proyek", "Portofolio proyek ship repair, new building & general contractor", `
      <button class="btn" onclick="go('projectTimeline')">📅 Timeline</button>
      <button class="btn" onclick="exportCSV('projects')">⬇ Export</button>
      <button class="btn primary" onclick="openProjectForm()">+ Proyek Baru</button>`)}
    <div class="grid g5" style="margin-bottom:14px">
      ${kpi({ label: "Total Proyek", value: ps.length, sub: "2026" })}
      ${kpi({ label: "Berjalan", value: run.length, cls: "ok-t", sub: fmt.rupiah(run.reduce((a, p) => a + p.contract, 0), true) })}
      ${kpi({ label: "Selesai", value: done.length, sub: "On-time 100%" })}
      ${kpi({ label: "Tender / Penawaran", value: ps.filter(p => ["Tender", "Penawaran"].includes(p.status)).length, cls: "warn-t", sub: "Pipeline" })}
      ${kpi({ label: "Rata-rata Margin", value: fmt.pct(ps.filter(p => p.contract > 0).reduce((a, p) => a + DB.projectMargin(p), 0) / ps.length), cls: "ok-t", sub: "Target > 20%" })}
    </div>
    ${card({
      title: "Portofolio Proyek", sub: "Klik baris untuk membuka detail proyek (progress, RAB, isu, dokumen)", pad: false,
      right: `<div class="seg"><button class="active">Semua</button><button onclick="toast('Filter berjalan aktif')">Berjalan</button><button onclick="toast('Filter selesai aktif')">Selesai</button></div>`,
      body: table([
        { label: "Proyek", render: p => `<div class="strong f12">${esc(p.name)}</div><div class="sub">${p.code} · ${DB.cust(p.customer).name.slice(0, 34)}</div>` },
        { label: "Tipe", render: p => chip(p.type, p.type === "Ship Repair" ? "teal" : p.type === "New Building" ? "purple" : "gold") },
        { label: "Nilai Kontrak", cls: "r", render: p => `<span class="mono b7">${fmt.rupiah(p.contract, true)}</span>` },
        { label: "Margin", cls: "r", render: p => `<span class="mono ${DB.projectMargin(p) < 15 ? "danger-t b7" : "ok-t"}">${fmt.pct(DB.projectMargin(p))}</span>` },
        { label: "Progres", render: p => `<div style="min-width:110px">${pbarRow(p.progress)}</div>` },
        { label: "Serapan", render: p => `<div style="min-width:110px" class="sub">${fmt.pct(p.spent / p.budget * 100, 0)} dari budget</div>` },
        { label: "PM / Site Mgr", render: p => `<div class="f11">${DB.emp(p.pm).name.split(" ")[0]}</div><div class="sub">${esc(p.sm !== "-" ? DB.emp(p.sm).name.split(" ")[0] : "-")}</div>` },
        { label: "Deadline", render: p => `<span class="f11">${fmt.fmtDate(p.end)}</span>` },
        { label: "Status", cls: "c", render: p => statusChip(p.status) }
      ], ps.map(p => Object.assign({}, p, { __click: `openProjectDetail('${p.id}')` })))
    })}`;
  }
});

function openProjectDetail(id) {
  const p = DB.PROJECTS.find(x => x.id === id);
  if (!p) return;
  const margin = DB.projectMargin(p);
  const spentPct = p.spent / p.budget * 100;
  const cpi = (p.progress / 100) / (p.spent / p.budget || 1);
  const spi = p.progress / 100;
  const totalWeight = (p.milestones || []).reduce((a, m) => a + m.weight, 0) || 1;

  openDrawer({
    title: p.name, body: `
      <div class="flex between center" style="margin-bottom:12px">
        <div><div class="sub">${p.code} · ${DB.cust(p.customer).name}</div>
          <div class="f16 b8 mt6">${fmt.rupiah(p.contract)}</div></div>
        <div class="tr">${statusChip(p.status)}<div class="sub mt6">${fmt.fmtDate(p.start)} — ${fmt.fmtDate(p.end)}</div></div>
      </div>
      <div class="grid g4" style="gap:8px">
        <div class="kpi" style="padding:9px"><div class="lbl">Progres</div><div class="val" style="font-size:15px">${p.progress}%</div></div>
        <div class="kpi" style="padding:9px"><div class="lbl">Margin</div><div class="val" style="font-size:15px;color:${margin < 15 ? "var(--danger)" : "var(--ok)"}">${fmt.pct(margin, 1)}</div></div>
        <div class="kpi" style="padding:9px"><div class="lbl">CPI</div><div class="val" style="font-size:15px;color:${cpi < 1 ? "var(--danger)" : "var(--ok)"}">${cpi.toFixed(2)}</div></div>
        <div class="kpi" style="padding:9px"><div class="lbl">SPI</div><div class="val" style="font-size:15px">${spi.toFixed(2)}</div></div>
      </div>
      <div class="section-title">Earned Value Management</div>
      <div class="grid g2 f11" style="gap:7px">
        <div class="flex between"><span class="muted">Budget (BAC)</span><b class="mono">${fmt.rupiah(p.budget, true)}</b></div>
        <div class="flex between"><span class="muted">Realisasi biaya</span><b class="mono">${fmt.rupiah(p.spent, true)}</b></div>
        <div class="flex between"><span class="muted">Nilai progres (EV)</span><b class="mono">${fmt.rupiah(p.budget * p.progress / 100, true)}</b></div>
        <div class="flex between"><span class="muted">EAC (estimasi akhir)</span><b class="mono">${fmt.rupiah(p.spent / (p.progress / 100 || 1), true)}</b></div>
      </div>
      <div class="hint mt6">CPI ${cpi < 1 ? "< 1 → biaya lebih besar dari progres (perlu efisiensi)" : "≥ 1 → efisien"}</div>
      <div class="section-title">Milestone & Bobot</div>
      ${(p.milestones || []).map(m => `<div class="list-row" style="padding:7px 0">
        <div class="dot-ic" style="background:${m.done ? "var(--ok-bg)" : "var(--warn-bg)"}">${m.done ? "✔" : "○"}</div>
        <div style="flex:1"><div class="strong f11">${esc(m.name)}</div><div class="sub">Bobot ${m.weight}% · ${fmt.fmtDate(m.due)}</div></div>
        <div style="width:52px">${pbarRow(m.done ? 100 : 0)}</div></div>`).join("") || `<div class="sub">Belum ada milestone</div>`}
      <div class="section-title">Ruang Lingkup Pekerjaan</div>
      <div class="pill-row">${p.scope.map(s => `<span class="tag">${esc(s)}</span>`).join("")}</div>
      <div class="section-title">Tim Pelaksana</div>
      <div class="grid g2" style="gap:8px">
        ${[["Project Manager", p.pm], ["Site Manager", p.sm], ["Mandor", p.mandor]].map(([r, e]) => e && e !== "-" ? `
          <div class="flex gap6 center">${av(DB.emp(e).name)}<div><div class="f12 strong">${esc(DB.emp(e).name)}</div><div class="sub">${r}</div></div></div>` : "").join("")}
      </div>
      <div class="section-title">Isu & Kendala</div>
      ${(p.issues || []).length ? p.issues.map(i => `<div class="list-row" style="padding:7px 0">
        <div class="dot-ic" style="background:${i.sev === "High" ? "var(--danger-bg)" : i.sev === "Medium" ? "var(--warn-bg)" : "var(--info-bg)"}">⚠</div>
        <div style="flex:1"><div class="strong f11">${esc(i.title)}</div><div class="sub">${fmt.fmtDate(i.date)}</div></div>
        ${statusChip(i.status)}</div>`).join("") : `<div class="sub">Tidak ada isu terbuka ✓</div>`}
      <div class="section-title">Dokumen Proyek</div>
      <div class="grid g2" style="gap:7px">
        ${[["📄 Proposal & Penawaran", "PDF"], ["📊 RAB / BQ", "XLSX"], ["📅 Jadwal (Bar Chart)", "PDF"], ["🖼 Foto Progres Harian", "48 foto"], ["✅ Berita Acara (BA)", "DOCX"], ["📋 Laporan K3", "PDF"]].map(([n, t]) =>
    `<div class="flex between center" style="padding:6px 9px;border:1px solid var(--line);border-radius:7px;cursor:pointer" onclick="toast('Preview dokumen (demo)')">
            <span class="f11">${n}</span><span class="sub">${t}</span></div>`).join("")}
      </div>`,
    footer: `<button class="btn" onclick="closeModal()">Tutup</button>
      <button class="btn" onclick="closeModal();go('rabGen')">📊 RAB</button>
      <button class="btn" onclick="closeModal();go('projectProgress')">📈 Progres</button>
      <button class="btn primary" onclick="toast('Membuka laporan proyek…');closeModal()">Laporan Lengkap</button>`
  });
}

function openProjectForm() {
  openModal({
    title: "Proyek Baru", sub: "Registrasi proyek/kontrak baru",
    body: `<div class="field"><label>Nama Proyek <span class="req">*</span></label><input type="text" placeholder="Docking Repair KM. …"></div>
      <div class="grid g2" style="gap:12px">
        <div class="field"><label>Pelanggan</label><select>${DB.CUSTOMERS.map(c => `<option>${c.name}</option>`).join("")}</select></div>
        <div class="field"><label>Tipe Proyek</label><select><option>Ship Repair</option><option>New Building</option><option>General Contractor</option><option>Trading</option></select></div>
      </div>
      <div class="grid g2" style="gap:12px">
        <div class="field"><label>Nilai Kontrak (Rp)</label><input type="number"></div>
        <div class="field"><label>Budget (Rp)</label><input type="number"></div>
      </div>
      <div class="grid g2" style="gap:12px">
        <div class="field"><label>Mulai</label><input type="date"></div>
        <div class="field"><label>Selesai</label><input type="date"></div>
      </div>
      <div class="grid g2" style="gap:12px">
        <div class="field"><label>Project Manager</label><select>${DB.EMPLOYEES.map(e => `<option>${e.name}</option>`).join("")}</select></div>
        <div class="field"><label>Site Manager</label><select>${DB.EMPLOYEES.map(e => `<option>${e.name}</option>`).join("")}</select></div>
      </div>
      <div class="field"><label>Lokasi</label><input type="text" placeholder="Galangan / site"></div>
      <div class="hint">💡 Setelah proyek dibuat, gunakan Generator RAB untuk menyusun anggaran biaya otomatis.</div>`,
    footer: `<button class="btn" onclick="closeModal()">Batal</button><button class="btn primary" onclick="toast('Proyek baru dibuat — silakan susun RAB','ok');closeModal()">Simpan Proyek</button>`
  });
}

route("projectProgress", {
  label: "Progres & Kurva-S", group: "Project Management", icon: "📈",
  render() {
    const p = DB.PROJECTS.find(x => x.id === (APP.selProj || "P001"));
    const labels = ["W1", "W2", "W3", "W4", "W5", "W6", "W7", "W8"];
    const plan = [3, 9, 19, 30, 42, 55, 64, 76];
    return `${pageHead("Progres Proyek & Kurva-S", "Monitoring progres fisik vs rencana, dilaporkan dari lapangan", `
      <select style="width:auto" onchange="APP.selProj=this.value;render()">
        ${DB.PROJECTS.filter(x => ["Berjalan", "Selesai"].includes(x.status)).map(x => `<option value="${x.id}" ${x.id === p.id ? "selected" : ""}>${x.code} — ${x.name.slice(0, 40)}</option>`).join("")}
      </select>
      <button class="btn primary" onclick="openProgressForm()">+ Input Progres Lapangan</button>`)}
    <div class="grid g4" style="margin-bottom:14px">
      ${kpi({ label: "Progres Fisik", value: p.progress + "%", cls: p.progress >= 60 ? "ok-t" : "", sub: "Rencana 76% (W8)", trend: { type: p.progress >= 60 ? "up" : "down", text: p.progress >= 60 ? "+6%" : "-16%" } })}
      ${kpi({ label: "Deviasi Jadwal", value: (p.progress - 76 >= 0 ? "+" : "") + (p.progress - 76) + "%", cls: p.progress - 76 < 0 ? "danger-t" : "ok-t", sub: "SPI " + (p.progress / 76).toFixed(2) })}
      ${kpi({ label: "Serapan Biaya", value: fmt.pct(p.spent / p.budget * 100, 0), sub: fmt.rupiah(p.spent, true) + " dari " + fmt.rupiah(p.budget, true) })}
      ${kpi({ label: "Estimasi Selesai", value: fmt.fmtDate(p.end), sub: "Forecast: +5 hari", cls: "warn-t" })}
    </div>
    <div class="grid g-3-2" style="margin-bottom:14px">
      ${card({
      title: "Kurva-S — Rencana vs Realisasi", sub: "Akumulasi progres per minggu (%)",
      right: `<div class="seg"><button class="active">Mingguan</button><button onclick="toast('Tampilan harian (demo)')">Harian</button></div>`,
      body: CH.scurve(plan, plan.map((v, i) => i < 5 ? v * (p.progress / 68) : null).map(v => v === null ? 0 : v).slice(0, 5).concat([p.progress]), labels) +
        `<div class="flex gap14 mt10" style="justify-content:center;font-size:11.4px">
          <span class="flex center gap6"><i style="width:14px;height:0;border-top:2px dashed #94a3b8;display:inline-block"></i>Rencana</span>
          <span class="flex center gap6"><i style="width:14px;height:2px;background:#0f766e;display:inline-block"></i>Realisasi</span>
        </div>`
    })}
      ${card({
      title: "Bobot Milestone", sub: "Progres per tahap", pad: false,
      body: (p.milestones || []).map(m => `<div style="padding:9px 16px;border-bottom:1px solid #f1f5f9">
          <div class="flex between center" style="margin-bottom:4px">
            <span class="f11 ${m.done ? "strong" : "muted"}">${esc(m.name)}</span>
            <span class="f11 mono b7">${m.done ? m.weight : 0}/${m.weight}%</span>
          </div>
          ${bar(m.done ? 100 : 0, m.done ? "" : "gold", "thin")}
        </div>`).join("") || `<div class="empty">Belum ada milestone</div>`
    })}
    </div>
    <div class="grid g2">
      ${card({
      title: "Laporan Harian Lapangan", sub: "Dikirim dari aplikasi mobile pelaksana", pad: false,
      right: `<button class="btn sm" onclick="toast('Membuka semua laporan harian')">Semua →</button>`,
      body: table([
        { label: "Tanggal", render: r => `<span class="f11">${fmt.fmtDate(r.d)}</span>` },
        { label: "Pelaksana", render: r => avCell(DB.emp(r.e).name, DB.emp(r.e).pos) },
        { label: "Pekerjaan", render: r => `<span class="f11">${esc(r.w)}</span>` },
        { label: "Cuaca", cls: "c", render: r => `<span class="f11">${r.c}</span>` },
        { label: "Tenaga", cls: "c", render: r => `<span class="mono f11">${r.man}</span>` },
        { label: "Foto", cls: "c", render: r => `<span class="tag">${r.foto} 📷</span>` }
      ], [
        { d: "2026-12-03", e: "E009", w: p.scope[0], c: "☀ Cerah", man: 18, foto: 6 },
        { d: "2026-12-02", e: "E009", w: p.scope[1] || p.scope[0], c: "🌧 Hujan", man: 16, foto: 4 },
        { d: "2026-12-01", e: "E010", w: p.scope[2] || p.scope[0], c: "☁ Berawan", man: 20, foto: 8 },
        { d: "2026-11-30", e: "E009", w: p.scope[0], c: "☀ Cerah", man: 18, foto: 5 }
      ])
    })}
      ${card({
      title: "Produktivitas & Tenaga Kerja", sub: "Mandays & utilisasi",
      body: `<div class="grid g2" style="gap:10px">
        <div class="card" style="padding:11px;background:#f8fafc"><div class="small-caps">Total Mandays</div><div class="f18 b8">${(p.progress * 12.4).toFixed(0)}</div></div>
        <div class="card" style="padding:11px;background:#f8fafc"><div class="small-caps">Pekerja Aktif</div><div class="f18 b8">${Math.round(p.progress / 4)}</div></div>
      </div>
      <div class="section-title">Tenaga Kerja per Keahlian</div>
      ${CH.hbars([{ k: "Welder 6G", v: 8 }, { k: "Fitter", v: 6 }, { k: "Painter/Blaster", v: 5 }, { k: "Helper", v: 4 }, { k: "Rigger", v: 2 }])}
      <div class="hint">Data disinkronkan dari absensi mobile (geo-tag & selfie).</div>`
    })}
    </div>`;
  }
});
function openProgressForm() {
  openModal({
    title: "Input Progres Lapangan", sub: "Sama seperti form di aplikasi mobile pelaksana",
    body: `<div class="grid g2" style="gap:12px">
      <div class="field"><label>Proyek</label><select>${DB.PROJECTS.map(p => `<option>${p.code}</option>`).join("")}</select></div>
      <div class="field"><label>Tanggal</label><input type="date" value="${fmt.iso(new Date())}"></div>
    </div>
    <div class="field"><label>Item Pekerjaan</label><select>${DB.RAB_TEMPLATE_ITEMS.map(i => `<option>${i.code} — ${i.desc}</option>`).join("")}</select></div>
    <div class="grid g3" style="gap:12px">
      <div class="field"><label>Volume Selesai</label><input type="number"></div>
      <div class="field"><label>Satuan</label><input type="text" value="m2"></div>
      <div class="field"><label>Tenaga Kerja</label><input type="number" placeholder="18"></div>
    </div>
    <div class="field"><label>Catatan Lapangan</label><textarea placeholder="Kendala, cuaca, kebutuhan material…"></textarea></div>
    <div class="field"><label>Foto Progres</label>
      <div style="border:2px dashed var(--line);border-radius:10px;padding:20px;text-align:center;cursor:pointer" onclick="toast('Kamera dibuka (demo)')">
        <div style="font-size:24px;opacity:.4">📷</div><div class="f12 muted">Ambil foto / pilih dari galeri</div></div></div>`,
    footer: `<button class="btn" onclick="closeModal()">Batal</button><button class="btn primary" onclick="toast('Laporan progres terkirim ke PM','ok');closeModal()">Kirim Laporan</button>`
  });
}

route("projectTimeline", {
  label: "Timeline & Gantt", group: "Project Management", icon: "▤",
  render() {
    const tasks = [
      { n: "Mobilisasi & Dokumen", s: 0, d: 5, p: 100 },
      { n: "Scaffolding & Safety", s: 3, d: 8, p: 100 },
      { n: "Blasting SA 2.5", s: 8, d: 12, p: 100 },
      { n: "Coating Primer", s: 18, d: 6, p: 100 },
      { n: "Deck Replating", s: 22, d: 16, p: 92 },
      { n: "Piping Repair", s: 26, d: 12, p: 80 },
      { n: "Overhaul AE", s: 34, d: 14, p: 45 },
      { n: "Valve Installation", s: 40, d: 6, p: 30 },
      { n: "Sea Trial", s: 50, d: 3, p: 0 },
      { n: "Handover", s: 53, d: 2, p: 0 }
    ];
    const totalDays = 60;
    const weeks = 9;
    return `${pageHead("Timeline Proyek (Gantt)", "Penjadwalan pekerjaan & jalur kritis", `
      <button class="btn" onclick="toast('Jadwal diexport ke MS Project / Excel')">⬇ Export MS Project</button>
      <button class="btn primary" onclick="toast('Form tambah aktivitas')">+ Aktivitas</button>`)}
    ${card({
      title: "P001 — Docking Repair KM. Samudra Line 3", sub: "6 Okt – 20 Des 2026 · 60 hari kalender", pad: false,
      body: `<div style="padding:14px 18px" class="gantt">
        <div class="gantt-row" style="padding-bottom:8px"><div class="small-caps">Aktivitas</div>
          <div class="gantt-grid" style="position:relative;height:14px">${Array.from({ length: weeks }).map((_, i) => `<div class="tc" style="font-size:9px;color:#94a3b8;border:none">W${i + 1}</div>`).join("")}</div></div>
        ${tasks.map(t => `<div class="gantt-row">
          <div class="f11" style="white-space:nowrap;overflow:hidden;text-overflow:ellipsis">${esc(t.n)}</div>
          <div class="gantt-track">
            <div class="gantt-grid">${Array.from({ length: weeks }).map(() => `<div></div>`).join("")}</div>
            <div class="gantt-bar" style="left:${t.s / totalDays * 100}%;width:${t.d / totalDays * 100}%;background:${t.p === 100 ? "linear-gradient(90deg,#22c55e,#16a34a)" : t.p > 0 ? "linear-gradient(90deg,#14b8a6,#0f766e)" : "repeating-linear-gradient(45deg,#e2e8f0,#e2e8f0 4px,#f1f5f9 4px,#f1f5f9 8px)"};color:${t.p > 0 ? "#fff" : "#64748b"}">
              ${t.p}%</div>
          </div></div>`).join("")}
      </div>`
    })}
    <div class="grid g3 mt14">
      ${card({ title: "Jalur Kritis", body: `<div class="f12">Blasting → Replating → Overhaul AE → Sea Trial</div>
        <div class="hint mt6">3 aktivitas kritis. Keterlambatan 1 hari pada replating menggeser handover 1 hari.</div>
        <div class="divider"></div><div class="pill-row">${["Blasting", "Replating", "Overhaul AE"].map(x => chip(x, "danger")).join("")}</div>` })}
      ${card({ title: "Utilisasi Sumber Daya", body: CH.hbars([{ k: "Welder", v: 92, c: "#dc2626" }, { k: "Blaster/Painter", v: 78, c: "#f0a71b" }, { k: "Fitter", v: 64, c: "#0f766e" }, { k: "Crane", v: 45, c: "#2563eb" }]) })}
      ${card({ title: "Milestone Terdekat", body: [
        ["Overhaul AE", "05 Des", "warn"], ["Sea Trial & Handover", "20 Des", "info"]
      ].map(([n, d, c]) => `<div class="list-row" style="padding:7px 0"><div class="dot-ic" style="background:var(--${c === "warn" ? "warn" : "info"}-bg)">📌</div>
        <div style="flex:1"><div class="strong f11">${n}</div><div class="sub">${d} 2026</div></div>${chip(d.includes("Des") ? "13 hari" : "-", "gray")}</div>`).join("") })}
    </div>`;
  }
});

/* ============ RAB GENERATOR ============ */
route("rabGen", {
  label: "Generator RAB / BQ", group: "Project Management", icon: "🧮",
  render() {
    const items = APP.rabItems.length ? APP.rabItems : [];
    const groups = [...new Set(DB.RAB_TEMPLATE_ITEMS.map(i => i.group))];
    const total = items.reduce((a, i) => a + i.vol * i.price, 0);
    const overhead = total * 0.08, profit = total * 0.12, tax = (total + overhead + profit) * 0.11;
    const grand = total + overhead + profit + tax;

    return `${pageHead("Generator RAB / Bill of Quantity", "Susun anggaran biaya otomatis dari template pekerjaan perkapalan", `
      <button class="btn" onclick="openRABTemplate()">📋 Template Pekerjaan</button>
      <button class="btn" onclick="printRAB()">🖨 Cetak RAB</button>
      <button class="btn gold" onclick="toast('RAB disimpan & dikirim ke Project Manager','ok')">💾 Simpan RAB</button>`)}
    <div class="grid g4" style="margin-bottom:14px">
      ${kpi({ label: "Item Pekerjaan", value: items.length, sub: "dari " + groups.length + " kelompok" })}
      ${kpi({ label: "Biaya Langsung", value: fmt.rupiah(total, true), sub: "Material + Upah + Alat" })}
      ${kpi({ label: "Total RAB (+OH+Profit+PPN)", value: fmt.rupiah(grand, true), cls: "ok-t", sub: "Siap diajukan" })}
      ${kpi({ label: "Estimasi Margin", value: fmt.pct(profit / (grand || 1) * 100), cls: "ok-t", sub: "Profit " + fmt.rupiah(profit, true) })}
    </div>
    <div class="grid g-3-2">
      ${card({
      title: "Item RAB", sub: items.length ? `${items.length} item — klik untuk edit volume/harga` : "Belum ada item. Tambahkan dari template.",
      right: `<button class="btn sm primary" onclick="openAddRABItem()">+ Tambah Item</button>
              <button class="btn sm" onclick="loadRABTemplate()">⚡ Muat Template Cepat</button>`, pad: false,
      body: items.length ? table([
        { label: "Kode", render: i => `<span class="mono f11">${i.code}</span>` },
        { label: "Uraian Pekerjaan", render: i => `<div class="strong f11">${esc(i.desc)}</div><div class="sub">${esc(i.group)}</div>` },
        { label: "Vol", cls: "r", render: i => `<span class="mono">${fmt.num(i.vol, 0)}</span> <span class="sub">${i.unit}</span>` },
        { label: "Harga Satuan", cls: "r", render: i => `<span class="mono">${fmt.rupiah(i.price)}</span>` },
        { label: "Jumlah", cls: "r", render: i => `<span class="mono b7">${fmt.rupiah(i.vol * i.price)}</span>` },
        { label: "", cls: "c", render: i => `<button class="btn sm ghost" onclick="delRABItem('${i.key}')">✕</button>` }
      ], items.map((i, n) => Object.assign({}, i, { key: n }))) : `<div class="empty"><div class="ic">🧮</div>Belum ada item RAB<br><button class="btn sm primary mt10" onclick="loadRABTemplate()">Muat dari Template</button></div>`
    })}
      <div class="grid" style="gap:14px">
        ${card({
      title: "Rekapitulasi Biaya", sub: "Perhitungan otomatis",
      body: `<div class="flex between f12" style="padding:6px 0"><span>Biaya Langsung</span><b class="mono">${fmt.rupiah(total)}</b></div>
        <div class="flex between f12" style="padding:6px 0"><span>Overhead (8%)</span><b class="mono">${fmt.rupiah(overhead)}</b></div>
        <div class="flex between f12" style="padding:6px 0"><span>Profit (12%)</span><b class="mono">${fmt.rupiah(profit)}</b></div>
        <div class="flex between f12" style="padding:6px 0"><span>PPN 11%</span><b class="mono">${fmt.rupiah(tax)}</b></div>
        <div class="divider"></div>
        <div class="flex between" style="padding:6px 0"><b class="f14">TOTAL</b><b class="mono f16 ok-t">${fmt.rupiah(grand)}</b></div>
        <div class="small-caps mt14">Komposisi Biaya</div>
        <div class="mt6">${(() => {
          const mat = items.reduce((a, i) => a + i.vol * i.price * i.coef.material, 0);
          const upa = items.reduce((a, i) => a + i.vol * i.price * i.coef.upah, 0);
          const alt = items.reduce((a, i) => a + i.vol * i.price * i.coef.alat, 0);
          return `<div class="donut-wrap">${CH.donut([{ v: mat, c: "#0f766e" }, { v: upa, c: "#f0a71b" }, { v: alt, c: "#2563eb" }], 92, 12, "", "")
            }<div class="legend"><div><i style="background:#0f766e"></i>Material <b>${fmt.pct(mat / (total || 1) * 100, 0)}</b></div>
            <div><i style="background:#f0a71b"></i>Upah <b>${fmt.pct(upa / (total || 1) * 100, 0)}</b></div>
            <div><i style="background:#2563eb"></i>Alat <b>${fmt.pct(alt / (total || 1) * 100, 0)}</b></div></div></div>`;
        })()}</div>`
    })}
        ${card({
      title: "AI Estimator", sub: "Perkiraan cepat dari deskripsi pekerjaan",
      body: `<div class="field"><label>Deskripsi Pekerjaan</label><textarea id="aiRabDesc" placeholder="Contoh: Docking repair kapal 800 GT, blasting + coating hull area 1200 m2, replating 40 m2, overhaul 1 unit genset…"></textarea></div>
        <button class="btn teal" style="width:100%" onclick="aiGenerateRAB()">✦ Generate RAB Otomatis</button>
        <div class="hint mt6">AI menganalisis kata kunci & benchmark harga 42 proyek LSI terakhir.</div>
        <div id="aiRabRes" class="mt10"></div>`
    })}
      </div>
    </div>`;
  }
});

function loadRABTemplate() {
  if (!APP.rabItems.length) APP.rabItems = [];
  DB.RAB_TEMPLATE_ITEMS.forEach(t => {
    if (!APP.rabItems.find(i => i.code === t.code && i.desc === t.desc)) APP.rabItems.push(Object.assign({}, t));
  });
  toast("Template RAB dimuat (" + APP.rabItems.length + " item)", "ok");
  render();
}
function delRABItem(key) {
  APP.rabItems.splice(Number(key), 1);
  toast("Item dihapus");
  render();
}
function openAddRABItem() {
  openModal({
    title: "Tambah Item RAB", sub: "Item pekerjaan baru",
    body: `<div class="field"><label>Kelompok</label><select>${[...new Set(DB.RAB_TEMPLATE_ITEMS.map(i => i.group))].map(g => `<option>${g}</option>`).join("")}<option>+ Kelompok baru</option></select></div>
      <div class="field"><label>Uraian Pekerjaan</label><input type="text" id="newDesc"></div>
      <div class="grid g3" style="gap:12px">
        <div class="field"><label>Kode</label><input type="text" id="newCode" value="F.01"></div>
        <div class="field"><label>Volume</label><input type="number" id="newVol" value="1"></div>
        <div class="field"><label>Satuan</label><input type="text" id="newUnit" value="ls"></div>
      </div>
      <div class="field"><label>Harga Satuan (Rp)</label><input type="number" id="newPrice" placeholder="0"></div>
      <div class="grid g3" style="gap:12px">
        <div class="field"><label>% Material</label><input type="number" value="50"></div>
        <div class="field"><label>% Upah</label><input type="number" value="40"></div>
        <div class="field"><label>% Alat</label><input type="number" value="10"></div>
      </div>`,
    footer: `<button class="btn" onclick="closeModal()">Batal</button><button class="btn primary" onclick="addRABItem()">Tambah</button>`
  });
}
function addRABItem() {
  const d = document.getElementById("newDesc")?.value || "Item baru";
  APP.rabItems.push({
    group: "F. PEKERJAAN TAMBAHAN", code: document.getElementById("newCode").value,
    desc: d, unit: document.getElementById("newUnit").value,
    vol: +document.getElementById("newVol").value || 1,
    price: +document.getElementById("newPrice").value || 0,
    coef: { material: .5, upah: .4, alat: .1 }
  });
  closeModal(); toast("Item ditambahkan", "ok"); render();
}
function openRABTemplate() {
  openModal({
    title: "Template Pekerjaan LSI", sub: "Basis harga satuan (AHSP) yang dapat disesuaikan",
    size: "wide", body: table([
      { label: "Kode", render: i => `<span class="mono f11">${i.code}</span>` },
      { label: "Uraian", render: i => `<span class="f12">${esc(i.desc)}</span>` },
      { label: "Sat", render: i => `<span class="tag">${i.unit}</span>` },
      { label: "Harga", cls: "r", render: i => `<span class="mono f11">${fmt.rupiah(i.price)}</span>` }
    ], DB.RAB_TEMPLATE_ITEMS),
    footer: `<button class="btn" onclick="closeModal()">Tutup</button><button class="btn primary" onclick="closeModal();loadRABTemplate()">Muat Semua ke RAB</button>`
  });
}
function aiGenerateRAB() {
  const desc = (document.getElementById("aiRabDesc")?.value || "").toLowerCase();
  const res = document.getElementById("aiRabRes");
  const picked = DB.RAB_TEMPLATE_ITEMS.filter(i => {
    const d = (i.desc + i.group).toLowerCase();
    if (desc.includes("blasting") && d.includes("blasting")) return true;
    if (desc.includes("coating") && d.includes("coating")) return true;
    if ((desc.includes("replating") || desc.includes("plat")) && d.includes("replating")) return true;
    if (desc.includes("pipa") && d.includes("piping")) return true;
    if (desc.includes("overhaul") && d.includes("overhaul")) return true;
    if (desc.includes("valve") && d.includes("valve")) return true;
    if (desc.includes("cleaning") && d.includes("cleaning")) return true;
    if (desc.includes("genset") && d.includes("engine")) return true;
    return false;
  });
  const list = picked.length ? picked : DB.RAB_TEMPLATE_ITEMS.slice(0, 8);
  const total = list.reduce((a, i) => a + i.vol * i.price, 0);
  if (res) res.innerHTML = `<div class="card" style="padding:11px;background:#f0fdfa;border-color:#99f6e4">
    <div class="f12 b7 ok-t">✓ ${list.length} item terdeteksi</div>
    <div class="f11 mt6">Estimasi biaya langsung: <b>${fmt.rupiah(total, true)}</b></div>
    <div class="hint mt6">Klik "Terapkan" untuk memasukkan ke tabel RAB.</div>
    <button class="btn sm teal mt10" onclick="applyAI('${list.length}')">Terapkan ke RAB</button></div>`;
  window.__aiList = list;
}
function applyAI() {
  APP.rabItems = (window.__aiList || []).map(i => Object.assign({}, i));
  toast("RAB digenerate AI — silakan sesuaikan volume", "ok");
  render();
}
function printRAB() {
  const items = APP.rabItems.length ? APP.rabItems : DB.RAB_TEMPLATE_ITEMS;
  const total = items.reduce((a, i) => a + i.vol * i.price, 0);
  const oh = total * .08, pf = total * .12, tx = (total + oh + pf) * .11;
  const groups = [...new Set(items.map(i => i.group))];
  openModal({
    title: "Dokumen RAB", sub: "Pratinjau cetak (A4)", size: "wide",
    body: `<div class="doc">${docHead()}
      <h1 style="text-align:center;margin-top:14px">RENCANA ANGGARAN BIAYA</h1>
      <div style="text-align:center;font-size:11px;margin-bottom:14px">No. RAB-2026-041 · Docking Repair KM. Samudra Line 3</div>
      <table style="margin-bottom:12px;font-size:11px">
        <tr><td style="width:130px;border:none;padding:2px 0">Pelanggan</td><td style="border:none;padding:2px 0">: PT. Dock Pantai Lamongan</td></tr>
        <tr><td style="border:none;padding:2px 0">Lokasi</td><td style="border:none;padding:2px 0">: Dock Pantai Lamongan</td></tr>
        <tr><td style="border:none;padding:2px 0">Tanggal</td><td style="border:none;padding:2px 0">: ${fmt.fmtDate(fmt.iso(new Date()))}</td></tr>
      </table>
      ${groups.map(g => `<div style="font-weight:800;font-size:11px;margin-top:9px;background:#eef2f7;padding:4px 7px">${g}</div>
        <table><thead><tr><th style="width:34px">No</th><th>Uraian Pekerjaan</th><th style="width:46px" class="r">Vol</th><th style="width:40px">Sat</th><th style="width:92px" class="r">Harga Satuan</th><th style="width:100px" class="r">Jumlah</th></tr></thead>
        <tbody>${items.filter(i => i.group === g).map((i, n) => `<tr>
          <td class="c">${n + 1}</td><td>${esc(i.desc)}</td><td class="r">${fmt.num(i.vol, 0)}</td><td class="c">${i.unit}</td>
          <td class="r">${fmt.rupiah(i.price)}</td><td class="r">${fmt.rupiah(i.vol * i.price)}</td></tr>`).join("")}</tbody></table>`).join("")}
      <table style="margin-top:10px">
        <tr><td style="border:none;text-align:right;padding:2px 7px">Biaya Langsung</td><td style="width:120px;text-align:right;border:none;font-weight:700">${fmt.rupiah(total)}</td></tr>
        <tr><td style="border:none;text-align:right;padding:2px 7px">Overhead 8%</td><td style="text-align:right;border:none">${fmt.rupiah(oh)}</td></tr>
        <tr><td style="border:none;text-align:right;padding:2px 7px">Profit 12%</td><td style="text-align:right;border:none">${fmt.rupiah(pf)}</td></tr>
        <tr><td style="border:none;text-align:right;padding:2px 7px">PPN 11%</td><td style="text-align:right;border:none">${fmt.rupiah(tx)}</td></tr>
        <tr style="background:#eef2f7"><td style="border:none;text-align:right;padding:6px 7px;font-weight:800">GRAND TOTAL</td><td style="text-align:right;border:none;font-weight:800;color:var(--navy)">${fmt.rupiah(total + oh + pf + tx)}</td></tr>
      </table>
      <div class="doc-sig"><div>Dibuat oleh<div class="line">Estimator / Engineering</div></div><div>Diperiksa<div class="line">Project Manager</div></div><div>Disetujui<div class="line">Direktur Utama</div></div></div>
    </div>`,
    footer: `<button class="btn" onclick="closeModal()">Tutup</button><button class="btn" onclick="toast('Export Excel (demo)','ok')">⬇ Excel</button><button class="btn primary" onclick="window.print()">🖨 Cetak</button>`
  });
}

/* ============ PROPOSAL GENERATOR ============ */
route("proposalGen", {
  label: "Generator Proposal", group: "Project Management", icon: "📄",
  render() {
    return `${pageHead("Generator Proposal Penawaran", "Buat dokumen penawaran profesional dalam 1 menit", `
      <button class="btn" onclick="openProposalTemplate()">📋 Template</button>
      <button class="btn primary" onclick="buildProposal()">✦ Generate & Pratinjau</button>`)}
    <div class="grid g-2-1">
      ${card({
      title: "Data Penawaran", sub: "Isi data dasar — dokumen dibangun otomatis",
      body: `<div class="grid g2" style="gap:12px">
        <div class="field"><label>Pelanggan</label><select>${DB.CUSTOMERS.map(c => `<option>${c.name}</option>`).join("")}</select></div>
        <div class="field"><label>PIC Pelanggan</label><input type="text" value="Ir. Bagus Setiadi"></div>
      </div>
      <div class="grid g2" style="gap:12px">
        <div class="field"><label>Nama Kapal / Objek</label><input type="text" id="ppObj" value="KM. Samudra Line 3 (855 GT)"></div>
        <div class="field"><label>Jenis Pekerjaan</label><select id="ppType"><option>Docking Repair</option><option>Overhaul Engine</option><option>Blasting & Painting</option><option>Replating & Piping</option><option>New Building</option><option>General Contractor</option></select></div>
      </div>
      <div class="grid g3" style="gap:12px">
        <div class="field"><label>Durasi</label><input type="text" id="ppDur" value="60 hari"></div>
        <div class="field"><label>Nilai Penawaran</label><input type="number" id="ppVal" value="3850000000"></div>
        <div class="field"><label>Masa Berlaku</label><input type="text" value="30 hari"></div>
      </div>
      <div class="field"><label>Ruang Lingkup (Scope of Work)</label>
        <textarea id="ppScope" style="min-height:92px">1. Scraping & Blasting hull area 1.850 m² (SA 2.5)
2. Coating Epoxy Primer + Anti Fouling 3 layer
3. Deck Replating 10 mm area 84 m²
4. Overhaul Auxiliary Engine 1 unit
5. Valve Installation 18 pcs + NDT test</textarea></div>
      <div class="field"><label>Termin Pembayaran</label>
        <div class="grid g3" style="gap:8px">
          <input type="text" value="DP 30%" class="f11"><input type="text" value="Progres 40%" class="f11"><input type="text" value="Pelunasan 30%" class="f11">
        </div></div>
      <div class="flex gap6 wrap mt6">
        ${["K3 & CSMS Plan", "Metode Kerja", "Jadwal Bar Chart", "Spesifikasi Material", "Legalitas & NIB", "Daftar Pengalaman", "RAB / BQ", "Syarat & Ketentuan"].map(x =>
      `<span class="tag" style="cursor:pointer" onclick="this.style.background='#ccfbf1';toast('Bagian ditambahkan ke dokumen')">+ ${x}</span>`).join("")}
      </div>`
    })}
      ${card({
      title: "Struktur Dokumen", sub: "Sesuai template LSI",
      body: DB.PROPOSAL_TEMPLATE.sections.map((s, i) => `<div class="list-row" style="padding:7px 0">
          <div class="dot-ic" style="background:#eef2f7;font-size:10px;font-weight:800">${i + 1}</div>
          <div class="f12" style="flex:1">${esc(s)}</div><span class="sub">✓</span></div>`).join("") +
        `<div class="divider"></div><div class="small-caps">Estimasi waktu generate</div>
        <div class="f18 b8 ok-t mt6">~3 detik</div>
        <div class="hint">Dokumen langsung dalam format A4 siap cetak/PDF, dilengkapi kop perusahaan, nomor surat otomatis & tanda tangan.</div>`
    })}
    </div>
    ${card({
      title: "Dokumen Riwayat Proposal", sub: "Penawaran yang pernah dibuat", pad: false,
      body: table([
        { label: "No. Penawaran", render: x => `<span class="mono f11">${x.no}</span>` },
        { label: "Pelanggan", render: x => `<div class="strong f11">${esc(x.cust)}</div><div class="sub">${esc(x.obj)}</div>` },
        { label: "Nilai", cls: "r", render: x => `<span class="mono b7">${fmt.rupiah(x.val, true)}</span>` },
        { label: "Tanggal", render: x => `<span class="f11">${fmt.fmtDate(x.date)}</span>` },
        { label: "Status", cls: "c", render: x => statusChip(x.status) }
      ], [
        { no: "PEN/041/XI/2026", cust: "PT. Dock Pantai Lamongan", obj: "Docking Repair KM Samudra Line 3", val: 3850000000, date: "2026-10-01", status: "Menang" },
        { no: "PEN/042/XI/2026", cust: "PT. Dumas Tanjung Perak", obj: "Overhaul Engine & Valve", val: 2450000000, date: "2026-09-10", status: "Menang" },
        { no: "PEN/046/XII/2026", cust: "PT. Bahari Jaya Mandiri", obj: "Overhaul AE 2 unit", val: 780000000, date: "2026-12-02", status: "Penawaran" },
        { no: "PEN/047/XII/2026", cust: "PT. Galangan Kapal Riau", obj: "Hull Block Coating", val: 1250000000, date: "2026-12-01", status: "Penawaran" },
        { no: "PEN/048/XII/2026", cust: "PT. Samudra Line Indonesia", obj: "Docking Repair KM SL 3", val: 2450000000, date: "2026-11-28", status: "Negosiasi" }
      ])
    })}`;
  }
});
function openProposalTemplate() {
  openModal({ title: "Template Proposal", sub: "Pilih template dokumen", body: ["Jasa Perkapalan (Ship Repair)", "New Building / Fabrikasi", "General Contractor", "Trading & Supply", "Overhaul Mesin"].map((t, i) =>
    `<div class="list-row" style="cursor:pointer" onclick="toast('Template ${t} dipilih','ok');closeModal()">
      <div class="dot-ic" style="background:${i === 0 ? "var(--ok-bg)" : "#eef2f7"}">📄</div>
      <div style="flex:1"><div class="strong f12">${t}</div><div class="sub">${10 - i} bagian · kop LSI</div></div>${i === 0 ? chip("Aktif", "ok") : ""}</div>`).join("") });
}
function buildProposal() {
  const obj = document.getElementById("ppObj")?.value || "KM. Samudra Line 3";
  const type = document.getElementById("ppType")?.value || "Docking Repair";
  const dur = document.getElementById("ppDur")?.value || "60 hari";
  const val = +document.getElementById("ppVal")?.value || 3850000000;
  const scope = (document.getElementById("ppScope")?.value || "").split("\n").filter(Boolean);
  const no = "PEN/049/XII/2026";
  openModal({
    title: "Pratinjau Proposal Penawaran", sub: no, size: "wide",
    body: `<div class="doc">${docHead()}
      <div style="text-align:right;font-size:10.5px;margin-top:8px;color:#475569">Sragen, ${fmt.fmtDate(fmt.iso(new Date()))}</div>
      <div style="margin-top:10px;font-size:11.5px">
        <div><b>No.</b> : ${no}</div><div><b>Hal</b> : Penawaran ${type} — ${obj}</div><div><b>Lampiran</b> : 1 (satu) berkas</div>
      </div>
      <div style="margin-top:12px;font-size:11.5px">Kepada Yth,<br><b>PT. Dock Pantai Lamongan</b><br>Up. Divisi Procurement<br>Lamongan</div>
      <p style="margin-top:10px;font-size:11.5px">Dengan hormat,</p>
      <p style="font-size:11.5px;text-align:justify">Sehubungan dengan permintaan penawaran dari perusahaan Bapak/Ibu, bersama ini kami <b>${DB.COMPANY.name}</b> — perusahaan yang bergerak di bidang Ship Building, Ship Repair, General Contractor dan Trading — mengajukan penawaran untuk pekerjaan <b>${type}</b> pada <b>${obj}</b>.</p>
      <h2>I. Ruang Lingkup Pekerjaan</h2>
      <ol style="padding-left:20px;font-size:11.5px">${scope.map(s => `<li>${esc(s.replace(/^\d+\.\s*/, ""))}</li>`).join("")}</ol>
      <h2>II. Nilai Penawaran</h2>
      <table><tr><td style="border:none">Nilai pekerjaan (termasuk PPN 11%)</td><td style="border:none;text-align:right;font-weight:800;font-size:12px">${fmt.rupiah(val)}</td></tr>
        <tr><td style="border:none;font-size:10.5px;color:#475569">Terbilang: <i>${terbilang(val)} rupiah</i></td><td style="border:none"></td></tr></table>
      <h2>III. Waktu Pelaksanaan</h2>
      <p style="font-size:11.5px">Waktu pelaksanaan pekerjaan adalah <b>${dur}</b> terhitung sejak mobilisasi dan/atau docking, dengan jadwal terperinci terlampir.</p>
      <h2>IV. Syarat Pembayaran</h2>
      <table><thead><tr><th>Termin</th><th>Persentase</th><th class="r">Nilai</th><th>Dokumen</th></tr></thead><tbody>
        <tr><td>Termin I (DP)</td><td>30%</td><td class="r">${fmt.rupiah(val * .3)}</td><td>Invoice & PO</td></tr>
        <tr><td>Termin II (Progres)</td><td>40%</td><td class="r">${fmt.rupiah(val * .4)}</td><td>BA Progres 60%</td></tr>
        <tr><td>Termin III (Pelunasan)</td><td>30%</td><td class="r">${fmt.rupiah(val * .3)}</td><td>BA Serah Terima</td></tr>
      </tbody></table>
      <h2>V. Aspek K3 & Mutu</h2>
      <p style="font-size:11.5px;text-align:justify">Seluruh pekerjaan dilaksanakan dengan menerapkan sistem manajemen K3 (CSMS) sesuai regulasi Kementerian ESDM/Pekerjaan, penggunaan APD lengkap, permit to work, JSA, serta pengendalian mutu berlapis (QC inspection & NDT sesuai standar BKI/SPT).</p>
      <h2>VI. Masa Berlaku</h2>
      <p style="font-size:11.5px">Penawaran ini berlaku 30 hari sejak tanggal surat. Kami siap melakukan presentasi teknis dan survey lanjutan.</p>
      <p style="font-size:11.5px;margin-top:12px">Demikian penawaran ini kami sampaikan. Atas perhatian dan kepercayaan Bapak/Ibu, kami ucapkan terima kasih.</p>
      <div class="doc-sig"><div style="text-align:left">Hormat kami,<br><b>${DB.COMPANY.name}</b><div class="line">Purwanto<br><span style="font-size:10px;color:#475569">Direktur Utama</span></div></div>
      <div style="text-align:left;align-self:flex-end;font-size:10px;color:#64748b">NIB: ${DB.COMPANY.nib}<br>NPWP: ${DB.COMPANY.npwp}<br>${DB.COMPANY.phone}</div></div>
    </div>`,
    footer: `<button class="btn" onclick="closeModal()">Tutup</button>
      <button class="btn" onclick="toast('Export DOCX (demo)','ok')">⬇ Word</button>
      <button class="btn" onclick="toast('Export PDF (demo)','ok')">⬇ PDF</button>
      <button class="btn primary" onclick="window.print()">🖨 Cetak</button>`
  });
}
function terbilang(n) {
  n = Math.floor(Math.abs(n));
  const s = ["", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas"];
  const t = x => {
    if (x < 12) return s[x];
    if (x < 20) return t(x - 10) + " belas";
    if (x < 100) return t(Math.floor(x / 10)) + " puluh" + (x % 10 ? " " + t(x % 10) : "");
    if (x < 200) return "seratus" + (x % 100 ? " " + t(x % 100) : "");
    if (x < 1000) return t(Math.floor(x / 100)) + " ratus" + (x % 100 ? " " + t(x % 100) : "");
    if (x < 2000) return "seribu" + (x % 1000 ? " " + t(x % 1000) : "");
    if (x < 1e6) return t(Math.floor(x / 1000)) + " ribu" + (x % 1000 ? " " + t(x % 1000) : "");
    if (x < 1e9) return t(Math.floor(x / 1e6)) + " juta" + (x % 1e6 ? " " + t(x % 1e6) : "");
    if (x < 1e12) return t(Math.floor(x / 1e9)) + " miliar" + (x % 1e9 ? " " + t(x % 1e9) : "");
    return t(Math.floor(x / 1e12)) + " triliun" + (x % 1e12 ? " " + t(x % 1e12) : "");
  };
  return t(n).replace(/\s+/g, " ").trim();
}

/* ============ VARIATION ORDER (fitur baru) ============ */
route("variationOrder", {
  label: "Variation Order (VO)", group: "Project Management", icon: "⇄", badge: "BARU", badgeCls: "gold",
  render() {
    const vos = [
      { id: "VO-001", project: "P001", desc: "Penambahan replating 6 plate area bottom (temuan survey)", type: "Penambahan", value: 84500000, status: "Approved", date: "2026-11-12", impact: "+4 hari" },
      { id: "VO-002", project: "P001", desc: "Perubahan spesifikasi coating dari epoxy ke polyurethane", type: "Perubahan", value: 42500000, status: "Approved", date: "2026-11-18", impact: "0 hari" },
      { id: "VO-003", project: "P003", desc: "Revisi gambar blocking block 3 (instruksi owner)", type: "Perubahan", value: 285000000, status: "Diajukan", date: "2026-11-29", impact: "+9 hari" },
      { id: "VO-004", project: "P002", desc: "Pengurangan volume piping repair 12 m", type: "Pengurangan", value: -18500000, status: "Approved", date: "2026-10-25", impact: "-1 hari" },
      { id: "VO-005", project: "P006", desc: "Penambahan valve 2 pcs (permintaan owner)", type: "Penambahan", value: 6200000, status: "Diajukan", date: "2026-12-01", impact: "+1 hari" }
    ];
    const add = vos.filter(v => v.value > 0 && v.status === "Approved").reduce((a, v) => a + v.value, 0);
    return `${pageHead("Variation Order (VO) & Claim", "Kendali perubahan lingkup, biaya tambahan & klaim waktu (EOT)", `<button class="btn primary" onclick="toast('Form VO baru')">+ Buat VO</button>`)}
    <div class="grid g4" style="margin-bottom:14px">
      ${kpi({ label: "Nilai VO Disetujui", value: fmt.rupiah(add, true), cls: "ok-t", sub: "Tambahan pendapatan" })}
      ${kpi({ label: "VO Menunggu", value: vos.filter(v => v.status === "Diajukan").length, cls: "warn-t", sub: "Perlu approval owner" })}
      ${kpi({ label: "Dampak Waktu", value: "+14 hari", cls: "warn-t", sub: "EOT (Extension of Time)" })}
      ${kpi({ label: "Rasio VO / Kontrak", value: "3,4%", sub: "Batas wajar < 10%" })}
    </div>
    ${card({
      title: "Daftar Variation Order", sub: "Setiap perubahan wajib melalui VO sebelum dikerjakan", pad: false,
      body: table([
        { label: "No", render: v => `<span class="mono f11">${v.id}</span>` },
        { label: "Proyek", render: v => `<span class="f11 strong">${DB.proj(v.project).code}</span>` },
        { label: "Uraian Perubahan", render: v => `<span class="f12">${esc(v.desc)}</span>` },
        { label: "Jenis", cls: "c", render: v => chip(v.type, v.type === "Penambahan" ? "ok" : v.type === "Pengurangan" ? "danger" : "info") },
        { label: "Nilai", cls: "r", render: v => `<span class="mono b7 ${v.value < 0 ? "danger-t" : "ok-t"}">${fmt.rupiah(v.value, true)}</span>` },
        { label: "Dampak Waktu", cls: "c", render: v => `<span class="f11">${v.impact}</span>` },
        { label: "Tanggal", render: v => `<span class="f11">${fmt.fmtDate(v.date)}</span>` },
        { label: "Status", cls: "c", render: v => statusChip(v.status) }
      ], vos)
    })}
    ${card({
      title: "Kenapa modul ini krusial untuk LSI", sub: "",
      body: `<div class="grid g3" style="gap:12px">
        <div><div class="small-caps">Masalah umum</div><div class="f12 mt6">Pekerjaan tambahan di lapangan sering dikerjakan dulu tanpa dokumen → biaya tidak tertagih.</div></div>
        <div><div class="small-caps">Solusi sistem</div><div class="f12 mt6">Mandor tidak bisa memulai pekerjaan baru sebelum VO disetujui PM & owner (blocking workflow).</div></div>
        <div><div class="small-caps">Hasil</div><div class="f12 mt6">Potensi pendapatan tambahan Rp 131 Jt tercatat & terklaim resmi tahun ini.</div></div>
      </div>`
    })}`;
  }
});

/* ============ RISK REGISTER ============ */
route("riskRegister", {
  label: "Risk Register", group: "Project Management", icon: "⚠", badge: "BARU", badgeCls: "gold",
  render() {
    const high = DB.RISKS.filter(r => r.level === "Tinggi");
    return `${pageHead("Risk Register & Mitigasi", "Identifikasi risiko proyek dengan matriks probabilitas × dampak", `
      <button class="btn" onclick="toast('Risk matrix diexport')">⬇ Export</button>
      <button class="btn primary" onclick="toast('Form risiko baru')">+ Risiko Baru</button>`)}
    <div class="grid g4" style="margin-bottom:14px">
      ${kpi({ label: "Total Risiko", value: DB.RISKS.length, sub: "Terdaftar" })}
      ${kpi({ label: "Risiko Tinggi", value: high.length, cls: "danger-t", sub: "Perlu mitigasi aktif" })}
      ${kpi({ label: "Risiko Sedang", value: DB.RISKS.filter(r => r.level === "Sedang").length, cls: "warn-t", sub: "Monitor berkala" })}
      ${kpi({ label: "Rata-rata Skor", value: (DB.RISKS.reduce((a, r) => a + r.score, 0) / DB.RISKS.length).toFixed(1), sub: "Skala 1–25" })}
    </div>
    <div class="grid g-2-1">
      ${card({
      title: "Matriks Risiko (5×5)", sub: "Probabilitas × Dampak",
      body: `<div style="display:grid;grid-template-columns:26px repeat(5,1fr);gap:4px;font-size:10px">
        ${[5, 4, 3, 2, 1].map(imp => `
          <div style="display:grid;place-items:center;color:#94a3b8;font-weight:700">${imp}</div>
          ${[1, 2, 3, 4, 5].map(prob => {
        const n = DB.RISKS.filter(r => r.prob === prob && r.impact === imp).length;
        const sc = prob * imp;
        const bg = sc >= 15 ? "#fecaca" : sc >= 9 ? "#fed7aa" : sc >= 5 ? "#fef3c7" : "#dcfce7";
        return `<div style="background:${bg};border-radius:5px;min-height:38px;display:grid;place-items:center;position:relative">
              ${n ? `<span style="width:22px;height:22px;border-radius:50%;background:#0f172a;color:#fff;display:grid;place-items:center;font-weight:800;font-size:10px">${n}</span>` : ""}
            </div>`;
      }).join("")}`).join("")}
        <div></div>${[1, 2, 3, 4, 5].map(p => `<div style="text-align:center;color:#94a3b8;font-weight:700">${p}</div>`).join("")}
      </div>
      <div class="flex between mt10 f11 muted"><span>← Dampak</span><span>Probabilitas →</span></div>
      <div class="flex gap10 mt10 f11"><span class="flex center gap6"><i style="width:9px;height:9px;background:#dcfce7;border-radius:2px;display:inline-block"></i>Rendah</span>
        <span class="flex center gap6"><i style="width:9px;height:9px;background:#fef3c7;border-radius:2px;display:inline-block"></i>Sedang</span>
        <span class="flex center gap6"><i style="width:9px;height:9px;background:#fecaca;border-radius:2px;display:inline-block"></i>Tinggi</span></div>`
    })}
      ${card({
      title: "Risiko Tertinggi", sub: "Butuh perhatian",
      body: high.sort((a, b) => b.score - a.score).map(r => `<div class="list-row" style="align-items:flex-start">
        <div class="dot-ic" style="background:var(--danger-bg);font-weight:800;font-size:11px">${r.score}</div>
        <div style="flex:1"><div class="strong f11">${esc(r.category)} · ${DB.proj(r.project).code}</div>
        <div class="sub" style="margin-top:2px">${esc(r.desc)}</div>
        <div class="f11 ok-t mt6">✔ ${esc(r.mitigation)}</div></div></div>`).join("")
    })}
    </div>
    ${card({
      title: "Register Risiko Lengkap", sub: "Rencana mitigasi & kontinjensi", pad: false, cls: "mt14",
      body: table([
        { label: "ID", render: r => `<span class="mono f11">${r.id}</span>` },
        { label: "Proyek", render: r => `<span class="f11 strong">${DB.proj(r.project).code}</span>` },
        { label: "Kategori", render: r => chip(r.category, "gray") },
        { label: "Risiko", render: r => `<span class="f12">${esc(r.desc)}</span>` },
        { label: "P", cls: "c", render: r => `<span class="mono">${r.prob}</span>` },
        { label: "D", cls: "c", render: r => `<span class="mono">${r.impact}</span>` },
        { label: "Skor", cls: "c", render: r => `<b class="mono ${r.score >= 15 ? "danger-t" : r.score >= 9 ? "warn-t" : "ok-t"}">${r.score}</b>` },
        { label: "Level", cls: "c", render: r => chip(r.level, r.level === "Tinggi" ? "danger" : r.level === "Sedang" ? "warn" : "ok") },
        { label: "Mitigasi", render: r => `<span class="f11">${esc(r.mitigation)}</span>` },
        { label: "Owner", render: r => `<span class="f11">${DB.emp(r.owner).name.split(" ")[0]}</span>` }
      ], DB.RISKS)
    })}`;
  }
});
