-- =====================================================================
--  LSI ENTERPRISE SUITE — SKEMA + DATA MASTER + KEAMANAN (SATU FILE)
--  Cara pakai: Supabase Dashboard -> SQL Editor -> New query -> tempel -> Run.
--  Aman dijalankan berulang (idempotent).
--  Setara 5 migrasi di supabase/migrations/ (urutan sama).
-- =====================================================================
set client_min_messages = warning;

-- ==================== 20251203000001_schema.sql ====================
-- =====================================================================
--  LSI ENTERPRISE SUITE — SUPABASE / POSTGRESQL SCHEMA
--  CV. LIMA SAMUDRA INDONESIA
--  Jalankan di Supabase SQL Editor (atau `supabase db push`).
--  Mencakup: CRM, ERP/Finance, HRD & Payroll, Warehouse, Project,
--            K3/HSE, Document Control, Fleet, Audit Trail + RLS.
-- =====================================================================

create extension if not exists "pgcrypto";
create extension if not exists "uuid-ossp";

-- =====================================================================
-- 0. ENUM & UTILITAS
-- =====================================================================
do $$ begin
  create type user_role as enum ('direktur','gm','kadiv','pm','site_manager','mandor','qc','finance','hrd','purchasing','logistik','auditor');
exception when duplicate_object then null; end $$;

do $$ begin
  create type project_status as enum ('tender','penawaran','berjalan','selesai','batal');
exception when duplicate_object then null; end $$;

do $$ begin
  create type approval_status as enum ('draft','diajukan','disetujui','ditolak','revisi');
exception when duplicate_object then null; end $$;

-- sequence nomor otomatis per jenis dokumen
create sequence if not exists seq_pr;
create sequence if not exists seq_po;
create sequence if not exists seq_invoice;
create sequence if not exists seq_project;
create sequence if not exists seq_vo;

create or replace function next_number(pfx text, seq_name text)
returns text language plpgsql as $$
declare n bigint;
begin
  execute format('select nextval(%L)', seq_name) into n;
  return pfx || '-' || to_char(now(), 'YYYY') || '-' || lpad(n::text, 4, '0');
end $$;

-- updated_at trigger
create or replace function set_updated_at() returns trigger language plpgsql as $$
begin
  -- aman untuk tabel yang tidak punya kolom updated_at
  if to_jsonb(new) ? 'updated_at' then
    new := jsonb_populate_record(new, jsonb_build_object('updated_at', now()));
  end if;
  return new;
end $$;

-- UUID deterministik (dipakai seed agar relasi stabil antar migrasi)
create or replace function lsi_id(ns text) returns uuid
language sql immutable as $$ select uuid_generate_v5(uuid_ns_url(), 'lsi:' || ns) $$;

-- =====================================================================
-- 1. ORGANISASI & PENGGUNA
-- =====================================================================
create table if not exists companies (
  id            uuid primary key default gen_random_uuid(),
  name          text not null,
  legal_name    text,
  address       text,
  phone         text,
  email         text,
  nib           text,
  npwp          text,
  director      text,
  logo_url      text,
  created_at    timestamptz default now()
);

create table if not exists divisions (
  id        uuid primary key default gen_random_uuid(),
  code      text unique not null,           -- DIR, ADM, PUR, PRD, QC, ENG, OPS, TRD
  name      text not null,
  color     text
);

create table if not exists profiles (
  id            uuid primary key references auth.users(id) on delete cascade,
  employee_id   uuid,
  full_name     text not null,
  role          user_role not null default 'mandor',
  phone         text,
  avatar_url    text,
  is_active     boolean default true,
  created_at    timestamptz default now()
);

create table if not exists employees (
  id            uuid primary key default gen_random_uuid(),
  company_id    uuid references companies(id),
  nip           text unique not null,
  full_name     text not null,
  position      text,
  division_id   uuid references divisions(id),
  grade         text,
  status        text default 'aktif',              -- aktif | cuti | resign
  contract_type text default 'PKWTT',              -- PKWTT | PKWT | Harian
  joined_at     date,
  base_salary   numeric(16,2) default 0,
  allowance     numeric(16,2) default 0,
  bpjs_no       text,
  npwp          text,
  email         text,
  phone         text,
  home_base     text,                              -- Darat | Laut
  site          text,
  photo_url     text,
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);
do $$ begin
  if not exists (select 1 from pg_constraint where conname = 'profiles_employee_fk') then
    alter table profiles add constraint profiles_employee_fk
      foreign key (employee_id) references employees(id) on delete set null;
  end if;
end $$;

create table if not exists certifications (
  id          uuid primary key default gen_random_uuid(),
  employee_id uuid references employees(id) on delete cascade,
  name        text not null,               -- K3 Umum, Welding 6G, ATT-II ...
  number      text,
  issuer      text,
  issued_at   date,
  expires_at  date,
  file_url    text
);
create index if not exists idx_cert_expiry on certifications(expires_at);

-- =====================================================================
-- 2. CRM
-- =====================================================================
create table if not exists customers (
  id            uuid primary key default gen_random_uuid(),
  code          text unique not null,
  name          text not null,
  type          text,                     -- Shipyard | Shipping | Offshore | Trading | Others
  city          text,
  address       text,
  pic_name      text,
  pic_phone     text,
  pic_email     text,
  npwp          text,
  segment       text default 'Transactional',
  credit_term   text default 'NET 30',
  credit_limit  numeric(16,2) default 0,
  rating        smallint default 3,
  owner_id      uuid references employees(id),
  since_date    date,
  notes         text,
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);

create table if not exists leads (
  id            uuid primary key default gen_random_uuid(),
  code          text unique,
  company_name  text not null,
  customer_id   uuid references customers(id),
  pic_name      text,
  phone         text,
  service       text,
  value         numeric(16,2) default 0,
  stage         text default 'lead_baru',   -- lead_baru | kualifikasi | penawaran | negosiasi | menang | kalah
  probability   smallint default 20,
  source        text,
  owner_id      uuid references employees(id),
  next_action   date,
  notes         text,
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);
create index if not exists idx_leads_stage on leads(stage);

create table if not exists activities (
  id          uuid primary key default gen_random_uuid(),
  customer_id uuid references customers(id) on delete cascade,
  lead_id     uuid references leads(id) on delete set null,
  type        text,            -- call | meeting | site_visit | tender | complaint
  subject     text,
  notes       text,
  due_at      timestamptz,
  status      text default 'terjadwal',
  pic_id      uuid references employees(id),
  created_at  timestamptz default now()
);

