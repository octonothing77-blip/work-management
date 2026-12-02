-- ======================================================================
-- Supabase schema: ажилтны удирдлагын систем
-- Supabase төслийн "SQL Editor" дээр энэ файлыг бүхлээр нь нэг удаа ажиллуулна.
-- Дахин ажиллуулахад аюулгүй (idempotent) байхаар бичсэн.
-- ======================================================================

-- ---------- Хүснэгтүүд ----------
create table if not exists profiles (
  id          uuid primary key references auth.users(id) on delete cascade,
  email       text not null,
  name        text not null default '',
  role        text not null default 'Хэрэглэгч' check (role in ('Админ', 'Ажилтан', 'Хэрэглэгч')),
  position    text not null default '',
  department  text not null default '',
  education   text not null default '',
  experience  text not null default '',
  skills      text[] not null default '{}',
  phone       text not null default '',
  bio         text not null default '',
  active      boolean not null default false,   -- шинэ бүртгэл админ идэвхжүүлэх хүртэл хаалттай
  created_at  timestamptz not null default now()
);

create table if not exists compensation (          -- цалин: зөвхөн өөрөө болон админ харна
  user_id     uuid primary key references profiles(id) on delete cascade,
  base_salary numeric not null default 0
);

create table if not exists work_log (
  id       uuid primary key default gen_random_uuid(),
  user_id  uuid not null references profiles(id) on delete cascade,
  date     text not null,                        -- 'YYYY-MM-DD'
  start_at timestamptz not null,
  end_at   timestamptz not null,
  ms       bigint not null
);
create index if not exists work_log_user_date on work_log(user_id, date);

create table if not exists sessions (
  user_id  uuid primary key references profiles(id) on delete cascade,
  start_at timestamptz not null
);

create table if not exists tasks (
  id         uuid primary key,
  user_id    uuid not null references profiles(id) on delete cascade,
  title      text not null,
  due        text not null default '',
  month      text not null,                      -- 'YYYY-MM'
  status     text not null default 'open' check (status in ('open', 'done')),
  created_at timestamptz not null default now(),
  done_at    timestamptz
);

create table if not exists requests (
  id         uuid primary key,
  from_id    uuid not null references profiles(id) on delete cascade,
  to_id      uuid not null references profiles(id) on delete cascade,
  from_name  text not null default '',
  message    text not null,
  created_at timestamptz not null default now()
);

create table if not exists pay (
  user_id     uuid not null references profiles(id) on delete cascade,
  month       text not null,
  bonus       numeric not null default 0,
  paid        boolean not null default false,
  paid_amount numeric not null default 0,
  paid_at     timestamptz,
  received    boolean not null default false,
  received_at timestamptz,
  primary key (user_id, month)
);

create table if not exists leaves (
  id         uuid primary key,
  user_id    uuid not null references profiles(id) on delete cascade,
  type       text not null,
  from_date  text not null,
  to_date    text not null,
  reason     text not null default '',
  status     text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  note       text not null default '',
  created_at timestamptz not null default now(),
  decided_at timestamptz
);

create table if not exists announcements (
  id         uuid primary key,
  title      text not null,
  body       text not null default '',
  author     text not null default '',
  created_at timestamptz not null default now()
);

create table if not exists leaderboard (
  id          int primary key default 1 check (id = 1),
  computed_at timestamptz not null,
  month       text not null,
  rows        jsonb not null default '[]'
);

-- ---------- Эрхийн туслах функцүүд ----------
create or replace function is_admin() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role = 'Админ' and active)
$$;

create or replace function is_staff() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and role in ('Ажилтан', 'Админ') and active)
$$;

create or replace function is_active() returns boolean
language sql security definer stable set search_path = public as $$
  select exists (select 1 from profiles where id = auth.uid() and active)
$$;

-- ---------- Шинэ хэрэглэгч бүртгэгдэхэд profile үүсгэх ----------
-- Хэн ч өөрийгөө админ болгож чадахгүй: үргэлж 'Хэрэглэгч', идэвхгүй гэж үүснэ.
create or replace function handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
begin
  insert into profiles (id, email, name, role, active)
  values (new.id, new.email, coalesce(new.raw_user_meta_data ->> 'name', ''), 'Хэрэглэгч', false)
  on conflict (id) do nothing;
  return new;
end $$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users
  for each row execute function handle_new_user();

-- ---------- Админ биш хүн хамгаалагдсан талбарыг өөрчилж чадахгүй ----------
create or replace function protect_profile() returns trigger
language plpgsql as $$
begin
  if auth.uid() is not null and not is_admin() then
    if new.id <> old.id or new.email <> old.email or new.role <> old.role or new.active <> old.active then
      raise exception 'Эрх, имэйл, идэвхжилтийг зөвхөн админ өөрчилнө';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists protect_profile_trg on profiles;
create trigger protect_profile_trg before update on profiles
  for each row execute function protect_profile();

create or replace function protect_task() returns trigger
language plpgsql as $$
begin
  if auth.uid() is not null and not is_admin() then
    if new.user_id <> old.user_id or new.title <> old.title or new.due <> old.due or new.month <> old.month then
      raise exception 'Ажилтан зөвхөн даалгаврын төлвийг өөрчилнө';
    end if;
  end if;
  return new;
