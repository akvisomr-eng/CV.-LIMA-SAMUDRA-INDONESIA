# BLUEPRINT PRODUK
## LSI Enterprise Suite — CV. Lima Samudra Indonesia

> Dokumen ini menjelaskan **apa** yang dibangun, **untuk siapa**, dan **mengapa** setiap modul penting bagi bisnis perkapalan LSI.

---

## 1. Konteks bisnis

**CV. Lima Samudra Indonesia (LSI)** bergerak di 4 lini:
1. **Ship Building** — fabrikasi hull block, new building
2. **Ship Repair** — scraping, blasting, painting, deck replating, piping, overhaul engine, valve installation, cleaning tank, rekondisi hydraulic winch
3. **General Contractor** — pekerjaan sipil, jetty, carpenter
4. **Trading** — pompa, genset, hydraulic winch, material

**Karakter bisnis yang membentuk desain sistem:**

| Karakteristik | Konsekuensi desain |
|---|---|
| Proyek berbasis lokasi berpindah (galangan mitra: Lamongan, Surabaya, Bangkalan, Batam) | Aplikasi lapangan **wajib offline-first**, web dipakai di kantor |
| Tenaga kerja harian/mandor dengan lembur tidak teratur | Absensi geo-tag + payroll otomatis |
| Pekerjaan tambahan muncul di tengah proyek (temuan korosi, revisi owner) | Modul **Variation Order** + approval blocking |
| Pelanggan adalah galangan & pemilik kapal (B2B, termin pembayaran panjang) | AR aging, kredit limit, reminder otomatis |
| Tender migas/offshore mensyaratkan CSMS & sertifikasi | Modul K3 + matriks sertifikasi + document control |
| Margin tipis (12–25%), biaya material 40–50% | Budget control real-time + kontrol stok & purchasing |

---

## 2. Peta modul & pengguna

```
                        ┌──────────────────────────┐
                        │  DIREKTUR / KOMISARIS    │
                        │  Dashboard, BI, Approval │
                        └────────────┬─────────────┘
                                     │
        ┌────────────────┬───────────┴──────────┬─────────────────┐
        │                │                      │                 │
   ┌────▼────┐     ┌─────▼─────┐         ┌──────▼──────┐   ┌──────▼──────┐
   │ MARKETING│     │  KEUANGAN │         │  OPERASIONAL│   │    HRD      │
   │ CRM,     │     │  ERP, AR/ │         │  Project,   │   │  Karyawan,  │
   │ Forecast │     │  AP, Cash │         │  RAB, K3,   │   │  Payroll,   │
   └──────────┘     └───────────┘         │  Gudang     │   │  Training   │
                                          └──────┬──────┘   └─────────────┘
                                                 │
                              ┌──────────────────┴──────────────────┐
                              │        APLIKASI MOBILE PELAKSANA     │
                              │  PM · Site Manager · Mandor · QC     │
                              │  Lapor harian · Progres · K3 · Absen │
                              └─────────────────────────────────────┘
```

---

## 3. Detail modul & alur kritis

### 3.1 CRM → Project (alur hulu)

```
Lead masuk (referensi/tender/web/pameran)
   ↓  Auto-BOM: sistem menebak kebutuhan material & estimasi biaya
Kualifikasi → Penawaran (Generator Proposal) → Negosiasi
   ↓  Menang
Kontrak & Proyek dibuat → RAB disusun (Generator RAB) → Budget diset
```

**Rasional:** penawaran selama ini dibuat manual di Word/Excel. Generator Proposal + RAB memotong waktu dari **±2 hari → 10 menit**, dan memastikan harga satuan konsisten dengan pengalaman proyek sebelumnya.

### 3.2 Project → Field (alur pelaksanaan)

```
PM menyusun RAB & milestone (bobot %)
   ↓
Site Manager & Mandor menerima pekerjaan di HP
   ↓  Input harian: volume selesai + foto geo-tag + tenaga kerja
Sistem hitung bobot → kurva-S otomatis → progres proyek naik
   ↓
PM verifikasi → progres terverifikasi jadi dasar tagihan termin
```

**Rasional:** laporan lapangan lewat WhatsApp tidak bisa direkap, hilang, dan tidak bisa diaudit. Dengan aplikasi: **satu kali input** → progres, kurva-S, tagihan termin, dan laporan direksi semuanya terisi.

### 3.3 Project → Finance (alur hilir)

```
Progres terverifikasi 60%  →  Invoice Termin II (40%)  →  Pembayaran
                                    ↓
                        Pendapatan diakui, margin dihitung per proyek
                                    ↓
                     Budget Control: CPI/SPI, alert overrun
```

**Rasional:** penyebab utama proyek konstruksi rugi adalah **pekerjaan tambahan tidak tertagih** dan **biaya membengkak tanpa terdeteksi**. Dua modul (VO dan Budget Control) menutup celah itu.

### 3.4 Warehouse → Project

```
Progres pekerjaan → kebutuhan material (dari RAB)
   ↓
Cek stok → jika kurang: PR otomatis (reorder point)
   ↓
Approval berjenjang (nilai menentukan approver) → PO → GR → Stok naik
   ↓
Pemakaian material dicatat per proyek → biaya material akurat
```

### 3.5 HRD → Payroll

```
Absensi (geo-tag + selfie)  ┐
Lembur (approval atasan)    ├→ Payroll run → BPJS + PPh 21 → Slip gaji + file transfer bank
Cuti (saldo otomatis)       ┘
```

---

