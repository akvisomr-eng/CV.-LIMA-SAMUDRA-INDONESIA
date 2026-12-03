/* ================= AI ASSISTANT ================= */
navGroup("Intelijen & Kontrol");

route("ai", {
  label: "AI Assistant", group: "Intelijen & Kontrol", icon: "✦", badge: "AI", badgeCls: "gold",
  render() {
    return `${pageHead("AI Assistant — Tanya Data Perusahaan", "Asisten cerdas yang membaca seluruh data CRM, proyek, keuangan & SDM", `
      <button class="btn" onclick="toast('Riwayat percakapan dibersihkan')">🗑 Bersihkan</button>`)}
    <div class="grid g-2-1">
      ${card({
      title: "Percakapan", sub: "Contoh pertanyaan nyata yang bisa dijawab",
      body: `<div id="aiChat" style="min-height:300px;max-height:460px;overflow-y:auto">
        <div class="flex gap10" style="margin-bottom:14px">
          <div class="dot-ic" style="background:var(--navy);color:#fff;font-size:13px">✦</div>
          <div style="flex:1;background:#f8fafc;border-radius:11px;padding:11px 13px">
            <div class="f12">Selamat pagi Pak Purwanto. Saya sudah membaca seluruh data LSI hari ini — 7 proyek, 8 peluang, 20 karyawan, 28 SKU material. 
            Apa yang ingin Bapak ketahui?</div>
          </div>
        </div>
        <div id="aiMsgs"></div>
      </div>
      <div class="divider"></div>
      <div class="flex gap6">
        <input type="text" id="aiInput" placeholder="Tanya apa saja tentang data perusahaan…" onkeydown="if(event.key==='Enter')aiAsk()">
        <button class="btn primary" onclick="aiAsk()">Kirim ➤</button>
      </div>
      <div class="pill-row mt10">
        ${DB.QUICK_SUGGESTIONS.map(q => `<span class="tag" style="cursor:pointer" onclick="aiAsk('${q.replace(/'/g, "")}')">${q}</span>`).join("")}
      </div>`
    })}
      ${card({
      title: "Kemampuan Asisten", sub: "Bukan chatbot biasa",
      body: [
        ["📊", "Analisis margin & deviasi", "Deteksi proyek dengan risiko overrun biaya"],
        ["📦", "Cek stok & prediksi kebutuhan", "Hitung kebutuhan material dari progres pekerjaan"],
        ["👷", "Produktivitas SDM", "Bandingkan mandays vs volume pekerjaan"],
        ["💰", "Proyeksi kas", "Simulasi jika termin tertunda 2 pekan"],
        ["📝", "Drafting dokumen", "Buat proposal, RAB awal, laporan harian"],
        ["⚠", "Early warning", "Alert sebelum masalah jadi krisis"]
      ].map(([i, t, d]) => `<div class="list-row" style="padding:8px 0">
        <div class="dot-ic" style="background:#eef2f7">${i}</div>
        <div style="flex:1"><div class="strong f11">${t}</div><div class="sub">${d}</div></div></div>`).join("") +
        `<div class="divider"></div>
        <div class="small-caps">Kesehatan Data</div>
        <div class="flex between f11 mt6"><span>Kelengkapan data</span><b>96%</b></div>
        <div class="mt6">${bar(96, "gold")}</div>
        <div class="hint mt6">Semakin lengkap data diinput, semakin akurat jawaban AI.</div>`
    })}
    </div>`;
  }
});

function aiAsk(forced) {
  const input = document.getElementById("aiInput");
  const q = forced || (input ? input.value.trim() : "");
  if (!q) return;
  if (input) input.value = "";
  const msgs = document.getElementById("aiMsgs");
  if (!msgs) { go("ai"); setTimeout(() => aiAsk(q), 260); return; }
  msgs.insertAdjacentHTML("beforeend", `<div class="flex gap10" style="margin-bottom:14px;justify-content:flex-end">
    <div style="background:var(--navy);color:#fff;border-radius:11px 11px 3px 11px;padding:9px 13px;max-width:80%"><div class="f12">${esc(q)}</div></div>
    ${av("Purwanto")}</div>`);
  const answer = aiAnswer(q);
  setTimeout(() => {
    msgs.insertAdjacentHTML("beforeend", `<div class="flex gap10" style="margin-bottom:14px">
      <div class="dot-ic" style="background:var(--navy);color:#fff">✦</div>
      <div style="flex:1;background:#f8fafc;border-radius:11px 11px 11px 3px;padding:11px 13px;max-width:92%">
        <div class="f12">${answer}</div>
        <div class="flex gap6 mt10"><button class="btn sm" onclick="toast('Jawaban disalin')">Salin</button>
        <button class="btn sm" onclick="toast('Laporan dibuat dari jawaban ini','ok')">Buat Laporan</button></div>
      </div></div>`);
    const c = document.getElementById("aiChat");
    if (c) c.scrollTop = c.scrollHeight;
  }, 420);
  const c = document.getElementById("aiChat");
  if (c) c.scrollTop = c.scrollHeight;
}

