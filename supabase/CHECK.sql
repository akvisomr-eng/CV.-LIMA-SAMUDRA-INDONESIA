-- =====================================================================
--  CEK CEPAT SETELAH DEPLOY — SATU QUERY (satu hasil)
--  Tempel seluruh isi file ini di SQL Editor lalu Run.
--  Semua baris harus berstatus "OK". Kolom "v" hanya info jumlah.
-- =====================================================================

with cek(pemeriksaan, hasil, target, urut) as (
  values
    ('Tabel dibuat (min. 59)',               (select count(*) from information_schema.tables where table_schema='public' and table_type='BASE TABLE'), 59::numeric, 1),
    ('View analitik (min. 7)',              (select count(*) from information_schema.views where table_schema='public'),                            7::numeric, 2),
    ('Policy keamanan (RLS)',               (select count(*) from pg_policies where schemaname='public'),                                             60::numeric, 3),
    ('Tabel tanpa RLS (harus 0)',           (select count(*) from pg_class where relkind='r' and relnamespace='public'::regnamespace and not relrowsecurity and relname<>'auth_seed_reference'), 0::numeric, 4),
    ('Trigger otomatis',                    (select count(*) from pg_trigger where not tgisinternal),                                                 15::numeric, 5),
    ('Fungsi inti LSI (10 harus ada)',      (select count(*) from pg_proc p join pg_namespace n on n.oid=p.pronamespace
                                              where n.nspname='public' and p.proname in
                                              ('lsi_id','set_updated_at','trg_audit','next_number','resolve_approver_role',
                                               'current_role_name','current_employee_id','handle_new_user',
                                               'link_profile_to_employee','grant_role')),                            10::numeric, 6),
    ('Karyawan',                            (select count(*) from employees),                                                                         20::numeric, 7),
    ('Divisi',                              (select count(*) from divisions),                                                                          8::numeric, 8),
    ('Pelanggan',                           (select count(*) from customers),                                                                         15::numeric, 9),
    ('Supplier',                            (select count(*) from suppliers),                                                                         11::numeric, 10),
    ('Gudang',                              (select count(*) from warehouses),                                                                         4::numeric, 11),
    ('Proyek',                              (select count(*) from projects),                                                                           7::numeric, 12),
    ('Milestone proyek',                    (select count(*) from milestones),                                                                        23::numeric, 13),
    ('Material / SKU',                      (select count(*) from materials),                                                                         28::numeric, 14),
    ('Saldo stok per gudang',               (select count(*) from stock_balances),                                                                    28::numeric, 15),
    ('Item RAB',                            (select count(*) from rab_items),                                                                         17::numeric, 16),
    ('Lead CRM',                            (select count(*) from leads),                                                                              8::numeric, 17),
    ('Invoice',                             (select count(*) from invoices),                                                                          10::numeric, 18),
    ('Purchase Order',                      (select count(*) from purchase_orders),                                                                    8::numeric, 19),
    ('Slip gaji',                           (select count(*) from payslips),                                                                          20::numeric, 20),
    ('Akun referensi (auth_seed_reference)',(select count(*) from auth_seed_reference),                                                               14::numeric, 21),
    ('Proyek aktif (v_dashboard_kpi)',      (select active_projects from v_dashboard_kpi),                                                             4::numeric, 22),
    ('Nilai kontrak aktif (Rp)',            (select active_contract_value from v_dashboard_kpi),                                   13440000000::numeric, 23),
    ('SKU stok kritis (v_low_stock)',       (select count(*) from v_low_stock),                                                                        8::numeric, 24),
    ('Sertifikat ≤ 90 hari (min. 1)',        (select count(*) from v_cert_expiring),                                                                   1::numeric, 25),
    ('Invoice tanpa pelanggan (harus 0)',   (select count(*) from invoices i left join customers c on c.id=i.customer_id where c.id is null),           0::numeric, 26),
    ('Risiko tanpa proyek (harus 0)',       (select count(*) from risks r left join projects p on p.id=r.project_id where p.id is null),               0::numeric, 27),
    ('Baris audit tercatat',                (select count(*) from audit_logs),                                                                         0::numeric, 28)
)
select pemeriksaan,
       hasil,
       target,
       case
         when urut in (1,2,3,5,6,25,28) then case when hasil >= target then 'OK' else 'GAGAL' end  -- minimal
         else case when hasil = target then 'OK' else 'GAGAL' end                               -- tepat
       end as status
from cek
order by (case when (urut in (3,5,6,25,28) and hasil >= target) or (urut not in (3,5,6,25,28) and hasil = target) then 0 else 1 end),
         urut;
