begin;

select plan(42);

insert into auth.users (
  id, aud, role, email, encrypted_password, email_confirmed_at,
  raw_app_meta_data, raw_user_meta_data, created_at, updated_at
) values
  ('10000000-0000-4000-8000-000000000001', 'authenticated', 'authenticated', 'regular.one@example.com', '', now(), '{}', '{"role":"admin"}', now(), now()),
  ('10000000-0000-4000-8000-000000000002', 'authenticated', 'authenticated', 'regular.two@example.com', '', now(), '{}', '{}', now(), now()),
  ('10000000-0000-4000-8000-000000000003', 'authenticated', 'authenticated', 'saishahanda@gmail.com', '', now(), '{}', '{}', now(), now()),
  ('10000000-0000-4000-8000-000000000004', 'authenticated', 'authenticated', 'rashmiprk@gmail.com', '', now(), '{}', '{}', now(), now()),
  ('10000000-0000-4000-8000-000000000005', 'authenticated', 'authenticated', 'saishahanda23@gmail.com', '', null, '{}', '{}', now(), now());

select is((select role from public.profiles where user_id = '10000000-0000-4000-8000-000000000001'), 'user', 'untrusted user metadata cannot grant admin');
select is((select role from public.profiles where user_id = '10000000-0000-4000-8000-000000000002'), 'user', 'regular account gets user role');
select is((select role from public.profiles where user_id = '10000000-0000-4000-8000-000000000003'), 'user', 'former allowlisted Saisha account gets user role');
select is((select role from public.profiles where user_id = '10000000-0000-4000-8000-000000000004'), 'user', 'former allowlisted Rashmi account gets user role');
select is((select role from public.profiles where user_id = '10000000-0000-4000-8000-000000000005'), 'user', 'designated admin receives user role by default');

update auth.users
set email_confirmed_at = now()
where id = '10000000-0000-4000-8000-000000000005';
select is((select role from public.profiles where user_id = '10000000-0000-4000-8000-000000000005'), 'user', 'email verification does not auto-promote the designated account');

update public.profiles
set role = 'admin'
where user_id = '10000000-0000-4000-8000-000000000005';
select is((select role from public.profiles where user_id = '10000000-0000-4000-8000-000000000005'), 'admin', 'trusted provisioning can promote the designated account');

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
select is((select count(*)::integer from public.reviews), 4, 'regular user sees published and own hidden reviews');
select lives_ok($$insert into public.reviews (name, rating, text) values ('New Learner', 5, 'New reviews publish immediately.')$$, 'authenticated user can submit a review');
select is((select count(*)::integer from public.reviews where user_id = auth.uid() and text = 'New reviews publish immediately.' and status = 'published'), 1, 'new review receives authenticated owner and published status');
select lives_ok($$delete from public.reviews where user_id = auth.uid() and text = 'New reviews publish immediately.'$$, 'test submission can be removed by its owner');
select lives_ok($$update public.reviews set text = 'Edited own published review.' where id = '20000000-0000-4000-8000-000000000001'$$, 'regular user can edit own review');
select is((select text from public.reviews where id = '20000000-0000-4000-8000-000000000001'), 'Edited own published review.', 'own review edit is persisted');
select lives_ok($$update public.reviews set text = 'Edited own hidden review.' where id = '20000000-0000-4000-8000-000000000003'$$, 'owner can edit own hidden review without changing its status');
select is((select status from public.reviews where id = '20000000-0000-4000-8000-000000000003'), 'hidden', 'owner edit leaves hidden status intact');
select throws_ok($$update public.reviews set status = 'published' where id = '20000000-0000-4000-8000-000000000003'$$, '42501', 'Only administrators can change review ownership or moderation status', 'regular user cannot restore hidden review');
select throws_ok($$update public.reviews set user_id = '10000000-0000-4000-8000-000000000002' where id = '20000000-0000-4000-8000-000000000001'$$, '42501', 'permission denied for table reviews', 'regular user cannot transfer ownership');
select lives_ok($$delete from public.reviews where id = '20000000-0000-4000-8000-000000000004'$$, 'owner can delete own review');
select is((select count(*)::integer from public.reviews where id = '20000000-0000-4000-8000-000000000004'), 0, 'owner deletion is applied');
select lives_ok($$delete from public.reviews where id = '20000000-0000-4000-8000-000000000002'$$, 'deleting another user review affects no rows and does not expose it');
select is((select text from public.reviews where id = '20000000-0000-4000-8000-000000000002'), 'A published review from learner two.', 'other owner review remains unchanged');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000002', true);
select is((select count(*)::integer from public.reviews), 2, 'second regular user sees published reviews only');
select lives_ok($$update public.reviews set text = 'Unauthorized edit attempt.' where id = '20000000-0000-4000-8000-000000000001'$$, 'editing another user review affects no rows');
select is((select text from public.reviews where id = '20000000-0000-4000-8000-000000000001'), 'Edited own published review.', 'another user cannot change review text');
select lives_ok($$update public.reviews set text = 'Edited own review by learner two.' where id = '20000000-0000-4000-8000-000000000002'$$, 'second user can edit own review');
select throws_ok($$update public.reviews set status = 'hidden' where id = '20000000-0000-4000-8000-000000000002'$$, '42501', 'Only administrators can change review ownership or moderation status', 'regular user cannot hide a review');
select throws_ok($$update public.profiles set role = 'admin' where user_id = '10000000-0000-4000-8000-000000000002'$$, '42501', 'permission denied for table profiles', 'regular user cannot promote self to admin');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000005', true);
select is((select count(*)::integer from public.reviews), 3, 'first administrator sees all reviews including hidden');
select lives_ok($$update public.reviews set text = 'Administrator edited another account review.' where id = '20000000-0000-4000-8000-000000000002'$$, 'administrator can edit any review');
select is((select text from public.reviews where id = '20000000-0000-4000-8000-000000000002'), 'Administrator edited another account review.', 'administrator review edit is persisted');
select lives_ok($$update public.reviews set status = 'hidden' where id = '20000000-0000-4000-8000-000000000002'$$, 'first administrator can hide any review');
select is((select status from public.reviews where id = '20000000-0000-4000-8000-000000000002'), 'hidden', 'admin moderation status is persisted');

reset role;
set local role anon;
select is((select count(*)::integer from public.reviews), 1, 'hidden reviews disappear from public reads immediately');

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-4000-8000-000000000005', true);
select is((select count(*)::integer from public.reviews), 3, 'designated administrator sees all reviews');
select lives_ok($$update public.reviews set status = 'published' where id = '20000000-0000-4000-8000-000000000002'$$, 'designated administrator can restore hidden review');
select is((select status from public.reviews where id = '20000000-0000-4000-8000-000000000002'), 'published', 'administrator restoration is persisted');
select lives_ok($$delete from public.reviews where id = '20000000-0000-4000-8000-000000000001'$$, 'administrator can delete any review');
select is((select count(*)::integer from public.reviews where id = '20000000-0000-4000-8000-000000000001'), 0, 'admin deletion is applied');
select throws_ok($$update public.profiles set role = 'user' where user_id = '10000000-0000-4000-8000-000000000005'$$, '42501', 'permission denied for table profiles', 'admin role can only be changed by trusted provisioning');

select * from finish();
rollback;
