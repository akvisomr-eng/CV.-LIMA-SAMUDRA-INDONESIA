// =====================================================================
//  SUPABASE ADAPTER — LSI Enterprise Suite
//  Mengganti data layer demo (data.js) dengan Postgres/Supabase.
//  Cara pakai:  index.html sudah memuat src/supabase-adapter.js
//  Isi konstanta di bawah (atau isi lewat window.LSI_ENV sebelum script ini).
// =====================================================================

const SUPABASE_URL = (window.LSI_ENV && window.LSI_ENV.SUPABASE_URL) || "https://uerzvwgyqubexqislwpu.supabase.co";
const SUPABASE_ANON_KEY = (window.LSI_ENV && window.LSI_ENV.SUPABASE_ANON_KEY) || "ISI_PUBLISHABLE_KEY_DI_SINI";

// Klien dibuat defensif: bila pustaka supabase-js gagal dimuat (CDN diblokir / offline),
// aplikasi tetap berjalan dalam MODE DEMO alih-alih layar kosong.
let sb = window.__LSI_SB || null;
try {
  if (!sb) {
    if (!window.supabase || typeof window.supabase.createClient !== "function") {
      throw new Error("pustaka supabase-js tidak termuat");
    }
    sb = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
      auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true },
      realtime: { params: { eventsPerSecond: 4 } }
    });
  }
} catch (e) {
  console.warn("[lsi] supabase-js tidak tersedia → MODE DEMO. Penyebab:", e.message,
    "\nPastikan vendor/supabase-js.js ada atau koneksi internet aktif.");
}

const RT = {
  projects: [], customers: [], leads: [], employees: [], materials: [],
  invoices: [], purchase_orders: [], safety_obs: [], risks: [], activities: [],
  warehouses: [], suppliers: [], payroll_runs: [], leaves: [], overtime: [],
  assets: [], vessels: [], certifications: [], documents: [], budget_costs: [],
  expenses: [], milestones: [], issues: [], rab_headers: [], rab_items: [],
  gr_list: [], bank_accounts: [], trainings: []
};

let ME = null;
const KEY = { po: new Map(), inv: new Map(), lead: new Map(), leave: new Map(), ot: new Map() };
// konversi nilai tanggal demo (2026-xx) → tahun berjalan agar selalu "hidup"
function liveDate(d) {
  if (!d) return d;
  const s = String(d).slice(0, 10);
  const y = new Date().getFullYear();
  return /^\d{4}-\d{2}-\d{2}$/.test(s) ? y + s.slice(4) : d;
}

const n2 = v => Number(v || 0);

// =====================================================================
// 1. AUTH
// =====================================================================
async function initAuth() {
  const { data: { session } } = await sb.auth.getSession();
  if (!session) return { authed: false };

  const { data: rows, error } = await sb.from("v_me").select("*");
  if (error) console.warn("[lsi] v_me:", error.message);
  const me = (rows || []).find(r => r.user_id === session.user.id) || (rows || [])[0];

  ME = me || { full_name: session.user.email, role: "mandor" };
  ME.email = ME.email || session.user.email;

  // sinkronkan: profil → nama user di sidebar & APP.user
  if (window.APP) {
    const emp = RT.employees.find(e => e.id === ME.employee_id);
    if (emp) APP.user = emp;
    APP.role = ME.role;
    APP.me = ME;
  }
  return { authed: true, me: ME };
}

async function login(email, password) {
  const { data, error } = await sb.auth.signInWithPassword({ email, password });
  if (error) throw error;
  return data;
}
async function logoutSupabase() {
  await sb.auth.signOut();
  location.reload();
}

