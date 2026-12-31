"use client";

import React, { useEffect, useState } from "react";
import { useRouter, useParams } from "next/navigation";
import { getCachedAdminSnapshot, getCurrentAdmin } from "@/lib/services/admin";
import { getProductById } from "@/lib/services/products";
import { ProductForm } from "@/components/admin/ProductForm";
import type { Product } from "@/types/database";
import { Loader2 } from "lucide-react";

export default function EditProductPage() {
  const router = useRouter();
  const params = useParams();
  const productId = params?.id as string;

  const [loading, setLoading] = useState(true);
  const [product, setProduct] = useState<Product | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;

    async function init() {
      if (!productId) {
        setError("Missing product identifier.");
        setLoading(false);
        return;
      }

      const warmAdmin = getCachedAdminSnapshot();

      // Fetch auth (if cold) and full product record in parallel instead of sequentially
      const [adminRes, productRes] = await Promise.all([
        warmAdmin ? Promise.resolve({ admin: warmAdmin, error: null }) : getCurrentAdmin(),
        getProductById(productId),
      ]);

      if (!active) return;

      if (!adminRes.admin || adminRes.error) {
        router.replace("/admin/login");
        return;
      }

      if (productRes.error || !productRes.data) {
        setError(productRes.error || "Product not found.");
      } else {
        setProduct(productRes.data);
      }
      setLoading(false);
    }

    init();
    return () => {
      active = false;
    };
  }, [productId, router]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-neutral-500 animate-spin" />
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen bg-[#050505] text-white flex flex-col items-center justify-center p-6 text-center">
        <h2 className="text-xl font-bold mb-2">Product Not Found</h2>
        <p className="text-xs text-neutral-400 mb-6">
          {error || "Unable to locate product record."}
        </p>
        <button
          type="button"
          onClick={() => router.push("/admin")}
          className="px-4 py-2 rounded-xl bg-white text-black text-xs font-semibold"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] text-white py-12 px-4 sm:px-6 lg:px-8">
      <ProductForm initialData={product} isEditing={true} />
    </div>
  );
}
