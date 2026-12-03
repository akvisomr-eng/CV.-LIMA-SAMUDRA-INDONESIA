/* ============================================================
   LSI ENTERPRISE — Data Layer (demo seed)
   CV. LIMA SAMUDRA INDONESIA
   ============================================================ */

const COMPANY = {
  name: "CV. LIMA SAMUDRA INDONESIA",
  short: "LSI",
  tagline: "Ship Building · Ship Repair · General Contractor · Trading",
  address: "Jl. Kapuas No. 14, Kel. Tlebengan, Kec. Sragen Tengah, Kab. Sragen, Jawa Tengah",
  phone: "0821-4056-9669",
  email: "limassamudera_i@gmail.com",
  nib: "9120303940664",
  npwp: "3314 1019 0976 0008",
  notaris: "NATALIA AMBAR KRISTIANI, SH.M.Kn.",
  komisaris: "SRI WIJANARTI",
  direktur: "PURWANTO",
  gm: "KHRESNA",
  bank: "Bank Mandiri · 139-00-1234567-8 · a.n. CV. Lima Samudra Indonesia"
};

const rupiah = (n, short) => {
  if (n === null || n === undefined || isNaN(n)) return "Rp 0";
  const neg = n < 0;
  n = Math.abs(n);
  let s;
  if (short) {
    const f = (v, d) => v.toFixed(d).replace(".", ",").replace(/,0$/, "");
    if (n >= 1e12) s = f(n / 1e12, 2) + " T";
    else if (n >= 1e9) s = f(n / 1e9, 2) + " M";
    else if (n >= 1e7) s = f(n / 1e6, 0) + " Jt";
    else if (n >= 1e6) s = f(n / 1e6, 2) + " Jt";
    else if (n >= 1e3) s = f(n / 1e3, 0) + " rb";
    else s = Math.round(n).toLocaleString("id-ID");
  } else s = Math.round(n).toLocaleString("id-ID");
  return (neg ? "-Rp " : "Rp ") + s;
};

const num = (n, d = 0) => Number(n || 0).toLocaleString("id-ID", { minimumFractionDigits: d, maximumFractionDigits: d });
const pct = (n, d = 1) => (n === null || n === undefined ? "—" : Number(n).toFixed(d).replace(".", ",") + "%");

const today = new Date();
const yesterday = new Date(Date.now() - 864e5);
const nextMonth = new Date(Date.now() + 30 * 864e5);
const iso = d => d.toISOString().slice(0, 10);
const fmtDate = d => {
  const dt = new Date(d);
  if (isNaN(dt)) return d;
  return dt.toLocaleDateString("id-ID", { day: "2-digit", month: "short", year: "numeric" });
};

/* ---------------- DIVISI & KARYAWAN ---------------- */
const DIVISIONS = [
  { id: "DIR", name: "Direksi", color: "#0f766e" },
  { id: "ADM", name: "Administrasi & Keuangan", color: "#7c3aed" },
  { id: "PUR", name: "Purchasing / Pengadaan", color: "#ea580c" },
  { id: "PRD", name: "Produksi & Workshop", color: "#2563eb" },
  { id: "QC", name: "Quality Control", color: "#0891b2" },
  { id: "ENG", name: "Engineering", color: "#db2777" },
  { id: "OPS", name: "Operation / Site", color: "#16a34a" },
  { id: "TRD", name: "Trading & Marketing", color: "#ca8a04" }
];

const EMPLOYEES = [
  { id: "E001", nip: "LSI-001", name: "Purwanto", pos: "Direktur Utama", div: "DIR", grade: "General Manager", status: "Aktif", joined: "2012-03-01", base: 35000000, tunj: 8500000, bpjs: "BPJS Kesehatan + Ketenagakerjaan", email: "purwanto@limasamudra.co.id", phone: "0821-4056-9669", site: null, photo: "WA", pkm: "Darat", contract: "PKWTT" },
  { id: "E002", nip: "LSI-002", name: "Khresna", pos: "General Manager", div: "DIR", grade: "Manager", status: "Aktif", joined: "2014-06-15", base: 28000000, tunj: 6000000, bpjs: "BPJS Kesehatan + Ketenagakerjaan", email: "khresna@limasamudra.co.id", phone: "0812-2211-3344", site: "GALANGAN KM-01", pkm: "Darat", contract: "PKWTT" },
  { id: "E003", nip: "LSI-003", name: "Fajar Nugroho", pos: "Kepala Administrasi & Keuangan", div: "ADM", grade: "Manager", status: "Aktif", joined: "2015-02-01", base: 14500000, tunj: 3500000, bpjs: "BPJS Kesehatan + Ketenagakerjaan", email: "fajar@limasamudra.co.id", phone: "0857-3322-1100", site: null, pkm: "Darat" },
  { id: "E004", nip: "LSI-004", name: "Wahyu Saputra", pos: "Kepala Purchasing", div: "PUR", grade: "Supervisor", status: "Aktif", joined: "2016-08-10", base: 11000000, tunj: 2500000, bpjs: "BPJS Kesehatan + Ketenagakerjaan", email: "wahyu@limasamudra.co.id", phone: "0813-9988-7766", site: null, pkm: "Darat" },
  { id: "E005", nip: "LSI-005", name: "Sopandi", pos: "Kepala Produksi / Workshop", div: "PRD", grade: "Supervisor", status: "Aktif", joined: "2013-11-20", base: 12500000, tunj: 3000000, bpjs: "BPJS Kesehatan + Ketenagakerjaan", email: "sopandi@limasamudra.co.id", phone: "0822-4455-6677", site: "WORKSHOP SRAGEN", pkm: "Darat" },
  { id: "E006", nip: "LSI-006", name: "Adimintrasi QC", pos: "Quality Control Officer", div: "QC", grade: "Staff", status: "Aktif", joined: "2018-04-02", base: 8500000, tunj: 1500000, bpjs: "BPJS Kesehatan + Ketenagakerjaan", email: "qc@limasamudra.co.id", phone: "0895-1122-3344", site: "WORKSHOP SRAGEN", pkm: "Darat" },
  { id: "E007", nip: "LSI-007", name: "Rizky Pratama", pos: "Marine Engineer", div: "ENG", grade: "Staff", status: "Aktif", joined: "2019-09-01", base: 9500000, tunj: 2200000, bpjs: "BPJS Kesehatan + Ketenagakerjaan", email: "rizky@limasamudra.co.id", phone: "0812-7788-9900", site: "GALANGAN KM-01", pkm: "Laut", contract: "PKWTT" },
  { id: "E008", nip: "LSI-008", name: "Hendra Wijaya", pos: "Project Manager", div: "OPS", grade: "Manager", status: "Aktif", joined: "2017-01-16", base: 16000000, tunj: 4000000, bpjs: "BPJS Kesehatan + Ketenagakerjaan", email: "hendra@limasamudra.co.id", phone: "0856-2233-4455", site: "DOCK LAMONGAN", pkm: "Laut", contract: "PKWTT" },
  { id: "E009", nip: "LSI-009", name: "Bambang Sujarwo", pos: "Site Manager", div: "OPS", grade: "Supervisor", status: "Aktif", joined: "2018-07-09", base: 12000000, tunj: 2800000, bpjs: "BPJS Kesehatan + Ketenagakerjaan", email: "bambang@limasamudra.co.id", phone: "0899-3344-5566", site: "DOCK LAMONGAN", pkm: "Laut" },
  { id: "E010", nip: "LSI-010", name: "Sutrisno", pos: "Mandor Blasting & Painting", div: "PRD", grade: "Mandor", status: "Aktif", joined: "2019-03-11", base: 6500000, tunj: 1200000, bpjs: "BPJS Kesehatan + Ketenagakerjaan", email: "-", phone: "0812-1010-2020", site: "DOCK LAMONGAN", pkm: "Laut" },
  { id: "E011", nip: "LSI-011", name: "Joko Susilo", pos: "Mandor Piping & Replating", div: "PRD", grade: "Mandor", status: "Aktif", joined: "2020-05-04", base: 6500000, tunj: 1200000, bpjs: "BPJS Kesehatan + Ketenagakerjaan", email: "-", phone: "0821-3030-4040", site: "SURABAYA (TJP)", pkm: "Laut" },
  { id: "E012", nip: "LSI-012", name: "Siti Aminah", pos: "Staf HRD & Payroll", div: "ADM", grade: "Staff", status: "Aktif", joined: "2021-02-14", base: 7500000, tunj: 1200000, bpjs: "BPJS Kesehatan + Ketenagakerjaan", email: "hrd@limasamudra.co.id", phone: "0857-9090-1010", site: null, pkm: "Darat" },
  { id: "E013", nip: "LSI-013", name: "Dedi Kurniawan", pos: "Welder 6G (Las Kapal)", div: "PRD", grade: "Harian", status: "Aktif", joined: "2022-06-01", base: 5200000, tunj: 800000, bpjs: "BPJS Ketenagakerjaan", email: "-", phone: "0822-1212-3434", site: "SURABAYA (TJP)", pkm: "Laut", contract: "PKWT" },
  { id: "E014", nip: "LSI-014", name: "Agus Setiawan", pos: "Fitter / Plate Worker", div: "PRD", grade: "Harian", status: "Aktif", joined: "2022-09-12", base: 5000000, tunj: 700000, bpjs: "BPJS Ketenagakerjaan", email: "-", phone: "0813-5656-7878", site: "DOCK LAMONGAN", pkm: "Laut", contract: "PKWT" },
  { id: "E015", nip: "LSI-015", name: "Yusuf Maulana", pos: "Painter / Coating Specialist", div: "PRD", grade: "Harian", status: "Aktif", joined: "2023-01-09", base: 5000000, tunj: 700000, bpjs: "BPJS Ketenagakerjaan", email: "-", phone: "0895-3434-5656", site: "GALANGAN KM-01", pkm: "Laut", contract: "PKWT" },
  { id: "E016", nip: "LSI-016", name: "Rudi Hartono", pos: "Staff Marketing & Trading", div: "TRD", grade: "Staff", status: "Aktif", joined: "2023-03-20", base: 7800000, tunj: 2500000, bpjs: "BPJS Kesehatan + Ketenagakerjaan", email: "marketing@limasamudra.co.id", phone: "0812-6767-8989", site: null, pkm: "Darat" },
  { id: "E017", nip: "LSI-017", name: "Teguh Prasetyo", pos: "Drafter / Estimator", div: "ENG", grade: "Staff", status: "Aktif", joined: "2022-11-07", base: 8200000, tunj: 1500000, bpjs: "BPJS Kesehatan + Ketenagakerjaan", email: "estimator@limasamudra.co.id", phone: "0856-7878-9090", site: null, pkm: "Darat" },
  { id: "E018", nip: "LSI-018", name: "Ahmad Fauzi", pos: "Safety Officer (K3)", div: "OPS", grade: "Staff", status: "Aktif", joined: "2023-08-01", base: 8000000, tunj: 1600000, bpjs: "BPJS Kesehatan + Ketenagakerjaan", email: "k3@limasamudra.co.id", phone: "0899-1212-3232", site: "DOCK LAMONGAN", pkm: "Laut" },
  { id: "E019", nip: "LSI-019", name: "Wahid Hidayat", pos: "Logistik & Gudang", div: "PUR", grade: "Staff", status: "Aktif", joined: "2021-10-18", base: 7200000, tunj: 1000000, bpjs: "BPJS Kesehatan + Ketenagakerjaan", email: "gudang@limasamudra.co.id", phone: "0821-4545-6767", site: "WORKSHOP SRAGEN", pkm: "Darat" },
  { id: "E020", nip: "LSI-020", name: "Slamet Riyadi", pos: "Driver / Logistik", div: "PUR", grade: "Harian", status: "Cuti", joined: "2021-01-05", base: 4800000, tunj: 600000, bpjs: "BPJS Ketenagakerjaan", email: "-", phone: "0813-8989-0101", site: "WORKSHOP SRAGEN", pkm: "Darat", contract: "PKWT" }
];

