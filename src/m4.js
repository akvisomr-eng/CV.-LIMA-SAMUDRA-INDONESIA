/* ================= MODULE: HRD & PAYROLL ================= */
navGroup("HRD & Payroll");

route("employees", {
  label: "Data Karyawan", group: "HRD & Payroll", icon: "👥",
  render() {
    const E = DB.EMPLOYEES;
    return `${pageHead("Data Karyawan", "Master data SDM, kontrak & kompetensi (sertifikasi)", `
      <button class="btn" onclick="go('attendance')">🕐 Absensi</button>
      <button class="btn" onclick="exportCSV('employees')">⬇ Export</button>
      <button class="btn primary" onclick="openEmpForm()">+ Karyawan Baru</button>`)}
    <div class="grid g5" style="margin-bottom:14px">
      ${kpi({ label: "Total Karyawan", value: E.length, sub: `${E.filter(e => e.contract === "PKWTT" || !e.contract).length} tetap · ${E.filter(e => e.contract === "PKWT").length} kontrak` })}
      ${kpi({ label: "Hadir Hari Ini", value: DB.ATTENDANCE_TODAY.filter(a => a.status === "Hadir").length, cls: "ok-t", sub: "dari " + DB.ATTENDANCE_TODAY.length + " absensi tercatat" })}
      ${kpi({ label: "Cuti / Sakit", value: DB.ATTENDANCE_TODAY.filter(a => a.status !== "Hadir").length, cls: "warn-t", sub: "2 cuti · 1 sakit" })}
      ${kpi({ label: "Total Payroll / Bulan", value: fmt.rupiah(E.reduce((a, e) => a + e.base + e.tunj, 0), true), sub: "Gross 20 karyawan" })}
      ${kpi({ label: "Rasio Tenaga Produksi", value: fmt.pct(E.filter(e => e.div === "PRD").length / E.length * 100, 0), sub: "Langsung di lapangan" })}
    </div>
    ${card({
      title: "Daftar Karyawan", sub: "Klik untuk profil lengkap & riwayat", pad: false,
      right: `<input type="text" placeholder="Cari nama / NIP…" style="width:180px" oninput="filterEmp(this.value)">`,
      body: `<div id="empTable">${table([
        { label: "Karyawan", render: e => avCell(e.name, e.nip) },
        { label: "Jabatan", render: e => `<div class="f12">${esc(e.pos)}</div><div class="sub">${DB.div(e.div).name}</div>` },
        { label: "Divisi", cls: "c", render: e => `<span class="chip" style="background:${DB.div(e.div).color}18;color:${DB.div(e.div).color}">${e.div}</span>` },
        { label: "Status", cls: "c", render: e => statusChip(e.status) },
        { label: "Kontrak", cls: "c", render: e => `<span class="tag">${e.contract || "PKWTT"}</span>` },
        { label: "Gaji Pokok", cls: "r", render: e => `<span class="mono">${fmt.rupiah(e.base)}</span>` },
        { label: "Tunjangan", cls: "r", render: e => `<span class="mono f11">${fmt.rupiah(e.tunj)}</span>` },
        { label: "Lokasi", render: e => `<span class="f11 muted">${esc(e.site || "Kantor")}</span>` },
        { label: "Bergabung", render: e => `<span class="f11">${fmt.fmtDate(e.joined)}</span>` }
      ], E)}</div>`
    })}`;
  }
});
function filterEmp(q) {
  q = q.toLowerCase();
  const box = document.getElementById("empTable");
  if (!box) return;
  box.innerHTML = table([
    { label: "Karyawan", render: e => avCell(e.name, e.nip) },
    { label: "Jabatan", render: e => `<div class="f12">${esc(e.pos)}</div><div class="sub">${DB.div(e.div).name}</div>` },
    { label: "Status", cls: "c", render: e => statusChip(e.status) },
    { label: "Gaji Pokok", cls: "r", render: e => `<span class="mono">${fmt.rupiah(e.base)}</span>` }
  ], DB.EMPLOYEES.filter(e => (e.name + e.nip + e.pos).toLowerCase().includes(q)));
}
function openEmpForm() {
  openModal({
    title: "Karyawan Baru", sub: "Input data SDM",
    body: `<div class="grid g2" style="gap:12px">
      <div class="field"><label>Nama Lengkap <span class="req">*</span></label><input type="text"></div>
      <div class="field"><label>NIP</label><input type="text" placeholder="LSI-0xx"></div>
    </div>
    <div class="grid g2" style="gap:12px">
      <div class="field"><label>Jabatan</label><input type="text"></div>
      <div class="field"><label>Divisi</label><select>${DB.DIVISIONS.map(d => `<option>${d.name}</option>`).join("")}</select></div>
    </div>
    <div class="grid g3" style="gap:12px">
      <div class="field"><label>Gaji Pokok</label><input type="number"></div>
      <div class="field"><label>Tunjangan</label><input type="number"></div>
      <div class="field"><label>Status</label><select><option>PKWTT</option><option>PKWT</option><option>Harian</option></select></div>
    </div>
    <div class="grid g2" style="gap:12px">
      <div class="field"><label>Tanggal Masuk</label><input type="date"></div>
      <div class="field"><label>Penempatan</label><select><option>Kantor Sragen</option><option>Workshop Sragen</option><option>Site Lamongan</option><option>Site Surabaya</option></select></div>
    </div>
    <div class="field"><label>BPJS</label><input type="text" value="BPJS Kesehatan + Ketenagakerjaan"></div>`,
    footer: `<button class="btn" onclick="closeModal()">Batal</button><button class="btn primary" onclick="toast('Karyawan ditambahkan','ok');closeModal()">Simpan</button>`
  });
}

