-- =====================================================================
--  BERI PERAN KE SEMUA AKUN — tempel di SQL Editor lalu Run
--
--  Hanya jalankan untuk akun yang SUDAH Anda buat di Authentication → Users.
--  Akun yang belum ada akan dilewati dengan pesan "USER TIDAK DITEMUKAN"
--  (tidak error, jadi aman dijalankan sekarang walau baru 3 akun).
--
--  Hasilnya muncul sebagai daftar "OK: email → peran".
-- =====================================================================

select public.grant_role('purwanto@limasamudra.co.id',  'direktur')     as hasil
union all select public.grant_role('khresna@limasamudra.co.id',   'gm')
union all select public.grant_role('fajar@limasamudra.co.id',     'finance')
union all select public.grant_role('wahyu@limasamudra.co.id',     'purchasing')
union all select public.grant_role('sopandi@limasamudra.co.id',   'kadiv')
union all select public.grant_role('qc@limasamudra.co.id',        'qc')
union all select public.grant_role('rizky@limasamudra.co.id',     'pm')
union all select public.grant_role('hendra@limasamudra.co.id',    'pm')
union all select public.grant_role('bambang@limasamudra.co.id',   'site_manager')
union all select public.grant_role('hrd@limasamudra.co.id',       'hrd')
union all select public.grant_role('marketing@limasamudra.co.id', 'pm')
union all select public.grant_role('estimator@limasamudra.co.id', 'pm')
union all select public.grant_role('k3@limasamudra.co.id',        'qc')
union all select public.grant_role('gudang@limasamudra.co.id',    'logistik');

-- ---------------------------------------------------------------
--  Verifikasi: harus tampil peran yang benar (bukan "mandor")
-- ---------------------------------------------------------------
select u.email, p.role, e.nip, e.position, e.site
from profiles p
join auth.users u on u.id = p.id
left join employees e on e.id = p.employee_id
order by
  case p.role when 'direktur' then 1 when 'gm' then 2 when 'hrd' then 3 else 9 end,
  u.email;