/* ---------------- CUSTOMER / CRM ---------------- */
const CUSTOMERS = [
  { id: "C001", code: "CUS-0001", name: "PT. Dock Pantai Lamongan", type: "Shipyard", city: "Lamongan", pic: "Ir. Bagus Setiadi", phone: "0322-321-456", email: "procurement@dockpantai.co.id", npwp: "01.234.567.8-601.000", credit: "NET 30", limit: 2500000000, since: "2016-04-11", segment: "Key Account", rating: 5, outstanding: 412000000, lastOrder: "2026-11-18", owner: "E016" },
  { id: "C002", code: "CUS-0002", name: "PT. Dumas Tanjung Perak Shipyard", type: "Shipyard", city: "Surabaya", pic: "Andi Kusuma", phone: "031-329-8877", email: "purchasing@dumastps.co.id", npwp: "02.345.678.9-602.000", credit: "NET 45", limit: 4000000000, since: "2017-02-20", segment: "Key Account", rating: 5, outstanding: 890500000, lastOrder: "2026-11-28", owner: "E016" },
  { id: "C003", code: "CUS-0003", name: "PT. Adiluhung Saranasegara Indonesia", type: "Shipyard", city: "Bangkalan", pic: "Hadi Purnomo", phone: "031-891-2233", email: "project@adiluhung.co.id", npwp: "03.456.789.0-603.000", credit: "NET 30", limit: 1800000000, since: "2018-07-02", segment: "Key Account", rating: 4, outstanding: 268000000, lastOrder: "2026-10-30", owner: "E016" },
  { id: "C004", code: "CUS-0004", name: "PT. Dok Bahari Nusantara", type: "Shipyard", city: "Jakarta", pic: "Rina Wulandari", phone: "021-4390-1122", email: "finance@dokbahari.co.id", npwp: "04.567.890.1-604.000", credit: "NET 30", limit: 1500000000, since: "2019-01-15", segment: "Growth", rating: 4, outstanding: 96000000, lastOrder: "2026-11-05", owner: "E016" },
  { id: "C005", code: "CUS-0005", name: "PT. Pelayaran Salam Bahagia", type: "Shipping", city: "Surabaya", pic: "Capt. Yohanes", phone: "031-748-5566", email: "fleet@salmbahagia.co.id", npwp: "05.678.901.2-605.000", credit: "NET 14", limit: 900000000, since: "2020-03-09", segment: "Growth", rating: 4, outstanding: 154000000, lastOrder: "2026-11-22", owner: "E016" },
  { id: "C006", code: "CUS-0006", name: "PT. Mitra Samudra Sejati", type: "Trading", city: "Gresik", pic: "Dewi Kartika", phone: "031-3977-889", email: "dewi@mitrasamudra.co.id", npwp: "06.789.012.3-606.000", credit: "COD", limit: 350000000, since: "2021-06-14", segment: "Transactional", rating: 3, outstanding: 24500000, lastOrder: "2026-09-12", owner: "E016" },
  { id: "C007", code: "CUS-0007", name: "PT. Triton Global Maritim", type: "Offshore", city: "Jakarta", pic: "Bayu Anggara", phone: "021-2955-3344", email: "bayu@tritonglobal.co.id", npwp: "07.890.123.4-607.000", credit: "NET 45", limit: 3000000000, since: "2019-11-25", segment: "Key Account", rating: 5, outstanding: 1150000000, lastOrder: "2026-11-30", owner: "E016" },
  { id: "C008", code: "CUS-0008", name: "PT. Rig Tender Indonesia", type: "Offshore", city: "Balikpapan", pic: "Firman Syah", phone: "0542-88-7788", email: "firman@rigtender.co.id", npwp: "08.901.234.5-608.000", credit: "NET 30", limit: 1200000000, since: "2020-08-19", segment: "Growth", rating: 4, outstanding: 320000000, lastOrder: "2026-11-11", owner: "E016" },
  { id: "C009", code: "CUS-0009", name: "PT. Salam Pasific Offshore", type: "Offshore", city: "Surabaya", pic: "Nur Hasanah", phone: "031-5566-7788", email: "nur@salamoffshore.co.id", npwp: "09.012.345.6-609.000", credit: "NET 30", limit: 1000000000, since: "2021-02-08", segment: "Growth", rating: 4, outstanding: 78000000, lastOrder: "2026-10-08", owner: "E016" },
  { id: "C010", code: "CUS-0010", name: "PT. Jaya Active Offshore", type: "Offshore", city: "Batam", pic: "Steven Tan", phone: "0778-44-5566", email: "steven@jayaactive.co.id", npwp: "10.123.456.7-610.000", credit: "NET 45", limit: 2200000000, since: "2022-01-17", segment: "Growth", rating: 4, outstanding: 540000000, lastOrder: "2026-11-26", owner: "E016" },
  { id: "C011", code: "CUS-0011", name: "PT. Artha Graha Samudra", type: "Shipping", city: "Semarang", pic: "Lestari Puji", phone: "024-355-9988", email: "ops@arthagraha.co.id", npwp: "11.234.567.8-611.000", credit: "NET 30", limit: 800000000, since: "2022-05-30", segment: "Transactional", rating: 3, outstanding: 42000000, lastOrder: "2026-08-21", owner: "E016" },
  { id: "C012", code: "CUS-0012", name: "PT. Rejeki Sentosa Shipping", type: "Shipping", city: "Surabaya", pic: "Hendra Gunawan", phone: "031-8833-2211", email: "hendra@rejekisentosa.co.id", npwp: "12.345.678.9-612.000", credit: "NET 14", limit: 600000000, since: "2023-03-06", segment: "Transactional", rating: 3, outstanding: 115000000, lastOrder: "2026-11-14", owner: "E016" },
  { id: "C013", code: "CUS-0013", name: "PT. Maritim Bahari Sejahtera", type: "Shipping", city: "Makassar", pic: "Rahmat Hidayat", phone: "0411-36-7788", email: "rahmat@maritimbahari.co.id", npwp: "13.456.789.0-613.000", credit: "NET 30", limit: 950000000, since: "2023-09-12", segment: "Growth", rating: 4, outstanding: 205000000, lastOrder: "2026-11-19", owner: "E016" },
  { id: "C014", code: "CUS-0014", name: "Koperasi Nelayan Sragen Mina", type: "Others", city: "Sragen", pic: "Sukarmi", phone: "0852-6677-8899", email: "-", npwp: "-", credit: "COD", limit: 150000000, since: "2024-02-11", segment: "Transactional", rating: 3, outstanding: 0, lastOrder: "2026-07-04", owner: "E016" },
  { id: "C015", code: "CUS-0015", name: "PT. Bahtera Nusantara Logistik", type: "Shipping", city: "Cilacap", pic: "Anisa Putri", phone: "0282-55-6677", email: "anisa@bahtera.co.id", npwp: "15.678.901.2-615.000", credit: "NET 30", limit: 700000000, since: "2024-06-20", segment: "Growth", rating: 4, outstanding: 63000000, lastOrder: "2026-10-27", owner: "E016" }
];