route("attendance", {
  label: "Absensi & Lembur", group: "HRD & Payroll", icon: "🕐",
  render() {
    const A = DB.ATTENDANCE_TODAY;
    return `${pageHead("Absensi & Lembur", "Kehadiran geo-tagging dari aplikasi mobile + pengajuan lembur", `
      <button class="btn" onclick="toast('Export rekap absensi')">⬇ Rekap</button>
      <button class="btn primary" onclick="toast('Form lembur baru')">+ Ajukan Lembur</button>`)}
    <div class="grid g4" style="margin-bottom:14px">
      ${kpi({ label: "Hadir Hari Ini", value: A.filter(a => a.status === "Hadir").length + " / " + A.length, cls: "ok-t", sub: "Tingkat kehadiran " + fmt.pct(A.filter(a => a.status === "Hadir").length / A.length * 100, 0) })}
      ${kpi({ label: "Total Jam Lembur", value: A.reduce((a, x) => a + x.ot, 0).toFixed(1) + " jam", cls: "warn-t", sub: "Hari ini" })}
      ${kpi({ label: "Lembur Menunggu", value: DB.OVERTIME.filter(o => o.status === "Menunggu").length, cls: "warn-t", sub: "Perlu approval" })}
      ${kpi({ label: "Terlambat (bulan ini)", value: "8 kejadian", sub: "Toleransi 15 menit" })}
    </div>
    <div class="grid g-2-1">
      ${card({
      title: "Absensi Hari Ini", sub: "Data live dari mobile app (geo-tag + selfie)", pad: false,
      body: table([
        { label: "Karyawan", render: a => avCell(DB.emp(a.emp).name, DB.emp(a.emp).pos) },
        { label: "Masuk", cls: "c", render: a => `<span class="mono f11 ${a.in !== "—" && a.in > "07:30" ? "warn-t b7" : ""}">${a.in}</span>` },
        { label: "Keluar", cls: "c", render: a => `<span class="mono f11">${a.out}</span>` },
        { label: "Lembur", cls: "c", render: a => a.ot ? `<span class="mono warn-t">${a.ot}j</span>` : `<span class="sub">—</span>` },
        { label: "Lokasi", render: a => `<span class="f11 muted">${esc(a.site)}</span>` },
        { label: "Status", cls: "c", render: a => statusChip(a.status) }
      ], A)
    })}
      <div class="grid" style="gap:14px">
        ${card({
      title: "Pengajuan Lembur", sub: "Approval atasan", pad: false,
      body: DB.OVERTIME.map(o => `<div style="padding:9px 16px;border-bottom:1px solid #f1f5f9">
        <div class="flex between center"><span class="f11 strong">${esc(DB.emp(o.emp).name)}</span>${statusChip(o.status)}</div>
        <div class="sub">${fmt.fmtDate(o.date)} · ${o.hours} jam · ${esc(o.reason)}</div>
        ${o.status === "Menunggu" ? `<div class="flex gap6 mt6"><button class="btn sm primary" onclick="toast('Lembur disetujui','ok')">✓</button><button class="btn sm" onclick="toast('Ditolak','danger')">✕</button></div>` : ""}
      </div>`).join("")
    })}
        ${card({ title: "Pola Kehadiran", sub: "Distribusi status 30 hari", body: `<div class="donut-wrap" style="justify-content:center">
          ${CH.donut([{ v: 88, c: "#16a34a" }, { v: 5, c: "#f0a71b" }, { v: 4, c: "#2563eb" }, { v: 3, c: "#dc2626" }], 104, 12, "hadir", "88%")}
          <div class="legend"><div><i style="background:#16a34a"></i>Hadir <b>88%</b></div><div><i style="background:#f0a71b"></i>Terlambat <b>5%</b></div>
          <div><i style="background:#2563eb"></i>Cuti/Izin <b>4%</b></div><div><i style="background:#dc2626"></i>Sakit <b>3%</b></div></div></div>` })}
      </div>
    </div>`;
  }
});

