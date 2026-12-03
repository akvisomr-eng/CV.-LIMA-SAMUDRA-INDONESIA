# PANDUAN APLIKASI MOBILE PELAKSANA
## LSI Lapangan — untuk Mandor, Site Manager, Project Manager & QC

---

## 1. Apa ini & mengapa dibuat

Aplikasi **LSI Lapangan** adalah aplikasi Android (dipasang lewat browser, tanpa Play Store) untuk orang-orang yang bekerja **di galangan dan lokasi proyek**.

| Pengguna | Yang dikerjakan di aplikasi |
|---|---|
| **Mandor** | Lapor pekerjaan harian + foto, absen selfie, lapor bahaya K3, minta material |
| **Site Manager** | Verifikasi laporan mandor, input progres, checklist QC, ajukan permit kerja |
| **Project Manager** | Pantau progres semua item, approve, lihat ringkasan proyek |
| **QC** | Checklist ITP, tanda tangan digital, catat temuan |

**Masalah yang diselesaikan:** selama ini laporan lapangan dikirim lewat WhatsApp — tidak bisa direkap, foto tercampur di galeri, dan progres baru sampai ke kantor 2–3 hari kemudian sehingga penagihan termin ikut tertunda.

---

## 2. Cara memasang di HP Android (3 menit)

### Opsi A — Paling cepat (tanpa server, untuk coba-coba)
1. Kirim folder `mobile/` ke HP (WhatsApp/Google Drive/kabel USB).
2. Buka `index.html` dengan Chrome.
3. Semua fitur dasar jalan (data tersimpan di HP), kecuali mode offline otomatis (butuh server).

### Opsi B — Cara yang benar (lewat server internal)
```bash
cd lsi-enterprise
python3 -m http.server 8080
```
1. Pastikan HP dan komputer terhubung **WiFi yang sama**.
2. Buka di Chrome HP: `http://IP-KOMPUTER:8080/mobile/`
   *(cari IP dengan `ipconfig` di Windows atau `ifconfig` di Linux/Mac)*
3. Chrome → menu **⋮** → **"Tambahkan ke layar Utama"**
4. Ikon **LSI Lapangan** muncul di layar HP seperti aplikasi biasa.

### Opsi C — Produksi (akses dari mana saja)
1. Deploy folder `mobile/` ke domain, mis. `https://app.limasamudra.co.id/mobile/`
2. Buka di HP → "Tambahkan ke layar Utama" (wajib HTTPS agar service worker/offline aktif).
3. Untuk masuk Play Store: kemas dengan Bubblewrap/TWA (lihat `02-arsitektur-teknis.md`).

**Setelah terpasang:** aplikasi berjalan layar penuh (tanpa address bar), ikon LSI, dan **tetap bisa dipakai tanpa sinyal**.

---

## 3. Tur layar demi layar

### 🏠 Beranda
- Kartu proyek aktif: nama kapal, progres %, target selesai.
- **Status sinkronisasi** di atas: kuning = ada data menunggu terkirim.
- 9 tombol aksi cepat: Lapor Harian, Absensi, Lapor K3, Minta Material, Checklist QC, Permit Kerja, Input Progres, Sinkronisasi, SOP.
- **Peringatan cuaca** — mis. "hujan diperkirakan 14:00, selesaikan coating sebelum 13:00". Ini penting: coating yang diaplikasi saat kelembapan > 85% akan blister dan harus dibongkar ulang.
- **Tugas hari ini** — checklist yang bisa dicentang langsung.
- Laporan terakhir beserta status terkirim/pending.

### 📷 Laporan Harian (layar paling sering dipakai)
1. Pilih tanggal (default hari ini).
2. Pilih **item pekerjaan** dari RAB proyek (mis. *B.01 Scraping + Blasting SA 2.5*).
3. Isi **volume selesai** dan satuannya.
4. Isi **jumlah tenaga kerja** dan **cuaca**.
5. Tulis catatan (kendala, kebutuhan material, instruksi owner).
6. **Tambah foto** — minimal 1, ideal 4–6 sudut berbeda.
7. Kirim → jika tidak ada sinyal, data masuk antrean dan terkirim otomatis nanti.

> 📌 **Aturan main:** foto wajib. Laporan tanpa foto akan ditolak Site Manager karena tidak bisa dipakai sebagai dasar tagihan termin.

### 📋 Proyek (Input Progres)
- Daftar semua item pekerjaan + bobotnya.
- Setiap item: bar progres, volume terpasang vs volume kontrak, sisa volume.
- Input volume baru → **bobot proyek otomatis naik** sesuai rumus:

```
bobot terpasang = Σ (volume_selesai / volume_kontrak) × bobot_item
```

### 🦺 K3 — Lapor Bahaya
Dirancang **3 tap** supaya benar-benar dipakai:
1. Pilih jenis (unsafe condition / unsafe action / near miss / kerusakan alat).
2. Pilih tingkat bahaya (Rendah / Sedang / Tinggi) dengan tombol besar berwarna.
3. Tulis deskripsi + foto → kirim.

Laporan langsung masuk ke Safety Officer & muncul di web (modul K3). Temuan "Tinggi" memicu notifikasi ke PM dan GM.

### ⏱ Absensi
- Tekan **Absen Masuk** → kamera selfie + GPS diverifikasi.
- Absensi hanya valid jika berada dalam radius lokasi proyek (contoh: 42 m dari titik site).
- Data langsung masuk ke payroll — **tidak ada rekap manual** di kantor.

