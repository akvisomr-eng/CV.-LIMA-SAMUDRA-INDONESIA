# Struktur Repo yang Benar (dan cara memperbaiki unggahan yang salah)

Repo: `https://github.com/akvisomr-eng/CV.-LIMA-SAMUDRA-INDONESIA`

## 1. Kondisi saat ini: folder hilang (flat)

Unggahan lewat **Add file → Upload files** pada browser memiliki batasan:
file yang dipilih **kehilangan struktur foldernya**, dan nama yang sama **saling menimpa**.

Akibatnya repo sekarang berisi **56 file datar**, tanpa satu pun folder:

```
README.md  data.js  core.js  m1.js … m5.js  index.html  config.js  sw.js  icon-192.png
01-blueprint-produk.md … 07-panduan-github.md   20251203000001_schema.sql … CHECK.sql …
```

Bukti terukur:

| Masalah | Bukti |
|---|---|
| Folder hilang | `src/data.js`, `mobile/index.html`, `supabase/migrations/*`, `docs/*` → semua **404** |
| Nama sama saling menimpa | hanya **1** `index.html` (isinya build production 333.761 byte), `mobile/index.html` hilang |
| Dokumen pindah ke akar | `01-blueprint-produk.md` … `07-panduan-github.md` ada di akar, seharusnya di `docs/` |
| SQL pindah ke akar | `20251203000001_schema.sql` … ada di akar, seharusnya di `supabase/migrations/` |
| Isi file **utuh** | `seed_full.sql` 175.978 byte, `supabase-js.js` 222.811 byte — tidak rusak |
| Tidak ada rahasia bocor | `.env` & `.env.local` → 404; hanya publishable key (aman, dilindungi RLS) |

Catatan: `web/config.js` ikut terunggah dan sudah berisi publishable key Anda —
itu memang tidak berbahaya, tapi sebaiknya tetap berada di folder `web/`.

## 2. Struktur yang benar (58 file, 11 folder)

```
lsi-enterprise/
├── index.html                 ← aplikasi live (mode Supabase, dibuka langsung)
├── styles.css                 ← (hanya untuk build demo)
├── build.py  package.json  package-lock.json  README.md  DEPLOY.bat
├── .gitignore  .env.example  .envrc.example
├── src/                       9 file  data.js, core.js, charts.js, m1–m5.js, supabase-adapter.js
├── mobile/                    5 file  index.html, manifest.json, sw.js, icon-192.png, icon-512.png
├── web/                       3 file  index.html, config.js, vendor/supabase-js.js
├── supabase/
│   ├── migrations/            5 file  0001 schema, 0002 seed, 0003 auth, 0004 rls, 0005 privacy
│   ├── functions/ai-assistant/1 file  index.ts (Edge Function)
│   ├── seed_full.sql  CHECK.sql  GRANT_ROLES.sql  config.toml  .env.example
├── docs/                      8 file  01-blueprint … 08-struktur-repo
├── tools/                    11 file  export_seed, bundle_sql, verify_db, deploy_*, mock_supabase, test_*
└── tests/                     3 file  test_web.py, test_deep.py, test_mobile.py
```

## 3. Cara memperbaiki: pilih satu

### A. Unduh ulang zip, lalu unggah lewat Git (disarankan)

1. Unduh `lsi-enterprise.zip` (494 KB, sudah berisi struktur folder yang benar)
2. Ekstrak → buka terminal di dalam folder hasil ekstrak
3. Jalankan:

```bash
git init
git add .
git commit -m "LSI Enterprise Suite — struktur lengkap"
git branch -M main
git remote add origin https://github.com/akvisomr-eng/CV.-LIMA-SAMUDRA-INDONESIA.git
git push -f -u origin main
```

`-f` (force) akan **menimpa** isi repo yang flat tadi dengan struktur yang benar.
Saat diminta password: pakai **Personal Access Token** (`ghp_…`, scope `repo`),
bukan password akun.

### B. Bersihkan dulu, lalu unggah folder per folder (tanpa Git)

Upload browser bisa mempertahankan folder **hanya bila** Anda menyeret folder
utuh (drag & drop folder dari File Explorer, bukan memilih file satu-satu).
Bila tetap gagal:

1. Hapus file yang salah tempat di akar (klik file → 🗑): `data.js`, `core.js`, `m1.js`…`m5.js`,
   `charts.js`, `supabase-adapter.js`, `sw.js`, `manifest.json`, `icon-*.png`, `config.js`,
   `supabase-js.js`, `supabase-schema.sql`, `01-…md`…`07-…md`, `2025…_schema.sql` … `_employee_privacy.sql`,
   `CHECK.sql`, `GRANT_ROLES.sql`, `seed.json`, `seed_full.sql`, semua `*.mjs`, semua `test_*.py`
2. Unggah folder `src`, `mobile`, `web`, `supabase`, `docs`, `tools`, `tests` satu per satu
   (**Add file → Upload files →** seret foldernya, bukan isinya)
3. Unggah file akar: `index.html`, `build.py`, `package.json`, `package-lock.json`, `README.md`,
   `DEPLOY.bat`, `.gitignore`, `.env.example`, `.envrc.example`, `styles.css`

### C. Repo baru (paling bersih)

Buat repo baru (mis. `lsi-enterprise`), lalu ikuti langkah A dengan URL repo baru.
Cara ini menghindari riwayat unggahan yang berantakan.

## 4. Catatan penting soal `index.html` di akar

Setelah perbaikan, `index.html` di akar adalah **aplikasi live** (mode Supabase) yang
merujuk aset secara relatif:

```html
<script src="../web/config.js"></script>
<script src="../web/vendor/supabase-js.js"></script>
<link rel="manifest" href="../mobile/manifest.json">
```

Karena itu folder `web/` dan `mobile/` **wajib ada** di repo. Bila salah satu hilang:

- aplikasi **tidak error** — otomatis jatuh ke **mode demo** (data contoh) dengan
  peringatan di konsol: `[lsi] supabase-js tidak tersedia → MODE DEMO`
- (sudah diuji: dengan sengaja menghapus `web/`, aplikasi tetap terender normal)

Ingin versi demo satu-file (tanpa folder apa pun)? Jalankan `python3 build.py` →
`index.html` 296 KB yang bisa dibuka lewat klik dua kali, tanpa internet.

## 5. Setelah struktur benar: nyalakan GitHub Pages (opsional)

**Settings → Pages → Source: Deploy from a branch → Branch: `main`, folder `/ (root)` → Save**

Setelah 1–2 menit aplikasi bisa dibuka di:

```
https://akvisomr-eng.github.io/CV.-LIMA-SAMUDRA-INDONESIA/
```

Halaman itu **login ke Supabase Anda** (bukan demo) karena `web/config.js` sudah berisi
publishable key. Berguna untuk presentasi ke manajemen/klien dari HP.

> Jangan lupa: **Authentication → Sign In / Providers → Email → matikan "Enable signups"**
> agar tidak ada orang luar yang membuat akun di aplikasi yang terpublikasi.
