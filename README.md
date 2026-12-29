# German Language School

A responsive React, TypeScript and Vite website for German Language School in Central Noida.

## Development

```sh
npm install
Copy-Item .env.example .env.local
npm run dev
```

Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY` in `.env.local` from the Supabase project API settings. The Supabase publishable/anon key is intended for browser use; do not put a service-role or secret key in any `VITE_` variable or frontend file. Without these variables the website still renders, but sign-in and shared reviews are disabled.

## Supabase setup

1. In Supabase Dashboard → Authentication → Sign In / Providers, enable **Anonymous Sign-Ins**, keep the Email provider enabled for administrator login, and turn **Confirm email** off. The website has no public email signup form. The local equivalents are `enable_anonymous_sign_ins = true`, `[auth.email] enabled = true`, and `enable_confirmations = false` in `supabase/config.toml`.
2. Start the local stack and test migrations before considering any hosted change:

   ```sh
   npx supabase start
   npm run test:db
   ```

3. Configure Supabase Dashboard → Authentication → URL Configuration:

   - Site URL: `https://YOUR_VERCEL_DOMAIN` (replace this placeholder with the actual production Vercel domain).
   - Redirect URLs: `http://localhost:5173/**`, `http://127.0.0.1:5173/**`, and `https://YOUR_VERCEL_DOMAIN/**`.

   The password reset flow redirects to `/reset-password`. Do not set the Site URL to localhost for the hosted project.
4. The website silently calls `auth.signInAnonymously()` when no session exists. **Write a review** opens immediately while session setup continues in the background; submission requires an authenticated visitor session, and the form offers a retry if setup fails. Supabase creates a profile row through the existing `auth.users` trigger, with the default `user` role; the anonymous profile has no email address. No signup form is shown to visitors.
5. Anonymous sessions are persisted in the browser's Supabase Auth storage and normally survive refreshes and browser restarts while that storage remains. Supabase anonymous users lose their identity after sign-out, cleared browser data, or switching devices. Admin sign-in replaces the current browser session; signing out creates a fresh anonymous session, so it cannot restore reviews belonging to the prior anonymous identity.
6. Only the trusted administrator should use the collapsed **Administrator sign in** interface. The designated account is `saishahanda23@gmail.com`; the app never assigns `admin` based on a submitted email or client metadata. Email confirmation being disabled means `email_confirmed_at` does not prove mailbox ownership.

#### Trusted manual admin provisioning

Only a trusted project owner may promote an account through Supabase Dashboard → SQL Editor. Confirm the administrator's identity through a trusted process independent of public signup, then inspect the candidate and verify its UUID:

```sql
select u.id, u.email, p.role
from auth.users u
join public.profiles p on p.user_id = u.id
where lower(u.email) = 'saishahanda23@gmail.com'
   or p.role = 'admin';
```

After independently verifying the person and matching UUID, promote by UUID—not by a value supplied from the browser:

```sql
update public.profiles p
set role = 'admin', updated_at = now()
where p.user_id = 'REPLACE_WITH_VERIFIED_AUTH_USER_UUID'
  and p.role = 'user';
```

Check the updated row afterward. Keep the profile `role` column inaccessible to browser clients. Never promote an account just because it registered using the designated email address. If an earlier deployment applied the former email allowlist, audit all admin profiles and have the trusted database owner demote any unintended admin roles after review. No hosted database changes are made by this repository task.

The previous allowlist addresses must remain ordinary users. If an audit shows either still marked `admin`, a trusted project owner can demote those exact accounts after reviewing the query result:

```sql
update public.profiles p
set role = 'user', updated_at = now()
from auth.users u
where p.user_id = u.id
  and lower(u.email) in ('saishahanda@gmail.com', 'rashmiprk@gmail.com')
  and p.role = 'admin';
```

The existing migration creates `profiles` and `reviews`, installs role provisioning, field constraints, grants, and RLS. `public.is_admin()` is a `SECURITY DEFINER` function with an empty search path; it checks the database `profiles.role` outside profile RLS, avoiding recursive policy evaluation. The browser cannot update profile rows or roles.