route("payroll", {
  label: "Payroll", group: "HRD & Payroll", icon: "💰",
  render() {
    const run = DB.PAYROLL_RUNS;
    const gross = DB.EMPLOYEES.reduce((a, e) => a + e.base + e.tunj, 0);
    const bpjsKes = gross * 0.04, bpjsTk = gross * 0.057, pph = gross * 0.025;
    const net = gross - bpjsKes - bpjsTk - pph;
    const otOf = e => DB.OVERTIME.filter(o => o.emp === e.id).reduce((a, o) => a + o.hours, 0);
    const rows = DB.EMPLOYEES.map(e => {
      const ot = otOf(e);
      const otVal = ot * e.base / 173 * 1.5;
      const g = e.base + e.tunj + otVal;
      return { e, ot, otVal, g, ded: (e.base + e.tunj) * 0.065, thp: g - (e.base + e.tunj) * 0.065 };
    });
    return `${pageHead("Payroll & Penggajian", "Proses gaji bulanan dengan potongan BPJS & PPh 21 otomatis", `
      <button class="btn" onclick="openSlipGaji()">🧾 Lihat Slip</button>
      <button class="btn" onclick="toast('Export bank transfer file (BCA/BRI)','ok')">⬇ File Transfer Bank</button>
      <button class="btn gold" onclick="runPayroll()">▶ Proses Payroll Desember</button>`)}
    <div class="grid g4" style="margin-bottom:14px">
      ${kpi({ label: "Gross Payroll", value: fmt.rupiah(gross, true), sub: DB.EMPLOYEES.length + " karyawan", icon: "💰" })}
      ${kpi({ label: "Total Potongan", value: fmt.rupiah(bpjsKes + bpjsTk + pph, true), cls: "warn-t", sub: "BPJS + PPh 21" })}
      ${kpi({ label: "Take Home Pay", value: fmt.rupiah(net, true), cls: "ok-t", sub: "Siap ditransfer", icon: "✓" })}
      ${kpi({ label: "Employer Cost", value: fmt.rupiah(gross * 1.1, true), sub: "+ BPJS perusahaan 10%" })}
    </div>
    ${card({
      title: "Simulasi Payroll Desember 2026", sub: "Perhitungan detail per karyawan", pad: false,
      body: table([
        { label: "Karyawan", render: r => avCell(r.e.name, r.e.pos) },
        { label: "Gaji Pokok", cls: "r", render: r => `<span class="mono f11">${fmt.rupiah(r.e.base)}</span>` },
        { label: "Tunjangan", cls: "r", render: r => `<span class="mono f11">${fmt.rupiah(r.e.tunj)}</span>` },
        { label: "Lembur", cls: "r", render: r => `<span class="mono f11">${fmt.rupiah(r.otVal)}</span>` },
        { label: "Potongan BPJS+PPh", cls: "r", render: r => `<span class="mono f11 danger-t">(${fmt.rupiah(r.ded)})</span>` },
        { label: "Take Home", cls: "r", render: r => `<span class="mono b7">${fmt.rupiah(r.thp)}</span>` },
        { label: "", cls: "c", render: r => `<button class="btn sm ghost" onclick="openSlipGaji('${r.e.id}')">🧾</button>` }
      ], rows)
    })}
    <div class="grid g2 mt14">
      ${card({
      title: "Riwayat Payroll Run", sub: "Periode & status pembayaran", pad: false,
      body: table([
        { label: "Periode", render: r => `<span class="strong f11">${r.period}</span><div class="sub">${r.id}</div>` },
        { label: "Karyawan", cls: "c", render: r => r.emp },
        { label: "Gross", cls: "r", render: r => `<span class="mono f11">${fmt.rupiah(r.gross, true)}</span>` },
        { label: "Net", cls: "r", render: r => `<span class="mono b7">${fmt.rupiah(r.net, true)}</span>` },
        { label: "Status", cls: "c", render: r => statusChip(r.status === "Dibayar" ? "Dibayar" : "Draft") }
      ], run)
    })}
      ${card({
      title: "Komponen Potongan & Iuran", sub: "Kepatuhan peraturan",
      body: `<div class="list-row"><div class="dot-ic" style="background:var(--info-bg)">🏥</div><div style="flex:1"><div class="strong f11">BPJS Kesehatan</div><div class="sub">Karyawan 1% · Perusahaan 4%</div></div><span class="mono f11 b7">${fmt.rupiah(gross * .01, true)}</span></div>
        <div class="list-row"><div class="dot-ic" style="background:var(--info-bg)">🛡</div><div style="flex:1"><div class="strong f11">BPJS Ketenagakerjaan</div><div class="sub">JKK 0.24% · JKM 0.3% · JHT 2% · JP 1%</div></div><span class="mono f11 b7">${fmt.rupiah(gross * .0354, true)}</span></div>
        <div class="list-row"><div class="dot-ic" style="background:var(--warn-bg)">📋</div><div style="flex:1"><div class="strong f11">PPh 21</div><div class="sub">TER sesuai PMK 168/2023</div></div><span class="mono f11 b7">${fmt.rupiah(pph, true)}</span></div>
        <div class="list-row"><div class="dot-ic" style="background:#eef2f7">💰</div><div style="flex:1"><div class="strong f11">Kasbon / Pinjaman</div><div class="sub">2 karyawan aktif</div></div><span class="mono f11 b7">${fmt.rupiah(3500000)}</span></div>
        <div class="divider"></div>
        <button class="btn sm" style="width:100%" onclick="toast('e-Filing SPT 21 dibuka','ok')">📤 Export e-Filing PPh 21</button>`
    })}
    </div>`;
  }
});
function runPayroll() {
  openModal({
    title: "Proses Payroll Desember 2026", sub: "Validasi sebelum eksekusi",
    body: `<div class="list-row"><div class="dot-ic" style="background:var(--ok-bg)">✓</div><div class="f12" style="flex:1">Absensi 20 karyawan lengkap (periode 1–30 Nov)</div></div>
      <div class="list-row"><div class="dot-ic" style="background:var(--ok-bg)">✓</div><div class="f12" style="flex:1">Lembur terverifikasi: 5 pengajuan</div></div>
      <div class="list-row"><div class="dot-ic" style="background:var(--warn-bg)">!</div><div class="f12" style="flex:1">2 pengajuan lembur masih menunggu approval</div></div>
      <div class="list-row"><div class="dot-ic" style="background:var(--ok-bg)">✓</div><div class="f12" style="flex:1">Potongan BPJS & PPh 21 terhitung otomatis</div></div>
      <div class="divider"></div>
      <div class="flex between b7"><span>Total Take Home Pay</span><span class="mono ok-t">${fmt.rupiah(DB.EMPLOYEES.reduce((a, e) => a + e.base + e.tunj, 0) * .935)}</span></div>
      <div class="hint mt6">Setelah diproses: slip gaji terkirim otomatis ke email & WhatsApp masing-masing karyawan, serta file transfer bank (BCA/BRI) digenerate.</div>`,
    footer: `<button class="btn" onclick="closeModal()">Batal</button><button class="btn gold" onclick="toast('Payroll diproses — 20 slip gaji terkirim','ok');closeModal()">▶ Proses Sekarang</button>`
  });
}
function openSlipGaji(empId) {
  const e = DB.emp(empId || "E008");
  const ot = DB.OVERTIME.filter(o => o.emp === e.id).reduce((a, o) => a + o.hours, 0);
  const otVal = ot * e.base / 173 * 1.5;
  const gross = e.base + e.tunj + otVal;
  const bpjs = (e.base + e.tunj) * .04, pph = (e.base + e.tunj) * .025;
  const net = gross - bpjs - pph;
  openModal({
    title: "Slip Gaji Digital", sub: "Desember 2026 · PT/CV Lima Samudra Indonesia", size: "",
    body: `<div class="doc" style="padding:0">
      ${docHead()}
      <h2>SLIP GAJI — DESEMBER 2026</h2>
      <div class="grid g2" style="gap:6px;font-size:11.5px">
        <div><b>Nama</b> : ${esc(e.name)}</div><div><b>NIP</b> : ${e.nip}</div>
        <div><b>Jabatan</b> : ${esc(e.pos)}</div><div><b>Divisi</b> : ${DB.div(e.div).name}</div>
        <div><b>Status</b> : ${e.status}</div><div><b>Penempatan</b> : ${esc(e.site || "Kantor Sragen")}</div>
      </div>
      <table class="mt14"><thead><tr><th>Penerimaan</th><th class="r">Jumlah</th><th>Potongan</th><th class="r">Jumlah</th></tr></thead>
        <tbody>
          <tr><td>Gaji Pokok</td><td class="r">${fmt.rupiah(e.base)}</td><td>BPJS Kesehatan (1%)</td><td class="r">${fmt.rupiah((e.base + e.tunj) * .01)}</td></tr>
          <tr><td>Tunjangan Jabatan</td><td class="r">${fmt.rupiah(e.tunj)}</td><td>BPJS TK (JHT+JP)</td><td class="r">${fmt.rupiah((e.base + e.tunj) * .03)}</td></tr>
          <tr><td>Lembur (${ot} jam)</td><td class="r">${fmt.rupiah(otVal)}</td><td>PPh 21</td><td class="r">${fmt.rupiah(pph)}</td></tr>
          <tr><td>Tunjangan Kehadiran</td><td class="r">${fmt.rupiah(250000)}</td><td>—</td><td class="r">—</td></tr>
          <tr style="background:#eef2f7"><td style="font-weight:700">TOTAL PENERIMAAN</td><td class="r" style="font-weight:700">${fmt.rupiah(gross + 250000)}</td>
            <td style="font-weight:700">TOTAL POTONGAN</td><td class="r" style="font-weight:700">${fmt.rupiah(bpjs + pph)}</td></tr>
        </tbody></table>
      <div style="background:var(--navy);color:#fff;padding:11px 14px;border-radius:8px;margin-top:10px;display:flex;justify-content:space-between;align-items:center">
        <div><div style="font-size:9.5px;letter-spacing:1px;opacity:.7">TAKE HOME PAY</div>
        <div style="font-size:17px;font-weight:800">${fmt.rupiah(net + 250000)}</div></div>
        <div style="text-align:right;font-size:10px;opacity:.8">Transfer ke<br>BRI · ***${String(1000 + parseInt(e.id.slice(1)) * 37).slice(-4)}</div>
      </div>
      <div class="doc-sig"><div style="text-align:left">Dibuat HRD<div class="line">Siti Aminah</div></div><div style="text-align:left">Disetujui<div class="line">Fajar Nugroho</div></div></div>
    </div>`,
    footer: `<button class="btn" onclick="closeModal()">Tutup</button><button class="btn" onclick="toast('Slip dikirim ke WhatsApp karyawan','ok')">💬 Kirim WA</button><button class="btn primary" onclick="window.print()">🖨 Cetak</button>`
  });
}

