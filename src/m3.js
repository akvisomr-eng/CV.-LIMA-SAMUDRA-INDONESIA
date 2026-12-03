/* ================= MODULE: ERP / FINANCE ================= */
navGroup("ERP & Keuangan");

route("finance", {
  label: "Dashboard Keuangan", group: "ERP & Keuangan", icon: "💵",
  render() {
    const C = DB.CASH, pnl = C.pnl;
    const opexTotal = pnl.opex.reduce((a, o) => a + o.v, 0);
    const grossProfit = pnl.revenue - pnl.cogs;
    const ebitda = grossProfit - opexTotal;
    const netProfit = ebitda + pnl.other;
    return `${pageHead("Dashboard Keuangan", "Posisi kas, laba rugi & kesehatan finansial perusahaan", `
      <button class="btn" onclick="go('arAp')">AR / AP</button>
      <button class="btn" onclick="go('cashflow')">Cash Flow</button>
      <button class="btn primary" onclick="openJournal()">+ Jurnal Umum</button>`)}
    <div class="grid g5" style="margin-bottom:14px">
      ${kpi({ label: "Kas & Bank", value: fmt.rupiah(C.cashOnHand + C.bank, true), cls: "ok-t", sub: "4 rekening aktif", icon: "💵" })}
      ${kpi({ label: "Piutang (AR)", value: fmt.rupiah(C.totalAR, true), cls: "warn-t", sub: DB.INVOICES.filter(i => i.paid < i.value).length + " invoice terbuka", icon: "📥" })}
      ${kpi({ label: "Hutang (AP)", value: fmt.rupiah(C.totalAP, true), sub: "Ke supplier", icon: "📤" })}
      ${kpi({ label: "Pendapatan YTD", value: fmt.rupiah(C.ytdRevenue, true), cls: "ok-t", sub: "Target " + fmt.rupiah(62000000000, true), icon: "📈" })}
      ${kpi({ label: "Laba Bersih YTD", value: fmt.rupiah(C.ytdRevenue - C.ytdCost, true), cls: "ok-t", sub: "Margin " + fmt.pct((C.ytdRevenue - C.ytdCost) / C.ytdRevenue * 100, 0), icon: "✦" })}
    </div>
    <div class="grid g-3-2" style="margin-bottom:14px">
      ${card({
      title: "Laba Rugi Bulan Berjalan", sub: "Desember 2026 (s.d. hari ini)", pad: false,
      body: `<div style="padding:14px 18px">
        <div class="flex between f12" style="padding:5px 0"><span>Pendapatan</span><b class="mono">${fmt.rupiah(pnl.revenue)}</b></div>
        <div class="flex between f12" style="padding:5px 0;color:var(--muted)"><span>Harga Pokok Pendapatan (COGS)</span><b class="mono">(${fmt.rupiah(pnl.cogs)})</b></div>
        <div class="flex between f12 b7" style="padding:6px 0;border-top:1px solid var(--line)"><span>LABA KOTOR</span><b class="mono ok-t">${fmt.rupiah(grossProfit)}</b></div>
        <div class="small-caps mt10">Beban Operasional</div>
        ${pnl.opex.map(o => `<div class="flex between f11" style="padding:3px 0;color:var(--ink-2)"><span style="padding-left:10px">${o.name}</span><span class="mono">${fmt.rupiah(o.v)}</span></div>`).join("")}
        <div class="flex between f12 b7" style="padding:6px 0;border-top:1px solid var(--line)"><span>EBITDA</span><b class="mono">${fmt.rupiah(ebitda)}</b></div>
        <div class="flex between f11" style="padding:3px 0"><span>Pendapatan lain-lain</span><span class="mono">${fmt.rupiah(pnl.other)}</span></div>
        <div class="flex between b8" style="padding:8px 0;border-top:2px solid var(--navy);margin-top:4px"><span class="f13">LABA BERSIH</span><b class="mono f15 ok-t">${fmt.rupiah(netProfit)}</b></div>
        <div class="hint">Net margin ${fmt.pct(netProfit / pnl.revenue * 100, 1)} · Gross margin ${fmt.pct(grossProfit / pnl.revenue * 100, 1)}</div>
      </div>`
    })}
      ${card({
      title: "Rekening Bank", sub: "Saldo real-time (rekonsiliasi harian)",
      body: C.bankAccounts.map(b => `<div class="list-row">
        <div class="dot-ic" style="background:${b.type === "Petty Cash" ? "var(--warn-bg)" : "var(--info-bg)"}">🏦</div>
        <div style="flex:1"><div class="strong f12">${b.bank}</div><div class="sub">${b.no}</div></div>
        <div class="tr"><div class="mono b7 f12">${fmt.rupiah(b.bal, true)}</div><div class="sub">${b.type}</div></div>
      </div>`).join("") + `<div class="divider"></div>
      <div class="flex between f12 b7"><span>Total Kas & Bank</span><span class="mono ok-t">${fmt.rupiah(C.cashOnHand + C.bank)}</span></div>
      <div class="hint mt6">Rekonsiliasi terakhir: hari ini 07:00 · auto-sync bank API</div>`
    })}
    </div>
    <div class="grid g2">
      ${card({ title: "Tren Laba Kotor", sub: "Per bulan (Rp juta)", body: CH.area([{ data: C.monthly.map(m => m.rev - m.cost), color: "#0f766e" }], C.monthly.map(m => m.m), { h: 160 }) })}
      ${card({
      title: "Distribusi Beban Operasional", sub: "Bulan berjalan",
      body: `<div class="donut-wrap">${CH.donut(pnl.opex.map((o, i) => ({ v: o.v, c: CH.pal[i] })), 112, 13, "beban", fmt.rupiah(opexTotal, true).replace("Rp ", ""))}
        <div class="legend" style="flex:1">${pnl.opex.slice(0, 5).map((o, i) => `<div><i style="background:${CH.pal[i]}"></i>${o.name}<b>${fmt.pct(o.v / opexTotal * 100, 0)}</b></div>`).join("")}
        <div><i style="background:#cbd5e1"></i>Lainnya<b>${fmt.pct(pnl.opex.slice(5).reduce((a, o) => a + o.v, 0) / opexTotal * 100, 0)}</b></div></div></div>`
    })}
    </div>`;
  }
});
function openJournal() {
  openModal({
    title: "Jurnal Umum Baru", sub: "Input transaksi manual",
    body: `<div class="grid g2" style="gap:12px">
      <div class="field"><label>Tanggal</label><input type="date" value="${fmt.iso(new Date())}"></div>
      <div class="field"><label>No. Referensi</label><input type="text" placeholder="JU-2026-1201"></div>
    </div>
    <div class="field"><label>Keterangan</label><input type="text" placeholder="Deskripsi transaksi"></div>
    <div class="small-caps mt10">Baris Jurnal</div>
    <table class="mt6" style="font-size:11.5px"><thead><tr><th>Akun</th><th class="r">Debit</th><th class="r">Kredit</th></tr></thead>
      <tbody>
        <tr><td><select class="f11"><option>1-1100 Kas</option><option>1-1200 Bank</option><option>1-2100 Piutang Usaha</option><option>2-1100 Hutang Usaha</option><option>4-1100 Pendapatan Jasa</option><option>6-1100 Biaya Material</option><option>6-2100 Biaya Upah</option></select></td>
          <td><input type="number" placeholder="0"></td><td><input type="number" placeholder="0"></td></tr>
        <tr><td><select class="f11"><option>4-1100 Pendapatan Jasa</option><option>1-1200 Bank</option><option>2-1100 Hutang Usaha</option></select></td>
          <td><input type="number" placeholder="0"></td><td><input type="number" placeholder="0"></td></tr>
      </tbody></table>
    <div class="hint mt6">Jurnal harus balance (debit = kredit) sebelum dapat diposting.</div>`,
    footer: `<button class="btn" onclick="closeModal()">Batal</button><button class="btn primary" onclick="toast('Jurnal tersimpan & terposting','ok');closeModal()">Posting Jurnal</button>`
  });
}

