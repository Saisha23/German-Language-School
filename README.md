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
4. Sign up and verify these two exact mailbox addresses: `saishahanda@gmail.com` and `rashmiprk@gmail.com`. The database trigger assigns `admin` only to these verified emails. Existing verified accounts are provisioned when the migration is applied. All other accounts receive `user`, regardless of user-editable metadata.
5. Keep public signup settings and email verification enabled. The `profiles` role is not user-editable. Do not assign roles through frontend metadata or expose a service-role credential. Any exceptional manual provisioning must be done only by a trusted database administrator through a private administrative channel.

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

`npm run test:db` runs the pgTAP policy suite in `supabase/tests/reviews_rls.test.sql`. It provisions two regular users (including a user with forged admin metadata) and both allowlisted administrators, then exercises public visibility, ownership, inserts, edits, deletes, role changes, hide/restore moderation, and unauthorized direct SQL/API-equivalent operations under Supabase roles. Docker and the Supabase CLI are required to execute the database suite.

## YouTube

The three lesson cards use video IDs `sqjVgANX8A4`, `-c2r8FbyhVQ`, and `7pAQmHPwLM0`. Their thumbnails load from YouTube's image host; the privacy-enhanced iframe is created only after the user selects Play. IDs, titles, and the channel link are configured in `src/data/site.ts`.

## Deployment security headers

`public/_headers` is a Netlify-format example. Configure equivalent headers with the selected host and verify them in production. Its CSP allows the configured Supabase HTTPS/WSS subdomains, YouTube thumbnails and privacy-enhanced embeds, Unsplash and Google Fonts. For custom Supabase domains or other hosts, adjust `connect-src` accordingly. The Vite development server only applies baseline headers.