// =====================================================================
// 2. LOAD DATA (satu putaran, paralel)
// =====================================================================
const T = {
  // direktori (tanpa gaji/NPWP/BPJS) → aman untuk semua peran
  employees: () => sb.from("v_employee_directory").select("*").order("nip"),
  customers: () => sb.from("customers").select("*").order("code"),
  suppliers: () => sb.from("suppliers").select("*").order("name"),
  warehouses: () => sb.from("warehouses").select("*").order("code"),
  projects: () => sb.from("projects").select("*, customer:customers(*), pm:employees!projects_pm_id_fkey(full_name), milestones(*)").order("code"),
  materials: () => sb.from("materials").select("*, stock_balances(qty_on_hand, warehouse_id)").order("sku"),
  leads: () => sb.from("leads").select("*").order("value", { ascending: false }),
  activities: () => sb.from("activities").select("*").order("due_at", { ascending: false }),
  invoices: () => sb.from("invoices").select("*").order("invoice_date", { ascending: false }),
  purchase_orders: () => sb.from("purchase_orders").select("*, supplier:suppliers(*)").order("order_date", { ascending: false }),
  goods_receipts: () => sb.from("goods_receipts").select("*").order("received_at", { ascending: false }),
  expenses: () => sb.from("expenses").select("*").order("expense_date", { ascending: false }),
  budget_costs: () => sb.from("budget_costs").select("*").order("cost_date", { ascending: false }),
  risks: () => sb.from("risks").select("*"),
  safety: () => sb.from("safety_observations").select("*").order("created_at", { ascending: false }),
  payroll: () => sb.from("payroll_runs").select("*").order("period", { ascending: false }),
  leave: () => sb.from("leave_requests").select("*"),
  overtime: () => sb.from("overtime_requests").select("*"),
  assets: () => sb.from("assets").select("*").order("code"),
  vessels: () => sb.from("vessels").select("*").order("code"),
  certifications: () => sb.from("certifications").select("*, employee:employees(full_name)").order("expires_at"),
  documents: () => sb.from("documents").select("*").order("doc_number"),
  trainings: () => sb.from("trainings").select("*"),
  bank_accounts: () => sb.from("bank_accounts").select("*"),
  rab_items: () => sb.from("rab_items").select("*").order("sort_order"),
  project_issues: () => sb.from("project_issues").select("*")
};

// tabel yang ID-nya tetap PK uuid asli (dipakai saat insert/update)
const UUID_TABLES = new Set(["employees", "customers", "suppliers", "warehouses", "projects", "materials",
  "leads", "activities", "invoices", "purchase_orders", "goods_receipts", "expenses", "budget_costs",
  "risks", "safety", "leave", "overtime", "assets", "vessels", "documents", "bank_accounts",
  "project_issues", "trainings"]);

async function loadAll() {
  const names = Object.keys(T);
  const results = await Promise.allSettled(names.map(n => T[n]()));
  const failed = [];
  results.forEach((r, i) => {
    if (r.status === "fulfilled" && !r.value.error) {
      const key = { safety: "safety_obs", goods_receipts: "gr_list", payroll: "payroll_runs",
        leave: "leaves", overtime: "overtime", project_issues: "issues" }[names[i]] || names[i];
      const rows = r.value.data || [];
      RT[key] = rows;
      // proyeksi ringkas: UI pakai kunci bisnis (P001, C001, PO-0891, periode), bukan uuid
      if (key === "purchase_orders") KEY.po = new Map(rows.map(r => [r.id, r.number]));
      if (key === "goods_receipts") RT.gr_list = rows.map(g => ({ ...g, number: g.number || ("GR-" + (g.received_at || "").slice(2, 10).replace(/-/g, "")) }));
      if (key === "invoices") KEY.inv = new Map(rows.map(r => [r.id, r.number]));
      if (key === "leads") KEY.lead = new Map(rows.map(r => [r.id, r.code]));
      if (key === "leaves") KEY.leave = new Map(rows.map(r => [r.id, r.employee_id]));
      if (key === "overtime") KEY.ot = new Map(rows.map(r => [r.id, r.employee_id]));
      if (key === "safety_obs") RT.safety_obs = rows.map(o => ({ ...o, _ref: "SOR-" + (o.created_at || "").slice(2, 10).replace(/-/g, "") + "-" + (o.id || "").slice(0, 4) }));
      if (key === "assets") RT.assets = rows.map(a => ({ ...a, _ref: a.code }));
      if (key === "risks") RT.risks = rows.map(x => ({ ...x, _ref: x.code || ("RSK-" + (x.id || "").slice(0, 4)) }));
      if (key === "budget_costs") RT.budget_costs = rows.map(b => ({ ...b, _ref: b.id }));
      if (key === "expenses") RT.expenses = rows.map(b => ({ ...b, _ref: b.id }));
    } else {
      failed.push(names[i] + ": " + (r.value?.error?.message || r.reason?.message || "unknown"));
    }
  });
  if (failed.length) console.warn("[lsi] gagal load:", failed);
  hydrate();
  return { count: names.length - failed.length, failed };
}