### 📦 Permintaan Material
- Pilih material, jumlah, tanggal dibutuhkan, item pekerjaan terkait.
- Permintaan masuk ke gudang site → jika stok kurang, otomatis jadi PR di modul purchasing.

### ✅ Checklist QC / ITP
- Checklist sesuai standar (SSPC-SP10/SA 2.5, ISO 8501-1, ASTM D4417, NACE SP0188).
- Tanda tangan digital di akhir — menjadi lampiran berita acara.

### 📄 Permit to Work
- Hot work, confined space, working at height, lifting.
- **Hard gate:** aplikasi memblokir input progres untuk pekerjaan berisiko yang permit-nya belum aktif.

### 🔄 Sinkronisasi
- Menampilkan antrean data yang belum terkirim.
- Bisa dipaksa sinkron manual; juga otomatis saat sinyal kembali.

### 👤 Profil
- Data karyawan, NIP, proyek, sisa cuti.
- **Mode Peran (demo)** — ganti tampilan Mandor / Site Manager / Project Manager untuk mencoba semua fitur.

---

## 4. Alur kerja harian yang disarankan

```
06:45  Mandor tiba di site → Absen Masuk (selfie + GPS)
07:00  Toolbox meeting (topik K3 hari ini) → catat di Permit/Toolbox
07:30  Bagi tugas ke tim → centang "Tugas hari ini"
10:00  Cek progres pekerjaan → input volume selesai
12:00  Istirahat
13:00  Lanjut; jika ada temuan bahaya → Lapor K3 saat itu juga
16:00  Input laporan harian lengkap + foto
16:30  Absen Keluar
       ↓ (sinkron otomatis)
16:35  Site Manager verifikasi di web
       ↓
17:00  Progres proyek & kurva-S terupdate; PM & kantor melihat real-time
```

---

## 5. Tips lapangan

| Situasi | Yang dilakukan |
|---|---|
| Sinyal hilang di dalam tangki/kapal | Tetap input; data tersimpan. Keluar area → buka aplikasi → sinkron otomatis |
| HP baterai lemah | Matikan GPS setelah absen; aplikasi tetap jalan |
| Sarung tangan & layar kotor | Tombol besar & kontras tinggi; hindari input teks panjang |
| Foto terlalu terang/silau | Aplikasi mengompres otomatis; ambil dari sisi yang tidak melawan matahari |
| Data terlihat belum masuk di kantor | Buka Beranda → pastikan tidak ada badge kuning "menunggu sinkron" |
| Ganti HP | Login ulang; data pending di HP lama sebaiknya disinkron dulu |

---

## 6. Spesifikasi teknis mobile

| Aspek | Detail |
|---|---|
| Teknologi | PWA (HTML+JS tunggal), service worker cache-first |
| Ukuran | ± 42 KB + ikon; tanpa library eksternal |
| Data lokal | `localStorage`/IndexedDB (aman terhadap kuota kecil) |
| Offline | Semua halaman di-cache; antrean sinkron di memori + storage |
| Izin perangkat | Kamera, GPS (diminta saat dipakai) |
| Kompatibilitas | Android 8+, Chrome 90+; iOS Safari 15+ (sebagian fitur kamera terbatas) |
| Konsumsi data | ± 300 KB per laporan dengan 3 foto |
| Sinkronisasi | Otomatis saat `online` event + tombol manual |

### Skema payload sinkronisasi (untuk tim backend)

```json
POST /rest/v1/daily_reports
{
  "id": "6f1c...-uuid-v4",
  "project_id": "…",
  "report_date": "2025-12-03",
  "reporter_id": "…",
  "weather": "cerah",
  "manpower": 18,
  "summary": "Coating zone A selesai",
  "items": [
    { "rab_item_code": "B.02", "description": "Coating Epoxy Primer",
      "volume": 120, "unit": "m2", "photo_urls": ["project-photos/…jpg"] }
  ],
  "client_generated_id": "6f1c...",
  "device_id": "android-<hash>"
}
```

Server harus **upsert berdasarkan `id`** agar retry tidak menggandakan data.

---

## 7. Rencana pelatihan pengguna (1 hari)

| Sesi | Durasi | Peserta | Materi |
|---|---|---|---|
| 1 | 45 menit | Mandor & Site Manager | Pasang aplikasi, lapor harian, absensi |
| 2 | 45 menit | Mandor & Safety | Lapor K3, permit to work |
| 3 | 60 menit | Site Manager & PM | Verifikasi laporan, input progres, QC checklist |
| 4 | 30 menit | Semua | Simulasi offline: matikan data seluler, input, nyalakan lagi |
| 5 | 45 menit | Admin kantor | Web: melihat progres, menagih termin, rekap |

**Kunci sukses:** latihan langsung di HP masing-masing, bukan demo proyektor. Sediakan 1 "champion" per site yang bisa ditanya teman-temannya.

---

## 8. Yang perlu disiapkan sebelum go-live mobile

- [ ] HP Android untuk setiap mandor/site manager (min. RAM 2 GB, kamera 8 MP)
- [ ] Kuota data minimal 2 GB/bulan per pengguna (atau WiFi galangan)
- [ ] Daftar akun karyawan (NIP + nomor HP) untuk dibuatkan login
- [ ] Titik koordinat GPS setiap lokasi proyek (untuk validasi absensi)
- [ ] RAB proyek sudah diinput di web (agar item pekerjaan muncul di HP)
- [ ] Penunjukan Site Manager & Mandor per proyek di master proyek
- [ ] SOP tertulis: laporan tanpa foto tidak diterima; laporan di luar jam kerja harus disetujui lembur