function calHTML() {
  const days = Array.from({ length: 31 }).map((_, i) => {
    const d = i + 1;
    const hasLeave = [1, 2, 3, 4, 5, 8, 22, 23, 24, 25, 26].includes(d);
    return `<div style="border-radius:5px;padding:5px 0;text-align:center;background:${hasLeave ? "#fef3c7" : "#f8fafc"};color:${hasLeave ? "#b45309" : "#64748b"};font-weight:${hasLeave ? 700 : 400}">${d}</div>`;
  }).join("");
  const head = ["S", "S", "R", "K", "J", "S", "M"].map(d => `<div class="tc muted b7">${d}</div>`).join("");
  return `<div style="display:grid;grid-template-columns:repeat(7,1fr);gap:4px;font-size:10px">${head}${days}</div>
    <div class="hint mt10">Tanggal dengan pengajuan cuti/izin disetujui (kuning).</div>`;
}

route("leave", {
  label: "Cuti & Izin", group: "HRD & Payroll", icon: "🌴",
  render() {
    return `${pageHead("Cuti, Izin & Reimbursement", "Manajemen ketidakhadiran dengan saldo cuti otomatis", `<button class="btn primary" onclick="toast('Form pengajuan cuti')">+ Pengajuan</button>`)}
    <div class="grid g4" style="margin-bottom:14px">
      ${kpi({ label: "Menunggu Approval", value: DB.LEAVE_REQUESTS.filter(l => l.status === "Menunggu").length, cls: "warn-t", sub: "Perlu tindakan" })}
      ${kpi({ label: "Disetujui Bulan Ini", value: DB.LEAVE_REQUESTS.filter(l => l.status === "Approved").length, cls: "ok-t", sub: "2 cuti · 1 sakit" })}
      ${kpi({ label: "Sisa Cuti Rata-rata", value: "8,4 hari", sub: "Per karyawan" })}
      ${kpi({ label: "Absensi Tanpa Kabar", value: 0, cls: "ok-t", sub: "Disiplin baik" })}
    </div>
    ${card({
      title: "Pengajuan Cuti & Izin", sub: "Approval berjenjang: atasan → HRD", pad: false,
      body: table([
        { label: "Karyawan", render: l => avCell(DB.emp(l.emp).name, DB.emp(l.emp).pos) },
        { label: "Jenis", render: l => chip(l.type, l.type === "Sakit" ? "danger" : l.type === "Cuti Tahunan" ? "info" : "warn") },
        { label: "Dari", render: l => `<span class="f11">${fmt.fmtDate(l.from)}</span>` },
        { label: "Sampai", render: l => `<span class="f11">${fmt.fmtDate(l.to)}</span>` },
        { label: "Hari", cls: "c", render: l => `<span class="mono b7">${l.days}</span>` },
        { label: "Keterangan", render: l => `<span class="f11 muted">${esc(l.note)}</span>` },
        { label: "Status", cls: "c", render: l => statusChip(l.status) },
        { label: "", cls: "c", render: l => l.status === "Menunggu" ? `<button class="btn sm primary" onclick="toast('Cuti disetujui','ok')">✓</button>` : "" }
      ], DB.LEAVE_REQUESTS)
    })}
    <div class="grid g2 mt14">
      ${card({ title: "Saldo Cuti Karyawan", sub: "Sisa hak cuti tahun 2026", pad: false, body: table([
        { label: "Karyawan", render: e => avCell(e.name, DB.emp(e.id).pos) },
        { label: "Hak", cls: "c", render: () => 12 },
        { label: "Terpakai", cls: "c", render: e => `<span class="mono">${(parseInt(e.id.slice(1)) % 5) + 1}</span>` },
        { label: "Sisa", cls: "c", render: e => `<b class="mono ok-t">${12 - ((parseInt(e.id.slice(1)) % 5) + 1)}</b>` }
      ], DB.EMPLOYEES.slice(0, 8)) })}
      ${card({ title: "Kalender Cuti Desember", sub: "Rencana ketidakhadiran", body: calHTML })}
    </div>`;
  }
});