route("arAp", {
  label: "Piutang & Hutang", group: "ERP & Keuangan", icon: "⇅",
  render() {
    const invs = DB.INVOICES;
    const paid = invs.filter(i => i.status === "Lunas");
    const open = invs.filter(i => i.status !== "Lunas");
    return `${pageHead("Piutang (AR) & Hutang (AP)", "Manajemen tagihan pelanggan & kewajiban supplier", `
      <button class="btn" onclick="toast('Export aging report')">⬇ Aging Report</button>
      <button class="btn gold" onclick="toast('Reminder tagihan dikirim via WhatsApp & email','ok')">💬 Kirim Reminder Massal</button>
      <button class="btn primary" onclick="openInvoiceForm()">+ Invoice Baru</button>`)}
    <div class="grid g5" style="margin-bottom:14px">
      ${kpi({ label: "Total Piutang", value: fmt.rupiah(open.reduce((a, i) => a + (i.value - i.paid), 0), true), cls: "warn-t", sub: open.length + " invoice terbuka" })}
      ${kpi({ label: "Jatuh Tempo", value: fmt.rupiah(invs.filter(i => i.status === "Jatuh Tempo").reduce((a, i) => a + i.value, 0), true), cls: "danger-t", sub: "Segera ditagih" })}
      ${kpi({ label: "Sudah Dibayar (YTD)", value: fmt.rupiah(paid.reduce((a, i) => a + i.paid, 0), true), cls: "ok-t", sub: paid.length + " invoice lunas" })}
      ${kpi({ label: "Total Hutang (AP)", value: fmt.rupiah(DB.CASH.totalAP, true), sub: "Ke " + DB.SUPPLIERS.length + " supplier" })}
      ${kpi({ label: "DSO", value: "38 hari", sub: "Days Sales Outstanding", trend: { type: "up", text: "-4 hari" } })}
    </div>
    <div class="tabs">
      <div class="tab active">Piutang Usaha (AR)</div><div class="tab" onclick="toast('Tab Hutang Usaha')">Hutang Usaha (AP)</div><div class="tab" onclick="toast('Tab Aging')">Aging Analysis</div>
    </div>
    ${card({
      title: "Invoice Pelanggan", sub: "Status pembayaran real-time", pad: false,
      body: table([
        { label: "No. Invoice", render: i => `<span class="mono f11 strong">${i.id}</span><div class="sub">${i.term}</div>` },
        { label: "Pelanggan", render: i => `<div class="f12 strong">${esc(DB.cust(i.customer).name)}</div><div class="sub">${DB.proj(i.project).code}</div>` },
        { label: "Tanggal", render: i => `<span class="f11">${fmt.fmtDate(i.date)}</span>` },
        { label: "Jatuh Tempo", render: i => `<span class="f11 ${i.status === "Jatuh Tempo" ? "danger-t b7" : ""}">${fmt.fmtDate(i.due)}</span>` },
        { label: "Nilai", cls: "r", render: i => `<span class="mono b7">${fmt.rupiah(i.value)}</span>` },
        { label: "Dibayar", cls: "r", render: i => `<span class="mono">${fmt.rupiah(i.paid)}</span>` },
        { label: "Sisa", cls: "r", render: i => `<span class="mono ${i.value - i.paid > 0 ? "warn-t b7" : "muted"}">${fmt.rupiah(i.value - i.paid)}</span>` },
        { label: "Progres Bayar", render: i => `<div style="min-width:80px">${pbarRow(i.paid / i.value * 100)}</div>` },
        { label: "Status", cls: "c", render: i => statusChip(i.status) },
        { label: "", cls: "c", render: i => `<button class="btn sm ghost" onclick="toast('Membuka detail invoice')">⋯</button>` }
      ], invs)
    })}
    <div class="grid g2 mt14">
      ${card({
      title: "Aging Piutang", sub: "Umur tagihan",
      body: CH.hbars([
        { k: "Current (0–30 hari)", v: 1245000000, c: "#16a34a" },
        { k: "31–60 hari", v: 625000000, c: "#f0a71b" },
        { k: "61–90 hari", v: 320500000, c: "#ea580c" },
        { k: "> 90 hari", v: 0, c: "#dc2626" }
      ], { fmt: v => fmt.rupiah(v, true) }) + `<div class="hint mt10">Tidak ada piutang macet di atas 90 hari — kebijakan kredit LSI berjalan baik.</div>`
    })}
      ${card({
      title: "Hutang ke Supplier", sub: "Jadwal pembayaran terdekat", pad: false,
      body: table([
        { label: "Supplier", render: s => `<div class="strong f11">${esc(DB.sup(s.sup).name)}</div><div class="sub">${s.po}</div>` },
        { label: "Jatuh Tempo", render: s => `<span class="f11">${fmt.fmtDate(s.due)}</span>` },
        { label: "Nilai", cls: "r", render: s => `<span class="mono f11">${fmt.rupiah(s.value, true)}</span>` }
      ], DB.PURCHASE_ORDERS.filter(p => p.status !== "Menunggu Approval").slice(0, 5))
    })}
    </div>`;
  }
});
function openInvoiceForm() {
  openModal({
    title: "Invoice Baru", sub: "Terbitkan tagihan ke pelanggan",
    body: `<div class="grid g2" style="gap:12px">
      <div class="field"><label>Pelanggan</label><select>${DB.CUSTOMERS.map(c => `<option>${c.name}</option>`).join("")}</select></div>
      <div class="field"><label>Proyek</label><select>${DB.PROJECTS.map(p => `<option>${p.code} — ${p.name.slice(0, 30)}</option>`).join("")}</select></div>
    </div>
    <div class="grid g3" style="gap:12px">
      <div class="field"><label>Tanggal</label><input type="date" value="${fmt.iso(new Date())}"></div>
      <div class="field"><label>Jatuh Tempo</label><input type="date"></div>
      <div class="field"><label>Termin</label><select><option>DP 30%</option><option>Termin 40%</option><option>Pelunasan 30%</option><option>Full</option></select></div>
    </div>
    <div class="field"><label>Uraian Tagihan</label><textarea placeholder="Termin II — progres pekerjaan 60%"></textarea></div>
    <div class="grid g2" style="gap:12px">
      <div class="field"><label>DPP (Rp)</label><input type="number"></div>
      <div class="field"><label>PPN 11%</label><input type="number" placeholder="otomatis"></div>
    </div>`,
    footer: `<button class="btn" onclick="closeModal()">Batal</button><button class="btn primary" onclick="toast('Invoice diterbitkan & dikirim ke pelanggan','ok');closeModal()">Terbitkan Invoice</button>`
  });
}