-- =====================================================================
-- 3. PROJECT MANAGEMENT
-- =====================================================================
create table if not exists projects (
  id            uuid primary key default gen_random_uuid(),
  code          text unique not null,
  name          text not null,
  customer_id   uuid references customers(id),
  type          text,                     -- Ship Repair | New Building | General Contractor | Trading
  status        project_status default 'tender',
  contract_value numeric(18,2) default 0,
  budget         numeric(18,2) default 0,
  spent          numeric(18,2) default 0,
  progress       numeric(5,2) default 0,
  start_date    date,
  end_date      date,
  pm_id         uuid references employees(id),
  sm_id         uuid references employees(id),
  mandor_id     uuid references employees(id),
  location      text,
  scope         text[],
  vessel_name   text,
  vessel_gt     text,
  created_at    timestamptz default now(),
  updated_at    timestamptz default now()
);
create index if not exists idx_projects_status on projects(status);

create table if not exists milestones (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid references projects(id) on delete cascade,
  name        text not null,
  weight      numeric(5,2) default 0,
  due_date    date,
  is_done     boolean default false,
  done_at     timestamptz
);

create table if not exists project_issues (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid references projects(id) on delete cascade,
  title       text not null,
  severity    text default 'Medium',
  status      text default 'terbuka',
  reported_by uuid references employees(id),
  created_at  timestamptz default now()
);

-- Kurva-S: snapshot progres mingguan
create table if not exists progress_snapshots (
  id            uuid primary key default gen_random_uuid(),
  project_id    uuid references projects(id) on delete cascade,
  week_no       smallint,
  snapshot_date date not null,
  planned_pct   numeric(5,2),
  actual_pct    numeric(5,2),
  unique(project_id, snapshot_date)
);

-- RAB / Bill of Quantity
create table if not exists rab_headers (
  id            uuid primary key default gen_random_uuid(),
  project_id    uuid references projects(id) on delete cascade,
  code          text unique,
  title         text,
  version       smallint default 1,
  overhead_pct  numeric(5,2) default 8,
  profit_pct    numeric(5,2) default 12,
  tax_pct       numeric(5,2) default 11,
  status        approval_status default 'draft',
  created_by    uuid references employees(id),
  created_at    timestamptz default now()
);

create table if not exists rab_items (
  id            uuid primary key default gen_random_uuid(),
  rab_id        uuid references rab_headers(id) on delete cascade,
  group_name    text,
  code          text,
  description   text not null,
  unit          text,
  volume        numeric(14,3) default 0,
  unit_price    numeric(16,2) default 0,
  coef_material numeric(5,3) default 0.5,
  coef_labor    numeric(5,3) default 0.4,
  coef_equip    numeric(5,3) default 0.1,
  sort_order    smallint default 0,
  amount        numeric(18,2) generated always as (volume * unit_price) stored
);

-- Variation Order & klaim EOT
create table if not exists variation_orders (
  id            uuid primary key default gen_random_uuid(),
  code          text unique,
  project_id    uuid references projects(id) on delete cascade,
  vo_type       text,                    -- penambahan | pengurangan | perubahan
  description   text,
  value         numeric(18,2) default 0,
  time_impact_days int default 0,
  status        approval_status default 'diajukan',
  requested_at  date default current_date,
  approved_by   uuid references employees(id)
);

-- Risk register
create table if not exists risks (
  id            uuid primary key default gen_random_uuid(),
  project_id    uuid references projects(id) on delete cascade,
  category      text,
  description   text,
  probability   smallint check (probability between 1 and 5),
  impact        smallint check (impact between 1 and 5),
  score         smallint generated always as (probability * impact) stored,
  mitigation    text,
  contingency   text,
  owner_id      uuid references employees(id),
  status        text default 'aktif'
);

-- =====================================================================
-- 4. PROPOSAL & DOKUMEN
-- =====================================================================
create table if not exists proposals (
  id            uuid primary key default gen_random_uuid(),
  number        text unique,
  customer_id   uuid references customers(id),
  project_id    uuid references projects(id),
  subject       text,
  service_type  text,
  duration      text,
  value         numeric(18,2),
  validity_days int default 30,
  sections      jsonb default '[]'::jsonb,
  scope         text[],
  status        approval_status default 'draft',
  created_by    uuid references employees(id),
  created_at    timestamptz default now()
);

create table if not exists documents (
  id            uuid primary key default gen_random_uuid(),
  doc_number    text unique not null,
  name          text not null,
  doc_type      text,          -- prosedur | JSA | WPS | drawing | ITP | QC report | SOP
  project_id    uuid references projects(id) on delete set null,
  version       text default 'Rev.0',
  is_current    boolean default true,
  file_url      text,
  qr_token      text unique default encode(gen_random_bytes(12),'hex'),
  approved_by   uuid references employees(id),
  approved_at   timestamptz,
  status        approval_status default 'draft',
  created_at    timestamptz default now()
);

create table if not exists document_revisions (
  id          uuid primary key default gen_random_uuid(),
  document_id uuid references documents(id) on delete cascade,
  version     text,
  changes     text,
  file_url    text,
  created_by  uuid references employees(id),
  created_at  timestamptz default now()
);

-- =====================================================================
-- 5. WAREHOUSE & PURCHASING
-- =====================================================================
create table if not exists warehouses (
  id      uuid primary key default gen_random_uuid(),
  code    text unique,
  name    text not null,
  location text,
  type    text default 'utama'      -- utama | site | trading
);

create table if not exists suppliers (
  id          uuid primary key default gen_random_uuid(),
  code        text unique,
  name        text not null,
  category    text,
  city        text,
  phone       text,
  email       text,
  payment_term text default 'NET 30',
  rating      numeric(3,1) default 4.0,
  is_top      boolean default false
);

create table if not exists materials (
  id            uuid primary key default gen_random_uuid(),
  sku           text unique not null,
  name          text not null,
  category      text,
  unit          text,
  min_stock     numeric(14,2) default 0,
  max_stock     numeric(14,2) default 0,
  unit_price    numeric(16,2) default 0,
  lead_time_days int default 7,
  abc_class     char(1) default 'B',
  default_supplier uuid references suppliers(id),
  is_active     boolean default true
);

create table if not exists stock_balances (
  id            uuid primary key default gen_random_uuid(),
  material_id   uuid references materials(id) on delete cascade,
  warehouse_id  uuid references warehouses(id) on delete cascade,
  qty_on_hand   numeric(14,3) default 0,
  qty_reserved  numeric(14,3) default 0,
  avg_cost      numeric(16,2) default 0,
  unique(material_id, warehouse_id)
);

create table if not exists stock_moves (
  id            uuid primary key default gen_random_uuid(),
  material_id   uuid references materials(id),
  warehouse_id  uuid references warehouses(id),
  move_type     text,                 -- in | out | transfer | adjustment | opname
  qty           numeric(14,3) not null,
  unit_cost     numeric(16,2),
  ref_doc       text,                 -- GR-xxxx | ISS-xxxx | PO-xxxx
  project_id    uuid references projects(id),
  note          text,
  created_by    uuid references employees(id),
  created_at    timestamptz default now()
);
create index if not exists idx_moves_material on stock_moves(material_id, created_at desc);