// =====================================================================
// 3. HYDRATE → struktur yang dipakai UI (DB.*)
// =====================================================================
function whCode(uuid) { const w = RT.warehouses.find(x => x.id === uuid); return w ? w.code : null; }
function supCode(uuid) { const s = RT.suppliers.find(x => x.id === uuid); return s ? s.code : uuid; }

function custCode(uuid) {
  const c = RT.customers.find(x => x.id === uuid);
  return c ? c.code : uuid;
}
function projCode(uuid) {
  const p = RT.projects.find(x => x.id === uuid);
  return p ? p.code : uuid;
}
function empNip(uuidOrNip) {
  if (!uuidOrNip) return null;
  const e = RT.employees.find(x => x.id === uuidOrNip);
  return e ? e.nip : uuidOrNip;
}
function uidOf(table, uiId) {
  const map = {
    employees: () => RT.employees.find(x => x.nip === uiId)?.id,
    customers: () => RT.customers.find(x => x.code === uiId)?.id,
    suppliers: () => RT.suppliers.find(x => x.code === uiId)?.id,
    warehouses: () => RT.warehouses.find(x => x.code === uiId)?.id,
    projects: () => RT.projects.find(x => x.code === uiId)?.id,
    materials: () => RT.materials.find(x => x.sku === uiId)?.id,
    leads: () => RT.leads.find(x => x.code === uiId)?.id,
    invoices: () => RT.invoices.find(x => x.number === uiId)?.id,
    purchase_orders: () => RT.purchase_orders.find(x => x.number === uiId)?.id,
    risks: () => RT.risks.find(x => x._ref === uiId)?.id,
    safety_observations: () => RT.safety_obs.find(x => x._ref === uiId)?.id,
    assets: () => RT.assets.find(x => x._ref === uiId)?.id,
  };
  return (map[table] || (() => uiId))();
}

