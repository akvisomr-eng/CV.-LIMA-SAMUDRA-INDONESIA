# LSI ENTERPRISE SUITE
### Sistem Enterprise Terintegrasi — CV. LIMA SAMUDRA INDONESIA

**Ship Building · Ship Repair · General Contractor · Trading**
Jl. Kapuas No. 14, Kel. Tlebengan, Kec. Sragen Tengah, Kab. Sragen, Jawa Tengah

---

## 1. Apa yang sudah dibuat

| Deliverable | Lokasi | Isi |
|---|---|---|
| **Web App Enterprise** (prototipe fungsional) | `index.html` | 34 halaman / 8 modul, data contoh realistis LSI, semua alur bisa diklik |
| **Aplikasi Mobile Pelaksana (PWA)** | `mobile/index.html` | 11 layar, offline-first, siap dipasang di Android |
| **Database Schema (Supabase/PostgreSQL)** | `supabase/` | 59 tabel, 65 policy RLS, 6 view, 17 trigger — 4 migrasi + `seed_full.sql` (satu file) |
| **Blueprint Produk** | `docs/01-blueprint-produk.md` | Modul, fitur, alur, RBAC, roadmap, estimasi |
| **Arsitektur Teknis** | `docs/02-arsitektur-teknis.md` | ERD, stack, strategi offline-sync, deployment |
| **Panduan Lapangan** | `docs/03-panduan-mobile.md` | Cara pasang di Android, alur kerja mandor, spesifikasi API |
| **Panduan GitHub** | `docs/07-panduan-github.md` | Cara unggah repo (upload web / git push / bundle) |
| **Panduan Supabase** | `docs/04-panduan-supabase.md` | Deploy database, pembuatan akun & peran, matriks hak akses, troubleshooting |

---

## 2. Cara membuka (tanpa instalasi apa pun)

1. **Web app** → buka `index.html` di browser. Semua sudah jadi satu file mandiri (296 KB), tidak butuh internet.
2. **Aplikasi lapangan** → buka `mobile/index.html`.
3. Untuk **pengalaman HP sebenarnya**, jalankan server lokal lalu buka dari Android:

```bash
cd lsi-enterprise
python3 -m http.server 8080
# di HP (satu WiFi): http://IP-KOMPUTER:8080/mobile/
# Chrome → menu ⋮ → "Tambahkan ke layar Utama"  → jadi ikon aplikasi
```

**Login demo:** semua modul terbuka sebagai *Purwanto — Direktur Utama*.
Di aplikasi mobile, ganti peran lewat **Profil → Mode Peran** (Mandor / Site Manager / Project Manager).

---

## 3. Modul yang tersedia

### Ringkasan
| Modul | Highlights |
|---|---|
| **Executive Dashboard** | KPI perusahaan, tren pendapatan vs biaya, kesehatan portofolio proyek, AR jatuh tempo, milestone terdekat, **Daily Executive Brief** otomatis siap cetak |

### CRM
| Modul | Highlights |
|---|---|
| **Pipeline & Peluang** | Kanban 5 tahap, weighted pipeline, win-probability, **auto-BOM** (estimasi material dari deskripsi peluang) |
| **Pelanggan (Customer 360°)** | Kredit limit & utilisasi, riwayat proyek, riwayat tagihan, catatan internal — 1 layar |
| **Aktivitas & Follow-up** | Timeline site visit / call / tender / komplain, SLA respons |
| **Sales Forecast** | Commit → Best case → Pipeline, target vs realisasi |

### Project Management
| Modul | Highlights |
|---|---|
| **Daftar Proyek** | Portofolio, margin per proyek, serapan biaya vs progres |
| **Progres & Kurva-S** | Rencana vs realisasi, bobot milestone, laporan harian lapangan |
| **Timeline & Gantt** | Jalur kritis, utilisasi sumber daya |
| **Generator RAB / BQ** | 17 template pekerjaan perkapalan (blasting, coating, replating, piping, overhaul), overhead/profit/PPN otomatis, komposisi material-upah-alat, **AI Estimator** dari deskripsi teks, cetak dokumen RAB A4 |
| **Generator Proposal** | Surat penawaran lengkap: ruang lingkup, nilai **+ terbilang otomatis**, termin, K3/CSMS, kop & tanda tangan — 3 detik jadi |
| **Variation Order (VO)** | Kendali pekerjaan tambahan + klaim EOT agar biaya tidak "hilang" |
| **Risk Register** | Matriks 5×5, mitigasi & rencana kontinjensi per proyek |

### ERP & Keuangan
| Modul | Highlights |
|---|---|
| **Dashboard Keuangan** | Laba rugi, EBITDA, saldo 4 rekening, distribusi beban |
| **Piutang & Hutang** | Invoice vs pembayaran, aging AR, jadwal AP, DSO |
| **Cash Flow & Anggaran** | Proyeksi 6 pekan + peringatan likuiditas |
| **Budget Control** | **CPI/SPI per proyek**, deteksi overrun otomatis (serapan > progres) |
| **Pengeluaran & Approval** | Klaim biaya lapangan dengan approval berjenjang |