function aiAnswer(q) {
  const s = q.toLowerCase();
  if (s.includes("margin")) {
    const risky = DB.PROJECTS.filter(p => p.contract > 0 && DB.projectMargin(p) < 15 && p.status !== "Tender");
    return `<b>Ada ${risky.length} proyek dengan margin di bawah 15%:</b>
      ${risky.map(p => `<div style="margin-top:6px">• <b>${esc(p.name.slice(0, 40))}</b> — margin ${fmt.pct(DB.projectMargin(p))}, serapan biaya ${fmt.pct(p.spent / p.budget * 100, 0)} vs progres fisik ${p.progress}%</div>`).join("")}
      <div style="margin-top:8px;color:#b45309">⚠ Rekomendasi: review harga satuan upah & lakukan value engineering pada pekerjaan replating. Potensi penghematan ${fmt.rupiah(185000000, true)}.</div>`;
  }
  if (s.includes("stok") || s.includes("material")) {
    const low = DB.lowStock();
    return `<b>${low.length} material di bawah stok minimum:</b>
      <table style="width:100%;margin-top:6px;font-size:11px"><tr><th style="text-align:left">Material</th><th style="text-align:right">Stok</th><th style="text-align:right">Min</th></tr>
      ${low.map(m => `<tr><td style="text-align:left">${esc(m.name.slice(0, 28))}</td><td style="text-align:right"><b style="color:#dc2626">${m.stock}</b></td><td style="text-align:right">${m.min}</td></tr>`).join("")}</table>
      <div style="margin-top:6px">Total kebutuhan reorder: ${fmt.rupiah(low.reduce((a, m) => a + (m.max - m.stock) * m.price, 0), true)}. 
      Saya bisa buatkan PR massal sekarang.</div>`;
  }
  if (s.includes("lembur") || s.includes("overtime")) {
    const ot = DB.OVERTIME;
    const total = ot.reduce((a, o) => a + o.hours, 0);
    return `<b>Lembur minggu ini: ${total} jam dari ${new Set(ot.map(o => o.emp)).size} karyawan.</b>
      ${ot.map(o => `<div style="margin-top:4px">• ${esc(DB.emp(o.emp).name)} — ${o.hours} jam (${fmt.fmtDate(o.date)}) ${o.status === "Menunggu" ? '<span style="color:#b45309">[menunggu approval]</span>' : "✓"}</div>`).join("")}
      <div style="margin-top:8px">Estimasi biaya lembur: <b>${fmt.rupiah(ot.reduce((a, o) => a + o.hours * (DB.emp(o.emp).base / 173) * o.rate, 0))}</b></div>`;
  }
  if (s.includes("risiko")) {
    const r = DB.RISKS.filter(x => x.level === "Tinggi");
    return `<b>${r.length} risiko tinggi teridentifikasi:</b>
      ${r.map(x => `<div style="margin-top:6px">• ${esc(x.desc)} — <b>${DB.proj(x.project).code}</b> (skor ${x.score})<br><span style="color:#15803d">Mitigasi: ${esc(x.mitigation)}</span></div>`).join("")}`;
  }
  if (s.includes("ar") || s.includes("piutang") || s.includes("jatuh tempo")) {
    const od = DB.INVOICES.filter(i => i.status === "Jatuh Tempo" || (i.status !== "Lunas" && i.due <= fmt.iso(new Date())));
    const open = DB.INVOICES.filter(i => i.status !== "Lunas");
    return `<b>Total piutang terbuka: ${fmt.rupiah(open.reduce((a, i) => a + i.value - i.paid, 0), true)}</b> dari ${open.length} invoice.
      ${od.length ? `<div style="margin-top:6px;color:#b91c1c">⚠ ${od.length} invoice sudah/akan jatuh tempo:</div>` : ""}
      ${od.map(i => `<div style="margin-top:4px">• ${i.id} — ${esc(DB.cust(i.customer).name.slice(0, 28))} — <b>${fmt.rupiah(i.value - i.paid, true)}</b> (due ${fmt.fmtDate(i.due)})</div>`).join("")}
      <div style="margin-top:8px">Saran: kirim reminder ke bagian keuangan pelanggan hari ini, sertakan BA progres terbaru sebagai dasar penagihan.</div>`;
  }
  if (s.includes("proyek") && (s.includes("terlambat") || s.includes("kritis") || s.includes("overrun"))) {
    const crit = DB.criticalRA();
    return `<b>${crit.length} proyek terindikasi overrun biaya:</b>
      ${crit.map(p => `<div style="margin-top:6px">• <b>${esc(p.name.slice(0, 38))}</b><br>Serapan ${fmt.pct(p.spent / p.budget * 100, 0)} vs progres ${p.progress}% → potensi overrun ${fmt.rupiah(p.spent - p.budget * p.progress / 100, true)}</div>`).join("")}
      <div style="margin-top:8px">Penyebab utama pada P001: keterlambatan supply plate 12 mm. Saran: aktifkan dual sourcing dengan CV. Baja Prima Piping.</div>`;
  }
  if (s.includes("produktivitas") || s.includes("mandays") || s.includes("sdm")) {
    return `<b>Ringkasan produktivitas SDM:</b>
      <div style="margin-top:6px">• 20 karyawan aktif, 8 di antaranya tenaga produksi langsung</div>
      <div>• Rasio upah / pendapatan: <b>18,4%</b> (sehat, benchmark industri 20–25%)</div>
      <div>• Lembur 30 hari terakhir: 148 jam — terkonsentrasi di P001 (deadline docking)</div>
      <div>• Welder 6G terbatas (2 org bersertifikat) → <span style="color:#b45309">risiko bottleneck pada P003</span></div>
      <div style="margin-top:8px">Saran: percepat sertifikasi 2 welder tambahan (training BNSP 15 Des).</div>`;
  }
  if (s.includes("kas") || s.includes("cash")) {
    return `<b>Posisi kas saat ini: ${fmt.rupiah(DB.CASH.cashOnHand + DB.CASH.bank, true)}</b>
      <div style="margin-top:6px">• Mandiri: ${fmt.rupiah(2140000000, true)} · BRI: ${fmt.rupiah(685000000, true)} · BCA: ${fmt.rupiah(360000000, true)} · Kas kecil: ${fmt.rupiah(42000000, true)}</div>
      <div>• Proyeksi 4 pekan ke depan: saldo tetap di atas <b>Rp 3 M</b> kecuali termin II P003 tertunda</div>
      <div>• AR ${fmt.rupiah(DB.CASH.totalAR, true)} vs AP ${fmt.rupiah(DB.CASH.totalAP, true)} → rasio sehat <b>2,6×</b></div>
      <div style="margin-top:8px">Risiko terbesar: outflow W3 Desember Rp 1,65 M (payroll + supplier). Rekomendasi tarik termin P003 lebih awal.</div>`;
  }
  return `Saya menemukan beberapa insight terkait "<b>${esc(q)}</b>":
    <div style="margin-top:6px">• <b>Proyek:</b> ${DB.PROJECTS.filter(p => p.status === "Berjalan").length} berjalan, progres rata-rata ${fmt.pct(DB.PROJECTS.filter(p => p.status === "Berjalan").reduce((a, p) => a + p.progress, 0) / 4, 0)}</div>
    <div>• <b>Keuangan:</b> pendapatan bulan ini ${fmt.rupiah(DB.CASH.mtdRevenue, true)}, laba kotor ${fmt.rupiah(DB.CASH.mtdRevenue - DB.CASH.mtdCost, true)}</div>
    <div>• <b>Operasional:</b> ${DB.lowStock().length} SKU perlu reorder, ${DB.SAFETY_OBS.filter(x => x.status !== "Selesai").length} temuan K3 terbuka</div>
    <div style="margin-top:8px;color:#0f766e">Coba pertanyaan lebih spesifik seperti "berapa AR jatuh tempo" atau "siapa yang lembur minggu ini".</div>`;
}

