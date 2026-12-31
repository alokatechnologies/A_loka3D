"use client";

import React, { useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { createProduct, updateProduct, uploadProductImage } from "@/lib/services/products";
import type { Product, ProductStatus } from "@/types/database";
import {
  ArrowLeft,
  Upload,
  Image as ImageIcon,
  Plus,
  X,
  Loader2,
  AlertCircle,
  Check,
  Globe,
  Sparkles,
} from "lucide-react";

interface ProductFormProps {
  initialData?: Product | null;
  isEditing?: boolean;
}

export function ProductForm({ initialData, isEditing = false }: ProductFormProps) {
  const router = useRouter();

  const [title, setTitle] = useState(initialData?.title || "");
  const [slug, setSlug] = useState(initialData?.slug || "");
  const [tagline, setTagline] = useState(initialData?.tagline || "");
  const [description, setDescription] = useState(initialData?.description || "");
  const [category, setCategory] = useState(initialData?.category || "AI Platform");
  const [officialUrl, setOfficialUrl] = useState(initialData?.official_website_url || "");
  const [status, setStatus] = useState<ProductStatus>(initialData?.status || "draft");
  const [isFeatured, setIsFeatured] = useState<boolean>(initialData?.is_featured || false);
  const [displayOrder, setDisplayOrder] = useState<number>(initialData?.display_order || 0);

  // Features list
  const initialFeatures = Array.isArray(initialData?.features)
    ? (initialData.features as string[])
    : [];
  const [features, setFeatures] = useState<string[]>(initialFeatures);
  const [newFeatureInput, setNewFeatureInput] = useState("");

  // Images
  const initialMainImage =
    initialData?.main_image_url ||
    (Array.isArray(initialData?.gallery_images) && initialData.gallery_images.length > 0
      ? initialData.gallery_images[0]
      : "");
  const [mainImageUrl, setMainImageUrl] = useState(initialMainImage);
  const [galleryImages, setGalleryImages] = useState<string[]>(
    initialData?.gallery_images || []
  );
  const [uploadingMain, setUploadingMain] = useState(false);
  const [uploadingGallery, setUploadingGallery] = useState(false);

  // Submission state
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const savingRef = useRef(false);
  const objectUrlsRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    const urls = objectUrlsRef.current;
    return () => {
      urls.forEach((u) => URL.revokeObjectURL(u));
      urls.clear();
    };
  }, []);

  // Auto-generate slug from title if not manually customized
  const handleTitleChange = (val: string) => {
    setTitle(val);
    if (!isEditing || !slug) {
      const generatedSlug = val
        .toLowerCase()
        .trim()
        .replace(/[^\w\s-]/g, "")
        .replace(/[\s_-]+/g, "-")
        .replace(/^-+|-+$/g, "");
      setSlug(generatedSlug);
    }
  };

  const handleAddFeature = () => {
    if (!newFeatureInput.trim()) return;
    if (!features.includes(newFeatureInput.trim())) {
      setFeatures([...features, newFeatureInput.trim()]);
    }
    setNewFeatureInput("");
  };

  const handleRemoveFeature = (index: number) => {
    setFeatures(features.filter((_, i) => i !== index));
  };

  const handleMainImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || uploadingMain) return;
    e.target.value = "";

    const previousMainUrl = mainImageUrl;
    const localPreviewUrl = URL.createObjectURL(file);
    objectUrlsRef.current.add(localPreviewUrl);

    setMainImageUrl(localPreviewUrl);
    setUploadingMain(true);
    setError(null);

    const { url, error: uploadErr } = await uploadProductImage(file);
    URL.revokeObjectURL(localPreviewUrl);
    objectUrlsRef.current.delete(localPreviewUrl);

    if (uploadErr) {
      setMainImageUrl(previousMainUrl);
      setError(uploadErr);
    } else if (url) {
      setMainImageUrl(url);
      setGalleryImages((prev) => (prev.includes(url) ? prev : [url, ...prev]));
    }
    setUploadingMain(false);
  };

  const handleGalleryImageUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file || uploadingGallery) return;
    e.target.value = "";

    const localPreviewUrl = URL.createObjectURL(file);
    objectUrlsRef.current.add(localPreviewUrl);

    setGalleryImages((prev) => [...prev, localPreviewUrl]);
    setUploadingGallery(true);
    setError(null);

    const { url, error: uploadErr } = await uploadProductImage(file);
    URL.revokeObjectURL(localPreviewUrl);
    objectUrlsRef.current.delete(localPreviewUrl);

    if (uploadErr) {
      setGalleryImages((prev) => prev.filter((item) => item !== localPreviewUrl));
      setError(uploadErr);
    } else if (url) {
      setGalleryImages((prev) =>
        prev.map((item) => (item === localPreviewUrl ? url : item))
      );
      if (!mainImageUrl) {
        setMainImageUrl(url);
      }
    }
    setUploadingGallery(false);
  };

  const handleRemoveGalleryImage = (index: number) => {
    setGalleryImages(galleryImages.filter((_, i) => i !== index));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (savingRef.current || saving) return;

    setError(null);

    if (uploadingMain || uploadingGallery) {
      setError("Please wait for active image uploads to complete before saving.");
      return;
    }

    if (!title.trim()) {
      setError("Product title is required.");
      return;
    }
    if (!slug.trim()) {
      setError("Product slug is required.");
      return;
    }
    if (officialUrl.trim()) {
      try {
        const parsed = new URL(officialUrl.trim());
        if (parsed.protocol !== "http:" && parsed.protocol !== "https:") {
          setError("Official website URL must start with http:// or https://.");
          return;
        }
      } catch {
        setError("Please enter a valid Official Website URL.");
        return;
      }
    }

    savingRef.current = true;
    setSaving(true);

    const resolvedMainImage =
      mainImageUrl.trim() ||
      (galleryImages.length > 0 ? galleryImages[0].trim() : null);

    const payload = {
      title: title.trim(),
      slug: slug.trim(),
      tagline: tagline.trim() || null,
      description: description.trim() || null,
      category,
      features,
      main_image_url: resolvedMainImage,
      gallery_images: galleryImages.filter((u) => !u.startsWith("blob:")),
      official_website_url: officialUrl.trim() || null,
      status,
      is_featured: isFeatured,
      display_order: Number(displayOrder) || 0,
    };

    try {
      if (isEditing && initialData) {
        const { error: updateErr } = await updateProduct(initialData.id, payload);
        if (updateErr) {
          setError(updateErr);
          setSaving(false);
          savingRef.current = false;
          return;
        }
      } else {
        const { error: createErr } = await createProduct(payload);
        if (createErr) {
          setError(createErr);
          setSaving(false);
          savingRef.current = false;
          return;
        }
      }

      // Admin products cache has been updated in-place; navigate directly without forcing redundant RSC refetch
      router.push("/admin");
    } catch (err: any) {
      setError(err?.message || "Failed to save product.");
      setSaving(false);
      savingRef.current = false;
    }
  };

  return (
    <form onSubmit={handleSubmit} className="max-w-4xl mx-auto space-y-8">
      {/* Form Navigation Header */}
      <div className="flex items-center justify-between border-b border-white/10 pb-6">
        <div className="flex items-center gap-3">
          <Link
            href="/admin"
            className="p-2 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-neutral-400 hover:text-white transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
          </Link>
          <div>
            <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-neutral-500 block leading-none">
              {isEditing ? "EDIT PRODUCT" : "NEW PRODUCT"}
            </span>
            <h1 className="text-xl sm:text-2xl font-bold tracking-tight text-white mt-1">
              {isEditing ? `Edit "${initialData?.title}"` : "Create ALOKA Product"}
            </h1>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/admin"
            className="px-4 py-2 rounded-xl border border-white/10 text-xs font-medium text-neutral-400 hover:text-white transition-colors"
          >
            Cancel
          </Link>
          <button
            type="submit"
            disabled={saving || uploadingMain || uploadingGallery}
            className="px-5 py-2.5 rounded-xl bg-white text-black text-xs sm:text-sm font-semibold hover:bg-neutral-200 active:scale-[0.99] transition-all flex items-center gap-2 shadow-lg disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {saving ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving...</span>
              </>
            ) : uploadingMain || uploadingGallery ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Uploading...</span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4" />
                <span>{isEditing ? "Save Changes" : "Create Product"}</span>
              </>
            )}
          </button>
        </div>
      </div>

      {/* Error Alert */}
      {error && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-red-950/40 border border-red-500/30 text-red-200 text-xs flex items-start gap-3"
        >
          <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
          <span>{error}</span>
        </div>
      )}

      {/* Section 1: Core Product Identity */}
      <div className="bg-[#0D0D0D] border border-white/10 rounded-2xl p-6 space-y-5">
        <h2 className="text-sm font-semibold text-white tracking-wide uppercase font-mono flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-neutral-400" />
          <span>1. Product Identity</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          {/* Title */}
          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1.5">
              Product Title *
            </label>
            <input
              type="text"
              required
              value={title}
              onChange={(e) => handleTitleChange(e.target.value)}
              placeholder="e.g. ALOKA Brain 3.0"
              className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:outline-none focus:border-white/30"
            />
          </div>

          {/* Slug */}
          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1.5">
              URL Slug *
            </label>
            <input
              type="text"
              required
              value={slug}
              onChange={(e) => setSlug(e.target.value)}
              placeholder="e.g. aloka-brain-3"
              className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-neutral-300 font-mono text-xs placeholder:text-neutral-600 focus:outline-none focus:border-white/30"
            />
          </div>
        </div>

        {/* Tagline */}
        <div>
          <label className="block text-xs font-medium text-neutral-300 mb-1.5">
            Tagline
          </label>
          <input
            type="text"
            value={tagline}
            onChange={(e) => setTagline(e.target.value)}
            placeholder="e.g. Neural cognitive engine for autonomous digital workforces."
            className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:outline-none focus:border-white/30"
          />
        </div>

        {/* Description */}
        <div>
          <label className="block text-xs font-medium text-neutral-300 mb-1.5">
            Detailed Description
          </label>
          <textarea
            rows={4}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Comprehensive description of the product capabilities, architecture, and technology..."
            className="w-full bg-white/[0.03] border border-white/10 rounded-xl p-4 text-sm text-white placeholder:text-neutral-600 focus:outline-none focus:border-white/30 resize-y"
          />
        </div>

        {/* Category & Website URL */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1.5">
              Category
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-[#141414] border border-white/10 rounded-xl px-4 py-2.5 text-sm text-white focus:outline-none focus:border-white/30"
            >
              <option value="AI Platform">AI Platform</option>
              <option value="Voice Intelligence">Voice Intelligence</option>
              <option value="Autonomous Agent">Autonomous Agent</option>
              <option value="Neural Analytics">Neural Analytics</option>
              <option value="Enterprise Automation">Enterprise Automation</option>
              <option value="Creative Synthesis">Creative Synthesis</option>
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1.5">
              Official Website URL
            </label>
            <div className="relative">
              <Globe className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-neutral-500" />
              <input
                type="url"
                value={officialUrl}
                onChange={(e) => setOfficialUrl(e.target.value)}
                placeholder="https://aloka.ai/products/brain"
                className="w-full bg-white/[0.03] border border-white/10 rounded-xl pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-neutral-600 focus:outline-none focus:border-white/30"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Section 2: Features List */}
      <div className="bg-[#0D0D0D] border border-white/10 rounded-2xl p-6 space-y-4">
        <h2 className="text-sm font-semibold text-white tracking-wide uppercase font-mono">
          2. Product Features & Capabilities
        </h2>
        <p className="text-xs text-neutral-400">
          Add specific feature bullet points displayed on the product cards.
        </p>

        <div className="flex gap-2">
          <input
            type="text"
            value={newFeatureInput}
            onChange={(e) => setNewFeatureInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                handleAddFeature();
              }
            }}
            placeholder="e.g. Sub-millisecond latency voice generation"
            className="flex-1 bg-white/[0.03] border border-white/10 rounded-xl px-4 py-2 text-xs text-white placeholder:text-neutral-600 focus:outline-none focus:border-white/30"
          />
          <button
            type="button"
            onClick={handleAddFeature}
            className="px-4 py-2 rounded-xl bg-white/10 hover:bg-white/20 text-white text-xs font-medium transition-colors flex items-center gap-1.5"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add</span>
          </button>
        </div>

        {features.length > 0 && (
          <div className="flex flex-wrap gap-2 pt-2">
            {features.map((feat, idx) => (
              <span
                key={idx}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-lg bg-white/5 border border-white/10 text-xs text-neutral-200"
              >
                <span>{feat}</span>
                <button
                  type="button"
                  onClick={() => handleRemoveFeature(idx)}
                  className="text-neutral-500 hover:text-red-400 transition-colors"
                >
                  <X className="w-3 h-3" />
                </button>
              </span>
            ))}
          </div>
        )}
      </div>

      {/* Section 3: Visual Assets & Storage */}
      <div className="bg-[#0D0D0D] border border-white/10 rounded-2xl p-6 space-y-5">
        <h2 className="text-sm font-semibold text-white tracking-wide uppercase font-mono flex items-center gap-2">
          <ImageIcon className="w-4 h-4 text-neutral-400" />
          <span>3. Visual Assets (Supabase Storage)</span>
        </h2>

        {/* Main Image */}
        <div>
          <label className="block text-xs font-medium text-neutral-300 mb-1.5">
            Main Product Image (CDN URL or Upload)
          </label>
          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-4">
            <input
              type="text"
              value={mainImageUrl}
              onChange={(e) => setMainImageUrl(e.target.value)}
              placeholder="https://... or upload from your device"
              className="flex-1 w-full bg-white/[0.03] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white placeholder:text-neutral-600 focus:outline-none focus:border-white/30 font-mono"
            />
            <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-xs font-medium text-white transition-colors shrink-0">
              {uploadingMain ? (
                <Loader2 className="w-4 h-4 animate-spin text-neutral-400" />
              ) : (
                <Upload className="w-4 h-4 text-neutral-400" />
              )}
              <span>Upload Image</span>
              <input
                type="file"
                accept="image/*"
                onChange={handleMainImageUpload}
                disabled={uploadingMain}
                className="hidden"
              />
            </label>
          </div>

          {mainImageUrl && (
            <div className="mt-3 relative w-32 h-32 rounded-xl overflow-hidden border border-white/20 bg-neutral-900 group">
              <img
                src={mainImageUrl}
                alt="Product Preview"
                className="w-full h-full object-cover"
              />
              {uploadingMain && (
                <div className="absolute inset-0 bg-black/60 flex items-center justify-center gap-1.5 text-[10px] font-mono text-white">
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Uploading</span>
                </div>
              )}
              {!uploadingMain && (
                <button
                  type="button"
                  onClick={() => setMainImageUrl("")}
                  className="absolute top-1.5 right-1.5 p-1 rounded-full bg-black/80 text-white hover:bg-red-600 transition-colors"
                  title="Remove image"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
            </div>
          )}
        </div>

        {/* Gallery Images */}
        <div className="pt-4 border-t border-white/5">
          <label className="block text-xs font-medium text-neutral-300 mb-1.5">
            Gallery Screenshots & Views
          </label>
          <label className="cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-white/10 bg-white/5 hover:bg-white/10 text-xs font-medium text-white transition-colors mb-3">
            {uploadingGallery ? (
              <Loader2 className="w-4 h-4 animate-spin text-neutral-400" />
            ) : (
              <Upload className="w-4 h-4 text-neutral-400" />
            )}
            <span>Add Gallery Screenshot</span>
            <input
              type="file"
              accept="image/*"
              onChange={handleGalleryImageUpload}
              disabled={uploadingGallery}
              className="hidden"
            />
          </label>

          {galleryImages.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 md:grid-cols-6 gap-3">
              {galleryImages.map((imgUrl, i) => (
                <div
                  key={i}
                  className={`relative aspect-video rounded-lg overflow-hidden border bg-neutral-900 group ${
                    mainImageUrl === imgUrl
                      ? "border-amber-400 ring-1 ring-amber-400"
                      : "border-white/10"
                  }`}
                >
                  <img src={imgUrl} alt={`Gallery ${i}`} className="w-full h-full object-cover" />

                  {mainImageUrl === imgUrl && (
                    <span className="absolute bottom-1 left-1 px-1.5 py-0.5 rounded bg-black/85 text-[9px] font-mono text-amber-300 uppercase">
                      Primary
                    </span>
                  )}

                  <div className="absolute top-1 right-1 flex items-center gap-1">
                    {mainImageUrl !== imgUrl && (
                      <button
                        type="button"
                        onClick={() => setMainImageUrl(imgUrl)}
                        className="px-1.5 py-0.5 rounded bg-black/80 hover:bg-neutral-800 text-[10px] text-neutral-300 hover:text-white transition-colors"
                        title="Set as main product image"
                      >
                        Set Main
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => handleRemoveGalleryImage(i)}
                      className="p-1 rounded-full bg-black/80 text-white hover:bg-red-600 transition-colors"
                      title="Remove image"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Section 4: Publishing & Display Controls */}
      <div className="bg-[#0D0D0D] border border-white/10 rounded-2xl p-6 space-y-5">
        <h2 className="text-sm font-semibold text-white tracking-wide uppercase font-mono">
          4. Visibility & Ordering
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-5">
          {/* Status */}
          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1.5">
              Publication Status
            </label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ProductStatus)}
              className="w-full bg-[#141414] border border-white/10 rounded-xl px-4 py-2.5 text-xs text-white focus:outline-none focus:border-white/30"
            >
              <option value="draft">Draft (Hidden from public)</option>
              <option value="published">Published (Live to visitors)</option>
            </select>
          </div>

          {/* Display Order */}
          <div>
            <label className="block text-xs font-medium text-neutral-300 mb-1.5">
              Display Order (Ascending)
            </label>
            <input
              type="number"
              value={displayOrder}
              onChange={(e) => setDisplayOrder(parseInt(e.target.value) || 0)}
              className="w-full bg-white/[0.03] border border-white/10 rounded-xl px-4 py-2 text-xs text-white focus:outline-none focus:border-white/30 font-mono"
            />
          </div>

          {/* Featured Toggle */}
          <div className="flex flex-col justify-end pb-1">
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={isFeatured}
                onChange={(e) => setIsFeatured(e.target.checked)}
                className="w-4 h-4 rounded bg-neutral-900 border-white/20 text-white focus:ring-0"
              />
              <span className="text-xs font-medium text-white">
                Highlight as Featured Product
              </span>
            </label>
          </div>
        </div>
      </div>
    </form>
  );
}