route("cashflow", {
  label: "Cash Flow & Anggaran", group: "ERP & Keuangan", icon: "◈",
  render() {
    const weeks = ["W1 Des", "W2 Des", "W3 Des", "W4 Des", "W1 Jan", "W2 Jan"];
    const inflow = [1850, 620, 2450, 1180, 980, 1540];
    const outflow = [1320, 890, 1650, 980, 1120, 1290];
    const net = inflow.map((v, i) => v - outflow[i]);
    let run = 3741;
    const bal = net.map(n => (run += n));
    return `${pageHead("Proyeksi Cash Flow & Anggaran", "Rencana arus kas 6 minggu ke depan berbasis termin & komitmen", `
      <button class="btn" onclick="go('budgetControl')">Budget Control</button>
      <button class="btn primary" onclick="toast('Proyeksi di-refresh dari AR/AP','ok')">⟳ Refresh Proyeksi</button>`)}
    <div class="grid g4" style="margin-bottom:14px">
      ${kpi({ label: "Saldo Awal", value: fmt.rupiah(3741000000, true), sub: "Kas + Bank" })}
      ${kpi({ label: "Total Inflow 6 Pekan", value: fmt.rupiah(inflow.reduce((a, b) => a + b, 0) * 1e6, true), cls: "ok-t", sub: "Termin & pelunasan" })}
      ${kpi({ label: "Total Outflow", value: fmt.rupiah(outflow.reduce((a, b) => a + b, 0) * 1e6, true), cls: "warn-t", sub: "Material, upah, opex" })}
      ${kpi({ label: "Saldo Akhir", value: fmt.rupiah(bal[bal.length - 1] * 1e6, true), cls: "ok-t", sub: "Sehat — di atas 2 M" })}
    </div>
    ${card({
      title: "Proyeksi Arus Kas 6 Pekan", sub: "Inflow vs Outflow (Rp juta)", 
      body: CH.area([{ data: inflow, color: "#16a34a" }, { data: outflow, color: "#dc2626" }, { data: bal, color: "#2563eb", fill: false, dash: true }], weeks, { h: 210, fmtY: v => Math.round(v) }),
      pad: true
    })}
    <div class="mt14">${card({
      title: "Rincian per Pekan", sub: "Rupiah juta", pad: false,
      body: table([
        { label: "Pekan", render: (r) => `<span class="strong f12">${r.w}</span>` },
        { label: "Inflow", cls: "r", render: r => `<span class="mono ok-t">${fmt.num(r.i)}</span>` },
        { label: "Outflow", cls: "r", render: r => `<span class="mono danger-t">${fmt.num(r.o)}</span>` },
        { label: "Net", cls: "r", render: r => `<span class="mono b7 ${r.n < 0 ? "danger-t" : "ok-t"}">${r.n > 0 ? "+" : ""}${fmt.num(r.n)}</span>` },
        { label: "Saldo Kumulatif", cls: "r", render: r => `<span class="mono b7">${fmt.num(r.b)}</span>` },
        { label: "Status", cls: "c", render: r => chip(r.b > 2000 ? "Aman" : "Waspada", r.b > 2000 ? "ok" : "warn") }
      ], weeks.map((w, i) => ({ w, i: inflow[i], o: outflow[i], n: net[i], b: bal[i] })))
    })}</div>
    <div class="grid g2 mt14">
      ${card({ title: "Sumber Inflow Terbesar", sub: "Berdasarkan termin proyek", body: CH.hbars([
        { k: "P001 Docking Samudra Line", v: 2450, c: "#16a34a" },
        { k: "P002 Overhaul Dumas 12", v: 1180, c: "#0f766e" },
        { k: "P003 Hull Block Adiluhung", v: 1875, c: "#2563eb" },
        { k: "P006 Bahtera 9", v: 620, c: "#7c3aed" }
      ], { fmt: v => "Rp " + fmt.num(v) + " Jt" }) })}
      ${card({ title: "Peringatan Likuiditas", sub: "AI monitoring", body: `
        <div class="list-row"><div class="dot-ic" style="background:var(--ok-bg)">✓</div><div class="f12" style="flex:1">Kas minimum 6 pekan ke depan tetap di atas Rp 2 M</div></div>
        <div class="list-row"><div class="dot-ic" style="background:var(--warn-bg)">!</div><div class="f12" style="flex:1">Outflow terbesar W3 Des (Rp 1,65 M) — pembayaran supplier plate & payroll</div></div>
        <div class="list-row"><div class="dot-ic" style="background:var(--danger-bg)">⚠</div><div class="f12" style="flex:1">Jika termin II P003 tertunda 2 pekan, saldo W4 turun ke Rp 1,9 M</div></div>
        <div class="divider"></div><div class="hint">Rekomendasi: percepat penagihan INV-2026-1263 (Rp 1,3 M sisa) sebelum 20 Des.</div>` })}
    </div>`;
  }
});

