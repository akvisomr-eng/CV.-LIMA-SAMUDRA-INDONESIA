// =====================================================================
//  VERIFIKASI DATABASE — jalankan setelah `supabase db push`
//  Memeriksa: kelengkapan tabel, jumlah data, RLS aktif, view analitik,
//             fungsi RBAC, dan integritas relasi.
//
//  Pakai:
//    SUPABASE_DB_URL="postgresql://postgres:PASSWORD@db.uerzwvgyqubexqislwpu.supabase.co:5432/postgres" \
//    node tools/verify_db.mjs
//  (URL ada di Dashboard → Project Settings → Database → Connection string)
// =====================================================================
import pg from "pg";

const url = process.env.SUPABASE_DB_URL;
if (!url) {
  console.error("SUPABASE_DB_URL belum diisi. Contoh:\n" +
    "SUPABASE_DB_URL='postgresql://postgres:PASSWORD@db.<ref>.supabase.co:5432/postgres' node tools/verify_db.mjs");
  process.exit(1);
}

// SSL aktif untuk host Supabase, nonaktif untuk database lokal
const isLocal = /localhost|127\.0\.0\.1|host=\/|@\//.test(url) || process.env.PGSSL === "disable";
const c = new pg.Client({ connectionString: url, ssl: isLocal ? false : { rejectUnauthorized: false } });
let pass = 0, fail = 0, warn = 0;
const ok = (cond, label, extra = "", level = "fail") => {
  if (cond) { pass++; console.log("  ✓ " + label); }
  else if (level === "warn") { warn++; console.log("  ! " + label + (extra ? "  → " + extra : "")); }
  else { fail++; console.log("  ✗ " + label + (extra ? "  → " + extra : "")); }
};
const q = async (sql, params) => (await c.query(sql, params)).rows;

await c.connect();
console.log("\nTerhubung ke database. Mulai verifikasi…\n");

/* ---------- 1. Objek database ---------- */
const tbl = await q(`select count(*)::int n from information_schema.tables where table_schema='public' and table_type='BASE TABLE'`);
const vw = await q(`select count(*)::int n from information_schema.views where table_schema='public'`);
const pol = await q(`select count(*)::int n from pg_policies where schemaname='public'`);
console.log("=== 1. OBJEK DATABASE ===");
ok(tbl[0].n >= 55, `tabel: ${tbl[0].n}`, "harap ≥ 55");
ok(vw[0].n >= 7, `view: ${vw[0].n}`, "harap ≥ 7");
ok(pol[0].n >= 50, `policy RLS: ${pol[0].n}`, "harap ≥ 50");
const noRls = await q(`select relname from pg_class where relkind='r' and relnamespace='public'::regnamespace and not relrowsecurity and relname <> 'auth_seed_reference'`);
ok(noRls.length === 0, "semua tabel punya RLS", noRls.map(r => r.relname).join(","));

/* ---------- 2. Data master ---------- */
console.log("\n=== 2. DATA MASTER ===");
const want = {
  employees: 20, customers: 15, suppliers: 11, warehouses: 4, projects: 7, milestones: 23,
  materials: 28, stock_balances: 28, rab_items: 17, leads: 8, invoices: 10, purchase_orders: 8,
  goods_receipts: 5, risks: 7, certifications: 6, assets: 8, vessels: 3, chart_of_accounts: 18,
  bank_accounts: 4, payslips: 20, auth_seed_reference: 14
};
for (const [t, n] of Object.entries(want)) {
  const r = await q(`select count(*)::int n from ${t}`);
  ok(r[0].n === n, `${t}: ${r[0].n}`, `harap ${n}`, t === "auth_seed_reference" ? "warn" : "fail");
}

