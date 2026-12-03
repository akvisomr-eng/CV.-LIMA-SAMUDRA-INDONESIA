-- =====================================================================
--  02. SEED MASTER — data awal CV. LIMA SAMUDRA INDONESIA
--  Aman dijalankan berulang (idempotent: on conflict do nothing/update).
-- =====================================================================
set session characteristics as transaction read write;

-- 1. PERUSAHAAN -------------------------------------------------------
insert into companies (id, name, legal_name, address, phone, email, nib, npwp, director)
values (lsi_id('company'), 'CV. LIMA SAMUDRA INDONESIA', 'CV. LIMA SAMUDRA INDONESIA', 'Jl. Kapuas No. 14, Kel. Tlebengan, Kec. Sragen Tengah, Kab. Sragen, Jawa Tengah', '0821-4056-9669', 'limassamudera_i@gmail.com', '9120303940664', '3314 1019 0976 0008', 'PURWANTO')
on conflict (id) do update set address=excluded.address, phone=excluded.phone, email=excluded.email, nib=excluded.nib, npwp=excluded.npwp;

-- 2. DIVISI -----------------------------------------------------------
insert into divisions (id, code, name, color) values (lsi_id('div:DIR'), 'DIR', 'Direksi', '#0f766e') on conflict (code) do update set name=excluded.name, color=excluded.color;
insert into divisions (id, code, name, color) values (lsi_id('div:ADM'), 'ADM', 'Administrasi & Keuangan', '#7c3aed') on conflict (code) do update set name=excluded.name, color=excluded.color;
insert into divisions (id, code, name, color) values (lsi_id('div:PUR'), 'PUR', 'Purchasing / Pengadaan', '#ea580c') on conflict (code) do update set name=excluded.name, color=excluded.color;
insert into divisions (id, code, name, color) values (lsi_id('div:PRD'), 'PRD', 'Produksi & Workshop', '#2563eb') on conflict (code) do update set name=excluded.name, color=excluded.color;
insert into divisions (id, code, name, color) values (lsi_id('div:QC'), 'QC', 'Quality Control', '#0891b2') on conflict (code) do update set name=excluded.name, color=excluded.color;
insert into divisions (id, code, name, color) values (lsi_id('div:ENG'), 'ENG', 'Engineering', '#db2777') on conflict (code) do update set name=excluded.name, color=excluded.color;
insert into divisions (id, code, name, color) values (lsi_id('div:OPS'), 'OPS', 'Operation / Site', '#16a34a') on conflict (code) do update set name=excluded.name, color=excluded.color;
insert into divisions (id, code, name, color) values (lsi_id('div:TRD'), 'TRD', 'Trading & Marketing', '#ca8a04') on conflict (code) do update set name=excluded.name, color=excluded.color;

-- 3. KARYAWAN ---------------------------------------------------------
insert into employees (id, company_id, nip, full_name, position, division_id, grade, status, contract_type, joined_at, base_salary, allowance, email, phone, site, home_base)
values (lsi_id('emp:E001'), lsi_id('company'), 'LSI-001', 'Purwanto', 'Direktur Utama', lsi_id('div:DIR'), 'General Manager', 'aktif', 'PKWTT', '2012-03-01', 35000000, 8500000, 'purwanto@limasamudra.co.id', '0821-4056-9669', null, 'Darat')
on conflict (nip) do update set full_name=excluded.full_name, position=excluded.position, base_salary=excluded.base_salary, allowance=excluded.allowance, status=excluded.status;
insert into employees (id, company_id, nip, full_name, position, division_id, grade, status, contract_type, joined_at, base_salary, allowance, email, phone, site, home_base)
values (lsi_id('emp:E002'), lsi_id('company'), 'LSI-002', 'Khresna', 'General Manager', lsi_id('div:DIR'), 'Manager', 'aktif', 'PKWTT', '2014-06-15', 28000000, 6000000, 'khresna@limasamudra.co.id', '0812-2211-3344', 'GALANGAN KM-01', 'Darat')
on conflict (nip) do update set full_name=excluded.full_name, position=excluded.position, base_salary=excluded.base_salary, allowance=excluded.allowance, status=excluded.status;
insert into employees (id, company_id, nip, full_name, position, division_id, grade, status, contract_type, joined_at, base_salary, allowance, email, phone, site, home_base)
values (lsi_id('emp:E003'), lsi_id('company'), 'LSI-003', 'Fajar Nugroho', 'Kepala Administrasi & Keuangan', lsi_id('div:ADM'), 'Manager', 'aktif', 'PKWTT', '2015-02-01', 14500000, 3500000, 'fajar@limasamudra.co.id', '0857-3322-1100', null, 'Darat')
on conflict (nip) do update set full_name=excluded.full_name, position=excluded.position, base_salary=excluded.base_salary, allowance=excluded.allowance, status=excluded.status;
insert into employees (id, company_id, nip, full_name, position, division_id, grade, status, contract_type, joined_at, base_salary, allowance, email, phone, site, home_base)
values (lsi_id('emp:E004'), lsi_id('company'), 'LSI-004', 'Wahyu Saputra', 'Kepala Purchasing', lsi_id('div:PUR'), 'Supervisor', 'aktif', 'PKWTT', '2016-08-10', 11000000, 2500000, 'wahyu@limasamudra.co.id', '0813-9988-7766', null, 'Darat')
on conflict (nip) do update set full_name=excluded.full_name, position=excluded.position, base_salary=excluded.base_salary, allowance=excluded.allowance, status=excluded.status;
insert into employees (id, company_id, nip, full_name, position, division_id, grade, status, contract_type, joined_at, base_salary, allowance, email, phone, site, home_base)
values (lsi_id('emp:E005'), lsi_id('company'), 'LSI-005', 'Sopandi', 'Kepala Produksi / Workshop', lsi_id('div:PRD'), 'Supervisor', 'aktif', 'PKWTT', '2013-11-20', 12500000, 3000000, 'sopandi@limasamudra.co.id', '0822-4455-6677', 'WORKSHOP SRAGEN', 'Darat')
on conflict (nip) do update set full_name=excluded.full_name, position=excluded.position, base_salary=excluded.base_salary, allowance=excluded.allowance, status=excluded.status;
insert into employees (id, company_id, nip, full_name, position, division_id, grade, status, contract_type, joined_at, base_salary, allowance, email, phone, site, home_base)
values (lsi_id('emp:E006'), lsi_id('company'), 'LSI-006', 'Adimintrasi QC', 'Quality Control Officer', lsi_id('div:QC'), 'Staff', 'aktif', 'PKWTT', '2018-04-02', 8500000, 1500000, 'qc@limasamudra.co.id', '0895-1122-3344', 'WORKSHOP SRAGEN', 'Darat')
on conflict (nip) do update set full_name=excluded.full_name, position=excluded.position, base_salary=excluded.base_salary, allowance=excluded.allowance, status=excluded.status;
insert into employees (id, company_id, nip, full_name, position, division_id, grade, status, contract_type, joined_at, base_salary, allowance, email, phone, site, home_base)
values (lsi_id('emp:E007'), lsi_id('company'), 'LSI-007', 'Rizky Pratama', 'Marine Engineer', lsi_id('div:ENG'), 'Staff', 'aktif', 'PKWTT', '2019-09-01', 9500000, 2200000, 'rizky@limasamudra.co.id', '0812-7788-9900', 'GALANGAN KM-01', 'Laut')
on conflict (nip) do update set full_name=excluded.full_name, position=excluded.position, base_salary=excluded.base_salary, allowance=excluded.allowance, status=excluded.status;
insert into employees (id, company_id, nip, full_name, position, division_id, grade, status, contract_type, joined_at, base_salary, allowance, email, phone, site, home_base)
values (lsi_id('emp:E008'), lsi_id('company'), 'LSI-008', 'Hendra Wijaya', 'Project Manager', lsi_id('div:OPS'), 'Manager', 'aktif', 'PKWTT', '2017-01-16', 16000000, 4000000, 'hendra@limasamudra.co.id', '0856-2233-4455', 'DOCK LAMONGAN', 'Laut')
on conflict (nip) do update set full_name=excluded.full_name, position=excluded.position, base_salary=excluded.base_salary, allowance=excluded.allowance, status=excluded.status;
insert into employees (id, company_id, nip, full_name, position, division_id, grade, status, contract_type, joined_at, base_salary, allowance, email, phone, site, home_base)
values (lsi_id('emp:E009'), lsi_id('company'), 'LSI-009', 'Bambang Sujarwo', 'Site Manager', lsi_id('div:OPS'), 'Supervisor', 'aktif', 'PKWTT', '2018-07-09', 12000000, 2800000, 'bambang@limasamudra.co.id', '0899-3344-5566', 'DOCK LAMONGAN', 'Laut')
on conflict (nip) do update set full_name=excluded.full_name, position=excluded.position, base_salary=excluded.base_salary, allowance=excluded.allowance, status=excluded.status;
insert into employees (id, company_id, nip, full_name, position, division_id, grade, status, contract_type, joined_at, base_salary, allowance, email, phone, site, home_base)
values (lsi_id('emp:E010'), lsi_id('company'), 'LSI-010', 'Sutrisno', 'Mandor Blasting & Painting', lsi_id('div:PRD'), 'Mandor', 'aktif', 'PKWTT', '2019-03-11', 6500000, 1200000, '-', '0812-1010-2020', 'DOCK LAMONGAN', 'Laut')
on conflict (nip) do update set full_name=excluded.full_name, position=excluded.position, base_salary=excluded.base_salary, allowance=excluded.allowance, status=excluded.status;
insert into employees (id, company_id, nip, full_name, position, division_id, grade, status, contract_type, joined_at, base_salary, allowance, email, phone, site, home_base)
values (lsi_id('emp:E011'), lsi_id('company'), 'LSI-011', 'Joko Susilo', 'Mandor Piping & Replating', lsi_id('div:PRD'), 'Mandor', 'aktif', 'PKWTT', '2020-05-04', 6500000, 1200000, '-', '0821-3030-4040', 'SURABAYA (TJP)', 'Laut')
on conflict (nip) do update set full_name=excluded.full_name, position=excluded.position, base_salary=excluded.base_salary, allowance=excluded.allowance, status=excluded.status;
insert into employees (id, company_id, nip, full_name, position, division_id, grade, status, contract_type, joined_at, base_salary, allowance, email, phone, site, home_base)
values (lsi_id('emp:E012'), lsi_id('company'), 'LSI-012', 'Siti Aminah', 'Staf HRD & Payroll', lsi_id('div:ADM'), 'Staff', 'aktif', 'PKWTT', '2021-02-14', 7500000, 1200000, 'hrd@limasamudra.co.id', '0857-9090-1010', null, 'Darat')
on conflict (nip) do update set full_name=excluded.full_name, position=excluded.position, base_salary=excluded.base_salary, allowance=excluded.allowance, status=excluded.status;
insert into employees (id, company_id, nip, full_name, position, division_id, grade, status, contract_type, joined_at, base_salary, allowance, email, phone, site, home_base)
values (lsi_id('emp:E013'), lsi_id('company'), 'LSI-013', 'Dedi Kurniawan', 'Welder 6G (Las Kapal)', lsi_id('div:PRD'), 'Harian', 'aktif', 'PKWT', '2022-06-01', 5200000, 800000, '-', '0822-1212-3434', 'SURABAYA (TJP)', 'Laut')
on conflict (nip) do update set full_name=excluded.full_name, position=excluded.position, base_salary=excluded.base_salary, allowance=excluded.allowance, status=excluded.status;
insert into employees (id, company_id, nip, full_name, position, division_id, grade, status, contract_type, joined_at, base_salary, allowance, email, phone, site, home_base)
values (lsi_id('emp:E014'), lsi_id('company'), 'LSI-014', 'Agus Setiawan', 'Fitter / Plate Worker', lsi_id('div:PRD'), 'Harian', 'aktif', 'PKWT', '2022-09-12', 5000000, 700000, '-', '0813-5656-7878', 'DOCK LAMONGAN', 'Laut')
on conflict (nip) do update set full_name=excluded.full_name, position=excluded.position, base_salary=excluded.base_salary, allowance=excluded.allowance, status=excluded.status;
insert into employees (id, company_id, nip, full_name, position, division_id, grade, status, contract_type, joined_at, base_salary, allowance, email, phone, site, home_base)
values (lsi_id('emp:E015'), lsi_id('company'), 'LSI-015', 'Yusuf Maulana', 'Painter / Coating Specialist', lsi_id('div:PRD'), 'Harian', 'aktif', 'PKWT', '2023-01-09', 5000000, 700000, '-', '0895-3434-5656', 'GALANGAN KM-01', 'Laut')
on conflict (nip) do update set full_name=excluded.full_name, position=excluded.position, base_salary=excluded.base_salary, allowance=excluded.allowance, status=excluded.status;
insert into employees (id, company_id, nip, full_name, position, division_id, grade, status, contract_type, joined_at, base_salary, allowance, email, phone, site, home_base)
values (lsi_id('emp:E016'), lsi_id('company'), 'LSI-016', 'Rudi Hartono', 'Staff Marketing & Trading', lsi_id('div:TRD'), 'Staff', 'aktif', 'PKWTT', '2023-03-20', 7800000, 2500000, 'marketing@limasamudra.co.id', '0812-6767-8989', null, 'Darat')
on conflict (nip) do update set full_name=excluded.full_name, position=excluded.position, base_salary=excluded.base_salary, allowance=excluded.allowance, status=excluded.status;
insert into employees (id, company_id, nip, full_name, position, division_id, grade, status, contract_type, joined_at, base_salary, allowance, email, phone, site, home_base)
values (lsi_id('emp:E017'), lsi_id('company'), 'LSI-017', 'Teguh Prasetyo', 'Drafter / Estimator', lsi_id('div:ENG'), 'Staff', 'aktif', 'PKWTT', '2022-11-07', 8200000, 1500000, 'estimator@limasamudra.co.id', '0856-7878-9090', null, 'Darat')
on conflict (nip) do update set full_name=excluded.full_name, position=excluded.position, base_salary=excluded.base_salary, allowance=excluded.allowance, status=excluded.status;
insert into employees (id, company_id, nip, full_name, position, division_id, grade, status, contract_type, joined_at, base_salary, allowance, email, phone, site, home_base)
values (lsi_id('emp:E018'), lsi_id('company'), 'LSI-018', 'Ahmad Fauzi', 'Safety Officer (K3)', lsi_id('div:OPS'), 'Staff', 'aktif', 'PKWTT', '2023-08-01', 8000000, 1600000, 'k3@limasamudra.co.id', '0899-1212-3232', 'DOCK LAMONGAN', 'Laut')
on conflict (nip) do update set full_name=excluded.full_name, position=excluded.position, base_salary=excluded.base_salary, allowance=excluded.allowance, status=excluded.status;
insert into employees (id, company_id, nip, full_name, position, division_id, grade, status, contract_type, joined_at, base_salary, allowance, email, phone, site, home_base)
values (lsi_id('emp:E019'), lsi_id('company'), 'LSI-019', 'Wahid Hidayat', 'Logistik & Gudang', lsi_id('div:PUR'), 'Staff', 'aktif', 'PKWTT', '2021-10-18', 7200000, 1000000, 'gudang@limasamudra.co.id', '0821-4545-6767', 'WORKSHOP SRAGEN', 'Darat')
on conflict (nip) do update set full_name=excluded.full_name, position=excluded.position, base_salary=excluded.base_salary, allowance=excluded.allowance, status=excluded.status;
insert into employees (id, company_id, nip, full_name, position, division_id, grade, status, contract_type, joined_at, base_salary, allowance, email, phone, site, home_base)
values (lsi_id('emp:E020'), lsi_id('company'), 'LSI-020', 'Slamet Riyadi', 'Driver / Logistik', lsi_id('div:PUR'), 'Harian', 'cuti', 'PKWT', '2021-01-05', 4800000, 600000, '-', '0813-8989-0101', 'WORKSHOP SRAGEN', 'Darat')
on conflict (nip) do update set full_name=excluded.full_name, position=excluded.position, base_salary=excluded.base_salary, allowance=excluded.allowance, status=excluded.status;

