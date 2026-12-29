create table public.review_submission_limits (
  user_id uuid primary key references auth.users (id) on delete cascade,
  last_submitted_at timestamptz not null
);

alter table public.review_submission_limits enable row level security;
revoke all on public.review_submission_limits from public, anon, authenticated;

alter table public.reviews
  add constraint reviews_name_raw_length_check
  check (char_length(name) <= 80 and char_length(btrim(name)) >= 2)
  not valid;

alter table public.reviews
  add constraint reviews_text_raw_length_check
  check (char_length(text) <= 2000 and char_length(btrim(text)) >= 10)
  not valid;

create or replace function public.enforce_review_submission_rate_limit()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  current_user_id uuid := auth.uid();
  limited_user_id uuid;
begin
  if current_user_id is null then
    return new;
  end if;

  if new.user_id is distinct from current_user_id then
    raise exception 'A review must belong to the authenticated user'
      using errcode = '42501';
  end if;

  if public.is_admin() then
    return new;
  end if;

  perform pg_catalog.pg_advisory_xact_lock(
    pg_catalog.hashtextextended(current_user_id::text, 0)
  );

  insert into public.review_submission_limits as limits (user_id, last_submitted_at)
  values (current_user_id, statement_timestamp())
  on conflict (user_id) do update
    set last_submitted_at = statement_timestamp()
    where limits.last_submitted_at
      <= statement_timestamp() - interval '60 seconds'
  returning user_id into limited_user_id;

  if limited_user_id is null then
    raise exception 'A new review can be submitted once per minute.'
      using errcode = 'P0001';
  end if;

  return new;
end;
$$;

revoke all on function public.enforce_review_submission_rate_limit() from public, anon, authenticated;

drop trigger if exists reviews_enforce_submission_rate_limit on public.reviews;
create trigger reviews_enforce_submission_rate_limit
  before insert on public.reviews
  for each row execute function public.enforce_review_submission_rate_limit();
