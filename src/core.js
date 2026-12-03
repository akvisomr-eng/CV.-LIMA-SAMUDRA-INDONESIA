/* ================= LSI ENTERPRISE — CORE (shell, router, UI kit) ================= */
const ROUTES = {};       // key -> {label, group, icon, render, badge}
const NAV_GROUPS = [];

function route(key, def) { ROUTES[key] = Object.assign({ key }, def); }
function navGroup(name) { if (!NAV_GROUPS.includes(name)) NAV_GROUPS.push(name); }

/* ---------- UI kit ---------- */
const esc = s => String(s ?? "").replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

function chip(text, cls = "gray", dot = false) {
  return `<span class="chip ${cls}">${dot ? '<i class="d"></i>' : ""}${esc(text)}</span>`;
}
function statusChip(s) {
  const m = {
    "Aktif": "ok", "Lunas": "ok", "Selesai": "ok", "Approved": "ok", "Complete": "ok", "Diterima": "ok", "Dibayar": "ok", "Operasi": "ok", "Closed": "ok",
    "Berjalan": "info", "Digunakan": "info", "Terjadwal": "info", "Draft": "gray", "Idle": "gray", "Menunggu": "warn", "Menunggu QC": "warn",
    "Menunggu Approval": "warn", "Partial": "warn", "Sebagian": "warn", "Investigasi": "warn", "Tindak Lanjut": "warn", "Docking": "warn", "Cuti": "warn",
    "Belum Lunas": "info", "Jatuh Tempo": "danger", "Terbuka": "danger", "Rusak": "danger", "Kalah": "danger", "Sakit": "danger", "Dikirim": "info",
    "Tender": "purple", "Penawaran": "purple", "Menang": "ok", "Hadir": "ok", "Izin": "warn", "Diajukan": "info", "Leads Baru": "gray"
  };
  return chip(s, m[s] || "gray", true);
}
function bar(p, cls = "", h = "") {
  const v = Math.max(0, Math.min(100, Number(p) || 0));
  return `<div class="bar ${cls} ${h}"><i style="width:${v}%"></i></div>`;
}
function pbarRow(p, cls = "") {
  return `<div class="pbar-row"><div class="bar thin ${cls}"><i style="width:${Math.min(100, p)}%"></i></div><span class="mono f11 b6" style="min-width:32px;text-align:right">${Math.round(p)}%</span></div>`;
}
function av(name, cls = "") {
  const words = String(name || "?").replace(/^(PT|CV|UD|KM|TB)\.?\s+/i, "").split(/\s+/).filter(w => /[A-Za-z0-9]/.test(w));
  let init = words.slice(0, 2).map(w => w[0]).join("").toUpperCase();
  if (init.length < 2 && words[0]) init = words[0].slice(0, 2).toUpperCase();
  const h = [...String(name || "X")].reduce((a, c) => a + c.charCodeAt(0), 0);
  const pal = ["#0f766e", "#2563eb", "#7c3aed", "#db2777", "#ea580c", "#0891b2", "#16a34a", "#ca8a04", "#be123c", "#4f46e5"];
  return `<span class="av ${cls}" style="background:${pal[h % pal.length]}">${init}</span>`;
}
function avCell(name, sub) {
  return `<div class="av-cell">${av(name)}<div><div class="strong">${esc(name)}</div>${sub ? `<div class="sub">${esc(sub)}</div>` : ""}</div></div>`;
}
function kpi({ label, value, sub, trend, cls = "", icon = "" }) {
  return `<div class="kpi">
    <div class="lbl">${icon ? `<span>${icon}</span>` : ""}${esc(label)}</div>
    <div class="val ${cls}">${value}</div>
    <div class="sub">${trend ? `<span class="trend ${trend.type}">${trend.text}</span>` : ""}${sub || ""}</div>
  </div>`;
}
function card({ title, sub, right, body, pad = true, cls = "" }) {
  return `<div class="card ${cls}">
    ${title ? `<div class="card-head"><div><h3>${title}</h3>${sub ? `<div class="sub">${sub}</div>` : ""}</div><div class="right">${right || ""}</div></div>` : ""}
    <div class="${pad ? "card-pad" : ""}">${body}</div>
  </div>`;
}
function table(cols, rows, opts = {}) {
  const head = cols.map(c => `<th class="${c.cls || ""}">${c.label}</th>`).join("");
  const body = rows.map(r => `<tr ${r.__click ? `onclick="${r.__click}" style="cursor:pointer"` : ""}>${cols.map(c => `<td class="${c.cls || ""}">${c.render ? c.render(r) : esc(r[c.key] ?? "")}</td>`).join("")}</tr>`).join("");
  return `<div class="tbl-wrap"><table><thead><tr>${head}</tr></thead><tbody>${body || `<tr><td colspan="${cols.length}"><div class="empty"><div class="ic">∅</div>Tidak ada data</div></td></tr>`}</tbody></table></div>`;
}
function pageHead(title, subtitle, actions = "") {
  return `<div class="page-head"><div><h1>${title}</h1>${subtitle ? `<p>${subtitle}</p>` : ""}</div>${actions ? `<div class="actions">${actions}</div>` : ""}</div>`;
}
function docHead() {
  return `<div class="doc-head">
    <div class="doc-logo">LSI</div>
    <div>
      <div style="font-size:15px;font-weight:800;color:var(--navy);letter-spacing:.3px">${DB.COMPANY.name}</div>
      <div style="font-size:10px;color:#475569">${DB.COMPANY.address}</div>
      <div style="font-size:10px;color:#475569">HP ${DB.COMPANY.phone} · ${DB.COMPANY.email}</div>
      <div style="font-size:9.5px;color:#64748b">NIB ${DB.COMPANY.nib} · NPWP ${DB.COMPANY.npwp}</div>
    </div>
  </div>`;
}