-- 4. PELANGGAN --------------------------------------------------------
insert into customers (id, code, name, type, city, pic_name, pic_phone, pic_email, npwp, segment, credit_term, credit_limit, rating, owner_id, since_date)
values (lsi_id('cus:C001'), 'CUS-0001', 'PT. Dock Pantai Lamongan', 'Shipyard', 'Lamongan', 'Ir. Bagus Setiadi', '0322-321-456', 'procurement@dockpantai.co.id', '01.234.567.8-601.000', 'Key Account', 'NET 30', 2500000000, 5, lsi_id('emp:E016'), '2016-04-11')
on conflict (code) do update set name=excluded.name, pic_name=excluded.pic_name, credit_limit=excluded.credit_limit, segment=excluded.segment;
insert into customers (id, code, name, type, city, pic_name, pic_phone, pic_email, npwp, segment, credit_term, credit_limit, rating, owner_id, since_date)
values (lsi_id('cus:C002'), 'CUS-0002', 'PT. Dumas Tanjung Perak Shipyard', 'Shipyard', 'Surabaya', 'Andi Kusuma', '031-329-8877', 'purchasing@dumastps.co.id', '02.345.678.9-602.000', 'Key Account', 'NET 45', 4000000000, 5, lsi_id('emp:E016'), '2017-02-20')
on conflict (code) do update set name=excluded.name, pic_name=excluded.pic_name, credit_limit=excluded.credit_limit, segment=excluded.segment;
insert into customers (id, code, name, type, city, pic_name, pic_phone, pic_email, npwp, segment, credit_term, credit_limit, rating, owner_id, since_date)
values (lsi_id('cus:C003'), 'CUS-0003', 'PT. Adiluhung Saranasegara Indonesia', 'Shipyard', 'Bangkalan', 'Hadi Purnomo', '031-891-2233', 'project@adiluhung.co.id', '03.456.789.0-603.000', 'Key Account', 'NET 30', 1800000000, 4, lsi_id('emp:E016'), '2018-07-02')
on conflict (code) do update set name=excluded.name, pic_name=excluded.pic_name, credit_limit=excluded.credit_limit, segment=excluded.segment;
insert into customers (id, code, name, type, city, pic_name, pic_phone, pic_email, npwp, segment, credit_term, credit_limit, rating, owner_id, since_date)
values (lsi_id('cus:C004'), 'CUS-0004', 'PT. Dok Bahari Nusantara', 'Shipyard', 'Jakarta', 'Rina Wulandari', '021-4390-1122', 'finance@dokbahari.co.id', '04.567.890.1-604.000', 'Growth', 'NET 30', 1500000000, 4, lsi_id('emp:E016'), '2019-01-15')
on conflict (code) do update set name=excluded.name, pic_name=excluded.pic_name, credit_limit=excluded.credit_limit, segment=excluded.segment;
insert into customers (id, code, name, type, city, pic_name, pic_phone, pic_email, npwp, segment, credit_term, credit_limit, rating, owner_id, since_date)
values (lsi_id('cus:C005'), 'CUS-0005', 'PT. Pelayaran Salam Bahagia', 'Shipping', 'Surabaya', 'Capt. Yohanes', '031-748-5566', 'fleet@salmbahagia.co.id', '05.678.901.2-605.000', 'Growth', 'NET 14', 900000000, 4, lsi_id('emp:E016'), '2020-03-09')
on conflict (code) do update set name=excluded.name, pic_name=excluded.pic_name, credit_limit=excluded.credit_limit, segment=excluded.segment;
insert into customers (id, code, name, type, city, pic_name, pic_phone, pic_email, npwp, segment, credit_term, credit_limit, rating, owner_id, since_date)
values (lsi_id('cus:C006'), 'CUS-0006', 'PT. Mitra Samudra Sejati', 'Trading', 'Gresik', 'Dewi Kartika', '031-3977-889', 'dewi@mitrasamudra.co.id', '06.789.012.3-606.000', 'Transactional', 'COD', 350000000, 3, lsi_id('emp:E016'), '2021-06-14')
on conflict (code) do update set name=excluded.name, pic_name=excluded.pic_name, credit_limit=excluded.credit_limit, segment=excluded.segment;
insert into customers (id, code, name, type, city, pic_name, pic_phone, pic_email, npwp, segment, credit_term, credit_limit, rating, owner_id, since_date)
values (lsi_id('cus:C007'), 'CUS-0007', 'PT. Triton Global Maritim', 'Offshore', 'Jakarta', 'Bayu Anggara', '021-2955-3344', 'bayu@tritonglobal.co.id', '07.890.123.4-607.000', 'Key Account', 'NET 45', 3000000000, 5, lsi_id('emp:E016'), '2019-11-25')
on conflict (code) do update set name=excluded.name, pic_name=excluded.pic_name, credit_limit=excluded.credit_limit, segment=excluded.segment;
insert into customers (id, code, name, type, city, pic_name, pic_phone, pic_email, npwp, segment, credit_term, credit_limit, rating, owner_id, since_date)
values (lsi_id('cus:C008'), 'CUS-0008', 'PT. Rig Tender Indonesia', 'Offshore', 'Balikpapan', 'Firman Syah', '0542-88-7788', 'firman@rigtender.co.id', '08.901.234.5-608.000', 'Growth', 'NET 30', 1200000000, 4, lsi_id('emp:E016'), '2020-08-19')
on conflict (code) do update set name=excluded.name, pic_name=excluded.pic_name, credit_limit=excluded.credit_limit, segment=excluded.segment;
insert into customers (id, code, name, type, city, pic_name, pic_phone, pic_email, npwp, segment, credit_term, credit_limit, rating, owner_id, since_date)
values (lsi_id('cus:C009'), 'CUS-0009', 'PT. Salam Pasific Offshore', 'Offshore', 'Surabaya', 'Nur Hasanah', '031-5566-7788', 'nur@salamoffshore.co.id', '09.012.345.6-609.000', 'Growth', 'NET 30', 1000000000, 4, lsi_id('emp:E016'), '2021-02-08')
on conflict (code) do update set name=excluded.name, pic_name=excluded.pic_name, credit_limit=excluded.credit_limit, segment=excluded.segment;
insert into customers (id, code, name, type, city, pic_name, pic_phone, pic_email, npwp, segment, credit_term, credit_limit, rating, owner_id, since_date)
values (lsi_id('cus:C010'), 'CUS-0010', 'PT. Jaya Active Offshore', 'Offshore', 'Batam', 'Steven Tan', '0778-44-5566', 'steven@jayaactive.co.id', '10.123.456.7-610.000', 'Growth', 'NET 45', 2200000000, 4, lsi_id('emp:E016'), '2022-01-17')
on conflict (code) do update set name=excluded.name, pic_name=excluded.pic_name, credit_limit=excluded.credit_limit, segment=excluded.segment;
insert into customers (id, code, name, type, city, pic_name, pic_phone, pic_email, npwp, segment, credit_term, credit_limit, rating, owner_id, since_date)
values (lsi_id('cus:C011'), 'CUS-0011', 'PT. Artha Graha Samudra', 'Shipping', 'Semarang', 'Lestari Puji', '024-355-9988', 'ops@arthagraha.co.id', '11.234.567.8-611.000', 'Transactional', 'NET 30', 800000000, 3, lsi_id('emp:E016'), '2022-05-30')
on conflict (code) do update set name=excluded.name, pic_name=excluded.pic_name, credit_limit=excluded.credit_limit, segment=excluded.segment;
insert into customers (id, code, name, type, city, pic_name, pic_phone, pic_email, npwp, segment, credit_term, credit_limit, rating, owner_id, since_date)
values (lsi_id('cus:C012'), 'CUS-0012', 'PT. Rejeki Sentosa Shipping', 'Shipping', 'Surabaya', 'Hendra Gunawan', '031-8833-2211', 'hendra@rejekisentosa.co.id', '12.345.678.9-612.000', 'Transactional', 'NET 14', 600000000, 3, lsi_id('emp:E016'), '2023-03-06')
on conflict (code) do update set name=excluded.name, pic_name=excluded.pic_name, credit_limit=excluded.credit_limit, segment=excluded.segment;
insert into customers (id, code, name, type, city, pic_name, pic_phone, pic_email, npwp, segment, credit_term, credit_limit, rating, owner_id, since_date)
values (lsi_id('cus:C013'), 'CUS-0013', 'PT. Maritim Bahari Sejahtera', 'Shipping', 'Makassar', 'Rahmat Hidayat', '0411-36-7788', 'rahmat@maritimbahari.co.id', '13.456.789.0-613.000', 'Growth', 'NET 30', 950000000, 4, lsi_id('emp:E016'), '2023-09-12')
on conflict (code) do update set name=excluded.name, pic_name=excluded.pic_name, credit_limit=excluded.credit_limit, segment=excluded.segment;
insert into customers (id, code, name, type, city, pic_name, pic_phone, pic_email, npwp, segment, credit_term, credit_limit, rating, owner_id, since_date)
values (lsi_id('cus:C014'), 'CUS-0014', 'Koperasi Nelayan Sragen Mina', 'Others', 'Sragen', 'Sukarmi', '0852-6677-8899', '-', '-', 'Transactional', 'COD', 150000000, 3, lsi_id('emp:E016'), '2024-02-11')
on conflict (code) do update set name=excluded.name, pic_name=excluded.pic_name, credit_limit=excluded.credit_limit, segment=excluded.segment;
insert into customers (id, code, name, type, city, pic_name, pic_phone, pic_email, npwp, segment, credit_term, credit_limit, rating, owner_id, since_date)
values (lsi_id('cus:C015'), 'CUS-0015', 'PT. Bahtera Nusantara Logistik', 'Shipping', 'Cilacap', 'Anisa Putri', '0282-55-6677', 'anisa@bahtera.co.id', '15.678.901.2-615.000', 'Growth', 'NET 30', 700000000, 4, lsi_id('emp:E016'), '2024-06-20')
on conflict (code) do update set name=excluded.name, pic_name=excluded.pic_name, credit_limit=excluded.credit_limit, segment=excluded.segment;

-- 5. SUPPLIER ---------------------------------------------------------
insert into suppliers (id, code, name, category, city, payment_term, rating, is_top)
values (lsi_id('sup:S001'), 'S001', 'PT. Krakatau Steel Mitra', 'Plate & Steel', 'Cilegon', 'NET 30', 4.8, true)
on conflict (code) do update set name=excluded.name, rating=excluded.rating, is_top=excluded.is_top;
insert into suppliers (id, code, name, category, city, payment_term, rating, is_top)
values (lsi_id('sup:S002'), 'S002', 'CV. Baja Prima Piping', 'Piping', 'Surabaya', 'NET 14', 4.5, true)
on conflict (code) do update set name=excluded.name, rating=excluded.rating, is_top=excluded.is_top;
insert into suppliers (id, code, name, category, city, payment_term, rating, is_top)
values (lsi_id('sup:S003'), 'S003', 'PT. Valve Nusantara', 'Valve', 'Jakarta', 'NET 30', 4.3, false)
on conflict (code) do update set name=excluded.name, rating=excluded.rating, is_top=excluded.is_top;
insert into suppliers (id, code, name, category, city, payment_term, rating, is_top)
values (lsi_id('sup:S004'), 'S004', 'PT. International Paint Indonesia', 'Coating', 'Jakarta', 'NET 45', 4.9, true)
on conflict (code) do update set name=excluded.name, rating=excluded.rating, is_top=excluded.is_top;
insert into suppliers (id, code, name, category, city, payment_term, rating, is_top)
values (lsi_id('sup:S005'), 'S005', 'CV. Grit Abrasive Sragen', 'Blasting', 'Sragen', 'COD', 4.2, false)
on conflict (code) do update set name=excluded.name, rating=excluded.rating, is_top=excluded.is_top;
insert into suppliers (id, code, name, category, city, payment_term, rating, is_top)
values (lsi_id('sup:S006'), 'S006', 'PT. Welding Supply Jaya', 'Welding', 'Semarang', 'NET 14', 4.6, true)
on conflict (code) do update set name=excluded.name, rating=excluded.rating, is_top=excluded.is_top;
insert into suppliers (id, code, name, category, city, payment_term, rating, is_top)
values (lsi_id('sup:S007'), 'S007', 'CV. Gas Sragen Indah', 'Gas', 'Sragen', 'COD', 4, false)
on conflict (code) do update set name=excluded.name, rating=excluded.rating, is_top=excluded.is_top;
insert into suppliers (id, code, name, category, city, payment_term, rating, is_top)
values (lsi_id('sup:S008'), 'S008', 'PT. Safety First Indonesia', 'K3', 'Surabaya', 'NET 30', 4.4, false)
on conflict (code) do update set name=excluded.name, rating=excluded.rating, is_top=excluded.is_top;
insert into suppliers (id, code, name, category, city, payment_term, rating, is_top)
values (lsi_id('sup:S009'), 'S009', 'PT. Marine Spare Part Center', 'Spare Part', 'Surabaya', 'NET 30', 4.7, true)
on conflict (code) do update set name=excluded.name, rating=excluded.rating, is_top=excluded.is_top;
insert into suppliers (id, code, name, category, city, payment_term, rating, is_top)
values (lsi_id('sup:S010'), 'S010', 'CV. Teknik Mandiri Trading', 'Trading', 'Semarang', 'NET 14', 4.1, false)
on conflict (code) do update set name=excluded.name, rating=excluded.rating, is_top=excluded.is_top;
insert into suppliers (id, code, name, category, city, payment_term, rating, is_top)
values (lsi_id('sup:S011'), 'S011', 'UD. Bangunan Sragen Jaya', 'Civil', 'Sragen', 'COD', 4.2, false)
on conflict (code) do update set name=excluded.name, rating=excluded.rating, is_top=excluded.is_top;

-- 6. GUDANG ----------------------------------------------------------
insert into warehouses (id, code, name, location, type) values (lsi_id('wh:W1'), 'W1', 'Gudang Workshop Sragen', 'Jl. Kapuas No. 14, Sragen', 'utama') on conflict (code) do update set name=excluded.name, location=excluded.location;
insert into warehouses (id, code, name, location, type) values (lsi_id('wh:W2'), 'W2', 'Gudang Site Lamongan', 'Dock Pantai Lamongan', 'site') on conflict (code) do update set name=excluded.name, location=excluded.location;
insert into warehouses (id, code, name, location, type) values (lsi_id('wh:W3'), 'W3', 'Gudang Site Surabaya', 'Dumas Tanjung Perak', 'site') on conflict (code) do update set name=excluded.name, location=excluded.location;
insert into warehouses (id, code, name, location, type) values (lsi_id('wh:W4'), 'W4', 'Gudang Trading', 'Ruko Sragen (Showroom)', 'trading') on conflict (code) do update set name=excluded.name, location=excluded.location;