create table if not exists purchase_requests (
  id          uuid primary key default gen_random_uuid(),
  number      text unique,
  project_id  uuid references projects(id),
  requested_by uuid references employees(id),
  needed_date date,
  status      approval_status default 'diajukan',
  notes       text,
  created_at  timestamptz default now()
);

create table if not exists purchase_request_items (
  id          uuid primary key default gen_random_uuid(),
  pr_id       uuid references purchase_requests(id) on delete cascade,
  material_id uuid references materials(id),
  qty         numeric(14,3),
  est_price   numeric(16,2)
);

create table if not exists purchase_orders (
  id            uuid primary key default gen_random_uuid(),
  number        text unique,
  pr_id         uuid references purchase_requests(id),
  supplier_id   uuid references suppliers(id),
  project_id    uuid references projects(id),
  order_date    date default current_date,
  due_date      date,
  subtotal      numeric(18,2) default 0,
  tax           numeric(18,2) default 0,
  total         numeric(18,2) default 0,
  status        text default 'draft',   -- draft | diajukan | disetujui | dikirim | diterima | partial
  approved_by   uuid references employees(id),
  approved_at   timestamptz,
  created_at    timestamptz default now()
);

create table if not exists po_items (
  id          uuid primary key default gen_random_uuid(),
  po_id       uuid references purchase_orders(id) on delete cascade,
  material_id uuid references materials(id),
  qty         numeric(14,3),
  price       numeric(16,2),
  received    numeric(14,3) default 0
);

create table if not exists goods_receipts (
  id          uuid primary key default gen_random_uuid(),
  number      text unique,
  po_id       uuid references purchase_orders(id),
  warehouse_id uuid references warehouses(id),
  received_at date default current_date,
  qc_status   text default 'pending',
  status      text default 'complete',   -- complete | partial | pending_qc
  note        text,
  received_by uuid references employees(id)
);

-- =====================================================================
-- 6. FINANCE / ERP
-- =====================================================================
create table if not exists chart_of_accounts (
  id      uuid primary key default gen_random_uuid(),
  code    text unique not null,
  name    text not null,
  type    text,           -- asset | liability | equity | revenue | expense
  parent_id uuid references chart_of_accounts(id)
);

create table if not exists journal_entries (
  id          uuid primary key default gen_random_uuid(),
  number      text unique,
  entry_date  date default current_date,
  description text,
  project_id  uuid references projects(id),
  is_posted   boolean default false,
  created_by  uuid references employees(id),
  created_at  timestamptz default now()
);

create table if not exists journal_lines (
  id        uuid primary key default gen_random_uuid(),
  journal_id uuid references journal_entries(id) on delete cascade,
  account_id uuid references chart_of_accounts(id),
  debit     numeric(18,2) default 0,
  credit    numeric(18,2) default 0
);

create table if not exists invoices (
  id            uuid primary key default gen_random_uuid(),
  number        text unique not null,
  customer_id   uuid references customers(id),
  project_id    uuid references projects(id),
  invoice_date  date default current_date,
  due_date      date,
  term          text,
  dpp           numeric(18,2) default 0,
  tax           numeric(18,2) default 0,
  total         numeric(18,2) default 0,
  paid_amount   numeric(18,2) default 0,
  status        text default 'belum_lunas',   -- belum_lunas | sebagian | lunas | jatuh_tempo
  notes         text,
  created_at    timestamptz default now()
);
create index if not exists idx_invoice_status on invoices(status, due_date);

create table if not exists payments (
  id          uuid primary key default gen_random_uuid(),
  invoice_id  uuid references invoices(id) on delete cascade,
  paid_at     date default current_date,
  amount      numeric(18,2),
  method      text,
  reference   text,
  proof_url   text,
  created_by  uuid references employees(id)
);

create table if not exists bank_accounts (
  id        uuid primary key default gen_random_uuid(),
  company_id uuid references companies(id),
  bank_name text,
  account_no text,
  account_type text default 'operasional',
  balance   numeric(18,2) default 0,
  last_sync timestamptz
);

create table if not exists expenses (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid references projects(id),
  category    text,
  description text,
  amount      numeric(16,2),
  expense_date date default current_date,
  status      approval_status default 'diajukan',
  requested_by uuid references employees(id),
  approved_by uuid references employees(id),
  receipt_url text,
  created_at  timestamptz default now()
);

create table if not exists budget_costs (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid references projects(id),
  category    text,       -- Material | Upah | Alat | Subkon
  account_code text,
  description text,
  amount      numeric(16,2),
  rab_code    text,       -- mapping ke rab_items.code
  vendor_id   uuid references suppliers(id),
  cost_date   date default current_date,
  status      approval_status default 'disetujui'
);

-- =====================================================================
-- 7. HRD & PAYROLL
-- =====================================================================
create table if not exists attendance (
  id            uuid primary key default gen_random_uuid(),
  employee_id   uuid references employees(id) on delete cascade,
  work_date     date not null default current_date,
  check_in      time,
  check_out     time,
  status        text default 'hadir',      -- hadir | terlambat | sakit | cuti | izin | alpha
  site          text,
  lat           numeric(10,7),
  lng           numeric(10,7),
  selfie_url    text,
  overtime_hours numeric(4,1) default 0,
  unique(employee_id, work_date)
);

create table if not exists leave_requests (
  id          uuid primary key default gen_random_uuid(),
  employee_id uuid references employees(id) on delete cascade,
  leave_type  text,        -- cuti_tahunan | sakit | izin | dinas
  date_from   date,
  date_to     date,
  days        int,
  reason      text,
  attachment_url text,
  status      approval_status default 'diajukan',
  approved_by uuid references employees(id),
  created_at  timestamptz default now()
);

create table if not exists overtime_requests (
  id          uuid primary key default gen_random_uuid(),
  employee_id uuid references employees(id) on delete cascade,
  work_date   date,
  hours       numeric(4,1),
  rate_multiplier numeric(3,2) default 1.5,
  reason      text,
  status      approval_status default 'diajukan',
  approved_by uuid references employees(id)
);

create table if not exists payroll_runs (
  id          uuid primary key default gen_random_uuid(),
  period      text unique,        -- 2025-12
  gross       numeric(18,2) default 0,
  deductions  numeric(18,2) default 0,
  net         numeric(18,2) default 0,
  headcount   int default 0,
  status      text default 'draft',      -- draft | diproses | dibayar
  paid_on     date,
  processed_by uuid references employees(id),
  created_at  timestamptz default now()
);

