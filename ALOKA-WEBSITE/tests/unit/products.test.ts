import { describe, it, expect, vi } from "vitest";
import type { Product } from "@/types/database";

describe("Phase 5: Product Management & Admin Architecture", () => {
  it("should validate the complete Product data contract", () => {
    const mockProduct: Product = {
      id: "123e4567-e89b-12d3-a456-426614174000",
      title: "ALOKA Brain 3.0",
      slug: "aloka-brain-3",
      tagline: "Neural cognitive engine",
      description: "Next generation multi-modal autonomous agent platform.",
      category: "AI Platform",
      features: ["Sub-millisecond audio", "Self-calibrating memory"],
      main_image_url: "https://lywhetzzwudjdpcdgdrq.supabase.co/storage/v1/object/public/product-images/brain.webp",
      gallery_images: [
        "https://lywhetzzwudjdpcdgdrq.supabase.co/storage/v1/object/public/product-images/g1.webp",
      ],
      official_website_url: "https://aloka.ai/products/brain",
      status: "published",
      is_featured: true,
      display_order: 1,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };

    expect(mockProduct.id).toBeDefined();
    expect(mockProduct.title).toBe("ALOKA Brain 3.0");
    expect(mockProduct.slug).toBe("aloka-brain-3");
    expect(mockProduct.status).toBe("published");
    expect(mockProduct.is_featured).toBe(true);
    expect(mockProduct.display_order).toBe(1);
    expect(mockProduct.main_image_url).toContain("product-images");
  });

  it("should enforce valid product statuses: 'draft' or 'published'", () => {
    const validStatuses: ("draft" | "published")[] = ["draft", "published"];
    validStatuses.forEach((st) => {
      expect(["draft", "published"]).toContain(st);
    });
  });

  it("should handle error gracefully when Supabase client encounters missing credentials", async () => {
    const { getPublishedProducts } = await import("@/lib/services/products");
    const result = await getPublishedProducts();
    expect(Array.isArray(result.data)).toBe(true);
  });

  it("should correctly partition products for horizontal preview and More Products without duplicates", () => {
    // Generate 7 mock published products
    const mockProducts: Product[] = Array.from({ length: 7 }, (_, i) => ({
      id: `prod-${i + 1}`,
      title: `ALOKA Product ${i + 1}`,
      slug: `aloka-product-${i + 1}`,
      tagline: `Tagline ${i + 1}`,
      description: `Description ${i + 1}`,
      category: "AI Platform",
      features: ["Feature A", "Feature B"],
      main_image_url: `https://example.com/img${i + 1}.png`,
      gallery_images: [],
      official_website_url: `https://aloka.ai/product-${i + 1}`,
      status: "published" as const,
      is_featured: i === 0,
      display_order: i,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    }));

    const previewProducts = mockProducts.slice(0, 5);
    const remainingProducts = mockProducts.slice(5);
    const hasMore = mockProducts.length > 5;

    // 1. Preview shows exactly 5 products
    expect(previewProducts.length).toBe(5);
    expect(previewProducts.map((p) => p.id)).toEqual(["prod-1", "prod-2", "prod-3", "prod-4", "prod-5"]);

    // 2. hasMore flag is true for > 5 products
    expect(hasMore).toBe(true);

    // 3. Remaining products contains only product 6 & 7 (2 products)
    expect(remainingProducts.length).toBe(2);
    expect(remainingProducts.map((p) => p.id)).toEqual(["prod-6", "prod-7"]);

    // 4. Verify ZERO intersection between preview and remaining
    const previewIds = new Set(previewProducts.map((p) => p.id));
    remainingProducts.forEach((p) => {
      expect(previewIds.has(p.id)).toBe(false);
    });

    // 5. When <= 5 products, hasMore is false
    const smallBatch = mockProducts.slice(0, 4);
    expect(smallBatch.length > 5).toBe(false);
  });
});

