# MASHO Furniture

Website for MASHO Furniture's kitchen and interior design collections.

## Run locally

Install dependencies:

```sh
npm install --legacy-peer-deps
```

Start the development server:

```sh
npm run dev
```

The site is available at `http://localhost:3000`.

## Admin route

Open `/admin` directly (for example, `http://localhost:3000/admin`). The admin portal is not linked from the public navigation; Supabase sign-in and the `admin_users` allowlist still control access.

The Vercel rewrite in `vercel.json` serves the SPA entry point for direct `/admin` requests. If deploying to another static host, configure its equivalent rewrite so `/admin` returns `index.html`.

## Supabase setup

1. Copy `.env.example` to `.env.local`.
2. Set `VITE_SUPABASE_URL` and `VITE_SUPABASE_PUBLISHABLE_KEY` from the Supabase project's API settings. Do not put a service-role or secret key in this frontend app.
3. Apply [`supabase/migrations/20261129000000_initial_schema.sql`](./supabase/migrations/20261129000000_initial_schema.sql) in the Supabase SQL Editor.
4. Create each staff account in Supabase Auth, then grant admin access by inserting its Auth user ID:

   ```sql
   insert into public.admin_users (user_id, email)
   values ('AUTH_USER_UUID', 'staff@example.com');
   ```

The migration enables row-level security. Public visitors can submit orders and reviews; customer records and admin changes require an authorized staff account. Reviews remain hidden until approved in the admin portal. Catalog and completed-work media are stored in Supabase Storage.

## Search visibility

The site includes a canonical URL, social preview metadata, local-business and website structured data, `robots.txt`, `sitemap.xml`, and `llms.txt` for search engines and AI discovery. Confirm the showroom address and business phone in `index.html` before publishing changes to the business profile.
