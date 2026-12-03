# Panduan Supabase — CV. Lima Samudra Indonesia

Dokumen ini menjelaskan cara memasang **LSI Enterprise Suite** ke database Supabase
(project ref `uerzvwgyqubexqislwpu`) sampai aplikasi bisa login dan menampilkan data nyata.

> Status pengujian: seluruh SQL diuji di **PostgreSQL 17** dengan skema `auth`/`storage`
> tiruan Supabase. Hasil: 59 tabel, 7 view, 70 policy RLS, 17 trigger, 56 fungsi,
> 3× dijalankan berturut-turut tanpa error (idempotent), 37/37 pemeriksaan kualitas lulus.

---

## 0. Peta file

| File | Isi | Kapan dipakai |
|---|---|---|
| `supabase/seed_full.sql` | **satu file**: skema + data master + RLS (170 KB) | cara tercepat — tempel di SQL Editor |
| `supabase/migrations/20251203000001_schema.sql` | skema 59 tabel, view, RLS dasar, storage bucket | `supabase db push` |
| `supabase/migrations/20251203000002_seed_master.sql` | data nyata LSI (karyawan, proyek, material, RAB, invoice, payroll …) | `supabase db push` |
| `supabase/migrations/20251203000003_auth_profiles.sql` | trigger `auth.users → profiles`, `grant_role()`, `v_me`, daftar akun | `supabase db push` |
| `supabase/migrations/20251203000004_rls_hardening.sql` | matriks hak akses final (RLS di semua tabel) | `supabase db push` |
| `supabase/migrations/20251203000005_employee_privacy.sql` | privasi gaji/NPWP + view `v_employee_directory` | `supabase db push` |
| `supabase/CHECK.sql` | 28 pemeriksaan pasca-deploy (satu query) | setelah deploy |
| `supabase/GRANT_ROLES.sql` | beri peran ke 14 akun sekaligus | setelah buat user |
| `supabase/functions/ai-assistant/index.ts` | Edge Function AI (LLM opsional + fallback rule-based) | `supabase functions deploy` |
| `tools/deploy_supabase.mjs` | deploy otomatis lewat Management API | butuh Personal Access Token |
| `tools/verify_db.mjs` | pemeriksaan database pasca-deploy (37 cek) | kapan saja |
| `tools/test_adapter.mjs` | uji end-to-end adapter ↔ database (50 cek) | sebelum rilis |
| `web/config.js` | URL + publishable key | diisi sekali |

---

> **Butuh versi klik-langkah-demi-langkah?** Buka [`docs/05-langkah-deploy.html`](05-langkah-deploy.html)
> di browser. Setelah deploy, jalankan [`supabase/CHECK.sql`](../supabase/CHECK.sql) — 19 pemeriksaan, semua harus "OK".

## 1. Jalur cepat (10 menit): SQL Editor

1. Buka **Supabase Dashboard → project `uerzwvgyqubexqislwpu` → SQL Editor → New query**.
2. Buka file `supabase/seed_full.sql`, **copy seluruh isi**, tempel, klik **Run**.
   - Proses ±30–60 detik. Aman diulang bila terputus (semua perintah idempotent).
3. Cek hasil: jalankan query berikut, harus muncul angka di kolom `n`.

```sql
select 'employees' t, count(*) n from employees
union all select 'projects', count(*) from projects
union all select 'materials', count(*) from materials
union all select 'rab_items', count(*) from rab_items
union all select 'policies', count(*) from pg_policies where schemaname='public';
-- harapan: 20 / 7 / 28 / 17 / 65
```

4. Ambil **publishable key**: Dashboard → **Project Settings → API Keys**.
5. Buka `web/config.js`, ganti baris:

```js
SUPABASE_ANON_KEY: "ISI_PUBLISHABLE_KEY_DI_SINI",
```

6. Buka `web/index.html` di browser → muncul halaman **Masuk ke sistem**.
   Belum ada akun? Lanjut langkah 2.

---

## 2. Membuat akun pengguna + peran

### a. Daftar akun yang disarankan

Tersimpan di tabel `auth_seed_reference` (sudah terisi 14 baris):

```sql
select employee_nip, email, role, note from auth_seed_reference order by employee_nip;
```

| Peran | Email | Yang bisa dilakukan |
|---|---|---|
| `direktur` | purwanto@limasamudra.co.id | semua modul, semua proyek, payroll, approval > Rp 500 jt |
| `gm` | khresna@limasamudra.co.id | semua proyek, approval Rp 100–500 jt |
| `finance` | fajar@limasamudra.co.id | invoice, kas/bank, budget control |
| `purchasing` | wahyu@limasamudra.co.id | PR → PO → penerimaan barang |
| `kadiv` | sopandi@limasamudra.co.id | produksi/workshop, approval teknis |
| `qc` | qc@limasamudra.co.id | inspeksi mutu, K3/CSMS |
| `pm` | hendra@limasamudra.co.id | proyek yang dipimpin, RAB, progres |
| `site_manager` | bambang@limasamudra.co.id | laporan harian, K3, absensi, foto lapangan |
| `hrd` | hrd@limasamudra.co.id | karyawan, absensi, cuti, payroll |
| `logistik` | gudang@limasamudra.co.id | stok, mutasi gudang, opname |