-- 7. MATERIAL & SALDO STOK -------------------------------------------
insert into materials (id, sku, name, category, unit, min_stock, max_stock, unit_price, lead_time_days, abc_class, default_supplier)
values (lsi_id('mat:M001'), 'PLT-SP-10', 'Steel Plate SPHC 10 mm (1.2 x 2.4 m)', 'Plate & Steel', 'Lembar', 30, 150, 2450000, 7, 'A', lsi_id('sup:S001'))
on conflict (sku) do update set name=excluded.name, unit_price=excluded.unit_price, min_stock=excluded.min_stock, max_stock=excluded.max_stock;
insert into stock_balances (material_id, warehouse_id, qty_on_hand, avg_cost)
values (lsi_id('mat:M001'), lsi_id('wh:W1'), 42, 2450000)
on conflict (material_id, warehouse_id) do update set qty_on_hand=excluded.qty_on_hand, avg_cost=excluded.avg_cost;
insert into materials (id, sku, name, category, unit, min_stock, max_stock, unit_price, lead_time_days, abc_class, default_supplier)
values (lsi_id('mat:M002'), 'PLT-SP-12', 'Steel Plate SPHC 12 mm (1.2 x 2.4 m)', 'Plate & Steel', 'Lembar', 25, 120, 3250000, 7, 'A', lsi_id('sup:S001'))
on conflict (sku) do update set name=excluded.name, unit_price=excluded.unit_price, min_stock=excluded.min_stock, max_stock=excluded.max_stock;
insert into stock_balances (material_id, warehouse_id, qty_on_hand, avg_cost)
values (lsi_id('mat:M002'), lsi_id('wh:W1'), 18, 3250000)
on conflict (material_id, warehouse_id) do update set qty_on_hand=excluded.qty_on_hand, avg_cost=excluded.avg_cost;
insert into materials (id, sku, name, category, unit, min_stock, max_stock, unit_price, lead_time_days, abc_class, default_supplier)
values (lsi_id('mat:M003'), 'PIP-SCH40-4', 'Pipa SCH40 ø 4 inch x 6 m', 'Piping', 'Batang', 40, 200, 1650000, 10, 'A', lsi_id('sup:S002'))
on conflict (sku) do update set name=excluded.name, unit_price=excluded.unit_price, min_stock=excluded.min_stock, max_stock=excluded.max_stock;
insert into stock_balances (material_id, warehouse_id, qty_on_hand, avg_cost)
values (lsi_id('mat:M003'), lsi_id('wh:W1'), 64, 1650000)
on conflict (material_id, warehouse_id) do update set qty_on_hand=excluded.qty_on_hand, avg_cost=excluded.avg_cost;
insert into materials (id, sku, name, category, unit, min_stock, max_stock, unit_price, lead_time_days, abc_class, default_supplier)
values (lsi_id('mat:M004'), 'PIP-SCH40-2', 'Pipa SCH40 ø 2 inch x 6 m', 'Piping', 'Batang', 60, 260, 720000, 10, 'B', lsi_id('sup:S002'))
on conflict (sku) do update set name=excluded.name, unit_price=excluded.unit_price, min_stock=excluded.min_stock, max_stock=excluded.max_stock;
insert into stock_balances (material_id, warehouse_id, qty_on_hand, avg_cost)
values (lsi_id('mat:M004'), lsi_id('wh:W2'), 118, 720000)
on conflict (material_id, warehouse_id) do update set qty_on_hand=excluded.qty_on_hand, avg_cost=excluded.avg_cost;
insert into materials (id, sku, name, category, unit, min_stock, max_stock, unit_price, lead_time_days, abc_class, default_supplier)
values (lsi_id('mat:M005'), 'VLV-GT-4', 'Gate Valve Cast Iron ø 4 inch PN16', 'Valve & Fitting', 'Pcs', 15, 60, 2850000, 14, 'A', lsi_id('sup:S003'))
on conflict (sku) do update set name=excluded.name, unit_price=excluded.unit_price, min_stock=excluded.min_stock, max_stock=excluded.max_stock;
insert into stock_balances (material_id, warehouse_id, qty_on_hand, avg_cost)
values (lsi_id('mat:M005'), lsi_id('wh:W1'), 12, 2850000)
on conflict (material_id, warehouse_id) do update set qty_on_hand=excluded.qty_on_hand, avg_cost=excluded.avg_cost;
insert into materials (id, sku, name, category, unit, min_stock, max_stock, unit_price, lead_time_days, abc_class, default_supplier)
values (lsi_id('mat:M006'), 'VLV-GB-2', 'Globe Valve Bronze ø 2 inch', 'Valve & Fitting', 'Pcs', 20, 80, 1150000, 14, 'B', lsi_id('sup:S003'))
on conflict (sku) do update set name=excluded.name, unit_price=excluded.unit_price, min_stock=excluded.min_stock, max_stock=excluded.max_stock;
insert into stock_balances (material_id, warehouse_id, qty_on_hand, avg_cost)
values (lsi_id('mat:M006'), lsi_id('wh:W2'), 34, 1150000)
on conflict (material_id, warehouse_id) do update set qty_on_hand=excluded.qty_on_hand, avg_cost=excluded.avg_cost;
insert into materials (id, sku, name, category, unit, min_stock, max_stock, unit_price, lead_time_days, abc_class, default_supplier)
values (lsi_id('mat:M007'), 'CON-EPO-20', 'Epoxy Primer Zinc Rich 20 L', 'Coating', 'Pail', 40, 160, 3250000, 5, 'A', lsi_id('sup:S004'))
on conflict (sku) do update set name=excluded.name, unit_price=excluded.unit_price, min_stock=excluded.min_stock, max_stock=excluded.max_stock;
insert into stock_balances (material_id, warehouse_id, qty_on_hand, avg_cost)
values (lsi_id('mat:M007'), lsi_id('wh:W1'), 26, 3250000)
on conflict (material_id, warehouse_id) do update set qty_on_hand=excluded.qty_on_hand, avg_cost=excluded.avg_cost;
insert into materials (id, sku, name, category, unit, min_stock, max_stock, unit_price, lead_time_days, abc_class, default_supplier)
values (lsi_id('mat:M008'), 'CON-AF-20', 'Anti Fouling Paint 20 L', 'Coating', 'Pail', 35, 150, 2850000, 5, 'A', lsi_id('sup:S004'))
on conflict (sku) do update set name=excluded.name, unit_price=excluded.unit_price, min_stock=excluded.min_stock, max_stock=excluded.max_stock;
insert into stock_balances (material_id, warehouse_id, qty_on_hand, avg_cost)
values (lsi_id('mat:M008'), lsi_id('wh:W1'), 58, 2850000)
on conflict (material_id, warehouse_id) do update set qty_on_hand=excluded.qty_on_hand, avg_cost=excluded.avg_cost;
insert into materials (id, sku, name, category, unit, min_stock, max_stock, unit_price, lead_time_days, abc_class, default_supplier)
values (lsi_id('mat:M009'), 'CON-THN-20', 'Thinner A Special 20 L', 'Coating', 'Pail', 40, 200, 780000, 3, 'B', lsi_id('sup:S004'))
on conflict (sku) do update set name=excluded.name, unit_price=excluded.unit_price, min_stock=excluded.min_stock, max_stock=excluded.max_stock;
insert into stock_balances (material_id, warehouse_id, qty_on_hand, avg_cost)
values (lsi_id('mat:M009'), lsi_id('wh:W2'), 88, 780000)
on conflict (material_id, warehouse_id) do update set qty_on_hand=excluded.qty_on_hand, avg_cost=excluded.avg_cost;
insert into materials (id, sku, name, category, unit, min_stock, max_stock, unit_price, lead_time_days, abc_class, default_supplier)
values (lsi_id('mat:M010'), 'ABS-GRN-25', 'Abrasive Steel Grit G25 (25 kg)', 'Blasting', 'Sak', 200, 1200, 185000, 4, 'A', lsi_id('sup:S005'))
on conflict (sku) do update set name=excluded.name, unit_price=excluded.unit_price, min_stock=excluded.min_stock, max_stock=excluded.max_stock;
insert into stock_balances (material_id, warehouse_id, qty_on_hand, avg_cost)
values (lsi_id('mat:M010'), lsi_id('wh:W1'), 240, 185000)
on conflict (material_id, warehouse_id) do update set qty_on_hand=excluded.qty_on_hand, avg_cost=excluded.avg_cost;
insert into materials (id, sku, name, category, unit, min_stock, max_stock, unit_price, lead_time_days, abc_class, default_supplier)
values (lsi_id('mat:M011'), 'WLD-ELD-32', 'Electrode E7018 ø 3.2 mm (5 kg)', 'Welding', 'Box', 80, 400, 285000, 3, 'A', lsi_id('sup:S006'))
on conflict (sku) do update set name=excluded.name, unit_price=excluded.unit_price, min_stock=excluded.min_stock, max_stock=excluded.max_stock;
insert into stock_balances (material_id, warehouse_id, qty_on_hand, avg_cost)
values (lsi_id('mat:M011'), lsi_id('wh:W1'), 96, 285000)
on conflict (material_id, warehouse_id) do update set qty_on_hand=excluded.qty_on_hand, avg_cost=excluded.avg_cost;
insert into materials (id, sku, name, category, unit, min_stock, max_stock, unit_price, lead_time_days, abc_class, default_supplier)
values (lsi_id('mat:M012'), 'WLD-WIR-12', 'Welding Wire CO2 ø 1.2 mm (15 kg)', 'Welding', 'Roll', 30, 120, 425000, 3, 'A', lsi_id('sup:S006'))
on conflict (sku) do update set name=excluded.name, unit_price=excluded.unit_price, min_stock=excluded.min_stock, max_stock=excluded.max_stock;
insert into stock_balances (material_id, warehouse_id, qty_on_hand, avg_cost)
values (lsi_id('mat:M012'), lsi_id('wh:W2'), 24, 425000)
on conflict (material_id, warehouse_id) do update set qty_on_hand=excluded.qty_on_hand, avg_cost=excluded.avg_cost;
insert into materials (id, sku, name, category, unit, min_stock, max_stock, unit_price, lead_time_days, abc_class, default_supplier)
values (lsi_id('mat:M013'), 'WLD-GAS-O2', 'Oksigen Gas 6 m³', 'Welding', 'Tabung', 12, 60, 185000, 2, 'B', lsi_id('sup:S007'))
on conflict (sku) do update set name=excluded.name, unit_price=excluded.unit_price, min_stock=excluded.min_stock, max_stock=excluded.max_stock;
insert into stock_balances (material_id, warehouse_id, qty_on_hand, avg_cost)
values (lsi_id('mat:M013'), lsi_id('wh:W1'), 18, 185000)
on conflict (material_id, warehouse_id) do update set qty_on_hand=excluded.qty_on_hand, avg_cost=excluded.avg_cost;
insert into materials (id, sku, name, category, unit, min_stock, max_stock, unit_price, lead_time_days, abc_class, default_supplier)
values (lsi_id('mat:M014'), 'WLD-GAS-LPG', 'LPG Gas 12 kg', 'Welding', 'Tabung', 15, 70, 145000, 2, 'C', lsi_id('sup:S007'))
on conflict (sku) do update set name=excluded.name, unit_price=excluded.unit_price, min_stock=excluded.min_stock, max_stock=excluded.max_stock;
insert into stock_balances (material_id, warehouse_id, qty_on_hand, avg_cost)
values (lsi_id('mat:M014'), lsi_id('wh:W1'), 22, 145000)
on conflict (material_id, warehouse_id) do update set qty_on_hand=excluded.qty_on_hand, avg_cost=excluded.avg_cost;
insert into materials (id, sku, name, category, unit, min_stock, max_stock, unit_price, lead_time_days, abc_class, default_supplier)
values (lsi_id('mat:M015'), 'SAF-HLM-WHT', 'Safety Helmet Putih (SNI)', 'Safety (K3)', 'Pcs', 30, 150, 85000, 5, 'C', lsi_id('sup:S008'))
on conflict (sku) do update set name=excluded.name, unit_price=excluded.unit_price, min_stock=excluded.min_stock, max_stock=excluded.max_stock;
insert into stock_balances (material_id, warehouse_id, qty_on_hand, avg_cost)
values (lsi_id('mat:M015'), lsi_id('wh:W1'), 42, 85000)
on conflict (material_id, warehouse_id) do update set qty_on_hand=excluded.qty_on_hand, avg_cost=excluded.avg_cost;
insert into materials (id, sku, name, category, unit, min_stock, max_stock, unit_price, lead_time_days, abc_class, default_supplier)
values (lsi_id('mat:M016'), 'SAF-SHO-42', 'Safety Shoes 42 (SNI)', 'Safety (K3)', 'Pasang', 30, 120, 285000, 5, 'C', lsi_id('sup:S008'))
on conflict (sku) do update set name=excluded.name, unit_price=excluded.unit_price, min_stock=excluded.min_stock, max_stock=excluded.max_stock;
insert into stock_balances (material_id, warehouse_id, qty_on_hand, avg_cost)
values (lsi_id('mat:M016'), lsi_id('wh:W1'), 28, 285000)
on conflict (material_id, warehouse_id) do update set qty_on_hand=excluded.qty_on_hand, avg_cost=excluded.avg_cost;
insert into materials (id, sku, name, category, unit, min_stock, max_stock, unit_price, lead_time_days, abc_class, default_supplier)
values (lsi_id('mat:M017'), 'SAF-HRN-FULL', 'Full Body Harness Double Lanyard', 'Safety (K3)', 'Pcs', 20, 80, 485000, 5, 'B', lsi_id('sup:S008'))
on conflict (sku) do update set name=excluded.name, unit_price=excluded.unit_price, min_stock=excluded.min_stock, max_stock=excluded.max_stock;
insert into stock_balances (material_id, warehouse_id, qty_on_hand, avg_cost)
values (lsi_id('mat:M017'), lsi_id('wh:W2'), 16, 485000)
on conflict (material_id, warehouse_id) do update set qty_on_hand=excluded.qty_on_hand, avg_cost=excluded.avg_cost;
insert into materials (id, sku, name, category, unit, min_stock, max_stock, unit_price, lead_time_days, abc_class, default_supplier)
values (lsi_id('mat:M018'), 'SAF-RSP-N95', 'Respirator Blasting (Full Face)', 'Safety (K3)', 'Pcs', 10, 40, 1250000, 7, 'B', lsi_id('sup:S008'))
on conflict (sku) do update set name=excluded.name, unit_price=excluded.unit_price, min_stock=excluded.min_stock, max_stock=excluded.max_stock;
insert into stock_balances (material_id, warehouse_id, qty_on_hand, avg_cost)
values (lsi_id('mat:M018'), lsi_id('wh:W1'), 8, 1250000)
on conflict (material_id, warehouse_id) do update set qty_on_hand=excluded.qty_on_hand, avg_cost=excluded.avg_cost;
insert into materials (id, sku, name, category, unit, min_stock, max_stock, unit_price, lead_time_days, abc_class, default_supplier)
values (lsi_id('mat:M019'), 'MAC-IMP-PMP', 'Impeller Pompa Bintang Bronze (spare)', 'Spare Part', 'Pcs', 3, 15, 4250000, 21, 'A', lsi_id('sup:S009'))
on conflict (sku) do update set name=excluded.name, unit_price=excluded.unit_price, min_stock=excluded.min_stock, max_stock=excluded.max_stock;
insert into stock_balances (material_id, warehouse_id, qty_on_hand, avg_cost)
values (lsi_id('mat:M019'), lsi_id('wh:W1'), 4, 4250000)
on conflict (material_id, warehouse_id) do update set qty_on_hand=excluded.qty_on_hand, avg_cost=excluded.avg_cost;
insert into materials (id, sku, name, category, unit, min_stock, max_stock, unit_price, lead_time_days, abc_class, default_supplier)
values (lsi_id('mat:M020'), 'MAC-BRG-6208', 'Bearing SKF 6208 C3', 'Spare Part', 'Pcs', 10, 50, 385000, 7, 'B', lsi_id('sup:S009'))
on conflict (sku) do update set name=excluded.name, unit_price=excluded.unit_price, min_stock=excluded.min_stock, max_stock=excluded.max_stock;
insert into stock_balances (material_id, warehouse_id, qty_on_hand, avg_cost)
values (lsi_id('mat:M020'), lsi_id('wh:W1'), 14, 385000)
on conflict (material_id, warehouse_id) do update set qty_on_hand=excluded.qty_on_hand, avg_cost=excluded.avg_cost;
insert into materials (id, sku, name, category, unit, min_stock, max_stock, unit_price, lead_time_days, abc_class, default_supplier)
values (lsi_id('mat:M021'), 'MAC-SEA-ME', 'Gasket Set Main Engine (per set)', 'Spare Part', 'Set', 4, 20, 6850000, 30, 'A', lsi_id('sup:S009'))
on conflict (sku) do update set name=excluded.name, unit_price=excluded.unit_price, min_stock=excluded.min_stock, max_stock=excluded.max_stock;
insert into stock_balances (material_id, warehouse_id, qty_on_hand, avg_cost)
values (lsi_id('mat:M021'), lsi_id('wh:W1'), 3, 6850000)
on conflict (material_id, warehouse_id) do update set qty_on_hand=excluded.qty_on_hand, avg_cost=excluded.avg_cost;
insert into materials (id, sku, name, category, unit, min_stock, max_stock, unit_price, lead_time_days, abc_class, default_supplier)
values (lsi_id('mat:M022'), 'TRD-PMP-2', 'Pompa Air Diesel 2 inch (Trading)', 'Trading Product', 'Unit', 3, 20, 4850000, 14, 'B', lsi_id('sup:S010'))
on conflict (sku) do update set name=excluded.name, unit_price=excluded.unit_price, min_stock=excluded.min_stock, max_stock=excluded.max_stock;
insert into stock_balances (material_id, warehouse_id, qty_on_hand, avg_cost)
values (lsi_id('mat:M022'), lsi_id('wh:W4'), 6, 4850000)
on conflict (material_id, warehouse_id) do update set qty_on_hand=excluded.qty_on_hand, avg_cost=excluded.avg_cost;
insert into materials (id, sku, name, category, unit, min_stock, max_stock, unit_price, lead_time_days, abc_class, default_supplier)
values (lsi_id('mat:M023'), 'TRD-GEN-5K', 'Genset Silent 5 kVA (Trading)', 'Trading Product', 'Unit', 2, 12, 12500000, 21, 'A', lsi_id('sup:S010'))
on conflict (sku) do update set name=excluded.name, unit_price=excluded.unit_price, min_stock=excluded.min_stock, max_stock=excluded.max_stock;
insert into stock_balances (material_id, warehouse_id, qty_on_hand, avg_cost)
values (lsi_id('mat:M023'), lsi_id('wh:W4'), 3, 12500000)
on conflict (material_id, warehouse_id) do update set qty_on_hand=excluded.qty_on_hand, avg_cost=excluded.avg_cost;
insert into materials (id, sku, name, category, unit, min_stock, max_stock, unit_price, lead_time_days, abc_class, default_supplier)
values (lsi_id('mat:M024'), 'TRD-WNC-HD', 'Hydraulic Winch 5 Ton (Trading)', 'Trading Product', 'Unit', 2, 8, 38500000, 30, 'A', lsi_id('sup:S010'))
on conflict (sku) do update set name=excluded.name, unit_price=excluded.unit_price, min_stock=excluded.min_stock, max_stock=excluded.max_stock;
insert into stock_balances (material_id, warehouse_id, qty_on_hand, avg_cost)
values (lsi_id('mat:M024'), lsi_id('wh:W4'), 2, 38500000)
on conflict (material_id, warehouse_id) do update set qty_on_hand=excluded.qty_on_hand, avg_cost=excluded.avg_cost;
insert into materials (id, sku, name, category, unit, min_stock, max_stock, unit_price, lead_time_days, abc_class, default_supplier)
values (lsi_id('mat:M025'), 'CIV-SEM-50', 'Semen Portland 50 kg', 'Civil Material', 'Sak', 100, 600, 72000, 3, 'C', lsi_id('sup:S011'))
on conflict (sku) do update set name=excluded.name, unit_price=excluded.unit_price, min_stock=excluded.min_stock, max_stock=excluded.max_stock;
insert into stock_balances (material_id, warehouse_id, qty_on_hand, avg_cost)
values (lsi_id('mat:M025'), lsi_id('wh:W2'), 180, 72000)
on conflict (material_id, warehouse_id) do update set qty_on_hand=excluded.qty_on_hand, avg_cost=excluded.avg_cost;
insert into materials (id, sku, name, category, unit, min_stock, max_stock, unit_price, lead_time_days, abc_class, default_supplier)
values (lsi_id('mat:M026'), 'CIV-BSI-D10', 'Besi Beton D10 x 12 m', 'Civil Material', 'Batang', 100, 500, 89000, 4, 'C', lsi_id('sup:S011'))
on conflict (sku) do update set name=excluded.name, unit_price=excluded.unit_price, min_stock=excluded.min_stock, max_stock=excluded.max_stock;
insert into stock_balances (material_id, warehouse_id, qty_on_hand, avg_cost)
values (lsi_id('mat:M026'), lsi_id('wh:W2'), 145, 89000)
on conflict (material_id, warehouse_id) do update set qty_on_hand=excluded.qty_on_hand, avg_cost=excluded.avg_cost;
insert into materials (id, sku, name, category, unit, min_stock, max_stock, unit_price, lead_time_days, abc_class, default_supplier)
values (lsi_id('mat:M027'), 'CON-PUT-WHT', 'Top Coat Polyurethane White 20 L', 'Coating', 'Pail', 25, 120, 2450000, 5, 'B', lsi_id('sup:S004'))
on conflict (sku) do update set name=excluded.name, unit_price=excluded.unit_price, min_stock=excluded.min_stock, max_stock=excluded.max_stock;
insert into stock_balances (material_id, warehouse_id, qty_on_hand, avg_cost)
values (lsi_id('mat:M027'), lsi_id('wh:W1'), 34, 2450000)
on conflict (material_id, warehouse_id) do update set qty_on_hand=excluded.qty_on_hand, avg_cost=excluded.avg_cost;
insert into materials (id, sku, name, category, unit, min_stock, max_stock, unit_price, lead_time_days, abc_class, default_supplier)
values (lsi_id('mat:M028'), 'PIP-ELB-4', 'Elbow 90° ø 4 inch SCH40', 'Valve & Fitting', 'Pcs', 20, 100, 385000, 10, 'B', lsi_id('sup:S002'))
on conflict (sku) do update set name=excluded.name, unit_price=excluded.unit_price, min_stock=excluded.min_stock, max_stock=excluded.max_stock;
insert into stock_balances (material_id, warehouse_id, qty_on_hand, avg_cost)
values (lsi_id('mat:M028'), lsi_id('wh:W1'), 22, 385000)
on conflict (material_id, warehouse_id) do update set qty_on_hand=excluded.qty_on_hand, avg_cost=excluded.avg_cost;
-- 8. PROYEK -----------------------------------------------------------
insert into projects (id, code, name, customer_id, type, status, contract_value, budget, spent, progress, start_date, end_date, pm_id, sm_id, mandor_id, location, scope)
values (lsi_id('prj:P001'), 'PRJ-2026-041', 'Docking Repair KM. Samudra Line 3', lsi_id('cus:C001'), 'Ship Repair', 'berjalan', 3850000000, 2980000000, 2145000000, 68, '2026-10-06', '2026-12-20', lsi_id('emp:E008'), lsi_id('emp:E009'), lsi_id('emp:E010'), 'Dock Pantai Lamongan', array['Scraping & Blasting SA 2.5', 'Painting 3x Coating', 'Deck Replating 12 plate', 'Overhaul Auxiliary Engine', 'Valve Installation 18 pcs']::text[])
on conflict (code) do update set name=excluded.name, status=excluded.status, contract_value=excluded.contract_value, budget=excluded.budget, spent=excluded.spent, progress=excluded.progress;
insert into milestones (id, project_id, name, weight, due_date, is_done)
values (lsi_id('ms:P001:0'), lsi_id('prj:P001'), 'Mobilisasi & Dokumen', 5, '2026-10-06', true) on conflict (id) do nothing;
insert into milestones (id, project_id, name, weight, due_date, is_done)
values (lsi_id('ms:P001:1'), lsi_id('prj:P001'), 'Blasting 100%', 20, '2026-10-24', true) on conflict (id) do nothing;
insert into milestones (id, project_id, name, weight, due_date, is_done)
values (lsi_id('ms:P001:2'), lsi_id('prj:P001'), 'Coating 1st & 2nd Layer', 20, '2026-11-08', true) on conflict (id) do nothing;
insert into milestones (id, project_id, name, weight, due_date, is_done)
values (lsi_id('ms:P001:3'), lsi_id('prj:P001'), 'Replating Selesai', 25, '2026-11-25', true) on conflict (id) do nothing;
insert into milestones (id, project_id, name, weight, due_date, is_done)
values (lsi_id('ms:P001:4'), lsi_id('prj:P001'), 'Overhaul AE', 15, '2026-12-05', false) on conflict (id) do nothing;
insert into milestones (id, project_id, name, weight, due_date, is_done)
values (lsi_id('ms:P001:5'), lsi_id('prj:P001'), 'Sea Trial & Handover', 15, '2026-12-20', false) on conflict (id) do nothing;
insert into project_issues (id, project_id, title, severity, status, created_at)
values (lsi_id('iss:P001:0'), lsi_id('prj:P001'), 'Cuaca hujan 3 hari — blasting terhenti', 'Medium', 'selesai', '2026-10-19'::timestamptz) on conflict (id) do nothing;
insert into project_issues (id, project_id, title, severity, status, created_at)
values (lsi_id('iss:P001:1'), lsi_id('prj:P001'), 'Keterlambatan supply plate 10mm (PO-0891)', 'High', 'terbuka', '2026-11-27'::timestamptz) on conflict (id) do nothing;
insert into project_issues (id, project_id, title, severity, status, created_at)
values (lsi_id('iss:P001:2'), lsi_id('prj:P001'), 'Akses scaffold area bottom terbatas', 'Low', 'terbuka', '2026-11-30'::timestamptz) on conflict (id) do nothing;
insert into progress_snapshots (project_id, week_no, snapshot_date, planned_pct, actual_pct)
values (lsi_id('prj:P001'), 1, '2026-10-06'::date + 7, least(2 * 1.12, 100), 2)
on conflict (project_id, snapshot_date) do nothing;
insert into progress_snapshots (project_id, week_no, snapshot_date, planned_pct, actual_pct)
values (lsi_id('prj:P001'), 2, '2026-10-06'::date + 14, least(8 * 1.12, 100), 8)
on conflict (project_id, snapshot_date) do nothing;
insert into progress_snapshots (project_id, week_no, snapshot_date, planned_pct, actual_pct)
values (lsi_id('prj:P001'), 3, '2026-10-06'::date + 21, least(18 * 1.12, 100), 18)
on conflict (project_id, snapshot_date) do nothing;
insert into progress_snapshots (project_id, week_no, snapshot_date, planned_pct, actual_pct)
values (lsi_id('prj:P001'), 4, '2026-10-06'::date + 28, least(28 * 1.12, 100), 28)
on conflict (project_id, snapshot_date) do nothing;
insert into progress_snapshots (project_id, week_no, snapshot_date, planned_pct, actual_pct)
values (lsi_id('prj:P001'), 5, '2026-10-06'::date + 35, least(38 * 1.12, 100), 38)
on conflict (project_id, snapshot_date) do nothing;
insert into progress_snapshots (project_id, week_no, snapshot_date, planned_pct, actual_pct)
values (lsi_id('prj:P001'), 6, '2026-10-06'::date + 42, least(47 * 1.12, 100), 47)
on conflict (project_id, snapshot_date) do nothing;
insert into progress_snapshots (project_id, week_no, snapshot_date, planned_pct, actual_pct)
values (lsi_id('prj:P001'), 7, '2026-10-06'::date + 49, least(58 * 1.12, 100), 58)
on conflict (project_id, snapshot_date) do nothing;
insert into progress_snapshots (project_id, week_no, snapshot_date, planned_pct, actual_pct)
values (lsi_id('prj:P001'), 8, '2026-10-06'::date + 56, least(68 * 1.12, 100), 68)
on conflict (project_id, snapshot_date) do nothing;
insert into projects (id, code, name, customer_id, type, status, contract_value, budget, spent, progress, start_date, end_date, pm_id, sm_id, mandor_id, location, scope)
values (lsi_id('prj:P002'), 'PRJ-2026-042', 'Overhaul Engine & Valve Installation KM. Dumas 12', lsi_id('cus:C002'), 'Ship Repair', 'berjalan', 2450000000, 1780000000, 1690000000, 92, '2026-09-15', '2026-12-10', lsi_id('emp:E008'), lsi_id('emp:E009'), lsi_id('emp:E011'), 'Dumas Tanjung Perak, Surabaya', array['Overhaul Main Engine', 'Overhaul Pompa Bintang 2 unit', 'Valve Installation', 'Piping Repair']::text[])
on conflict (code) do update set name=excluded.name, status=excluded.status, contract_value=excluded.contract_value, budget=excluded.budget, spent=excluded.spent, progress=excluded.progress;
insert into milestones (id, project_id, name, weight, due_date, is_done)
values (lsi_id('ms:P002:0'), lsi_id('prj:P002'), 'Disassembly ME', 20, '2026-09-28', true) on conflict (id) do nothing;
insert into milestones (id, project_id, name, weight, due_date, is_done)
values (lsi_id('ms:P002:1'), lsi_id('prj:P002'), 'Overhaul Pompa Bintang', 25, '2026-10-20', true) on conflict (id) do nothing;
insert into milestones (id, project_id, name, weight, due_date, is_done)
values (lsi_id('ms:P002:2'), lsi_id('prj:P002'), 'Piping Repair', 20, '2026-11-10', true) on conflict (id) do nothing;
insert into milestones (id, project_id, name, weight, due_date, is_done)
values (lsi_id('ms:P002:3'), lsi_id('prj:P002'), 'Re-assembly & Alignment', 20, '2026-11-28', true) on conflict (id) do nothing;
insert into milestones (id, project_id, name, weight, due_date, is_done)
values (lsi_id('ms:P002:4'), lsi_id('prj:P002'), 'Commissioning & Handover', 15, '2026-12-10', false) on conflict (id) do nothing;
insert into project_issues (id, project_id, title, severity, status, created_at)
values (lsi_id('iss:P002:0'), lsi_id('prj:P002'), 'Spare part bearing ship delay 5 hari', 'Medium', 'selesai', '2026-10-14'::timestamptz) on conflict (id) do nothing;
insert into progress_snapshots (project_id, week_no, snapshot_date, planned_pct, actual_pct)
values (lsi_id('prj:P002'), 1, '2026-09-15'::date + 7, least(5 * 1.12, 100), 5)
on conflict (project_id, snapshot_date) do nothing;
insert into progress_snapshots (project_id, week_no, snapshot_date, planned_pct, actual_pct)
values (lsi_id('prj:P002'), 2, '2026-09-15'::date + 14, least(15 * 1.12, 100), 15)
on conflict (project_id, snapshot_date) do nothing;
insert into progress_snapshots (project_id, week_no, snapshot_date, planned_pct, actual_pct)
values (lsi_id('prj:P002'), 3, '2026-09-15'::date + 21, least(30 * 1.12, 100), 30)
on conflict (project_id, snapshot_date) do nothing;
insert into progress_snapshots (project_id, week_no, snapshot_date, planned_pct, actual_pct)
values (lsi_id('prj:P002'), 4, '2026-09-15'::date + 28, least(45 * 1.12, 100), 45)
on conflict (project_id, snapshot_date) do nothing;
insert into progress_snapshots (project_id, week_no, snapshot_date, planned_pct, actual_pct)
values (lsi_id('prj:P002'), 5, '2026-09-15'::date + 35, least(60 * 1.12, 100), 60)
on conflict (project_id, snapshot_date) do nothing;
insert into progress_snapshots (project_id, week_no, snapshot_date, planned_pct, actual_pct)
values (lsi_id('prj:P002'), 6, '2026-09-15'::date + 42, least(72 * 1.12, 100), 72)
on conflict (project_id, snapshot_date) do nothing;
insert into progress_snapshots (project_id, week_no, snapshot_date, planned_pct, actual_pct)
values (lsi_id('prj:P002'), 7, '2026-09-15'::date + 49, least(85 * 1.12, 100), 85)
on conflict (project_id, snapshot_date) do nothing;
insert into progress_snapshots (project_id, week_no, snapshot_date, planned_pct, actual_pct)
values (lsi_id('prj:P002'), 8, '2026-09-15'::date + 56, least(92 * 1.12, 100), 92)
on conflict (project_id, snapshot_date) do nothing;
insert into projects (id, code, name, customer_id, type, status, contract_value, budget, spent, progress, start_date, end_date, pm_id, sm_id, mandor_id, location, scope)
values (lsi_id('prj:P003'), 'PRJ-2026-043', 'Fabrikasi Hull Block & Coating TB. Adiluhung 07', lsi_id('cus:C003'), 'New Building', 'berjalan', 6250000000, 5350000000, 1470000000, 28, '2026-11-03', '2026-04-15', lsi_id('emp:E008'), lsi_id('emp:E005'), lsi_id('emp:E014'), 'Adiluhung, Bangkalan', array['Fabrikasi 4 Hull Block', 'Blasting & Coating', 'Fitting & Welding 6G', 'NDT Test 100%']::text[])
on conflict (code) do update set name=excluded.name, status=excluded.status, contract_value=excluded.contract_value, budget=excluded.budget, spent=excluded.spent, progress=excluded.progress;
insert into milestones (id, project_id, name, weight, due_date, is_done)
values (lsi_id('ms:P003:0'), lsi_id('prj:P003'), 'Engineering & Cutting Plan', 10, '2026-11-15', true) on conflict (id) do nothing;
insert into milestones (id, project_id, name, weight, due_date, is_done)
values (lsi_id('ms:P003:1'), lsi_id('prj:P003'), 'Fabrikasi Block 1-2', 30, '2026-12-20', false) on conflict (id) do nothing;
insert into milestones (id, project_id, name, weight, due_date, is_done)
values (lsi_id('ms:P003:2'), lsi_id('prj:P003'), 'Fabrikasi Block 3-4', 30, '2026-02-10', false) on conflict (id) do nothing;
insert into milestones (id, project_id, name, weight, due_date, is_done)
values (lsi_id('ms:P003:3'), lsi_id('prj:P003'), 'Coating & Finishing', 20, '2026-03-25', false) on conflict (id) do nothing;
insert into milestones (id, project_id, name, weight, due_date, is_done)
values (lsi_id('ms:P003:4'), lsi_id('prj:P003'), 'Handover', 10, '2026-04-15', false) on conflict (id) do nothing;
insert into project_issues (id, project_id, title, severity, status, created_at)
values (lsi_id('iss:P003:0'), lsi_id('prj:P003'), 'Gambar revisi blocking dari owner', 'Medium', 'terbuka', '2026-11-29'::timestamptz) on conflict (id) do nothing;
insert into progress_snapshots (project_id, week_no, snapshot_date, planned_pct, actual_pct)
values (lsi_id('prj:P003'), 1, '2026-11-03'::date + 7, least(3 * 1.12, 100), 3)
on conflict (project_id, snapshot_date) do nothing;
insert into progress_snapshots (project_id, week_no, snapshot_date, planned_pct, actual_pct)
values (lsi_id('prj:P003'), 2, '2026-11-03'::date + 14, least(8 * 1.12, 100), 8)
on conflict (project_id, snapshot_date) do nothing;
insert into progress_snapshots (project_id, week_no, snapshot_date, planned_pct, actual_pct)
values (lsi_id('prj:P003'), 3, '2026-11-03'::date + 21, least(15 * 1.12, 100), 15)
on conflict (project_id, snapshot_date) do nothing;
insert into progress_snapshots (project_id, week_no, snapshot_date, planned_pct, actual_pct)
values (lsi_id('prj:P003'), 4, '2026-11-03'::date + 28, least(22 * 1.12, 100), 22)
on conflict (project_id, snapshot_date) do nothing;
insert into progress_snapshots (project_id, week_no, snapshot_date, planned_pct, actual_pct)
values (lsi_id('prj:P003'), 5, '2026-11-03'::date + 35, least(28 * 1.12, 100), 28)
on conflict (project_id, snapshot_date) do nothing;
insert into projects (id, code, name, customer_id, type, status, contract_value, budget, spent, progress, start_date, end_date, pm_id, sm_id, mandor_id, location, scope)
values (lsi_id('prj:P004'), 'PRJ-2026-044', 'Cleaning Tank & Hydraulic Winch Rekondisi KM. Triton 5', lsi_id('cus:C007'), 'Ship Repair', 'selesai', 1780000000, 1290000000, 1295000000, 100, '2026-07-08', '2026-09-02', lsi_id('emp:E008'), lsi_id('emp:E009'), lsi_id('emp:E011'), 'Tanjung Perak, Surabaya', array['Cleaning Tank 6 kompartemen', 'Rekondisi + Coupling Hydraulic Winch', 'Safety Inspection']::text[])
on conflict (code) do update set name=excluded.name, status=excluded.status, contract_value=excluded.contract_value, budget=excluded.budget, spent=excluded.spent, progress=excluded.progress;
insert into milestones (id, project_id, name, weight, due_date, is_done)
values (lsi_id('ms:P004:0'), lsi_id('prj:P004'), 'Cleaning Tank', 40, '2026-08-01', true) on conflict (id) do nothing;
insert into milestones (id, project_id, name, weight, due_date, is_done)
values (lsi_id('ms:P004:1'), lsi_id('prj:P004'), 'Rekondisi Winch', 40, '2026-08-20', true) on conflict (id) do nothing;
insert into milestones (id, project_id, name, weight, due_date, is_done)
values (lsi_id('ms:P004:2'), lsi_id('prj:P004'), 'Handover + BA', 20, '2026-09-02', true) on conflict (id) do nothing;
insert into project_issues (id, project_id, title, severity, status, created_at)
values (lsi_id('iss:P004:0'), lsi_id('prj:P004'), 'Lumpur tank lebih tebal dari estimasi', 'Medium', 'selesai', '2026-07-22'::timestamptz) on conflict (id) do nothing;
insert into progress_snapshots (project_id, week_no, snapshot_date, planned_pct, actual_pct)
values (lsi_id('prj:P004'), 1, '2026-07-08'::date + 7, least(20 * 1.12, 100), 20)
on conflict (project_id, snapshot_date) do nothing;
insert into progress_snapshots (project_id, week_no, snapshot_date, planned_pct, actual_pct)
values (lsi_id('prj:P004'), 2, '2026-07-08'::date + 14, least(55 * 1.12, 100), 55)
on conflict (project_id, snapshot_date) do nothing;
insert into progress_snapshots (project_id, week_no, snapshot_date, planned_pct, actual_pct)
values (lsi_id('prj:P004'), 3, '2026-07-08'::date + 21, least(80 * 1.12, 100), 80)
on conflict (project_id, snapshot_date) do nothing;
insert into progress_snapshots (project_id, week_no, snapshot_date, planned_pct, actual_pct)
values (lsi_id('prj:P004'), 4, '2026-07-08'::date + 28, least(95 * 1.12, 100), 95)
on conflict (project_id, snapshot_date) do nothing;
insert into progress_snapshots (project_id, week_no, snapshot_date, planned_pct, actual_pct)
values (lsi_id('prj:P004'), 5, '2026-07-08'::date + 35, least(100 * 1.12, 100), 100)
on conflict (project_id, snapshot_date) do nothing;
insert into projects (id, code, name, customer_id, type, status, contract_value, budget, spent, progress, start_date, end_date, pm_id, sm_id, mandor_id, location, scope)
values (lsi_id('prj:P005'), 'PRJ-2026-045', 'Jetty Repair 120 m — Karya Samudera Abadi', lsi_id('cus:C008'), 'General Contractor', 'tender', 4100000000, 3450000000, 0, 0, '2026-01-10', '2026-06-30', lsi_id('emp:E008'), lsi_id('emp:E009'), null, 'Balikpapan', array['Bongkar deck beton 120 m', 'Pile repair 24 titik', 'Casting deck baru', 'Bollard & fender 12 unit']::text[])
on conflict (code) do update set name=excluded.name, status=excluded.status, contract_value=excluded.contract_value, budget=excluded.budget, spent=excluded.spent, progress=excluded.progress;
insert into projects (id, code, name, customer_id, type, status, contract_value, budget, spent, progress, start_date, end_date, pm_id, sm_id, mandor_id, location, scope)
values (lsi_id('prj:P006'), 'PRJ-2026-046', 'Overhaul Pompa Bintang & Piping KM. Bahtera 9', lsi_id('cus:C015'), 'Ship Repair', 'berjalan', 890000000, 640000000, 380000000, 45, '2026-11-10', '2026-01-15', lsi_id('emp:E008'), lsi_id('emp:E005'), lsi_id('emp:E013'), 'Cilacap', array['Overhaul Pompa Bintang 1 unit', 'Piping Repair 24 m', 'Valve Installation 6 pcs']::text[])
on conflict (code) do update set name=excluded.name, status=excluded.status, contract_value=excluded.contract_value, budget=excluded.budget, spent=excluded.spent, progress=excluded.progress;
insert into milestones (id, project_id, name, weight, due_date, is_done)
values (lsi_id('ms:P006:0'), lsi_id('prj:P006'), 'Disassembly', 20, '2026-11-20', true) on conflict (id) do nothing;
insert into milestones (id, project_id, name, weight, due_date, is_done)
values (lsi_id('ms:P006:1'), lsi_id('prj:P006'), 'Machining & Rekondisi', 40, '2026-12-15', false) on conflict (id) do nothing;
insert into milestones (id, project_id, name, weight, due_date, is_done)
values (lsi_id('ms:P006:2'), lsi_id('prj:P006'), 'Instalasi & Test', 30, '2026-01-05', false) on conflict (id) do nothing;
insert into milestones (id, project_id, name, weight, due_date, is_done)
values (lsi_id('ms:P006:3'), lsi_id('prj:P006'), 'Handover', 10, '2026-01-15', false) on conflict (id) do nothing;
insert into progress_snapshots (project_id, week_no, snapshot_date, planned_pct, actual_pct)
values (lsi_id('prj:P006'), 1, '2026-11-10'::date + 7, least(5 * 1.12, 100), 5)
on conflict (project_id, snapshot_date) do nothing;
insert into progress_snapshots (project_id, week_no, snapshot_date, planned_pct, actual_pct)
values (lsi_id('prj:P006'), 2, '2026-11-10'::date + 14, least(18 * 1.12, 100), 18)
on conflict (project_id, snapshot_date) do nothing;
insert into progress_snapshots (project_id, week_no, snapshot_date, planned_pct, actual_pct)
values (lsi_id('prj:P006'), 3, '2026-11-10'::date + 21, least(30 * 1.12, 100), 30)
on conflict (project_id, snapshot_date) do nothing;
insert into progress_snapshots (project_id, week_no, snapshot_date, planned_pct, actual_pct)
values (lsi_id('prj:P006'), 4, '2026-11-10'::date + 28, least(38 * 1.12, 100), 38)
on conflict (project_id, snapshot_date) do nothing;
insert into progress_snapshots (project_id, week_no, snapshot_date, planned_pct, actual_pct)
values (lsi_id('prj:P006'), 5, '2026-11-10'::date + 35, least(45 * 1.12, 100), 45)
on conflict (project_id, snapshot_date) do nothing;
insert into projects (id, code, name, customer_id, type, status, contract_value, budget, spent, progress, start_date, end_date, pm_id, sm_id, mandor_id, location, scope)
values (lsi_id('prj:P007'), 'PRJ-2026-047', 'New Building Hull Block Coating — Galangan Riau', lsi_id('cus:C010'), 'New Building', 'penawaran', 1250000000, 980000000, 0, 0, '2026-01-05', '2026-03-30', lsi_id('emp:E008'), lsi_id('emp:E005'), null, 'Batam', array['Blasting SA 2.5', 'Coating Epoxy 3 layer', 'NDFT Check']::text[])
on conflict (code) do update set name=excluded.name, status=excluded.status, contract_value=excluded.contract_value, budget=excluded.budget, spent=excluded.spent, progress=excluded.progress;

