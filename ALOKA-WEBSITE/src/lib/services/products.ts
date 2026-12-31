import { createClient as createBrowserClient } from "@/lib/supabase/client";
import type { Product, Database } from "@/types/database";

export type ProductInsert = Database["public"]["Tables"]["products"]["Insert"];
export type ProductUpdate = Database["public"]["Tables"]["products"]["Update"];

const ADMIN_SUMMARY_COLUMNS =
  "id, title, slug, tagline, category, main_image_url, gallery_images, official_website_url, status, is_featured, display_order, created_at, updated_at";

const PRODUCT_DETAIL_COLUMNS =
  "id, title, slug, tagline, description, category, features, main_image_url, gallery_images, official_website_url, status, is_featured, display_order, created_at, updated_at";

const PRODUCTS_CACHE_TTL_MS = 30_000;

let cachedAdminProducts: Product[] | null = null;
let cachedProductsAt = 0;
let inFlightAdminProducts: Promise<{
  data: Product[];
  error: string | null;
}> | null = null;

function sortAdminProducts(items: Product[]): Product[] {
  return [...items].sort((a, b) => {
    if (a.display_order !== b.display_order) {
      return a.display_order - b.display_order;
    }
    return new Date(b.created_at).getTime() - new Date(a.created_at).getTime();
  });
}

export function getCachedAdminProductsSnapshot(): Product[] | null {
  if (cachedAdminProducts && Date.now() - cachedProductsAt < PRODUCTS_CACHE_TTL_MS) {
    return cachedAdminProducts;
  }
  return null;
}

export function clearProductsCache(): void {
  cachedAdminProducts = null;
  cachedProductsAt = 0;
  inFlightAdminProducts = null;
}

export function upsertCachedAdminProduct(product: Product): void {
  if (!cachedAdminProducts) return;
  const exists = cachedAdminProducts.some((p) => p.id === product.id);
  const next = exists
    ? cachedAdminProducts.map((p) => (p.id === product.id ? product : p))
    : [product, ...cachedAdminProducts];
  cachedAdminProducts = sortAdminProducts(next);
  cachedProductsAt = Date.now();
}

export function removeCachedAdminProduct(id: string): void {
  if (!cachedAdminProducts) return;
  cachedAdminProducts = cachedAdminProducts.filter((p) => p.id !== id);
  cachedProductsAt = Date.now();
}

/**
 * Public: Fetch all published products for the landing page.
 * Ordered by display_order, then created_at.
 */
export async function getPublishedProducts(): Promise<{
  data: Product[];
  error: string | null;
}> {
  try {
    const supabase = createBrowserClient();
    const { data, error } = await supabase
      .from("products")
      .select(PRODUCT_DETAIL_COLUMNS)
      .eq("status", "published")
      .order("display_order", { ascending: true })
      .order("created_at", { ascending: false });

    if (error) {
      return { data: [], error: error.message };
    }

    return { data: (data as Product[]) || [], error: null };
  } catch (err: any) {
    return { data: [], error: err?.message || "Failed to load products" };
  }
}

/**
 * Admin: Fetch all products (drafts & published) selecting lightweight summary columns
 * with short-TTL in-memory caching & in-flight deduplication.
 */
export async function getAllProductsAdmin(options?: {
  forceRefresh?: boolean;
}): Promise<{
  data: Product[];
  error: string | null;
}> {
  if (!options?.forceRefresh) {
    const fresh = getCachedAdminProductsSnapshot();
    if (fresh) {
      return { data: fresh, error: null };
    }
    if (inFlightAdminProducts) {
      return inFlightAdminProducts;
    }
  }

  const runFetch = async (): Promise<{ data: Product[]; error: string | null }> => {
    try {
      const supabase = createBrowserClient();
      const { data, error } = await supabase
        .from("products")
        .select(ADMIN_SUMMARY_COLUMNS)
        .order("display_order", { ascending: true })
        .order("created_at", { ascending: false });

      if (error) {
        return { data: [], error: error.message };
      }

      const normalized: Product[] = ((data as Partial<Product>[]) || []).map((row) => ({
        ...(row as Product),
        description: row.description ?? null,
        features: row.features ?? [],
      }));

      cachedAdminProducts = normalized;
      cachedProductsAt = Date.now();
      return { data: normalized, error: null };
    } catch (err: any) {
      return { data: [], error: err?.message || "Failed to fetch admin products" };
    } finally {
      inFlightAdminProducts = null;
    }
  };

  inFlightAdminProducts = runFetch();
  return inFlightAdminProducts;
}

