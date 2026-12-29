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

1. Create a Supabase project and enable email/password authentication with email verification (**Confirm email**). `supabase/config.toml` configures the matching local Auth settings.
2. Link the Supabase CLI to the project and apply the migration:

   ```sh
   npx supabase login
   npx supabase link --project-ref YOUR_PROJECT_REF
   npx supabase db push
   ```

3. Configure Supabase Dashboard → Authentication → URL Configuration:

   - Site URL: `https://YOUR_VERCEL_DOMAIN` (replace this placeholder with the actual production Vercel domain).
   - Redirect URLs: `http://localhost:5173/**`, `http://127.0.0.1:5173/**`, and `https://YOUR_VERCEL_DOMAIN/**`.

   Add both callback routes through this wildcard. Do not set the Site URL to localhost for the hosted project.
4. All accounts, including `saishahanda23@gmail.com`, are provisioned with the `user` role. Signup name is descriptive metadata only. `saishahanda@gmail.com` and `rashmiprk@gmail.com` are ordinary users; user-editable metadata cannot grant a role.
5. Keep public signup settings and email verification enabled. The `profiles` role is not user-editable by clients. Never assign roles through frontend metadata or expose a service-role credential.

#### Trusted manual admin provisioning

Only after `saishahanda23@gmail.com` has registered and verified the address, a trusted project owner can promote that exact account through Supabase Dashboard → SQL Editor. First inspect the matching profile and confirm `email_confirmed_at` is populated:

```sql
select u.id, u.email, u.email_confirmed_at, p.role
from auth.users u
join public.profiles p on p.user_id = u.id
where lower(u.email) in (
  'saishahanda23@gmail.com',
  'saishahanda@gmail.com',
  'rashmiprk@gmail.com'
) or p.role = 'admin';
```

The expected result is that only the verified `saishahanda23@gmail.com` profile is or becomes `admin`; the two former addresses and any other account must remain `user`. Review any unexpected admin rows individually before changing them. After confirming the designated account's verified row, run the narrowly scoped promotion as the trusted database owner (never from the browser):

```sql
update public.profiles p
set role = 'admin', updated_at = now()
from auth.users u
where p.user_id = u.id
  and lower(u.email) = 'saishahanda23@gmail.com'
  and u.email_confirmed_at is not null;
```

The update affects zero rows until the exact account exists and is verified. Check the returned/updated row afterward. If an earlier deployment already applied the former email allowlist, inspect the two former addresses above and have the trusted database owner set any lingering `admin` roles to `user` after review. Editing this new-user migration does not retroactively change an already-applied production migration. No live database change is performed by this repository task.

If that inspection finds a former allowlisted address still marked `admin`, a trusted project owner can demote only those exact accounts after reviewing the result:

```sql
update public.profiles p
set role = 'user', updated_at = now()
from auth.users u
where p.user_id = u.id
  and lower(u.email) in ('saishahanda@gmail.com', 'rashmiprk@gmail.com')
  and p.role = 'admin';
```

The migration creates `profiles` and `reviews`, installs signup/verification role provisioning, field constraints, updated timestamps, grants, and RLS. Public reads are limited to `published` rows. Signed-in owners may edit/delete their own reviews. Admins may manage all reviews and change publication status. New reviews publish immediately. A database trigger and RLS policies prevent direct API calls from transferring ownership or changing moderation status as a regular user; UI visibility is not the security boundary.

### Password recovery

Signup sends its email verification redirect to `/auth/callback` using the active page origin, so the same build targets localhost in development and the current Vercel host in production. Supabase JS has `detectSessionInUrl` enabled; it processes the verification session/code before the callback page displays success. Recovery uses the same environment-aware redirect pattern to `/reset-password`. That route validates the recovery session, saves through `auth.updateUser({ password })`, signs out locally, and returns to sign in. Password resets do not write to profile or role tables.

The Supabase email templates are dashboard configuration, not frontend code. In Authentication → Email Templates, retain `{{ .ConfirmationURL }}` for the confirmation link; it carries Supabase's verification token and the `redirect_to` supplied by signup. If a custom template constructs the verification URL itself, make sure its final redirect uses `{{ .RedirectTo }}` rather than forcing `{{ .SiteURL }}`. Apply the same rule to the recovery template. Never link directly to `{{ .RedirectTo }}` as a substitute for the verification URL, because that would skip token verification.

The project has no committed Vercel project binding. [vercel.json](./vercel.json) specifies `npm run build`, `dist`, `npm install`, and SPA rewrites for the auth callback and reset routes. Vercel Preview and Production environments need these variables in the dashboard (not in Git):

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

`npm run test:db` runs the pgTAP policy suite in `supabase/tests/reviews_rls.test.sql`. It provisions regular users (including one with forged user metadata), verifies every new profile defaults to `user`, and simulates trusted manual promotion of the designated account before testing public visibility, ownership, inserts, edits, deletes, role changes, hide/restore moderation, and unauthorized direct SQL/API-equivalent operations under Supabase roles. Docker and the Supabase CLI are required to execute the database suite.

## YouTube

The three lesson cards use video IDs `sqjVgANX8A4`, `-c2r8FbyhVQ`, and `7pAQmHPwLM0`. Their thumbnails load from YouTube's image host; the privacy-enhanced iframe is created only after the user selects Play. IDs, titles, and the channel link are configured in `src/data/site.ts`.

## Deployment security headers

`public/_headers` is a Netlify-format example. Configure equivalent headers with the selected host and verify them in production. Its CSP allows the configured Supabase HTTPS/WSS subdomains, YouTube thumbnails and privacy-enhanced embeds, Unsplash and Google Fonts. For custom Supabase domains or other hosts, adjust `connect-src` accordingly. The Vite development server only applies baseline headers.