-- 9. RAB (template pekerjaan dipasang ke P001 & P002) ------------------
insert into rab_headers (id, project_id, code, title, version, status, created_by)
values (lsi_id('rab:P001'), lsi_id('prj:P001'), 'RAB-041', 'RAB Docking Repair KM. Samudra Line 3', 2, 'disetujui', lsi_id('emp:E017')),
       (lsi_id('rab:P002'), lsi_id('prj:P002'), 'RAB-042', 'RAB Overhaul Engine KM. Dumas 12', 1, 'disetujui', lsi_id('emp:E017'))
on conflict (code) do nothing;
insert into rab_items (id, rab_id, group_name, code, description, unit, volume, unit_price, coef_material, coef_labor, coef_equip, sort_order)
values (lsi_id('rabi:0'), lsi_id('rab:P001'), 'A. PEKERJAAN PERSIAPAN', 'A.01', 'Mobilisasi & demobilisasi tenaga kerja + alat', 'ls', 1, 38500000, 0.15, 0.75, 0.1, 0)
on conflict (id) do nothing;
insert into rab_items (id, rab_id, group_name, code, description, unit, volume, unit_price, coef_material, coef_labor, coef_equip, sort_order)
values (lsi_id('rabi:1'), lsi_id('rab:P001'), 'A. PEKERJAAN PERSIAPAN', 'A.02', 'Pembersihan area & docking/blok kayu', 'ls', 1, 22000000, 0.35, 0.55, 0.1, 1)
on conflict (id) do nothing;
insert into rab_items (id, rab_id, group_name, code, description, unit, volume, unit_price, coef_material, coef_labor, coef_equip, sort_order)
values (lsi_id('rabi:2'), lsi_id('rab:P001'), 'A. PEKERJAAN PERSIAPAN', 'A.03', 'Scaffolding & safety platform', 'm2', 420, 85000, 0.55, 0.4, 0.05, 2)
on conflict (id) do nothing;
insert into rab_items (id, rab_id, group_name, code, description, unit, volume, unit_price, coef_material, coef_labor, coef_equip, sort_order)
values (lsi_id('rabi:3'), lsi_id('rab:P001'), 'B. PEKERJAAN BLASTING & PAINTING', 'B.01', 'Scraping + Blasting SA 2.5 (hull & bottom)', 'm2', 1850, 65000, 0.28, 0.52, 0.2, 3)
on conflict (id) do nothing;
insert into rab_items (id, rab_id, group_name, code, description, unit, volume, unit_price, coef_material, coef_labor, coef_equip, sort_order)
values (lsi_id('rabi:4'), lsi_id('rab:P001'), 'B. PEKERJAAN BLASTING & PAINTING', 'B.02', 'Coating Epoxy Primer 75 µm (1 layer)', 'm2', 1850, 42000, 0.6, 0.35, 0.05, 4)
on conflict (id) do nothing;
insert into rab_items (id, rab_id, group_name, code, description, unit, volume, unit_price, coef_material, coef_labor, coef_equip, sort_order)
values (lsi_id('rabi:5'), lsi_id('rab:P001'), 'B. PEKERJAAN BLASTING & PAINTING', 'B.03', 'Anti Fouling Paint 2 layer', 'm2', 1850, 58000, 0.62, 0.34, 0.04, 5)
on conflict (id) do nothing;
insert into rab_items (id, rab_id, group_name, code, description, unit, volume, unit_price, coef_material, coef_labor, coef_equip, sort_order)
values (lsi_id('rabi:6'), lsi_id('rab:P001'), 'B. PEKERJAAN BLASTING & PAINTING', 'B.04', 'NDFT / DFT Check & laporan QC', 'ls', 1, 18500000, 0.1, 0.8, 0.1, 6)
on conflict (id) do nothing;
insert into rab_items (id, rab_id, group_name, code, description, unit, volume, unit_price, coef_material, coef_labor, coef_equip, sort_order)
values (lsi_id('rabi:7'), lsi_id('rab:P001'), 'C. PEKERJAAN REPLATING & PIPING', 'C.01', 'Deck Replating 10 mm (potong, fit, las)', 'm2', 84, 1250000, 0.58, 0.32, 0.1, 7)
on conflict (id) do nothing;
insert into rab_items (id, rab_id, group_name, code, description, unit, volume, unit_price, coef_material, coef_labor, coef_equip, sort_order)
values (lsi_id('rabi:8'), lsi_id('rab:P001'), 'C. PEKERJAAN REPLATING & PIPING', 'C.02', 'Piping Repair STPG 370 ø 4 inch', 'm', 68, 685000, 0.62, 0.3, 0.08, 8)
on conflict (id) do nothing;
insert into rab_items (id, rab_id, group_name, code, description, unit, volume, unit_price, coef_material, coef_labor, coef_equip, sort_order)
values (lsi_id('rabi:9'), lsi_id('rab:P001'), 'C. PEKERJAAN REPLATING & PIPING', 'C.03', 'Valve Installation (Gate/Globe) 2-4 inch', 'pcs', 18, 2850000, 0.7, 0.25, 0.05, 9)
on conflict (id) do nothing;
insert into rab_items (id, rab_id, group_name, code, description, unit, volume, unit_price, coef_material, coef_labor, coef_equip, sort_order)
values (lsi_id('rabi:10'), lsi_id('rab:P001'), 'C. PEKERJAAN REPLATING & PIPING', 'C.04', 'NDT Test (UT + PT) 100%', 'titik', 120, 145000, 0.08, 0.32, 0.6, 10)
on conflict (id) do nothing;
insert into rab_items (id, rab_id, group_name, code, description, unit, volume, unit_price, coef_material, coef_labor, coef_equip, sort_order)
values (lsi_id('rabi:11'), lsi_id('rab:P001'), 'D. PEKERJAAN OVERHAUL MESIN', 'D.01', 'Overhaul Auxiliary Engine (disassembly s/d test)', 'unit', 1, 285000000, 0.52, 0.3, 0.18, 11)
on conflict (id) do nothing;
insert into rab_items (id, rab_id, group_name, code, description, unit, volume, unit_price, coef_material, coef_labor, coef_equip, sort_order)
values (lsi_id('rabi:12'), lsi_id('rab:P001'), 'D. PEKERJAAN OVERHAUL MESIN', 'D.02', 'Overhaul Pompa Bintang (Impeller + casing)', 'unit', 2, 68000000, 0.48, 0.32, 0.2, 12)
on conflict (id) do nothing;
insert into rab_items (id, rab_id, group_name, code, description, unit, volume, unit_price, coef_material, coef_labor, coef_equip, sort_order)
values (lsi_id('rabi:13'), lsi_id('rab:P001'), 'D. PEKERJAAN OVERHAUL MESIN', 'D.01', 'Rekondisi + Coupling Hydraulic Winch', 'unit', 1, 42000000, 0.45, 0.35, 0.2, 13)
on conflict (id) do nothing;
insert into rab_items (id, rab_id, group_name, code, description, unit, volume, unit_price, coef_material, coef_labor, coef_equip, sort_order)
values (lsi_id('rabi:14'), lsi_id('rab:P001'), 'E. PEKERJAAN LAIN-LAIN', 'E.01', 'Cleaning Tank (6 kompartemen)', 'ls', 1, 32000000, 0.12, 0.78, 0.1, 14)
on conflict (id) do nothing;
insert into rab_items (id, rab_id, group_name, code, description, unit, volume, unit_price, coef_material, coef_labor, coef_equip, sort_order)
values (lsi_id('rabi:15'), lsi_id('rab:P001'), 'E. PEKERJAAN LAIN-LAIN', 'E.02', 'Pekerjaan Civil & Carpenter (perbaikan ruang akomodasi)', 'ls', 1, 68000000, 0.55, 0.42, 0.03, 15)
on conflict (id) do nothing;
insert into rab_items (id, rab_id, group_name, code, description, unit, volume, unit_price, coef_material, coef_labor, coef_equip, sort_order)
values (lsi_id('rabi:16'), lsi_id('rab:P001'), 'E. PEKERJAAN LAIN-LAIN', 'E.03', 'Dokumentasi, foto progres & report harian', 'ls', 1, 8500000, 0.1, 0.85, 0.05, 16)
on conflict (id) do nothing;