/* ---------- modal / drawer / toast ---------- */
let _modalStack = [];
function openModal({ title, sub, body, footer = "", size = "", onMount }) {
  const el = document.createElement("div");
  el.className = "overlay";
  el.innerHTML = `<div class="modal ${size}">
      <div class="modal-head"><div><h3>${title}</h3>${sub ? `<p>${sub}</p>` : ""}</div><button class="x" data-x>×</button></div>
      <div class="modal-body">${body}</div>
      ${footer ? `<div class="modal-foot">${footer}</div>` : ""}
    </div>`;
  document.body.appendChild(el);
  _modalStack.push(el);
  el.addEventListener("click", e => { if (e.target === el || e.target.hasAttribute("data-x")) closeModal(); });
  if (onMount) onMount(el);
  return el;
}
function closeModal() {
  const el = _modalStack.pop();
  if (el) el.remove();
}
function openDrawer({ title, body, footer = "", onMount }) {
  const el = document.createElement("div");
  el.className = "overlay";
  el.style.padding = "0";
  el.style.justifyContent = "flex-end";
  el.innerHTML = `<div class="drawer">
    <div class="modal-head"><div><h3>${title}</h3></div><button class="x" data-x>×</button></div>
    <div class="modal-body">${body}</div>
    ${footer ? `<div class="modal-foot">${footer}</div>` : ""}</div>`;
  document.body.appendChild(el);
  _modalStack.push(el);
  el.addEventListener("click", e => { if (e.target === el || e.target.hasAttribute("data-x")) closeModal(); });
  if (onMount) onMount(el);
  return el;
}
function toast(msg, type = "") {
  let wrap = document.getElementById("toasts");
  if (!wrap) { wrap = document.createElement("div"); wrap.id = "toasts"; document.body.appendChild(wrap); }
  const t = document.createElement("div");
  t.className = "toast " + type;
  t.innerHTML = `<span>${type === "ok" ? "✔" : type === "danger" ? "⚠" : type === "warn" ? "!" : "ℹ"}</span><span>${msg}</span>`;
  wrap.appendChild(t);
  setTimeout(() => { t.style.opacity = "0"; t.style.transform = "translateY(6px)"; t.style.transition = ".3s"; setTimeout(() => t.remove(), 320); }, 2800);
}
function confirmAction(msg, onYes) {
  openModal({
    title: "Konfirmasi", body: `<p style="font-size:13px">${msg}</p>`,
    footer: `<button class="btn" onclick="closeModal()">Batal</button><button class="btn primary" id="cfmYes">Ya, lanjutkan</button>`,
    onMount: el => el.querySelector("#cfmYes").onclick = () => { closeModal(); onYes(); }
  });
}

/* ---------- state ---------- */
const APP = {
  route: "dash",
  user: DB.EMPLOYEES[0],
  role: "Direktur Utama",
  sidebarOpen: window.innerWidth > 1024,
  filters: {},
  rabItems: DB.RAB_TEMPLATE_ITEMS.map(i => Object.assign({}, i)),
  proposal: {}
};

