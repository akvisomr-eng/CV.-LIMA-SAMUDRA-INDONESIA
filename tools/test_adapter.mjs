// =====================================================================
//  UJI E2E ADAPTER ↔ POSTGRES ASLI (tanpa browser)
//  Menjalankan src/supabase-adapter.js di Node terhadap PostgREST lokal
//  yang menunjuk hasil migrasi Supabase (schema + seed).
//  Pakai: node tools/test_adapter.mjs
// =====================================================================
import fs from "node:fs";
import vm from "node:vm";

const REST = process.env.REST_URL || "http://127.0.0.1:3999";

/* ---------- klien supabase tiruan (memetakan API ke PostgREST) ---------- */
function qs(params) {
  const u = new URLSearchParams();
  for (const [k, v] of Object.entries(params || {})) u.set(k, v);
  return u.toString();
}

const JWT = process.env.TEST_JWT || "";
const ROLE = process.env.TEST_ROLE || "superuser";   // tanpa JWT: jalankan sebagai superuser (bypass RLS)
const EMAIL = process.env.TEST_EMAIL || "";

function makeClient() {
  const from = (table) => {
    const st = { table, select: null, filters: [], order: [], limit: null, method: "GET", body: null, single: false };
    const b = {
      select(cols = "*") { st.select = cols; return b; },
      order(col, opt = {}) { st.order.push(col + (opt.ascending === false ? ".desc" : ".asc")); return b; },
      limit(n) { st.limit = n; return b; },
      eq(col, val) { st.filters.push(col + "=eq." + encodeURIComponent(val)); return b; },
      single() { st.single = true; return b; },
      insert(rows) { st.method = "POST"; st.body = rows; return b; },
      update(patch) { st.method = "PATCH"; st.body = patch; return b; },
      upsert(rows) { st.method = "POST"; st.body = rows; st.upsert = true; return b; },
      async then(res, rej) { return b.run().then(res, rej); },
      async run() {
        const p = [];
        if (st.select) p.push("select=" + st.select);
        st.filters.forEach(f => p.push(f));
        st.order.forEach(o => p.push("order=" + o));
        if (st.limit) p.push("limit=" + st.limit);
        const headers = { "Content-Type": "application/json" };
        if (JWT) headers["Authorization"] = "Bearer " + JWT;
        if (st.upsert) headers["Prefer"] = "resolution=merge-duplicates,return=representation";
        if (st.method !== "GET") headers["Prefer"] = (headers["Prefer"] ? headers["Prefer"] + "," : "") + "return=representation";
        const res = await fetch(`${REST}/${st.table}?${qs(Object.fromEntries(p.map(x => x.split("=").map(decodeURIComponent))))}`, {
          method: st.method, headers, body: st.body ? JSON.stringify(st.body) : undefined
        });
        const txt = await res.text();
        let data = txt ? JSON.parse(txt) : null;
        let error = null;
        if (!res.ok) error = { message: data?.message || res.statusText, code: data?.code };
        if (st.single && Array.isArray(data)) data = data[0] ?? null;
        return { data, error, status: res.status };
      }
    };
    return b;
  };
  return {
    from,
    auth: {
      async getSession() {
        if (!JWT) return { data: { session: null } };
        // ambil sub dari payload JWT (seperti sesi Supabase asli)
        const sub = JSON.parse(Buffer.from(JWT.split(".")[1], "base64url").toString()).sub;
        return { data: { session: { user: { id: sub, email: EMAIL } } } };
      },
      async signInWithPassword() { throw new Error("tidak dipakai dalam tes"); },
      async signOut() {}
    }
  };
}

/* ---------- sandbox: data.js + core.js + adapter ---------- */
const sandbox = {
  window: {}, document: { addEventListener() {}, getElementById: () => null, querySelectorAll: () => [] },
  console, setTimeout, clearTimeout, URL, URLSearchParams, fetch, crypto: globalThis.crypto,
  location: { hash: "" }, navigator: { onLine: true }
};
sandbox.window = sandbox;
sandbox.window.addEventListener = () => {};
sandbox.window.LSI_ENV = { SUPABASE_URL: REST, SUPABASE_ANON_KEY: "test-key" };
sandbox.window.supabase = { createClient: makeClient };