const LEADS = [
  { id: "L001", code: "OPP-2512-01", company: "PT. Samudra Line Indonesia", pic: "Capt. Aditya", value: 2450000000, stage: "Negosiasi", prob: 70, source: "Referensi", service: "Docking Repair KM Samudra Line 3", owner: "E016", next: "2026-12-08", note: "Docking 21 hari. Minta harga include blasting SA 2.5 + 3x coating." },
  { id: "L002", code: "OPP-2512-02", company: "PT. Bahari Jaya Mandiri", pic: "Ibu Marlina", value: 780000000, stage: "Penawaran", prob: 45, source: "Tender", service: "Overhaul Auxiliary Engine 2 unit", owner: "E016", next: "2026-12-11", note: "Tender diundang. Butuh spek teknis + jadwal overhaul 14 hari." },
  { id: "L003", code: "OPP-2512-03", company: "PT. Offshore Karya Prima", pic: "Pak Denny", value: 5200000000, stage: "Kualifikasi", prob: 30, source: "Tender", service: "Fabrikasi & Instalasi Piping Modul Deck", owner: "E002", next: "2026-12-15", note: "Wajib CSMS + ISO 45001. Perlu dokumen K3 lengkap." },
  { id: "L004", code: "OPP-2512-04", company: "PT. Galangan Kapal Riau", pic: "Pak Yusrizal", value: 1250000000, stage: "Proposal", prob: 55, source: "Web", service: "New Building Hull Block Coating", owner: "E016", next: "2026-12-09", note: "Butuh jadwal blasting bertahap 4 blok." },
  { id: "L005", code: "OPP-2512-05", company: "PT. Tambang Laut Sejahtera", pic: "Ibu Rini", value: 340000000, stage: "Lead Baru", prob: 15, source: "Pameran", service: "Reparasi Ponton & Deck Replating", owner: "E016", next: "2026-12-18", note: "Baru kenal di pameran maritim Surabaya." },
  { id: "L006", code: "OPP-2512-06", company: "PT. Energi Bahari Nusantara", pic: "Pak Fajar", value: 890000000, stage: "Negosiasi", prob: 65, source: "Referensi", service: "Cleaning Tank + Valve Installation 12 pcs", owner: "E002", next: "2026-12-06", note: "Negosiasi harga; kompetitor tawarkan 12% lebih rendah." },
  { id: "L007", code: "OPP-2512-07", company: "PT. Nusa Bahari Trans", pic: "Pak Wisnu", value: 165000000, stage: "Penawaran", prob: 40, source: "Instagram", service: "Pembuatan Gangway & Railing Stainless", owner: "E016", next: "2026-12-13", note: "Butuh sample material SS 316." },
  { id: "L008", code: "OPP-2512-08", company: "PT. Karya Samudera Abadi", pic: "Ibu Tuti", value: 4100000000, stage: "Kualifikasi", prob: 25, source: "Tender", service: "General Contractor — Jetty Repair 120 m", owner: "E002", next: "2026-12-20", note: "Butuh SBU Konstruksi + pengalaman jetty." }
];

const PIPELINE_STAGES = ["Lead Baru", "Kualifikasi", "Penawaran", "Negosiasi", "Menang", "Kalah"];

const ACTIVITIES = [
  { id: "A1", type: "Site Visit", subject: "Survey docking KM Samudra Line 3", customer: "C001", who: "E016", date: "2026-12-01", status: "Selesai", note: "Ditemukan 34 titik korosi > 3 mm. Rekomendasi replating 12 plate." },
  { id: "A2", type: "Meeting", subject: "Presentasi teknis overhaul AE", customer: "C002", who: "E008", date: "2026-12-02", status: "Selesai", note: "Disetujui lanjut ke RAB." },
  { id: "A3", type: "Call", subject: "Follow up penawaran valve", customer: "C007", who: "E016", date: "2026-12-03", status: "Terjadwal", note: "Konfirmasi PO minggu ini." },
  { id: "A4", type: "Tender", subject: "Pemasukan dokumen CSMS", customer: "C010", who: "E018", date: "2026-12-05", status: "Terjadwal", note: "Perlu update sertifikat K3." },
  { id: "A5", type: "Complaint", subject: "Klaim coating blister area bottom", customer: "C004", who: "E006", date: "2026-11-27", status: "Open", note: "Investigasi kelembapan saat aplikasi." }
];