route("budgetControl", {
  label: "Budget Control", group: "ERP & Keuangan", icon: "🎯", badge: "BARU", badgeCls: "gold",
  render() {
    const rows = DB.PROJECTS.filter(p => p.status === "Berjalan");
    return `${pageHead("Kontrol Anggaran per Proyek", "Pengendalian biaya real-time terhadap RAB & deteksi overrun", `
      <button class="btn" onclick="go('rabGen')">Buka RAB</button>
      <button class="btn primary" onclick="toast('Laporan variance dibuat','ok')">📊 Variance Report</button>`)}
    <div class="grid g4" style="margin-bottom:14px">
      ${kpi({ label: "Total Budget Aktif", value: fmt.rupiah(rows.reduce((a, p) => a + p.budget, 0), true), sub: rows.length + " proyek" })}
      ${kpi({ label: "Realisasi", value: fmt.rupiah(rows.reduce((a, p) => a + p.spent, 0), true), cls: "warn-t", sub: "Serapan " + fmt.pct(rows.reduce((a, p) => a + p.spent, 0) / rows.reduce((a, p) => a + p.budget, 0) * 100, 0) })}
      ${kpi({ label: "Sisa Anggaran", value: fmt.rupiah(rows.reduce((a, p) => a + p.budget - p.spent, 0), true), cls: "ok-t", sub: "Belum terpakai" })}
      ${kpi({ label: "Proyek Overrun", value: DB.criticalRA().length, cls: "danger-t", sub: "Serapan > progres +5%" })}
    </div>
    ${card({
      title: "Posisi Anggaran per Proyek", sub: "Budget vs Realisasi vs Progres Fisik", pad: false,
      body: table([
        { label: "Proyek", render: p => `<div class="strong f11">${esc(p.name.slice(0, 42))}</div><div class="sub">${p.code}</div>` },
        { label: "Budget", cls: "r", render: p => `<span class="mono">${fmt.rupiah(p.budget, true)}</span>` },
        { label: "Realisasi", cls: "r", render: p => `<span class="mono">${fmt.rupiah(p.spent, true)}</span>` },
        { label: "Sisa", cls: "r", render: p => `<span class="mono ok-t">${fmt.rupiah(p.budget - p.spent, true)}</span>` },
        { label: "Serapan", cls: "c", render: p => `<span class="mono ${p.spent / p.budget > .9 && p.progress < 90 ? "danger-t b7" : ""}">${fmt.pct(p.spent / p.budget * 100, 0)}</span>` },
        { label: "Progres Fisik", cls: "c", render: p => `<span class="mono">${p.progress}%</span>` },
        { label: "Deviasi", cls: "c", render: p => { const d = p.spent / p.budget * 100 - p.progress; return chip((d > 0 ? "+" : "") + d.toFixed(1) + "%", d > 8 ? "danger" : d > 3 ? "warn" : "ok"); } },
        { label: "Variansi Visual", render: p => `<div style="min-width:130px">${bar(p.spent / p.budget * 100, p.spent / p.budget > p.progress / 100 + .08 ? "danger" : "gold")}
            <div class="hint" style="margin-top:2px">fisik ${p.progress}% · biaya ${Math.round(p.spent / p.budget * 100)}%</div></div>` }
      ], rows)
    })}
    <div class="grid g2 mt14">
      ${card({
      title: "Biaya Aktual vs RAB per Kategori", sub: "Analisis variance", pad: false,
      body: table([
        { label: "Kategori", render: b => `<span class="strong f11">${b.cat}</span><div class="sub">${esc(b.desc)}</div>` },
        { label: "Proyek", render: b => `<span class="tag">${DB.proj(b.project).code}</span>` },
        { label: "Nilai", cls: "r", render: b => `<span class="mono b7">${fmt.rupiah(b.value, true)}</span>` },
        { label: "Status", cls: "c", render: b => statusChip(b.status) }
      ], DB.BUDGET_COSTS)
    })}
      ${card({
      title: "Alert Overrun Otomatis", sub: "Dikirim ke PM & Finance",
      body: DB.criticalRA().length ? DB.criticalRA().map(p => `<div class="list-row"><div class="dot-ic" style="background:var(--danger-bg)">⚠</div>
          <div style="flex:1"><div class="strong f11">${esc(p.name.slice(0, 38))}</div>
          <div class="sub">Serapan ${fmt.pct(p.spent / p.budget * 100, 0)} vs progres ${p.progress}% — potensi overrun ${fmt.rupiah(Math.max(0, p.spent - p.budget * p.progress / 100), true)}</div></div></div>`).join("")
        : `<div class="empty"><div class="ic">✓</div>Semua proyek dalam batas anggaran</div>` +
        `<div class="divider"></div><div class="small-caps">Aturan alert</div>
        <div class="f11 mt6">• Notifikasi otomatis jika serapan > progres + 5%<br>• Eskalasi ke Direktur jika > 10%<br>• Laporan mingguan otomatis tiap Senin 08:00</div>`
    })}
    </div>`;
  }
});

route("expenses", {
  label: "Pengeluaran & Approval", group: "ERP & Keuangan", icon: "🧾",
  render() {
    const ex = DB.EXPENSES;
    return `${pageHead("Pengeluaran & Approval", "Klaim biaya lapangan dengan alur persetujuan berjenjang", `
      <button class="btn primary" onclick="openExpForm()">+ Pengeluaran Baru</button>`)}
    <div class="grid g4" style="margin-bottom:14px">
      ${kpi({ label: "Total Bulan Ini", value: fmt.rupiah(ex.reduce((a, e) => a + e.value, 0), true), sub: ex.length + " transaksi" })}
      ${kpi({ label: "Menunggu Approval", value: ex.filter(e => e.status === "Menunggu").length, cls: "warn-t", sub: fmt.rupiah(ex.filter(e => e.status === "Menunggu").reduce((a, e) => a + e.value, 0), true) })}
      ${kpi({ label: "Disetujui", value: ex.filter(e => e.status === "Approved").length, cls: "ok-t", sub: "Bulan berjalan" })}
      ${kpi({ label: "Rata-rata Approval", value: "4,2 jam", sub: "Target < 8 jam" })}
    </div>
    ${card({
      title: "Daftar Pengeluaran", sub: "Semua klaim biaya proyek & operasional", pad: false,
      right: `<div class="seg"><button class="active">Semua</button><button onclick="toast('Filter pending')">Pending</button></div>`,
      body: table([
        { label: "Tanggal", render: e => `<span class="f11">${fmt.fmtDate(e.date)}</span>` },
        { label: "Kategori", render: e => chip(e.cat, "gray") },
        { label: "Keterangan", render: e => `<div class="strong f11">${esc(e.desc)}</div><div class="sub">${e.project ? DB.proj(e.project).code : "Non-proyek"} · ${DB.emp(e.by).name.split(" ")[0]}</div>` },
        { label: "Nilai", cls: "r", render: e => `<span class="mono b7">${fmt.rupiah(e.value)}</span>` },
        { label: "Status", cls: "c", render: e => statusChip(e.status) },
        { label: "Aksi", cls: "c", render: e => e.status === "Menunggu" ? `<button class="btn sm primary" onclick="toast('Pengeluaran disetujui','ok')">✓ Approve</button>
          <button class="btn sm" onclick="toast('Pengeluaran ditolak','danger')">✕</button>` : `<span class="sub">—</span>` }
      ], ex)
    })}`;
  }
});
function openExpForm() {
  openModal({
    title: "Pengeluaran Baru", sub: "Ajukan klaim biaya",
    body: `<div class="grid g2" style="gap:12px">
      <div class="field"><label>Kategori</label><select><option>Material</option><option>Upah</option><option>Sewa Alat</option><option>Transport</option><option>Perjalanan Dinas</option><option>Konsumsi</option><option>Maintenance</option><option>Lain-lain</option></select></div>
      <div class="field"><label>Tanggal</label><input type="date" value="${fmt.iso(new Date())}"></div>
    </div>
    <div class="field"><label>Proyek (opsional)</label><select><option>— Non-proyek —</option>${DB.PROJECTS.map(p => `<option>${p.code}</option>`).join("")}</select></div>
    <div class="field"><label>Keterangan</label><input type="text"></div>
    <div class="field"><label>Nilai (Rp)</label><input type="number"></div>
    <div class="field"><label>Lampiran Nota</label><div style="border:2px dashed var(--line);border-radius:10px;padding:14px;text-align:center;cursor:pointer" onclick="toast('Upload foto nota')"><span class="f12 muted">📎 Upload foto nota / invoice</span></div></div>`,
    footer: `<button class="btn" onclick="closeModal()">Batal</button><button class="btn primary" onclick="toast('Pengeluaran diajukan untuk approval','ok');closeModal()">Ajukan</button>`
  });
}

