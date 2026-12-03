# Hasil Uji Login & Keamanan Data (browser sungguhan)

**Tanggal:** 3 Desember 2026
**Metode:** Chromium headless + **supabase-js asli** → Auth → PostgREST → PostgreSQL 17 dengan
skema & RLS hasil migrasi. Kredensial uji memakai akun yang sama dengan yang Anda buat
(`purwanto@…`, `bambang@…`, `hrd@…`), password `Lsi#2026`.

**Hasil: 47 cek lulus, 0 gagal.**

---

## 1. Yang dibuktikan

| Aspek | Status |
|---|---|
| Layar login muncul saat belum ada sesi | ✅ |
| Login email+password berhasil, sesi tersimpan (`auth-token` di localStorage) | ✅ |
| Setelah login halaman memuat ulang dan dashboard terender | ✅ |
| Identitas di aplikasi = user yang login (`window.LSI.me`) | ✅ |
| Peran dari database terbaca (`direktur` / `site_manager` / `hrd`) | ✅ |
| RLS membatasi data sesuai peran | ✅ (lihat tabel di bawah) |
| Modul Dashboard, Proyek, Keuangan, Gudang terender tanpa error JS | ✅ |
| Password salah ditolak (HTTP 400, pesan "invalid credentials") | ✅ |

## 2. Data yang benar-benar terlihat oleh aplikasi

| Data | Direktur (Purwanto) | Site Manager (Bambang) | HRD (Siti Aminah) |
|---|---|---|---|
| Proyek | **7** | **4** (PRJ-2026-041/042/044/045 — penugasannya) | 0 |
| Karyawan (tabel `employees`) | 20 | **1 (dirinya)** | 20 |
| Direktori (`v_employee_directory`, tanpa gaji) | 20 | 20 | 20 |
| Payroll | **4 periode** | **0** | **4 periode** |
| Rekening bank | **4** | **0** | **0** |
| Piutang (AR) | Rp 4.184.500.000 | Rp 4.184.500.000 | Rp 4.184.500.000 |
| Stok kritis | 8 SKU | 8 SKU | 8 SKU |

## 3. Temuan & perbaikan selama pengujian

### a. Data gaji bisa dibaca site manager (sudah diperbaiki)

Policy `p_read_all_employees` pada migrasi 04 membuat semua staf dapat membaca tabel
`employees` beserta `base_salary`, `allowance`, `npwp`, `bpjs_no`. Uji E2E menangkapnya.

Perbaikan (migrasi **05**):
- tabel `employees` kembali terbatas: diri sendiri + `direktur`,`gm`,`hrd`,`kadiv`,`auditor`,`finance`
- view baru **`v_employee_directory`** (tanpa data gaji) untuk direktori internal & dropdown
- adapter kini membaca direktori dari view tersebut

### b. Pustaka supabase-js gagal dimuat → layar kosong (sudah diperbaiki)

Jika CDN diblokir atau offline, `window.supabase` tidak ada dan skrip berhenti.
Sekarang: adapter mendeteksi kondisi itu dan **jatuh ke MODE DEMO** dengan peringatan di konsol,
bukan halaman kosong. Selain itu `web/vendor/supabase-js.js` (218 KB) disertakan agar
aplikasi tidak bergantung pada internet.

## 4. Catatan teknis

- Realtime belum teruji di lingkungan uji (server tiruan tidak menyediakan endpoint `/realtime/v1`);
  di Supabase asli tabel `daily_reports`, `safety_observations`, `approvals`, `notifications`
  sudah masuk publication dan adapter berlangganan perubahan.
- Notifikasi konsol `WebSocket … failed` pada uji ini berasal dari server tiruan, **bukan bug aplikasi**.
- Uji dilakukan tanpa akses jaringan ke `*.supabase.co` (diblokir dari lingkungan uji),
  sehingga Auth/PostgREST dijalankan lokal dengan kontrak API yang sama.

## 5. Cara mengulang uji

```bash
# 1. database uji + PostgREST + auth tiruan
#    (lihat tools/mock_supabase.mjs dan tools/test_adapter.mjs)
node tools/mock_supabase.mjs &

# 2. jalankan uji browser
python3 tools/test_login_e2e.py
# → E2E LOGIN+RLS: 47 lulus, 0 gagal
```

Di lingkungan Anda sendiri (yang bisa mengakses Supabase), cukup:

```bash
python3 -m http.server 8080     # dari folder proyek
# buka http://localhost:8080/web/index.html lalu login
```