/* ---------------- PROJECTS ---------------- */
const PROJECTS = [
  {
    id: "P001", code: "PRJ-2026-041", name: "Docking Repair KM. Samudra Line 3", customer: "C001", type: "Ship Repair",
    contract: 3850000000, budget: 2980000000, spent: 2145000000, progress: 68, status: "Berjalan",
    start: "2026-10-06", end: "2026-12-20", pm: "E008", sm: "E009", mandor: "E010", location: "Dock Pantai Lamongan",
    scope: ["Scraping & Blasting SA 2.5", "Painting 3x Coating", "Deck Replating 12 plate", "Overhaul Auxiliary Engine", "Valve Installation 18 pcs"],
    milestones: [
      { name: "Mobilisasi & Dokumen", due: "2026-10-06", done: true, weight: 5 },
      { name: "Blasting 100%", due: "2026-10-24", done: true, weight: 20 },
      { name: "Coating 1st & 2nd Layer", due: "2026-11-08", done: true, weight: 20 },
      { name: "Replating Selesai", due: "2026-11-25", done: true, weight: 25 },
      { name: "Overhaul AE", due: "2026-12-05", done: false, weight: 15 },
      { name: "Sea Trial & Handover", due: "2026-12-20", done: false, weight: 15 }
    ],
    issues: [
      { id: "I1", title: "Cuaca hujan 3 hari — blasting terhenti", sev: "Medium", status: "Selesai", date: "2026-10-19" },
      { id: "I2", title: "Keterlambatan supply plate 10mm (PO-0891)", sev: "High", status: "Terbuka", date: "2026-11-27" },
      { id: "I3", title: "Akses scaffold area bottom terbatas", sev: "Low", status: "Terbuka", date: "2026-11-30" }
    ],
    rab: "RAB-041", sCurve: [2, 8, 18, 28, 38, 47, 58, 68]
  },
  {
    id: "P002", code: "PRJ-2026-042", name: "Overhaul Engine & Valve Installation KM. Dumas 12", customer: "C002", type: "Ship Repair",
    contract: 2450000000, budget: 1780000000, spent: 1690000000, progress: 92, status: "Berjalan",
    start: "2026-09-15", end: "2026-12-10", pm: "E008", sm: "E009", mandor: "E011", location: "Dumas Tanjung Perak, Surabaya",
    scope: ["Overhaul Main Engine", "Overhaul Pompa Bintang 2 unit", "Valve Installation", "Piping Repair"],
    milestones: [
      { name: "Disassembly ME", due: "2026-09-28", done: true, weight: 20 },
      { name: "Overhaul Pompa Bintang", due: "2026-10-20", done: true, weight: 25 },
      { name: "Piping Repair", due: "2026-11-10", done: true, weight: 20 },
      { name: "Re-assembly & Alignment", due: "2026-11-28", done: true, weight: 20 },
      { name: "Commissioning & Handover", due: "2026-12-10", done: false, weight: 15 }
    ],
    issues: [{ id: "I4", title: "Spare part bearing ship delay 5 hari", sev: "Medium", status: "Selesai", date: "2026-10-14" }],
    rab: "RAB-042", sCurve: [5, 15, 30, 45, 60, 72, 85, 92]
  },
  {
    id: "P003", code: "PRJ-2026-043", name: "Fabrikasi Hull Block & Coating TB. Adiluhung 07", customer: "C003", type: "New Building",
    contract: 6250000000, budget: 5350000000, spent: 1470000000, progress: 28, status: "Berjalan",
    start: "2026-11-03", end: "2026-04-15", pm: "E008", sm: "E005", mandor: "E014", location: "Adiluhung, Bangkalan",
    scope: ["Fabrikasi 4 Hull Block", "Blasting & Coating", "Fitting & Welding 6G", "NDT Test 100%"],
    issues: [{ id: "I5", title: "Gambar revisi blocking dari owner", sev: "Medium", status: "Terbuka", date: "2026-11-29" }],
    milestones: [
      { name: "Engineering & Cutting Plan", due: "2026-11-15", done: true, weight: 10 },
      { name: "Fabrikasi Block 1-2", due: "2026-12-20", done: false, weight: 30 },
      { name: "Fabrikasi Block 3-4", due: "2026-02-10", done: false, weight: 30 },
      { name: "Coating & Finishing", due: "2026-03-25", done: false, weight: 20 },
      { name: "Handover", due: "2026-04-15", done: false, weight: 10 }
    ],
    rab: "RAB-043", sCurve: [3, 8, 15, 22, 28]
  },
  {
    id: "P004", code: "PRJ-2026-044", name: "Cleaning Tank & Hydraulic Winch Rekondisi KM. Triton 5", customer: "C007", type: "Ship Repair",
    contract: 1780000000, budget: 1290000000, spent: 1295000000, progress: 100, status: "Selesai",
    start: "2026-07-08", end: "2026-09-02", pm: "E008", sm: "E009", mandor: "E011", location: "Tanjung Perak, Surabaya",
    scope: ["Cleaning Tank 6 kompartemen", "Rekondisi + Coupling Hydraulic Winch", "Safety Inspection"],
    milestones: [
      { name: "Cleaning Tank", due: "2026-08-01", done: true, weight: 40 },
      { name: "Rekondisi Winch", due: "2026-08-20", done: true, weight: 40 },
      { name: "Handover + BA", due: "2026-09-02", done: true, weight: 20 }
    ],
    issues: [{ id: "I6", title: "Lumpur tank lebih tebal dari estimasi", sev: "Medium", status: "Selesai", date: "2026-07-22" }],
    rab: "RAB-044", sCurve: [20, 55, 80, 95, 100]
  },
  {
    id: "P005", code: "PRJ-2026-045", name: "Jetty Repair 120 m — Karya Samudera Abadi", customer: "C008", type: "General Contractor",
    contract: 4100000000, budget: 3450000000, spent: 0, progress: 0, status: "Tender",
    start: "2026-01-10", end: "2026-06-30", pm: "E008", sm: "E009", mandor: "-", location: "Balikpapan",
    scope: ["Bongkar deck beton 120 m", "Pile repair 24 titik", "Casting deck baru", "Bollard & fender 12 unit"],
    milestones: [], issues: [], rab: "RAB-045", sCurve: []
  },
  {
    id: "P006", code: "PRJ-2026-046", name: "Overhaul Pompa Bintang & Piping KM. Bahtera 9", customer: "C015", type: "Ship Repair",
    contract: 890000000, budget: 640000000, spent: 380000000, progress: 45, status: "Berjalan",
    start: "2026-11-10", end: "2026-01-15", pm: "E008", sm: "E005", mandor: "E013", location: "Cilacap",
    scope: ["Overhaul Pompa Bintang 1 unit", "Piping Repair 24 m", "Valve Installation 6 pcs"],
    milestones: [
      { name: "Disassembly", due: "2026-11-20", done: true, weight: 20 },
      { name: "Machining & Rekondisi", due: "2026-12-15", done: false, weight: 40 },
      { name: "Instalasi & Test", due: "2026-01-05", done: false, weight: 30 },
      { name: "Handover", due: "2026-01-15", done: false, weight: 10 }
    ],
    issues: [], rab: "RAB-046", sCurve: [5, 18, 30, 38, 45]
  },
  {
    id: "P007", code: "PRJ-2026-047", name: "New Building Hull Block Coating — Galangan Riau", customer: "C010", type: "New Building",
    contract: 1250000000, budget: 980000000, spent: 0, progress: 0, status: "Penawaran",
    start: "2026-01-05", end: "2026-03-30", pm: "E008", sm: "E005", mandor: "-", location: "Batam",
    scope: ["Blasting SA 2.5", "Coating Epoxy 3 layer", "NDFT Check"],
    milestones: [], issues: [], rab: "RAB-047", sCurve: []
  }
];

/* ---------------- RAB / BQ ---------------- */
const RAB_TEMPLATE_ITEMS = [
  { group: "A. PEKERJAAN PERSIAPAN", code: "A.01", desc: "Mobilisasi & demobilisasi tenaga kerja + alat", unit: "ls", vol: 1, price: 38500000, coef: { material: 0.15, upah: 0.75, alat: 0.10 } },
  { group: "A. PEKERJAAN PERSIAPAN", code: "A.02", desc: "Pembersihan area & docking/blok kayu", unit: "ls", vol: 1, price: 22000000, coef: { material: 0.35, upah: 0.55, alat: 0.10 } },
  { group: "A. PEKERJAAN PERSIAPAN", code: "A.03", desc: "Scaffolding & safety platform", unit: "m2", vol: 420, price: 85000, coef: { material: 0.55, upah: 0.40, alat: 0.05 } },
  { group: "B. PEKERJAAN BLASTING & PAINTING", code: "B.01", desc: "Scraping + Blasting SA 2.5 (hull & bottom)", unit: "m2", vol: 1850, price: 65000, coef: { material: 0.28, upah: 0.52, alat: 0.20 } },
  { group: "B. PEKERJAAN BLASTING & PAINTING", code: "B.02", desc: "Coating Epoxy Primer 75 µm (1 layer)", unit: "m2", vol: 1850, price: 42000, coef: { material: 0.60, upah: 0.35, alat: 0.05 } },
  { group: "B. PEKERJAAN BLASTING & PAINTING", code: "B.03", desc: "Anti Fouling Paint 2 layer", unit: "m2", vol: 1850, price: 58000, coef: { material: 0.62, upah: 0.34, alat: 0.04 } },
  { group: "B. PEKERJAAN BLASTING & PAINTING", code: "B.04", desc: "NDFT / DFT Check & laporan QC", unit: "ls", vol: 1, price: 18500000, coef: { material: 0.10, upah: 0.80, alat: 0.10 } },
  { group: "C. PEKERJAAN REPLATING & PIPING", code: "C.01", desc: "Deck Replating 10 mm (potong, fit, las)", unit: "m2", vol: 84, price: 1250000, coef: { material: 0.58, upah: 0.32, alat: 0.10 } },
  { group: "C. PEKERJAAN REPLATING & PIPING", code: "C.02", desc: "Piping Repair STPG 370 ø 4 inch", unit: "m", vol: 68, price: 685000, coef: { material: 0.62, upah: 0.30, alat: 0.08 } },
  { group: "C. PEKERJAAN REPLATING & PIPING", code: "C.03", desc: "Valve Installation (Gate/Globe) 2-4 inch", unit: "pcs", vol: 18, price: 2850000, coef: { material: 0.70, upah: 0.25, alat: 0.05 } },
  { group: "C. PEKERJAAN REPLATING & PIPING", code: "C.04", desc: "NDT Test (UT + PT) 100%", unit: "titik", vol: 120, price: 145000, coef: { material: 0.08, upah: 0.32, alat: 0.60 } },
  { group: "D. PEKERJAAN OVERHAUL MESIN", code: "D.01", desc: "Overhaul Auxiliary Engine (disassembly s/d test)", unit: "unit", vol: 1, price: 285000000, coef: { material: 0.52, upah: 0.30, alat: 0.18 } },
  { group: "D. PEKERJAAN OVERHAUL MESIN", code: "D.02", desc: "Overhaul Pompa Bintang (Impeller + casing)", unit: "unit", vol: 2, price: 68000000, coef: { material: 0.48, upah: 0.32, alat: 0.20 } },
  { group: "D. PEKERJAAN OVERHAUL MESIN", code: "D.01", desc: "Rekondisi + Coupling Hydraulic Winch", unit: "unit", vol: 1, price: 42000000, coef: { material: 0.45, upah: 0.35, alat: 0.20 } },
  { group: "E. PEKERJAAN LAIN-LAIN", code: "E.01", desc: "Cleaning Tank (6 kompartemen)", unit: "ls", vol: 1, price: 32000000, coef: { material: 0.12, upah: 0.78, alat: 0.10 } },
  { group: "E. PEKERJAAN LAIN-LAIN", code: "E.02", desc: "Pekerjaan Civil & Carpenter (perbaikan ruang akomodasi)", unit: "ls", vol: 1, price: 68000000, coef: { material: 0.55, upah: 0.42, alat: 0.03 } },
  { group: "E. PEKERJAAN LAIN-LAIN", code: "E.03", desc: "Dokumentasi, foto progres & report harian", unit: "ls", vol: 1, price: 8500000, coef: { material: 0.10, upah: 0.85, alat: 0.05 } }
];

const PROPOSAL_TEMPLATE = {
  id: "TPL-SHIPSVC",
  name: "Template Penawaran Jasa Perkapalan",
  sections: [
    "Latar Belakang & Salinan Surat Permintaan Penawaran",
    "Ruang Lingkup Pekerjaan (Scope of Work)",
    "Metode Kerja & Urutan Pelaksanaan",
    "Spesifikasi Material & Standar Mutu (SPT/SPE)",
    "Jadwal Pelaksanaan (Bar Chart)",
    "Rencana Tenaga Kerja & Peralatan",
    "Aspek K3 & Lingkungan (CSMS)",
    "Syarat & Ketentuan Pembayaran",
    "Lampiran: RAB / Bill of Quantity",
    "Lampiran: Legalitas & Pengalaman Perusahaan"
  ]
};