-- 10. PELUANG (CRM) ---------------------------------------------------
insert into leads (id, code, company_name, pic_name, service, value, stage, probability, source, owner_id, next_action, notes)
values (lsi_id('lead:L001'), 'OPP-2512-01', 'PT. Samudra Line Indonesia', 'Capt. Aditya', 'Docking Repair KM Samudra Line 3', 2450000000, 'negosiasi', 70, 'Referensi', lsi_id('emp:E016'), '2026-12-08', 'Docking 21 hari. Minta harga include blasting SA 2.5 + 3x coating.')
on conflict (code) do update set value=excluded.value, stage=excluded.stage, probability=excluded.probability;
insert into leads (id, code, company_name, pic_name, service, value, stage, probability, source, owner_id, next_action, notes)
values (lsi_id('lead:L002'), 'OPP-2512-02', 'PT. Bahari Jaya Mandiri', 'Ibu Marlina', 'Overhaul Auxiliary Engine 2 unit', 780000000, 'penawaran', 45, 'Tender', lsi_id('emp:E016'), '2026-12-11', 'Tender diundang. Butuh spek teknis + jadwal overhaul 14 hari.')
on conflict (code) do update set value=excluded.value, stage=excluded.stage, probability=excluded.probability;
insert into leads (id, code, company_name, pic_name, service, value, stage, probability, source, owner_id, next_action, notes)
values (lsi_id('lead:L003'), 'OPP-2512-03', 'PT. Offshore Karya Prima', 'Pak Denny', 'Fabrikasi & Instalasi Piping Modul Deck', 5200000000, 'kualifikasi', 30, 'Tender', lsi_id('emp:E002'), '2026-12-15', 'Wajib CSMS + ISO 45001. Perlu dokumen K3 lengkap.')
on conflict (code) do update set value=excluded.value, stage=excluded.stage, probability=excluded.probability;
insert into leads (id, code, company_name, pic_name, service, value, stage, probability, source, owner_id, next_action, notes)
values (lsi_id('lead:L004'), 'OPP-2512-04', 'PT. Galangan Kapal Riau', 'Pak Yusrizal', 'New Building Hull Block Coating', 1250000000, 'lead_baru', 55, 'Web', lsi_id('emp:E016'), '2026-12-09', 'Butuh jadwal blasting bertahap 4 blok.')
on conflict (code) do update set value=excluded.value, stage=excluded.stage, probability=excluded.probability;
insert into leads (id, code, company_name, pic_name, service, value, stage, probability, source, owner_id, next_action, notes)
values (lsi_id('lead:L005'), 'OPP-2512-05', 'PT. Tambang Laut Sejahtera', 'Ibu Rini', 'Reparasi Ponton & Deck Replating', 340000000, 'lead_baru', 15, 'Pameran', lsi_id('emp:E016'), '2026-12-18', 'Baru kenal di pameran maritim Surabaya.')
on conflict (code) do update set value=excluded.value, stage=excluded.stage, probability=excluded.probability;
insert into leads (id, code, company_name, pic_name, service, value, stage, probability, source, owner_id, next_action, notes)
values (lsi_id('lead:L006'), 'OPP-2512-06', 'PT. Energi Bahari Nusantara', 'Pak Fajar', 'Cleaning Tank + Valve Installation 12 pcs', 890000000, 'negosiasi', 65, 'Referensi', lsi_id('emp:E002'), '2026-12-06', 'Negosiasi harga; kompetitor tawarkan 12% lebih rendah.')
on conflict (code) do update set value=excluded.value, stage=excluded.stage, probability=excluded.probability;
insert into leads (id, code, company_name, pic_name, service, value, stage, probability, source, owner_id, next_action, notes)
values (lsi_id('lead:L007'), 'OPP-2512-07', 'PT. Nusa Bahari Trans', 'Pak Wisnu', 'Pembuatan Gangway & Railing Stainless', 165000000, 'penawaran', 40, 'Instagram', lsi_id('emp:E016'), '2026-12-13', 'Butuh sample material SS 316.')
on conflict (code) do update set value=excluded.value, stage=excluded.stage, probability=excluded.probability;
insert into leads (id, code, company_name, pic_name, service, value, stage, probability, source, owner_id, next_action, notes)
values (lsi_id('lead:L008'), 'OPP-2512-08', 'PT. Karya Samudera Abadi', 'Ibu Tuti', 'General Contractor — Jetty Repair 120 m', 4100000000, 'kualifikasi', 25, 'Tender', lsi_id('emp:E002'), '2026-12-20', 'Butuh SBU Konstruksi + pengalaman jetty.')
on conflict (code) do update set value=excluded.value, stage=excluded.stage, probability=excluded.probability;