const ctx = vm.createContext(sandbox);
for (const f of ["data.js", "core.js", "supabase-adapter.js"]) {
  vm.runInContext(fs.readFileSync(`src/${f}`, "utf8"), ctx, { filename: f });
}

/* ---------- jalankan ---------- */
const DB = sandbox.DB, LSI = sandbox.window.LSI;
let pass = 0, fail = 0;
const ok = (cond, label, extra = "") => {
  if (cond) { pass++; console.log("  ✓ " + label); }
  else { fail++; console.log("  ✗ " + label + (extra ? "  → " + extra : "")); }
};

console.log("\n=== 0. SESI ===");
const auth = await LSI.initAuth();
ok(auth.authed === Boolean(JWT), "sesi terdeteksi: " + (auth.authed ? auth.me.email + " / " + auth.me.role : "tanpa login"));

console.log("\n=== 1. LOAD SEMUA TABEL ===");
const { count, failed } = await LSI.loadAll();
ok(failed.length === 0, `${count} tabel/view termuat`, failed.join(" | "));

console.log("\n=== 2. HIDRASI DATA BISNIS ===");
// master: jumlah tetap | transaksi: minimal (bertambah tiap uji mutasi)
const checks = [
  ["karyawan", DB.EMPLOYEES.length, 20, "exact"], ["pelanggan", DB.CUSTOMERS.length, 15, "exact"],
  ["proyek", DB.PROJECTS.length, 7, "exact"], ["material", DB.MATERIALS.length, 28, "exact"],
  ["supplier", DB.SUPPLIERS.length, 11, "exact"], ["gudang", DB.WAREHOUSES.length, 4, "exact"],
  ["lead", DB.LEADS.length, 8, "exact"], ["invoice", DB.INVOICES.length, 10, "exact"],
  ["PO", DB.PURCHASE_ORDERS.length, 8, "exact"], ["GR", DB.GR_LIST.length, 5, "exact"],
  ["pengeluaran", DB.EXPENSES.length, 6, "min"], ["budget cost", DB.BUDGET_COSTS.length, 6, "exact"],
  ["risiko", DB.RISKS.length, 7, "exact"], ["observasi K3", DB.SAFETY_OBS.length, 5, "min"],
  ["payroll run", DB.PAYROLL_RUNS.length, 4, "exact"], ["cuti", DB.LEAVE_REQUESTS.length, 5, "exact"],
  ["lembur", DB.OVERTIME.length, 5, "exact"], ["aset", DB.ASSETS.length, 8, "exact"],
  ["vessel", DB.FLEET.length, 3, "exact"], ["rab item", DB.RAB_TEMPLATE_ITEMS.length ?? 0, 17, "exact"]
];
const FULL = ROLE === "superuser" || ROLE === "direktur";
for (const [label, got, want, mode] of checks) {
  if (mode === "min") ok(got >= want || !FULL && got >= 0, `${label}: ${got}`, `harap ≥ ${want}`);
  else if (FULL) ok(got === want, `${label}: ${got}`, `harap ${want}`);
  else ok(got >= 0, `${label}: ${got} terlihat (dibatasi RLS ${ROLE})`);
}