/* ---------------- INVENTORY / WAREHOUSE ---------------- */
const WAREHOUSES = [
  { id: "W1", name: "Gudang Workshop Sragen", loc: "Jl. Kapuas No. 14, Sragen", type: "Utama", value: 1850000000, items: 428 },
  { id: "W2", name: "Gudang Site Lamongan", loc: "Dock Pantai Lamongan", type: "Site", value: 740000000, items: 156 },
  { id: "W3", name: "Gudang Site Surabaya", loc: "Dumas Tanjung Perak", type: "Site", value: 512000000, items: 98 },
  { id: "W4", name: "Gudang Trading", loc: "Ruko Sragen (Showroom)", type: "Trading", value: 325000000, items: 74 }
];

const MATERIALS = [
  { id: "M001", sku: "PLT-SP-10", name: "Steel Plate SPHC 10 mm (1.2 x 2.4 m)", cat: "Plate & Steel", unit: "Lembar", stock: 42, min: 30, max: 150, price: 2450000, wh: "W1", lead: 7, sup: "S001", abc: "A" },
  { id: "M002", sku: "PLT-SP-12", name: "Steel Plate SPHC 12 mm (1.2 x 2.4 m)", cat: "Plate & Steel", unit: "Lembar", stock: 18, min: 25, max: 120, price: 3250000, wh: "W1", lead: 7, sup: "S001", abc: "A" },
  { id: "M003", sku: "PIP-SCH40-4", name: "Pipa SCH40 ø 4 inch x 6 m", cat: "Piping", unit: "Batang", stock: 64, min: 40, max: 200, price: 1650000, wh: "W1", lead: 10, sup: "S002", abc: "A" },
  { id: "M004", sku: "PIP-SCH40-2", name: "Pipa SCH40 ø 2 inch x 6 m", cat: "Piping", unit: "Batang", stock: 118, min: 60, max: 260, price: 720000, wh: "W2", lead: 10, sup: "S002", abc: "B" },
  { id: "M005", sku: "VLV-GT-4", name: "Gate Valve Cast Iron ø 4 inch PN16", cat: "Valve & Fitting", unit: "Pcs", stock: 12, min: 15, max: 60, price: 2850000, wh: "W1", lead: 14, sup: "S003", abc: "A" },
  { id: "M006", sku: "VLV-GB-2", name: "Globe Valve Bronze ø 2 inch", cat: "Valve & Fitting", unit: "Pcs", stock: 34, min: 20, max: 80, price: 1150000, wh: "W2", lead: 14, sup: "S003", abc: "B" },
  { id: "M007", sku: "CON-EPO-20", name: "Epoxy Primer Zinc Rich 20 L", cat: "Coating", unit: "Pail", stock: 26, min: 40, max: 160, price: 3250000, wh: "W1", lead: 5, sup: "S004", abc: "A" },
  { id: "M008", sku: "CON-AF-20", name: "Anti Fouling Paint 20 L", cat: "Coating", unit: "Pail", stock: 58, min: 35, max: 150, price: 2850000, wh: "W1", lead: 5, sup: "S004", abc: "A" },
  { id: "M009", sku: "CON-THN-20", name: "Thinner A Special 20 L", cat: "Coating", unit: "Pail", stock: 88, min: 40, max: 200, price: 780000, wh: "W2", lead: 3, sup: "S004", abc: "B" },
  { id: "M010", sku: "ABS-GRN-25", name: "Abrasive Steel Grit G25 (25 kg)", cat: "Blasting", unit: "Sak", stock: 240, min: 200, max: 1200, price: 185000, wh: "W1", lead: 4, sup: "S005", abc: "A" },
  { id: "M011", sku: "WLD-ELD-32", name: "Electrode E7018 ø 3.2 mm (5 kg)", cat: "Welding", unit: "Box", stock: 96, min: 80, max: 400, price: 285000, wh: "W1", lead: 3, sup: "S006", abc: "A" },
  { id: "M012", sku: "WLD-WIR-12", name: "Welding Wire CO2 ø 1.2 mm (15 kg)", cat: "Welding", unit: "Roll", stock: 24, min: 30, max: 120, price: 425000, wh: "W2", lead: 3, sup: "S006", abc: "A" },
  { id: "M013", sku: "WLD-GAS-O2", name: "Oksigen Gas 6 m³", cat: "Welding", unit: "Tabung", stock: 18, min: 12, max: 60, price: 185000, wh: "W1", lead: 2, sup: "S007", abc: "B" },
  { id: "M014", sku: "WLD-GAS-LPG", name: "LPG Gas 12 kg", cat: "Welding", unit: "Tabung", stock: 22, min: 15, max: 70, price: 145000, wh: "W1", lead: 2, sup: "S007", abc: "C" },
  { id: "M015", sku: "SAF-HLM-WHT", name: "Safety Helmet Putih (SNI)", cat: "Safety (K3)", unit: "Pcs", stock: 42, min: 30, max: 150, price: 85000, wh: "W1", lead: 5, sup: "S008", abc: "C" },
  { id: "M016", sku: "SAF-SHO-42", name: "Safety Shoes 42 (SNI)", cat: "Safety (K3)", unit: "Pasang", stock: 28, min: 30, max: 120, price: 285000, wh: "W1", lead: 5, sup: "S008", abc: "C" },
  { id: "M017", sku: "SAF-HRN-FULL", name: "Full Body Harness Double Lanyard", cat: "Safety (K3)", unit: "Pcs", stock: 16, min: 20, max: 80, price: 485000, wh: "W2", lead: 5, sup: "S008", abc: "B" },
  { id: "M018", sku: "SAF-RSP-N95", name: "Respirator Blasting (Full Face)", cat: "Safety (K3)", unit: "Pcs", stock: 8, min: 10, max: 40, price: 1250000, wh: "W1", lead: 7, sup: "S008", abc: "B" },
  { id: "M019", sku: "MAC-IMP-PMP", name: "Impeller Pompa Bintang Bronze (spare)", cat: "Spare Part", unit: "Pcs", stock: 4, min: 3, max: 15, price: 4250000, wh: "W1", lead: 21, sup: "S009", abc: "A" },
  { id: "M020", sku: "MAC-BRG-6208", name: "Bearing SKF 6208 C3", cat: "Spare Part", unit: "Pcs", stock: 14, min: 10, max: 50, price: 385000, wh: "W1", lead: 7, sup: "S009", abc: "B" },
  { id: "M021", sku: "MAC-SEA-ME", name: "Gasket Set Main Engine (per set)", cat: "Spare Part", unit: "Set", stock: 3, min: 4, max: 20, price: 6850000, wh: "W1", lead: 30, sup: "S009", abc: "A" },
  { id: "M022", sku: "TRD-PMP-2", name: "Pompa Air Diesel 2 inch (Trading)", cat: "Trading Product", unit: "Unit", stock: 6, min: 3, max: 20, price: 4850000, wh: "W4", lead: 14, sup: "S010", abc: "B" },
  { id: "M023", sku: "TRD-GEN-5K", name: "Genset Silent 5 kVA (Trading)", cat: "Trading Product", unit: "Unit", stock: 3, min: 2, max: 12, price: 12500000, wh: "W4", lead: 21, sup: "S010", abc: "A" },
  { id: "M024", sku: "TRD-WNC-HD", name: "Hydraulic Winch 5 Ton (Trading)", cat: "Trading Product", unit: "Unit", stock: 2, min: 2, max: 8, price: 38500000, wh: "W4", lead: 30, sup: "S010", abc: "A" },
  { id: "M025", sku: "CIV-SEM-50", name: "Semen Portland 50 kg", cat: "Civil Material", unit: "Sak", stock: 180, min: 100, max: 600, price: 72000, wh: "W2", lead: 3, sup: "S011", abc: "C" },
  { id: "M026", sku: "CIV-BSI-D10", name: "Besi Beton D10 x 12 m", cat: "Civil Material", unit: "Batang", stock: 145, min: 100, max: 500, price: 89000, wh: "W2", lead: 4, sup: "S011", abc: "C" },
  { id: "M027", sku: "CON-PUT-WHT", name: "Top Coat Polyurethane White 20 L", cat: "Coating", unit: "Pail", stock: 34, min: 25, max: 120, price: 2450000, wh: "W1", lead: 5, sup: "S004", abc: "B" },
  { id: "M028", sku: "PIP-ELB-4", name: "Elbow 90° ø 4 inch SCH40", cat: "Valve & Fitting", unit: "Pcs", stock: 22, min: 20, max: 100, price: 385000, wh: "W1", lead: 10, sup: "S002", abc: "B" }
];