/* ================= MODULE: WAREHOUSE & INVENTORY ================= */
navGroup("Warehouse & Inventory");

route("warehouse", {
  label: "Dashboard Gudang", group: "Warehouse & Inventory", icon: "📦",
  render() {
    const low = DB.lowStock();
    const value = DB.MATERIALS.reduce((a, m) => a + m.stock * m.price, 0);
    return `${pageHead("Warehouse & Inventory", "Kelola stok material, spare part & produk trading di 4 lokasi gudang", `
      <button class="btn" onclick="go('stockOpname')">📋 Stock Opname</button>
      <button class="btn" onclick="go('purchasing')">🛒 Purchasing</button>
      <button class="btn primary" onclick="openMaterialForm()">+ Material Baru</button>`)}
    <div class="grid g5" style="margin-bottom:14px">
      ${kpi({ label: "Nilai Persediaan", value: fmt.rupiah(value, true), sub: DB.MATERIALS.length + " SKU aktif", icon: "📦" })}
      ${kpi({ label: "Stok Kritis", value: low.length, cls: "danger-t", sub: "Di bawah minimum", icon: "⚠" })}
      ${kpi({ label: "Gudang", value: DB.WAREHOUSES.length, sub: "1 utama + 2 site + trading", icon: "🏭" })}
      ${kpi({ label: "Turnover", value: "6,8×", cls: "ok-t", sub: "Per tahun", icon: "⟳" })}
      ${kpi({ label: "Slow Moving", value: "12 SKU", cls: "warn-t", sub: "> 180 hari tanpa keluar", icon: "🐢" })}
    </div>
    <div class="grid g4" style="margin-bottom:14px">
      ${DB.WAREHOUSES.map(w => `<div class="kpi">
        <div class="lbl"><span>🏭</span>${esc(w.name)}</div>
        <div class="val">${fmt.rupiah(w.value, true)}</div>
        <div class="sub">${w.items} SKU · ${esc(w.loc)}</div>
        <div class="mt6">${bar(w.value / 1850000000 * 100, "gold", "thin")}</div>
      </div>`).join("")}
    </div>
    <div class="grid g-2-1">
      ${card({
      title: "Daftar Material & Stok", sub: "Semua SKU — klik untuk kartu stok", pad: false,
      right: `<input type="text" placeholder="Cari SKU / nama…" style="width:180px" oninput="filterMat(this.value)">
              <select style="width:auto" onchange="toast('Filter kategori')"><option>Semua Kategori</option>${[...new Set(DB.MATERIALS.map(m => m.cat))].map(c => `<option>${c}</option>`).join("")}</select>`,
      body: `<div id="matTable">${table([
        { label: "SKU", render: m => `<span class="mono f10">${m.sku}</span>` },
        { label: "Material", render: m => `<div class="strong f11">${esc(m.name)}</div><div class="sub">${esc(m.cat)} · ${DB.wh(m.wh).name.replace("Gudang ", "")}</div>` },
        { label: "Stok", cls: "r", render: m => `<span class="mono b7 ${m.stock < m.min ? "danger-t" : ""}">${m.stock}</span> <span class="sub">${m.unit}</span>` },
        { label: "Min/Max", cls: "c", render: m => `<span class="sub">${m.min}/${m.max}</span>` },
        { label: "Harga", cls: "r", render: m => `<span class="mono f11">${fmt.rupiah(m.price)}</span>` },
        { label: "Nilai", cls: "r", render: m => `<span class="mono f11">${fmt.rupiah(m.stock * m.price, true)}</span>` },
        { label: "Level", render: m => { const r = m.stock / m.max * 100; return `<div style="min-width:64px">${bar(r, m.stock < m.min ? "danger" : r < 40 ? "gold" : "", "thin")}</div>`; } },
        { label: "ABC", cls: "c", render: m => chip(m.abc, m.abc === "A" ? "gold" : m.abc === "B" ? "teal" : "gray") }
      ], DB.MATERIALS)}</div>`
    })}
      <div class="grid" style="gap:14px">
        ${card({
      title: "Butuh Reorder Segera", sub: `${low.length} SKU`, pad: false,
      body: low.length ? low.map(m => `<div style="padding:9px 16px;border-bottom:1px solid #f1f5f9">
          <div class="flex between"><span class="f11 strong">${esc(m.name.slice(0, 30))}</span><span class="mono danger-t b7 f11">${m.stock}</span></div>
          <div class="sub">min ${m.min} · lead ${m.lead} hari · ${esc(DB.sup(m.sup).name.slice(0, 24))}</div>
        </div>`).join("") +
        `<div style="padding:11px 16px"><button class="btn sm gold" style="width:100%" onclick="openPRBulk()">📝 Buat PR Massal (${low.length} item)</button></div>`
        : `<div class="empty">Semua stok aman ✓</div>`
    })}
        ${card({
      title: "Fast Moving Material", sub: "30 hari terakhir",
      body: CH.hbars([{ k: "Abrasive G25", v: 420 }, { k: "Electrode E7018", v: 186 }, { k: "Epoxy Primer", v: 92 }, { k: "Plate 10mm", v: 68 }, { k: "Thinner", v: 124 }], { fmt: v => v + " unit" })
    })}
      </div>
    </div>`;
  }
});
function filterMat(q) {
  q = q.toLowerCase();
  const box = document.getElementById("matTable");
  if (!box) return;
  const rows = DB.MATERIALS.filter(m => (m.name + m.sku + m.cat).toLowerCase().includes(q));
  box.innerHTML = table([
    { label: "SKU", render: m => `<span class="mono f10">${m.sku}</span>` },
    { label: "Material", render: m => `<div class="strong f11">${esc(m.name)}</div><div class="sub">${esc(m.cat)}</div>` },
    { label: "Stok", cls: "r", render: m => `<span class="mono b7 ${m.stock < m.min ? "danger-t" : ""}">${m.stock}</span> <span class="sub">${m.unit}</span>` },
    { label: "Harga", cls: "r", render: m => `<span class="mono f11">${fmt.rupiah(m.price)}</span>` },
    { label: "Nilai", cls: "r", render: m => `<span class="mono f11">${fmt.rupiah(m.stock * m.price, true)}</span>` }
  ], rows);
}
function openMaterialForm() {
  openModal({
    title: "Material Baru", sub: "Tambah SKU ke master persediaan",
    body: `<div class="grid g2" style="gap:12px">
      <div class="field"><label>SKU</label><input type="text" placeholder="PLT-SP-16"></div>
      <div class="field"><label>Kategori</label><select>${[...new Set(DB.MATERIALS.map(m => m.cat))].map(c => `<option>${c}</option>`).join("")}</select></div>
    </div>
    <div class="field"><label>Nama Material</label><input type="text"></div>
    <div class="grid g3" style="gap:12px">
      <div class="field"><label>Satuan</label><input type="text" value="Pcs"></div>
      <div class="field"><label>Stok Min</label><input type="number"></div>
      <div class="field"><label>Stok Max</label><input type="number"></div>
    </div>
    <div class="grid g2" style="gap:12px">
      <div class="field"><label>Harga Satuan</label><input type="number"></div>
      <div class="field"><label>Lead Time (hari)</label><input type="number" value="7"></div>
    </div>
    <div class="field"><label>Gudang</label><select>${DB.WAREHOUSES.map(w => `<option>${w.name}</option>`).join("")}</select></div>`,
    footer: `<button class="btn" onclick="closeModal()">Batal</button><button class="btn primary" onclick="toast('Material tersimpan','ok');closeModal()">Simpan</button>`
  });
}
function openPRBulk() {
  const low = DB.lowStock();
  openModal({
    title: "Purchase Requisition Massal", sub: `${low.length} item di bawah stok minimum`, size: "wide",
    body: table([
      { label: "Material", render: m => `<div class="strong f11">${esc(m.name)}</div><div class="sub">${m.sku}</div>` },
      { label: "Stok", cls: "r", render: m => `<span class="mono danger-t">${m.stock}</span>/<span class="sub">${m.min}</span>` },
      { label: "Qty Order", cls: "r", render: m => `<input type="number" value="${m.max - m.stock}" style="width:80px;text-align:right">` },
      { label: "Harga Est.", cls: "r", render: m => `<span class="mono f11">${fmt.rupiah(m.price)}</span>` },
      { label: "Subtotal", cls: "r", render: m => `<span class="mono f11">${fmt.rupiah((m.max - m.stock) * m.price)}</span>` },
      { label: "Supplier", render: m => `<span class="sub">${esc(DB.sup(m.sup).name.slice(0, 22))}</span>` }
    ], low) + `<div class="flex between mt14 b7"><span>Total Estimasi PR</span><span class="mono">${fmt.rupiah(low.reduce((a, m) => a + (m.max - m.stock) * m.price, 0))}</span></div>`,
    footer: `<button class="btn" onclick="closeModal()">Batal</button><button class="btn primary" onclick="toast('PR massal dibuat & dikirim ke Purchasing','ok');closeModal()">Buat PR</button>`
  });
}

