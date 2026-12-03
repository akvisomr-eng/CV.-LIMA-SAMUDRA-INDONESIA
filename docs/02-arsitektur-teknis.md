# ARSITEKTUR TEKNIS
## LSI Enterprise Suite

---

## 1. Gambaran sistem

```
┌─────────────────────────────┐        ┌──────────────────────────────┐
│  WEB APP (kantor)           │        │  PWA MOBILE (lapangan)       │
│  index.html — vanilla JS    │        │  mobile/index.html           │
│  Chrome/Edge desktop        │        │  Android 8+ · offline-first  │
└──────────────┬──────────────┘        └───────────────┬──────────────┘
               │  supabase-js (REST + Realtime)         │
               │                                        │ IndexedDB/Cache API
               └───────────────┬────────────────────────┘
                               │ HTTPS
                 ┌─────────────▼──────────────┐
                 │        SUPABASE            │
                 │  ┌──────────────────────┐  │
                 │  │ PostgreSQL 15        │  │
                 │  │ + Row Level Security │  │
                 │  │ + Views analitik     │  │
                 │  └──────────────────────┘  │
                 │  Auth · Storage · Realtime │
                 │  Edge Functions (Deno)     │
                 └─────────────┬──────────────┘
                               │
        ┌──────────────────────┼─────────────────────────┐
        │                      │                         │
┌───────▼──────┐      ┌────────▼────────┐      ┌─────────▼────────┐
│ WhatsApp     │      │ Bank API        │      │ AI / LLM API     │
│ Business API │      │ (rekonsiliasi)  │      │ (assistant)      │
└──────────────┘      └─────────────────┘      └──────────────────┘
```

**Prinsip:**
- **Satu sumber kebenaran** — semua data di PostgreSQL, tidak ada spreadsheet paralel.
- **Mobile-first untuk lapangan, desktop-first untuk kantor.**
- **Offline adalah kondisi normal, bukan error.**
- **Semua perubahan tercatat** (audit trigger di level database, bukan aplikasi).

---

## 2. Stack yang dipilih & alasannya

| Lapisan | Teknologi | Alasan |
|---|---|---|
| Web frontend | Vanilla JS + CSS (tanpa framework) | ringan, cepat, mudah dipelihara; prototipe langsung produksi-able |
| Mobile | PWA (service worker + manifest) | satu codebase, bisa dipasang di Android tanpa Play Store; bisa dikemas jadi APK (TWA/Bubblewrap) |
| Database | Supabase (PostgreSQL) | relasional (cocok untuk akuntansi), RLS, realtime, gratis untuk skala LSI |
| Auth | Supabase Auth (email/OTP) | tidak perlu server sendiri |
| Storage | Supabase Storage (S3-compatible) | foto proyek & dokumen, signed URL |
| Komputasi | Supabase Edge Functions | kirim WA, generate PDF, cron reminder |
| Chart | SVG inline (built-in) | tanpa dependency eksternal → preview aman & offline |

> Catatan: karena prototipe memakai vanilla JS, migrasi ke React/Next.js **tidak wajib**. Jika nanti butuh tim frontend besar, `src/data.js` bisa diganti adapter Supabase tanpa mengubah UI.

---

## 3. Model data (ERD ringkas)

```
companies ─┬─< employees ──< certifications
           ├─< divisions
           └─< profiles (auth.users)

customers ─┬─< leads ──< activities
           └─< projects

projects ─┬─< milestones
          ├─< project_issues
          ├─< progress_snapshots
          ├─< rab_headers ──< rab_items
          ├─< variation_orders
          ├─< risks
          ├─< daily_reports ──< daily_report_items
          │                 └─< field_photos
          ├─< budget_costs
          └─< invoices ──< payments

suppliers ──< purchase_orders ──< po_items
                   ▲
purchase_requests ─┘ (pr_items)
warehouses ──< stock_balances >── materials
                     stock_moves

journal_entries ──< journal_lines >── chart_of_accounts

payroll_runs ──< payslips
attendance / leave_requests / overtime_requests

safety_observations / permits_to_work / toolbox_meetings
documents ──< document_revisions
assets / vessels ──< maintenance_orders
audit_logs / approvals / notifications
```