/* ================= BI ANALYTICS ================= */
route("biAnalytics", {
  label: "BI & Analitik", group: "Intelijen & Kontrol", icon: "📊",
  render() {
    const C = DB.CASH;
    return `${pageHead("Business Intelligence & Analitik", "KPI perusahaan, benchmark & analisis lintas modul", `
      <div class="seg"><button class="active">YTD 2026</button><button onclick="toast('Periode Q4')">Q4</button><button onclick="toast('Periode bulan ini')">Bulan</button></div>
      <button class="btn primary" onclick="window.print()">🖨 Cetak Board Pack</button>`)}
    <div class="grid g4" style="margin-bottom:14px">
      ${kpi({ label: "Revenue YTD", value: fmt.rupiah(C.ytdRevenue, true), trend: { type: "up", text: "+18,2%" }, sub: "vs 2024 " + fmt.rupiah(48900000000, true) })}
      ${kpi({ label: "Gross Margin", value: fmt.pct((C.ytdRevenue - C.ytdCost) / C.ytdRevenue * 100), cls: "ok-t", trend: { type: "up", text: "+1,4 pts" }, sub: "Industri: 18–22%" })}
      ${kpi({ label: "Project On-time", value: "86%", trend: { type: "down", text: "-4 pts" }, sub: "6 dari 7 proyek" })}
      ${kpi({ label: "Repeat Order Rate", value: "74%", cls: "ok-t", trend: { type: "up", text: "+6 pts" }, sub: "Pelanggan kembali order" })}
    </div>
    <div class="grid g2" style="margin-bottom:14px">
      ${card({ title: "Pendapatan per Segmen Pelanggan", sub: "Distribusi YTD", body: `<div class="donut-wrap">${CH.donut([
        { v: 32, c: "#0f766e" }, { v: 28, c: "#2563eb" }, { v: 22, c: "#f0a71b" }, { v: 12, c: "#7c3aed" }, { v: 6, c: "#64748b" }
      ], 122, 15, "total", "57,8 M")}<div class="legend">
        <div><i style="background:#0f766e"></i>Shipyard <b>32%</b></div>
        <div><i style="background:#2563eb"></i>Offshore <b>28%</b></div>
        <div><i style="background:#f0a71b"></i>Shipping <b>22%</b></div>
        <div><i style="background:#7c3aed"></i>General Contractor <b>12%</b></div>
        <div><i style="background:#64748b"></i>Trading <b>6%</b></div></div></div>` })}
      ${card({ title: "Profitabilitas per Layanan", sub: "Margin kotor per jenis pekerjaan", body: CH.hbars([
        { k: "Overhaul Engine", v: 32, c: "#16a34a" }, { k: "Valve Installation", v: 28, c: "#0f766e" },
        { k: "Blasting & Painting", v: 24, c: "#0891b2" }, { k: "Replating & Piping", v: 21, c: "#2563eb" },
        { k: "Cleaning Tank", v: 18, c: "#f0a71b" }, { k: "General Contractor", v: 12, c: "#ea580c" }, { k: "Trading", v: 9, c: "#dc2626" }
      ], { fmt: v => v + "%" }) + `<div class="hint mt6">Layanan overhaul & valve paling menguntungkan — fokuskan marketing ke segmen offshore.</div>` })}
    </div>
    <div class="grid g3" style="margin-bottom:14px">
      ${card({ title: "Revenue per Karyawan", sub: "Produktivitas", body: `<div class="f18 b8">${fmt.rupiah(C.ytdRevenue / 20, true)}</div><div class="sub">per karyawan (YTD)</div>
        <div class="divider"></div><div class="flex between f11"><span>Benchmark industri</span><b>Rp 1,9 M</b></div>${bar(C.ytdRevenue / 20 / 1900000 * 100, "gold")}
        <div class="hint mt6">LSI di atas benchmark rata-rata galangan kecil.</div>` })}
      ${card({ title: "Cost Structure", sub: "% dari revenue", body: CH.hbars([
        { k: "Material", v: 42, c: "#0f766e" }, { k: "Upah Langsung", v: 26, c: "#f0a71b" },
        { k: "Subkon", v: 8, c: "#2563eb" }, { k: "Overhead", v: 14, c: "#7c3aed" }, { k: "Alat & Sewa", v: 10, c: "#0891b2" }
      ], { fmt: v => v + "%" }) })}
      ${card({ title: "Customer Lifetime Value", sub: "Top 5 pelanggan", body: DB.CUSTOMERS.slice(0, 5).map((c, i) => `<div class="flex between f11" style="padding:4px 0">
        <span style="max-width:120px;overflow:hidden;text-overflow:ellipsis;white-space:nowrap">${i + 1}. ${esc(c.name.replace(/^PT\.\s*/, ""))}</span>
        <b class="mono">${fmt.rupiah((5 - i) * 1.2e9 + c.outstanding, true)}</b></div>`).join("") +
        `<div class="divider"></div><div class="hint">Top 3 pelanggan menyumbang 61% pendapatan → risiko konsentrasi. Diversifikasi segmen trading disarankan.</div>` })}
    </div>
    ${card({
      title: "Balanced Scorecard", sub: "Perspektif keuangan, pelanggan, proses, pembelajaran",
      body: `<div class="grid g4" style="gap:12px">
        ${[["Keuangan", 88, "#0f766e", "Revenue +18% · margin 23,6%"],
        ["Pelanggan", 82, "#2563eb", "Repeat order 74% · NPS 68"],
        ["Proses Internal", 76, "#f0a71b", "On-time 86% · defect 1,2%"],
        ["Pembelajaran & Pertumbuhan", 68, "#7c3aed", "Sertifikasi 88% · training 25 org"]].map(([n, v, c, d]) => `
          <div class="card" style="padding:14px;text-align:center">
            ${CH.ring(v, 74, c)}
            <div class="f12 b7 mt6">${n}</div><div class="sub" style="line-height:1.35">${d}</div>
          </div>`).join("")}
      </div>`
    })}`;
  }
});