/* ---------- shell ---------- */
function buildShell() {
  const groups = {};
  Object.values(ROUTES).forEach(r => {
    const g = r.group || "Lainnya";
    (groups[g] = groups[g] || []).push(r);
  });
  const navHTML = NAV_GROUPS.filter(g => groups[g]).map(g => `
    <div class="nav-sec">${g}</div>
    ${groups[g].map(r => `<div class="nav-item" data-nav="${r.key}" onclick="go('${r.key}')">
      <span class="ic">${r.icon || "•"}</span><span>${r.label}</span>
      ${r.badge ? `<span class="badge ${r.badgeCls || ""}">${r.badge}</span>` : ""}
    </div>`).join("")}
  `).join("");

  document.getElementById("app").innerHTML = `
  <aside class="sidebar ${APP.sidebarOpen ? "" : "hide"}" id="sidebar">
    <div class="brand">
      <div class="brand-logo">LSI</div>
      <div class="brand-txt"><b>LIMA SAMUDRA</b><span>Enterprise Suite</span></div>
    </div>
    <nav class="nav" id="nav">${navHTML}</nav>
    <div class="sidebar-foot">
      <div class="sf-user">
        <div class="av">WA</div>
        <div style="flex:1;min-width:0"><b>Purwanto</b><span>Direktur Utama</span></div>
        <button class="icon-btn" style="color:#8fabc6;font-size:13px" onclick="openProfile()" title="Profil">⚙</button>
      </div>
    </div>
  </aside>
  <div class="main">
    <header class="topbar">
      <button class="burger" onclick="toggleSidebar()">☰</button>
      <div class="crumb" id="crumb"></div>
      <div class="searchbox" onclick="openSearch()">
        <span style="color:#94a3b8;font-size:12px">⌕</span>
        <input placeholder="Cari proyek, pelanggan, material…" readonly style="cursor:pointer">
        <kbd>⌘K</kbd>
      </div>
      <button class="icon-btn" onclick="openAI()" title="AI Assistant"><span>✦</span></button>
      <button class="icon-btn" onclick="openNotifs()" title="Notifikasi">🔔<span class="dot"></span></button>
      <button class="icon-btn" onclick="window.print()" title="Cetak">🖨</button>
      <div class="av-top">WA</div>
    </header>
    <main class="content" id="view"></main>
  </div>`;
  window.addEventListener("hashchange", onHash);
  document.addEventListener("keydown", e => {
    if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") { e.preventDefault(); openSearch(); }
    if (e.key === "Escape") closeModal();
  });
}

function toggleSidebar() {
  const sb = document.getElementById("sidebar");
  sb.classList.toggle("open");
  sb.classList.toggle("hide");
}
function go(key) {
  if (!ROUTES[key]) key = "dash";
  APP.route = key;
  location.hash = "#/" + key;
  render();
  if (window.innerWidth <= 1024) {
    const sb = document.getElementById("sidebar");
    sb.classList.remove("open");
  }
}
function onHash() {
  const k = location.hash.replace("#/", "").split("?")[0] || "dash";
  if (ROUTES[k]) { APP.route = k; render(); }
}
function render() {
  const r = ROUTES[APP.route] || ROUTES.dash;
  document.querySelectorAll(".nav-item").forEach(n => n.classList.toggle("active", n.dataset.nav === APP.route));
  document.getElementById("crumb").innerHTML = `<span>${r.group || "Utama"}</span><span style="opacity:.5">/</span><b>${r.label}</b>`;
  const view = document.getElementById("view");
  view.innerHTML = "";
  try {
    view.innerHTML = r.render();
  } catch (e) {
    view.innerHTML = `<div class="card card-pad"><b>Terjadi kesalahan render:</b><pre style="font-size:11px;white-space:pre-wrap">${esc(e.message)}\n${esc(e.stack || "")}</pre></div>`;
    console.error(e);
  }
  view.querySelectorAll("[data-scroll]").forEach(el => el.scrollTop = 0);
  if (r.after) r.after();
  window.scrollTo({ top: 0, behavior: "instant" });
}