The policy behavior is:

| Policy | Anonymous API key (no user session) | Anonymous Supabase user | Admin |
| --- | --- | --- | --- |
| `reviews_read_published` | Read published reviews | Read published reviews | Read published reviews |
| `reviews_read_own` | No rows | Read own reviews, including own hidden rows | Read own rows |
| `reviews_read_admin` | Not applicable | Not applicable | Read all reviews, including hidden |
| `reviews_insert_own_published` | Denied | Insert only with `user_id = auth.uid()` and `status = 'published'` | Insert own published review |
| `reviews_update_admin` | Denied | Denied | Update any review and moderation status |
| `reviews_delete_admin` | Denied | Denied | Delete any review |

The authenticated user ID is the row owner. Visitors can submit reviews but cannot edit or delete them after publication. The forward-only migration `20261229000200_admin_only_review_management.sql` drops all existing UPDATE and DELETE policies on `reviews`, then creates only admin-gated policies; it also resets the relevant table/column grants. Thus a pre-existing permissive owner policy cannot combine with the admin policy to authorize ordinary users. The trusted database-backed `profiles.role` check via `public.is_admin()` allows the authenticated administrator to edit, hide, restore, and delete any review. The administrator email is not used as authorization input. Frontend controls additionally require a non-anonymous authenticated session and a role loaded from that user's database profile.

The forward-only migrations `20261229000100_anonymous_review_hardening.sql` and `20261229000200_admin_only_review_management.sql` add raw input-length checks, a private rate-limit table/trigger, and admin-only review UPDATE/DELETE policies. The second migration removes every existing UPDATE/DELETE/ALL policy from `reviews` before creating the admin policies; it does not change review rows. Non-admin users can create at most one review per user ID per minute, including after deleting their previous review. Rate-limit records are private and cascade when the Auth user is removed. Supabase also applies its anonymous sign-in IP rate limit (local default: 30 per hour). Review text is rendered as React text, not HTML, so markup is escaped by React.

### Password recovery

Password recovery uses the active page origin to redirect reset emails to `/reset-password`. That route validates the recovery session, saves through `auth.updateUser({ password })`, signs out locally, and returns to sign in. Password resets do not write to profile or role tables. Configure the reset redirect in Supabase Authentication → URL Configuration; no signup confirmation callback or confirmation email template is used.

The project has no committed Vercel project binding. [vercel.json](./vercel.json) specifies `npm run build`, `dist`, `npm install`, and the SPA rewrite for the password reset route. Vercel Preview and Production environments need these variables in the dashboard (not in Git):

- `VITE_SUPABASE_URL`
- `VITE_SUPABASE_ANON_KEY` (the exact public publishable/anon-key name read by `src/services/supabase.ts`)

Only the publishable/anon key belongs in frontend environment variables; never add a service-role or secret key. The `public/_redirects` file is the equivalent fallback for Netlify. `vercel.json` also applies the site's security headers on Vercel. Configure equivalent SPA routing and headers if using another static host.

## Tests

```sh
npm run lint
npm run test
npx supabase start
npm run test:db
npm run build
```

`npm run test:db` runs the pgTAP policy suite in `supabase/tests/reviews_rls.test.sql`. It provisions an anonymous user and permanent users, verifies default roles, owner-only edit/delete, admin moderation, privilege escalation prevention, and review rate limiting. Docker and the Supabase CLI are required to execute the database suite.

## YouTube

The three lesson cards use video IDs `sqjVgANX8A4`, `-c2r8FbyhVQ`, and `7pAQmHPwLM0`. Their thumbnails load from YouTube's image host; the privacy-enhanced iframe is created only after the user selects Play. IDs, titles, and the channel link are configured in `src/data/site.ts`.

## Deployment security headers

`public/_headers` is a Netlify-format example. Configure equivalent headers with the selected host and verify them in production. Its CSP allows the configured Supabase HTTPS/WSS subdomains, YouTube thumbnails and privacy-enhanced embeds, Unsplash and Google Fonts. For custom Supabase domains or other hosts, adjust `connect-src` accordingly. The Vite development server only applies baseline headers.