/**
 * Admin: Fetch single product by ID for editing.
 */
export async function getProductById(id: string): Promise<{
  data: Product | null;
  error: string | null;
}> {
  if (!id) {
    return { data: null, error: "Invalid product identifier." };
  }

  try {
    const supabase = createBrowserClient();
    const { data, error } = await supabase
      .from("products")
      .select(PRODUCT_DETAIL_COLUMNS)
      .eq("id", id)
      .single();

    if (error) {
      return { data: null, error: error.message };
    }

    return { data: (data as Product) || null, error: null };
  } catch (err: any) {
    return { data: null, error: err?.message || "Failed to fetch product" };
  }
}

/**
 * Admin: Create a new product and update in-memory admin cache.
 */
export async function createProduct(
  productData: ProductInsert
): Promise<{ data: Product | null; error: string | null }> {
  try {
    const supabase = createBrowserClient();
    const { data, error } = await supabase
      .from("products")
      .insert(productData as any)
      .select(PRODUCT_DETAIL_COLUMNS)
      .single();

    if (error) {
      return { data: null, error: error.message };
    }

    const created = (data as Product) || null;
    if (created) {
      upsertCachedAdminProduct(created);
    }

    return { data: created, error: null };
  } catch (err: any) {
    return { data: null, error: err?.message || "Failed to create product" };
  }
}

/**
 * Admin: Update an existing product and sync in-memory admin cache.
 */
export async function updateProduct(
  id: string,
  updates: ProductUpdate
): Promise<{ data: Product | null; error: string | null }> {
  try {
    const supabase = createBrowserClient();
    const { data, error } = await supabase
      .from("products")
      .update(updates as any)
      .eq("id", id)
      .select(PRODUCT_DETAIL_COLUMNS)
      .single();

    if (error) {
      return { data: null, error: error.message };
    }

    const updated = (data as Product) || null;
    if (updated) {
      upsertCachedAdminProduct(updated);
    }

    return { data: updated, error: null };
  } catch (err: any) {
    return { data: null, error: err?.message || "Failed to update product" };
  }
}

/**
 * Admin: Delete product by ID and evict from in-memory admin cache.
 */
export async function deleteProduct(
  id: string
): Promise<{ success: boolean; error: string | null }> {
  try {
    const supabase = createBrowserClient();
    const { error } = await supabase.from("products").delete().eq("id", id);

    if (error) {
      return { success: false, error: error.message };
    }

    removeCachedAdminProduct(id);
    return { success: true, error: null };
  } catch (err: any) {
    return { success: false, error: err?.message || "Failed to delete product" };
  }
}

/**
 * Admin: Upload an image file to Supabase Storage 'product-images' bucket.
 * Returns the permanent public CDN URL.
 */
export async function uploadProductImage(
  file: File
): Promise<{ url: string | null; error: string | null }> {
  try {
    const validTypes = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/svg+xml"];
    if (!validTypes.includes(file.type)) {
      return {
        url: null,
        error: "Invalid file type. Only JPEG, PNG, WebP, AVIF and SVG are allowed.",
      };
    }

    const maxSize = 5 * 1024 * 1024;
    if (file.size > maxSize) {
      return { url: null, error: "File exceeds maximum size of 5MB." };
    }

    const supabase = createBrowserClient();
    const ext = file.name.split(".").pop();
    const sanitizedName = file.name.replace(/[^a-zA-Z0-9]/g, "-").toLowerCase();
    const fileName = `${Date.now()}-${sanitizedName}.${ext}`;
    const filePath = `products/${fileName}`;

    const { error: uploadError } = await supabase.storage
      .from("product-images")
      .upload(filePath, file, {
        cacheControl: "31536000",
        upsert: false,
      });

    if (uploadError) {
      return { url: null, error: uploadError.message };
    }

    const {
      data: { publicUrl },
    } = supabase.storage.from("product-images").getPublicUrl(filePath);

    return { url: publicUrl, error: null };
  } catch (err: any) {
    return { url: null, error: err?.message || "Image upload failed" };
  }
}
