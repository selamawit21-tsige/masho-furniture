create table if not exists public.admin_users (
  user_id uuid primary key references auth.users (id) on delete cascade,
  email text not null,
  created_at timestamptz not null default now()
);

alter table public.admin_users enable row level security;
grant select on public.admin_users to authenticated;

create or replace function public.is_masho_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1
    from public.admin_users
    where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_masho_admin() from public;
grant execute on function public.is_masho_admin() to authenticated;
grant execute on function public.is_masho_admin() to anon;

create policy "Admins can read their own access record"
  on public.admin_users for select to authenticated
  using (user_id = (select auth.uid()) or public.is_masho_admin());

create table if not exists public.orders (
  order_code text primary key,
  created_at timestamptz not null default now(),
  customer_name text not null check (char_length(customer_name) between 1 and 120),
  phone text not null check (char_length(phone) between 5 and 40),
  sub_city text not null,
  preferred_date text not null,
  category text not null check (category in ('kitchen', 'closet', 'tv-unit', 'open-bar')),
  layout text not null check (layout in ('straight', 'l-shaped', 'u-shaped')),
  material text not null check (material in ('mixed', 'uv-gloss', 'matt-uv')),
  area_m2 numeric not null check (area_m2 > 0),
  include_vat boolean not null default true,
  estimated_total_etb numeric not null check (estimated_total_etb >= 0),
  notes text not null default '',
  status text not null default 'new' check (status in ('new', 'measurement', 'fabrication', 'ready', 'installed')),
  assigned_team text not null default 'Unassigned',
  deposit_paid_etb numeric not null default 0 check (deposit_paid_etb >= 0),
  checklist jsonb not null default '{"laserMeasured":false,"appliancesVerified":false,"depositReceived":false,"qcPassed":false,"installedSigned":false}'::jsonb,
  workshop_notes text not null default '',
  source text not null default 'order-page' check (source in ('order-page', 'footer-appointment', 'admin-manual'))
);

create index if not exists orders_created_at_idx on public.orders (created_at desc);
create index if not exists orders_status_idx on public.orders (status);
alter table public.orders enable row level security;
grant insert on public.orders to anon, authenticated;
grant select, update, delete on public.orders to authenticated;

create policy "Anyone can submit a new order"
  on public.orders for insert to anon, authenticated
  with check (
    status = 'new'
    and source in ('order-page', 'footer-appointment')
    and assigned_team = 'Unassigned'
    and deposit_paid_etb = 0
    and workshop_notes = ''
    and checklist = '{"laserMeasured":false,"appliancesVerified":false,"depositReceived":false,"qcPassed":false,"installedSigned":false}'::jsonb
  );

create policy "Admins can manage orders"
  on public.orders for all to authenticated
  using (public.is_masho_admin())
  with check (public.is_masho_admin());

create table if not exists public.catalog_products (
  id text primary key,
  product jsonb not null check (jsonb_typeof(product) = 'object'),
  status text not null default 'active' check (status in ('active', 'made-to-order', 'archived')),
  updated_at timestamptz not null default now()
);

alter table public.catalog_products enable row level security;
grant select on public.catalog_products to anon, authenticated;
grant insert, update, delete on public.catalog_products to authenticated;

create policy "Anyone can read available custom products"
  on public.catalog_products for select to anon, authenticated
  using (status <> 'archived' or public.is_masho_admin());

create policy "Admins can manage custom products"
  on public.catalog_products for all to authenticated
  using (public.is_masho_admin())
  with check (public.is_masho_admin());

create table if not exists public.catalog_product_statuses (
  id text primary key,
  status text not null check (status in ('active', 'made-to-order', 'archived')),
  updated_at timestamptz not null default now()
);

alter table public.catalog_product_statuses enable row level security;
grant select on public.catalog_product_statuses to anon, authenticated;
grant insert, update, delete on public.catalog_product_statuses to authenticated;

create policy "Anyone can read product stock statuses"
  on public.catalog_product_statuses for select to anon, authenticated
  using (true);

create policy "Admins can manage product stock statuses"
  on public.catalog_product_statuses for all to authenticated
  using (public.is_masho_admin())
  with check (public.is_masho_admin());

create table if not exists public.completed_works (
  id text primary key,
  media_type text not null check (media_type in ('photo', 'video')),
  category text not null check (category in ('kitchen', 'closet', 'tv-unit', 'open-bar')),
  layout text check (layout is null or layout in ('straight', 'l-shaped', 'u-shaped')),
  material text not null check (material in ('mixed', 'uv-gloss', 'matt-uv')),
  title_en text not null,
  title_am text not null,
  location text not null,
  year text not null,
  area_m2 numeric not null check (area_m2 > 0),
  summary_en text not null,
  summary_am text not null,
  cover_path text,
  gallery_paths text[] not null default '{}',
  video_path text,
  duration_label text,
  created_at timestamptz not null default now()
);

alter table public.completed_works enable row level security;
grant select on public.completed_works to anon, authenticated;
grant insert, update, delete on public.completed_works to authenticated;

create policy "Anyone can view completed works"
  on public.completed_works for select to anon, authenticated
  using (true);

create policy "Admins can manage completed works"
  on public.completed_works for all to authenticated
  using (public.is_masho_admin())
  with check (public.is_masho_admin());

create table if not exists public.product_reviews (
  id text primary key,
  product_id text not null,
  author text not null check (char_length(author) between 1 and 120),
  location text not null default '',
  rating integer not null check (rating between 1 and 5),
  comment text not null default '',
  review_date date not null default current_date,
  status text not null default 'pending' check (status in ('pending', 'approved', 'rejected')),
  created_at timestamptz not null default now()
);

create index if not exists product_reviews_product_idx on public.product_reviews (product_id, status);
alter table public.product_reviews enable row level security;
grant select, insert on public.product_reviews to anon, authenticated;
grant update, delete on public.product_reviews to authenticated;

create policy "Anyone can read approved reviews"
  on public.product_reviews for select to anon, authenticated
  using (status = 'approved' or public.is_masho_admin());

create policy "Anyone can submit reviews for moderation"
  on public.product_reviews for insert to anon, authenticated
  with check (status = 'pending');

create policy "Admins can manage product reviews"
  on public.product_reviews for all to authenticated
  using (public.is_masho_admin())
  with check (public.is_masho_admin());

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values
  ('masho-catalog', 'masho-catalog', true, 10485760, array['image/jpeg', 'image/png', 'image/webp']),
  ('masho-works', 'masho-works', true, 104857600, array['image/jpeg', 'image/png', 'image/webp', 'video/mp4', 'video/webm'])
on conflict (id) do update
set public = excluded.public,
    file_size_limit = excluded.file_size_limit,
    allowed_mime_types = excluded.allowed_mime_types;

create policy "Anyone can view MASHO public media"
  on storage.objects for select to anon, authenticated
  using (bucket_id in ('masho-catalog', 'masho-works'));

create policy "Admins can upload MASHO media"
  on storage.objects for insert to authenticated
  with check (bucket_id in ('masho-catalog', 'masho-works') and public.is_masho_admin());

create policy "Admins can update MASHO media"
  on storage.objects for update to authenticated
  using (bucket_id in ('masho-catalog', 'masho-works') and public.is_masho_admin())
  with check (bucket_id in ('masho-catalog', 'masho-works') and public.is_masho_admin());

create policy "Admins can delete MASHO media"
  on storage.objects for delete to authenticated
  using (bucket_id in ('masho-catalog', 'masho-works') and public.is_masho_admin());
