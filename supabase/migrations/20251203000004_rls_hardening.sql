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