### b. Buat user di Supabase Auth

**Authentication → Users → Add user → Create new user**

- Email: mis. `purwanto@limasamudra.co.id`
- Password: sementara (mis. `Lsi#2026`), minta user menggantinya
- **centang "Auto Confirm User"** (penting, agar bisa login tanpa verifikasi email)

### c. Beri peran

Jalankan di SQL Editor (per user):

```sql
select public.grant_role('purwanto@limasamudra.co.id','direktur');
select public.grant_role('bambang@limasamudra.co.id','site_manager');
select public.grant_role('hrd@limasamudra.co.id','hrd');
```

Hasil yang diharapkan: `OK: purwanto@limasamudra.co.id → direktur`.

Fungsi ini otomatis menautkan profil ke data karyawan lewat email (kolom `employee_id`,
`nip`, `position`, `site`). Cek dengan:

```sql
select * from v_me;
```

### d. Matikan pendaftaran mandiri

**Authentication → Sign In / Providers → Email →** nonaktifkan *Enable signups*.
Akun hanya dibuat oleh admin (sesuai `supabase/config.toml` yang sudah menyetel `enable_signup = false`).

---

## 3. Jalur CLI (`supabase db push`)

Cocok bila ingin riwayat migrasi terlacak.

```bash
npm i -g supabase                 # sekali saja
supabase login                    # buka browser, authorize
cd lsi-enterprise
supabase link --project-ref uerzwvgyqubexqislwpu
supabase db push                  # menjalankan 4 migrasi berurutan
```

Variabel yang dipakai `supabase/config.toml`: `project_id = "uerzwvgyqubexqislwpu"`,
seed otomatis dimatikan (data masuk lewat migrasi 02).

Deploy AI assistant (opsional):

```bash
supabase functions deploy ai-assistant
supabase secrets set OPENAI_API_KEY=sk-...        # tanpa ini → mode rule-based
```

---

## 4. Jalur otomatis (Management API)

Bila ingin sekali jalan tanpa membuka dashboard:

```bash
# 1) buat token: https://supabase.com/dashboard/account/tokens
SUPABASE_ACCESS_TOKEN=sbp_xxxxxxxx PROJECT_REF=uerzwvgyqubexqislwpu \
  node tools/deploy_supabase.mjs
```

Skrip akan: cek akses project → jalankan `seed_full.sql` → ambil/buat publishable key →
tulis `web/config.js` → cetak langkah manual yang tersisa.

> Jika muncul `403 / tidak berwenang`: token harus dibuat oleh akun yang menjadi
> **owner/admin project** (atau Anda harus di-invite ke organisasi project tersebut).

---

## 5. Verifikasi pasca-deploy

```bash
# ambil connection string: Project Settings → Database → Connection string (URI)
SUPABASE_DB_URL="postgresql://postgres:PASSWORD@db.uerzwvgyqubexqislwpu.supabase.co:5432/postgres" \
  node tools/verify_db.mjs
```

Yang diperiksa (37 butir): jumlah tabel/view/policy, 21 tabel data master dengan jumlah
baris yang diharapkan, 6 view analitik (`v_dashboard_kpi`, `v_project_health`, `v_low_stock`,
`v_ar_aging`, `v_cert_expiring`, `v_me`), 7 fungsi kunci, trigger auth, baris yatim,
serta audit trail. Contoh keluaran sukses:

```
=========== HASIL: 37 lulus, 0 gagal, 0 peringatan ===========
```

---

## 6. Uji alur aplikasi (end-to-end)

Uji adapter terhadap database sungguhan tanpa browser:

```bash
node tools/test_adapter.mjs        # 50 cek: muat 26 tabel, hidrasi, relasi, KPI, mutasi
node tools/test_adapter.mjs        # + RLS peran (lihat di bawah)
```

Untuk menguji peran tertentu, jalankan dengan JWT user tersebut (ambil dari
`sb.auth.getSession()` di browser, atau buat token uji):

```bash
TEST_JWT="<access_token>" TEST_EMAIL="bambang@limasamudra.co.id" TEST_ROLE=site_manager \
  node tools/test_adapter.mjs
```

Hasil yang diharapkan (sudah dicapai di lingkungan uji):

| Skenario | Hasil |
|---|---|
| Akses penuh (service/superuser) | **50 lulus, 0 gagal** |
| `site_manager` | **49 lulus, 0 gagal** — hanya 4 proyek miliknya, payroll & rekening bank tersembunyi |
| `direktur` | **50 lulus, 0 gagal** — 7 proyek, payroll 4 periode, 4 rekening |

