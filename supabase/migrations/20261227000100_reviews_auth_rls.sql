create table if not exists public.profiles (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  role text not null default 'user' check (role in ('admin', 'user')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.reviews (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  name text not null check (char_length(btrim(name)) between 2 and 80),
  rating smallint not null check (rating between 1 and 5),
  text text not null check (char_length(btrim(text)) between 10 and 2000),
  status text not null default 'published' check (status in ('published', 'hidden')),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists reviews_user_id_created_at_idx
  on public.reviews (user_id, created_at desc);
create index if not exists reviews_published_created_at_idx
  on public.reviews (created_at desc)
  where status = 'published';

alter table public.profiles enable row level security;
alter table public.reviews enable row level security;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.profiles
    where user_id = (select auth.uid())
      and role = 'admin'
  );
$$;

revoke all on function public.is_admin() from public, anon;
grant execute on function public.is_admin() to authenticated;

create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

create or replace function public.protect_review_moderation_fields()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not public.is_admin()
    and (
      new.user_id is distinct from old.user_id
      or new.status is distinct from old.status
    ) then
    raise exception 'Only administrators can change review ownership or moderation status'
      using errcode = '42501';
  end if;
  return new;
end;
$$;

revoke all on function public.protect_review_moderation_fields() from public, anon, authenticated;

create or replace function public.provision_profile_for_auth_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  normalized_email text := lower(coalesce(new.email, ''));
  assigned_role text := 'user';
begin
  if new.email_confirmed_at is not null
    and normalized_email in ('saishahanda@gmail.com', 'rashmiprk@gmail.com') then
    assigned_role := 'admin';
  end if;

  insert into public.profiles (user_id, email, role)
  values (new.id, normalized_email, assigned_role)
  on conflict (user_id) do update
    set email = excluded.email,
        role = excluded.role,
        updated_at = now();
  return new;
end;
$$;

revoke all on function public.provision_profile_for_auth_user() from public, anon, authenticated;

drop trigger if exists on_auth_user_profile_provisioned on auth.users;
create trigger on_auth_user_profile_provisioned
  after insert or update of email, email_confirmed_at on auth.users
  for each row execute function public.provision_profile_for_auth_user();

insert into public.profiles (user_id, email, role)
select
  id,
  lower(email),
  case
    when email_confirmed_at is not null
      and lower(email) in ('saishahanda@gmail.com', 'rashmiprk@gmail.com') then 'admin'
    else 'user'
  end
from auth.users
where email is not null
on conflict (user_id) do update
  set email = excluded.email,
      role = excluded.role,
      updated_at = now();

drop trigger if exists profiles_set_updated_at on public.profiles;
create trigger profiles_set_updated_at before update on public.profiles
  for each row execute function public.set_updated_at();
drop trigger if exists reviews_set_updated_at on public.reviews;
create trigger reviews_set_updated_at before update on public.reviews
  for each row execute function public.set_updated_at();
drop trigger if exists reviews_protect_moderation_fields on public.reviews;
create trigger reviews_protect_moderation_fields before update on public.reviews
  for each row execute function public.protect_review_moderation_fields();

revoke all on public.profiles from anon, authenticated;
revoke all on public.reviews from anon, authenticated;
grant select on public.profiles to authenticated;
grant select on public.reviews to anon, authenticated;
grant insert (name, rating, text) on public.reviews to authenticated;
grant update (name, rating, text, status) on public.reviews to authenticated;
grant delete on public.reviews to authenticated;

drop policy if exists profiles_read_self_or_admin on public.profiles;
drop policy if exists profiles_read_self on public.profiles;
create policy profiles_read_self
  on public.profiles for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists reviews_read_published on public.reviews;
create policy reviews_read_published
  on public.reviews for select to anon, authenticated
  using (status = 'published');

drop policy if exists reviews_read_own on public.reviews;
create policy reviews_read_own
  on public.reviews for select to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists reviews_read_admin on public.reviews;
create policy reviews_read_admin
  on public.reviews for select to authenticated
  using ((select public.is_admin()));

drop policy if exists reviews_insert_own_published on public.reviews;
create policy reviews_insert_own_published
  on public.reviews for insert to authenticated
  with check (
    user_id = (select auth.uid())
    and status = 'published'
  );

drop policy if exists reviews_update_own_published on public.reviews;
create policy reviews_update_own_published
  on public.reviews for update to authenticated
  using (user_id = (select auth.uid()))
  with check (user_id = (select auth.uid()));

drop policy if exists reviews_update_admin on public.reviews;
create policy reviews_update_admin
  on public.reviews for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

drop policy if exists reviews_delete_own on public.reviews;
create policy reviews_delete_own
  on public.reviews for delete to authenticated
  using (user_id = (select auth.uid()));

drop policy if exists reviews_delete_admin on public.reviews;
create policy reviews_delete_admin
  on public.reviews for delete to authenticated
  using ((select public.is_admin()));