### Warehouse & Inventory
| Modul | Highlights |
|---|---|
| **Dashboard Gudang** | Nilai persediaan, 4 gudang, stok kritis, analisis ABC, fast-moving |
| **Purchasing & Supplier** | Alur PR → Approval → PO → GR, performa & rating supplier |
| **Penerimaan & Kartu Stok** | GR + partial delivery, mutasi antar gudang, penelusuran saldo |
| **Stock Opname & Aset** | Lembar hitung fisik, selisih & analisis penyebab, register aset |

### HRD & Payroll
| Modul | Highlights |
|---|---|
| **Data Karyawan** | 20 karyawan contoh, kontrak PKWTT/PKWT/Harian, penempatan site |
| **Absensi & Lembur** | Geo-tag + selfie, approval lembur |
| **Payroll** | Simulasi lengkap BPJS (Kes + TK) & PPh 21, slip gaji digital per karyawan, file transfer bank |
| **Cuti & Izin** | Saldo cuti otomatis, kalender cuti, approval berjenjang |
| **Rekrutmen & Training** | Pipeline kandidat + **matriks sertifikasi** (K3, welding 6G, ATT-II) dengan alert kedaluwarsa |

### Operasional & K3
| Modul | Highlights |
|---|---|
| **K3 / HSE & CSMS** | Safety observation, permit to work, statistik insiden, **checklist kelengkapan CSMS untuk tender migas** |
| **Document Control** | Register dokumen teknik (WPS, JSA, ITP, drawing) dengan revisi terkontrol + QR verifikasi |
| **Fleet Kapal & Aset Alat** | Kondisi lambung, jadwal docking, sertifikat klasifikasi, maintenance preventif |

### Intelijen & Kontrol
| Modul | Highlights |
|---|---|
| **AI Assistant** | Tanya data perusahaan dengan bahasa natural — margin, stok, lembur, AR, kas, produktivitas |
| **BI & Analitik** | Profitabilitas per layanan, revenue/karyawan, cost structure, **Balanced Scorecard** |
| **Audit Trail & Approval** | Log permanen semua perubahan, antrean approval, aturan approval berjenjang otomatis |
| **Mobile Pelaksana** | Pratinjau HP + penjelasan alur lapangan → kantor |
| **Pengaturan & Roadmap** | Profil perusahaan, integrasi, RBAC, roadmap 5 fase |

---

## 4. 12 fitur yang "belum terpikirkan" (sudah dibangun)

1. **AI Estimator RAB** — tulis deskripsi pekerjaan, RAB langsung terbentuk.
2. **Auto-BOM dari peluang CRM** — peluang baru langsung memunculkan estimasi kebutuhan material.
3. **Variation Order & EOT** — pekerjaan tambahan tidak lagi dikerjakan tanpa dokumen.
4. **Budget Control dengan CPI/SPI** — alert otomatis saat serapan biaya mendahului progres fisik.
5. **Matriks sertifikasi & alert kedaluwarsa** — sertifikat K3/welding habis = tender gugur; sistem mengingatkan 120 hari sebelumnya.
6. **Checklist CSMS untuk tender migas** — tahu dokumen mana yang kurang sebelum submit.
7. **Document Control + QR versi terkontrol** — mencegah mandor bekerja dengan gambar revisi lama.
8. **Time-lapse progres dari foto harian** — foto lapangan otomatis jadi video progres untuk owner.
9. **Daily Executive Brief otomatis** — ringkasan 1 halaman untuk direksi tiap pagi.
10. **Peringatan cuaca di aplikasi lapangan** — menggeser jadwal coating sebelum hujan (kritis untuk daya lekat cat).
11. **Blocking workflow permit to work** — progres tidak bisa diinput jika permit pekerjaan berisiko belum disetujui.
12. **Audit trail permanen** — siap audit KAP/BPK & due diligence saat LSI naik ke PT atau tender besar.

---

## 5. Struktur folder

```
lsi-enterprise/
├── index.html              ← WEB APP (hasil build, satu file mandiri)
├── styles.css              ← design system
├── build.py                ← bundler (python3 build.py)
├── src/
│   ├── data.js             ← data contoh LSI (20 karyawan, 15 pelanggan, 7 proyek, 28 SKU)
│   ├── charts.js           ← chart inline SVG (tanpa library)
│   ├── core.js             ← shell, router, UI kit, modal/drawer/toast
│   ├── m1.js               ← Dashboard + CRM
│   ├── m2.js               ← Project Management + RAB + Proposal + VO + Risk
│   ├── m3.js               ← ERP/Finance + Warehouse
│   ├── m4.js               ← HRD & Payroll + K3 + Document + Fleet
│   └── m5.js               ← AI, BI, Audit, Mobile preview, Settings, Export
├── mobile/
│   ├── index.html          ← APLIKASI LAPANGAN (PWA)
│   ├── manifest.json       ← metadata install Android
│   ├── sw.js               ← service worker (offline)
│   └── icon-192.png / icon-512.png
└── docs/
    ├── 01-blueprint-produk.md
    ├── 02-arsitektur-teknis.md
    ├── 03-panduan-mobile.md
    └── supabase-schema.sql
```