/* ================= AUDIT TRAIL ================= */
route("audit", {
  label: "Audit Trail & Approval", group: "Intelijen & Kontrol", icon: "🔍", badge: "BARU", badgeCls: "gold",
  render() {
    const logs = [
      { t: "2026-12-03 08:42", u: "E003", a: "APPROVE", m: "Finance", d: "Menyetujui PO-0895 senilai Rp 31,8 Jt", ip: "10.0.1.24" },
      { t: "2026-12-03 08:15", u: "E009", a: "CREATE", m: "Project", d: "Input laporan harian P001 (progres +2%)", ip: "Mobile · Lamongan" },
      { t: "2026-12-03 07:58", u: "E012", a: "UPDATE", m: "HRD", d: "Mengubah data gaji E013 (koreksi tunjangan)", ip: "10.0.1.31" },
      { t: "2026-12-03 07:30", u: "E019", a: "ISSUE", m: "Warehouse", d: "Pengeluaran material Plate 10mm 12 lembar → P001", ip: "10.0.1.18" },
      { t: "2026-12-02 17:12", u: "E004", a: "CREATE", m: "Purchasing", d: "Membuat PR-0448 (Abrasive G25 40 sak)", ip: "10.0.1.22" },
      { t: "2026-12-02 16:40", u: "E008", a: "UPDATE", m: "Project", d: "Mengubah budget P003 dari 4,7 M → 4,9 M", ip: "Mobile · Surabaya" },
      { t: "2026-12-02 15:05", u: "E002", a: "APPROVE", m: "Project", d: "Menyetujui VO-003 senilai Rp 285 Jt", ip: "10.0.1.11" },
      { t: "2026-12-02 11:22", u: "E006", a: "CREATE", m: "QC", d: "Upload report NDT Radiography P001", ip: "10.0.1.44" },
      { t: "2026-12-02 09:10", u: "E001", a: "LOGIN", m: "System", d: "Login dari perangkat baru (terverifikasi OTP)", ip: "10.0.1.2" },
      { t: "2026-12-01 16:55", u: "E003", a: "DELETE", m: "Finance", d: "Menghapus draft invoice (duplikasi)", ip: "10.0.1.24" }
    ];
    const col = a => a === "APPROVE" ? "ok" : a === "DELETE" ? "danger" : a === "CREATE" ? "info" : a === "LOGIN" ? "gray" : "warn";
    return `${pageHead("Audit Trail & Alur Approval", "Setiap perubahan data tercatat permanen — siap audit BPK/KAP & due diligence", `
      <button class="btn" onclick="toast('Audit log diexport (CSV)')">⬇ Export Log</button>
      <button class="btn primary" onclick="toast('Konfigurasi approval dibuka')">⚙ Atur Approval</button>`)}
    <div class="grid g4" style="margin-bottom:14px">
      ${kpi({ label: "Aktivitas Hari Ini", value: 42, sub: "Semua tercatat" })}
      ${kpi({ label: "Menunggu Approval", value: 9, cls: "warn-t", sub: "PO, cuti, VO, expense" })}
      ${kpi({ label: "Rata-rata Waktu Approval", value: "4,2 jam", cls: "ok-t", sub: "Target < 8 jam" })}
      ${kpi({ label: "Anomali Terdeteksi", value: 1, cls: "warn-t", sub: "Perubahan budget > 3%" })}
    </div>
    <div class="grid g-2-1">
      ${card({
      title: "Log Aktivitas Sistem", sub: "Immutable — tidak dapat diubah/dihapus", pad: false,
      body: table([
        { label: "Waktu", render: l => `<span class="mono f10">${l.t}</span>` },
        { label: "User", render: l => avCell(DB.emp(l.u).name, DB.emp(l.u).pos) },
        { label: "Aksi", cls: "c", render: l => chip(l.a, col(l.a)) },
        { label: "Modul", render: l => `<span class="tag">${l.m}</span>` },
        { label: "Detail", render: l => `<span class="f11">${esc(l.d)}</span>` },
        { label: "IP / Device", render: l => `<span class="sub">${esc(l.ip)}</span>` }
      ], logs)
    })}
      ${card({
      title: "Antrean Approval Saya", sub: "Direktur Utama",
      body: [
        { t: "PO-0897 · Valve Nusantara", s: "Rp 28,5 Jt · P002", c: "danger" },
        { t: "PO-0898 · Grit Abrasive Sragen", s: "Rp 9,6 Jt · P003", c: "danger" },
        { t: "VO-003 · Revisi blocking P003", s: "Rp 285 Jt · +9 hari", c: "danger" },
        { t: "Cuti E013", s: "1 hari · 8 Des", c: "warn" },
        { t: "Expense EXP-4", s: "Rp 7,8 Jt · maintenance", c: "warn" },
        { t: "Purchase Request PR-0449", s: "Rp 12,4 Jt", c: "warn" }
      ].map(a => `<div class="list-row" style="padding:8px 0">
        <div class="dot-ic" style="background:var(--${a.c}-bg)">${a.c === "danger" ? "!" : "?"}</div>
        <div style="flex:1"><div class="strong f11">${esc(a.t)}</div><div class="sub">${esc(a.s)}</div></div>
        <div class="flex gap6">
          <button class="btn sm primary" onclick="toast('Disetujui','ok')">✓</button>
          <button class="btn sm" onclick="toast('Ditolak','danger')">✕</button></div></div>`).join("")
    })}
    </div>
    ${card({
      title: "Alur Approval Berjenjang", sub: "Otomatis berdasarkan nilai transaksi", cls: "mt14",
      body: `<div class="flex gap14 wrap">
        ${[["< Rp 10 Jt", "Atasan Langsung", "info"], ["Rp 10–50 Jt", "Kepala Divisi", "teal"], ["Rp 50–250 Jt", "General Manager", "gold"], ["> Rp 250 Jt", "Direktur Utama", "danger"]].map(([v, a, c]) =>
      `<div class="card" style="padding:12px 15px;min-width:170px">
            <div class="small-caps">${v}</div><div class="f12 b7 mt6">${a}</div>
            <div class="mt6">${chip("1 approver", c)}</div></div>`).join("")}
      </div>
      <div class="hint mt10">Eskalasi otomatis jika approval tidak dilakukan dalam 8 jam kerja — notifikasi dikirim ke level berikutnya.</div>`
    })}`;
  }
});