function hydrate() {
  const DB = window.DB;

  DB.EMPLOYEES.splice(0, DB.EMPLOYEES.length, ...RT.employees.map(e => ({
    id: e.nip, uid: e.id, nip: e.nip, name: e.full_name, pos: e.position || "-",
    div: e.division ? (typeof e.division === "object" ? e.division.name : e.division) : "OPS",
    grade: e.grade || "-", status: e.status === "aktif" ? "Aktif" : e.status === "cuti" ? "Cuti" : "Nonaktif",
    joined: e.joined_at, base: 0, tunj: 0,
    bpjs: "-", email: e.email || "-", phone: e.phone || "-",
    site: e.site, pkm: e.home_base || "Darat", contract: e.contract_type
  })));

  DB.CUSTOMERS.splice(0, DB.CUSTOMERS.length, ...RT.customers.map(c => ({
    id: c.code, uid: c.id, code: c.code, name: c.name, type: c.type, city: c.city,
    pic: c.pic_name, phone: c.pic_phone, email: c.pic_email, npwp: c.npwp,
    credit: c.credit_term, limit: n2(c.credit_limit), since: c.since_date,
    segment: c.segment, rating: c.rating, outstanding: 0, lastOrder: null, owner: c.owner_id
  })));
  // hitung outstanding per pelanggan dari invoice
  DB.CUSTOMERS.forEach(c => {
    c.outstanding = RT.invoices.filter(i => i.customer_id === c.id).reduce((a, i) => a + (n2(i.total) - n2(i.paid_amount)), 0);
    c.lastOrder = RT.invoices.filter(i => i.customer_id === c.id).map(i => i.invoice_date).sort().pop() || null;
  });

  DB.PROJECTS.splice(0, DB.PROJECTS.length, ...RT.projects.map(p => ({
    id: p.code, uid: p.id, code: p.code, name: p.name, customer: custCode(p.customer_id), type: p.type,
    contract: n2(p.contract_value), budget: n2(p.budget), spent: n2(p.spent), progress: n2(p.progress),
    status: p.status === "berjalan" ? "Berjalan" : p.status === "selesai" ? "Selesai" : p.status === "tender" ? "Tender" : "Penawaran",
    start: p.start_date, end: p.end_date, pm: empNip(p.pm_id), sm: empNip(p.sm_id), mandor: empNip(p.mandor_id),
    location: p.location, scope: p.scope || [],
    milestones: (p.milestones || []).sort((a, b) => (a.due_date || "").localeCompare(b.due_date || "")).map(m => ({ name: m.name, due: m.due_date, done: m.is_done, weight: n2(m.weight) })),
    issues: RT.issues.filter(i => i.project_id === p.id).map(i => ({ id: i.id, title: i.title, sev: i.severity, status: i.status === "terbuka" ? "Terbuka" : "Selesai", date: (i.created_at || "").slice(0, 10) })),
    rab: p.code.replace("PRJ-", "RAB-"), sCurve: []
  })));

  DB.MATERIALS.splice(0, DB.MATERIALS.length, ...RT.materials.map(m => {
    const stock = (m.stock_balances || []).reduce((a, s) => a + n2(s.qty_on_hand), 0);
    return {
      id: m.sku, uid: m.id, sku: m.sku, name: m.name, cat: m.category, unit: m.unit,
      stock, min: n2(m.min_stock), max: n2(m.max_stock), price: n2(m.unit_price),
      wh: whCode(m.stock_balances?.[0]?.warehouse_id), lead: m.lead_time_days,
      sup: supCode(m.default_supplier), abc: m.abc_class
    };
  }));

  DB.SUPPLIERS.splice(0, DB.SUPPLIERS.length, ...RT.suppliers.map(s => ({
    id: s.code, uid: s.id, name: s.name, cat: s.category, city: s.city, rating: n2(s.rating), terms: s.payment_term, top: s.is_top
  })));

  DB.WAREHOUSES.splice(0, DB.WAREHOUSES.length, ...RT.warehouses.map(w => {
    const items = RT.materials.filter(m => (m.stock_balances || []).some(s => s.warehouse_id === w.id));
    return {
      id: w.code, uid: w.id, name: w.name, loc: w.location, type: w.type,
      items: items.length,
      value: items.reduce((a, m) => a + n2(m.unit_price) * (m.stock_balances || []).filter(s => s.warehouse_id === w.id).reduce((x, s) => x + n2(s.qty_on_hand), 0), 0)
    };
  }));

  DB.LEADS.splice(0, DB.LEADS.length, ...RT.leads.map(l => ({
    id: l.code, uid: l.id, code: l.code, company: l.company_name, pic: l.pic_name, value: n2(l.value),
    stage: { lead_baru: "Lead Baru", kualifikasi: "Kualifikasi", penawaran: "Penawaran", negosiasi: "Negosiasi", menang: "Menang", kalah: "Kalah" }[l.stage] || l.stage,
    prob: l.probability, source: l.source, service: l.service, owner: l.owner_id, next: l.next_action, note: l.notes
  })));

  DB.ACTIVITIES.splice(0, DB.ACTIVITIES.length, ...RT.activities.map(a => ({
    id: a.act_code || ("ACT-" + (a.id || "").slice(0, 4)), uid: a.id, type: { site_visit: "Site Visit", meeting: "Meeting", call: "Call", tender: "Tender", complaint: "Complaint" }[a.type] || a.type,
    subject: a.subject, customer: custCode(a.customer_id), who: empNip(a.pic_id), date: (a.due_at || "").slice(0, 10),
    status: a.status === "selesai" ? "Selesai" : a.status === "terjadwal" ? "Terjadwal" : "Open", note: a.notes
  })));

  DB.INVOICES.splice(0, DB.INVOICES.length, ...RT.invoices.map(i => ({
    id: i.number, uid: i.id, customer: custCode(i.customer_id), project: projCode(i.project_id), date: i.invoice_date, due: i.due_date,
    value: n2(i.total), paid: n2(i.paid_amount),
    status: { lunas: "Lunas", belum_lunas: "Belum Lunas", sebagian: "Sebagian", jatuh_tempo: "Jatuh Tempo" }[i.status] || i.status,
    term: i.term
  })));

  DB.PURCHASE_ORDERS.splice(0, DB.PURCHASE_ORDERS.length, ...RT.purchase_orders.map(p => ({
    id: p.number, uid: p.id, sup: supCode(p.supplier_id), project: projCode(p.project_id), date: p.order_date, value: n2(p.total),
    status: { draft: "Draft", diajukan: "Menunggu Approval", disetujui: "Disetujui", dikirim: "Dikirim", diterima: "Diterima", partial: "Partial" }[p.status] || p.status,
    pr: "-", due: p.due_date
  })));

  DB.GR_LIST.splice(0, DB.GR_LIST.length, ...RT.gr_list.map(g => ({
    id: g.number, uid: g.id, po: RT.purchase_orders.find(p => p.id === g.po_id)?.number || "-", sup: supCode(RT.purchase_orders.find(p => p.id === g.po_id)?.supplier_id),
    date: g.received_at, items: 1,
    status: { complete: "Complete", partial: "Partial", pending_qc: "Pending QC" }[g.status] || g.status, note: g.note
  })));

  DB.EXPENSES.splice(0, DB.EXPENSES.length, ...RT.expenses.map(e => ({
    id: "EXP-" + (e.id || "").slice(0, 6).toUpperCase(), uid: e.id, date: e.expense_date, cat: e.category, desc: e.description, project: projCode(e.project_id),
    value: n2(e.amount), status: e.status === "disetujui" ? "Approved" : e.status === "diajukan" ? "Menunggu" : "Ditolak", by: empNip(e.requested_by)
  })));

  DB.BUDGET_COSTS.splice(0, DB.BUDGET_COSTS.length, ...RT.budget_costs.map(b => ({
    id: "BC-" + (b.id || "").slice(0, 6).toUpperCase(), uid: b.id, date: b.cost_date, project: projCode(b.project_id), cat: b.category, coa: b.account_code,
    desc: b.description, rabCode: b.rab_code, value: n2(b.amount), vendor: b.vendor_id ? supCode(b.vendor_id) : null,
    status: b.status === "disetujui" ? "Approved" : "Pending"
  })));

  DB.RISKS.splice(0, DB.RISKS.length, ...RT.risks.map(r => ({
    id: r._ref, uid: r.id, project: projCode(r.project_id), category: r.category, desc: r.description,
    prob: r.probability, impact: r.impact, score: r.score,
    level: r.score >= 15 ? "Tinggi" : r.score >= 9 ? "Sedang" : "Rendah",
    mitigation: r.mitigation, contingency: r.contingency, owner: empNip(r.owner_id)
  })));

  DB.SAFETY_OBS.splice(0, DB.SAFETY_OBS.length, ...RT.safety_obs.map(s => ({
    id: s._ref, uid: s.id, date: (s.created_at || "").slice(0, 10), project: projCode(s.project_id), site: s.location,
    type: { near_miss: "Near Miss", unsafe_action: "Unsafe Action", unsafe_condition: "Unsafe Condition" }[s.obs_type] || s.obs_type,
    desc: s.description, reporter: empNip(s.reporter_id), severity: s.severity,
    status: { baru: "Investigasi", investigasi: "Investigasi", tindak_lanjut: "Tindak Lanjut", selesai: "Selesai" }[s.status] || s.status
  })));

  // Catatan: payroll_runs hanya terlihat oleh direktur/gm/hrd/auditor (RLS).
  // Bila pengguna tidak berhak, array kosong → UI menampilkan tanda "tidak ada akses".
  DB.PAYROLL_RUNS.splice(0, DB.PAYROLL_RUNS.length, ...RT.payroll_runs.map(p => ({
    id: p.period, uid: p.id, period: p.period, emp: p.headcount, gross: n2(p.gross),
    deductions: n2(p.deductions), net: n2(p.net),
    status: p.status === "dibayar" ? "Dibayar" : "Draft", paidOn: p.paid_on
  })));

  DB.LEAVE_REQUESTS.splice(0, DB.LEAVE_REQUESTS.length, ...RT.leaves.map(l => ({
    id: "LV-" + (l.id || "").slice(0, 6).toUpperCase(), uid: l.id, emp: empNip(l.employee_id),
    type: { cuti_tahunan: "Cuti Tahunan", sakit: "Sakit", izin: "Izin", dinas: "Dinas" }[l.leave_type] || l.leave_type,
    from: l.date_from, to: l.date_to, days: l.days, reason: l.reason,
    status: l.status === "disetujui" ? "Approved" : l.status === "diajukan" ? "Menunggu" : "Ditolak", note: l.reason
  })));

  DB.OVERTIME.splice(0, DB.OVERTIME.length, ...RT.overtime.map(o => ({
    id: "OT-" + (o.id || "").slice(0, 6).toUpperCase(), uid: o.id, emp: empNip(o.employee_id), date: o.work_date, hours: n2(o.hours),
    rate: n2(o.rate_multiplier), reason: o.reason,
    status: o.status === "disetujui" ? "Approved" : "Menunggu"
  })));

  DB.ASSETS.splice(0, DB.ASSETS.length, ...RT.assets.map(a => ({
    id: a._ref, uid: a.id, name: a.name, no: a.code, type: a.asset_type, owner: a.location,
    status: a.status === "digunakan" ? "Digunakan" : a.status === "rusak" ? "Rusak" : "Idle",
    value: n2(a.book_value), maint: a.next_service
  })));

  DB.FLEET.splice(0, DB.FLEET.length, ...RT.vessels.map(v => ({
    id: v.code, uid: v.id, name: v.name, type: v.vessel_type, flag: v.flag,
    status: v.status === "operasi" ? "Operasi" : "Docking", cargo: "-",
    lastDock: v.last_dock, nextDock: v.next_dock, hull: v.hull_condition, cert: v.cert_expiry
  })));

  // ---- KPI & dashboard cash (dihitung dari data nyata) ----
  const openInv = RT.invoices.filter(i => n2(i.total) > n2(i.paid_amount));
  const bank = RT.bank_accounts.reduce((a, b) => a + n2(b.balance), 0);
  const lowStock = DB.MATERIALS.filter(m => m.stock < m.min);

  DB.CASH.cashOnHand = RT.bank_accounts.filter(b => b.account_type === "petty cash").reduce((a, b) => a + n2(b.balance), 0);
  DB.CASH.bank = bank - DB.CASH.cashOnHand;
  DB.CASH.totalAR = openInv.reduce((a, i) => a + n2(i.total) - n2(i.paid_amount), 0);
  DB.CASH.totalAP = RT.purchase_orders.filter(p => p.status !== "diterima").reduce((a, p) => a + n2(p.total), 0);
  DB.CASH.bankAccounts = RT.bank_accounts.map(b => ({ bank: b.bank_name, no: b.account_no, bal: n2(b.balance), type: b.account_type }));
  DB.CASH.mtdRevenue = RT.invoices.reduce((a, i) => a + n2(i.total), 0);
  DB.CASH.mtdCost = RT.budget_costs.reduce((a, b) => a + n2(b.amount), 0);
  DB.CASH.pnl.revenue = DB.CASH.mtdRevenue;
  DB.CASH.pnl.cogs = DB.CASH.mtdCost;

  console.info(`[lsi] data terhubung ke Supabase — ${RT.projects.length} proyek, ${RT.customers.length} pelanggan, ${RT.employees.length} karyawan, ${RT.materials.length} material, ${lowStock.length} stok kritis`);
  return DB;
}