end $$;

drop trigger if exists protect_task_trg on tasks;
create trigger protect_task_trg before update on tasks
  for each row execute function protect_task();

-- ---------- Row Level Security ----------
alter table profiles      enable row level security;
alter table compensation  enable row level security;
alter table work_log      enable row level security;
alter table sessions      enable row level security;
alter table tasks         enable row level security;
alter table requests      enable row level security;
alter table pay           enable row level security;
alter table leaves        enable row level security;
alter table announcements enable row level security;
alter table leaderboard   enable row level security;

-- profiles
drop policy if exists profiles_select on profiles;
create policy profiles_select on profiles for select using (id = auth.uid() or is_admin());
drop policy if exists profiles_update_admin on profiles;
create policy profiles_update_admin on profiles for update using (is_admin()) with check (is_admin());
drop policy if exists profiles_update_self on profiles;
create policy profiles_update_self on profiles for update using (id = auth.uid() and active) with check (id = auth.uid());

-- compensation
drop policy if exists comp_select on compensation;
create policy comp_select on compensation for select using (user_id = auth.uid() or is_admin());
drop policy if exists comp_admin on compensation;
create policy comp_admin on compensation for all using (is_admin()) with check (is_admin());

-- work_log
drop policy if exists log_select on work_log;
create policy log_select on work_log for select using (user_id = auth.uid() or is_admin());
drop policy if exists log_insert on work_log;
create policy log_insert on work_log for insert with check (user_id = auth.uid() and is_active());
drop policy if exists log_delete on work_log;
create policy log_delete on work_log for delete using (is_admin());

-- sessions
drop policy if exists sessions_own on sessions;
create policy sessions_own on sessions for all using (user_id = auth.uid() and is_active()) with check (user_id = auth.uid() and is_active());
drop policy if exists sessions_admin on sessions;
create policy sessions_admin on sessions for all using (is_admin()) with check (is_admin());

-- tasks
drop policy if exists tasks_select on tasks;
create policy tasks_select on tasks for select using (user_id = auth.uid() or is_admin());
drop policy if exists tasks_admin on tasks;
create policy tasks_admin on tasks for all using (is_admin()) with check (is_admin());
drop policy if exists tasks_update_own on tasks;
create policy tasks_update_own on tasks for update using (user_id = auth.uid() and is_active()) with check (user_id = auth.uid());

-- requests
drop policy if exists req_select on requests;
create policy req_select on requests for select using (from_id = auth.uid() or to_id = auth.uid() or is_admin());
drop policy if exists req_insert on requests;
create policy req_insert on requests for insert with check (from_id = auth.uid() and is_active());
drop policy if exists req_delete on requests;
create policy req_delete on requests for delete using (is_admin());

-- pay (ажилтан зөвхөн receive_salary() функцээр "авсан" гэж тэмдэглэнэ)
drop policy if exists pay_select on pay;
create policy pay_select on pay for select using (user_id = auth.uid() or is_admin());
drop policy if exists pay_admin on pay;
create policy pay_admin on pay for all using (is_admin()) with check (is_admin());

-- leaves
drop policy if exists leaves_select on leaves;
create policy leaves_select on leaves for select using (user_id = auth.uid() or is_admin());
drop policy if exists leaves_insert on leaves;
create policy leaves_insert on leaves for insert with check (user_id = auth.uid() and status = 'pending' and is_active());
drop policy if exists leaves_admin on leaves;
create policy leaves_admin on leaves for update using (is_admin()) with check (is_admin());
drop policy if exists leaves_delete on leaves;
create policy leaves_delete on leaves for delete using (is_admin() or (user_id = auth.uid() and status = 'pending'));

-- announcements: ажилтан, админ харна; админ бичнэ
drop policy if exists news_select on announcements;
create policy news_select on announcements for select using (is_staff());
drop policy if exists news_admin on announcements;
create policy news_admin on announcements for all using (is_admin()) with check (is_admin());

-- leaderboard: хүн бүр уншина, бичих эрхгүй (зөвхөн доорх функцээр шинэчлэгдэнэ)
drop policy if exists board_select on leaderboard;
create policy board_select on leaderboard for select using (true);

-- ---------- Нийтэд харагдах ажилтны жагсаалт (имэйл, утас, цалингүй) ----------
create or replace view directory as
  select id, name, position, department, education, experience, skills, role
  from profiles
  where role = 'Ажилтан' and active;

-- ---------- Ажилтан цалингаа авсанаа баталгаажуулах ----------
create or replace function receive_salary(p_month text) returns void
language plpgsql security definer set search_path = public as $$
begin
  update pay set received = true, received_at = now()
   where user_id = auth.uid() and month = p_month and paid and not received;
  if not found then
    raise exception 'Олгогдсон цалин олдсонгүй';
  end if;
end $$;