-- 11. AKTIVITAS SALES ------------------------------------------------
insert into activities (id, customer_id, type, subject, notes, due_at, status, pic_id)
values (lsi_id('act:A1'), lsi_id('cus:C001'), 'site_visit', 'Survey docking KM Samudra Line 3', 'Ditemukan 34 titik korosi > 3 mm. Rekomendasi replating 12 plate.', '2026-12-01'::timestamptz, 'selesai', lsi_id('emp:E016'))
on conflict (id) do nothing;
insert into activities (id, customer_id, type, subject, notes, due_at, status, pic_id)
values (lsi_id('act:A2'), lsi_id('cus:C002'), 'meeting', 'Presentasi teknis overhaul AE', 'Disetujui lanjut ke RAB.', '2026-12-02'::timestamptz, 'selesai', lsi_id('emp:E008'))
on conflict (id) do nothing;
insert into activities (id, customer_id, type, subject, notes, due_at, status, pic_id)
values (lsi_id('act:A3'), lsi_id('cus:C007'), 'call', 'Follow up penawaran valve', 'Konfirmasi PO minggu ini.', '2026-12-03'::timestamptz, 'terjadwal', lsi_id('emp:E016'))
on conflict (id) do nothing;
insert into activities (id, customer_id, type, subject, notes, due_at, status, pic_id)
values (lsi_id('act:A4'), lsi_id('cus:C010'), 'tender', 'Pemasukan dokumen CSMS', 'Perlu update sertifikat K3.', '2026-12-05'::timestamptz, 'terjadwal', lsi_id('emp:E018'))
on conflict (id) do nothing;
insert into activities (id, customer_id, type, subject, notes, due_at, status, pic_id)
values (lsi_id('act:A5'), lsi_id('cus:C004'), 'complaint', 'Klaim coating blister area bottom', 'Investigasi kelembapan saat aplikasi.', '2026-11-27'::timestamptz, 'open', lsi_id('emp:E006'))
on conflict (id) do nothing;

-- 12. RISK REGISTER --------------------------------------------------
insert into risks (id, project_id, category, description, probability, impact, mitigation, contingency, owner_id)
values (lsi_id('risk:RSK-01'), lsi_id('prj:P001'), 'Cuaca', 'Musim hujan menyebabkan blasting/coating tertunda', 4, 4, 'Tenda area kerja + shift malam + jadwal buffer 5 hari', 'Klaim force majeure ke owner (EOT 3 hari)', lsi_id('emp:E009'))
on conflict (id) do update set mitigation=excluded.mitigation, contingency=excluded.contingency;
insert into risks (id, project_id, category, description, probability, impact, mitigation, contingency, owner_id)
values (lsi_id('risk:RSK-02'), lsi_id('prj:P001'), 'Supply', 'Keterlambatan plate 12 mm dari supplier', 4, 3, 'Dual sourcing + safety stock 30 lembar', 'Rush order dengan biaya ekstra 8%', lsi_id('emp:E004'))
on conflict (id) do update set mitigation=excluded.mitigation, contingency=excluded.contingency;
insert into risks (id, project_id, category, description, probability, impact, mitigation, contingency, owner_id)
values (lsi_id('risk:RSK-03'), lsi_id('prj:P002'), 'Teknis', 'Penyimpangan alignment engine setelah overhaul', 2, 5, 'Laser alignment + QC check 2 tahap', 'Re-machining (biaya internal)', lsi_id('emp:E007'))
on conflict (id) do update set mitigation=excluded.mitigation, contingency=excluded.contingency;
insert into risks (id, project_id, category, description, probability, impact, mitigation, contingency, owner_id)
values (lsi_id('risk:RSK-04'), lsi_id('prj:P003'), 'Kontrak', 'Revisi gambar dari owner meningkatkan volume', 3, 3, 'Variation Order (VO) sebelum kerja tambahan', 'Klaim CCO ke owner', lsi_id('emp:E008'))
on conflict (id) do update set mitigation=excluded.mitigation, contingency=excluded.contingency;
insert into risks (id, project_id, category, description, probability, impact, mitigation, contingency, owner_id)
values (lsi_id('risk:RSK-05'), lsi_id('prj:P003'), 'Sumber Daya', 'Welder 6G bersertifikat terbatas', 3, 4, 'Training internal + rekrutmen 4 welder', 'Subkon welding terdaftar', lsi_id('emp:E012'))
on conflict (id) do update set mitigation=excluded.mitigation, contingency=excluded.contingency;
insert into risks (id, project_id, category, description, probability, impact, mitigation, contingency, owner_id)
values (lsi_id('risk:RSK-06'), lsi_id('prj:P006'), 'K3', 'Kerja di ruang tertutup (confined space)', 2, 5, 'Confined space permit, gas detector, standby man', 'Hentikan pekerjaan, evaluasi JSA', lsi_id('emp:E018'))
on conflict (id) do update set mitigation=excluded.mitigation, contingency=excluded.contingency;
insert into risks (id, project_id, category, description, probability, impact, mitigation, contingency, owner_id)
values (lsi_id('risk:RSK-07'), lsi_id('prj:P001'), 'Keuangan', 'Keterlambatan pembayaran termin dari owner', 3, 4, 'Follow-up H-7 + dokumen termin lengkap', 'Pinjaman modal kerja bank', lsi_id('emp:E003'))
on conflict (id) do update set mitigation=excluded.mitigation, contingency=excluded.contingency;

-- 13. VARIATION ORDER ------------------------------------------------
insert into variation_orders (id, code, project_id, vo_type, description, value, time_impact_days, status, requested_at)
values (lsi_id('vo:VO-001'), 'VO-001', lsi_id('prj:P001'), 'penambahan', 'Penambahan replating 6 plate area bottom (temuan survey)', 84500000, 4, 'disetujui', '2026-11-12') on conflict (code) do update set value=excluded.value, status=excluded.status;
insert into variation_orders (id, code, project_id, vo_type, description, value, time_impact_days, status, requested_at)
values (lsi_id('vo:VO-002'), 'VO-002', lsi_id('prj:P001'), 'perubahan', 'Perubahan spesifikasi coating epoxy ke polyurethane', 42500000, 0, 'disetujui', '2026-11-18') on conflict (code) do update set value=excluded.value, status=excluded.status;
insert into variation_orders (id, code, project_id, vo_type, description, value, time_impact_days, status, requested_at)
values (lsi_id('vo:VO-003'), 'VO-003', lsi_id('prj:P003'), 'perubahan', 'Revisi gambar blocking block 3 (instruksi owner)', 285000000, 9, 'diajukan', '2026-11-29') on conflict (code) do update set value=excluded.value, status=excluded.status;
insert into variation_orders (id, code, project_id, vo_type, description, value, time_impact_days, status, requested_at)
values (lsi_id('vo:VO-004'), 'VO-004', lsi_id('prj:P002'), 'pengurangan', 'Pengurangan volume piping repair 12 m', -18500000, -1, 'disetujui', '2026-10-25') on conflict (code) do update set value=excluded.value, status=excluded.status;
insert into variation_orders (id, code, project_id, vo_type, description, value, time_impact_days, status, requested_at)
values (lsi_id('vo:VO-005'), 'VO-005', lsi_id('prj:P006'), 'penambahan', 'Penambahan valve 2 pcs (permintaan owner)', 6200000, 1, 'diajukan', '2026-12-01') on conflict (code) do update set value=excluded.value, status=excluded.status;
-- 14. PURCHASE ORDER --------------------------------------------------
insert into purchase_orders (id, number, supplier_id, project_id, order_date, due_date, total, status) values (lsi_id('po:PO-0891'), 'PO-0891', lsi_id('sup:S001'), lsi_id('prj:P001'), '2026-11-14', '2026-11-28', 23500000, 'partial') on conflict (number) do update set total=excluded.total, status=excluded.status;
insert into purchase_orders (id, number, supplier_id, project_id, order_date, due_date, total, status) values (lsi_id('po:PO-0892'), 'PO-0892', lsi_id('sup:S004'), lsi_id('prj:P001'), '2026-11-16', '2026-11-24', 48300000, 'diterima') on conflict (number) do update set total=excluded.total, status=excluded.status;
insert into purchase_orders (id, number, supplier_id, project_id, order_date, due_date, total, status) values (lsi_id('po:PO-0893'), 'PO-0893', lsi_id('sup:S006'), lsi_id('prj:P002'), '2026-11-18', '2026-11-26', 12400000, 'diterima') on conflict (number) do update set total=excluded.total, status=excluded.status;
insert into purchase_orders (id, number, supplier_id, project_id, order_date, due_date, total, status) values (lsi_id('po:PO-0894'), 'PO-0894', lsi_id('sup:S008'), lsi_id('prj:P003'), '2026-11-21', '2026-11-30', 18750000, 'diterima') on conflict (number) do update set total=excluded.total, status=excluded.status;
insert into purchase_orders (id, number, supplier_id, project_id, order_date, due_date, total, status) values (lsi_id('po:PO-0895'), 'PO-0895', lsi_id('sup:S002'), lsi_id('prj:P006'), '2026-11-24', '2026-12-03', 31800000, 'diterima') on conflict (number) do update set total=excluded.total, status=excluded.status;
insert into purchase_orders (id, number, supplier_id, project_id, order_date, due_date, total, status) values (lsi_id('po:PO-0896'), 'PO-0896', lsi_id('sup:S009'), lsi_id('prj:P001'), '2026-11-26', '2026-12-08', 42150000, 'dikirim') on conflict (number) do update set total=excluded.total, status=excluded.status;
insert into purchase_orders (id, number, supplier_id, project_id, order_date, due_date, total, status) values (lsi_id('po:PO-0897'), 'PO-0897', lsi_id('sup:S003'), lsi_id('prj:P002'), '2026-11-28', '2026-12-12', 28500000, 'diajukan') on conflict (number) do update set total=excluded.total, status=excluded.status;
insert into purchase_orders (id, number, supplier_id, project_id, order_date, due_date, total, status) values (lsi_id('po:PO-0898'), 'PO-0898', lsi_id('sup:S005'), lsi_id('prj:P003'), '2026-12-01', '2026-12-06', 9625000, 'diajukan') on conflict (number) do update set total=excluded.total, status=excluded.status;

-- 15. PENERIMAAN BARANG ---------------------------------------------
insert into goods_receipts (id, number, po_id, warehouse_id, received_at, status, qc_status, note) values (lsi_id('gr:GR-0891'), 'GR-0891', lsi_id('po:PO-0891'), lsi_id('wh:W1'), '2026-11-20', 'partial', 'pending', '10 plate 10 mm diterima, 5 plate 12mm backorder') on conflict (number) do nothing;
insert into goods_receipts (id, number, po_id, warehouse_id, received_at, status, qc_status, note) values (lsi_id('gr:GR-0892'), 'GR-0892', lsi_id('po:PO-0892'), lsi_id('wh:W1'), '2026-11-22', 'complete', 'ok', 'Epoxy & thinner lengkap') on conflict (number) do nothing;
insert into goods_receipts (id, number, po_id, warehouse_id, received_at, status, qc_status, note) values (lsi_id('gr:GR-0893'), 'GR-0893', lsi_id('po:PO-0893'), lsi_id('wh:W1'), '2026-11-25', 'complete', 'ok', '-') on conflict (number) do nothing;
insert into goods_receipts (id, number, po_id, warehouse_id, received_at, status, qc_status, note) values (lsi_id('gr:GR-0894'), 'GR-0894', lsi_id('po:PO-0894'), lsi_id('wh:W1'), '2026-11-28', 'complete', 'ok', 'APD untuk 12 pekerja baru') on conflict (number) do nothing;
insert into goods_receipts (id, number, po_id, warehouse_id, received_at, status, qc_status, note) values (lsi_id('gr:GR-0895'), 'GR-0895', lsi_id('po:PO-0895'), lsi_id('wh:W1'), '2026-12-01', 'pending_qc', 'pending', 'Menunggu inspeksi QC gudang') on conflict (number) do nothing;