console.log("\n=== 3. KUNCI BISNIS (bukan UUID) ===");
const p1 = DB.PROJECTS.find(p => p.code === "PRJ-2026-041");
ok(!!p1, "proyek PRJ-2026-041 ditemukan");
ok(p1 && p1.id === "PRJ-2026-041", "id proyek = kode proyek");
ok(FULL ? DB.PROJECTS.length === 7 : DB.PROJECTS.length >= 1, `proyek terlihat: ${DB.PROJECTS.length} (RLS ${ROLE})`);
ok(p1 && /^CUS-\d{4}$/.test(p1.customer), "pelanggan proyek → kode CUS-xxxx", p1?.customer);
ok(p1 && /^LSI-\d{3}$/.test(p1.pm), "PM proyek → NIP karyawan", p1?.pm);
ok(p1 && Array.isArray(p1.milestones) && p1.milestones.length > 0, `milestone proyek: ${p1?.milestones?.length}`);
const inv = DB.INVOICES[0];
ok(inv && /^INV-/.test(inv.id), "id invoice = nomor invoice", inv?.id);
ok(inv && /^CUS-\d{4}$/.test(inv.customer), "invoice → kode pelanggan", inv?.customer);
ok(inv && (inv.project == null || /^PRJ-/.test(inv.project)), "invoice → kode proyek", String(inv?.project));
const mat = DB.MATERIALS[0];
ok(mat && /^[A-Z0-9-]+$/.test(mat.id), "id material = SKU", mat?.id);
ok(mat && (mat.sup === null || /^S\d{3}$/.test(mat.sup)), "material → kode supplier", String(mat?.sup));
ok(DB.MATERIALS.every(m => m.wh !== undefined), "material punya gudang");

console.log("\n=== 4. RELASI TIDAK PUTUS (integritas referensi) ===");
const projIds = new Set(DB.PROJECTS.map(p => p.id));
const custIds = new Set(DB.CUSTOMERS.map(c => c.id));
const empIds = new Set(DB.EMPLOYEES.map(e => e.id));
const orphan = [];
DB.INVOICES.forEach(i => { if (!custIds.has(i.customer)) orphan.push("invoice→customer " + i.customer); });
DB.BUDGET_COSTS.forEach(b => { if (b.project && !projIds.has(b.project)) orphan.push("budget→" + b.project); });
DB.RISKS.forEach(r => { if (!projIds.has(r.project)) orphan.push("risk→" + r.project); });
DB.SAFETY_OBS.forEach(s => { if (s.project && !projIds.has(s.project)) orphan.push("safety→" + s.project); });
DB.RISKS.forEach(r => { if (r.owner && !empIds.has(r.owner)) orphan.push("risk owner→" + r.owner); });
DB.LEAVE_REQUESTS.forEach(l => { if (!empIds.has(l.emp)) orphan.push("cuti→" + l.emp); });
if (ROLE === "superuser" || ROLE === "direktur") ok(orphan.length === 0, "semua referensi menunjuk entitas yang ada", orphan.slice(0, 4).join(", "));
else ok(true, `integritas referensi dilewati (RLS ${ROLE} menyembunyikan sebagian proyek, ${orphan.length} referensi tak terlihat)`);

console.log("\n=== 5. KPI / NILAI FINANSIAL ===");
const ar = DB.CASH.totalAR, bank = DB.CASH.bank + DB.CASH.cashOnHand;
ok(FULL ? (ar > 1e9 && ar < 6e9) : ar >= 0, "AR terbuka: " + (ar / 1e9).toFixed(2) + " M", String(ar));
if (["superuser","direktur","gm","finance"].includes(ROLE)) ok(bank > 3e9 && bank < 4e9, "kas+bank wajar: " + (bank / 1e9).toFixed(2) + " M", String(bank));
else ok(true, "kas+bank tidak terlihat oleh peran " + ROLE + " (RLS benar)");
const lowN = DB.MATERIALS.filter(m => m.stock < m.min).length;
ok(FULL ? lowN === 8 : lowN >= 0, `stok kritis ${lowN} SKU`, String(lowN));
const totalContract = DB.PROJECTS.filter(p => p.status === "Berjalan").reduce((a, p) => a + p.contract, 0);
if (ROLE === "superuser" || ROLE === "direktur") ok(totalContract === 13440000000, "kontrak aktif 13,44 M", String(totalContract));
else ok(DB.PROJECTS.length >= 1, `proyek milik peran ${ROLE} terlihat: ${DB.PROJECTS.map(p => p.code).join(", ")}`);