route("recruitment", {
  label: "Rekrutmen & Training", group: "HRD & Payroll", icon: "🎓", badge: "BARU", badgeCls: "gold",
  render() {
    return `${pageHead("Rekrutmen, Training & Sertifikasi", "Pipeline kandidat, program pelatihan & masa berlaku sertifikat (K3, welding)", `
      <button class="btn" onclick="toast('Form lowongan baru')">+ Lowongan</button>
      <button class="btn primary" onclick="toast('Form jadwal training')">+ Jadwal Training</button>`)}
    <div class="grid g4" style="margin-bottom:14px">
      ${kpi({ label: "Lowongan Aktif", value: DB.RECRUITMENT.length, sub: DB.RECRUITMENT.reduce((a, r) => a + r.qty, 0) + " posisi dibutuhkan" })}
      ${kpi({ label: "Total Kandidat", value: DB.RECRUITMENT.reduce((a, r) => a + r.candidates, 0), cls: "ok-t", sub: "Dalam pipeline" })}
      ${kpi({ label: "Training Terjadwal", value: DB.TRAINING.filter(t => t.status === "Terjadwal").length, cls: "warn-t", sub: DB.TRAINING.reduce((a, t) => a + t.emp, 0) + " peserta" })}
      ${kpi({ label: "Sertifikat Akan Expired", value: 3, cls: "danger-t", sub: "Dalam 90 hari" })}
    </div>
    <div class="grid g2">
      ${card({
      title: "Pipeline Rekrutmen", sub: "Posisi yang dibutuhkan", pad: false,
      body: table([
        { label: "Posisi", render: r => `<div class="strong f12">${esc(r.pos)}</div><div class="sub">${DB.div(r.div).name}</div>` },
        { label: "Butuh", cls: "c", render: r => `<span class="mono b7">${r.qty}</span>` },
        { label: "Kandidat", cls: "c", render: r => `<span class="mono">${r.candidates}</span>` },
        { label: "Tahap", cls: "c", render: r => chip(r.stage, r.stage === "Interview" ? "info" : "gray") },
        { label: "Target", render: r => `<span class="f11">${fmt.fmtDate(r.need)}</span>` }
      ], DB.RECRUITMENT)
    })}
      ${card({
      title: "Training & Sertifikasi", sub: "Program pengembangan kompetensi", pad: false,
      body: table([
        { label: "Program", render: t => `<div class="strong f11">${esc(t.name)}</div><div class="sub">${esc(t.provider)}</div>` },
        { label: "Peserta", cls: "c", render: t => `<span class="mono">${t.emp}</span>` },
        { label: "Tanggal", render: t => `<span class="f11">${fmt.fmtDate(t.date)}</span>` },
        { label: "Status", cls: "c", render: t => statusChip(t.status) }
      ], DB.TRAINING)
    })}
    </div>
    ${card({
      title: "Matriks Sertifikasi Karyawan (Compliance)", sub: "Penting untuk tender & CSMS — sertifikat kedaluwarsa = proyek berisiko", pad: false, cls: "mt14",
      body: table([
        { label: "Karyawan", render: s => avCell(s.n, s.p) },
        { label: "Sertifikat", render: s => `<span class="f11 strong">${esc(s.cert)}</span>` },
        { label: "No.", render: s => `<span class="mono f10">${s.no}</span>` },
        { label: "Berlaku s.d.", render: s => `<span class="f11 ${s.days < 90 ? "danger-t b7" : ""}">${fmt.fmtDate(s.exp)}</span>` },
        { label: "Sisa", cls: "c", render: s => chip(s.days < 90 ? s.days + " hari" : s.days + " hari", s.days < 90 ? "danger" : s.days < 180 ? "warn" : "ok") },
        { label: "Aksi", cls: "c", render: s => `<button class="btn sm" onclick="toast('Reminder perpanjangan dikirim','ok')">⏰ Reminder</button>` }
      ], [
        { n: "Sutrisno", p: "Mandor Blasting", cert: "K3 Umum Kemnaker", no: "K3/2023/8841", exp: "2026-03-10", days: 97 },
        { n: "Dedi Kurniawan", p: "Welder 6G", cert: "Welding 6G BNSP", no: "BNSP/WLD/2231", exp: "2026-01-20", days: 48 },
        { n: "Ahmad Fauzi", p: "Safety Officer", cert: "Ahli K3 Umum", no: "K3/2022/5510", exp: "2026-02-05", days: 64 },
        { n: "Joko Susilo", p: "Mandor Piping", cert: "Piping Inspector", no: "PI/2024/1122", exp: "2027-05-01", days: 514 },
        { n: "Rizky Pratama", p: "Marine Engineer", cert: "ATT-II (Ahli Teknik Kapal)", no: "ATT2/2023/0871", exp: "2028-08-14", days: 984 },
        { n: "Agus Setiawan", p: "Fitter", cert: "Working at Height", no: "WAH/2024/3320", exp: "2026-01-05", days: 33 }
      ])
    })}`;
  }
});