create table if not exists payslips (
  id          uuid primary key default gen_random_uuid(),
  payroll_id  uuid references payroll_runs(id) on delete cascade,
  employee_id uuid references employees(id),
  base_salary numeric(16,2) default 0,
  allowance   numeric(16,2) default 0,
  overtime    numeric(16,2) default 0,
  bpjs_kes    numeric(14,2) default 0,
  bpjs_tk     numeric(14,2) default 0,
  pph21       numeric(14,2) default 0,
  other_deduction numeric(14,2) default 0,
  take_home   numeric(16,2) default 0,
  pdf_url     text
);

create table if not exists trainings (
  id        uuid primary key default gen_random_uuid(),
  name      text,
  provider  text,
  start_date date,
  end_date  date,
  attendees int default 0,
  status    text default 'terjadwal'
);

create table if not exists recruitment (
  id          uuid primary key default gen_random_uuid(),
  position    text,
  division_id uuid references divisions(id),
  qty         int default 1,
  candidates  int default 0,
  stage       text,
  opened_at   date default current_date,
  needed_by   date,
  status      text default 'open'
);

-- =====================================================================
-- 8. K3 / HSE & CSMS
-- =====================================================================
create table if not exists safety_observations (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid references projects(id),
  obs_type    text,        -- near_miss | unsafe_action | unsafe_condition
  severity    text default 'Medium',
  description text,
  location    text,
  photo_urls  text[],
  reporter_id uuid references employees(id),
  status      text default 'baru',   -- baru | investigasi | tindak_lanjut | selesai
  action_taken text,
  created_at  timestamptz default now()
);

create table if not exists toolbox_meetings (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid references projects(id),
  meeting_date date default current_date,
  topic       text,
  attendees   int,
  photo_url   text,
  leader_id   uuid references employees(id)
);

create table if not exists permits_to_work (
  id          uuid primary key default gen_random_uuid(),
  number      text unique,
  project_id  uuid references projects(id),
  permit_type text,       -- hot_work | confined_space | working_at_height | lifting
  valid_from  timestamptz,
  valid_to    timestamptz,
  issuer_id   uuid references employees(id),
  status      approval_status default 'diajukan',
  jsa_url     text
);

create table if not exists safety_stats (
  id          uuid primary key default gen_random_uuid(),
  period      text unique,
  man_hours   numeric(14,0) default 0,
  lti         int default 0,
  near_miss   int default 0,
  unsafe_action int default 0,
  unsafe_condition int default 0,
  ppe_compliance numeric(5,2),
  audit_score numeric(5,2)
);

-- =====================================================================
-- 9. FLEET & ASET
-- =====================================================================
create table if not exists assets (
  id          uuid primary key default gen_random_uuid(),
  code        text unique,
  name        text,
  asset_type  text,        -- blasting | compressor | crane | welding | vehicle | scaffolding
  location    text,
  status      text default 'idle',
  purchase_value numeric(18,2),
  book_value  numeric(18,2),
  next_service date
);

create table if not exists vessels (
  id            uuid primary key default gen_random_uuid(),
  code          text unique,
  name          text,
  vessel_type   text,
  flag          text,
  status        text default 'operasi',
  hull_condition int,
  last_dock     date,
  next_dock     date,
  cert_expiry   date
);

create table if not exists maintenance_orders (
  id          uuid primary key default gen_random_uuid(),
  asset_id    uuid references assets(id) on delete cascade,
  vessel_id   uuid references vessels(id) on delete cascade,
  wo_number   text unique,
  description text,
  priority    text default 'normal',
  scheduled_at date,
  completed_at date,
  cost        numeric(16,2),
  status      text default 'open'
);

-- =====================================================================
-- 10. FIELD REPORTS (dari aplikasi mobile pelaksana)
-- =====================================================================
create table if not exists daily_reports (
  id            uuid primary key default gen_random_uuid(),
  project_id    uuid references projects(id) on delete cascade,
  report_date   date default current_date,
  reporter_id   uuid references employees(id),
  weather       text,
  manpower      int default 0,
  summary       text,
  status        text default 'dikirim',   -- draft | dikirim | diverifikasi
  verified_by   uuid references employees(id),
  verified_at   timestamptz,
  device_id     text,
  synced_at     timestamptz default now(),
  created_at    timestamptz default now()
);

create table if not exists daily_report_items (
  id          uuid primary key default gen_random_uuid(),
  report_id   uuid references daily_reports(id) on delete cascade,
  rab_item_code text,
  description text,
  volume      numeric(14,3),
  unit        text,
  photo_urls  text[]
);

create table if not exists field_photos (
  id          uuid primary key default gen_random_uuid(),
  project_id  uuid references projects(id) on delete cascade,
  report_id   uuid references daily_reports(id) on delete cascade,
  storage_path text,
  lat         numeric(10,7),
  lng         numeric(10,7),
  taken_at    timestamptz default now(),
  caption     text
);

create table if not exists offline_queue_log (
  id          uuid primary key default gen_random_uuid(),
  device_id   text,
  payload     jsonb,
  synced_at   timestamptz default now()
);

-- =====================================================================
-- 11. AUDIT TRAIL & APPROVAL
-- =====================================================================
create table if not exists audit_logs (
  id          bigserial primary key,
  actor_id    uuid references employees(id),
  actor_email text,
  action      text,        -- create | update | delete | approve | reject | login | export
  module      text,
  entity      text,
  entity_id   text,
  detail      text,
  ip_address  text,
  user_agent  text,
  created_at  timestamptz default now()
);
create index if not exists idx_audit_created on audit_logs(created_at desc);

create table if not exists approvals (
  id            uuid primary key default gen_random_uuid(),
  module        text,          -- po | expense | vo | leave | payroll | pr
  entity_id     uuid,
  amount        numeric(18,2),
  required_role user_role,
  status        approval_status default 'diajukan',
  requested_by  uuid references employees(id),
  decided_by    uuid references employees(id),
  decided_at    timestamptz,
  note          text,
  created_at    timestamptz default now()
);

-- Fungsi otomatis menentukan approver berdasarkan nilai
create or replace function resolve_approver_role(p_amount numeric)
returns user_role language sql immutable as $$
  select case
    when p_amount <   10000000 then 'kadiv'::user_role
    when p_amount <   50000000 then 'kadiv'::user_role
    when p_amount <  250000000 then 'gm'::user_role
    else 'direktur'::user_role
  end
$$;

-- Trigger audit generik
create or replace function trg_audit() returns trigger language plpgsql as $$
begin
  insert into audit_logs(actor_id, action, module, entity, entity_id, detail)
  values (
    (select employee_id from profiles where id = auth.uid()),
    lower(tg_op), tg_table_name, tg_table_name,
    coalesce((case when tg_op = 'DELETE' then old.id::text else new.id::text end), '-'),
    case when tg_op = 'DELETE' then old::text else new::text end
  );
  return coalesce(new, old);