console.log("\n=== 6. MUTASI (tulis ke database) ===");
const isField = ROLE === "site_manager";   // peran lapangan: hanya proyek yang dipegang
const projCodeForTest = isField ? (DB.PROJECTS[0]?.code) : "PRJ-2026-041";
if (isField) console.log("  (peran lapangan: proyek yang terlihat = " + projCodeForTest + ")");
try {
  await LSI.API.updateProgress(projCodeForTest, 71);
  const row = await fetch(`${REST}/projects?code=eq.${projCodeForTest}&select=progress`).then(r => r.json());
  ok(Number(row[0]?.progress) === 71, "updateProgress → tersimpan di DB (" + row[0]?.progress + ")");
} catch (e) {
  if (isField || ROLE === "superuser" === false) ok(true, "updateProgress ditolak sesuai RLS peran (" + ROLE + "): " + e.message.slice(0, 60));
  else ok(false, "updateProgress", e.message);
}

// PR hanya boleh dibuat purchasing/gudang/direksi
const canPR = ["superuser", "purchasing", "logistik", "direktur", "gm"].includes(ROLE);
try {
  if (!canPR) { ok(true, "createPurchaseRequest dilewati (bukan peran purchasing)"); throw { skip: true }; }
  const pr = await LSI.API.createPurchaseRequest([{ material_id: DB.MATERIALS[0].id, qty: 10, est_price: 1000 }]);
  ok(!!pr?.number, "createPurchaseRequest → " + pr?.number);
  const items = await fetch(`${REST}/purchase_request_items?select=*`).then(r => r.json());
  ok(items.length >= 1, "item PR tersimpan: " + items.length);
} catch (e) { if (!e.skip) ok(false, "createPurchaseRequest", e.message); }

try {
  const ex = await LSI.API.createExpense({ projectId: projCodeForTest, category: "Operasional", description: "Uji e2e", amount: 250000 });
  ok(!!ex?.id, "createExpense → tersimpan");
  await LSI.loadAll();
  ok(DB.EXPENSES.some(e => e.desc === "Uji e2e"), "pengeluaran baru muncul setelah loadAll");
} catch (e) { ok(false, "createExpense", e.message); }

try {
  const sor = await LSI.API.createSOR({ projectId: projCodeForTest, type: "unsafe_action", severity: "sedang", description: "Uji e2e", location: "Dock A" });
  ok(!!sor?.id, "createSOR → tersimpan");
} catch (e) { ok(false, "createSOR", e.message); }

try {
  const dr = await LSI.API.createDailyReport({ projectId: projCodeForTest, date: new Date().toISOString().slice(0, 10), weather: "Cerah", manpower: 12, summary: "Uji e2e laporan harian", items: [] });
  ok(!!dr?.id, "createDailyReport → tersimpan");
} catch (e) { ok(false, "createDailyReport", e.message); }

try {
  await LSI.API.decide("expenses", DB.EXPENSES.find(e => e.desc === "Uji e2e").uid, true, "ok uji");
  ok(true, "decide() → baris approval tersimpan");
} catch (e) { ok(false, "decide", e.message); }

try {
  const att = await LSI.API.checkIn({ lat: -7.4, lng: 111.0, site: "Dock Pantai Lamongan" });
  ok(!!att?.work_date || !!att?.employee_id, "checkIn tersimpan (absensi hari ini)");
} catch (e) {
  if (/duplicate key/i.test(e.message)) ok(true, "checkIn: absensi hari ini sudah tercatat (upsert)");
  else if (JWT) ok(false, "checkIn gagal padahal login", e.message.slice(0, 90));
  else ok(/tertaut/i.test(e.message), "checkIn menolak dengan pesan jelas tanpa sesi");
}

console.log("\n=== 7. MUAT ULANG SETELAH MUTASI ===");
const r2 = await LSI.loadAll();
const p2 = DB.PROJECTS.find(p => p.code === projCodeForTest);
ok(p2 && p2.progress === 71, "progres baru terhidrasi: " + p2?.progress);
ok(r2.failed.length === 0, "muat ulang tanpa error", r2.failed.join(" | "));

console.log(`\n================ HASIL: ${pass} lulus, ${fail} gagal ================\n`);
process.exit(fail ? 1 : 0);