Tabel lengkap + constraint + index: **`docs/supabase-schema.sql`** (60+ tabel).

### Tabel kunci & alasan desainnya

| Tabel | Catatan desain |
|---|---|
| `rab_items.amount` | kolom **generated** (volume × unit_price) → tidak bisa dimanipulasi |
| `risks.score` | generated (probability × impact) → konsisten dengan matriks 5×5 |
| `projects.spent`, `progress` | denormalisasi sengaja (cepat untuk dashboard); di-recalc oleh trigger/Edge Function |
| `stock_balances` | saldo per (material × gudang) — mendukung multi-gudang site |
| `stock_moves` | ledger append-only → penelusuran penuh (audit persediaan) |
| `documents.qr_token` | verifikasi dokumen cetak → mencegah pemakaian revisi lama |
| `audit_logs` | tabel append-only, trigger otomatis di 10 tabel kritikal |
| `approvals.required_role` | diisi oleh `resolve_approver_role(amount)` → aturan approval di DB, bukan di UI |

---

## 4. Strategi offline (mobile)

```
[Mandor isi laporan]
        │
        ▼
   Simpan lokal (IndexedDB / localStorage)
        │  status: pending
        ▼
   Antrean sinkron (queue)
        │
   ┌────┴────┐
   │ online? │──tidak──► tetap pending, banner kuning, coba lagi tiap 60 s
   └────┬────┘
        │ ya
        ▼
   POST /daily_reports (+ foto multipart / signed URL)
        │
        ▼
   Konfirmasi server → status: terkirim → antrean dikosongkan
        │
        ▼
   Realtime: PM melihat progres berubah < 2 detik
```

**Aturan penting:**
- ID dokumen dibuat **di klien** (UUID v4) → tidak ada duplikat saat retry.
- Operasi bersifat **idempoten** (upsert by id + `created_at`).
- Konflik: *last write wins* untuk field biasa; data yang sudah diverifikasi PM menjadi **read-only** di mobile.
- Foto dikompres di klien (max 1600 px, JPEG q0.75) sebelum dikirim.

---

## 5. API permukaan (yang dipakai aplikasi)

Prototipe memakai objek `DB` di memori. Di produksi, adapter menggantinya dengan panggilan Supabase:

| Fungsi UI | Supabase |
|---|---|
| `DB.PROJECTS` | `supabase.from('projects').select('*, customer:customers(*), pm:employees(*)')` |
| `DB.lowStock()` | `supabase.from('v_low_stock').select('*')` |
| `DB.projectMargin(p)` | kolom `margin_pct` dari `v_project_health` |
| Generator RAB | `rab_headers` + `rab_items` (insert batch) |
| Generator Proposal | `proposals` (kolom `sections` jsonb) |
| Progres lapangan | `POST daily_reports` + `daily_report_items` + upload `field_photos` |
| Approval | `approvals` + Realtime subscription |
| AI Assistant | Edge Function `ai-assistant` (query view → LLM → jawaban) |

Contoh adapter minimal:

```js
// src/db.js — pengganti data.js di produksi
import { createClient } from '@supabase/supabase-js';
const sb = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

export const DB = {
  async projects() {
    const { data, error } = await sb.from('v_project_health').select('*');
    if (error) throw error;
    return data;
  },
  async dailyReport(payload) {
    return sb.from('daily_reports').insert(payload).select().single();
  }
};
```

---

## 6. Keamanan

