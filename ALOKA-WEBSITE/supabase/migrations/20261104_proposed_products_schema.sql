-- ==============================================================================
-- ALOKA TECHNOLOGIES — PROPOSED SUPABASE SCHEMA FOR PRODUCT MANAGEMENT
-- NOTE: Review and approve before applying to your remote database.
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
  image_url text,
  gallery_urls text[] default array[]::text[],
  status text not null check (status in ('draft', 'published')) default 'draft',
  is_featured boolean not null default false,
  order_index integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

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
-- Policy: Public visitors can view only published products
create policy "Public visitors can view published products"
  on public.products
  for select
  using (status = 'published');

-- Policy: Authenticated admins can view all products (drafts + published)
create policy "Admins can view all products"
  on public.products
  for select
  to authenticated
  using (exists (
    select 1 from public.admin_profiles
    where admin_profiles.id = auth.uid()
  ));

-- Policy: Only authenticated admins can create products
create policy "Admins can insert products"
  on public.products
  for insert
  to authenticated
  with check (exists (
    select 1 from public.admin_profiles
    where admin_profiles.id = auth.uid()
  ));

-- Policy: Only authenticated admins can update products
create policy "Admins can update products"
  on public.products
  for update
  to authenticated
  using (exists (
    select 1 from public.admin_profiles
    where admin_profiles.id = auth.uid()
  ));

-- Policy: Only authenticated admins can delete products
create policy "Admins can delete products"
  on public.products
  for delete
  to authenticated
  using (exists (
    select 1 from public.admin_profiles
    where admin_profiles.id = auth.uid()
  ));

-- 6. Trigger for updated_at timestamp auto-update
create or replace function public.handle_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

create trigger trigger_products_updated_at
  before update on public.products
  for each row
  execute function public.handle_updated_at();

-- 7. Enable Realtime for products table
alter publication supabase_realtime add table public.products;

-- 8. Storage bucket setup for product images
insert into storage.buckets (id, name, public)
values ('product-images', 'product-images', true)
on conflict (id) do nothing;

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