-- 16. INVOICE (AR) ---------------------------------------------------
insert into invoices (id, number, customer_id, project_id, invoice_date, due_date, term, dpp, tax, total, paid_amount, status) values (lsi_id('inv:INV-2026-1180'), 'INV-2026-1180', lsi_id('cus:C001'), lsi_id('prj:P001'), '2026-10-15', '2026-11-14', 'DP 30%', 1040540541, 114459459, 1155000000, 1155000000, 'lunas') on conflict (number) do update set total=excluded.total, paid_amount=excluded.paid_amount, status=excluded.status;
insert into invoices (id, number, customer_id, project_id, invoice_date, due_date, term, dpp, tax, total, paid_amount, status) values (lsi_id('inv:INV-2026-1201'), 'INV-2026-1201', lsi_id('cus:C002'), lsi_id('prj:P002'), '2026-10-20', '2026-11-19', 'Termin 30%', 662162162, 72837838, 735000000, 735000000, 'lunas') on conflict (number) do update set total=excluded.total, paid_amount=excluded.paid_amount, status=excluded.status;
insert into invoices (id, number, customer_id, project_id, invoice_date, due_date, term, dpp, tax, total, paid_amount, status) values (lsi_id('inv:INV-2026-1224'), 'INV-2026-1224', lsi_id('cus:C001'), lsi_id('prj:P001'), '2026-11-10', '2026-12-10', 'Termin 30%', 1040540541, 114459459, 1155000000, 250000000, 'lunas') on conflict (number) do update set total=excluded.total, paid_amount=excluded.paid_amount, status=excluded.status;
insert into invoices (id, number, customer_id, project_id, invoice_date, due_date, term, dpp, tax, total, paid_amount, status) values (lsi_id('inv:INV-2026-1235'), 'INV-2026-1235', lsi_id('cus:C007'), lsi_id('prj:P004'), '2026-09-05', '2026-10-05', 'Pelunasan', 481081081, 52918919, 534000000, 534000000, 'lunas') on conflict (number) do update set total=excluded.total, paid_amount=excluded.paid_amount, status=excluded.status;
insert into invoices (id, number, customer_id, project_id, invoice_date, due_date, term, dpp, tax, total, paid_amount, status) values (lsi_id('inv:INV-2026-1250'), 'INV-2026-1250', lsi_id('cus:C002'), lsi_id('prj:P002'), '2026-11-15', '2026-12-15', 'Termin 30%', 662162162, 72837838, 735000000, 0, 'belum_lunas') on conflict (number) do update set total=excluded.total, paid_amount=excluded.paid_amount, status=excluded.status;
insert into invoices (id, number, customer_id, project_id, invoice_date, due_date, term, dpp, tax, total, paid_amount, status) values (lsi_id('inv:INV-2026-1263'), 'INV-2026-1263', lsi_id('cus:C003'), lsi_id('prj:P003'), '2026-11-20', '2026-12-20', 'DP 30%', 1689189189, 185810811, 1875000000, 562500000, 'sebagian') on conflict (number) do update set total=excluded.total, paid_amount=excluded.paid_amount, status=excluded.status;
insert into invoices (id, number, customer_id, project_id, invoice_date, due_date, term, dpp, tax, total, paid_amount, status) values (lsi_id('inv:INV-2026-1268'), 'INV-2026-1268', lsi_id('cus:C010'), lsi_id('prj:P007'), '2026-11-25', '2026-12-25', 'DP', 337837838, 37162162, 375000000, 0, 'belum_lunas') on conflict (number) do update set total=excluded.total, paid_amount=excluded.paid_amount, status=excluded.status;
insert into invoices (id, number, customer_id, project_id, invoice_date, due_date, term, dpp, tax, total, paid_amount, status) values (lsi_id('inv:INV-2026-1271'), 'INV-2026-1271', lsi_id('cus:C005'), lsi_id('prj:P001'), '2026-11-28', '2026-12-12', 'NET 14', 371171171, 40828829, 412000000, 0, 'jatuh_tempo') on conflict (number) do update set total=excluded.total, paid_amount=excluded.paid_amount, status=excluded.status;
insert into invoices (id, number, customer_id, project_id, invoice_date, due_date, term, dpp, tax, total, paid_amount, status) values (lsi_id('inv:INV-2026-1279'), 'INV-2026-1279', lsi_id('cus:C015'), lsi_id('prj:P006'), '2026-12-01', '2026-12-31', 'DP 30%', 240540541, 26459459, 267000000, 0, 'belum_lunas') on conflict (number) do update set total=excluded.total, paid_amount=excluded.paid_amount, status=excluded.status;
insert into invoices (id, number, customer_id, project_id, invoice_date, due_date, term, dpp, tax, total, paid_amount, status) values (lsi_id('inv:INV-2026-1283'), 'INV-2026-1283', lsi_id('cus:C004'), lsi_id('prj:P001'), '2026-12-02', '2026-01-01', 'NET 30', 160360360, 17639640, 178000000, 0, 'belum_lunas') on conflict (number) do update set total=excluded.total, paid_amount=excluded.paid_amount, status=excluded.status;

-- 17. REKENING BANK -------------------------------------------------
insert into bank_accounts (id, company_id, bank_name, account_no, account_type, balance) values (lsi_id('bank:Mandiri'), lsi_id('company'), 'Mandiri', '139-00-1234567-8', 'operasional', 2140000000) on conflict (id) do update set balance=excluded.balance;
insert into bank_accounts (id, company_id, bank_name, account_no, account_type, balance) values (lsi_id('bank:BRI'), lsi_id('company'), 'BRI', '3456-01-098765-43-2', 'payroll', 685000000) on conflict (id) do update set balance=excluded.balance;
insert into bank_accounts (id, company_id, bank_name, account_no, account_type, balance) values (lsi_id('bank:BCA'), lsi_id('company'), 'BCA', '8820-112-3345', 'operasional', 360000000) on conflict (id) do update set balance=excluded.balance;
insert into bank_accounts (id, company_id, bank_name, account_no, account_type, balance) values (lsi_id('bank:Kas Kecil Site'), lsi_id('company'), 'Kas Kecil Site', '—', 'petty cash', 42000000) on conflict (id) do update set balance=excluded.balance;

-- 18. PENGELUARAN ----------------------------------------------------
insert into expenses (id, project_id, category, description, amount, expense_date, status, requested_by, approved_by) values (lsi_id('exp:EXP-1'), lsi_id('prj:P001'), 'Perjalanan Dinas', 'Survey site Lamongan (3 org)', 4250000, '2026-11-28', 'disetujui', lsi_id('emp:E004'), lsi_id('emp:E003')) on conflict (id) do nothing;
insert into expenses (id, project_id, category, description, amount, expense_date, status, requested_by, approved_by) values (lsi_id('exp:EXP-2'), lsi_id('prj:P001'), 'Sewa Alat', 'Sewa Blasting Pot 4 unit (7 hari)', 18500000, '2026-11-29', 'disetujui', lsi_id('emp:E005'), lsi_id('emp:E003')) on conflict (id) do nothing;
insert into expenses (id, project_id, category, description, amount, expense_date, status, requested_by, approved_by) values (lsi_id('exp:EXP-3'), lsi_id('prj:P001'), 'Konsumsi', 'Konsumsi lembur 24 pekerja', 3600000, '2026-12-01', 'disetujui', lsi_id('emp:E009'), lsi_id('emp:E003')) on conflict (id) do nothing;
insert into expenses (id, project_id, category, description, amount, expense_date, status, requested_by) values (lsi_id('exp:EXP-4'), null, 'Maintenance', 'Perbaikan kompresor workshop', 7800000, '2026-12-02', 'diajukan', lsi_id('emp:E005')) on conflict (id) do nothing;
insert into expenses (id, project_id, category, description, amount, expense_date, status, requested_by) values (lsi_id('exp:EXP-5'), lsi_id('prj:P001'), 'Transport', 'Kirim material Sragen → Lamongan', 2500000, '2026-12-02', 'diajukan', lsi_id('emp:E019')) on conflict (id) do nothing;
insert into expenses (id, project_id, category, description, amount, expense_date, status, requested_by, approved_by) values (lsi_id('exp:EXP-6'), lsi_id('prj:P002'), 'Perjalanan Dinas', 'Penawaran ke Dumas TP', 1850000, '2026-12-03', 'disetujui', lsi_id('emp:E008'), lsi_id('emp:E003')) on conflict (id) do nothing;

-- 19. BIAYA AKTUAL PROYEK --------------------------------------------
insert into budget_costs (id, project_id, category, account_code, description, amount, rab_code, vendor_id, cost_date, status) values (lsi_id('bc:APC-1'), lsi_id('prj:P001'), 'Material', '6-1100', 'Plate 10 mm x 10 lembar', 24500000, 'C.01', lsi_id('sup:S001'), '2026-12-02', 'disetujui') on conflict (id) do nothing;
insert into budget_costs (id, project_id, category, account_code, description, amount, rab_code, vendor_id, cost_date, status) values (lsi_id('bc:APC-2'), lsi_id('prj:P001'), 'Upah', '6-2100', 'Upah harian 18 pekerja (11 hari)', 53460000, 'B.01', null, '2026-12-02', 'disetujui') on conflict (id) do nothing;
insert into budget_costs (id, project_id, category, account_code, description, amount, rab_code, vendor_id, cost_date, status) values (lsi_id('bc:APC-3'), lsi_id('prj:P001'), 'Alat', '6-3100', 'Sewa kompresor + blasting pot', 18500000, 'B.01', null, '2026-12-01', 'disetujui') on conflict (id) do nothing;
insert into budget_costs (id, project_id, category, account_code, description, amount, rab_code, vendor_id, cost_date, status) values (lsi_id('bc:APC-4'), lsi_id('prj:P002'), 'Material', '6-1200', 'Spare part bearing + gasket set', 29800000, 'D.01', lsi_id('sup:S009'), '2026-11-30', 'disetujui') on conflict (id) do nothing;
insert into budget_costs (id, project_id, category, account_code, description, amount, rab_code, vendor_id, cost_date, status) values (lsi_id('bc:APC-5'), lsi_id('prj:P002'), 'Subkon', '6-4100', 'Subkon machining flywheel', 18500000, 'D.01', lsi_id('sup:S009'), '2026-11-29', 'disetujui') on conflict (id) do nothing;
insert into budget_costs (id, project_id, category, account_code, description, amount, rab_code, vendor_id, cost_date, status) values (lsi_id('bc:APC-6'), lsi_id('prj:P003'), 'Material', '6-1100', 'Plate 12 mm x 20 lembar', 65000000, 'C.01', lsi_id('sup:S001'), '2026-11-28', 'diajukan') on conflict (id) do nothing;

-- 20. ABSENSI HARI INI ------------------------------------------------
insert into attendance (employee_id, work_date, check_in, check_out, status, site, overtime_hours) values (lsi_id('emp:E005'), current_date, '07:02', '17:05', 'hadir', 'WORKSHOP SRAGEN', 1.5) on conflict (employee_id, work_date) do update set check_in=excluded.check_in, check_out=excluded.check_out, status=excluded.status, overtime_hours=excluded.overtime_hours;
insert into attendance (employee_id, work_date, check_in, check_out, status, site, overtime_hours) values (lsi_id('emp:E008'), current_date, '07:30', null, 'hadir', 'DOCK LAMONGAN', 0) on conflict (employee_id, work_date) do update set check_in=excluded.check_in, check_out=excluded.check_out, status=excluded.status, overtime_hours=excluded.overtime_hours;
insert into attendance (employee_id, work_date, check_in, check_out, status, site, overtime_hours) values (lsi_id('emp:E009'), current_date, '07:12', null, 'hadir', 'DOCK LAMONGAN', 0) on conflict (employee_id, work_date) do update set check_in=excluded.check_in, check_out=excluded.check_out, status=excluded.status, overtime_hours=excluded.overtime_hours;
insert into attendance (employee_id, work_date, check_in, check_out, status, site, overtime_hours) values (lsi_id('emp:E010'), current_date, '06:55', null, 'hadir', 'DOCK LAMONGAN', 0) on conflict (employee_id, work_date) do update set check_in=excluded.check_in, check_out=excluded.check_out, status=excluded.status, overtime_hours=excluded.overtime_hours;
insert into attendance (employee_id, work_date, check_in, check_out, status, site, overtime_hours) values (lsi_id('emp:E011'), current_date, '07:05', null, 'hadir', 'SURABAYA (TJP)', 0) on conflict (employee_id, work_date) do update set check_in=excluded.check_in, check_out=excluded.check_out, status=excluded.status, overtime_hours=excluded.overtime_hours;
insert into attendance (employee_id, work_date, check_in, check_out, status, site, overtime_hours) values (lsi_id('emp:E013'), current_date, '07:20', null, 'hadir', 'SURABAYA (TJP)', 0) on conflict (employee_id, work_date) do update set check_in=excluded.check_in, check_out=excluded.check_out, status=excluded.status, overtime_hours=excluded.overtime_hours;
insert into attendance (employee_id, work_date, check_in, check_out, status, site, overtime_hours) values (lsi_id('emp:E014'), current_date, null, null, 'sakit', 'DOCK LAMONGAN', 0) on conflict (employee_id, work_date) do update set check_in=excluded.check_in, check_out=excluded.check_out, status=excluded.status, overtime_hours=excluded.overtime_hours;
insert into attendance (employee_id, work_date, check_in, check_out, status, site, overtime_hours) values (lsi_id('emp:E015'), current_date, '07:15', '17:10', 'hadir', 'GALANGAN KM-01', 1) on conflict (employee_id, work_date) do update set check_in=excluded.check_in, check_out=excluded.check_out, status=excluded.status, overtime_hours=excluded.overtime_hours;
insert into attendance (employee_id, work_date, check_in, check_out, status, site, overtime_hours) values (lsi_id('emp:E018'), current_date, '06:45', null, 'hadir', 'DOCK LAMONGAN', 0) on conflict (employee_id, work_date) do update set check_in=excluded.check_in, check_out=excluded.check_out, status=excluded.status, overtime_hours=excluded.overtime_hours;
insert into attendance (employee_id, work_date, check_in, check_out, status, site, overtime_hours) values (lsi_id('emp:E019'), current_date, '07:40', null, 'hadir', 'WORKSHOP SRAGEN', 0) on conflict (employee_id, work_date) do update set check_in=excluded.check_in, check_out=excluded.check_out, status=excluded.status, overtime_hours=excluded.overtime_hours;
insert into attendance (employee_id, work_date, check_in, check_out, status, site, overtime_hours) values (lsi_id('emp:E020'), current_date, null, null, 'cuti', 'WORKSHOP SRAGEN', 0) on conflict (employee_id, work_date) do update set check_in=excluded.check_in, check_out=excluded.check_out, status=excluded.status, overtime_hours=excluded.overtime_hours;
insert into attendance (employee_id, work_date, check_in, check_out, status, site, overtime_hours) values (lsi_id('emp:E003'), current_date, '07:50', null, 'hadir', 'KANTOR SRAGEN', 0) on conflict (employee_id, work_date) do update set check_in=excluded.check_in, check_out=excluded.check_out, status=excluded.status, overtime_hours=excluded.overtime_hours;
insert into attendance (employee_id, work_date, check_in, check_out, status, site, overtime_hours) values (lsi_id('emp:E012'), current_date, '07:48', null, 'hadir', 'KANTOR SRAGEN', 0) on conflict (employee_id, work_date) do update set check_in=excluded.check_in, check_out=excluded.check_out, status=excluded.status, overtime_hours=excluded.overtime_hours;

-- 21. CUTI / IZIN ----------------------------------------------------
insert into leave_requests (id, employee_id, leave_type, date_from, date_to, days, reason, status) values (lsi_id('lv:LV-001'), lsi_id('emp:E020'), 'cuti_tahunan', '2026-12-01', '2026-12-05', 5, 'Acara keluarga', 'disetujui') on conflict (id) do update set status=excluded.status;
insert into leave_requests (id, employee_id, leave_type, date_from, date_to, days, reason, status) values (lsi_id('lv:LV-002'), lsi_id('emp:E014'), 'sakit', '2026-12-03', '2026-12-04', 2, 'Surat dokter terlampir', 'disetujui') on conflict (id) do update set status=excluded.status;
insert into leave_requests (id, employee_id, leave_type, date_from, date_to, days, reason, status) values (lsi_id('lv:LV-003'), lsi_id('emp:E013'), 'izin', '2026-12-08', '2026-12-08', 1, 'Urusan administrasi', 'diajukan') on conflict (id) do update set status=excluded.status;
insert into leave_requests (id, employee_id, leave_type, date_from, date_to, days, reason, status) values (lsi_id('lv:LV-004'), lsi_id('emp:E010'), 'cuti_tahunan', '2026-12-22', '2026-12-26', 5, 'Libur akhir tahun', 'diajukan') on conflict (id) do update set status=excluded.status;
insert into leave_requests (id, employee_id, leave_type, date_from, date_to, days, reason, status) values (lsi_id('lv:LV-005'), lsi_id('emp:E016'), 'cuti_tahunan', '2026-01-02', '2026-01-03', 2, '-', 'diajukan') on conflict (id) do update set status=excluded.status;

-- 22. LEMBUR ----------------------------------------------------------
insert into overtime_requests (id, employee_id, work_date, hours, rate_multiplier, reason, status) values (lsi_id('ot:OT-001'), lsi_id('emp:E005'), '2026-12-01', 3, 1.5, 'Penyelesaian block fabrikasi', 'disetujui') on conflict (id) do update set status=excluded.status;
insert into overtime_requests (id, employee_id, work_date, hours, rate_multiplier, reason, status) values (lsi_id('ot:OT-002'), lsi_id('emp:E010'), '2026-12-01', 4, 1.5, 'Blasting malam (deadline)', 'disetujui') on conflict (id) do update set status=excluded.status;
insert into overtime_requests (id, employee_id, work_date, hours, rate_multiplier, reason, status) values (lsi_id('ot:OT-003'), lsi_id('emp:E013'), '2026-12-02', 2.5, 1.5, 'Welding repair', 'disetujui') on conflict (id) do update set status=excluded.status;
insert into overtime_requests (id, employee_id, work_date, hours, rate_multiplier, reason, status) values (lsi_id('ot:OT-004'), lsi_id('emp:E014'), '2026-12-02', 3, 1.5, 'Fitting plate', 'diajukan') on conflict (id) do update set status=excluded.status;
insert into overtime_requests (id, employee_id, work_date, hours, rate_multiplier, reason, status) values (lsi_id('ot:OT-005'), lsi_id('emp:E015'), '2026-12-02', 2, 2, 'Coating malam', 'diajukan') on conflict (id) do update set status=excluded.status;

