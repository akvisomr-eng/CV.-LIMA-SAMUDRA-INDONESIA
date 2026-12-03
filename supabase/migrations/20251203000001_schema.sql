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