// =====================================================================
// 4. MUTASI (dipakai tombol aksi)
// =====================================================================
const API = {
  /* --- laporan harian dari mobile --- */
  async createDailyReport({ projectId, date, weather, manpower, summary, items = [] }) {
    const id = crypto.randomUUID();
    const { data, error } = await sb.from("daily_reports").insert({
      id, project_id: uidOf("projects", projectId), report_date: liveDate(date), weather, manpower, summary,
      reporter_id: ME?.employee_id, status: "dikirim"
    }).select().single();
    if (error) throw error;
    if (items.length) {
      const { error: e2 } = await sb.from("daily_report_items").insert(
        items.map(it => ({ report_id: id, rab_item_code: it.code, description: it.description, volume: it.volume, unit: it.unit }))
      );
      if (e2) throw e2;
    }
    return data;
  },

  /* --- progres proyek --- */
  async updateProgress(projectId, progress, spent) {
    const patch = { progress };
    if (spent != null) patch.spent = spent;
    const { error } = await sb.from("projects").update(patch).eq("id", uidOf("projects", projectId));
    if (error) throw error;
    const p = RT.projects.find(x => x.code === projectId || x.id === projectId);
    if (p) { p.progress = progress; if (spent != null) p.spent = spent; hydrate(); }
  },

  /* --- approve / reject --- */
  async decide(module, entityId, approve, note = "") {
    const { error } = await sb.from("approvals").insert({
      id: crypto.randomUUID(), module, entity_id: /^[0-9a-f-]{36}$/i.test(String(entityId)) ? entityId : null,
      status: approve ? "disetujui" : "ditolak", required_role: "pm",
      requested_by: ME?.employee_id, decided_by: ME?.employee_id,
      decided_at: new Date().toISOString(), note
    });
    if (error) throw error;
    return true;
  },

  /* --- buat PR dari stok kritis --- */
  async createPurchaseRequest(lines) {
    const number = "PR-" + Date.now().toString().slice(-6);
    const { data: pr, error } = await sb.from("purchase_requests").insert({
      id: crypto.randomUUID(), number, requested_by: ME?.employee_id,
      needed_date: new Date(Date.now() + 7 * 864e5).toISOString().slice(0, 10), status: "diajukan"
    }).select().single();
    if (error) throw error;
    const { error: e2 } = await sb.from("purchase_request_items").insert(
      lines.map(l => ({ pr_id: pr.id, material_id: uidOf("materials", l.material_id), qty: l.qty, est_price: l.est_price }))
    );
    if (e2) throw e2;
    return pr;
  },

  /* --- pengeluaran --- */
  async createExpense({ projectId, category, description, amount }) {
    const { data, error } = await sb.from("expenses").insert({
      id: crypto.randomUUID(), project_id: projectId ? uidOf("projects", projectId) : null,
      category, description, amount, requested_by: ME?.employee_id, status: "diajukan",
      expense_date: new Date().toISOString().slice(0, 10)
    }).select().single();
    if (error) throw error;
    return data;
  },

  /* --- safety observation --- */
  async createSOR({ projectId, type, severity, description, location }) {
    const { data, error } = await sb.from("safety_observations").insert({
      id: crypto.randomUUID(), project_id: uidOf("projects", projectId), obs_type: type,
      severity, description, location, reporter_id: ME?.employee_id, status: "baru"
    }).select().single();
    if (error) throw error;
    return data;
  },

  /* --- absensi --- */
  async checkIn({ lat, lng, site }) {
    if (!ME?.employee_id) throw new Error("Profil belum tertaut ke data karyawan — hubungi HRD.");
    const { data, error } = await sb.from("attendance").upsert({
      id: crypto.randomUUID(), employee_id: ME.employee_id,
      work_date: new Date().toISOString().slice(0, 10),
      check_in: new Date().toTimeString().slice(0, 8), status: "hadir", site, lat, lng
    }, { onConflict: "employee_id,work_date" }).select().single();
    if (error) throw error;
    return data;
  },

  /* --- upload foto --- */
  async uploadPhoto(file, projectId) {
    const path = `${projectId}/${Date.now()}-${file.name}`;
    const { error } = await sb.storage.from("project-photos").upload(path, file, { cacheControl: "3600", upsert: false });
    if (error) throw error;
    const { data } = sb.storage.from("project-photos").getPublicUrl(path);
    return data.publicUrl;
  },

  /* --- AI assistant (Edge Function) --- */
  async askAI(question) {
    const { data, error } = await sb.functions.invoke("ai-assistant", { body: { question } });
    if (error) throw error;
    return data;
  },

  /* --- realtime: proyek & laporan berubah → UI refresh --- */
  subscribe(cb) {
    return sb.channel("lsi-live")
      .on("postgres_changes", { event: "*", schema: "public", table: "projects" }, cb)
      .on("postgres_changes", { event: "*", schema: "public", table: "daily_reports" }, cb)
      .on("postgres_changes", { event: "*", schema: "public", table: "safety_observations" }, cb)
      .subscribe();
  }
};