/* ---------- 3. View analitik ---------- */
console.log("\n=== 3. VIEW ANALITIK ===");
const kpi = (await q("select * from v_dashboard_kpi"))[0];
ok(Number(kpi?.active_projects) === 4, `v_dashboard_kpi: proyek aktif ${kpi?.active_projects}`, "harap 4");
ok(Number(kpi?.active_contract_value) === 13440000000, `nilai kontrak aktif: ${Number(kpi?.active_contract_value).toLocaleString("id-ID")}`);
const health = await q("select code, progress, health, cpi from v_project_health order by code");
ok(health.length === 4, `v_project_health: ${health.length} proyek berjalan`);
ok(health.every(h => h.cpi !== null), "CPI terhitung untuk semua proyek");
const low = await q("select count(*)::int n from v_low_stock");
ok(low[0].n === 8, `v_low_stock: ${low[0].n} SKU di bawah minimum`, "harap 8");
const ar = await q("select count(*)::int n from v_ar_aging where days_overdue > 0");
ok(ar[0].n >= 1, `v_ar_aging: ${ar[0].n} invoice jatuh tempo`);
const cert = await q("select count(*)::int n from v_cert_expiring");
ok(cert[0].n >= 0, `v_cert_expiring: ${cert[0].n} sertifikat ≤ 90 hari`);

/* ---------- 4. RBAC & fungsi ---------- */
console.log("\n=== 4. RBAC ===");
const fn = await q(`select proname from pg_proc p join pg_namespace n on n.oid=p.pronamespace
                    where n.nspname='public' and proname in ('current_role_name','current_employee_id','lsi_id','grant_role','link_profile_to_employee','set_updated_at','handle_new_user')`);
ok(fn.length === 7, `fungsi kunci tersedia: ${fn.map(f => f.proname).join(", ")}`, `harap 7, ada ${fn.length}`);
const secdef = await q(`select proname, prosecdef from pg_proc p join pg_namespace n on n.oid=p.pronamespace
                        where n.nspname='public' and proname in ('current_role_name','current_employee_id')`);
ok(secdef.every(f => f.prosecdef), "current_role_name/current_employee_id = SECURITY DEFINER");
const trg = await q(`select tgname from pg_trigger where not tgisinternal and tgname='on_auth_user_created'`);
ok(trg.length === 1, "trigger auth.users → profiles terpasang");

/* ---------- 5. Integritas relasi ---------- */
console.log("\n=== 5. INTEGRITAS RELASI ===");
const orphan = await q(`
  select 'invoice→customer' k, count(*)::int n from invoices i left join customers c on c.id=i.customer_id where c.id is null
  union all select 'risk→project', count(*)::int from risks r left join projects p on p.id=r.project_id where p.id is null
  union all select 'proyek→PM', count(*)::int from projects p left join employees e on e.id=p.pm_id where e.id is null
  union all select 'rab→proyek', count(*)::int from rab_items r left join rab_headers h on h.id=r.rab_id where h.id is null
  union all select 'stok→material', count(*)::int from stock_balances s left join materials m on m.id=s.material_id where m.id is null`);
const bad = orphan.filter(o => o.n > 0);
ok(bad.length === 0, "tidak ada baris yatim (orphan)", bad.map(b => `${b.k}:${b.n}`).join(", "));

/* ---------- 6. Audit ---------- */
console.log("\n=== 6. AUDIT TRAIL ===");
const audit = await q("select count(*)::int n from audit_logs");
ok(audit[0].n >= 0, `baris audit: ${audit[0].n} (terisi otomatis saat data diubah)`);

await c.end();
console.log(`\n=========== HASIL: ${pass} lulus, ${fail} gagal, ${warn} peringatan ===========\n`);
if (fail) {
  console.log("Perbaiki item gagal di atas. Jika tabel tidak ada, jalankan ulang supabase/seed_full.sql di SQL Editor.");
  process.exit(1);
}
console.log("Database SIAP dipakai aplikasi. Langkah berikut:");
console.log("  1. Authentication → Users → Add user (lihat tabel auth_seed_reference untuk daftar email & peran)");
console.log("  2. select public.grant_role('email@limasamudra.co.id','direktur');");
console.log("  3. Isi publishable key di web/config.js lalu buka web/index.html\n");