end $$;

do $$
declare t text;
begin
  foreach t in array array['projects','purchase_orders','invoices','expenses','variation_orders',
                            'payroll_runs','employees','materials','documents','safety_observations']
  loop
    execute format('drop trigger if exists aud_%1$s on %1$s', t);
    execute format('create trigger aud_%1$s after insert or update or delete on %1$s
                    for each row execute function trg_audit()', t);
  end loop;
end $$;

-- updated_at triggers
do $$
declare t text;
begin
  foreach t in array array['customers','leads','projects','employees','materials','documents']
  loop
    execute format('drop trigger if exists upd_%1$s on %1$s', t);
    execute format('create trigger upd_%1$s before update on %1$s
                    for each row execute function set_updated_at()', t);
  end loop;
end $$;

-- =====================================================================
-- 12. VIEWS ANALITIK (dipakai dashboard & AI assistant)
-- =====================================================================
create or replace view v_project_health as
select p.id, p.code, p.name, p.status, p.progress,
       round(p.spent / nullif(p.budget,0) * 100, 2) as cost_absorption_pct,
       round((p.contract_value - p.budget) / nullif(p.contract_value,0) * 100, 2) as margin_pct,
       round(p.progress / 100.0 / nullif(p.spent / nullif(p.budget,0),0), 2) as cpi,
       case
         when p.spent / nullif(p.budget,0) > (p.progress/100.0) + 0.12 then 'kritis'
         when p.spent / nullif(p.budget,0) > (p.progress/100.0) + 0.05 then 'waspada'
         else 'sehat'
       end as health
from projects p
where p.status = 'berjalan';

create or replace view v_low_stock as
select m.id, m.sku, m.name, m.unit, m.min_stock, m.max_stock,
       coalesce(sum(sb.qty_on_hand),0) as stock,
       greatest(m.max_stock - coalesce(sum(sb.qty_on_hand),0), 0) as reorder_qty,
       m.unit_price, m.lead_time_days, s.name as supplier
from materials m
left join stock_balances sb on sb.material_id = m.id
left join suppliers s on s.id = m.default_supplier
group by m.id, s.name
having coalesce(sum(sb.qty_on_hand),0) < m.min_stock;

create or replace view v_ar_aging as
select i.id, i.number, c.name as customer, i.project_id, i.due_date,
       i.total - i.paid_amount as outstanding,
       (current_date - i.due_date) as days_overdue,
       case
         when current_date <= i.due_date then 'current'
         when current_date - i.due_date <= 30 then '1-30'
         when current_date - i.due_date <= 60 then '31-60'
         when current_date - i.due_date <= 90 then '61-90'
         else '>90'
       end as bucket
from invoices i
join customers c on c.id = i.customer_id
where i.total > i.paid_amount;

create or replace view v_cert_expiring as
select e.full_name, c.name as certification, c.number, c.expires_at,
       (c.expires_at - current_date) as days_left
from certifications c
join employees e on e.id = c.employee_id
where c.expires_at - current_date < 120
order by c.expires_at;

create or replace view v_dashboard_kpi as
select
  (select count(*) from projects where status = 'berjalan') as active_projects,
  (select coalesce(sum(contract_value),0) from projects where status = 'berjalan') as active_contract_value,
  (select coalesce(sum(total - paid_amount),0) from invoices) as total_ar,
  (select count(*) from v_low_stock) as low_stock_items,
  (select coalesce(sum(value * probability/100.0),0) from leads where stage not in ('menang','kalah')) as weighted_pipeline,
  (select coalesce(sum(man_hours),0) from safety_stats where period like to_char(now(),'YYYY') || '%') as ytd_man_hours;

-- =====================================================================
-- 13. ROW LEVEL SECURITY
-- =====================================================================
alter table projects             enable row level security;
alter table invoices             enable row level security;
alter table expenses             enable row level security;
alter table payslips             enable row level security;
alter table payroll_runs         enable row level security;
alter table employees            enable row level security;
alter table daily_reports        enable row level security;
alter table safety_observations  enable row level security;
alter table audit_logs           enable row level security;
alter table leads                enable row level security;
alter table purchase_orders      enable row level security;
alter table stock_balances       enable row level security;
alter table materials            enable row level security;
alter table documents            enable row level security;

-- Helper: role user saat ini
create or replace function current_role_name() returns user_role
language sql stable as $$
  select coalesce((select role from profiles where id = auth.uid()), 'mandor'::user_role)
$$;

create or replace function current_employee_id() returns uuid
language sql stable as $$ select (select employee_id from profiles where id = auth.uid()) $$;

-- Direktur & GM: akses penuh (kecuali auditor read-only)
drop policy if exists p_all_direksi on projects;
create policy p_all_direksi on projects for all
  using (current_role_name() in ('direktur','gm','auditor'))
  with check (current_role_name() in ('direktur','gm'));
drop policy if exists p_all_invoices on invoices;
create policy p_all_invoices on invoices for all
  using (current_role_name() in ('direktur','gm','finance','auditor'))
  with check (current_role_name() in ('direktur','gm','finance'));
drop policy if exists p_all_expenses on expenses;
create policy p_all_expenses on expenses for all
  using (current_role_name() in ('direktur','gm','finance','auditor','pm'))
  with check (current_role_name() in ('direktur','gm','finance','pm'));
drop policy if exists p_leads on leads;
create policy p_leads on leads for all
  using (current_role_name() in ('direktur','gm','kadiv','auditor'))
  with check (current_role_name() in ('direktur','gm','kadiv'));
drop policy if exists p_po on purchase_orders;
create policy p_po on purchase_orders for all
  using (current_role_name() in ('direktur','gm','purchasing','finance','auditor'))
  with check (current_role_name() in ('direktur','gm','purchasing'));

-- PM/SM hanya proyek yang dipegang; mandor hanya proyek penugasan
drop policy if exists p_project_site on projects;
create policy p_project_site on projects for select
  using (
    current_role_name() in ('pm','site_manager','mandor','qc')
    and (pm_id = current_employee_id() or sm_id = current_employee_id() or mandor_id = current_employee_id())
  );

drop policy if exists p_daily_report_own on daily_reports;
create policy p_daily_report_own on daily_reports for all
  using (reporter_id = current_employee_id() or current_role_name() in ('direktur','gm','pm','site_manager','auditor'))
  with check (reporter_id = current_employee_id());

drop policy if exists p_sor_own on safety_observations;
create policy p_sor_own on safety_observations for all
  using (current_role_name() in ('direktur','gm','pm','site_manager','qc','auditor') or reporter_id = current_employee_id())
  with check (reporter_id = current_employee_id());

-- Payroll: sangat terbatas
drop policy if exists p_payroll_hr on payroll_runs;
create policy p_payroll_hr on payroll_runs for all
  using (current_role_name() in ('direktur','hrd','auditor'))
  with check (current_role_name() in ('direktur','hrd'));
drop policy if exists p_payslip_self on payslips;
create policy p_payslip_self on payslips for select
  using (employee_id = current_employee_id() or current_role_name() in ('direktur','hrd','auditor'));

-- Karyawan: hanya lihat data sendiri; HRD & direksi lihat semua
drop policy if exists p_employee_self on employees;
create policy p_employee_self on employees for select
  using (current_role_name() in ('direktur','gm','hrd','kadiv','auditor') or id = current_employee_id());

-- Warehouse: baca semua staf internal, tulis purchasing/logistik
drop policy if exists p_material_read on materials;
create policy p_material_read on materials for select using (auth.uid() is not null);
drop policy if exists p_material_write on materials;
create policy p_material_write on materials for all
  using (current_role_name() in ('purchasing','logistik','gm','direktur'))
  with check (current_role_name() in ('purchasing','logistik','gm','direktur'));
drop policy if exists p_stock_read on stock_balances;
create policy p_stock_read on stock_balances for select using (auth.uid() is not null);

-- Dokumen: semua boleh baca dokumen terkontrol, hanya engineering/QC yang menulis
drop policy if exists p_doc_read on documents;
create policy p_doc_read on documents for select using (auth.uid() is not null);
drop policy if exists p_doc_write on documents;
create policy p_doc_write on documents for all
  using (current_role_name() in ('kadiv','pm','qc','gm','direktur'))
  with check (current_role_name() in ('kadiv','pm','qc','gm','direktur'));

-- Audit log: hanya direksi & auditor
drop policy if exists p_audit_read on audit_logs;
create policy p_audit_read on audit_logs for select
  using (current_role_name() in ('direktur','auditor','gm'));
drop policy if exists p_audit_insert on audit_logs;
create policy p_audit_insert on audit_logs for insert with check (true);

-- =====================================================================
-- 14. STORAGE BUCKETS
-- =====================================================================
insert into storage.buckets (id, name, public) values
  ('project-photos','project-photos', false),
  ('documents','documents', false),
  ('avatars','avatars', true),
  ('payroll-pdf','payroll-pdf', false)
on conflict (id) do nothing;

-- Foto proyek: hanya user login, upload oleh pelaksana
drop policy if exists p_storage_photos_read on storage.objects;
create policy p_storage_photos_read on storage.objects for select
  using (bucket_id = 'project-photos' and auth.uid() is not null);
drop policy if exists p_storage_photos_write on storage.objects;
create policy p_storage_photos_write on storage.objects for insert
  with check (bucket_id = 'project-photos' and auth.uid() is not null);

drop policy if exists p_storage_doc_read on storage.objects;
create policy p_storage_doc_read on storage.objects for select
  using (bucket_id = 'documents' and auth.uid() is not null);

create table if not exists notifications (
  id          uuid primary key default gen_random_uuid(),
  user_id     uuid references profiles(id) on delete cascade,
  title       text,
  body        text,
  module      text,
  is_read     boolean default false,
  created_at  timestamptz default now()
);
create index if not exists idx_notif_user on notifications(user_id, is_read);

-- =====================================================================
-- 15. REALTIME
-- =====================================================================
do $$
begin
  begin execute 'alter publication supabase_realtime add table daily_reports'; exception when duplicate_object then null; end;
  begin execute 'alter publication supabase_realtime add table safety_observations'; exception when duplicate_object then null; end;
  begin execute 'alter publication supabase_realtime add table approvals'; exception when duplicate_object then null; end;
  begin execute 'alter publication supabase_realtime add table notifications'; exception when duplicate_object then null; end;
exception when undefined_object then null;
end $$;


-- (seed data dipindah ke migrasi terpisah: 02_seed_master.sql)

-- ==================== 20251203000002_seed_master.sql ====================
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

-- ==================== 20251203000003_auth_profiles.sql ====================
-- =====================================================================
--  03. AUTH → PROFIL + PERAN (RBAC)
--  Setiap user Supabase Auth otomatis mendapat baris di public.profiles.
--  Peran default 'mandor' (hak paling kecil) — dinaikkan oleh admin.
-- =====================================================================

-- ---------- trigger: auth.users → profiles ----------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer set search_path = public
as $$
begin
  insert into public.profiles (id, full_name, role, employee_id, is_active)
  values (
    new.id,
    coalesce(
      new.raw_user_meta_data->>'full_name',
      (select e.full_name from public.employees e where lower(e.email) = lower(new.email) limit 1),
      initcap(replace(split_part(new.email, '@', 1), '.', ' '))
    ),
    coalesce((new.raw_user_meta_data->>'role')::user_role, 'mandor'::user_role),
    (select e.id from public.employees e where lower(e.email) = lower(new.email) limit 1),
    true
  )
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- helper: hubungkan profil ke data karyawan lewat email ----------
create or replace function public.link_profile_to_employee()
returns int
language plpgsql security definer set search_path = public
as $$
declare n int;
begin
  update profiles p
     set employee_id = e.id
    from employees e
   where lower(e.email) = lower((select email from auth.users u where u.id = p.id))
     and p.employee_id is null;
  get diagnostics n = row_count;
  return n;
end $$;

-- ---------- fungsi: jadikan user sebagai direktur (dipanggil manual sekali) ----------
create or replace function public.grant_role(p_email text, p_role user_role)
returns text
language plpgsql security definer set search_path = public
as $$
declare uid uuid;
begin
  select id into uid from auth.users where lower(email) = lower(p_email);
  if uid is null then
    return 'USER TIDAK DITEMUKAN: ' || p_email || ' — buat user dulu di Authentication > Users';
  end if;
  insert into profiles (id, full_name, role) values (uid, split_part(p_email,'@',1), p_role)
  on conflict (id) do update set role = p_role;
  perform link_profile_to_employee();
  return 'OK: ' || p_email || ' → ' || p_role::text;
end $$;

-- ---------- view ringkas untuk aplikasi ----------
create or replace view v_me as
select p.id as user_id, u.email, p.full_name, p.role, p.employee_id,
       e.nip, e.position, e.site, e.photo_url
from profiles p
join auth.users u on u.id = p.id
left join employees e on e.id = p.employee_id or (p.employee_id is null and lower(e.email) = lower(u.email));

-- ---------- izin eksekusi ----------
revoke all on function public.grant_role(text, user_role) from public;
grant execute on function public.grant_role(text, user_role) to service_role;

-- ---------- catatan ----------
comment on function public.grant_role is
  'Jalankan sekali per user: select public.grant_role(''email@domain.com'', ''direktur'');';


-- =====================================================================
--  SEED REFERENSI: daftar akun yang harus dibuat admin di Supabase Auth
--  (Authentication → Users → Add user, centang "Auto Confirm User")
--  Setelah user dibuat, jalankan grant_role() sesuai baris di bawah.
--  Password awal HARUS diganti user saat login pertama.
-- =====================================================================
create table if not exists public.auth_seed_reference (
  email text primary key,
  full_name text,
  role public.user_role,
  employee_nip text,
  note text
);

insert into public.auth_seed_reference (email, full_name, role, employee_nip, note) values
  ('purwanto@limasamudra.co.id',  'Purwanto',        'direktur',     'LSI-001', 'Akses penuh semua modul + approval > Rp 500 juta'),
  ('khresna@limasamudra.co.id',   'Khresna',         'gm',           'LSI-002', 'Approval Rp 100–500 juta, semua proyek'),
  ('fajar@limasamudra.co.id',     'Fajar Nugroho',   'finance',      'LSI-003', 'Invoice, pembayaran, kas & bank, laporan keuangan'),
  ('wahyu@limasamudra.co.id',     'Wahyu Saputra',   'purchasing',   'LSI-004', 'PR → PO → penerimaan barang'),
  ('sopandi@limasamudra.co.id',   'Sopandi',         'kadiv',        'LSI-005', 'Kepala produksi/workshop, approval teknis'),
  ('qc@limasamudra.co.id',        'Adimintrasi QC',  'qc',           'LSI-006', 'Inspeksi mutu, berita acara QC'),
  ('rizky@limasamudra.co.id',      'Rizky Pratama',   'pm',           'LSI-007', 'Marine engineer, proyek kapal'),
  ('hendra@limasamudra.co.id',    'Hendra Wijaya',   'pm',           'LSI-008', 'Project Manager (proyek yang dipimpin)'),
  ('bambang@limasamudra.co.id',   'Bambang Sujarwo', 'site_manager', 'LSI-009', 'Laporan harian, K3, foto lapangan'),
  ('hrd@limasamudra.co.id',       'Siti Aminah',     'hrd',          'LSI-012', 'Data karyawan, absensi, cuti, payroll'),
  ('marketing@limasamudra.co.id', 'Rudi Hartono',    'pm',           'LSI-016', 'CRM: lead, penawaran, aktivitas pelanggan'),
  ('estimator@limasamudra.co.id', 'Teguh Prasetyo',  'pm',           'LSI-017', 'RAB, estimasi biaya, proposal teknis'),
  ('k3@limasamudra.co.id',        'Ahmad Fauzi',     'qc',           'LSI-018', 'K3/CSMS, permit to work, insiden'),
  ('gudang@limasamudra.co.id',    'Wahid Hidayat',   'logistik',     'LSI-019', 'Stok, mutasi gudang, opname')
on conflict (email) do update set role = excluded.role, full_name = excluded.full_name, employee_nip = excluded.employee_nip;

-- tampilkan panduan pembuatan akun
comment on table public.auth_seed_reference is
  'Daftar akun yang harus dibuat di Supabase Auth; jalankan select public.grant_role(email, role) setelahnya.';

-- ==================== 20251203000004_rls_hardening.sql ====================
-- =====================================================================
--  04. RLS HARDENING — matriks hak akses final
--  Prinsip: "baca luas untuk staf internal, tulis sempit sesuai peran".
--  - anon (belum login)  : tidak melihat data apa pun
--  - authenticated       : baca data operasional sesuai modul
--  - data sensitif       : payroll, payslip, rekening bank, audit → tertutup
--  Aman dijalankan berulang.
-- =====================================================================

-- ---------- 1. Aktifkan RLS di SEMUA tabel public ----------
do $$
declare t record;
begin
  for t in
    select c.relname from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public' and c.relkind = 'r'
      and c.relname <> 'auth_seed_reference'
  loop
    execute format('alter table public.%I enable row level security', t.relname);
  end loop;
end $$;

-- ---------- 2. Hak dasar ----------
grant usage on schema public to anon, authenticated;
revoke all on all tables in schema public from anon;
grant select, insert, update, delete on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated;
-- view & fungsi auth hanya untuk yang login
grant usage on schema auth to authenticated;
revoke all on schema auth from anon;

-- ---------- 2b. Fungsi bantu peran (SECURITY DEFINER → tidak memicu RLS berulang) ----------
create or replace function current_role_name() returns user_role
language sql stable security definer set search_path = public as $$
  select coalesce((select role from profiles where id = auth.uid()), 'mandor'::user_role)
$$;

create or replace function current_employee_id() returns uuid
language sql stable security definer set search_path = public as $$
  select (select employee_id from profiles where id = auth.uid())
$$;

grant execute on function current_role_name() to authenticated, anon;
grant execute on function current_employee_id() to authenticated, anon;

-- ---------- 3. Profil: baca sendiri + direksi/HRD ----------
drop policy if exists p_profiles_self on profiles;
create policy p_profiles_self on profiles for select
  using (id = auth.uid() or current_role_name() in ('direktur','gm','hrd','auditor'));
drop policy if exists p_profiles_update_self on profiles;
create policy p_profiles_update_self on profiles for update
  using (id = auth.uid() or current_role_name() in ('direktur','hrd'))
  with check (id = auth.uid() or current_role_name() in ('direktur','hrd'));

-- ---------- 4. Master data: semua staf boleh baca ----------
do $$
declare t text;
begin
  foreach t in array array['customers','suppliers','warehouses','employees','materials',
                           'stock_balances','milestones','rab_items','rab_headers','certifications',
                           'trainings','assets','vessels','attendance','leave_requests',
                           'overtime_requests','project_issues','progress_snapshots','notifications']
  loop
    execute format('drop policy if exists p_read_all_%I on public.%I', t, t);
    execute format('create policy p_read_all_%I on public.%I for select using (auth.uid() is not null)', t, t);
  end loop;
end $$;

-- Pelaksana (PM/SM/mandor) boleh memperbarui proyek yang dipegangnya
-- (progres, serapan biaya, milestone) — perubahan tetap terekam di audit_logs
drop policy if exists p_project_site_update on projects;
create policy p_project_site_update on projects for update
  using (pm_id = current_employee_id() or sm_id = current_employee_id() or mandor_id = current_employee_id())
  with check (pm_id = current_employee_id() or sm_id = current_employee_id() or mandor_id = current_employee_id());

-- ---------- 5. Komersial & operasional: baca luas, tulis sesuai peran ----------
-- invoice & PO sebelumnya hanya untuk direksi/finance; sekarang terbaca semua staf
do $$
declare t text;
begin
  foreach t in array array['invoices','purchase_orders','expenses','budget_costs','leads',
                           'documents','risks','safety_observations','daily_reports','variation_orders',
                           'goods_receipts','purchase_requests','safety_stats','permits_to_work']
  loop
    execute format('drop policy if exists p_read_all_%I on public.%I', t, t);
    execute format('create policy p_read_all_%I on public.%I for select using (auth.uid() is not null)', t, t);
  end loop;
end $$;

-- penulisan: pemilik modul
drop policy if exists p_write_invoices on invoices;
create policy p_write_invoices on invoices for all
  using (current_role_name() in ('direktur','gm','finance'))
  with check (current_role_name() in ('direktur','gm','finance'));

drop policy if exists p_write_po on purchase_orders;
create policy p_write_po on purchase_orders for all
  using (current_role_name() in ('direktur','gm','purchasing'))
  with check (current_role_name() in ('direktur','gm','purchasing'));

drop policy if exists p_write_expenses on expenses;
create policy p_write_expenses on expenses for all
  using (requested_by = current_employee_id() or current_role_name() in ('direktur','gm','finance'))
  with check (requested_by = current_employee_id() or current_role_name() in ('direktur','gm','finance'));

drop policy if exists p_write_leads on leads;
create policy p_write_leads on leads for all
  using (current_role_name() in ('direktur','gm','kadiv','pm'))
  with check (current_role_name() in ('direktur','gm','kadiv','pm'));

drop policy if exists p_write_budget_costs on budget_costs;
create policy p_write_budget_costs on budget_costs for all
  using (current_role_name() in ('direktur','gm','finance','kadiv','pm'))
  with check (current_role_name() in ('direktur','gm','finance','kadiv','pm'));

-- absensi: hanya milik sendiri (pelaksana di lapangan)
drop policy if exists p_attendance_own on attendance;
create policy p_attendance_own on attendance for all
  using (employee_id = current_employee_id() or current_role_name() in ('direktur','gm','hrd'))
  with check (employee_id = current_employee_id() or current_role_name() in ('direktur','gm','hrd'));

drop policy if exists p_leave_own on leave_requests;
create policy p_leave_own on leave_requests for all
  using (employee_id = current_employee_id() or current_role_name() in ('direktur','gm','hrd','kadiv','pm'))
  with check (employee_id = current_employee_id() or current_role_name() in ('direktur','gm','hrd'));

drop policy if exists p_overtime_own on overtime_requests;
create policy p_overtime_own on overtime_requests for all
  using (employee_id = current_employee_id() or current_role_name() in ('direktur','gm','hrd','kadiv','pm'))
  with check (employee_id = current_employee_id() or current_role_name() in ('direktur','gm','hrd'));

-- ---------- 6. Data sensitif: TETAP tertutup ----------
-- payroll_runs & payslips: hanya direktur, HRD, auditor (lihat migrasi 01)
-- rekening bank: keuangan & direksi
drop policy if exists p_bank_finance on bank_accounts;
create policy p_bank_finance on bank_accounts for select
  using (current_role_name() in ('direktur','gm','finance','auditor'));

-- audit log: direksi & auditor (lihat migrasi 01)

-- ---------- 7. Approval: semua boleh lihat status, hanya approver yang memutuskan ----------
drop policy if exists p_approvals_read on approvals;
create policy p_approvals_read on approvals for select using (auth.uid() is not null);
drop policy if exists p_approvals_insert on approvals;
create policy p_approvals_insert on approvals for insert
  with check (requested_by = current_employee_id() or current_role_name() in ('direktur','gm','finance','purchasing','hrd','kadiv','pm'));
drop policy if exists p_approvals_update on approvals;
create policy p_approvals_update on approvals for update
  using (current_role_name() in ('direktur','gm','finance','purchasing','hrd','kadiv','pm'))
  with check (true);

-- ---------- 8. Dokumentasi matriks ----------
comment on policy p_read_all_invoices on invoices is 'Baca invoice terbuka untuk seluruh staf login; tulis hanya finance/direksi';


-- ---------- 9. Tabel anak & permintaan pembelian ----------
drop policy if exists p_pr_all on purchase_requests;
create policy p_pr_all on purchase_requests for all
  using (auth.uid() is not null)
  with check (requested_by = current_employee_id() or current_role_name() in ('direktur','gm','purchasing','logistik','pm','site_manager','mandor'));

drop policy if exists p_pri_all on purchase_request_items;
create policy p_pri_all on purchase_request_items for all
  using (auth.uid() is not null) with check (auth.uid() is not null);

drop policy if exists p_dri_all on daily_report_items;
create policy p_dri_all on daily_report_items for all
  using (auth.uid() is not null) with check (auth.uid() is not null);

drop policy if exists p_gr_all on goods_receipts;
create policy p_gr_all on goods_receipts for all
  using (auth.uid() is not null) with check (auth.uid() is not null);

-- ==================== 20251203000005_employee_privacy.sql ====================
-- =====================================================================
--  05. PRIVASI DATA KARYAWAN
--  Sebelumnya policy "baca semua" di migrasi 04 membuat semua staf bisa
--  membaca tabel employees — termasuk gaji pokok, tunjangan, NPWP, BPJS.
--  Perbaikan:
--    • tabel employees kembali terbatas: diri sendiri + HRD/direksi/kadiv/auditor
--    • disediakan view v_employee_directory (tanpa data gaji) untuk kebutuhan
--      direktori internal, daftar penugasan, dan dropdown di aplikasi
--  Aman dijalankan berulang.
-- =====================================================================

drop policy if exists p_read_all_employees on employees;

drop policy if exists p_employee_self on employees;
create policy p_employee_self on employees for select
  using (
    current_role_name() in ('direktur','gm','hrd','kadiv','auditor','finance')
    or id = current_employee_id()
  );

-- HRD & direksi boleh mengubah data karyawan
drop policy if exists p_employee_write on employees;
create policy p_employee_write on employees for all
  using (current_role_name() in ('direktur','gm','hrd'))
  with check (current_role_name() in ('direktur','gm','hrd'));

-- ---------- Direktori aman (tanpa gaji/NPWP/BPJS) ----------
create or replace view v_employee_directory as
select e.id, e.nip, e.full_name, e.position, d.name as division, e.grade,
       e.status, e.site, e.home_base, e.email, e.phone, e.joined_at, e.contract_type
from employees e
left join divisions d on d.id = e.division_id;

revoke all on v_employee_directory from anon;
grant select on v_employee_directory to authenticated;

comment on view v_employee_directory is
  'Direktori karyawan tanpa data sensitif (gaji, NPWP, BPJS). Aman untuk semua staf login.';

-- ---------- Verifikasi cepat ----------
-- select count(*) from employees;              -- site_manager: 1, hrd/direktur: 20
-- select count(*) from v_employee_directory;   -- semua staf: 20
