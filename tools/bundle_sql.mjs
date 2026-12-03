// Menggabungkan 4 migrasi menjadi supabase/seed_full.sql (satu file untuk SQL Editor)
import fs from "node:fs";
const files = fs.readdirSync("supabase/migrations").filter(f => f.endsWith(".sql")).sort();
const hdr = `-- =====================================================================
--  LSI ENTERPRISE SUITE — SKEMA + DATA MASTER + KEAMANAN (SATU FILE)
--  Cara pakai: Supabase Dashboard -> SQL Editor -> New query -> tempel -> Run.
--  Aman dijalankan berulang (idempotent).
--  Setara ${files.length} migrasi di supabase/migrations/ (urutan sama).
-- =====================================================================
set client_min_messages = warning;
`;
const body = files.map(f => `\n-- ==================== ${f} ====================\n` + fs.readFileSync(`supabase/migrations/${f}`, "utf8")).join("");
fs.writeFileSync("supabase/seed_full.sql", hdr + body);
const kb = (Buffer.byteLength(hdr + body) / 1024).toFixed(0);
console.log(`✓ supabase/seed_full.sql — ${kb} KB dari ${files.length} migrasi`);
console.log("  " + files.join("\n  "));