---

## 7. Matriks hak akses (ringkas)

| Data | Tanpa login | Karyawan umum | Pelaksana (PM/SM/mandor) | HRD/Finance/Purchasing | Direktur/GM |
|---|---|---|---|---|---|
| Proyek | – | proyek terkait | proyek yang dipegang (boleh update progres) | semua | semua |
| Invoice & PO | – | baca | baca | baca + tulis sesuai modul | semua |
| Payroll & slip | – | – | – | HRD tulis, finance baca* | semua |
| Rekening bank | – | – | – | finance | semua |
| Absensi | – | milik sendiri | milik sendiri | HRD semua | semua |
| Laporan harian & K3 | – | buat milik sendiri | buat & verifikasi | – | semua |
| Audit log | – | – | – | – | direktur & auditor |

\* `payroll_runs` terbuka untuk `direktur`, `hrd`, `auditor`.

Aturan teknis: setiap tabel publik punya RLS aktif (kecuali tabel referensi `auth_seed_reference`),
fungsi `current_role_name()` dan `current_employee_id()` berjalan `SECURITY DEFINER`
sehingga tidak memicu rekursi policy. Setiap perubahan data penting terekam di `audit_logs`
oleh trigger (terbukti: 175 baris audit pada data demo).

---

## 8. Storage (foto lapangan & dokumen)

Bucket dibuat otomatis oleh migrasi 01:

| Bucket | Publik | Isi |
|---|---|---|
| `project-photos` | tidak | foto progres dari PWA (selfie absensi, dokumentasi K3) |
| `documents` | tidak | dokumen terkontrol (gambar, BAP, sertifikat) |
| `avatars` | ya | foto profil |
| `payroll-pdf` | tidak | slip gaji PDF |

Batas ukuran berkas diatur di **Storage → Settings** (saran: 10 MB per foto, 25 MB per dokumen).

---

## 9. Realtime

Tabel `daily_reports`, `safety_observations`, `approvals`, dan `notifications` sudah
ditambahkan ke publication `supabase_realtime`. Adapter berlangganan perubahan dan
menyegarkan UI otomatis (`window.LSI.API.subscribe()`).
Bila realtime tidak aktif: **Database → Replication → supabase_realtime → aktifkan**.

---

## 10. Pemecahan masalah

| Gejala | Penyebab | Solusi |
|---|---|---|
| Halaman tetap mode demo | `web/config.js` masih berisi `ISI_PUBLISHABLE_KEY_DI_SINI` | isi publishable key, muat ulang browser |
| Login gagal "Invalid login credentials" | user belum dibuat / belum di-confirm | buat di Authentication → Users, centang Auto Confirm |
| Login sukses tapi data kosong | `grant_role()` belum dijalankan → peran default `mandor` | jalankan `select public.grant_role(...)` |
| `permission denied for table …` | RLS aktif tapi user belum login | login ulang, cek `select * from v_me` |
| `stack depth limit exceeded` | fungsi peran terpasang tanpa `SECURITY DEFINER` | jalankan ulang migrasi 04 |
| Data terlihat tapi tidak sesuai peran | policy lama masih ada | jalankan ulang `20251203000004_rls_hardening.sql` |
| `supabase db push` gagal di tengah | koneksi terputus | ulangi; semua perintah idempotent |

---

## 11. Biaya & batas (perkiraan)

| Komponen | Free | Pro (USD 25/bln) |
|---|---|---|
| Database | 500 MB | 8 GB |
| Pengguna aktif | 50.000 MAU | 100.000 MAU |
| Storage | 1 GB | 100 GB |
| Edge Function | 500 rb panggilan | 2 juta |
| Realtime | 200 koneksi | 500 koneksi |

Ukuran data demo (skema + seed) ± 2 MB, sehingga **Free tier cukup** untuk uji coba
maupun pemakaian awal 1–2 bulan. Naik ke Pro saat foto lapangan mulai banyak.

---

## 12. Checklist go-live

- [ ] `seed_full.sql` (atau `db push`) sukses tanpa error
- [ ] `tools/verify_db.mjs` → 37 lulus, 0 gagal
- [ ] Akun direktur, HRD, finance, PM, site manager dibuat & di-`grant_role`
- [ ] Pendaftaran mandiri dimatikan
- [ ] Publishable key diisi di `web/config.js`
- [ ] Login sebagai `direktur` → dashboard menampilkan Rp 13,44 M kontrak aktif
- [ ] Login sebagai `bambang@…` (site_manager) → hanya 4 proyek, payroll tidak terlihat
- [ ] Bucket storage tersedia, uji upload dari PWA
- [ ] Realtime aktif (ubah progres di satu tab, tab lain ikut berubah)
- [ ] Backup harian aktif (Pro) atau ekspor `pg_dump` mingguan (Free)