/* ================= MOBILE PELAKSANA ================= */
route("mobilePreview", {
  label: "Mobile Pelaksana (PWA)", group: "Intelijen & Kontrol", icon: "📱",
  render() {
    return `${pageHead("Aplikasi Mobile Pelaksana", "PWA offline-first untuk Site Manager, Project Manager, Mandor & QC", `
      <a class="btn" href="mobile/index.html" target="_blank">↗ Buka Aplikasi</a>
      <button class="btn primary" onclick="toast('QR code dipindai — aplikasi siap dipasang di HP lapangan','ok')">📲 QR Install</button>`)}
    <div class="grid g-2-1" style="align-items:start">
      <div class="grid" style="gap:14px">
        ${card({
      title: "Fitur Mobile Pelaksana", sub: "Dirancang untuk kondisi lapangan: sarung tangan, sinar matahari, sinyal lemah", pad: true,
      body: `<div class="grid g2" style="gap:10px">
        ${[["📷", "Laporan Harian + Foto", "Foto ber-geo-tag & timestamp, kompres otomatis"],
        ["📴", "Offline-first", "Input tetap jalan tanpa sinyal, sinkron otomatis saat online"],
        ["⏱", "Absensi Selfie + GPS", "Presensi pekerja lapangan terverifikasi lokasi"],
        ["📊", "Input Progres per Item", "Update bobot RAB langsung dari HP"],
        ["⚠", "Lapor Bahaya (SOR)", "Safety observation dengan 3 tap"],
        ["✅", "Checklist QC & ITP", "Inspeksi sesuai standar dengan tanda tangan digital"],
        ["📦", "Permintaan Material", "Request material langsung ke gudang site"],
        ["📄", "Permit to Work", "Izin kerja digital, approval atasan di HP"],
        ["📸", "Time-lapse Progres", "Foto harian otomatis jadi video progres"],
        ["🔔", "Notifikasi Deadline", "Alert milestone & cuaca buruk"]].map(([i, t, d]) => `
          <div class="flex gap10" style="padding:9px 0"><div class="dot-ic" style="background:#eef2f7">${i}</div>
          <div><div class="strong f12">${t}</div><div class="sub" style="line-height:1.4">${d}</div></div></div>`).join("")}
      </div>`
    })}
        ${card({
      title: "Alur Kerja Lapangan → Kantor", sub: "Data satu kali input, otomatis sampai laporan direksi",
      body: `<div class="flex gap10 wrap center">
        ${[["Mandor", "Input laporan + foto"], ["Site Manager", "Verifikasi & approve"], ["PM", "Validasi progres & biaya"], ["Kantor", "Payroll, invoice, laporan"]].map(([r, d], i) => `
          <div class="flex center gap10">
            <div class="card" style="padding:10px 14px;text-align:center;min-width:130px">
              <div class="f11 b7">${r}</div><div class="sub">${d}</div></div>
            ${i < 3 ? `<span style="font-size:16px;color:#cbd5e1">→</span>` : ""}
          </div>`).join("")}
      </div>
      <div class="divider"></div>
      <div class="grid g3" style="gap:10px">
        <div><div class="small-caps">Tanpa aplikasi</div><div class="f12 mt6">Laporan via WA & foto di galeri HP → rekap manual 2–3 hari, sering hilang, tidak bisa diaudit.</div></div>
        <div><div class="small-caps">Dengan aplikasi</div><div class="f12 mt6">Real-time, ter-geo-tag, otomatis masuk kurva-S, langsung jadi dasar tagihan termin.</div></div>
        <div><div class="small-caps">Dampak</div><div class="f12 mt6">Penagihan lebih cepat 5–7 hari → cash flow membaik, sengketa progres turun.</div></div>
      </div>`
    })}
      </div>
      <div class="card card-pad" style="display:flex;flex-direction:column;align-items:center;gap:14px;position:sticky;top:74px">
        <div class="small-caps">Pratinjau Langsung</div>
        <div class="phone"><div class="phone-in">
          <div class="phone-notch"></div>
          <div style="background:var(--navy);color:#fff;padding:34px 14px 12px">
            <div class="flex between center"><div><div style="font-size:8.5px;opacity:.7;letter-spacing:1px">SELAMAT PAGI</div>
              <div class="f12 b7">Bambang Sujarwo</div><div style="font-size:8.5px;opacity:.7">Site Manager · Lamongan</div></div>
              <div class="av" style="background:rgba(255,255,255,.2)">BS</div></div>
          </div>
          <div class="phone-body">
            <div class="card" style="padding:10px;margin-bottom:8px;border-left:3px solid var(--gold)">
              <div style="font-size:8.5px;color:#64748b">PROYEK AKTIF</div>
              <div style="font-size:10.5px;font-weight:700;line-height:1.3">Docking Repair KM. Samudra Line 3</div>
              <div style="margin-top:6px">${bar(68, "gold", "thin")}</div>
              <div class="flex between" style="font-size:8px;color:#64748b;margin-top:3px"><span>Progres 68%</span><span>20 Des 2026</span></div>
            </div>
            <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px">
              ${[["📷", "Lapor Harian"], ["⏱", "Absensi"], ["⚠", "Lapor K3"], ["📦", "Minta Material"], ["✅", "Checklist QC"], ["📄", "Permit Kerja"]].map(([i, t]) => `
                <div class="card" style="padding:9px;text-align:center">
                  <div style="font-size:15px">${i}</div><div style="font-size:8px;font-weight:600;margin-top:2px;line-height:1.2">${t}</div></div>`).join("")}
            </div>
            <div class="card" style="padding:9px;margin-top:8px">
              <div style="font-size:8.5px;color:#64748b;font-weight:700">TUGAS HARI INI</div>
              ${["Blasting area bottom (60%)", "Coating primer zone A", "Laporan QC replating"].map(t => `
                <div class="flex gap6 center" style="margin-top:5px"><span style="width:8px;height:8px;border:1.5px solid #cbd5e1;border-radius:3px;display:inline-block"></span>
                <span style="font-size:8.5px">${t}</span></div>`).join("")}
            </div>
            <div class="card" style="padding:9px;margin-top:8px;background:#fffbeb;border-color:#fde68a">
              <div class="flex gap6"><span>⚠️</span><div style="font-size:8px;line-height:1.4"><b>Peringatan cuaca</b><br>Hujan diperkirakan 14:00 — jadwalkan coating sebelum 13:00.</div></div>
            </div>
          </div>
          <div class="phone-nav">
            <div class="active"><span>🏠</span>Beranda</div><div><span>📋</span>Proyek</div>
            <div><span>➕</span>Lapor</div><div><span>🔔</span>Notif</div><div><span>👤</span>Profil</div>
          </div>
        </div></div>
        <a class="btn teal" href="mobile/index.html" target="_blank" style="width:100%;justify-content:center">📱 Buka Versi Interaktif</a>
        <div class="hint tc">Bisa dipasang di Android via Chrome → "Add to Home Screen"</div>
      </div>
    </div>`;
  }
});

