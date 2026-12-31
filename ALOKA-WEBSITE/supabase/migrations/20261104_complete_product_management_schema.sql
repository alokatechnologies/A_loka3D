-- ==============================================================================
-- ALOKA TECHNOLOGIES — COMPLETE PRODUCT MANAGEMENT SCHEMA
-- Project Reference: lywhetzzwudjdpcdgdrq
-- Tables: products, admin_profiles
-- Storage: product-images bucket
-- ==============================================================================

-- 1. Enable UUID extension
create extension if not exists "uuid-ossp";

-- 2. Create products table
create table if not exists public.products (
  id uuid primary key default uuid_generate_v4(),
  title text not null,
  slug text unique not null,
  tagline text,
  description text,
  category text not null default 'AI Platform',
  features jsonb default '[]'::jsonb,
  main_image_url text,
  gallery_images text[] default array[]::text[],
  official_website_url text,
  status text not null check (status in ('draft', 'published')) default 'draft',
  is_featured boolean not null default false,
  display_order integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Backwards compatibility aliases if needed
comment on column public.products.main_image_url is 'Primary high-resolution product visual';
comment on column public.products.official_website_url is 'Direct link to the official product experience';

-- 3. Create admin profiles table linked to auth.users
create table if not exists public.admin_profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null,
  role text not null check (role in ('admin', 'super_admin')) default 'admin',
  created_at timestamptz not null default now()
);

-- 4. Enable Row Level Security (RLS)
alter table public.products enable row level security;
alter table public.admin_profiles enable row level security;

-- 5. Row Level Security Policies for Products

-- Drop existing policies if they already exist to avoid errors
drop policy if exists "Public visitors can view published products" on public.products;
drop policy if exists "Admins can view all products" on public.products;
drop policy if exists "Admins can insert products" on public.products;
drop policy if exists "Admins can update products" on public.products;
drop policy if exists "Admins can delete products" on public.products;

-- Public visitors can read ONLY published products
create policy "Public visitors can view published products"
  on public.products
  for select
  using (status = 'published');

-- Authorized administrators can view all products (both drafts & published)
create policy "Admins can view all products"
  on public.products
  for select
  to authenticated
  using (exists (
    select 1 from public.admin_profiles
    where admin_profiles.id = auth.uid()
  ));

-- Authorized administrators can insert new products
create policy "Admins can insert products"
  on public.products
  for insert
  to authenticated
  with check (exists (
    select 1 from public.admin_profiles
    where admin_profiles.id = auth.uid()
  ));

-- Authorized administrators can update products
create policy "Admins can update products"
  on public.products
  for update
  to authenticated
  using (exists (
    select 1 from public.admin_profiles
    where admin_profiles.id = auth.uid()
  ));

-- Authorized administrators can delete products
create policy "Admins can delete products"
  on public.products
  for delete
  to authenticated
  using (exists (
    select 1 from public.admin_profiles
    where admin_profiles.id = auth.uid()
  ));

-- 6. Row Level Security Policies for Admin Profiles
drop policy if exists "Admins can view own admin profile" on public.admin_profiles;
create policy "Admins can view own admin profile"
  on public.admin_profiles
  for select
  to authenticated
  using (id = auth.uid());

-- 7. Trigger for updated_at timestamp auto-update
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists trigger_products_updated_at on public.products;
create trigger trigger_products_updated_at
  before update on public.products
  for each row
  execute function public.handle_updated_at();

-- 8. Enable Realtime for products table
do $$
begin
  if not exists (
    select 1 from pg_publication_tables 
    where pubname = 'supabase_realtime' and tablename = 'products'
  ) then
    alter publication supabase_realtime add table public.products;
  end if;
end;
$$;

-- 9. Storage Bucket setup for product images
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'product-images',
  'product-images',
  true,
  5242880, -- 5MB limit
  array['image/png', 'image/jpeg', 'image/webp', 'image/avif', 'image/svg+xml']
)
on conflict (id) do update set
  public = true,
  file_size_limit = 5242880,
  allowed_mime_types = array['image/png', 'image/jpeg', 'image/webp', 'image/avif', 'image/svg+xml'];

-- Storage RLS policies
drop policy if exists "Public Access to Product Images" on storage.objects;
drop policy if exists "Admins Can Upload Product Images" on storage.objects;
drop policy if exists "Admins Can Update Product Images" on storage.objects;
drop policy if exists "Admins Can Delete Product Images" on storage.objects;

create policy "Public Access to Product Images"
  on storage.objects for select
  using (bucket_id = 'product-images');

create policy "Admins Can Upload Product Images"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'product-images' and
    exists (select 1 from public.admin_profiles where admin_profiles.id = auth.uid())
  );

create policy "Admins Can Update Product Images"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'product-images' and
    exists (select 1 from public.admin_profiles where admin_profiles.id = auth.uid())
  );

create policy "Admins Can Delete Product Images"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'product-images' and
    exists (select 1 from public.admin_profiles where admin_profiles.id = auth.uid())
  );

-- 10. Bootstrap Super Admin Profile
-- Activates admin@aloka.ai and attaches super_admin privileges
update auth.users
set email_confirmed_at = now()
where email = 'admin@aloka.ai' and email_confirmed_at is null;

insert into public.admin_profiles (id, email, role)
select id, email, 'super_admin'
from auth.users
where email = 'admin@aloka.ai'
on conflict (id) do update set role = 'super_admin';

