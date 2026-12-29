begin;

select plan(60);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, is_anonymous, created_at, updated_at
) values
  ('10000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', null, '', null, '{"provider":"anonymous","providers":["anonymous"]}', '{"role":"admin"}', true, now(), now()),
  ('10000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'regular.two@example.com', '', now(), '{}', '{}', false, now(), now()),
  ('10000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'saishahanda@gmail.com', '', now(), '{}', '{}', false, now(), now()),
  ('10000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'rashmiprk@gmail.com', '', now(), '{}', '{}', false, now(), now()),
  ('10000000-0000-4000-8000-000000000005', 'authenticated', 'authenticated', 'saishahanda23@gmail.com', '', now(), '{}', '{}', false, now(), now());

select is((select role from public.profiles where user_id = '10000000-0000-4000-8000-000000000001'), 'user', 'anonymous metadata cannot grant admin');
select is((select role from public.profiles where user_id = '10000000-0000-4000-8000-000000000002'), 'user', 'regular account gets user role');
select is((select role from public.profiles where user_id = '10000000-0000-4000-8000-000000000003'), 'user', 'former allowlisted Saisha account gets user role');
select is((select role from public.profiles where user_id = '10000000-0000-4000-8000-000000000004'), 'user', 'former allowlisted Rashmi account gets user role');
select is((select role from public.profiles where user_id = '10000000-0000-4000-8000-000000000005'), 'user', 'designated admin receives user role by default');

update public.profiles
set role = 'admin'
where user_id = '10000000-0000-4000-8000-000000000005';
select is((select role from public.profiles where user_id = '10000000-0000-4000-8000-000000000005'), 'admin', 'trusted provisioning can promote the designated account');
select is((select count(*)::integer from pg_catalog.pg_policies where schemaname = 'public' and tablename = 'reviews' and cmd in ('UPDATE', 'ALL')), 1, 'only one admin-only update policy remains');
select is((select count(*)::integer from pg_catalog.pg_policies where schemaname = 'public' and tablename = 'reviews' and cmd in ('DELETE', 'ALL')), 1, 'only one admin-only delete policy remains');

insert into public.reviews (id, user_id, name, rating, text, status) values
  ('20000000-0000-4000-8000-000000000001', '10000000-0000-4000-8000-000000000001', 'Learner One', 5, 'A published review from learner one.', 'published'),
  ('20000000-0000-4000-8000-000000000002', '10000000-0000-4000-8000-000000000002', 'Learner Two', 4, 'A published review from learner two.', 'published'),
  ('20000000-0000-4000-8000-000000000003', '10000000-0000-4000-8000-000000000001', 'Learner One', 3, 'A hidden review from learner one.', 'hidden'),
  ('20000000-0000-4000-8000-000000000004', '10000000-0000-4000-8000-000000000001', 'Learner One', 5, 'A review for owner deletion test.', 'published');

set local role anon;
select is((select count(*)::integer from public.reviews), 3, 'anonymous visitors see only published reviews');
select is((select count(*)::integer from public.reviews where status = 'hidden'), 0, 'anonymous visitors cannot read hidden reviews');
select throws_ok($$insert into public.reviews (name, rating, text) values ('Anonymous', 5, 'Anonymous review should fail.')$$, '42501', 'permission denied for table reviews', 'anonymous visitors cannot submit reviews');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000001', true);
select is((select count(*)::integer from public.reviews), 4, 'anonymous user sees published and own hidden reviews');
select lives_ok($$insert into public.reviews (name, rating, text) values ('New Learner', 5, 'New reviews publish immediately.')$$, 'anonymous user can submit a review');
select is((select count(*)::integer from public.reviews where user_id = auth.uid() and text = 'New reviews publish immediately.' and status = 'published'), 1, 'new review receives authenticated owner and published status');
select throws_ok($$insert into public.reviews (name, rating, text) values ('Rapid Learner', 5, 'A second review is too soon.')$$, 'P0001', 'A new review can be submitted once per minute.', 'anonymous visitor submissions are rate limited');
select lives_ok($$delete from public.reviews where user_id = auth.uid() and text = 'New reviews publish immediately.'$$, 'anonymous owner cannot delete their published review');
select is((select count(*)::integer from public.reviews where user_id = auth.uid() and text = 'New reviews publish immediately.'), 1, 'anonymous-owned review remains after delete attempt');
select throws_ok($$insert into public.reviews (name, rating, text) values ('Rapid Learner', 5, 'Deleting does not reset rate limits.')$$, 'P0001', 'A new review can be submitted once per minute.', 'deleting a review does not bypass the rate limit');
select throws_ok($$select * from public.review_submission_limits$$, '42501', 'permission denied for table review_submission_limits', 'anonymous users cannot read rate-limit data');
select throws_ok($$update public.profiles set role = 'admin' where user_id = auth.uid()$$, '42501', 'permission denied for table profiles', 'anonymous visitor cannot promote self to admin');
select lives_ok($$update public.reviews set text = 'Unauthorized anonymous edit.' where id = '20000000-0000-4000-8000-000000000001'$$, 'anonymous user cannot edit own review');
select is((select text from public.reviews where id = '20000000-0000-4000-8000-000000000001'), 'A published review from learner one.', 'own review remains unchanged after anonymous edit attempt');
select lives_ok($$update public.reviews set text = 'Unauthorized anonymous edit of another.' where id = '20000000-0000-4000-8000-000000000002'$$, 'anonymous user cannot edit another review');
select is((select text from public.reviews where id = '20000000-0000-4000-8000-000000000002'), 'A published review from learner two.', 'another review remains unchanged after anonymous edit attempt');
select lives_ok($$update public.reviews set text = 'Unauthorized hidden review edit.' where id = '20000000-0000-4000-8000-000000000003'$$, 'anonymous user cannot edit own hidden review');
select is((select status from public.reviews where id = '20000000-0000-4000-8000-000000000003'), 'hidden', 'owner edit leaves hidden status intact');
select lives_ok($$update public.reviews set status = 'published' where id = '20000000-0000-4000-8000-000000000003'$$, 'anonymous user cannot restore hidden review');
select is((select status from public.reviews where id = '20000000-0000-4000-8000-000000000003'), 'hidden', 'hidden review status remains unchanged after restore attempt');
select throws_ok($$update public.reviews set user_id = '10000000-0000-4000-8000-000000000002' where id = '20000000-0000-4000-8000-000000000001'$$, '42501', 'permission denied for table reviews', 'anonymous user cannot transfer ownership');
select lives_ok($$delete from public.reviews where id = '20000000-0000-4000-8000-000000000004'$$, 'anonymous owner cannot delete own review');
select is((select count(*)::integer from public.reviews where id = '20000000-0000-4000-8000-000000000004'), 1, 'own published review remains after delete attempt');
select lives_ok($$delete from public.reviews where id = '20000000-0000-4000-8000-000000000002'$$, 'deleting another user review affects no rows and does not expose it');
select is((select text from public.reviews where id = '20000000-0000-4000-8000-000000000002'), 'A published review from learner two.', 'other owner review remains unchanged');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
select is((select count(*)::integer from public.reviews), 4, 'second regular user sees published reviews only');
select lives_ok($$update public.reviews set text = 'Unauthorized edit attempt.' where id = '20000000-0000-4000-8000-000000000001'$$, 'editing another user review affects no rows');
select is((select text from public.reviews where id = '20000000-0000-4000-8000-000000000001'), 'A published review from learner one.', 'another user cannot change review text');
select lives_ok($$update public.reviews set text = 'Unauthorized regular edit.' where id = '20000000-0000-4000-8000-000000000002'$$, 'regular user cannot edit own review');
select is((select text from public.reviews where id = '20000000-0000-4000-8000-000000000002'), 'A published review from learner two.', 'regular user own review remains unchanged');
select lives_ok($$update public.reviews set status = 'hidden' where id = '20000000-0000-4000-8000-000000000002'$$, 'regular user cannot hide a review');
select is((select status from public.reviews where id = '20000000-0000-4000-8000-000000000002'), 'published', 'regular user cannot change review moderation status');
select lives_ok($$delete from public.reviews where id = '20000000-0000-4000-8000-000000000002'$$, 'regular user cannot delete own review');
select is((select count(*)::integer from public.reviews where id = '20000000-0000-4000-8000-000000000002'), 1, 'regular user own review remains after delete attempt');
select lives_ok($$delete from public.reviews where id = '20000000-0000-4000-8000-000000000001'$$, 'regular user cannot delete another review');
select is((select text from public.reviews where id = '20000000-0000-4000-8000-000000000001'), 'A published review from learner one.', 'another review remains after regular delete attempt');
select throws_ok($$update public.profiles set role = 'admin' where user_id = '10000000-0000-4000-8000-000000000002'$$, '42501', 'permission denied for table profiles', 'regular user cannot promote self to admin');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000005', true);
select is((select count(*)::integer from public.reviews), 5, 'first administrator sees all reviews including hidden');
select throws_ok($$insert into public.reviews (name, rating, text) values (repeat('N', 80) || ' ', 5, 'A review with an overlong raw name.')$$, '23514', 'new row for relation "reviews" violates check constraint "reviews_name_raw_length_check"', 'database rejects raw names over the input limit');
select throws_ok($$insert into public.reviews (name, rating, text) values ('Learner Name', 5, repeat('x', 2000) || ' ')$$, '23514', 'new row for relation "reviews" violates check constraint "reviews_text_raw_length_check"', 'database rejects raw review text over the input limit');
select throws_ok($$insert into public.reviews (name, rating, text) values ('Learner Name', 6, 'A review with an invalid rating.')$$, '23514', 'new row for relation "reviews" violates check constraint "reviews_rating_check"', 'database rejects ratings outside one to five');
select lives_ok($$update public.reviews set text = 'Administrator edited another account review.' where id = '20000000-0000-4000-8000-000000000002'$$, 'administrator can edit any review');
select is((select text from public.reviews where id = '20000000-0000-4000-8000-000000000002'), 'Administrator edited another account review.', 'administrator review edit is persisted');
select lives_ok($$update public.reviews set status = 'hidden' where id = '20000000-0000-4000-8000-000000000002'$$, 'first administrator can hide any review');
select is((select status from public.reviews where id = '20000000-0000-4000-8000-000000000002'), 'hidden', 'admin moderation status is persisted');

reset role;
set local role anon;
select is((select count(*)::integer from public.reviews), 3, 'hidden reviews disappear from public reads immediately');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000005', true);
select is((select count(*)::integer from public.reviews), 5, 'designated administrator sees all reviews');
select lives_ok($$update public.reviews set status = 'published' where id = '20000000-0000-4000-8000-000000000002'$$, 'designated administrator can restore hidden review');
select is((select status from public.reviews where id = '20000000-0000-4000-8000-000000000002'), 'published', 'administrator restoration is persisted');
select lives_ok($$delete from public.reviews where id = '20000000-0000-4000-8000-000000000001'$$, 'administrator can delete any review');
select is((select count(*)::integer from public.reviews where id = '20000000-0000-4000-8000-000000000001'), 0, 'admin deletion is applied');
select throws_ok($$update public.profiles set role = 'user' where user_id = '10000000-0000-4000-8000-000000000005'$$, '42501', 'permission denied for table profiles', 'admin role can only be changed by trusted provisioning');

select * from finish();
rollback;