/* ================= K3 / SAFETY (modul baru) ================= */
navGroup("Operasional & K3");

route("safety", {
  label: "K3 / HSE & CSMS", group: "Operasional & K3", icon: "🦺", badge: "BARU", badgeCls: "gold",
  render() {
    const S = DB.SAFETY_STATS;
    return `${pageHead("K3 / HSE & CSMS", "Safety observation, toolbox meeting, permit to work & audit — syarat mutlak tender migas", `
      <button class="btn" onclick="toast('Form observasi K3')">+ Laporan K3</button>
      <button class="btn primary" onclick="toast('Permit to Work diterbitkan','ok')">📝 Permit to Work</button>`)}
    <div class="grid g5" style="margin-bottom:14px">
      ${kpi({ label: "Hari Tanpa LTI", value: S.daysSince, cls: "ok-t", sub: "Sejak " + fmt.fmtDate(S.lastLti), icon: "🦺" })}
      ${kpi({ label: "Manhours", value: fmt.num(S.manHours), sub: "Akumulasi tahun ini", icon: "⏱" })}
      ${kpi({ label: "Kepatuhan APD", value: S.ppeCompliance + "%", cls: "ok-t", sub: "Audit sampling", icon: "✓" })}
      ${kpi({ label: "Toolbox Meeting", value: S.toolBox, sub: "Sesi tahun ini", icon: "👥" })}
      ${kpi({ label: "Skor Audit CSMS", value: S.auditScore, cls: "ok-t", sub: "Audit " + fmt.fmtDate(S.lastAudit), icon: "📋" })}
    </div>
    <div class="grid g-2-1">
      ${card({
      title: "Safety Observation Report (SOR)", sub: "Near miss, unsafe action & condition — dilaporkan dari mobile", pad: false,
      body: table([
        { label: "Tgl", render: s => `<span class="f11">${fmt.fmtDate(s.date)}</span>` },
        { label: "Tipe", render: s => chip(s.type, s.type === "Near Miss" ? "warn" : s.type === "Unsafe Action" ? "danger" : "info") },
        { label: "Temuan", render: s => `<div class="f11 strong">${esc(s.desc.slice(0, 58))}</div><div class="sub">${esc(s.site)} · ${DB.proj(s.project).code}</div>` },
        { label: "Severity", cls: "c", render: s => chip(s.severity, s.severity === "High" ? "danger" : s.severity === "Medium" ? "warn" : "gray") },
        { label: "Pelapor", render: s => `<span class="f11">${DB.emp(s.reporter).name.split(" ")[0]}</span>` },
        { label: "Status", cls: "c", render: s => statusChip(s.status) }
      ], DB.SAFETY_OBS)
    })}
      ${card({
      title: "Statistik Insiden", sub: "Klasifikasi tahun ini",
      body: `<div class="grid g2" style="gap:8px">
        <div class="card" style="padding:10px;background:#dcfce7"><div class="small-caps" style="color:#15803d">Lost Time Injury</div><div class="f18 b8" style="color:#15803d">0</div></div>
        <div class="card" style="padding:10px;background:#fef3c7"><div class="small-caps" style="color:#b45309">Near Miss</div><div class="f18 b8" style="color:#b45309">2</div></div>
        <div class="card" style="padding:10px;background:#fee2e2"><div class="small-caps" style="color:#b91c1c">Unsafe Action</div><div class="f18 b8" style="color:#b91c1c">1</div></div>
        <div class="card" style="padding:10px;background:#dbeafe"><div class="small-caps" style="color:#1d4ed8">Unsafe Cond.</div><div class="f18 b8" style="color:#1d4ed8">2</div></div>
      </div>
      <div class="section-title">Tren Insiden 6 Bulan</div>
      ${CH.columns([{ k: "Jul", v: 3 }, { k: "Agu", v: 2 }, { k: "Sep", v: 2 }, { k: "Okt", v: 1 }, { k: "Nov", v: 3 }, { k: "Des", v: 2 }], 96)}`
    })}
    </div>
    <div class="grid g3 mt14">
      ${card({ title: "Permit to Work Aktif", sub: "Izin kerja berisiko tinggi", body: [
        ["Hot Work Permit", "P001 · Area blasting", "ok"],
        ["Confined Space Entry", "P006 · Tank cleaning", "warn"],
        ["Working at Height", "P003 · Scaffold blok 2", "ok"],
        ["Lifting Operation", "P001 · Crane 5T", "ok"]
      ].map(([n, s, c]) => `<div class="list-row" style="padding:7px 0"><div class="dot-ic" style="background:var(--${c === "ok" ? "ok" : "warn"}-bg)">📝</div>
        <div style="flex:1"><div class="strong f11">${n}</div><div class="sub">${s}</div></div>${chip("Aktif", c)}</div>`).join("") })}
      ${card({ title: "Kewajiban CSMS untuk Tender", sub: "Checklist kelengkapan", body: [
        ["Kebijakan K3 tertanda tangan", true], ["Struktur organisasi K3", true], ["JSA / HIRADC semua pekerjaan", true],
        ["Prosedur tanggap darurat", true], ["Sertifikat ahli K3 (2 org)", true], ["Audit internal K3 tahunan", false]
      ].map(([n, ok]) => `<div class="flex between f11" style="padding:4px 0"><span>${ok ? "✅" : "⚠️"} ${n}</span>${chip(ok ? "Ada" : "Perlu update", ok ? "ok" : "warn")}</div>`).join("") +
        `<div class="hint mt10">Satu dokumen kurang dapat menggugurkan kualifikasi tender migas.</div>` })}
      ${card({ title: "Safety Leadership Board", sub: "Peringkat kepatuhan per site",
        body: CH.hbars([{ k: "Dock Lamongan", v: 96, c: "#16a34a" }, { k: "Surabaya TJP", v: 92, c: "#0f766e" }, { k: "Adiluhung", v: 88, c: "#f0a71b" }, { k: "Workshop Sragen", v: 82, c: "#ea580c" }], { fmt: v => v + "%" }) })}
    </div>`;
  }
});

