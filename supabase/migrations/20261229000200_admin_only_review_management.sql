do $$
declare
  review_policy record;
begin
  for review_policy in
    select policyname
    from pg_catalog.pg_policies
    where schemaname = 'public'
      and tablename = 'reviews'
      and cmd in ('UPDATE', 'DELETE', 'ALL')
  loop
    execute pg_catalog.format(
      'drop policy %I on public.reviews',
      review_policy.policyname
    );
  end loop;
end;
$$;

revoke update, delete on public.reviews from public, anon, authenticated;
revoke update (name, rating, text, status) on public.reviews from public, anon, authenticated;
grant update (name, rating, text, status) on public.reviews to authenticated;
grant delete on public.reviews to authenticated;

create policy reviews_update_admin
  on public.reviews for update to authenticated
  using ((select public.is_admin()))
  with check ((select public.is_admin()));

create policy reviews_delete_admin
  on public.reviews for delete to authenticated
  using ((select public.is_admin()));