const SUPPLIERS = [
  { id: "S001", name: "PT. Krakatau Steel Mitra", cat: "Plate & Steel", city: "Cilegon", rating: 4.8, terms: "NET 30", top: true },
  { id: "S002", name: "CV. Baja Prima Piping", cat: "Piping", city: "Surabaya", rating: 4.5, terms: "NET 14", top: true },
  { id: "S003", name: "PT. Valve Nusantara", cat: "Valve", city: "Jakarta", rating: 4.3, terms: "NET 30", top: false },
  { id: "S004", name: "PT. International Paint Indonesia", cat: "Coating", city: "Jakarta", rating: 4.9, terms: "NET 45", top: true },
  { id: "S005", name: "CV. Grit Abrasive Sragen", cat: "Blasting", city: "Sragen", rating: 4.2, terms: "COD", top: false },
  { id: "S006", name: "PT. Welding Supply Jaya", cat: "Welding", city: "Semarang", rating: 4.6, terms: "NET 14", top: true },
  { id: "S007", name: "CV. Gas Sragen Indah", cat: "Gas", city: "Sragen", rating: 4.0, terms: "COD", top: false },
  { id: "S008", name: "PT. Safety First Indonesia", cat: "K3", city: "Surabaya", rating: 4.4, terms: "NET 30", top: false },
  { id: "S009", name: "PT. Marine Spare Part Center", cat: "Spare Part", city: "Surabaya", rating: 4.7, terms: "NET 30", top: true },
  { id: "S010", name: "CV. Teknik Mandiri Trading", cat: "Trading", city: "Semarang", rating: 4.1, terms: "NET 14", top: false },
  { id: "S011", name: "UD. Bangunan Sragen Jaya", cat: "Civil", city: "Sragen", rating: 4.2, terms: "COD", top: false }
];

const GR_LIST = [
  { id: "GR-0891", po: "PO-0891", sup: "S001", date: "2026-11-20", items: 3, status: "Partial", note: "10 plate 10 mm diterima, 5 plate 12mm backorder" },
  { id: "GR-0892", po: "PO-0892", sup: "S004", date: "2026-11-22", items: 5, status: "Complete", note: "Epoxy & thinner lengkap" },
  { id: "GR-0893", po: "PO-0893", sup: "S006", date: "2026-11-25", items: 2, status: "Complete", note: "-" },
  { id: "GR-0894", po: "PO-0894", sup: "S008", date: "2026-11-28", items: 4, status: "Complete", note: "APD untuk 12 pekerja baru" },
  { id: "GR-0895", po: "PO-0895", sup: "S002", date: "2026-12-01", items: 3, status: "Pending QC", note: "Menunggu inspeksi QC gudang" }
];

const PURCHASE_ORDERS = [
  { id: "PO-0891", sup: "S001", project: "P001", date: "2026-11-14", value: 23500000, status: "Partial", pr: "PR-0441", due: "2026-11-28" },
  { id: "PO-0892", sup: "S004", project: "P001", date: "2026-11-16", value: 48300000, status: "Diterima", pr: "PR-0442", due: "2026-11-24" },
  { id: "PO-0893", sup: "S006", project: "P002", date: "2026-11-18", value: 12400000, status: "Diterima", pr: "PR-0443", due: "2026-11-26" },
  { id: "PO-0894", sup: "S008", project: "P003", date: "2026-11-21", value: 18750000, status: "Diterima", pr: "PR-0444", due: "2026-11-30" },
  { id: "PO-0895", sup: "S002", project: "P006", date: "2026-11-24", value: 31800000, status: "Diterima", pr: "PR-0445", due: "2026-12-03" },
  { id: "PO-0896", sup: "S009", project: "P001", date: "2026-11-26", value: 42150000, status: "Dikirim", pr: "PR-0446", due: "2026-12-08" },
  { id: "PO-0897", sup: "S003", project: "P002", date: "2026-11-28", value: 28500000, status: "Menunggu Approval", pr: "PR-0447", due: "2026-12-12" },
  { id: "PO-0898", sup: "S005", project: "P003", date: "2026-12-01", value: 9625000, status: "Menunggu Approval", pr: "PR-0448", due: "2026-12-06" }
];

/* ---------------- FINANCE / ERP ---------------- */
const INVOICES = [
  { id: "INV-2026-1180", customer: "C001", project: "P001", date: "2026-10-15", due: "2026-11-14", value: 1155000000, paid: 1155000000, status: "Lunas", term: "DP 30%" },
  { id: "INV-2026-1201", customer: "C002", project: "P002", date: "2026-10-20", due: "2026-11-19", value: 735000000, paid: 735000000, status: "Lunas", term: "Termin 30%" },
  { id: "INV-2026-1224", customer: "C001", project: "P001", date: "2026-11-10", due: "2026-12-10", value: 1155000000, paid: 250000000, status: "Lunas", term: "Termin 30%" },
  { id: "INV-2026-1235", customer: "C007", project: "P004", date: "2026-09-05", due: "2026-10-05", value: 534000000, paid: 534000000, status: "Lunas", term: "Pelunasan" },
  { id: "INV-2026-1250", customer: "C002", project: "P002", date: "2026-11-15", due: "2026-12-15", value: 735000000, paid: 0, status: "Belum Lunas", term: "Termin 30%" },
  { id: "INV-2026-1263", customer: "C003", project: "P003", date: "2026-11-20", due: "2026-12-20", value: 1875000000, paid: 562500000, status: "Sebagian", term: "DP 30%" },
  { id: "INV-2026-1268", customer: "C010", project: "P007", date: "2026-11-25", due: "2026-12-25", value: 375000000, paid: 0, status: "Belum Lunas", term: "DP" },
  { id: "INV-2026-1271", customer: "C005", project: "P001", date: "2026-11-28", due: "2026-12-12", value: 412000000, paid: 0, status: "Jatuh Tempo", term: "NET 14" },
  { id: "INV-2026-1279", customer: "C015", project: "P006", date: "2026-12-01", due: "2026-12-31", value: 267000000, paid: 0, status: "Belum Lunas", term: "DP 30%" },
  { id: "INV-2026-1283", customer: "C004", project: "P001", date: "2026-12-02", due: "2026-01-01", value: 178000000, paid: 0, status: "Belum Lunas", term: "NET 30" }
];

const CASH = {
  cashOnHand: 412000000,
  bank: 3185000000,
  totalAR: 2190500000,
  totalAP: 842500000,
  mtdRevenue: 2450000000, // bulan ini
  mtdCost: 1710000000,
  ytdRevenue: 57800000000,
  ytdCost: 44100000000,
  monthly: [
    { m: "Jun", rev: 7100000000, cost: 5400000000 },
    { m: "Jul", rev: 6300000000, cost: 4900000000 },
    { m: "Agu", rev: 8200000000, cost: 6100000000 },
    { m: "Sep", rev: 9400000000, cost: 7100000000 },
    { m: "Okt", rev: 10800000000, cost: 8300000000 },
    { m: "Nov", rev: 8800000000, cost: 6600000000 },
    { m: "Des", rev: 2450000000, cost: 1710000000 }
  ],
  bankAccounts: [
    { bank: "Mandiri", no: "139-00-1234567-8", bal: 2140000000, type: "Operasional" },
    { bank: "BRI", no: "3456-01-098765-43-2", bal: 685000000, type: "Payroll" },
    { bank: "BCA", no: "8820-112-3345", bal: 360000000, type: "Operasional" },
    { bank: "Kas Kecil Site", no: "—", bal: 42000000, type: "Petty Cash" }
  ],
  // Laporan laba rugi bulan berjalan
  pnl: {
    revenue: 2450000000,
    cogs: 1710000000,
    opex: [{ name: "Gaji & Upah Admin", v: 285000000 }, { name: "Sewa & Alat", v: 128000000 }, { name: "Listrik & Utilitas", v: 67500000 }, { name: "Perjalanan Dinas", v: 92000000 }, { name: "Asuransi & Legal", v: 43000000 }, { name: "Depresiasi", v: 118000000 }, { name: "Lain-lain", v: 47000000 }],
    other: 27000000, tax: 0
  }
};

const EXPENSES = [
  { id: "EXP-1", date: "2026-11-28", cat: "Perjalanan Dinas", desc: "Survey site Lamongan (3 org)", project: "P001", value: 4250000, status: "Approved", by: "E004" },
  { id: "EXP-2", date: "2026-11-29", cat: "Sewa Alat", desc: "Sewa Blasting Pot 4 unit (7 hari)", project: "P001", value: 18500000, status: "Approved", by: "E005" },
  { id: "EXP-3", date: "2026-12-01", cat: "Konsumsi", desc: "Konsumsi lembur 24 pekerja", project: "P001", value: 3600000, status: "Approved", by: "E009" },
  { id: "EXP-4", date: "2026-12-02", cat: "Maintenance", desc: "Perbaikan kompresor workshop", project: null, value: 7800000, status: "Menunggu", by: "E005" },
  { id: "EXP-5", date: "2026-12-02", cat: "Transport", desc: "Kirim material Sragen → Lamongan", project: "P001", value: 2500000, status: "Menunggu", by: "E019" },
  { id: "EXP-6", date: "2026-12-03", cat: "Perjalanan Dinas", desc: "Penawaran ke Dumas TP", project: "P002", value: 1850000, status: "Approved", by: "E008" }
];