// =====================================================================
// 5. BOOT
// =====================================================================
async function bootSupabase() {
  if (!sb) {
    console.warn("[lsi] klien Supabase tidak tersedia → tetap MODE DEMO (data contoh).");
    return { mode: "demo-no-client" };
  }
  if (SUPABASE_ANON_KEY === "ISI_PUBLISHABLE_KEY_DI_SINI") {
    console.warn("[lsi] ANON KEY belum diisi → jalankan dalam MODE DEMO (data lokal).\n" +
      "Buka web/config.js lalu isi SUPABASE_ANON_KEY.");
    return { mode: "demo" };
  }

  // tunggu core.js siap (DB & APP sudah ada)
  if (!window.DB || !window.APP) { await new Promise(r => setTimeout(r, 120)); }

  try {
    const auth = await initAuth();
    if (!auth.authed) {
      showLogin();
      return { mode: "auth" };
    }
    await loadAll();
    window.render && window.render();
    API.subscribe(() => { loadAll().then(() => window.render && window.render()); });
    console.info("[lsi] MODE SUPABASE aktif untuk:", ME.email, "(" + ME.role + ")");
    return { mode: "supabase", me: ME };
  } catch (e) {
    console.error("[lsi] gagal terhubung:", e);
    window.toast && toast("Gagal terhubung ke database: " + e.message, "danger");
    return { mode: "error", error: e };
  }
}