/* ================= SETTINGS & ROADMAP ================= */
route("settings", {
  label: "Pengaturan & Roadmap", group: "Intelijen & Kontrol", icon: "⚙",
  render() {
    return `${pageHead("Pengaturan Sistem & Roadmap", "Konfigurasi perusahaan, hak akses, integrasi & rencana pengembangan", "")}
    <div class="grid g2">
      ${card({ title: "Profil Perusahaan", sub: "Data legal & branding", body: `
        <div class="field"><label>Nama Perusahaan</label><input type="text" value="${DB.COMPANY.name}"></div>
        <div class="field"><label>Alamat</label><textarea style="min-height:56px">${DB.COMPANY.address}</textarea></div>
        <div class="grid g2" style="gap:12px">
          <div class="field"><label>Telepon</label><input type="text" value="${DB.COMPANY.phone}"></div>
          <div class="field"><label>Email</label><input type="text" value="${DB.COMPANY.email}"></div>
        </div>
        <div class="grid g2" style="gap:12px">
          <div class="field"><label>NIB</label><input type="text" value="${DB.COMPANY.nib}"></div>
          <div class="field"><label>NPWP</label><input type="text" value="${DB.COMPANY.npwp}"></div>
        </div>
        <div class="grid g2" style="gap:12px">
          <div class="field"><label>Direktur Utama</label><input type="text" value="${DB.COMPANY.direktur}"></div>
          <div class="field"><label>Komisaris</label><input type="text" value="${DB.COMPANY.komisaris}"></div>
        </div>
        <button class="btn primary" onclick="toast('Profil perusahaan disimpan','ok')">Simpan Perubahan</button>` })}
      ${card({ title: "Integrasi & Otomasi", sub: "Koneksi ke layanan eksternal", body: `
        ${[["💬", "WhatsApp Business API", "Kirim invoice, slip gaji, reminder ke pelanggan & karyawan", true],
        ["🏦", "Bank API (BCA/BRI/Mandiri)", "Rekonsiliasi otomatis & transfer payroll massal", true],
        ["📧", "Email & SMTP", "Notifikasi dokumen otomatis", true],
        ["☁", "Google Drive Backup", "Backup harian dokumen & foto proyek", true],
        ["🧾", "e-Faktur DJP Online", "Export faktur pajak & SPT", false],
        ["📊", "Accounting Sync (Accurate)", "Sinkronisasi jurnal", false],
        ["📱", "Mobile PWA Pelaksana", "Aplikasi lapangan offline-first", true],
        ["🔗", "Supabase (Database)", "PostgreSQL + Auth + Storage + Realtime", true]].map(([i, t, d, on]) => `
          <div class="list-row"><div class="dot-ic" style="background:#eef2f7">${i}</div>
          <div style="flex:1"><div class="strong f11">${t}</div><div class="sub">${d}</div></div>
          ${on ? chip("Aktif", "ok") : `<button class="btn sm" onclick="toast('Menghubungkan ${t}…')">Hubungkan</button>`}</div>`).join("")}` })}
    </div>
    <div class="grid g2 mt14">
      ${card({ title: "Hak Akses & Peran", sub: "RBAC — role based access control", pad: false, body: table([
        { label: "Peran", render: r => `<span class="strong f11">${r.n}</span><div class="sub">${r.d}</div>` },
        { label: "Modul", render: r => `<span class="f11">${r.m}</span>` },
        { label: "Karyawan", cls: "c", render: r => `<span class="mono">${r.c}</span>` }
      ], [
        { n: "Direktur Utama", d: "Akses penuh + approval > 250 Jt", m: "Semua", c: 1 },
        { n: "General Manager", d: "Akses penuh operasional", m: "Semua kecuali payroll", c: 1 },
        { n: "Kepala Divisi", d: "Modul divisi + approval < 50 Jt", m: "Terbatas", c: 5 },
        { n: "Project Manager", d: "Proyek yang dipegang", m: "Project, RAB, Progres", c: 3 },
        { n: "Site Manager / Mandor", d: "Mobile saja", m: "Laporan harian, K3", c: 8 },
        { n: "Staf Finance", d: "ERP & payroll", m: "Finance, AR/AP", c: 3 },
        { n: "Auditor (read-only)", d: "KAP / BPK", m: "Lihat + audit trail", c: 0 }
      ]) })}
      ${card({ title: "Roadmap Pengembangan", sub: "Fase berikutnya", body: `
        <div class="list-row"><div class="dot-ic" style="background:var(--ok-bg)">✓</div><div style="flex:1"><div class="strong f11">Fase 1 — Core Suite</div><div class="sub">CRM, ERP, HRD, Payroll, Warehouse, Project (bulan ini)</div></div>${chip("Selesai", "ok")}</div>
        <div class="list-row"><div class="dot-ic" style="background:var(--info-bg)">2</div><div style="flex:1"><div class="strong f11">Fase 2 — Mobile & AI</div><div class="sub">PWA pelaksana, AI assistant, approval digital</div></div>${chip("Berjalan", "info")}</div>
        <div class="list-row"><div class="dot-ic" style="background:#eef2f7">3</div><div style="flex:1"><div class="strong f11">Fase 3 — IoT & Sensor</div><div class="sub">Sensor coating, GPS alat berat, dashboard galangan</div></div>${chip("Q1 2026", "gray")}</div>
        <div class="list-row"><div class="dot-ic" style="background:#eef2f7">4</div><div style="flex:1"><div class="strong f11">Fase 4 — Vendor Portal</div><div class="sub">Supplier & subkon input sendiri sebagai penawaran</div></div>${chip("Q2 2026", "gray")}</div>
        <div class="list-row"><div class="dot-ic" style="background:#eef2f7">5</div><div style="flex:1"><div class="strong f11">Fase 5 — Prediktif</div><div class="sub">Prediksi biaya kapal, maintenance prediktif, benchmark harga</div></div>${chip("Q3 2026", "gray")}</div>` })}
    </div>`;
  }
});