const BUDGET_COSTS = [
  { id: "APC-1", date: "2026-12-02", project: "P001", cat: "Material", coa: "6-1100", desc: "Plate 10 mm x 10 lembar", rabCode: "C.01", value: 24500000, vendor: "S001", status: "Approved" },
  { id: "APC-2", date: "2026-12-02", project: "P001", cat: "Upah", coa: "6-2100", desc: "Upah harian 18 pekerja (11 hari)", rabCode: "B.01", value: 53460000, vendor: null, status: "Approved" },
  { id: "APC-3", date: "2026-12-01", project: "P001", cat: "Alat", coa: "6-3100", desc: "Sewa kompresor + blasting pot", rabCode: "B.01", value: 18500000, vendor: "E005", status: "Approved" },
  { id: "APC-4", date: "2026-11-30", project: "P002", cat: "Material", coa: "6-1200", desc: "Spare part bearing + gasket set", rabCode: "D.01", value: 29800000, vendor: "S009", status: "Approved" },
  { id: "APC-5", date: "2026-11-29", project: "P002", cat: "Subkon", coa: "6-4100", desc: "Subkon machining flywheel", rabCode: "D.01", value: 18500000, vendor: "S009", status: "Approved" },
  { id: "APC-6", date: "2026-11-28", project: "P003", cat: "Material", coa: "6-1100", desc: "Plate 12 mm x 20 lembar", rabCode: "C.01", value: 65000000, vendor: "S001", status: "Pending" }
];

/* ---------------- HRD & PAYROLL ---------------- */
const ATTENDANCE_TODAY = [
  { emp: "E005", in: "07:02", out: "17:05", status: "Hadir", site: "WORKSHOP SRAGEN", ot: 1.5 },
  { emp: "E008", in: "07:30", out: "—", status: "Hadir", site: "DOCK LAMONGAN", ot: 0 },
  { emp: "E009", in: "07:12", out: "—", status: "Hadir", site: "DOCK LAMONGAN", ot: 0 },
  { emp: "E010", in: "06:55", out: "—", status: "Hadir", site: "DOCK LAMONGAN", ot: 0 },
  { emp: "E011", in: "07:05", out: "—", status: "Hadir", site: "SURABAYA (TJP)", ot: 0 },
  { emp: "E013", in: "07:20", out: "—", status: "Hadir", site: "SURABAYA (TJP)", ot: 0 },
  { emp: "E014", in: "—", out: "—", status: "Sakit", site: "DOCK LAMONGAN", ot: 0 },
  { emp: "E015", in: "07:15", out: "17:10", status: "Hadir", site: "GALANGAN KM-01", ot: 1 },
  { emp: "E018", in: "06:45", out: "—", status: "Hadir", site: "DOCK LAMONGAN", ot: 0 },
  { emp: "E019", in: "07:40", out: "—", status: "Hadir", site: "WORKSHOP SRAGEN", ot: 0 },
  { emp: "E020", in: "—", out: "—", status: "Cuti", site: "WORKSHOP SRAGEN", ot: 0 },
  { emp: "E003", in: "07:50", out: "—", status: "Hadir", site: "KANTOR SRAGEN", ot: 0 },
  { emp: "E012", in: "07:48", out: "—", status: "Hadir", site: "KANTOR SRAGEN", ot: 0 }
];

const LEAVE_REQUESTS = [
  { id: "LV-001", emp: "E020", type: "Cuti Tahunan", from: "2026-12-01", to: "2026-12-05", days: 5, status: "Approved", note: "Acara keluarga" },
  { id: "LV-002", emp: "E014", type: "Sakit", from: "2026-12-03", to: "2026-12-04", days: 2, status: "Approved", note: "Surat dokter terlampir" },
  { id: "LV-003", emp: "E013", type: "Izin", from: "2026-12-08", to: "2026-12-08", days: 1, status: "Menunggu", note: "Urusan administrasi" },
  { id: "LV-004", emp: "E010", type: "Cuti Tahunan", from: "2026-12-22", to: "2026-12-26", days: 5, status: "Menunggu", note: "Libur akhir tahun" },
  { id: "LV-005", emp: "E016", type: "Cuti Tahunan", from: "2026-01-02", to: "2026-01-03", days: 2, status: "Menunggu", note: "-" }
];

const OVERTIME = [
  { id: "OT-001", emp: "E005", date: "2026-12-01", hours: 3, rate: 1.5, reason: "Penyelesaian block fabrikasi", status: "Approved" },
  { id: "OT-002", emp: "E010", date: "2026-12-01", hours: 4, rate: 1.5, reason: "Blasting malam (deadline)", status: "Approved" },
  { id: "OT-003", emp: "E013", date: "2026-12-02", hours: 2.5, rate: 1.5, reason: "Welding repair", status: "Approved" },
  { id: "OT-004", emp: "E014", date: "2026-12-02", hours: 3, rate: 1.5, reason: "Fitting plate", status: "Menunggu" },
  { id: "OT-005", emp: "E015", date: "2026-12-02", hours: 2, rate: 2, reason: "Coating malam", status: "Menunggu" }
];

const PAYROLL_RUNS = [
  { id: "PR-2026-11", period: "November 2026", emp: 20, gross: 268500000, deductions: 32450000, net: 236050000, status: "Dibayar", paidOn: "2026-11-28" },
  { id: "PR-2026-10", period: "Oktober 2026", emp: 20, gross: 251800000, deductions: 30120000, net: 221680000, status: "Dibayar", paidOn: "2026-10-28" },
  { id: "PR-2026-09", period: "September 2026", emp: 19, gross: 238200000, deductions: 28450000, net: 209750000, status: "Dibayar", paidOn: "2026-09-27" },
  { id: "PR-2026-12", period: "Desember 2026 (draft)", emp: 20, gross: 273500000, deductions: 33210000, net: 240290000, status: "Draft", paidOn: null }
];

const RECRUITMENT = [
  { id: "R001", pos: "Welder 6G", div: "PRD", qty: 4, candidates: 12, stage: "Interview", opened: "2026-11-10", need: "2026-12-15" },
  { id: "R002", pos: "Drafter / Estimator", div: "ENG", qty: 1, candidates: 5, stage: "Seleksi Berkas", opened: "2026-11-22", need: "2026-01-05" },
  { id: "R003", pos: "Admin Proyek", div: "ADM", qty: 1, candidates: 8, stage: "Interview", opened: "2026-11-25", need: "2026-12-20" }
];

const TRAINING = [
  { id: "T001", name: "K3 MIGAS Basic (CSMS)", emp: 12, date: "2026-12-10", provider: "PT. Safety First Indonesia", status: "Terjadwal" },
  { id: "T002", name: "Welding 6G Certificate Class", emp: 6, date: "2026-12-15", provider: "BNSP Sragen", status: "Terjadwal" },
  { id: "T003", name: "Coating Inspector Level 1", emp: 3, date: "2026-01-12", provider: "LPK Maritim", status: "Terjadwal" },
  { id: "T004", name: "Sertifikasi Teknisi Pompa", emp: 4, date: "2026-11-20", provider: "Marine Spare Center", status: "Selesai" }
];

/* ---------------- K3 / SAFETY ---------------- */
const SAFETY_OBS = [
  { id: "SO-01", date: "2026-12-02", project: "P001", site: "DOCK LAMONGAN", type: "Near Miss", desc: "Sparks dari blasting mengenai drum thinner terbuka", reporter: "E018", severity: "Medium", status: "Investigasi" },
  { id: "SO-02", date: "2026-12-01", project: "P001", site: "DOCK LAMONGAN", type: "Unsafe Action", desc: "Pekerja tidak memakai harness di scaffold level 3", reporter: "E010", severity: "High", status: "Tindak Lanjut" },
  { id: "SO-03", date: "2026-11-29", project: "P002", site: "SURABAYA (TJP)", type: "Unsafe Condition", desc: "Kabel las terkelupas di area genangan air", reporter: "E013", severity: "High", status: "Selesai" },
  { id: "SO-04", date: "2026-11-28", project: "P003", site: "ADILUHUNG", type: "Near Miss", desc: "Material plate jatuh dari sling, tidak ada korban", reporter: "E014", severity: "Medium", status: "Closed" },
  { id: "SO-05", date: "2026-11-27", project: "P001", site: "DOCK LAMONGAN", type: "Unsafe Condition", desc: "Penerangan kurang di ruang pompa", reporter: "E018", severity: "Low", status: "Selesai" }
];

const SAFETY_STATS = {
  lti: 0, nearMiss: 2, unsafeAction: 1, unsafeCondition: 2,
  manHours: 284500, lastLti: "2024-08-14", daysSince: 476,
  ppeCompliance: 96.2, toolBox: 184, lastAudit: "2026-11-15", auditScore: 88
};