-- ---------- Leaderboard: серверийн 24 цагийн тооцоо ----------
-- Оноо = 60% ирц + 40% даалгаврын биелэлт. Ирц = ажилласан өдөр /
-- (сарын эхнээс өнөөдрийг хүртэлх ажлын өдөр - зөвшөөрөгдсөн чөлөөний ажлын өдөр).
create or replace function compute_leaderboard() returns void
language plpgsql security definer set search_path = public as $$
declare
  tz     text := 'Asia/Ulaanbaatar';
  today  date := (now() at time zone tz)::date;
  mstart date := date_trunc('month', today)::date;
  mk     text := to_char(today, 'YYYY-MM');
  result jsonb;
begin
  with emp as (
    select id, name, position from profiles where role = 'Ажилтан' and active
  ),
  elapsed as (
    select count(*)::int as n
      from generate_series(mstart, today, interval '1 day') d
     where extract(isodow from d) < 6
  ),
  leave_days as (
    select distinct l.user_id, d::date as day
      from leaves l,
           generate_series(greatest(l.from_date::date, mstart), least(l.to_date::date, today), interval '1 day') d
     where l.status = 'approved' and extract(isodow from d) < 6
  ),
  stats as (
    select e.id, e.name, e.position,
      (select count(*) from (
         select 1 from work_log w
          where w.user_id = e.id and w.date like mk || '%'
          group by w.date having sum(w.ms) >= 60000) x) as present,
      coalesce((select sum(w.ms) from work_log w where w.user_id = e.id and w.date like mk || '%'), 0) as ms,
      (select count(*) from leave_days ld where ld.user_id = e.id) as leave_n,
      (select count(*) from tasks t where t.user_id = e.id and t.month = mk) as assigned,
      (select count(*) from tasks t where t.user_id = e.id and t.month = mk and t.status = 'done') as done
    from emp e
  ),
  scored as (
    select s.*,
      case
        when (select n from elapsed) - s.leave_n > 0
          then least(100, s.present::numeric / ((select n from elapsed) - s.leave_n) * 100)
        when s.present > 0 then 100
        else 0
      end as att
    from stats s
  ),
  final as (
    select c.*,
      case when c.assigned > 0 then 0.6 * c.att + 0.4 * (c.done::numeric / c.assigned * 100) else c.att end as score
    from scored c
  )
  select coalesce(jsonb_agg(
           jsonb_build_object('id', id, 'name', name, 'position', position,
                              'score', round(score), 'attendance', round(att),
                              'done', done, 'assigned', assigned, 'hours', round(ms / 3600000.0, 2))
           order by round(score) desc, done desc, ms desc, name), '[]'::jsonb)
    into result
    from final;

  insert into leaderboard (id, computed_at, month, rows) values (1, now(), mk, result)
  on conflict (id) do update set computed_at = excluded.computed_at, month = excluded.month, rows = excluded.rows;
end $$;

create or replace function get_leaderboard() returns jsonb
language plpgsql security definer set search_path = public as $$
declare
  r  leaderboard%rowtype;
  mk text := to_char((now() at time zone 'Asia/Ulaanbaatar')::date, 'YYYY-MM');
begin
  select * into r from leaderboard where id = 1;
  if not found or r.month <> mk or r.computed_at < now() - interval '24 hours' then
    perform compute_leaderboard();
    select * into r from leaderboard where id = 1;
  end if;
  return jsonb_build_object('computedAt', r.computed_at, 'month', r.month, 'rows', r.rows);
end $$;

create or replace function refresh_leaderboard() returns jsonb
language plpgsql security definer set search_path = public as $$
begin
  if not is_admin() then
    raise exception 'Зөвхөн админ шинэчилнэ';
  end if;
  perform compute_leaderboard();
  return get_leaderboard();
end $$;

-- ---------- Функцийн эрх ----------
revoke all on function compute_leaderboard() from public, anon, authenticated;
revoke all on function refresh_leaderboard() from public, anon;
revoke all on function receive_salary(text) from public, anon;
grant execute on function get_leaderboard() to anon, authenticated;
grant execute on function refresh_leaderboard() to authenticated;
grant execute on function receive_salary(text) to authenticated;
grant select on directory to anon, authenticated;

-- ======================================================================
-- ЭХНИЙ АДМИН: Supabase -> Authentication -> Users -> "Add user" дээр өөрийн имэйл,
-- нууц үгээр хэрэглэгч үүсгээд (Auto Confirm User сонгоно), дараа нь доорх мөрийн
-- имэйлийг солиод ажиллуулна:
--
--   update profiles set role = 'Админ', active = true, name = 'Админ' where email = 'ТАНЫ@ИМЭЙЛ';
--
-- ======================================================================
-- СОНГОЛТ: leaderboard-ийг өдөр бүр 00:05 (Улаанбаатар) автоматаар шинэчлэх.
-- Эхлээд Database -> Extensions дээр pg_cron-ийг идэвхжүүлээд дараахийг ажиллуулна:
--
--   select cron.schedule('leaderboard-daily', '5 16 * * *', $$select compute_leaderboard()$$);
--
-- (Үүнгүй ч гэсэн хуудас нээгдэхэд 24 цаг өнгөрсөн бол get_leaderboard() өөрөө шинэчилнэ.)
-- ======================================================================