/* ================= EXPORT HELPERS ================= */
function exportCSV(what) {
  let rows = [], name = "export";
  if (what === "customers") { rows = [["Kode", "Nama", "Kota", "PIC", "Limit", "Outstanding"], ...DB.CUSTOMERS.map(c => [c.code, c.name, c.city, c.pic, c.limit, c.outstanding])]; name = "customers"; }
  if (what === "projects") { rows = [["Kode", "Nama", "Kontrak", "Budget", "Progres", "Status"], ...DB.PROJECTS.map(p => [p.code, p.name, p.contract, p.budget, p.progress, p.status])]; name = "projects"; }
  if (what === "employees") { rows = [["NIP", "Nama", "Jabatan", "Divisi", "Status", "Gaji"], ...DB.EMPLOYEES.map(e => [e.nip, e.name, e.pos, DB.div(e.div).name, e.status, e.base])]; name = "employees"; }
  const csv = rows.map(r => r.map(v => `"${String(v ?? "").replace(/"/g, '""')}"`).join(",")).join("\r\n");
  const blob = new Blob(["\uFEFF" + csv], { type: "text/csv;charset=utf-8" });
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob); a.download = `LSI-${name}.csv`; a.click();
  toast("File CSV diunduh: LSI-" + name + ".csv", "ok");
}
window.exportCSV = exportCSV;
