-- Wish: виконайте цей скрипт один раз у Supabase → SQL Editor → Run.
-- Він створює профілі, простір пари, вішліст і можливість видалити власний акаунт.

create table if not exists public.profiles (
  id uuid primary key references auth.users (id) on delete cascade,
  display_name text not null check (char_length(trim(display_name)) between 1 and 40),
  created_at timestamptz not null default now()
);

create table if not exists public.couples (
  id uuid primary key default gen_random_uuid(),
  invite_code text not null unique,
  created_by uuid not null,
  created_at timestamptz not null default now()
);

create table if not exists public.couple_members (
  user_id uuid primary key references public.profiles (id) on delete cascade,
  couple_id uuid not null references public.couples (id) on delete cascade,
  joined_at timestamptz not null default now()
);

create index if not exists couple_members_couple_id_idx
  on public.couple_members (couple_id);

create table if not exists public.wishlist_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles (id) on delete cascade,
  name text not null check (char_length(trim(name)) between 1 and 120),
  url text not null check (url ~* '^https?://' and char_length(url) <= 2000),
  image_url text check (
    image_url is null
    or (image_url ~* '^https?://' and char_length(image_url) <= 2000)
  ),
  created_at timestamptz not null default now()
);

create index if not exists wishlist_items_user_id_idx
  on public.wishlist_items (user_id, created_at desc);

alter table public.profiles enable row level security;
alter table public.couples enable row level security;
alter table public.couple_members enable row level security;
alter table public.wishlist_items enable row level security;

create or replace function public.ensure_profile()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  insert into public.profiles (id, display_name)
  select
    u.id,
    left(
      coalesce(
        nullif(trim(u.raw_user_meta_data ->> 'display_name'), ''),
        split_part(coalesce(u.email, 'guest'), '@', 1),
        'Гість'
      ),
      40
    )
  from auth.users u
  where u.id = auth.uid()
  on conflict (id) do nothing;
end;
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.profiles (id, display_name)
  values (
    new.id,
    left(
      coalesce(
        nullif(trim(new.raw_user_meta_data ->> 'display_name'), ''),
        split_part(coalesce(new.email, 'guest'), '@', 1),
        'Гість'
      ),
      40
    )
  )
  on conflict (id) do nothing;

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

insert into public.profiles (id, display_name)
select
  u.id,
  left(
    coalesce(
      nullif(trim(u.raw_user_meta_data ->> 'display_name'), ''),
      split_part(coalesce(u.email, 'guest'), '@', 1),
      'Гість'
    ),
    40
  )
from auth.users u
where not exists (
  select 1 from public.profiles p where p.id = u.id
);