-- 23. PAYROLL ---------------------------------------------------------
insert into payroll_runs (id, period, gross, deductions, net, headcount, status, paid_on) values (lsi_id('pr:2026-11'), '2026-11', 268500000, 32450000, 236050000, 20, 'dibayar', '2026-11-28') on conflict (period) do update set gross=excluded.gross, deductions=excluded.deductions, net=excluded.net, status=excluded.status;
insert into payroll_runs (id, period, gross, deductions, net, headcount, status, paid_on) values (lsi_id('pr:2026-10'), '2026-10', 251800000, 30120000, 221680000, 20, 'dibayar', '2026-10-28') on conflict (period) do update set gross=excluded.gross, deductions=excluded.deductions, net=excluded.net, status=excluded.status;
insert into payroll_runs (id, period, gross, deductions, net, headcount, status, paid_on) values (lsi_id('pr:2026-09'), '2026-09', 238200000, 28450000, 209750000, 19, 'dibayar', '2026-09-27') on conflict (period) do update set gross=excluded.gross, deductions=excluded.deductions, net=excluded.net, status=excluded.status;
insert into payroll_runs (id, period, gross, deductions, net, headcount, status, paid_on) values (lsi_id('pr:2026-12'), '2026-12', 273500000, 33210000, 240290000, 20, 'draft', null) on conflict (period) do update set gross=excluded.gross, deductions=excluded.deductions, net=excluded.net, status=excluded.status;

insert into payslips (payroll_id, employee_id, base_salary, allowance, overtime, bpjs_kes, bpjs_tk, pph21, take_home)
select lsi_id('pr:2026-12'), e.id, e.base_salary, e.allowance,
       coalesce((select sum(o.hours) from overtime_requests o where o.employee_id = e.id), 0) * e.base_salary / 173 * 1.5,
       (e.base_salary + e.allowance) * 0.01,
       (e.base_salary + e.allowance) * 0.03,
       (e.base_salary + e.allowance) * 0.025,
       e.base_salary + e.allowance
         + coalesce((select sum(o.hours) from overtime_requests o where o.employee_id = e.id), 0) * e.base_salary / 173 * 1.5
         - (e.base_salary + e.allowance) * 0.065
from employees e
where not exists (select 1 from payslips p where p.payroll_id = lsi_id('pr:2026-12') and p.employee_id = e.id);

-- 24. REKRUTMEN & TRAINING -------------------------------------------
insert into recruitment (id, position, division_id, qty, candidates, stage, opened_at, needed_by) values (lsi_id('rec:R001'), 'Welder 6G', lsi_id('div:PRD'), 4, 12, 'Interview', '2026-11-10', '2026-12-15') on conflict (id) do nothing;
insert into recruitment (id, position, division_id, qty, candidates, stage, opened_at, needed_by) values (lsi_id('rec:R002'), 'Drafter / Estimator', lsi_id('div:ENG'), 1, 5, 'Seleksi Berkas', '2026-11-22', '2026-01-05') on conflict (id) do nothing;
insert into recruitment (id, position, division_id, qty, candidates, stage, opened_at, needed_by) values (lsi_id('rec:R003'), 'Admin Proyek', lsi_id('div:ADM'), 1, 8, 'Interview', '2026-11-25', '2026-12-20') on conflict (id) do nothing;
insert into trainings (id, name, provider, start_date, attendees, status) values (lsi_id('trn:T001'), 'K3 MIGAS Basic (CSMS)', 'PT. Safety First Indonesia', '2026-12-10', 12, 'terjadwal') on conflict (id) do nothing;
insert into trainings (id, name, provider, start_date, attendees, status) values (lsi_id('trn:T002'), 'Welding 6G Certificate Class', 'BNSP Sragen', '2026-12-15', 6, 'terjadwal') on conflict (id) do nothing;
insert into trainings (id, name, provider, start_date, attendees, status) values (lsi_id('trn:T003'), 'Coating Inspector Level 1', 'LPK Maritim', '2026-01-12', 3, 'terjadwal') on conflict (id) do nothing;
insert into trainings (id, name, provider, start_date, attendees, status) values (lsi_id('trn:T004'), 'Sertifikasi Teknisi Pompa', 'Marine Spare Center', '2026-11-20', 4, 'selesai') on conflict (id) do nothing;

-- 25. SERTIFIKASI KARYAWAN (compliance tender) ------------------------
insert into certifications (id, employee_id, name, number, issuer, expires_at) values (lsi_id('cert:0'), lsi_id('emp:E010'), 'K3 Umum Kemnaker', 'K3/2023/8841', 'Lembaga Sertifikasi', '2027-03-10') on conflict (id) do nothing;
insert into certifications (id, employee_id, name, number, issuer, expires_at) values (lsi_id('cert:1'), lsi_id('emp:E013'), 'Welding 6G BNSP', 'BNSP/WLD/2231', 'Lembaga Sertifikasi', '2027-02-20') on conflict (id) do nothing;
insert into certifications (id, employee_id, name, number, issuer, expires_at) values (lsi_id('cert:2'), lsi_id('emp:E018'), 'Ahli K3 Umum', 'K3/2022/5510', 'Lembaga Sertifikasi', '2027-01-15') on conflict (id) do nothing;
insert into certifications (id, employee_id, name, number, issuer, expires_at) values (lsi_id('cert:3'), lsi_id('emp:E011'), 'Piping Inspector', 'PI/2024/1122', 'Lembaga Sertifikasi', '2027-05-01') on conflict (id) do nothing;
insert into certifications (id, employee_id, name, number, issuer, expires_at) values (lsi_id('cert:4'), lsi_id('emp:E007'), 'ATT-II Ahli Teknik Kapal', 'ATT2/2023/0871', 'Lembaga Sertifikasi', '2028-08-14') on conflict (id) do nothing;
insert into certifications (id, employee_id, name, number, issuer, expires_at) values (lsi_id('cert:5'), lsi_id('emp:E014'), 'Working at Height', 'WAH/2024/3320', 'Lembaga Sertifikasi', '2027-04-05') on conflict (id) do nothing;

-- 26. K3 / SAFETY ------------------------------------------------------
insert into safety_observations (id, project_id, obs_type, severity, description, location, reporter_id, status, created_at) values (lsi_id('so:SO-01'), lsi_id('prj:P001'), 'near_miss', 'Medium', 'Sparks dari blasting mengenai drum thinner terbuka', 'DOCK LAMONGAN', lsi_id('emp:E018'), 'investigasi', '2026-12-02'::timestamptz) on conflict (id) do nothing;
insert into safety_observations (id, project_id, obs_type, severity, description, location, reporter_id, status, created_at) values (lsi_id('so:SO-02'), lsi_id('prj:P001'), 'unsafe_action', 'High', 'Pekerja tidak memakai harness di scaffold level 3', 'DOCK LAMONGAN', lsi_id('emp:E010'), 'tindak_lanjut', '2026-12-01'::timestamptz) on conflict (id) do nothing;
insert into safety_observations (id, project_id, obs_type, severity, description, location, reporter_id, status, created_at) values (lsi_id('so:SO-03'), lsi_id('prj:P002'), 'unsafe_condition', 'High', 'Kabel las terkelupas di area genangan air', 'SURABAYA (TJP)', lsi_id('emp:E013'), 'selesai', '2026-11-29'::timestamptz) on conflict (id) do nothing;
insert into safety_observations (id, project_id, obs_type, severity, description, location, reporter_id, status, created_at) values (lsi_id('so:SO-04'), lsi_id('prj:P003'), 'near_miss', 'Medium', 'Material plate jatuh dari sling, tidak ada korban', 'ADILUHUNG', lsi_id('emp:E014'), 'selesai', '2026-11-28'::timestamptz) on conflict (id) do nothing;
insert into safety_observations (id, project_id, obs_type, severity, description, location, reporter_id, status, created_at) values (lsi_id('so:SO-05'), lsi_id('prj:P001'), 'unsafe_condition', 'Low', 'Penerangan kurang di ruang pompa', 'DOCK LAMONGAN', lsi_id('emp:E018'), 'selesai', '2026-11-27'::timestamptz) on conflict (id) do nothing;
insert into safety_stats (period, man_hours, lti, near_miss, unsafe_action, unsafe_condition, ppe_compliance, audit_score) values ('2026', 284500, 0, 2, 1, 2, 96.2, 88) on conflict (period) do nothing;
insert into permits_to_work (id, number, project_id, permit_type, valid_from, valid_to, issuer_id, status) values (lsi_id('ptw:0'), 'PTW-2026-001', lsi_id('prj:P001'), 'hot_work', now(), now() + interval '1 day', lsi_id('emp:E018'), 'disetujui') on conflict (number) do nothing;
insert into permits_to_work (id, number, project_id, permit_type, valid_from, valid_to, issuer_id, status) values (lsi_id('ptw:1'), 'PTW-2026-002', lsi_id('prj:P006'), 'confined_space', now(), now() + interval '1 day', lsi_id('emp:E018'), 'diajukan') on conflict (number) do nothing;
insert into permits_to_work (id, number, project_id, permit_type, valid_from, valid_to, issuer_id, status) values (lsi_id('ptw:2'), 'PTW-2026-003', lsi_id('prj:P001'), 'working_at_height', now(), now() + interval '1 day', lsi_id('emp:E018'), 'disetujui') on conflict (number) do nothing;
insert into permits_to_work (id, number, project_id, permit_type, valid_from, valid_to, issuer_id, status) values (lsi_id('ptw:3'), 'PTW-2026-004', lsi_id('prj:P006'), 'lifting', now(), now() + interval '1 day', lsi_id('emp:E018'), 'disetujui') on conflict (number) do nothing;

-- 27. ASET & FLEET ----------------------------------------------------
insert into assets (id, code, name, asset_type, location, status, purchase_value, book_value, next_service) values (lsi_id('as:AS-01'), 'BLP-01', 'Blasting Pot 600 kg', 'Blasting Equipment', 'P001', 'digunakan', 85000000, 61200000, '2026-01-15') on conflict (code) do nothing;
insert into assets (id, code, name, asset_type, location, status, purchase_value, book_value, next_service) values (lsi_id('as:AS-02'), 'KMP-02', 'Kompresor Screw 300 CFM', 'Compressor', 'P001', 'digunakan', 245000000, 176400000, '2026-02-10') on conflict (code) do nothing;
insert into assets (id, code, name, asset_type, location, status, purchase_value, book_value, next_service) values (lsi_id('as:AS-03'), 'CRN-01', 'Overhead Crane 5 Ton', 'Crane', 'WORKSHOP SRAGEN', 'idle', 585000000, 421200000, '2026-03-01') on conflict (code) do nothing;
insert into assets (id, code, name, asset_type, location, status, purchase_value, book_value, next_service) values (lsi_id('as:AS-04'), 'WLD-08', 'Mesin Las MIG 500 A', 'Welding', 'P003', 'digunakan', 32500000, 23400000, '2026-01-22') on conflict (code) do nothing;
insert into assets (id, code, name, asset_type, location, status, purchase_value, book_value, next_service) values (lsi_id('as:AS-05'), 'FKL-01', 'Diesel Forklift 3 Ton', 'Forklift', 'WORKSHOP SRAGEN', 'digunakan', 285000000, 205200000, '2026-04-12') on conflict (code) do nothing;
insert into assets (id, code, name, asset_type, location, status, purchase_value, book_value, next_service) values (lsi_id('as:AS-06'), 'SPR-03', 'Airless Sprayer Graco X7', 'Painting', 'P001', 'rusak', 28500000, 20520000, '2026-12-06') on conflict (code) do nothing;
insert into assets (id, code, name, asset_type, location, status, purchase_value, book_value, next_service) values (lsi_id('as:AS-07'), 'TRK-02', 'Truk Mitsubishi Colt Diesel', 'Vehicle', 'LOGISTIK', 'digunakan', 425000000, 306000000, '2026-05-20') on conflict (code) do nothing;
insert into assets (id, code, name, asset_type, location, status, purchase_value, book_value, next_service) values (lsi_id('as:AS-08'), 'SCF-01', 'Scaffolding Set 500 m²', 'Scaffolding', 'P001', 'digunakan', 78000000, 56160000, '2026-06-01') on conflict (code) do nothing;
insert into vessels (id, code, name, vessel_type, flag, status, hull_condition, last_dock, next_dock, cert_expiry) values (lsi_id('vs:V01'), 'V01', 'KM. Lima Samudra 1', 'Tug Boat 24 m', 'Indonesia', 'operasi', 92, '2026-06-12', '2026-06-12', '2026-05-30') on conflict (code) do nothing;
insert into vessels (id, code, name, vessel_type, flag, status, hull_condition, last_dock, next_dock, cert_expiry) values (lsi_id('vs:V02'), 'V02', 'Barge LS-01 (230 ft)', 'Deck Barge', 'Indonesia', 'docking', 78, '2026-10-06', '2026-12-20', '2026-02-28') on conflict (code) do nothing;
insert into vessels (id, code, name, vessel_type, flag, status, hull_condition, last_dock, next_dock, cert_expiry) values (lsi_id('vs:V03'), 'V03', 'KM. Bahari Jaya', 'Cargo Boat 180 GT', 'Indonesia', 'operasi', 85, '2026-03-20', '2026-03-20', '2026-01-15') on conflict (code) do nothing;

-- 28. CHART OF ACCOUNTS ------------------------------------------------
insert into chart_of_accounts (id, code, name, type) values (lsi_id('coa:1-1100'), '1-1100', 'Kas', 'asset') on conflict (code) do nothing;
insert into chart_of_accounts (id, code, name, type) values (lsi_id('coa:1-1200'), '1-1200', 'Bank', 'asset') on conflict (code) do nothing;
insert into chart_of_accounts (id, code, name, type) values (lsi_id('coa:1-2100'), '1-2100', 'Piutang Usaha', 'asset') on conflict (code) do nothing;
insert into chart_of_accounts (id, code, name, type) values (lsi_id('coa:1-3100'), '1-3100', 'Persediaan Material', 'asset') on conflict (code) do nothing;
insert into chart_of_accounts (id, code, name, type) values (lsi_id('coa:1-4100'), '1-4100', 'Aset Tetap', 'asset') on conflict (code) do nothing;
insert into chart_of_accounts (id, code, name, type) values (lsi_id('coa:2-1100'), '2-1100', 'Hutang Usaha', 'liability') on conflict (code) do nothing;
insert into chart_of_accounts (id, code, name, type) values (lsi_id('coa:2-2100'), '2-2100', 'Hutang Pajak', 'liability') on conflict (code) do nothing;
insert into chart_of_accounts (id, code, name, type) values (lsi_id('coa:2-3100'), '2-3100', 'Hutang BPJS', 'liability') on conflict (code) do nothing;
insert into chart_of_accounts (id, code, name, type) values (lsi_id('coa:3-1100'), '3-1100', 'Modal Disetor', 'equity') on conflict (code) do nothing;
insert into chart_of_accounts (id, code, name, type) values (lsi_id('coa:4-1100'), '4-1100', 'Pendapatan Jasa Perkapalan', 'revenue') on conflict (code) do nothing;
insert into chart_of_accounts (id, code, name, type) values (lsi_id('coa:4-1200'), '4-1200', 'Pendapatan Trading', 'revenue') on conflict (code) do nothing;
insert into chart_of_accounts (id, code, name, type) values (lsi_id('coa:6-1100'), '6-1100', 'Biaya Material Proyek', 'expense') on conflict (code) do nothing;
insert into chart_of_accounts (id, code, name, type) values (lsi_id('coa:6-1200'), '6-1200', 'Biaya Spare Part', 'expense') on conflict (code) do nothing;
insert into chart_of_accounts (id, code, name, type) values (lsi_id('coa:6-2100'), '6-2100', 'Biaya Upah Langsung', 'expense') on conflict (code) do nothing;
insert into chart_of_accounts (id, code, name, type) values (lsi_id('coa:6-3100'), '6-3100', 'Biaya Alat & Sewa', 'expense') on conflict (code) do nothing;
insert into chart_of_accounts (id, code, name, type) values (lsi_id('coa:6-4100'), '6-4100', 'Biaya Subkon', 'expense') on conflict (code) do nothing;
insert into chart_of_accounts (id, code, name, type) values (lsi_id('coa:6-5100'), '6-5100', 'Beban Gaji Admin', 'expense') on conflict (code) do nothing;
insert into chart_of_accounts (id, code, name, type) values (lsi_id('coa:6-6100'), '6-6100', 'Beban Operasional Lain', 'expense') on conflict (code) do nothing;
