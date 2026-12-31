"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { getCachedAdminSnapshot, getCurrentAdmin } from "@/lib/services/admin";
import { ProductForm } from "@/components/admin/ProductForm";
import { Loader2 } from "lucide-react";

export default function NewProductPage() {
  const router = useRouter();
  const [checking, setChecking] = useState<boolean>(() => !getCachedAdminSnapshot());

  useEffect(() => {
    let active = true;
    async function checkAuth() {
      const { admin } = await getCurrentAdmin();
      if (!active) return;
      if (!admin) {
        router.replace("/admin/login");
        return;
      }
      setChecking(false);
    }
    checkAuth();
    return () => {
      active = false;
    };
  }, [router]);

  if (checking) {
    return (
      <div className="min-h-screen bg-[#050505] flex items-center justify-center">
        <Loader2 className="w-8 h-8 text-neutral-500 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] text-white py-12 px-4 sm:px-6 lg:px-8">
      <ProductForm isEditing={false} />
    </div>
  );
}