function showLogin() {
  const app = document.getElementById("app");
  if (!app) return;
  app.innerHTML = `
  <div style="min-height:100vh;display:grid;place-items:center;background:linear-gradient(160deg,#0b3355,#082944);padding:20px">
    <div style="width:100%;max-width:380px;background:#fff;border-radius:18px;padding:28px;box-shadow:0 24px 60px rgba(0,0,0,.35)">
      <div style="display:flex;gap:11px;align-items:center;margin-bottom:20px">
        <div style="width:44px;height:44px;border-radius:12px;background:linear-gradient(140deg,#ffc247,#f0a71b);display:grid;place-items:center;font-weight:900;color:#fff;font-size:17px">LSI</div>
        <div><div style="font-size:13px;font-weight:800;letter-spacing:.3px">LIMA SAMUDRA</div>
        <div style="font-size:10px;color:#64748b;letter-spacing:.5px">ENTERPRISE SUITE</div></div>
      </div>
      <div style="font-size:17px;font-weight:750;margin-bottom:4px">Masuk ke sistem</div>
      <div style="font-size:12px;color:#64748b;margin-bottom:18px">Gunakan email kantor yang terdaftar</div>
      <label style="font-size:11.5px;font-weight:700;display:block;margin-bottom:5px">Email</label>
      <input id="lgEmail" type="email" placeholder="nama@limasamudra.co.id" style="width:100%;padding:11px 13px;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:12px;font-size:13px">
      <label style="font-size:11.5px;font-weight:700;display:block;margin-bottom:5px">Password</label>
      <input id="lgPass" type="password" placeholder="••••••••" style="width:100%;padding:11px 13px;border:1px solid #e2e8f0;border-radius:10px;margin-bottom:6px;font-size:13px">
      <div id="lgErr" style="font-size:11.5px;color:#dc2626;min-height:17px;margin-bottom:8px"></div>
      <button id="lgBtn" style="width:100%;padding:12px;border:none;border-radius:10px;background:linear-gradient(150deg,#12466f,#0b3355);color:#fff;font-weight:700;font-size:13.5px;cursor:pointer">Masuk</button>
      <div style="font-size:10.5px;color:#94a3b8;margin-top:14px;text-align:center;line-height:1.5">
        Lupa password? Hubungi HRD/IT.<br>Akun dibuat oleh administrator perusahaan.</div>
    </div>
  </div>`;
  const btn = document.getElementById("lgBtn");
  const go = async () => {
    const email = document.getElementById("lgEmail").value.trim();
    const pass = document.getElementById("lgPass").value;
    const err = document.getElementById("lgErr");
    err.textContent = "";
    btn.disabled = true; btn.textContent = "Memproses…";
    try {
      await login(email, pass);
      location.reload();
    } catch (e) {
      err.textContent = e.message.includes("Invalid") ? "Email atau password salah." : e.message;
      btn.disabled = false; btn.textContent = "Masuk";
    }
  };
  btn.onclick = go;
  document.getElementById("lgPass").addEventListener("keydown", e => { if (e.key === "Enter") go(); });
}

window.LSI = { get sb() { return sb; }, API, loadAll, initAuth, login, logout: logoutSupabase, boot: bootSupabase, RT, get me() { return ME; } };
window.addEventListener("DOMContentLoaded", () => setTimeout(bootSupabase, 60));
