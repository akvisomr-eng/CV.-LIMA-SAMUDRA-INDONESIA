# Panduan Mengunggah ke GitHub

Repo tujuan: `https://github.com/akvisomr-eng/CV.-LIMA-SAMUDRA-INDONESIA`

Repo saat ini **kosong** karena proses unggah (push) memerlukan kredensial akun GitHub Anda.
Dari lingkungan kerja saya, permintaan push ditolak dengan pesan:
`fatal: could not read Username for 'https://github.com': terminal prompts disabled`

Artinya: seluruh file sudah siap (58 file, 8 commit, 1,5 MB), hanya tinggal dijalankan
dari komputer yang punya akses akun GitHub.

---

## Cara 1 — Paling mudah: unggah lewat halaman GitHub (tanpa Git)

1. Buka repo Anda → tombol **Add file → Upload files**
2. Ekstrak dulu file `lsi-enterprise.zip` (disediakan di samping panduan ini)
3. Seret **seluruh isi folder** `lsi-enterprise` (bukan folder luarnya) ke halaman unggah
4. Isi pesan commit: `Initial commit — LSI Enterprise Suite`
5. Klik **Commit changes**

> Catatan: cara ini tidak menyertakan riwayat 8 commit, hanya file terbaru. Cukup untuk
> kebutuhan berbagi/menyimpan kode.

---

## Cara 2 — Git di komputer Anda (riwayat lengkap)

### Opsi A: dari folder proyek yang sudah ada

Folder `lsi-enterprise` di workspace ini **sudah berupa repo Git** dengan 8 commit dan
`origin` sudah menunjuk ke repo Anda. Bila Anda mengambil seluruh folder proyek
(download workspace), cukup buka terminal di dalamnya:

```bash
cd lsi-enterprise
git push -u origin main
```

Saat diminta, masukkan username GitHub dan **Personal Access Token** (bukan password akun):

1. Buka https://github.com/settings/tokens → **Generate new token (classic)**
2. Centang scope **`repo`** → Generate → copy (diawali `ghp_`)
3. Tempel sebagai password saat Git meminta

### Opsi B: dari bundle (riwayat commit utuh dalam satu file)

File `lsi-enterprise-repo.bundle` (473 KB) berisi **seluruh riwayat Git**.

```bash
git clone lsi-enterprise-repo.bundle lsi-enterprise
cd lsi-enterprise
git remote set-url origin https://github.com/akvisomr-eng/CV.-LIMA-SAMUDRA-INDONESIA.git
git push -u origin main
```

### Opsi C: mulai bersih (tanpa riwayat)

```bash
cd lsi-enterprise          # folder hasil ekstrak zip
git init
git add .
git commit -m "LSI Enterprise Suite — CRM, ERP, HRD & Payroll, Warehouse, Project Management, PWA"
git branch -M main
git remote add origin https://github.com/akvisomr-eng/CV.-LIMA-SAMUDRA-INDONESIA.git
git push -u origin main
```

---

## Isi yang akan terunggah (58 file)

| Folder | Jumlah | Isi |
|---|---|---|
| `src/` | 9 | modul UI (data, core, charts, m1–m5) + adapter Supabase |
| `supabase/migrations/` | 5 | skema, seed data master, auth/profil, RLS, privasi gaji |
| `supabase/` | 5 | `seed_full.sql` (satu file), `CHECK.sql`, `GRANT_ROLES.sql`, `config.toml`, `.env.example` |
| `supabase/functions/ai-assistant/` | 1 | Edge Function AI |
| `tools/` | 10 | seed exporter, uji adapter, verifikasi DB, deploy, mock server, uji login |
| `docs/` | 7 | blueprint, arsitektur, panduan mobile, panduan Supabase, langkah deploy, hasil uji, panduan GitHub |
| `mobile/` | 5 | PWA pelaksana (HTML, manifest, service worker, 2 ikon) |
| `tests/` | 3 | uji Playwright web & mobile |
| `web/` | 3 | build production + `config.js` + supabase-js lokal |
| root | 6 | `index.html` (demo), `styles.css`, `build.py`, `package.json`, `README.md`, `DEPLOY.bat` |

**Tidak ikut terunggah** (sudah ada di `.gitignore`): `node_modules/`, `.env`, kunci rahasia.

---

## Sebelum push: periksa tidak ada rahasia

```bash
grep -rn "sbp_\|service_role\|SUPABASE_SERVICE" --include="*.js" --include="*.mjs" --include="*.js" . | grep -v node_modules
```

Yang boleh ada di repo hanyalah **publishable key** di `web/config.js`
(aman dipublikasikan karena dilindungi RLS). **Jangan** pernah commit `service_role key`
atau Personal Access Token.

---

## Setelah terunggah

1. Di halaman repo → **Settings → General** → aktifkan **Issues** bila ingin mencatat pekerjaan
2. Tambahkan deskripsi repo:

   > Sistem enterprise CV. Lima Samudra Indonesia: CRM, ERP, HRD & Payroll, Warehouse,
   > Project Management (RAB/Proposal), PWA pelaksana lapangan. React-free HTML single-file +
   > Supabase (PostgreSQL 17, RLS per peran, 59 tabel).
3. Bila repo publik dan Anda ingin orang lain bisa mencoba aplikasi demo: **Settings → Pages**
   → branch `main` → folder `/ (root)` → aplikasi demo langsung terbuka di
   `https://akvisomr-eng.github.io/CV.-LIMA-SAMUDRA-INDONESIA/`
   (versi demo memakai data contoh, tidak butuh database)