## 4. Matriks Hak Akses (RBAC)

| Peran | CRM | Project | RAB/Harga | Finance | Payroll | Gudang | K3 | Audit |
|---|---|---|---|---|---|---|---|---|
| Direktur Utama | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ | ✔ |
| General Manager | ✔ | ✔ | ✔ | ✔ | — | ✔ | ✔ | ✔ |
| Kepala Divisi | ✔ | ✔ divisi | ✔ | — | — | ✔ | ✔ | — |
| Project Manager | — | ✔ proyeknya | ✔ | lihat | — | lihat | ✔ | — |
| Site Manager | — | ✔ proyeknya | lihat | — | — | lihat | ✔ | — |
| Mandor | — | ✔ proyeknya (mobile) | lihat item | — | — | request | ✔ | — |
| QC | — | ✔ | lihat | — | — | lihat | ✔ | — |
| Finance | — | lihat | — | ✔ | lihat | ✔ | — | lihat |
| HRD | — | — | — | — | ✔ | — | — | — |
| Auditor (KAP) | lihat | lihat | lihat | lihat | lihat | lihat | lihat | ✔ |

**Aturan approval berdasarkan nilai** (otomatis, tidak bisa diakali):

| Nilai transaksi | Approver |
|---|---|
| < Rp 10 juta | Atasan langsung / Kepala Divisi |
| Rp 10 – 50 juta | Kepala Divisi |
| Rp 50 – 250 juta | General Manager |
| > Rp 250 juta | Direktur Utama |

Eskalasi otomatis jika tidak diputuskan dalam 8 jam kerja.

---

## 5. Kebutuhan non-fungsional

| Aspek | Target |
|---|---|
| **Kinerja** | Halaman < 1,5 s di jaringan 3G; foto dikompres ≤ 300 KB |
| **Offline** | 100% fungsi input lapangan jalan tanpa sinyal; antrean sinkron maks 7 hari |
| **Keamanan** | RLS per baris di database; JWT; audit log permanen; password/OTP via Supabase Auth |
| **Kepatuhan** | Struktur data mendukung audit (immutable log), PPh 21 & BPJS sesuai aturan 2024/2025 |
| **Bahasa** | Seluruh UI Bahasa Indonesia, format Rupiah & tanggal Indonesia |
| **Perangkat** | Web: Chrome/Edge modern. Mobile: Android 8+, layar 5–7 inci, 2 GB RAM |
| **Skalabilitas** | 20 → 200 karyawan, 50 → 500 proyek/tahun tanpa ubah arsitektur |

---

## 6. Roadmap

### Fase 1 — Core Suite ✅ (prototipe selesai)
Dashboard, CRM, Project, RAB, Proposal, ERP dasar, HRD, Payroll, Warehouse, K3.

### Fase 2 — Mobile & AI (sedang berjalan)
PWA lapangan, AI assistant, approval digital, notifikasi WhatsApp.

### Fase 3 — IoT & Sensor (Q1 2026)
- Sensor kelembapan/DFT coating terhubung (mencegah cat gagal akibat kelembapan)
- GPS tracker alat berat & kapal (utilisasi & biaya sewa)
- Dashboard TV di workshop (produktivitas real-time)

### Fase 4 — Vendor & Customer Portal (Q2 2026)
- Supplier input penawaran sendiri, lihat PO & jadwal pembayaran
- Owner/pelanggan login melihat progres proyeknya (kurangi telepon "progres sudah berapa?")
- Digital BA (Berita Acara) dengan tanda tangan elektronik

### Fase 5 — Prediktif (Q3 2026)
- Prediksi biaya akhir proyek (EAC) berbasis pola historis
- Maintenance prediktif alat berat
- Benchmark harga satuan antar proyek (AI menyarankan harga penawaran optimal)
- Deteksi anomali biaya & potensi fraud pengadaan

---

## 7. Ukuran keberhasilan (KPI implementasi)

| KPI | Sebelum | Target setelah 6 bulan |
|---|---|---|
| Waktu penyusunan RAB & proposal | 1–2 hari | < 30 menit |
| Keterlambatan laporan lapangan | 2–3 hari | real-time |
| Waktu penerbitan invoice termin | 7–10 hari setelah progres | 2 hari |
| Proyek dengan margin < 15% | tidak terdeteksi | terdeteksi di bulan ke-1 |
| Selisih stock opname | 3–5% | < 1% |
| Sertifikat kedaluwarsa saat tender | pernah terjadi | 0 (alert 120 hari) |
| Waktu proses payroll | 2 hari kerja | 2 jam |

---

## 8. Risiko implementasi & mitigasi

| Risiko | Dampak | Mitigasi |
|---|---|---|
| Mandor gagap teknologi | Data lapangan tidak masuk | UI 3-tap, pelatihan 1 hari, mode offline, tombol besar, bahasa Indonesia |
| Sinyal lemah di galangan | Laporan terlambat | Offline-first + antrean sinkron + konfirmasi visual status kirim |
| Data historis tidak lengkap | AI & BI kurang akurat | Mulai dari modul yang datanya sudah ada (proyek & pelanggan), bukan payroll |
| Penolakan staf (takut diawasi) | Sabotase halus | Sosialisasi: sistem mengurangi pekerjaan administratif mereka, bukan menambah |
| Data gaji sensitif | Kebocoran | RLS payroll khusus direktur & HRD; slip gaji individual |
| Ketergantungan vendor | Sulit dikembangkan | Stack standar (PostgreSQL, JS) — bisa diambil alih developer mana pun |