create or replace function public.can_read_profile(target uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select target = auth.uid()
    or exists (
      select 1
      from public.couple_members me
      join public.couple_members them
        on them.couple_id = me.couple_id
      where me.user_id = auth.uid()
        and them.user_id = target
    );
$$;

create or replace function public.create_couple()
returns text
language plpgsql
security definer
set search_path = public
as $$
declare
  code text;
  new_id uuid;
  attempt int;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  perform pg_advisory_xact_lock(hashtext(auth.uid()::text));
  perform public.ensure_profile();

  if exists (
    select 1 from public.couple_members where user_id = auth.uid()
  ) then
    raise exception 'already_paired';
  end if;

  for attempt in 1..5 loop
    code := '';
    for i in 1..8 loop
      code := code || substr(
        'ABCDEFGHJKLMNPQRSTUVWXYZ23456789',
        1 + floor(random() * 32)::int,
        1
      );
    end loop;

    begin
      insert into public.couples (invite_code, created_by)
      values (code, auth.uid())
      returning id into new_id;
      exit;
    exception
      when unique_violation then
        new_id := null;
    end;
  end loop;

  if new_id is null then
    raise exception 'try_again';
  end if;

  insert into public.couple_members (user_id, couple_id)
  values (auth.uid(), new_id);

  return code;
end;
$$;

create or replace function public.join_couple(code text)
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  cid uuid;
  members int;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  perform public.ensure_profile();

  if exists (
    select 1 from public.couple_members where user_id = auth.uid()
  ) then
    raise exception 'already_paired';
  end if;

  select id into cid
  from public.couples
  where invite_code = upper(trim(code))
  for update;

  if cid is null then
    raise exception 'invalid_code';
  end if;

  select count(*) into members
  from public.couple_members
  where couple_id = cid;

  if members >= 2 then
    raise exception 'couple_full';
  end if;

  insert into public.couple_members (user_id, couple_id)
  values (auth.uid(), cid);
end;
$$;

create or replace function public.leave_couple()
returns void
language plpgsql
security definer
set search_path = public
as $$
declare
  cid uuid;
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  select couple_id into cid
  from public.couple_members
  where user_id = auth.uid();

  if cid is null then
    return;
  end if;

  delete from public.couple_members where user_id = auth.uid();
end;
$$;

create or replace function public.cleanup_empty_couple()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  delete from public.couples c
  where c.id = old.couple_id
    and not exists (
      select 1 from public.couple_members m where m.couple_id = c.id
    );
  return old;
end;
$$;

drop trigger if exists couple_members_cleanup on public.couple_members;
create trigger couple_members_cleanup
  after delete on public.couple_members
  for each row execute function public.cleanup_empty_couple();

create or replace function public.delete_own_account()
returns void
language plpgsql
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'not_authenticated';
  end if;

  delete from auth.users where id = auth.uid();
end;
$$;

drop policy if exists "profiles_select" on public.profiles;
drop policy if exists "profiles_update" on public.profiles;
drop policy if exists "couples_select" on public.couples;
drop policy if exists "couple_members_select" on public.couple_members;
drop policy if exists "wishlist_select" on public.wishlist_items;
drop policy if exists "wishlist_insert" on public.wishlist_items;
drop policy if exists "wishlist_delete" on public.wishlist_items;

create policy "profiles_select"
  on public.profiles
  for select
  to authenticated
  using (public.can_read_profile(id));

create policy "profiles_update"
  on public.profiles
  for update
  to authenticated
  using (id = auth.uid())
  with check (id = auth.uid());

create policy "couples_select"
  on public.couples
  for select
  to authenticated
  using (
    exists (
      select 1
      from public.couple_members m
      where m.couple_id = couples.id
        and m.user_id = auth.uid()
    )
  );

create policy "couple_members_select"
  on public.couple_members
  for select
  to authenticated
  using (public.can_read_profile(user_id));

create policy "wishlist_select"
  on public.wishlist_items
  for select
  to authenticated
  using (public.can_read_profile(user_id));

create policy "wishlist_insert"
  on public.wishlist_items
  for insert
  to authenticated
  with check (
    user_id = auth.uid()
    and char_length(trim(name)) between 1 and 120
    and url ~* '^https?://'
  );

create policy "wishlist_delete"
  on public.wishlist_items
  for delete
  to authenticated
  using (user_id = auth.uid());

grant usage on schema public to authenticated;

grant select, update on table public.profiles to authenticated;
grant select on table public.couples to authenticated;
grant select on table public.couple_members to authenticated;
grant select, insert, delete on table public.wishlist_items to authenticated;

revoke all on function public.ensure_profile() from public;
revoke all on function public.handle_new_user() from public;
revoke all on function public.can_read_profile(uuid) from public;
revoke all on function public.create_couple() from public;
revoke all on function public.join_couple(text) from public;
revoke all on function public.leave_couple() from public;
revoke all on function public.cleanup_empty_couple() from public;
revoke all on function public.delete_own_account() from public;

grant execute on function public.ensure_profile() to authenticated;
grant execute on function public.can_read_profile(uuid) to authenticated;
grant execute on function public.create_couple() to authenticated;
grant execute on function public.join_couple(text) to authenticated;
grant execute on function public.leave_couple() to authenticated;
grant execute on function public.delete_own_account() to authenticated;

notify pgrst, 'reload schema';