route("purchasing", {
  label: "Purchasing & Supplier", group: "Warehouse & Inventory", icon: "🛒",
  render() {
    const po = DB.PURCHASE_ORDERS;
    return `${pageHead("Purchasing, PR & Supplier", "Alur pengadaan: PR → Approval → PO → GR → Invoice", `
      <button class="btn" onclick="go('receiving')">📥 Penerimaan Barang</button>
      <button class="btn primary" onclick="openPOForm()">+ Purchase Order</button>`)}
    <div class="grid g4" style="margin-bottom:14px">
      ${kpi({ label: "PO Bulan Ini", value: po.length, sub: fmt.rupiah(po.reduce((a, p) => a + p.value, 0), true) })}
      ${kpi({ label: "Menunggu Approval", value: po.filter(p => p.status === "Menunggu Approval").length, cls: "warn-t", sub: fmt.rupiah(po.filter(p => p.status === "Menunggu Approval").reduce((a, p) => a + p.value, 0), true) })}
      ${kpi({ label: "Dalam Pengiriman", value: po.filter(p => p.status === "Dikirim").length, cls: "info-t", sub: "Tracking aktif" })}
      ${kpi({ label: "On-time Delivery", value: "92,4%", cls: "ok-t", sub: "Performa supplier", trend: { type: "up", text: "+3,1%" } })}
    </div>
    ${card({
      title: "Purchase Order", sub: "Semua PO & status penerimaan", pad: false,
      body: table([
        { label: "No. PO", render: p => `<span class="mono f11 strong">${p.id}</span><div class="sub">${p.pr}</div>` },
        { label: "Supplier", render: p => `<div class="f12 strong">${esc(DB.sup(p.sup).name)}</div><div class="sub">${esc(DB.sup(p.sup).city)} · ${DB.sup(p.sup).terms}</div>` },
        { label: "Proyek", render: p => `<span class="tag">${DB.proj(p.project).code}</span>` },
        { label: "Tanggal", render: p => `<span class="f11">${fmt.fmtDate(p.date)}</span>` },
        { label: "Jatuh Tempo", render: p => `<span class="f11">${fmt.fmtDate(p.due)}</span>` },
        { label: "Nilai", cls: "r", render: p => `<span class="mono b7">${fmt.rupiah(p.value)}</span>` },
        { label: "Status", cls: "c", render: p => statusChip(p.status) },
        { label: "Aksi", cls: "c", render: p => p.status === "Menunggu Approval"
            ? `<button class="btn sm primary" onclick="toast('PO disetujui','ok')">✓</button><button class="btn sm" onclick="toast('PO ditolak','danger')">✕</button>`
            : `<button class="btn sm ghost" onclick="toast('Detail PO')">⋯</button>` }
      ], po)
    })}
    <div class="grid g2 mt14">
      ${card({
      title: "Performa Supplier", sub: "Rating & ketepatan waktu",
      body: DB.SUPPLIERS.slice(0, 6).map(s => `<div class="list-row" style="padding:7px 0">
        <div class="dot-ic" style="background:#eef2f7">${s.top ? "⭐" : "🏢"}</div>
        <div style="flex:1"><div class="strong f11">${esc(s.name)}</div><div class="sub">${esc(s.cat)} · ${esc(s.city)} · ${s.terms}</div></div>
        <div class="tr"><div class="mono b7 f11">${s.rating}</div><div class="sub">/5</div></div></div>`).join("")
    })}
      ${card({
      title: "Nilai PO per Supplier", sub: "Bulan berjalan",
      body: CH.hbars(DB.SUPPLIERS.slice(0, 6).map(s => ({
        k: s.name.replace(/^(PT\.|CV\.|UD\.)\s*/, "").slice(0, 20),
        v: DB.PURCHASE_ORDERS.filter(p => p.sup === s.id).reduce((a, p) => a + p.value, 0) || 1000000
      })), { fmt: v => fmt.rupiah(v, true) })
    })}
    </div>`;
  }
});
function openPOForm() {
  openModal({
    title: "Purchase Order Baru", sub: "Dari PR yang disetujui",
    size: "wide",
    body: `<div class="grid g3" style="gap:12px">
      <div class="field"><label>Supplier</label><select>${DB.SUPPLIERS.map(s => `<option>${s.name}</option>`).join("")}</select></div>
      <div class="field"><label>Proyek</label><select>${DB.PROJECTS.map(p => `<option>${p.code}</option>`).join("")}</select></div>
      <div class="field"><label>Jatuh Tempo</label><input type="date"></div>
    </div>
    <table style="font-size:11.5px"><thead><tr><th>Material</th><th style="width:70px" class="r">Qty</th><th style="width:110px" class="r">Harga</th><th style="width:110px" class="r">Subtotal</th></tr></thead><tbody>
      ${DB.MATERIALS.slice(0, 3).map(m => `<tr><td>${esc(m.name)}<div class="sub">${m.sku}</div></td>
        <td class="r"><input type="number" value="20" style="width:60px;text-align:right"></td>
        <td class="r"><span class="mono">${fmt.rupiah(m.price)}</span></td>
        <td class="r"><span class="mono">${fmt.rupiah(m.price * 20)}</span></td></tr>`).join("")}
    </tbody></table>
    <div class="grid g2 mt14" style="gap:12px">
      <div class="field"><label>PPN 11%</label><input type="text" value="otomatis"></div>
      <div class="field"><label>Termin Pembayaran</label><select><option>NET 30</option><option>NET 14</option><option>COD</option></select></div>
    </div>`,
    footer: `<button class="btn" onclick="closeModal()">Batal</button><button class="btn primary" onclick="toast('PO dibuat & menunggu approval','ok');closeModal()">Kirim untuk Approval</button>`
  });
}

