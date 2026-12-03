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