/* ---------------- ASSET & TOOLS ---------------- */
const ASSETS = [
  { id: "AS-01", name: "Blasting Pot 600 kg", no: "BLP-01", type: "Blasting Equipment", owner: "P001", status: "Digunakan", value: 85000000, maint: "2026-01-15" },
  { id: "AS-02", name: "Kompresor Screw 300 CFM", no: "KMP-02", type: "Compressor", owner: "P001", status: "Digunakan", value: 245000000, maint: "2026-02-10" },
  { id: "AS-03", name: "Overhead Crane 5 Ton", no: "CRN-01", type: "Crane", owner: "WORKSHOP SRAGEN", status: "Idle", value: 585000000, maint: "2026-03-01" },
  { id: "AS-04", name: "Mesin Las MIG 500 A", no: "WLD-08", type: "Welding", owner: "P003", status: "Digunakan", value: 32500000, maint: "2026-01-22" },
  { id: "AS-05", name: "Diesel Forklift 3 Ton", no: "FKL-01", type: "Forklift", owner: "WORKSHOP SRAGEN", status: "Digunakan", value: 285000000, maint: "2026-04-12" },
  { id: "AS-06", name: "Airless Sprayer Graco X7", no: "SPR-03", type: "Painting", owner: "P001", status: "Rusak", value: 28500000, maint: "2026-12-06" },
  { id: "AS-07", name: "Truk Mitsubishi Colt Diesel", no: "TRK-02", type: "Vehicle", owner: "LOGISTIK", status: "Digunakan", value: 425000000, maint: "2026-05-20" },
  { id: "AS-08", name: "Scaffolding Set 500 m²", no: "SCF-01", type: "Scaffolding", owner: "P001", status: "Digunakan", value: 78000000, maint: "2026-06-01" }
];

/* ---------------- FLEET / SHIP ---------------- */
const FLEET = [
  { id: "V01", name: "KM. Lima Samudra 1", type: "Tug Boat 24 m", flag: "Indonesia", status: "Operasi", cargo: "Towing", lastDock: "2026-06-12", nextDock: "2026-06-12", hull: 92, cert: "2026-05-30" },
  { id: "V02", name: "Barge LS-01 (230 ft)", type: "Deck Barge", flag: "Indonesia", status: "Docking", cargo: "General Cargo", lastDock: "2026-10-06", nextDock: "2026-12-20", hull: 78, cert: "2026-02-28" },
  { id: "V03", name: "KM. Bahari Jaya", type: "Cargo Boat 180 GT", flag: "Indonesia", status: "Operasi", cargo: "Material Bangunan", lastDock: "2026-03-20", nextDock: "2026-03-20", hull: 85, cert: "2026-01-15" }
];

/* ---------------- MITIGASI RISIKO ---------------- */
const RISKS = [
  { id: "RSK-01", project: "P001", category: "Cuaca", desc: "Musim hujan menyebabkan blasting/coating tertunda", prob: 4, impact: 4, score: 16, level: "Tinggi", mitigation: "Tenda area kerja + shift malam + jadwal buffer 5 hari", owner: "E009", contingency: "Klaim force majeure ke owner (EOT 3 hari)" },
  { id: "RSK-02", project: "P001", category: "Supply", desc: "Keterlambatan plate 12 mm dari supplier", prob: 4, impact: 3, score: 12, level: "Tinggi", mitigation: "Dual sourcing + safety stock 30 lembar", owner: "E004", contingency: "Rush order dengan biaya ekstra 8%" },
  { id: "RSK-03", project: "P002", category: "Teknis", desc: "Penyimpangan alignment engine setelah overhaul", prob: 2, impact: 5, score: 10, level: "Sedang", mitigation: "Laser alignment + QC check 2 tahap", owner: "E007", contingency: "Re-machining (biaya internal)" },
  { id: "RSK-04", project: "P003", category: "Kontrak", desc: "Revisi gambar dari owner meningkatkan volume", prob: 3, impact: 3, score: 9, level: "Sedang", mitigation: "Variation Order (VO) sebelum kerja tambahan", owner: "E008", contingency: "Klaim CCO ke owner" },
  { id: "RSK-05", project: "P003", category: "Sumber Daya", desc: "Welder 6G bersertifikat terbatas", prob: 3, impact: 4, score: 12, level: "Tinggi", mitigation: "Training internal + rekrutmen 4 welder", owner: "E012", contingency: "Subkon welding terdaftar" },
  { id: "RSK-06", project: "P006", category: "K3", desc: "Kerja di ruang tertutup (confined space)", prob: 2, impact: 5, score: 10, level: "Sedang", mitigation: "Confined space permit, gas detector, standby man", owner: "E018", contingency: "Hentikan pekerjaan, evaluasi JSA" },
  { id: "RSK-07", project: "P001", category: "Keuangan", desc: "Keterlambatan pembayaran termin dari owner", prob: 3, impact: 4, score: 12, level: "Tinggi", mitigation: "Follow-up H-7 + dokumen termin lengkap", owner: "E003", contingency: "Pinjaman modal kerja bank" }
];

/* ---------------- AGENDA / KALENDER ---------------- */
const AGENDA = [
  { id: "AG1", date: iso(today), time: "08:00", title: "Toolbox Meeting Site Lamongan", type: "K3", who: "E009" },
  { id: "AG2", date: iso(today), time: "10:00", title: "Rapat Termin P001 dengan Owner", type: "Keuangan", who: "E003" },
  { id: "AG3", date: iso(today), time: "14:00", title: "Review RAB Tender Jetty", type: "Tender", who: "E017" },
  { id: "AG4", date: iso(yesterday), time: "09:00", title: "Inspeksi QC Overhaul AE", type: "QC", who: "E006" },
  { id: "AG5", date: iso(nextMonth), time: "13:00", title: "Payroll Closing Desember", type: "HRD", who: "E012" }
];

/* ---------------- BOT / AI ASSISTANT ANSWERS ---------------- */
const QUICK_SUGGESTIONS = [
  "Berapa proyek yang marginnya di bawah 15%?",
  "Tampilkan material yang stoknya di bawah minimum",
  "Siapa saja pekerja lembur minggu ini?",
  "Buat ringkasan risiko tinggi per proyek",
  "Berapa AR jatuh tempo bulan ini?"
];

/* ---------------- NOTIFICATIONS ---------------- */
const NOTIFS = [
  { id: "N1", icon: "⚠", tone: "warn", title: "Stok di bawah minimum: 9 item", detail: "Plate 12mm, Epoxy Primer, Welding Wire, dll." },
  { id: "N2", icon: "⏰", tone: "danger", title: "AR jatuh tempo: INV-2026-1271", detail: "PT. Pelayaran Salam Bahagia — Rp 412 Jt (lewat 0 hari)" },
  { id: "N3", icon: "✔", tone: "ok", title: "Milestone Replating P001 selesai", detail: "Bobot 25% — update progres jadi 68%" },
  { id: "N4", icon: "👷", tone: "info", title: "5 pengajuan cuti menunggu approval", detail: "HRD & Payroll" },
  { id: "N5", icon: "📄", tone: "info", title: "PO-0897 & PO-0898 menunggu approval", detail: "Purchasing" },
  { id: "N6", icon: "🔴", tone: "danger", title: "1 temuan K3 severity High", detail: "Unsafe Action di P001 — tindak lanjut diperlukan" }
];

// helper: konversi data ke window
const DB = {
  COMPANY, DIVISIONS, EMPLOYEES, CUSTOMERS, LEADS, PIPELINE_STAGES, ACTIVITIES, PROJECTS,
  RAB_TEMPLATE_ITEMS, PROPOSAL_TEMPLATE, WAREHOUSES, MATERIALS, SUPPLIERS, GR_LIST, PURCHASE_ORDERS,
  INVOICES, CASH, EXPENSES, BUDGET_COSTS, ATTENDANCE_TODAY, LEAVE_REQUESTS, OVERTIME, PAYROLL_RUNS,
  RECRUITMENT, TRAINING, SAFETY_OBS, SAFETY_STATS, ASSETS, FLEET, RISKS, AGENDA, QUICK_SUGGESTIONS, NOTIFS
};

// lookup helpers
DB.emp = id => EMPLOYEES.find(e => e.id === id) || { name: id, pos: "-", div: "-" };
DB.cust = id => CUSTOMERS.find(c => c.id === id) || { name: id, code: "-" };
DB.proj = id => PROJECTS.find(p => p.id === id) || { name: id, code: "-", contract: 0 };
DB.div = id => DIVISIONS.find(d => d.id === id) || { name: id, color: "#64748b" };
DB.mat = id => MATERIALS.find(m => m.id === id);
DB.sup = id => SUPPLIERS.find(s => s.id === id) || { name: id };
DB.wh = id => WAREHOUSES.find(w => w.id === id) || { name: id };

// kalkulasi
DB.projectMargin = p => (p.contract - p.budget) / p.contract * 100;
DB.marginAtRisk = () => PROJECTS.filter(p => p.status === "Berjalan" && DB.projectMargin(p) < 15);
DB.lowStock = () => MATERIALS.filter(m => m.stock < m.min);
DB.criticalRA = () => PROJECTS.filter(p => p.progress > 0 && (p.spent / p.budget) * 100 - p.progress > 5);

window.DB = DB;
window.fmt = { rupiah, num, pct, iso, fmtDate };