**Edit & rebuild:** ubah file di `src/` lalu jalankan `python3 build.py`.

---

## 6. Langkah menuju produksi

| Fase | Aktivitas | Estimasi |
|---|---|---|
| 1 | Validasi alur bersama manajemen LSI (pakai prototipe ini sebagai bahan rapat) | 1 minggu |
| 2 | Buat project Supabase → jalankan `docs/supabase-schema.sql` → import data master | 1–2 minggu |
| 3 | Sambungkan web app ke Supabase (ganti lapisan `data.js` dengan query Supabase) | 3–4 minggu |
| 4 | Deploy web (Vercel/Netlify) + PWA mobile ke Play Store (via Bubblewrap/TWA) | 1 minggu |
| 5 | Pelatihan pengguna + migrasi data berjalan | 1–2 minggu |

Total realistis: **6–9 minggu** untuk go-live bertahap (mulai dari CRM + Project + mobile lapangan, lalu Finance & Payroll).

---

*Dokumen & aplikasi ini dibuat berdasarkan Company Profile CV. Lima Samudra Indonesia (NIB 9120303940664 · NPWP 3314 1019 0976 0008). Data di dalam prototipe adalah data contoh untuk keperluan demonstrasi.*

---

## 🗄️ Integrasi Supabase (produksi)

Versi demo berjalan tanpa server. Versi produksi memakai database Supabase
(project `uerzwvgyqubexqislwpu`) dengan autentikasi, RLS per peran, dan realtime.

**Struktur database (sudah diuji di PostgreSQL 17):**

| Objek | Jumlah |
|---|---|
| Tabel | 59 |
| View analitik | 6 (`v_dashboard_kpi`, `v_project_health`, `v_low_stock`, `v_ar_aging`, `v_cert_expiring`, `v_me`) |
| Policy RLS | 65 (semua tabel aktif) |
| Trigger | 17 (audit trail, updated_at, auth→profil) |
| Fungsi | 56 (RBAC, penomoran, approval routing, forecast) |

**Deploy — panduan 4 langkah bergambar:** buka **`docs/05-langkah-deploy.html`**, lalu cek hasilnya dengan **`supabase/CHECK.sql`** (semua baris harus "OK").

**Deploy — pilih salah satu:**

```bash
# A. Paling cepat: satu file SQL
#    Buka Supabase → SQL Editor → tempel isi supabase/seed_full.sql → Run

# B. CLI (riwayat migrasi terlacak)
supabase link --project-ref uerzwvgyqubexqislwpu && supabase db push

# C. Otomatis lewat Management API
SUPABASE_ACCESS_TOKEN=sbp_xxx node tools/deploy_supabase.mjs
```

Setelah itu: isi publishable key di `web/config.js`, buat user di
**Authentication → Users**, lalu beri peran:

```sql
select public.grant_role('purwanto@limasamudra.co.id','direktur');
select public.grant_role('bambang@limasamudra.co.id','site_manager');
```

**Uji login & RLS di browser:** `python3 tools/test_login_e2e.py` — 47 cek, hasil terakhir **47 lulus, 0 gagal**
(direktur 7 proyek/payroll 4/rekening 4; site_manager 4 proyek, gaji & payroll tertutup).
Laporan lengkap: **[`docs/06-hasil-uji-login.md`](docs/06-hasil-uji-login.md)**

**Verifikasi:**

```bash
SUPABASE_DB_URL="postgresql://postgres:PASS@db.uerzwvgyqubexqislwpu.supabase.co:5432/postgres" \
  node tools/verify_db.mjs       # 37 pemeriksaan

node tools/test_adapter.mjs      # 50 pemeriksaan end-to-end adapter ↔ database
```

**Hasil uji keamanan (sudah dijalankan):**

| Skenario | Lulus | Catatan |
|---|---|---|
| Akses penuh | 50/50 | semua data terhidrasi benar |
| `site_manager` | 49/49 | hanya 4 proyek miliknya; payroll & rekening bank tidak terlihat |
| `direktur` | 50/50 | 7 proyek, payroll 4 periode, 4 rekening |

Panduan lengkap: **[`docs/04-panduan-supabase.md`](docs/04-panduan-supabase.md)**

---

## 🧰 Perintah kerja

```bash
python3 build.py                  # build demo  → index.html (296 KB, satu file)
python3 build.py --production     # build prod  → web/index.html (mode Supabase)
node tools/bundle_sql.mjs         # gabung migrasi → supabase/seed_full.sql
node tools/verify_db.mjs          # audit database (butuh SUPABASE_DB_URL)
node tools/test_adapter.mjs       # uji adapter ↔ database
python3 tests/test_web.py         # uji UI web (Playwright)
python3 tests/test_mobile.py      # uji PWA
```
