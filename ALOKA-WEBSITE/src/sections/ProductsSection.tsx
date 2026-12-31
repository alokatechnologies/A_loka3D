"use client";

import React, { useEffect, useState, useCallback } from "react";
import { motion } from "framer-motion";
import { createClient } from "@/lib/supabase/client";
import { getPublishedProducts } from "@/lib/services/products";
import type { Product } from "@/types/database";
import { CircularCarousel, type CircularCarouselItem } from "@/components/ui/CircularCarousel";
import { LuxuryPill } from "@/components/ui/LuxuryPill";
import { CINEMATIC_EASE, VIEWPORT_BIDIRECTIONAL } from "@/animations/scrollConfig";
import { Package } from "lucide-react";

export function ProductsSection() {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedProductId, setSelectedProductId] = useState<string | null>(null);

  const fetchProducts = useCallback(async () => {
    const { data } = await getPublishedProducts();
    setProducts(data || []);
    setLoading(false);
  }, []);

  useEffect(() => {
    let channel: any;
    fetchProducts();

    try {
      const supabase = createClient();
      channel = supabase
        .channel("public-products-channel")
        .on(
          "postgres_changes",
          {
            event: "*",
            schema: "public",
            table: "products",
          },
          () => {
            fetchProducts();
          }
        )
        .subscribe();
    } catch {
      // Graceful fallback
    }

    return () => {
      if (channel) {
        channel.unsubscribe();
      }
    };
  }, [fetchProducts]);

  // Real Supabase Product Image Banners for CircularCarousel
  const carouselItems: CircularCarouselItem[] = React.useMemo(() => {
    const itemsList: CircularCarouselItem[] = [];
    products.forEach((p) => {
      const images: string[] = [];
      if (p.main_image_url) images.push(p.main_image_url);
      if (Array.isArray(p.gallery_images)) {
        p.gallery_images.forEach((img) => {
          if (img && !images.includes(img)) images.push(img);
        });
      }

      images.forEach((img, imgIdx) => {
        const timestampedUrl = `${img}${img.includes("?") ? "&" : "?"}t=${new Date(p.updated_at).getTime()}`;
        itemsList.push({
          id: `${p.id}-${imgIdx}`,
          image: timestampedUrl,
          title: p.title,
          subtitle: p.tagline || p.category || "ALOKA Platform",
          description: p.description || undefined,
          url: p.official_website_url || undefined,
          category: p.category,
          is_featured: p.is_featured,
        });
      });
    });
    return itemsList;
  }, [products]);

  return (
    <section id="products" className="relative pt-6 pb-10 md:pt-10 md:pb-14 scroll-mt-20 md:scroll-mt-24 overflow-hidden bg-transparent">
      {/* Background ambient lighting (Strictly clipped) */}
      <div className="absolute inset-0 z-[1] overflow-hidden pointer-events-none">
        <div className="absolute top-1/3 left-1/2 -translate-x-1/2 w-[820px] h-[520px] rounded-full bg-[radial-gradient(ellipse_at_center,rgba(255,255,255,0.024)_0%,transparent_68%)]" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        {/* Section Header */}
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-6 mb-8 md:mb-12">
          <div className="max-w-2xl">
            <motion.div
              initial={{ opacity: 0, y: 15 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT_BIDIRECTIONAL}
              transition={{ duration: 0.6, ease: CINEMATIC_EASE }}
              className="mb-4"
            >
              <LuxuryPill>Product Ecosystem</LuxuryPill>
            </motion.div>

            <motion.h2
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT_BIDIRECTIONAL}
              transition={{ duration: 0.7, delay: 0.05, ease: CINEMATIC_EASE }}
              className="text-4xl sm:text-5xl lg:text-6xl font-bold tracking-tight text-white font-sans antialiased"
            >
              OUR PRODUCTS & INNOVATIONS.
            </motion.h2>

            <motion.p
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={VIEWPORT_BIDIRECTIONAL}
              transition={{ duration: 0.7, delay: 0.12, ease: CINEMATIC_EASE }}
              className="text-base text-neutral-400 mt-3 font-light max-w-xl antialiased"
            >
              Explore our proprietary software platforms, cybersecurity architectures, and cognitive digital systems.
            </motion.p>
          </div>
        </div>

        {/* LOADING STATE */}
        {loading && (
          <div className="flex items-center justify-center py-20">
            <div className="w-8 h-8 rounded-full border-2 border-white/20 border-t-white animate-spin" />
          </div>
        )}

        {/* EMPTY STATE */}
        {!loading && products.length === 0 && (
          <div className="flex flex-col items-center justify-center py-20 px-4 text-center rounded-3xl bg-neutral-950/60 border border-white/10">
            <Package className="w-12 h-12 text-neutral-500 mb-4 opacity-50" />
            <h3 className="text-xl font-sans font-semibold text-white mb-2">No Products Published Yet</h3>
            <p className="text-sm text-neutral-400 max-w-md font-light">
              Check back soon as we unveil new platforms from our engineering pipeline.
            </p>
          </div>
        )}

        {/* 3D CIRCULARCAROUSEL - PRODUCT IMAGE BANNERS */}
        {!loading && carouselItems.length > 0 && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96, y: 20 }}
            whileInView={{ opacity: 1, scale: 1, y: 0 }}
            viewport={VIEWPORT_BIDIRECTIONAL}
            transition={{ duration: 0.8, ease: CINEMATIC_EASE }}
            className="relative z-20"
          >
            <CircularCarousel
              items={carouselItems}
              preset="cylinder"
              intro="rise"
              cardWidth={220}
              aspectRatio={1}
              speed={14}
              captions
              selectedId={selectedProductId}
              onItemClick={(item) => {
                const baseId = item.id ? String(item.id).split("-")[0] : null;
                setSelectedProductId(baseId);
                if (item.url) {
                  window.open(item.url, "_blank", "noopener,noreferrer");
                }
              }}
            />
          </motion.div>
        )}
      </div>
    </section>
  );
}
