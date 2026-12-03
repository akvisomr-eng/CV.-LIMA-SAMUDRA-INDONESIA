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