route("receiving", {
  label: "Penerimaan & Kartu Stok", group: "Warehouse & Inventory", icon: "📥",
  render() {
    return `${pageHead("Penerimaan Barang (GR) & Kartu Stok", "QC penerimaan, mutasi antar gudang & penelusuran batch", `
      <button class="btn" onclick="go('stockOpname')">Stock Opname</button>
      <button class="btn primary" onclick="openGRForm()">+ Penerimaan Barang</button>`)}
    <div class="grid g4" style="margin-bottom:14px">
      ${kpi({ label: "GR Bulan Ini", value: DB.GR_LIST.length, sub: "Penerimaan tercatat" })}
      ${kpi({ label: "Pending QC", value: DB.GR_LIST.filter(g => g.status === "Pending QC").length, cls: "warn-t", sub: "Perlu inspeksi" })}
      ${kpi({ label: "Partial Delivery", value: DB.GR_LIST.filter(g => g.status === "Partial").length, cls: "danger-t", sub: "Backorder" })}
      ${kpi({ label: "Akurasi Stok", value: "98,6%", cls: "ok-t", sub: "Hasil opname terakhir" })}
    </div>
    ${card({
      title: "Penerimaan Barang (Goods Receipt)", sub: "Semua dokumen penerimaan", pad: false,
      body: table([
        { label: "No. GR", render: g => `<span class="mono f11 strong">${g.id}</span>` },
        { label: "PO", render: g => `<span class="tag">${g.po}</span>` },
        { label: "Supplier", render: g => `<span class="f11">${esc(DB.sup(g.sup).name)}</span>` },
        { label: "Tanggal", render: g => `<span class="f11">${fmt.fmtDate(g.date)}</span>` },
        { label: "Item", cls: "c", render: g => `<span class="mono">${g.items}</span>` },
        { label: "Catatan", render: g => `<span class="f11 muted">${esc(g.note)}</span>` },
        { label: "Status", cls: "c", render: g => statusChip(g.status) }
      ], DB.GR_LIST)
    })}
    <div class="grid g-2-1 mt14">
      ${card({
      title: "Kartu Stok — Steel Plate 10 mm", sub: "PLT-SP-10 · mutasi 30 hari terakhir", pad: false,
      body: table([
        { label: "Tanggal", render: r => `<span class="f11">${r.d}</span>` },
        { label: "Dokumen", render: r => `<span class="mono f10">${r.doc}</span>` },
        { label: "Keterangan", render: r => `<span class="f11">${esc(r.k)}</span>` },
        { label: "Masuk", cls: "r", render: r => r.in ? `<span class="mono ok-t">+${r.in}</span>` : "" },
        { label: "Keluar", cls: "r", render: r => r.out ? `<span class="mono danger-t">-${r.out}</span>` : "" },
        { label: "Saldo", cls: "r", render: r => `<span class="mono b7">${r.bal}</span>` }
      ], [
        { d: "2026-11-05", doc: "GR-0888", k: "Penerimaan dari PT. Krakatau Steel", in: 40, bal: 62 },
        { d: "2026-11-12", doc: "ISS-1120", k: "Pemakaian P001 replating", out: 18, bal: 44 },
        { d: "2026-11-20", doc: "GR-0891", k: "Penerimaan partial 10 lembar", in: 10, bal: 54 },
        { d: "2026-11-28", doc: "ISS-1145", k: "Pemakaian P003 fabrikasi", out: 12, bal: 42 },
        { d: "2026-12-02", doc: "ISS-1160", k: "Pemakaian P001 replating", out: 0, bal: 42 }
      ])
    })}
      ${card({
      title: "Mutasi Antar Gudang", sub: "Transfer stok",
      body: [{ f: "Gudang Sragen", t: "Site Lamongan", i: "Plate 10mm", q: 12, s: "Dikirim" },
      { f: "Gudang Sragen", t: "Site Surabaya", i: "Electrode E7018", q: 24, s: "Diterima" },
      { f: "Gudang Sragen", t: "Site Lamongan", i: "Epoxy Primer", q: 8, s: "Diterima" }].map(m => `
        <div class="list-row"><div class="dot-ic" style="background:var(--info-bg)">⇄</div>
        <div style="flex:1"><div class="strong f11">${m.i} · ${m.q} unit</div><div class="sub">${m.f} → ${m.t}</div></div>${statusChip(m.s)}</div>`).join("")
    })}
    </div>`;
  }
});
function openGRForm() {
  openModal({
    title: "Penerimaan Barang", sub: "Catat barang datang & QC",
    body: `<div class="grid g2" style="gap:12px">
      <div class="field"><label>No. PO</label><select>${DB.PURCHASE_ORDERS.map(p => `<option>${p.id} — ${DB.sup(p.sup).name}</option>`).join("")}</select></div>
      <div class="field"><label>Tanggal Terima</label><input type="date" value="${fmt.iso(new Date())}"></div>
    </div>
    <div class="field"><label>Gudang Tujuan</label><select>${DB.WAREHOUSES.map(w => `<option>${w.name}</option>`).join("")}</select></div>
    <table style="font-size:11.5px" class="mt10"><thead><tr><th>Item</th><th class="r" style="width:70px">Order</th><th class="r" style="width:70px">Terima</th><th style="width:70px">QC</th></tr></thead><tbody>
      <tr><td>Steel Plate 10 mm</td><td class="r">20</td><td class="r"><input type="number" value="10" style="width:60px"></td><td><select class="f11"><option>OK</option><option>Reject</option></select></td></tr>
      <tr><td>Steel Plate 12 mm</td><td class="r">5</td><td class="r"><input type="number" value="0" style="width:60px"></td><td><select class="f11"><option>Backorder</option><option>OK</option></select></td></tr>
    </tbody></table>
    <div class="hint mt10">Jika Qty terima &lt; order, status GR menjadi "Partial" dan otomatis membuat backorder.</div>`,
    footer: `<button class="btn" onclick="closeModal()">Batal</button><button class="btn primary" onclick="toast('Penerimaan dicatat & stok diperbarui','ok');closeModal()">Simpan GR</button>`
  });
}