| Lapisan | Implementasi |
|---|---|
| Transport | HTTPS (TLS 1.2+) — wajib di semua environment |
| Auth | Supabase Auth; sesi JWT; refresh token rotation aktif |
| Otorisasi | **RLS di setiap tabel sensitif** (lihat bagian 13 schema). Contoh: mandor hanya bisa `select` proyek di mana ia `mandor_id` |
| Payroll | RLS khusus `direktur` & `hrd`; slip gaji hanya untuk pemiliknya |
| File | Bucket privat + signed URL kedaluwarsa 60 menit |
| Audit | `audit_logs` append-only, tanpa policy update/delete |
| Backup | Supabase PITR harian + export mingguan ke Google Drive |
| Perangkat | Mobile: sesi 30 hari, PIN opsional, logout paksa jika device dicabut |

**Yang harus dipastikan saat go-live:**
1. `disable_signup = true` (karyawan dibuat oleh HRD, bukan daftar sendiri).
2. Buat user pertama via dashboard → `update profiles set role='direktur' where id='<uuid>'`.
3. Aktifkan `mailer_autoconfirm` atau kirim OTP WhatsApp.
4. Batasi `uri_allow_list` ke domain produksi.

---

## 7. Deployment

### Web
```bash
# opsi 1: static hosting
vercel deploy --prod          # atau netlify deploy --prod
# opsi 2: VPS + nginx
rsync -av index.html user@server:/var/www/lsi/
```

### Mobile (PWA → APK Play Store)
```bash
npm i -g @bubblewrap/cli
bubblewrap init --manifest https://app.limasamudra.co.id/mobile/manifest.json
bubblewrap build            # menghasilkan app-release-signed.apk / .aab
```

### Database
```bash
supabase link --project-ref <ref>
supabase db push            # menjalankan docs/supabase-schema.sql
supabase gen types typescript --project-id <ref> > src/db/types.ts
```

### Cron / otomasi (Edge Functions)
| Fungsi | Jadwal | Tugas |
|---|---|---|
| `daily-brief` | 06:00 WIB | kirim ringkasan ke direksi (WA/email) |
| `reminder-ar` | 08:00 WIB | tagih invoice jatuh tempo H-3, H, H+3 |
| `stock-alert` | 07:00 WIB | notifikasi material di bawah minimum |
| `cert-expiry` | mingguan | alert sertifikat kedaluwarsa < 120 hari |
| `payroll-run` | tgl 25 | hitung payroll draft + slip PDF |
| `sync-wa` | realtime webhook | kirim invoice/slip via WhatsApp |

---

## 8. Strategi pengujian

| Jenis | Cakupan | Alat |
|---|---|---|
| Unit | kalkulasi RAB, terbilang, payroll (BPJS/PPh21), margin | Vitest |
| Integrasi | RLS benar-benar menolak akses lintas peran | pgTAP / supabase test |
| E2E | alur: lead → proposal → proyek → lapor → invoice | Playwright |
| Uji lapangan | mandor di galangan, sinyal dimatikan | manual checklist |
| UAT | manajemen LSI memakai prototipe 1 minggu | manual |

Prototipe ini sudah melewati **uji otomatis**: 34 halaman dirender tanpa error, 43 interaksi (modal/drawer/aksi), 11 layar mobile, 0 console error.

---

## 9. Biaya operasional (estimasi)

| Item | Biaya/bulan |
|---|---|
| Supabase Pro (DB 8 GB, storage 100 GB) | ± USD 25 (~Rp 400 rb) |
| Hosting web statis (Vercel Hobby/Pro) | USD 0–20 |
| WhatsApp Business API (1.000 pesan) | ± Rp 150–300 rb |
| Domain & email | ± Rp 50 rb |
| LLM API untuk AI assistant | ± Rp 100–250 rb |
| **Total** | **± Rp 700 rb – 1,2 jt/bulan** |

Jauh lebih murah dibanding lisensi ERP komersial per-user (biasanya Rp 300–800 rb/user/bulan × 20 user = Rp 6–16 jt/bulan).