/* ---------- global search ---------- */
function openSearch() {
  openModal({
    title: "Pencarian Global", sub: "Cari di seluruh modul", size: "",
    body: `<input type="text" id="gsInput" placeholder="Ketik nama proyek, pelanggan, material, karyawan…" autofocus oninput="gsRun(this.value)">
      <div id="gsRes" class="mt14"></div>`,
    onMount: el => setTimeout(() => el.querySelector("#gsInput").focus(), 60)
  });
  gsRun("");
}
function gsRun(q) {
  const box = document.getElementById("gsRes");
  if (!box) return;
  q = (q || "").toLowerCase().trim();
  const out = [];
  const add = (group, items) => { if (items.length) out.push({ group, items }); };
  if (q) {
    add("Proyek", DB.PROJECTS.filter(p => (p.name + p.code + p.customer).toLowerCase().includes(q)).slice(0, 4).map(p => ({ t: p.name, s: p.code + " · " + DB.cust(p.customer).name, k: "project:" + p.id })));
    add("Pelanggan", DB.CUSTOMERS.filter(c => (c.name + c.code + c.city).toLowerCase().includes(q)).slice(0, 4).map(c => ({ t: c.name, s: c.code + " · " + c.city, k: "cust:" + c.id })));
    add("Material", DB.MATERIALS.filter(m => (m.name + m.sku).toLowerCase().includes(q)).slice(0, 4).map(m => ({ t: m.name, s: m.sku + " · stok " + m.stock + " " + m.unit, k: "mat:" + m.id })));
    add("Karyawan", DB.EMPLOYEES.filter(e => (e.name + e.pos + e.nip).toLowerCase().includes(q)).slice(0, 4).map(e => ({ t: e.name, s: e.nip + " · " + e.pos, k: "emp:" + e.id })));
    add("Modul", Object.values(ROUTES).filter(r => r.label.toLowerCase().includes(q)).slice(0, 5).map(r => ({ t: r.label, s: r.group, k: "page:" + r.key })));
  } else {
    add("Akses cepat", [
      { t: "Executive Dashboard", s: "Ringkasan perusahaan", k: "page:dash" },
      { t: "Pipeline CRM", s: "Leads & peluang", k: "page:crmPipeline" },
      { t: "Generator RAB", s: "Buat RAB otomatis", k: "page:rabGen" },
      { t: "Payroll", s: "Proses gaji", k: "page:payroll" },
      { t: "AI Assistant", s: "Tanya apa saja", k: "page:ai" }
    ]);
  }
  box.innerHTML = out.length ? out.map(g => `<div class="section-title" style="margin:12px 0 5px">${g.group}</div>
    ${g.items.map(i => `<div class="list-row" style="padding:7px 0;cursor:pointer" onclick="gsPick('${i.k}')">
      <div class="dot-ic" style="background:#eef2f7">›</div>
      <div style="flex:1;min-width:0"><div class="strong f12">${esc(i.t)}</div><div class="sub">${esc(i.s)}</div></div>
    </div>`).join("")}`).join("") : `<div class="empty"><div class="ic">⌕</div>Tidak ditemukan</div>`;
}
function gsPick(k) {
  closeModal();
  const [type, id] = k.split(":");
  if (type === "page") return go(id);
  if (type === "project") { APP.openProject = id; return go("projectDetail"); }
  if (type === "cust") { APP.openCust = id; return go("crmCustomers"); }
  if (type === "mat") { APP.openMat = id; return go("warehouse"); }
  if (type === "emp") { APP.openEmp = id; return go("employees"); }
}

/* ---------- notif & profile ---------- */
function openNotifs() {
  openModal({
    title: "Notifikasi", sub: "6 belum dibaca",
    body: DB.NOTIFS.map(n => `<div class="list-row">
      <div class="dot-ic" style="background:${n.tone === "danger" ? "var(--danger-bg)" : n.tone === "warn" ? "var(--warn-bg)" : n.tone === "ok" ? "var(--ok-bg)" : "var(--info-bg)"}">${n.icon}</div>
      <div style="flex:1"><div class="strong f12">${esc(n.title)}</div><div class="sub">${esc(n.detail)}</div></div>
    </div>`).join(""),
    footer: `<button class="btn" onclick="closeModal()">Tutup</button><button class="btn primary" onclick="toast('Semua notifikasi ditandai dibaca','ok');closeModal()">Tandai semua dibaca</button>`
  });
}
function openProfile() {
  openModal({
    title: "Profil & Pengaturan Cepat", sub: "Purwanto — Direktur Utama",
    body: `<div class="flex gap10 center mb0" style="margin-bottom:14px">${av("Purwanto", "av-lg")}
        <div><div class="strong">Purwanto</div><div class="sub">purwanto@limasamudra.co.id</div></div>
        <div class="right">${chip("Administrator", "teal")}</div></div>
      <div class="divider"></div>
      <div class="field"><label>Mode Tampilan</label><select><option>Terang (Light)</option><option>Gelap (segera)</option></select></div>
      <div class="field"><label>Perusahaan Aktif</label><select><option>CV. Lima Samudra Indonesia (Utama)</option><option>Trading Unit</option></select></div>
      <div class="field"><label>Zona Waktu</label><select><option>Asia/Jakarta (WIB)</option><option>Asia/Makassar (WITA)</option></select></div>
      <div class="small-caps mt14">Hak akses modul</div>
      <div class="pill-row mt6">${["CRM","ERP","Project","Warehouse","HRD","Payroll","BI","Audit"].map(m => chip(m, "teal")).join("")}</div>`,
    footer: `<button class="btn" onclick="closeModal()">Tutup</button><button class="btn primary" onclick="toast('Pengaturan disimpan','ok');closeModal()">Simpan</button>`
  });
}
function openAI() { go("ai"); }

/* ---------- boot ---------- */
function boot() {
  buildShell();
  onHash();
  render();
}
window.addEventListener("DOMContentLoaded", boot);