route("stockOpname", {
  label: "Stock Opname & Aset", group: "Warehouse & Inventory", icon: "📋",
  render() {
    const items = DB.MATERIALS.slice(0, 10);
    return `${pageHead("Stock Opname (Perhitungan Fisik)", "Rekonsiliasi stok sistem vs fisik dengan barcode/QR", `
      <button class="btn" onclick="toast('Mode scan barcode aktif 📷')">📷 Scan Barcode</button>
      <button class="btn primary" onclick="toast('Opname dimulai — 428 SKU terjadwal','ok')">+ Mulai Opname</button>`)}
    <div class="grid g4" style="margin-bottom:14px">
      ${kpi({ label: "Opname Terakhir", value: "28 Nov 2026", sub: "Gudang Sragen" })}
      ${kpi({ label: "Akurasi", value: "98,6%", cls: "ok-t", sub: "Target > 98%" })}
      ${kpi({ label: "Selisih Nilai", value: fmt.rupiah(8450000), cls: "warn-t", sub: "0,46% dari nilai stok" })}
      ${kpi({ label: "SKU Dihitung", value: "412 / 428", sub: "16 SKU tersisa" })}
    </div>
    ${card({
      title: "Lembar Opname", sub: "Input hasil hitung fisik", pad: false,
      body: table([
        { label: "SKU", render: m => `<span class="mono f10">${m.sku}</span>` },
        { label: "Material", render: m => `<span class="f11 strong">${esc(m.name)}</span>` },
        { label: "Stok Sistem", cls: "r", render: m => `<span class="mono">${m.stock}</span>` },
        { label: "Hitung Fisik", cls: "r", render: m => `<input type="number" value="${m.stock}" style="width:72px;text-align:right">` },
        { label: "Selisih", cls: "r", render: m => `<span class="mono ${m.stock % 3 === 0 ? "danger-t b7" : "muted"}">${m.stock % 3 === 0 ? "-2" : "0"}</span>` },
        { label: "Nilai Selisih", cls: "r", render: m => `<span class="mono f11">${m.stock % 3 === 0 ? fmt.rupiah(-2 * m.price) : "—"}</span>` }
      ], items)
    })}
    <div class="grid g2 mt14">
      ${card({ title: "Rekomendasi dari Selisih", sub: "Analisis penyebab", body: `
        <div class="list-row"><div class="dot-ic" style="background:var(--warn-bg)">!</div><div class="f12" style="flex:1"><b>Plate 10mm</b> selisih -2 lembar — kemungkinan sisa potongan tidak tercatat di form pemakaian.</div></div>
        <div class="list-row"><div class="dot-ic" style="background:var(--warn-bg)">!</div><div class="f12" style="flex:1"><b>Abrasive G25</b> selisih -3 sak — pemakaian blasting melebihi estimasi (cuaca lembap = konsumsi naik).</div></div>
        <div class="list-row"><div class="dot-ic" style="background:var(--ok-bg)">✓</div><div class="f12" style="flex:1">Spare part & valve akurat 100% — kontrol gudang terkunci baik.</div></div>` })}
      ${card({ title: "Aset & Peralatan Produksi", sub: "Register aset tetap", pad: false, body: table([
        { label: "Aset", render: a => `<div class="strong f11">${esc(a.name)}</div><div class="sub">${a.no}</div>` },
        { label: "Status", cls: "c", render: a => statusChip(a.status) },
        { label: "Lokasi/Proyek", render: a => `<span class="sub">${esc(a.owner)}</span>` },
        { label: "Nilai", cls: "r", render: a => `<span class="mono f11">${fmt.rupiah(a.value, true)}</span>` }
      ], DB.ASSETS.slice(0, 6)) })}
    </div>`;
  }
});