/* ================= DOCUMENT CONTROL (modul baru) ================= */
route("documents", {
  label: "Document Control", group: "Operasional & K3", icon: "🗂", badge: "BARU", badgeCls: "gold",
  render() {
    const docs = [
      { no: "DOK-P001-012", name: "Working Instruction Blasting SA 2.5", type: "Prosedur", project: "P001", ver: "Rev.2", date: "2026-10-08", by: "E007", status: "Approved" },
      { no: "DOK-P001-015", name: "JSA Deck Replating", type: "JSA", project: "P001", ver: "Rev.1", date: "2026-10-20", by: "E018", status: "Approved" },
      { no: "DOK-P001-020", name: "Method Statement Coating 3 Layer", type: "Metode", project: "P001", ver: "Rev.3", date: "2026-11-02", by: "E007", status: "Approved" },
      { no: "DOK-P002-008", name: "Overhaul Manual Engine (OEM)", type: "Manual", project: "P002", ver: "Rev.0", date: "2026-09-20", by: "E007", status: "Approved" },
      { no: "DOK-P003-003", name: "Cutting Plan Hull Block", type: "Drawing", project: "P003", ver: "Rev.4", date: "2026-11-25", by: "E017", status: "Menunggu" },
      { no: "DOK-P003-004", name: "WPS Welding 6G (AWS D1.1)", type: "WPS", project: "P003", ver: "Rev.1", date: "2026-11-18", by: "E007", status: "Approved" },
      { no: "DOK-QC-002", name: "ITP (Inspection & Test Plan)", type: "QC", project: "P001", ver: "Rev.2", date: "2026-10-05", by: "E006", status: "Approved" },
      { no: "DOK-QC-005", name: "Report NDT Radiography", type: "QC Report", project: "P001", ver: "Rev.0", date: "2026-11-28", by: "E006", status: "Draft" },
      { no: "DOK-HR-011", name: "Matriks Kompetensi Welder", type: "HRD", project: "-", ver: "Rev.5", date: "2026-11-10", by: "E012", status: "Approved" },
      { no: "DOK-FIN-004", name: "SOP Pengadaan & Approval", type: "SOP", project: "-", ver: "Rev.3", date: "2026-09-01", by: "E003", status: "Approved" }
    ];
    return `${pageHead("Document Control & Revisi", "Kendali dokumen teknik, gambar, WPS & sertifikat — versi terkontrol", `
      <button class="btn" onclick="toast('Upload dokumen')">⬆ Upload</button>
      <button class="btn primary" onclick="toast('Nomor dokumen baru dibuat')">+ Dokumen Baru</button>`)}
    <div class="grid g4" style="margin-bottom:14px">
      ${kpi({ label: "Total Dokumen", value: docs.length, sub: "Terkontrol" })}
      ${kpi({ label: "Menunggu Approval", value: docs.filter(d => d.status === "Menunggu").length, cls: "warn-t", sub: "Perlu tanda tangan" })}
      ${kpi({ label: "Revisi Bulan Ini", value: 4, sub: "Perubahan terdokumentasi" })}
      ${kpi({ label: "Dokumen Kedaluwarsa", value: 1, cls: "danger-t", sub: "Perlu update" })}
    </div>
    ${card({
      title: "Register Dokumen", sub: "Nomor otomatis: DOK-[PROYEK]-[URUT] · setiap revisi tersimpan", pad: false,
      body: table([
        { label: "No. Dokumen", render: d => `<span class="mono f10 strong">${d.no}</span>` },
        { label: "Nama Dokumen", render: d => `<div class="f11 strong">${esc(d.name)}</div><div class="sub">${d.type}</div>` },
        { label: "Proyek", cls: "c", render: d => d.project === "-" ? `<span class="sub">Umum</span>` : `<span class="tag">${DB.proj(d.project).code}</span>` },
        { label: "Versi", cls: "c", render: d => chip(d.ver, "teal") },
        { label: "Tanggal", render: d => `<span class="f11">${fmt.fmtDate(d.date)}</span>` },
        { label: "Pembuat", render: d => `<span class="f11">${DB.emp(d.by).name.split(" ")[0]}</span>` },
        { label: "Status", cls: "c", render: d => statusChip(d.status) },
        { label: "Aksi", cls: "c", render: d => `<button class="btn sm ghost" onclick="toast('Riwayat revisi ${d.no}')">Riwayat</button>` }
      ], docs)
    })}
    ${card({
      title: "Kenapa ini penting", sub: "Mencegah kesalahan fatal di lapangan", cls: "mt14",
      body: `<div class="grid g3" style="gap:14px">
        <div><div class="small-caps">Risiko tanpa kendali dokumen</div><div class="f12 mt6">Mandor memakai gambar/WPS versi lama → pekerjaan bongkar ulang, klaim, dan risiko K3.</div></div>
        <div><div class="small-caps">Bagaimana sistem membantu</div><div class="f12 mt6">QR code di setiap dokumen cetak. Scan → selalu membuka versi terbaru + status approval.</div></div>
        <div><div class="small-caps">Integrasi</div><div class="f12 mt6">Dokumen wajib ter-approve sebelum pekerjaan bisa dimulai di aplikasi mobile (hard gate).</div></div>
      </div>`
    })}`;
  }
});

