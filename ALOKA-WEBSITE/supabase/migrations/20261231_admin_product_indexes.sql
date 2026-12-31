-- ==============================================================================
-- ALOKA TECHNOLOGIES — ADDITIVE PERFORMANCE INDEXES FOR PRODUCTS TABLE
-- Non-destructive index creation for fast public & admin sorting/filtering.
-- ==============================================================================

create index if not exists idx_products_status_order_created
  on public.products (status, display_order asc, created_at desc);

create index if not exists idx_products_order_created
  on public.products (display_order asc, created_at desc);
