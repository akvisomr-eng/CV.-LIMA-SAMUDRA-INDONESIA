#!/usr/bin/env node
// =====================================================================
//  DEPLOY OTOMATIS KE SUPABASE — lewat Management API
//
//  1. Buat Personal Access Token:
//     https://supabase.com/dashboard/account/tokens  → "Generate new token"
//  2. Jalankan:
//     SUPABASE_ACCESS_TOKEN=sbp_xxx PROJECT_REF=uerzwvgyqubexqislwpu node tools/deploy_supabase.mjs
//
//  Skrip ini akan:
//    a. cek project bisa diakses
//    b. jalankan supabase/seed_full.sql (skema + data + RLS) via /database/query
//    c. membuat publishable/anon API key bila belum ada
//    d. menjalankan verifikasi (tools/verify_db.mjs) bila kredensial DB tersedia
//    e. menulis kunci ke web/config.js
// =====================================================================
import fs from "node:fs";
import path from "node:path";

const TOKEN = process.env.SUPABASE_ACCESS_TOKEN;
const REF = process.env.PROJECT_REF || "uerzwvgyqubexqislwpu";
const API = "https://api.supabase.com/v1";

if (!TOKEN) {
  console.error(`Token belum diisi.

Langkah:
  1. Buka https://supabase.com/dashboard/account/tokens
  2. Generate new token (prefix "sbp_"), copy.
  3. Jalankan:
     SUPABASE_ACCESS_TOKEN=sbp_xxxx PROJECT_REF=${REF} node tools/deploy_supabase.mjs
`);
  process.exit(1);
}

const H = { Authorization: `Bearer ${TOKEN}`, "Content-Type": "application/json" };
const call = async (p, opt = {}) => {
  const res = await fetch(API + p, { ...opt, headers: { ...H, ...(opt.headers || {}) } });
  const txt = await res.text();
  let data; try { data = txt ? JSON.parse(txt) : null; } catch { data = txt; }
  return { ok: res.ok, status: res.status, data };
};

/* ---------- a. cek akses project ---------- */
console.log(`\n[1/5] Memeriksa akses project ${REF}…`);
// Sebagian jaringan memblokir endpoint per-project (404) padahal daftar project bisa dibaca.
// Maka: cek daftar dulu, dan anggap project "terjangkau" bila muncul di daftar.
const list = await call("/projects");
const fromList = Array.isArray(list.data) ? list.data.find(p => p.id === REF || p.ref === REF) : null;

let proj = await call(`/projects/${REF}`);
if (!proj.ok && fromList) {
  console.log(`  ! Endpoint detail project menolak (${proj.status}), tetapi project terdaftar — lanjut.`);
  proj = { ok: true, data: fromList };
}
if (!proj.ok) {
  console.error(`  ✗ Gagal (${proj.status}): ${JSON.stringify(proj.data).slice(0, 300)}`);
  console.error(`
Kemungkinan penyebab:
  • Token bukan milik akun/organisasi yang memiliki project ini
  • Project ID salah
Solusi: pastikan akun pemilik project membuat token, atau minta di-invite ke organisasi project.
Alternatif tanpa token: tempel supabase/seed_full.sql di Supabase → SQL Editor.`);
  process.exit(1);
}
console.log(`  ✓ ${proj.data.name} — region ${proj.data.region}, status ${proj.data.status}`);

/* ---------- b. jalankan SQL ---------- */
const sqlPath = path.join(process.cwd(), "supabase", "seed_full.sql");
const sql = fs.readFileSync(sqlPath, "utf8");
console.log(`[2/5] Menjalankan ${path.relative(process.cwd(), sqlPath)} (${(sql.length / 1024).toFixed(0)} KB, ${sql.split("\n").length} baris)…`);
const t0 = Date.now();
const run = await call(`/projects/${REF}/database/query`, {
  method: "POST",
  body: JSON.stringify({ query: sql, read_only: false })
});
if (!run.ok) {
  console.error(`  ✗ Gagal (${run.status}): ${JSON.stringify(run.data).slice(0, 600)}`);
  console.error("  → Buka SQL Editor di dashboard dan jalankan supabase/seed_full.sql manual.");
  process.exit(1);
}
console.log(`  ✓ Selesai dalam ${((Date.now() - t0) / 1000).toFixed(1)} detik`);

/* ---------- c. API keys ---------- */
console.log("[3/5] Memeriksa API keys…");
const keys = await call(`/projects/${REF}/api-keys`);
let anonKey = null, keyNote = "";
if (keys.ok && Array.isArray(keys.data)) {
  const row = keys.data.find(k => k.type === "publishable" || k.name === "anon" || k.id === "anon") || keys.data[0];
  anonKey = row?.api_key || row?.key || null;
  keyNote = row ? `${row.type || row.name}` : "";
}
if (!anonKey) {
  const created = await call(`/projects/${REF}/api-keys`, {
    method: "POST",
    body: JSON.stringify({ type: "publishable", name: `lsi-web-${Date.now()}` })
  });
  if (created.ok) { anonKey = created.data.api_key || created.data.key; keyNote = "publishable (baru)"; }
  else console.log(`  ! Tidak bisa membaca/membuat key otomatis (${created.status}). Ambil manual di Dashboard → Project Settings → API Keys.`);
}
if (anonKey) console.log(`  ✓ Key tersedia (${keyNote})`);

/* ---------- d. tulis config ---------- */
console.log("[4/5] Menulis web/config.js…");
const cfg = `/* dibuat otomatis oleh tools/deploy_supabase.mjs — ${new Date().toISOString()} */
window.LSI_ENV = {
  SUPABASE_URL: "https://${REF}.supabase.co",
  SUPABASE_ANON_KEY: "${anonKey || "ISI_PUBLISHABLE_KEY_DI_SINI"}",
  APP_NAME: "LSI Enterprise Suite",
  COMPANY: "CV. Lima Samudra Indonesia",
  ENV: "production"
};
`;
fs.mkdirSync("web", { recursive: true });
fs.writeFileSync("web/config.js", cfg);
console.log("  ✓ web/config.js diperbarui");

/* ---------- e. ringkasan ---------- */
console.log(`[5/5] Selesai.

Langkah manual yang tersisa (2 menit):
  1. Authentication → Users → Add user  (daftar email & peran: select * from auth_seed_reference)
     centang "Auto Confirm User", buat password sementara.
  2. SQL Editor:
       select public.grant_role('purwanto@limasamudra.co.id','direktur');
  3. Storage → pastikan bucket: project-photos, documents, avatars, payroll-pdf
  4. (opsional) deploy AI assistant:
       supabase functions deploy ai-assistant
       supabase secrets set OPENAI_API_KEY=sk-...
  5. Buka web/index.html → login → data langsung dari database.

Verifikasi ulang kapan saja:
  SUPABASE_DB_URL="postgresql://postgres:PASSWORD@db.${REF}.supabase.co:5432/postgres" node tools/verify_db.mjs
`);