/* ================= FLEET & ASET OPERASIONAL (modul baru) ================= */
route("fleet", {
  label: "Fleet Kapal & Aset Alat", group: "Operasional & K3", icon: "🚢", badge: "BARU", badgeCls: "gold",
  render() {
    return `${pageHead("Fleet Kapal, Alat Berat & Maintenance", "Monitoring armada, sertifikat klasifikasi & jadwal perawatan preventif", `
      <button class="btn" onclick="toast('Jadwal docking baru')">+ Jadwal Docking</button>
      <button class="btn primary" onclick="toast('Work order maintenance dibuat','ok')">🔧 Work Order</button>`)}
    <div class="grid g3" style="margin-bottom:14px">
      ${DB.FLEET.map(v => `<div class="card card-pad">
        <div class="flex between center"><div><div class="small-caps">${v.id}</div><div class="f13 b8 mt6">${esc(v.name)}</div><div class="sub">${esc(v.type)}</div></div>${statusChip(v.status)}</div>
        <div class="divider"></div>
        <div class="flex between f11"><span class="muted">Kondisi Lambung</span><b class="mono">${v.hull}%</b></div>
        <div class="mt6">${bar(v.hull, v.hull < 80 ? "danger" : "gold")}</div>
        <div class="grid g2 mt10" style="gap:6px">
          <div><div class="small-caps">Docking Terakhir</div><div class="f11">${fmt.fmtDate(v.lastDock)}</div></div>
          <div><div class="small-caps">Docking Berikut</div><div class="f11 ${v.status === "Docking" ? "warn-t b7" : ""}">${fmt.fmtDate(v.nextDock)}</div></div>
        </div>
        <div class="small-caps mt10">Sertifikat Klasifikasi</div>
        <div class="f11">${fmt.fmtDate(v.cert)} ${v.cert > "2026-03-01" ? chip("Aman", "ok") : chip("Segera", "warn")}</div>
      </div>`).join("")}
    </div>
    <div class="grid g2">
      ${card({
      title: "Register Alat & Jadwal Perawatan", sub: "Preventive maintenance berbasis jam pakai", pad: false,
      body: table([
        { label: "Alat", render: a => `<div class="strong f11">${esc(a.name)}</div><div class="sub">${a.no} · ${a.type}</div>` },
        { label: "Status", cls: "c", render: a => statusChip(a.status) },
        { label: "Lokasi", render: a => `<span class="sub">${esc(a.owner)}</span>` },
        { label: "Nilai Buku", cls: "r", render: a => `<span class="mono f11">${fmt.rupiah(a.value, true)}</span>` },
        { label: "Service Berikut", render: a => `<span class="f11">${fmt.fmtDate(a.maint)}</span>` }
      ], DB.ASSETS)
    })}
      ${card({ title: "Biaya Maintenance 6 Bulan", sub: "Realisasi vs anggaran (Rp juta)", body: CH.area([
        { data: [12, 8, 15, 22, 9, 28], color: "#dc2626" }, { data: [15, 15, 15, 20, 20, 25], color: "#94a3b8", fill: false, dash: true }
      ], ["Jul", "Agu", "Sep", "Okt", "Nov", "Des"], { h: 150, fmtY: v => Math.round(v) }) +
        `<div class="hint mt6">Des melonjak karena perbaikan sprayer & kompresor. Rekomendasi: alokasikan budget maintenance 2% dari nilai aset.</div>` })}
    </div>`;
  }
});
