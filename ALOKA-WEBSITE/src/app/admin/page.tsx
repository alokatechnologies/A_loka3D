"use client";

import React, { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import {
  getCachedAdminSnapshot,
  getCurrentAdmin,
  signOutAdmin,
} from "@/lib/services/admin";
import {
  deleteProduct,
  getAllProductsAdmin,
  getCachedAdminProductsSnapshot,
  updateProduct,
} from "@/lib/services/products";
import { AlokaLogo } from "@/components/ui/AlokaLogo";
import { LuxuryPill } from "@/components/ui/LuxuryPill";
import type { Product, AdminProfile } from "@/types/database";
import {
  Package,
  Plus,
  LogOut,
  ExternalLink,
  Edit,
  Trash2,
  CheckCircle2,
  Clock,
  Star,
  Search,
  Filter,
  Loader2,
  AlertTriangle,
  RefreshCw,
  Globe,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";

const PAGE_SIZE = 20;

interface ProductTableRowProps {
  product: Product;
  isTogglingStatus: boolean;
  isTogglingFeatured: boolean;
  onToggleStatus: (product: Product) => void;
  onToggleFeatured: (product: Product) => void;
  onRequestDelete: (product: Product) => void;
}

const ProductTableRow = memo(function ProductTableRow({
  product,
  isTogglingStatus,
  isTogglingFeatured,
  onToggleStatus,
  onToggleFeatured,
  onRequestDelete,
}: ProductTableRowProps) {
  const thumbUrl =
    product.main_image_url ||
    (Array.isArray(product.gallery_images) && product.gallery_images.length > 0
      ? product.gallery_images[0]
      : null);

  return (
    <tr className="hover:bg-white/[0.02] transition-colors group">
      {/* Product Title + Tagline */}
      <td className="py-3 px-4">
        <div className="flex items-center gap-3">
          {thumbUrl ? (
            <img
              src={thumbUrl}
              alt={product.title}
              loading="lazy"
              decoding="async"
              className="w-10 h-10 rounded-lg object-cover bg-neutral-900 border border-white/10 shrink-0"
            />
          ) : (
            <div className="w-10 h-10 rounded-lg bg-neutral-900 border border-white/10 flex items-center justify-center shrink-0 text-neutral-600 font-mono text-[10px]">
              N/A
            </div>
          )}
          <div className="min-w-0">
            <span className="font-semibold text-white block truncate">
              {product.title}
            </span>
            <span className="text-[11px] text-neutral-500 block truncate">
              {product.tagline || product.slug}
            </span>
          </div>
        </div>
      </td>

      {/* Category */}
      <td className="py-3 px-4">
        <LuxuryPill variant="tag">{product.category}</LuxuryPill>
      </td>

      {/* Display Order */}
      <td className="py-3 px-4 text-center font-mono text-neutral-400">
        {product.display_order}
      </td>

      {/* Featured Toggle */}
      <td className="py-3 px-4 text-center">
        <button
          type="button"
          disabled={isTogglingFeatured}
          onClick={() => onToggleFeatured(product)}
          className="p-1.5 rounded hover:bg-white/10 transition-colors disabled:opacity-60 disabled:cursor-wait inline-flex items-center justify-center"
          title={product.is_featured ? "Remove featured" : "Set featured"}
          aria-label={product.is_featured ? `Unfeature ${product.title}` : `Feature ${product.title}`}
        >
          {isTogglingFeatured ? (
            <Loader2 className="w-4 h-4 text-amber-400 animate-spin" />
          ) : (
            <Star
              className={`w-4 h-4 ${
                product.is_featured
                  ? "text-amber-400 fill-amber-400"
                  : "text-neutral-600"
              }`}
            />
          )}
        </button>
      </td>

      {/* Status Toggle */}
      <td className="py-3 px-4">
        <button
          type="button"
          disabled={isTogglingStatus}
          onClick={() => onToggleStatus(product)}
          className={`luxury-pill gap-1.5 px-2.5 py-1 text-[10px] font-sans font-medium uppercase tracking-[0.14em] disabled:opacity-75 disabled:cursor-wait ${
            product.status === "published" ? "text-emerald-300" : "text-amber-300"
          }`}
          title="Click to toggle status"
        >
          {isTogglingStatus ? (
            <Loader2 className="w-2.5 h-2.5 animate-spin text-current" />
          ) : (
            <span
              className={`w-1.5 h-1.5 rounded-full ${
                product.status === "published" ? "bg-emerald-400" : "bg-amber-400"
              }`}
            />
          )}
          <span>{product.status}</span>
        </button>
      </td>

      {/* Actions */}
      <td className="py-3 px-4 text-right">
        <div className="flex items-center justify-end gap-1.5">
          {product.official_website_url && (
            <a
              href={product.official_website_url}
              target="_blank"
              rel="noreferrer"
              className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 transition-colors"
              title="Visit official website"
              aria-label={`Visit ${product.title} website`}
            >
              <Globe className="w-3.5 h-3.5" />
            </a>
          )}
          <Link
            href={`/admin/products/${product.id}/edit`}
            className="p-2 rounded-lg text-neutral-400 hover:text-white hover:bg-white/10 transition-colors"
            title="Edit product"
            aria-label={`Edit ${product.title}`}
          >
            <Edit className="w-3.5 h-3.5" />
          </Link>
          <button
            type="button"
            onClick={() => onRequestDelete(product)}
            className="p-2 rounded-lg text-neutral-400 hover:text-red-400 hover:bg-red-950/20 transition-colors"
            title="Delete product"
            aria-label={`Delete ${product.title}`}
          >
            <Trash2 className="w-3.5 h-3.5" />
          </button>
        </div>
      </td>
    </tr>
  );
});

export default function AdminDashboardPage() {
  const router = useRouter();
  const initialAdmin = getCachedAdminSnapshot();
  const initialProducts = getCachedAdminProductsSnapshot();

  const [admin, setAdmin] = useState<AdminProfile | null>(initialAdmin);
  const [products, setProducts] = useState<Product[]>(initialProducts || []);
  const [loading, setLoading] = useState<boolean>(!(initialAdmin && initialProducts));
  const [refreshing, setRefreshing] = useState(false);
  const [signingOut, setSigningOut] = useState(false);

  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<"all" | "published" | "draft">("all");
  const [currentPage, setCurrentPage] = useState(1);

  const [togglingStatusIds, setTogglingStatusIds] = useState<Record<string, boolean>>({});
  const [togglingFeaturedIds, setTogglingFeaturedIds] = useState<Record<string, boolean>>({});
  const [deleteTarget, setDeleteTarget] = useState<Product | null>(null);
  const [deleting, setDeleting] = useState(false);

  const [actionError, setActionError] = useState<string | null>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const successTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showSuccess = useCallback((message: string) => {
    setActionSuccess(message);
    if (successTimerRef.current) clearTimeout(successTimerRef.current);
    successTimerRef.current = setTimeout(() => {
      setActionSuccess(null);
    }, 3200);
  }, []);

  useEffect(() => {
    return () => {
      if (successTimerRef.current) clearTimeout(successTimerRef.current);
    };
  }, []);

  const loadData = useCallback(
    async (options?: { forceRefresh?: boolean; background?: boolean }) => {
      const force = Boolean(options?.forceRefresh);
      const isBackground = Boolean(options?.background);

      if (isBackground || force) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setActionError(null);

      try {
        // Run admin auth verification & product listing in parallel instead of a sequential waterfall
        const [adminRes, productsRes] = await Promise.all([
          getCurrentAdmin({ forceRefresh: force }),
          getAllProductsAdmin({ forceRefresh: force }),
        ]);

        if (!adminRes.admin || adminRes.error) {
          router.replace("/admin/login");
          return;
        }

        setAdmin(adminRes.admin);

        if (productsRes.error) {
          setActionError(productsRes.error);
        } else {
          setProducts(productsRes.data);
        }
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [router]
  );

  useEffect(() => {
    const hasWarmCache = Boolean(getCachedAdminSnapshot() && getCachedAdminProductsSnapshot());
    loadData({ forceRefresh: hasWarmCache, background: hasWarmCache });
  }, [loadData]);

  // Reset pagination when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, statusFilter]);

  // Close delete modal on Escape key
  useEffect(() => {
    if (!deleteTarget || deleting) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setDeleteTarget(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [deleteTarget, deleting]);

  const handleLogout = useCallback(async () => {
    if (signingOut) return;
    setSigningOut(true);
    await signOutAdmin();
    router.replace("/admin/login");
  }, [router, signingOut]);

  const handleToggleStatus = useCallback(
    async (product: Product) => {
      if (togglingStatusIds[product.id]) return;

      const previousStatus = product.status;
      const nextStatus = previousStatus === "published" ? "draft" : "published";

      setActionError(null);
      setTogglingStatusIds((prev) => ({ ...prev, [product.id]: true }));
      // Immediate optimistic feedback
      setProducts((prev) =>
        prev.map((p) => (p.id === product.id ? { ...p, status: nextStatus } : p))
      );

      const { data, error } = await updateProduct(product.id, { status: nextStatus });

      if (error || !data) {
        // Safe rollback on failure
        setProducts((prev) =>
          prev.map((p) => (p.id === product.id ? { ...p, status: previousStatus } : p))
        );
        setActionError(error || "Failed to update product status.");
      } else {
        setProducts((prev) => prev.map((p) => (p.id === product.id ? data : p)));
        showSuccess(
          `"${data.title}" ${nextStatus === "published" ? "published live" : "moved to drafts"}.`
        );
      }

      setTogglingStatusIds((prev) => {
        const copy = { ...prev };
        delete copy[product.id];
        return copy;
      });
    },
    [showSuccess, togglingStatusIds]
  );

  const handleToggleFeatured = useCallback(
    async (product: Product) => {
      if (togglingFeaturedIds[product.id]) return;

      const previousFeatured = product.is_featured;
      const nextFeatured = !previousFeatured;

      setActionError(null);
      setTogglingFeaturedIds((prev) => ({ ...prev, [product.id]: true }));
      setProducts((prev) =>
        prev.map((p) =>
          p.id === product.id ? { ...p, is_featured: nextFeatured } : p
        )
      );

      const { data, error } = await updateProduct(product.id, {
        is_featured: nextFeatured,
      });

      if (error || !data) {
        setProducts((prev) =>
          prev.map((p) =>
            p.id === product.id ? { ...p, is_featured: previousFeatured } : p
          )
        );
        setActionError(error || "Failed to update featured state.");
      } else {
        setProducts((prev) => prev.map((p) => (p.id === product.id ? data : p)));
        showSuccess(
          `"${data.title}" ${nextFeatured ? "marked as featured" : "removed from featured"}.`
        );
      }

      setTogglingFeaturedIds((prev) => {
        const copy = { ...prev };
        delete copy[product.id];
        return copy;
      });
    },
    [showSuccess, togglingFeaturedIds]
  );

  const confirmDelete = useCallback(async () => {
    if (!deleteTarget || deleting) return;
    const target = deleteTarget;
    setDeleting(true);
    setActionError(null);

    const { success, error } = await deleteProduct(target.id);
    if (!success) {
      setActionError(error || "Failed to delete product.");
    } else {
      setProducts((prev) => prev.filter((p) => p.id !== target.id));
      setDeleteTarget(null);
      showSuccess(`Deleted "${target.title}".`);
    }
    setDeleting(false);
  }, [deleteTarget, deleting, showSuccess]);

  const { totalProducts, publishedCount, draftCount, featuredCount } = useMemo(() => {
    let published = 0;
    let draft = 0;
    let featured = 0;
    for (const p of products) {
      if (p.status === "published") published++;
      else draft++;
      if (p.is_featured) featured++;
    }
    return {
      totalProducts: products.length,
      publishedCount: published,
      draftCount: draft,
      featuredCount: featured,
    };
  }, [products]);

  const filteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return products.filter((product) => {
      const matchesStatus =
        statusFilter === "all" ? true : product.status === statusFilter;
      if (!matchesStatus) return false;
      if (!q) return true;
      return (
        product.title.toLowerCase().includes(q) ||
        product.category.toLowerCase().includes(q) ||
        (product.tagline && product.tagline.toLowerCase().includes(q))
      );
    });
  }, [products, searchQuery, statusFilter]);

  const totalPages = Math.max(1, Math.ceil(filteredProducts.length / PAGE_SIZE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedProducts = useMemo(() => {
    const start = (safePage - 1) * PAGE_SIZE;
    return filteredProducts.slice(start, start + PAGE_SIZE);
  }, [filteredProducts, safePage]);

  if (loading) {
    return (
      <div className="min-h-screen bg-[#050505] text-white flex flex-col items-center justify-center">
        <Loader2 className="w-8 h-8 text-neutral-400 animate-spin mb-4" />
        <span className="text-xs font-mono tracking-widest text-neutral-500 uppercase">
          Loading Admin Console...
        </span>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#050505] text-white selection:bg-white/20">
      {/* Top Navigation Bar */}
      <header className="border-b border-white/10 bg-[#0A0A0A]/80 backdrop-blur-xl sticky top-0 z-30">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <AlokaLogo size={28} variant="glow" />
            <div>
              <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-neutral-500 block leading-none">
                ALOKA TECHNOLOGIES
              </span>
              <span className="text-sm font-semibold text-white tracking-tight">
                Product Management
              </span>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <Link
              href="/"
              target="_blank"
              className="hidden sm:inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-white/10 bg-white/5 text-xs text-neutral-300 hover:text-white hover:bg-white/10 transition-colors"
            >
              <span>Live Website</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </Link>

            <div className="hidden md:flex items-center gap-2 pl-3 border-l border-white/10 text-xs text-neutral-400 font-mono">
              <span>{admin?.email}</span>
              <span className="px-1.5 py-0.5 rounded bg-white/10 text-[10px] text-white uppercase">
                {admin?.role}
              </span>
            </div>

            <button
              type="button"
              disabled={signingOut}
              onClick={handleLogout}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-neutral-400 hover:text-red-400 hover:bg-red-950/20 transition-colors disabled:opacity-50"
              title="Sign Out"
            >
              {signingOut ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <LogOut className="w-3.5 h-3.5" />
              )}
              <span className="hidden sm:inline">Sign Out</span>
            </button>
          </div>
        </div>
      </header>

      {/* Main Container */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {/* Status Banners */}
        {actionError && (
          <div
            role="alert"
            className="mb-6 p-4 rounded-xl bg-red-950/40 border border-red-500/30 text-red-200 text-xs flex items-center justify-between"
          >
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
              <span>{actionError}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionError(null)}
              className="text-red-400 hover:text-white px-1"
              aria-label="Dismiss error"
            >
              &times;
            </button>
          </div>
        )}

        {actionSuccess && (
          <div
            role="status"
            className="mb-6 p-3.5 rounded-xl bg-emerald-950/40 border border-emerald-500/30 text-emerald-200 text-xs flex items-center justify-between"
          >
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
              <span>{actionSuccess}</span>
            </div>
            <button
              type="button"
              onClick={() => setActionSuccess(null)}
              className="text-emerald-400 hover:text-white px-1"
              aria-label="Dismiss notice"
            >
              &times;
            </button>
          </div>
        )}

        {/* Dashboard Title & Quick CTA */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8">
          <div>
            <h1 className="text-2xl sm:text-3xl font-normal font-serif tracking-tight text-white">
              Products Overview
            </h1>
            <p className="text-xs text-neutral-400 mt-1 font-light tracking-wide">
              Create, edit, and control deployment of ALOKA products in real time.
            </p>
          </div>

          <div className="flex items-center gap-3">
            <button
              type="button"
              disabled={refreshing}
              onClick={() => loadData({ forceRefresh: true })}
              className="p-2.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-neutral-400 hover:text-white transition-colors disabled:opacity-60"
              title="Refresh Data"
              aria-label="Refresh dashboard data"
            >
              <RefreshCw className={`w-4 h-4 ${refreshing ? "animate-spin" : ""}`} />
            </button>
            <Link
              href="/admin/products/new"
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-white text-black font-semibold text-xs sm:text-sm hover:bg-neutral-200 active:scale-[0.99] transition-all shadow-lg"
            >
              <Plus className="w-4 h-4" />
              <span>Add New Product</span>
            </Link>
          </div>
        </div>

        {/* Metric Cards Grid */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-8">
          <div className="bg-[#0D0D0D] border border-white/10 rounded-2xl p-5">
            <div className="flex items-center justify-between text-neutral-400 mb-2">
              <span className="text-xs font-medium">Total Products</span>
              <Package className="w-4 h-4 text-neutral-500" />
            </div>
            <div className="text-2xl font-bold text-white tracking-tight">{totalProducts}</div>
            <span className="text-[11px] text-neutral-500 mt-1 block">In database registry</span>
          </div>

          <div className="bg-[#0D0D0D] border border-white/10 rounded-2xl p-5">
            <div className="flex items-center justify-between text-neutral-400 mb-2">
              <span className="text-xs font-medium">Published</span>
              <CheckCircle2 className="w-4 h-4 text-emerald-400" />
            </div>
            <div className="text-2xl font-bold text-white tracking-tight">{publishedCount}</div>
            <span className="text-[11px] text-emerald-400/80 mt-1 block">Live on public website</span>
          </div>

          <div className="bg-[#0D0D0D] border border-white/10 rounded-2xl p-5">
            <div className="flex items-center justify-between text-neutral-400 mb-2">
              <span className="text-xs font-medium">Drafts</span>
              <Clock className="w-4 h-4 text-amber-400" />
            </div>
            <div className="text-2xl font-bold text-white tracking-tight">{draftCount}</div>
            <span className="text-[11px] text-amber-400/80 mt-1 block">Hidden from visitors</span>
          </div>

          <div className="bg-[#0D0D0D] border border-white/10 rounded-2xl p-5">
            <div className="flex items-center justify-between text-neutral-400 mb-2">
              <span className="text-xs font-medium">Featured</span>
              <Star className="w-4 h-4 text-amber-400 fill-amber-400" />
            </div>
            <div className="text-2xl font-bold text-white tracking-tight">{featuredCount}</div>
            <span className="text-[11px] text-neutral-500 mt-1 block">Highlighted on homepage</span>
          </div>
        </div>

        {/* Filter & Search Bar */}
        <div className="bg-[#0D0D0D] border border-white/10 rounded-2xl p-4 mb-6 flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="relative w-full sm:w-72">
            <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search by title or category..."
              aria-label="Search products by title or category"
              className="w-full bg-white/[0.03] border border-white/10 rounded-xl pl-9 pr-4 py-2 text-xs text-white placeholder:text-neutral-600 focus:outline-none focus:border-white/30"
            />
          </div>

          <div className="flex items-center gap-2 w-full sm:w-auto">
            <Filter className="w-3.5 h-3.5 text-neutral-500 shrink-0" />
            <div className="flex items-center rounded-xl bg-white/[0.03] border border-white/10 p-1 text-xs">
              <button
                type="button"
                onClick={() => setStatusFilter("all")}
                className={`px-3 py-1 rounded-lg transition-colors ${
                  statusFilter === "all"
                    ? "bg-white text-black font-semibold"
                    : "text-neutral-400 hover:text-white"
                }`}
              >
                All ({totalProducts})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter("published")}
                className={`px-3 py-1 rounded-lg transition-colors ${
                  statusFilter === "published"
                    ? "bg-white text-black font-semibold"
                    : "text-neutral-400 hover:text-white"
                }`}
              >
                Published ({publishedCount})
              </button>
              <button
                type="button"
                onClick={() => setStatusFilter("draft")}
                className={`px-3 py-1 rounded-lg transition-colors ${
                  statusFilter === "draft"
                    ? "bg-white text-black font-semibold"
                    : "text-neutral-400 hover:text-white"
                }`}
              >
                Drafts ({draftCount})
              </button>
            </div>
          </div>
        </div>

        {/* Products Table */}
        <div className="bg-[#0D0D0D] border border-white/10 rounded-2xl overflow-hidden shadow-2xl">
          {filteredProducts.length === 0 ? (
            <div className="p-12 text-center">
              <Package className="w-10 h-10 text-neutral-600 mx-auto mb-3" />
              <h3 className="text-base font-semibold text-white">No products found</h3>
              <p className="text-xs text-neutral-500 max-w-sm mx-auto mt-1 mb-6">
                {products.length === 0
                  ? "Get started by publishing your first product to the ALOKA AI platform."
                  : "No products matched your current search and filter criteria."}
              </p>
              {products.length === 0 && (
                <Link
                  href="/admin/products/new"
                  className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-white text-black text-xs font-semibold hover:bg-neutral-200"
                >
                  <Plus className="w-4 h-4" />
                  <span>Create First Product</span>
                </Link>
              )}
            </div>
          ) : (
            <>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="bg-white/[0.02] border-b border-white/10 text-neutral-400 font-mono text-[11px] uppercase tracking-wider">
                    <tr>
                      <th className="py-3.5 px-4">Product</th>
                      <th className="py-3.5 px-4">Category</th>
                      <th className="py-3.5 px-4 text-center">Order</th>
                      <th className="py-3.5 px-4 text-center">Featured</th>
                      <th className="py-3.5 px-4">Status</th>
                      <th className="py-3.5 px-4 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-white/5">
                    {paginatedProducts.map((product) => (
                      <ProductTableRow
                        key={product.id}
                        product={product}
                        isTogglingStatus={Boolean(togglingStatusIds[product.id])}
                        isTogglingFeatured={Boolean(togglingFeaturedIds[product.id])}
                        onToggleStatus={handleToggleStatus}
                        onToggleFeatured={handleToggleFeatured}
                        onRequestDelete={setDeleteTarget}
                      />
                    ))}
                  </tbody>
                </table>
              </div>

              {filteredProducts.length > PAGE_SIZE && (
                <div className="flex items-center justify-between px-4 py-3 border-t border-white/10 bg-white/[0.015] text-xs text-neutral-400">
                  <span>
                    Showing {(safePage - 1) * PAGE_SIZE + 1}&ndash;
                    {Math.min(safePage * PAGE_SIZE, filteredProducts.length)} of{" "}
                    {filteredProducts.length}
                  </span>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      disabled={safePage <= 1}
                      onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                      className="p-1.5 rounded-lg border border-white/10 hover:bg-white/10 disabled:opacity-40"
                      aria-label="Previous page"
                    >
                      <ChevronLeft className="w-3.5 h-3.5" />
                    </button>
                    <span className="font-mono text-[11px] text-white">
                      {safePage} / {totalPages}
                    </span>
                    <button
                      type="button"
                      disabled={safePage >= totalPages}
                      onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                      className="p-1.5 rounded-lg border border-white/10 hover:bg-white/10 disabled:opacity-40"
                      aria-label="Next page"
                    >
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              )}
            </>
          )}
        </div>
      </main>

      {/* Delete Confirmation Modal */}
      {deleteTarget && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-modal-title"
          className="fixed inset-0 bg-black/80 backdrop-blur-sm z-50 flex items-center justify-center p-4"
        >
          <div className="bg-[#111111] border border-white/10 rounded-2xl max-w-sm w-full p-6 shadow-2xl">
            <div className="w-10 h-10 rounded-full bg-red-950/50 border border-red-500/30 flex items-center justify-center text-red-400 mb-4">
              <Trash2 className="w-5 h-5" />
            </div>
            <h3 id="delete-modal-title" className="text-base font-semibold text-white">
              Delete Product
            </h3>
            <p className="text-xs text-neutral-400 mt-1 mb-6 leading-relaxed">
              Are you sure you want to permanently delete{" "}
              <strong className="text-white">&ldquo;{deleteTarget.title}&rdquo;</strong>? This action
              cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-3">
              <button
                type="button"
                disabled={deleting}
                onClick={() => setDeleteTarget(null)}
                className="px-4 py-2 rounded-xl border border-white/10 text-xs font-medium text-neutral-300 hover:text-white hover:bg-white/5 transition-colors disabled:opacity-50"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deleting}
                onClick={confirmDelete}
                className="px-4 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-white text-xs font-semibold flex items-center gap-1.5 transition-colors disabled:opacity-50"
              >
                {deleting && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
                <span>Delete Product</span>
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
