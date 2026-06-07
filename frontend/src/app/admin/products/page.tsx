"use client";
import React, { useState, useEffect, useRef } from "react";
import { api } from "@/lib/api";
import Toast from "@/components/Toast";
import LoadingSpinner from "@/components/LoadingSpinner";

// ─── Types ────────────────────────────────────────────────────────────────────
type GalleryItem = {
  id: string;
  type: "url" | "file";
  src: string;
  mediaType: "image" | "video";
  file?: File;
  originalUrl?: string;
};

type ToastState = { message: string; type: "success" | "error" | "warning" | "info" } | null;

// ─── Helpers ──────────────────────────────────────────────────────────────────
const resolveImage = (img?: string) => {
  if (!img) return "";
  const base = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/api$/, "");
  return img.startsWith("http") ? img : `${base}${img}`;
};

// ─── Sub-components ───────────────────────────────────────────────────────────
function SectionHeader({ icon, title }: { icon: React.ReactNode; title: string }) {
  return (
    <div className="flex items-center gap-3 mb-5 pb-3 border-b border-slate-200">
      <div className="w-8 h-8 rounded-lg bg-slate-900 text-white flex items-center justify-center flex-shrink-0">
        {icon}
      </div>
      <h3 className="text-base font-semibold text-slate-800">{title}</h3>
    </div>
  );
}

function FormField({
  label,
  required,
  children,
  hint,
  half,
}: {
  label: string;
  required?: boolean;
  children: React.ReactNode;
  hint?: string;
  half?: boolean;
}) {
  return (
    <div className={half ? "flex flex-col gap-1" : "flex flex-col gap-1 col-span-2 md:col-span-1"}>
      <label className="text-xs font-semibold text-slate-600">
        {label} {required && <span className="text-red-500">*</span>}
      </label>
      {children}
      {hint && <p className="text-[11px] text-slate-400">{hint}</p>}
    </div>
  );
}

const inputCls =
  "w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-400 transition";

const textAreaCls =
  "w-full px-3 py-2.5 rounded-xl border border-slate-200 bg-white text-sm text-slate-800 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/20 focus:border-slate-400 transition resize-none";

// ─── Main Component ───────────────────────────────────────────────────────────
export default function ProductsPage() {
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [toast, setToast] = useState<ToastState>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // View state: "list" | "add" | "edit"
  const [view, setView] = useState<"list" | "add" | "edit">("list");
  const [editProduct, setEditProduct] = useState<any>(null);
  const [showDeleteModal, setShowDeleteModal] = useState<any>(null);

  // Filters
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [categoryFilter, setCategoryFilter] = useState("All");

  // Form state
  const [offers, setOffers] = useState<string[]>([]);
  const [currentOffer, setCurrentOffer] = useState("");
  const [galleryItems, setGalleryItems] = useState<GalleryItem[]>([]);
  const [videoItem, setVideoItem] = useState<GalleryItem | null>(null);
  const [coverId, setCoverId] = useState<string | null>(null);
  const [showNewCategory, setShowNewCategory] = useState(false);
  const [newCategoryName, setNewCategoryName] = useState("");
  const [categoryListLocal, setCategoryListLocal] = useState<string[]>([]);

  const formRef = useRef<HTMLFormElement>(null);
  const formTopRef = useRef<HTMLDivElement>(null);

  const categories = Array.from(
    new Set([...products.map((p) => p.category).filter(Boolean), ...categoryListLocal])
  );

  // ── Fetch ──────────────────────────────────────────────────────────────────
  const fetchProducts = async () => {
    try {
      const token = localStorage.getItem("adminToken");
      if (!token) { setError("No authentication token found"); setLoading(false); return; }
      const data = await api.getAllProducts(token);
      setProducts(data.products || []);
      setError(null);
    } catch {
      setError("Failed to load products");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchProducts();
    const id = setInterval(fetchProducts, 30000);
    return () => clearInterval(id);
  }, []);

  // ── Open Forms ─────────────────────────────────────────────────────────────
  const openAdd = () => {
    setEditProduct(null);
    setOffers([]);
    setGalleryItems([]);
    setVideoItem(null);
    setCoverId(null);
    setView("add");
    setTimeout(() => formTopRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
  };

  const openEdit = (product: any) => {
    setEditProduct(product);
    setOffers(product.offers || []);

    const items: GalleryItem[] = [];
    if (product.image) {
      items.push({ id: "existing-cover", type: "url", src: resolveImage(product.image), originalUrl: product.image, mediaType: "image" });
      setCoverId("existing-cover");
    }
    if (Array.isArray(product.images)) {
      product.images.forEach((img: string, i: number) => {
        // Skip if it's the same as the cover image to avoid duplicates
        if (img !== product.image) {
          items.push({ id: `existing-${i}`, type: "url", src: resolveImage(img), originalUrl: img, mediaType: "image" });
        }
      });
    }
    if (product.video) {
        items.push({ id: "existing-video", type: "url", src: resolveImage(product.video), originalUrl: product.video, mediaType: "video" });
    }
    setGalleryItems(items);
    setView("edit");
    setTimeout(() => formTopRef.current?.scrollIntoView({ behavior: "smooth" }), 50);
  };

  const closeForm = () => {
    setView("list");
    setEditProduct(null);
    setVideoItem(null);
  };

  // ── Gallery ────────────────────────────────────────────────────────────────
  const handleGalleryChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    const newItems: GalleryItem[] = files.map((file) => ({
      id: Math.random().toString(36).substr(2, 9),
      type: "file",
      src: URL.createObjectURL(file),
      mediaType: file.type.startsWith("video/") ? "video" : "image",
      file,
    }));
    const updated = [...galleryItems, ...newItems];
    setGalleryItems(updated);
    
    // Set first image as cover if none set
    if (!coverId) {
        const firstImg = updated.find(i => i.mediaType === "image");
        if (firstImg) setCoverId(firstImg.id);
    }
  };

  const removeGalleryItem = (id: string) => {
    const updated = galleryItems.filter((i) => i.id !== id);
    setGalleryItems(updated);
    if (coverId === id) {
        const nextImg = updated.find(i => i.mediaType === "image");
        setCoverId(nextImg ? nextImg.id : null);
    }
  };

  // ── Offers ─────────────────────────────────────────────────────────────────
  const addOffer = () => {
    if (currentOffer.trim()) {
      setOffers([...offers, currentOffer.trim()]);
      setCurrentOffer("");
    }
  };

  // ── Submit ─────────────────────────────────────────────────────────────────
  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    const form = e.currentTarget;
    const fd = new FormData();

    const g = (name: string) => (form.elements.namedItem(name) as HTMLInputElement)?.value || "";

    // Required
    fd.append("name", g("name"));
    fd.append("description", g("description"));
    fd.append("price", g("price"));
    fd.append("mrp", g("mrp"));
    fd.append("stock", g("stock"));
    fd.append("category", g("category"));

    // New fields — only send if non-empty to keep the payload clean
    const optFields = [
      "productType","brandName","externalProductId","variation","modelNumber","modelName",
      "material","color","size","itemDimensions","itemWeight","itemShape","capacity","capacityUnit",
      "numberOfItems","itemTypeName","numberOfPieces","theme","careInstructions","specialFeatures",
      "includedComponents","manufacturer","manufacturerContactInfo","countryOfOrigin",
      "skuId","hsnCode","itemCondition",
    ];
    optFields.forEach((f) => { const v = g(f); if (v) fd.append(f, v); });

    if (view === "edit") {
      const isActive = (form.elements.namedItem("isActive") as HTMLInputElement)?.checked;
      fd.append("isActive", String(isActive));
    }

    // Support only one cover image
    const coverItem = galleryItems.find((i) => i.id === coverId);
    if (coverItem) {
      if (coverItem.type === "file" && coverItem.file) {
        fd.append("image", coverItem.file, coverItem.file.name);
      } else {
        fd.append("existingCover", coverItem.originalUrl!);
      }
    }

    // Identify first video and remaining images
    const videoItem = galleryItems.find(i => i.mediaType === "video");
    const imageItems = galleryItems.filter(i => i.mediaType === "image" && i.id !== coverId);

    // Images
    const existingImages: string[] = [];
    imageItems.forEach((item) => {
      if (item.type === "file" && item.file) {
        fd.append("images", item.file, item.file.name);
      } else {
        existingImages.push(item.originalUrl!);
      }
    });

    if (existingImages.length > 0) {
      fd.append("existingImages", JSON.stringify(existingImages));
    } else if (view === "edit" && imageItems.length === 0) {
      fd.append("existingImages", JSON.stringify([]));
    }

    // Video
    if (videoItem) {
      if (videoItem.type === "file" && videoItem.file) {
        fd.append("video", videoItem.file, videoItem.file.name);
      } else {
        fd.append("existingVideo", videoItem.originalUrl!);
      }
    } else if (view === "edit") {
        fd.append("existingVideo", "");
    }

    fd.append("offers", JSON.stringify(offers));

    try {
      const token = localStorage.getItem("adminToken");
      if (!token) return;
      const url =
        view === "edit"
          ? `${process.env.NEXT_PUBLIC_API_URL || ""}/products/${editProduct._id}`
          : `${process.env.NEXT_PUBLIC_API_URL || ""}/products`;

      const res = await fetch(url, {
        method: view === "edit" ? "PUT" : "POST",
        headers: { Authorization: `Bearer ${token}` },
        body: fd,
      });

      if (res.ok) {
        await fetchProducts();
        closeForm();
        setToast({ message: `Product ${view === "edit" ? "updated" : "created"} successfully!`, type: "success" });
      } else {
        const err = await res.json();
        const msg = err.message?.includes("duplicate") ? "Product with this name already exists" : err.message || "Failed to save product";
        setToast({ message: msg, type: "error" });
      }
    } catch {
      setToast({ message: "Failed to save product", type: "error" });
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Delete ─────────────────────────────────────────────────────────────────
  const handleDelete = async (id: string) => {
    setIsSubmitting(true);
    try {
      const token = localStorage.getItem("adminToken");
      if (!token) return;
      await fetch(`${process.env.NEXT_PUBLIC_API_URL || ""}/products/${id}`, {
        method: "DELETE",
        headers: { Authorization: `Bearer ${token}` },
      });
      await fetchProducts();
      setShowDeleteModal(null);
      setToast({ message: "Product deleted successfully", type: "success" });
    } catch {
      setToast({ message: "Failed to delete product", type: "error" });
    } finally {
      setIsSubmitting(false);
    }
  };

  // ── Filtered List ──────────────────────────────────────────────────────────
  const filtered = products.filter((p) => {
    const ms = searchTerm === "" || p.name?.toLowerCase().includes(searchTerm.toLowerCase()) || p.description?.toLowerCase().includes(searchTerm.toLowerCase());
    const mc = categoryFilter === "All" || p.category === categoryFilter;
    const mst = statusFilter === "All" || (statusFilter === "Active" && p.isActive) || (statusFilter === "Inactive" && !p.isActive);
    return ms && mc && mst;
  });

  // ── Loading / Error ────────────────────────────────────────────────────────
  if (loading) return <div className="flex items-center justify-center h-96"><LoadingSpinner size="lg" message="Loading products..." /></div>;
  if (error) return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="bg-red-50 border border-red-200 rounded-xl p-4 text-red-700">
        <p className="font-medium">Error: {error}</p>
        <button onClick={fetchProducts} className="mt-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700 text-sm">Retry</button>
      </div>
    </div>
  );

  // ══════════════════════════════════════════════════════════════════════════════
  // FULL-PAGE FORM VIEW
  // ══════════════════════════════════════════════════════════════════════════════
  if (view === "add" || view === "edit") {
    const ep = editProduct;
    return (
      <div className="min-h-screen bg-slate-50" ref={formTopRef}>
        {/* ── Sticky Header ── */}
        <div className="sticky top-0 z-30 bg-white border-b border-slate-200 shadow-sm">
          <div className="max-w-6xl mx-auto px-6 py-4 flex items-center justify-between">
            <div className="flex items-center gap-3">
              <button onClick={closeForm} className="p-2 hover:bg-slate-100 rounded-xl transition-colors">
                <svg className="w-5 h-5 text-slate-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" /></svg>
              </button>
              <div>
                <p className="text-xs text-slate-400 font-medium">Admin / Products</p>
                <h1 className="text-lg text-slate-900">{view === "edit" ? `Editing: ${ep?.name}` : "Add New Product"}</h1>
              </div>
            </div>
            <div className="flex gap-3">
              <button type="button" onClick={closeForm} disabled={isSubmitting} className="px-5 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50">
                Cancel
              </button>
              <button type="submit" form="product-full-form" disabled={isSubmitting} className="px-6 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors disabled:opacity-50 flex items-center gap-2">
                {isSubmitting ? (
                  <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>Saving...</>
                ) : (
                  <>{view === "edit" ? "Update Product" : "Create Product"}</>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* ── Form Body ── */}
        <div className="max-w-6xl mx-auto px-6 py-8">
          <form id="product-full-form" ref={formRef} onSubmit={handleSubmit} className="space-y-6">

            {/* ── SECTION 1: Basic Info ── */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
              <SectionHeader icon={<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12h6m-6 4h6m2 5H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" /></svg>} title="Basic Information" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <div className="md:col-span-2">
                  <FormField label="Product Name" required>
                    <input name="name" required defaultValue={ep?.name} placeholder="e.g., Samsung 8kg Washing Machine" className={inputCls} />
                  </FormField>
                </div>
                <FormField label="Product Type">
                  <input name="productType" defaultValue={ep?.productType} placeholder="e.g., Washing Machine, Refrigerator" className={inputCls} />
                </FormField>
                <FormField label="Brand Name">
                  <input name="brandName" defaultValue={ep?.brandName} placeholder="e.g., Samsung, LG, Whirlpool" className={inputCls} />
                </FormField>
                <div className="md:col-span-2">
                  <FormField label="Description" required>
                    <textarea name="description" required rows={4} defaultValue={ep?.description} placeholder="Describe the product in detail..." className={textAreaCls} />
                  </FormField>
                </div>
              </div>
            </div>

            {/* ── SECTION 2: Inventory & Pricing ── */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
              <SectionHeader icon={<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>} title="Inventory & Pricing" />
              <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
                <FormField label="Selling Price (₹)" required>
                  <input name="price" type="number" required min="0" defaultValue={ep?.price} placeholder="5000" className={inputCls} />
                </FormField>
                <FormField label="MRP (₹)" hint="Original price before discount">
                  <input name="mrp" type="number" min="0" defaultValue={ep?.mrp} placeholder="6000" className={inputCls} />
                </FormField>
                <FormField label="Stock Quantity" required>
                  <input name="stock" type="number" required min="0" defaultValue={ep?.stock ?? 0} placeholder="10" className={inputCls} />
                </FormField>
                <FormField label="SKU ID" hint="Stock Keeping Unit identifier">
                  <input name="skuId" defaultValue={ep?.skuId} placeholder="e.g., WM-SAM-8KG-001" className={inputCls} />
                </FormField>
                <FormField label="HSN Code" hint="Harmonized System Nomenclature">
                  <input name="hsnCode" defaultValue={ep?.hsnCode} placeholder="e.g., 8450" className={inputCls} />
                </FormField>
                <FormField label="Item Condition">
                  <select name="itemCondition" defaultValue={ep?.itemCondition || ""} className={inputCls}>
                    <option value="">Select Condition</option>
                    <option>New</option>
                    <option>Refurbished</option>
                    <option>Used - Like New</option>
                    <option>Used - Good</option>
                    <option>Used - Acceptable</option>
                  </select>
                </FormField>
                <div className="col-span-2 md:col-span-3">
                  <FormField label="Category" required>
                    <div className="flex gap-2">
                      <div className="relative flex-1">
                        <select name="category" required defaultValue={ep?.category || ""} className={inputCls + " appearance-none"} onChange={(e) => { if (e.target.value === "__new__") { setShowNewCategory(true); e.target.value = ep?.category || ""; } }}>
                          <option value="">Select Category</option>
                          {categories.map((c) => <option key={c} value={c}>{c}</option>)}
                          <option value="__new__" className="text-blue-600 font-semibold">+ Create New Category</option>
                        </select>
                        <svg className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 pointer-events-none" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 9l-7 7-7-7" /></svg>
                      </div>
                      <button type="button" onClick={() => setShowNewCategory(true)} className="px-4 py-2.5 rounded-xl bg-slate-100 text-slate-700 text-sm font-semibold hover:bg-slate-200 transition-colors whitespace-nowrap">+ New</button>
                    </div>
                  </FormField>
                </div>
              </div>
            </div>

            {/* ── SECTION 3: Identification ── */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
              <SectionHeader icon={<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 6H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V8a2 2 0 00-2-2h-5m-4 0V5a2 2 0 114 0v1m-4 0a2 2 0 104 0m-5 8a2 2 0 100-4 2 2 0 000 4zm0 0c1.306 0 2.417.835 2.83 2M9 14a3.001 3.001 0 00-2.83 2M15 11h3m-3 4h2" /></svg>} title="Product Identification" />
              <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
                <FormField label="External Product ID">
                  <input name="externalProductId" defaultValue={ep?.externalProductId} placeholder="e.g., ASIN / EAN / ISBN" className={inputCls} />
                </FormField>
                <FormField label="Variation">
                  <input name="variation" defaultValue={ep?.variation} placeholder="e.g., Color: Blue, Size: M" className={inputCls} />
                </FormField>
                <FormField label="Model Number">
                  <input name="modelNumber" defaultValue={ep?.modelNumber} placeholder="e.g., WW80T6540TE" className={inputCls} />
                </FormField>
                <FormField label="Model Name">
                  <input name="modelName" defaultValue={ep?.modelName} placeholder="e.g., Series 6" className={inputCls} />
                </FormField>
                <FormField label="Item Type Name">
                  <input name="itemTypeName" defaultValue={ep?.itemTypeName} placeholder="e.g., Front Load Washing Machine" className={inputCls} />
                </FormField>
              </div>
            </div>

            {/* ── SECTION 4: Physical Attributes ── */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
              <SectionHeader icon={<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 8V4m0 0h4M4 4l5 5m11-1V4m0 0h-4m4 0l-5 5M4 16v4m0 0h4m-4 0l5-5m11 5l-5-5m5 5v-4m0 4h-4" /></svg>} title="Physical Attributes" />
              <div className="grid grid-cols-2 md:grid-cols-3 gap-5">
                <FormField label="Material">
                  <input name="material" defaultValue={ep?.material} placeholder="e.g., Stainless Steel, Plastic" className={inputCls} />
                </FormField>
                <FormField label="Color">
                  <input name="color" defaultValue={ep?.color} placeholder="e.g., Silver Gray, Pearl White" className={inputCls} />
                </FormField>
                <FormField label="Size">
                  <input name="size" defaultValue={ep?.size} placeholder="e.g., Standard, Large, XL" className={inputCls} />
                </FormField>
                <FormField label="Item Shape">
                  <input name="itemShape" defaultValue={ep?.itemShape} placeholder="e.g., Rectangular, Cylindrical" className={inputCls} />
                </FormField>
                <FormField label="Item Dimensions (L×W×H)" hint="e.g., 60 × 55 × 85 cm">
                  <input name="itemDimensions" defaultValue={ep?.itemDimensions} placeholder="60 × 55 × 85 cm" className={inputCls} />
                </FormField>
                <FormField label="Item Weight" hint="e.g., 65 kg, 2.5 lbs">
                  <input name="itemWeight" defaultValue={ep?.itemWeight} placeholder="e.g., 65 kg" className={inputCls} />
                </FormField>
                <FormField label="Capacity">
                  <input name="capacity" defaultValue={ep?.capacity} placeholder="e.g., 8, 350" className={inputCls} />
                </FormField>
                <FormField label="Capacity Unit">
                  <input name="capacityUnit" defaultValue={ep?.capacityUnit} placeholder="e.g., kg, Liters, ml" className={inputCls} />
                </FormField>
                <FormField label="Number of Items">
                  <input name="numberOfItems" type="number" min="1" defaultValue={ep?.numberOfItems} placeholder="e.g., 1" className={inputCls} />
                </FormField>
                <FormField label="Number of Pieces">
                  <input name="numberOfPieces" type="number" min="1" defaultValue={ep?.numberOfPieces} placeholder="e.g., 2" className={inputCls} />
                </FormField>
              </div>
            </div>

            {/* ── SECTION 5: Additional Details ── */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
              <SectionHeader icon={<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>} title="Additional Details" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <FormField label="Theme">
                  <input name="theme" defaultValue={ep?.theme} placeholder="e.g., Modern, Eco-Friendly" className={inputCls} />
                </FormField>
                <FormField label="Care Instructions">
                  <input name="careInstructions" defaultValue={ep?.careInstructions} placeholder="e.g., Wipe clean with damp cloth" className={inputCls} />
                </FormField>
                <FormField label="Special Features">
                  <textarea name="specialFeatures" rows={2} defaultValue={ep?.specialFeatures} placeholder="e.g., AI Wash, Steam Care, EcoBubble Technology" className={textAreaCls} />
                </FormField>
                <FormField label="Included Components">
                  <textarea name="includedComponents" rows={2} defaultValue={ep?.includedComponents} placeholder="e.g., 1 Washing Machine, 1 User Manual, Power Cord" className={textAreaCls} />
                </FormField>
              </div>
            </div>

            {/* ── SECTION 6: Manufacturer Info ── */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
              <SectionHeader icon={<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 21V5a2 2 0 00-2-2H7a2 2 0 00-2 2v16m14 0h2m-2 0h-5m-9 0H3m2 0h5M9 7h1m-1 4h1m4-4h1m-1 4h1m-5 10v-5a1 1 0 011-1h2a1 1 0 011 1v5m-4 0h4" /></svg>} title="Manufacturer Information" />
              <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                <FormField label="Manufacturer">
                  <input name="manufacturer" defaultValue={ep?.manufacturer} placeholder="e.g., Samsung India Electronics Pvt. Ltd." className={inputCls} />
                </FormField>
                <FormField label="Country of Origin">
                  <input name="countryOfOrigin" defaultValue={ep?.countryOfOrigin} placeholder="e.g., India, China, South Korea" className={inputCls} />
                </FormField>
                <div className="md:col-span-2">
                  <FormField label="Manufacturer Contact Info">
                    <textarea name="manufacturerContactInfo" rows={2} defaultValue={ep?.manufacturerContactInfo} placeholder="e.g., Samsung India, customer care: 1800-40-SAMSUNG, www.samsung.com/in" className={textAreaCls} />
                  </FormField>
                </div>
              </div>
            </div>

            {/* ── SECTION 7: Media & Offers ── */}
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
              <SectionHeader icon={<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>} title="Media & Offers" />

              {/* Gallery Upload */}
              <div className="mb-6">
                <p className="text-xs font-semibold text-slate-600 mb-2">Product Media (Images & Videos) <span className="text-red-500">*</span></p>
                <label className="flex flex-col items-center justify-center w-full h-36 border-2 border-dashed border-slate-300 rounded-2xl cursor-pointer hover:border-slate-400 hover:bg-slate-50 transition-colors">
                  <svg className="w-8 h-8 text-slate-400 mb-2" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                  <span className="text-sm font-medium text-slate-500">Click to upload images or videos</span>
                  <span className="text-xs text-slate-400 mt-1">PNG, JPG, WEBP, MP4, WEBM — Multiple allowed</span>
                  <input type="file" accept="image/*,video/*" multiple className="hidden" onChange={handleGalleryChange} />
                </label>

                {galleryItems.length > 0 && (
                  <div className="grid grid-cols-3 sm:grid-cols-4 md:grid-cols-6 gap-3 mt-4">
                    {galleryItems.map((item) => (
                      <div key={item.id} className={`relative group rounded-xl overflow-hidden border-2 transition-all ${coverId === item.id ? "border-slate-900 ring-2 ring-slate-900/20" : "border-slate-200"}`}>
                        {item.mediaType === "video" ? (
                           <div className="w-full aspect-square bg-slate-900 flex items-center justify-center relative">
                             <svg className="w-8 h-8 text-white/50" fill="currentColor" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>
                             <video src={item.src} className="absolute inset-0 w-full h-full object-contain opacity-30" muted />
                           </div>
                        ) : (
                          <img src={item.src} alt="Gallery" className="w-full aspect-square object-contain p-2" />
                        )}
                        <div className="absolute inset-0 bg-black/50 opacity-0 group-hover:opacity-100 transition-opacity flex flex-col items-center justify-center gap-1.5">
                          {item.mediaType === "image" && coverId !== item.id && (
                            <button type="button" onClick={() => setCoverId(item.id)} className="px-2 py-1 bg-white text-slate-900 text-[10px] font-bold rounded-lg">Set Cover</button>
                          )}
                          <button type="button" onClick={() => removeGalleryItem(item.id)} className="p-1.5 bg-red-500 text-white rounded-full">
                            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                          </button>
                        </div>
                        {coverId === item.id && (
                          <div className="absolute top-1 left-1 bg-slate-900 text-white text-[9px] px-1.5 py-0.5 rounded-full font-bold">Cover</div>
                        )}
                        {item.mediaType === "video" && (
                          <div className="absolute top-1 right-1 bg-amber-500 text-white text-[9px] px-1.5 py-0.5 rounded-full font-bold">Video</div>
                        )}
                      </div>
                    ))}
                  </div>
                )}
              </div>

              {/* Offers */}
              <div>
                <p className="text-xs font-semibold text-slate-600 mb-2">Available Offers</p>
                <div className="flex gap-2 mb-3">
                  <input
                    value={currentOffer}
                    onChange={(e) => setCurrentOffer(e.target.value)}
                    onKeyDown={(e) => e.key === "Enter" && (e.preventDefault(), addOffer())}
                    placeholder="e.g., 10% off on HDFC Bank Cards"
                    className={inputCls + " flex-1"}
                  />
                  <button type="button" onClick={addOffer} className="px-4 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-semibold hover:bg-slate-800 transition-colors">Add</button>
                </div>
                {offers.length > 0 && (
                  <div className="space-y-2">
                    {offers.map((offer, i) => (
                      <div key={i} className="flex items-center justify-between gap-2 p-3 bg-slate-50 border border-slate-200 rounded-xl group">
                        <div className="flex items-center gap-2">
                          <svg className="w-4 h-4 text-emerald-500 flex-shrink-0" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" /></svg>
                          <span className="text-sm text-slate-700">{offer}</span>
                        </div>
                        <button type="button" onClick={() => setOffers(offers.filter((_, j) => j !== i))} className="text-red-400 hover:text-red-600 transition-colors">
                          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* ── SECTION 8 (edit only): Status ── */}
            {view === "edit" && (
              <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
                <SectionHeader icon={<svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>} title="Product Status" />
                <label className="flex items-center gap-4 cursor-pointer p-4 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors">
                  <input type="checkbox" name="isActive" defaultChecked={ep?.isActive} className="w-5 h-5 rounded border-slate-300 text-slate-900 focus:ring-2 focus:ring-slate-900/20" />
                  <div>
                    <p className="text-sm font-semibold text-slate-800">Product Active</p>
                    <p className="text-xs text-slate-500">When enabled, customers can view and purchase this product</p>
                  </div>
                </label>
              </div>
            )}

            {/* ── Bottom Save Bar ── */}
            <div className="flex justify-end gap-3 pb-8">
              <button type="button" onClick={closeForm} disabled={isSubmitting} className="px-6 py-3 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50">
                Cancel
              </button>
              <button type="submit" form="product-full-form" disabled={isSubmitting} className="px-8 py-3 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors disabled:opacity-50 flex items-center gap-2">
                {isSubmitting ? (
                  <><svg className="w-4 h-4 animate-spin" fill="none" viewBox="0 0 24 24"><circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"/><path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"/></svg>Saving...</>
                ) : (
                  <>{view === "edit" ? "Update Product" : "Create Product"}</>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* ── New Category Modal ── */}
        {showNewCategory && (
          <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
            <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md">
              <h2 className="text-lg font-bold text-slate-900 mb-4">Create New Category</h2>
              <p className="text-sm text-slate-500 mb-4">This category will be available for all future products.</p>
              <input
                type="text"
                value={newCategoryName}
                onChange={(e) => setNewCategoryName(e.target.value)}
                placeholder="e.g., Appliances, Electronics"
                className={inputCls}
                autoFocus
                onKeyDown={(e) => {
                  if (e.key === "Enter" && newCategoryName.trim()) {
                    setCategoryListLocal((prev) => [...prev, newCategoryName.trim()]);
                    setShowNewCategory(false);
                    setNewCategoryName("");
                  }
                }}
              />
              <div className="flex gap-3 mt-5">
                <button onClick={() => { setShowNewCategory(false); setNewCategoryName(""); }} className="flex-1 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors">Cancel</button>
                <button
                  onClick={() => {
                    const n = newCategoryName.trim();
                    if (!n) return;
                    setCategoryListLocal((prev) => [...prev, n]);
                    // Update the visible select
                    const sel = document.querySelector('select[name="category"]') as HTMLSelectElement;
                    if (sel) {
                      const opt = document.createElement("option");
                      opt.value = n; opt.text = n; opt.selected = true;
                      sel.insertBefore(opt, sel.options[sel.options.length - 1]);
                    }
                    setShowNewCategory(false);
                    setNewCategoryName("");
                    setToast({ message: "Category created!", type: "success" });
                  }}
                  disabled={!newCategoryName.trim()}
                  className="flex-1 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors disabled:opacity-50"
                >
                  Create
                </button>
              </div>
            </div>
          </div>
        )}

        {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
      </div>
    );
  }

  // ══════════════════════════════════════════════════════════════════════════════
  // LIST VIEW
  // ══════════════════════════════════════════════════════════════════════════════
  return (
    <div className="max-w-7xl mx-auto p-3 sm:p-6">
      {/* Stats */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3 sm:gap-4 mb-4 sm:mb-6">
        {[
          { label: "Total Products", value: products.length, color: "text-slate-900" },
          { label: "Active", value: products.filter((p) => p.isActive).length, color: "text-emerald-600" },
          { label: "Inactive", value: products.filter((p) => !p.isActive).length, color: "text-red-600" },
          { label: "Categories", value: new Set(products.map((p) => p.category)).size, color: "text-slate-900" },
        ].map((s) => (
          <div key={s.label} className="bg-white rounded-xl border border-slate-100 p-3 sm:p-5 shadow-sm hover:shadow-md transition-all">
            <div className="text-xs sm:text-sm text-slate-500">{s.label}</div>
            <div className={`text-xl sm:text-2xl font-bold mt-1 sm:mt-2 ${s.color}`}>{s.value}</div>
          </div>
        ))}
      </div>

      {/* Filters + Search */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100">
        <div className="flex items-center gap-2 mb-4 flex-wrap">
          <div className="flex-1 min-w-[160px] relative">
            <svg className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="11" cy="11" r="8" /><path d="m21 21-4.35-4.35" /></svg>
            <input type="text" value={searchTerm} onChange={(e) => setSearchTerm(e.target.value)} placeholder="Search products..." className="w-full pl-10 pr-3 py-2.5 rounded-xl border border-slate-200 bg-slate-50 text-sm text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300" />
          </div>
          <select value={categoryFilter} onChange={(e) => setCategoryFilter(e.target.value)} className="px-3 sm:px-4 py-2.5 text-sm rounded-xl bg-slate-50 text-slate-700 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-300">
            <option>All</option>
            {categories.map((c) => <option key={c} value={c}>{c}</option>)}
          </select>
          <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value)} className="px-3 sm:px-4 py-2.5 text-sm rounded-xl bg-slate-50 text-slate-700 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-300">
            <option value="All">All Status</option>
            <option value="Active">Active</option>
            <option value="Inactive">Inactive</option>
          </select>
          <button onClick={openAdd} className="px-4 sm:px-6 py-2.5 rounded-xl bg-slate-900 text-white hover:bg-slate-800 transition-colors flex items-center gap-1.5 text-sm font-medium whitespace-nowrap">
            <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
            Add Product
          </button>
        </div>

        {/* Product Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4">
          {filtered.map((product) => (
            <div key={product._id} className="bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden hover:shadow-lg transition-all duration-300 group">
              <div className="relative aspect-[4/3] bg-white p-2 overflow-hidden border-b border-gray-100">
                <img src={resolveImage(product.image)} alt={product.name} className="w-full h-full object-contain" />
                <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity" />
                <span className={`absolute top-2 right-2 px-2 py-0.5 rounded-full text-xs font-medium ${product.isActive ? "bg-emerald-500 text-white" : "bg-red-500 text-white"}`}>
                  {product.isActive ? "Active" : "Inactive"}
                </span>
              </div>
              <div className="p-3">
                <h3 className="font-semibold text-gray-900 text-sm mb-1 line-clamp-2">{product.name}</h3>
                <span className="inline-block px-2 py-0.5 bg-gray-100 text-gray-600 text-xs rounded-md mb-2">{product.category}</span>
                {product.brandName && <p className="text-xs text-slate-500 mb-1">{product.brandName}</p>}
                <div className="flex items-center justify-between mb-3">
                  <div>
                    <span className="text-base font-bold text-gray-900">₹{product.price?.toLocaleString()}</span>
                    {product.mrp && product.mrp > product.price && (
                      <span className="text-xs text-gray-400 line-through ml-1.5">₹{product.mrp?.toLocaleString()}</span>
                    )}
                  </div>
                  <span className="text-xs text-gray-500">Qty: {product.stock}</span>
                </div>
                <div className="flex gap-2">
                  <button onClick={() => openEdit(product)} className="flex-1 bg-blue-50 hover:bg-blue-100 text-blue-600 py-1.5 px-2 rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-1">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                    Edit
                  </button>
                  <button onClick={() => setShowDeleteModal(product)} className="flex-1 bg-red-50 hover:bg-red-100 text-red-600 py-1.5 px-2 rounded-lg text-xs font-medium transition-colors flex items-center justify-center gap-1">
                    <svg className="w-3 h-3" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    Delete
                  </button>
                </div>
              </div>
            </div>
          ))}

          {filtered.length === 0 && (
            <div className="col-span-full text-center py-16">
              <svg className="w-14 h-14 text-slate-200 mx-auto mb-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}><path strokeLinecap="round" strokeLinejoin="round" d="M20 7l-8-4-8 4m16 0l-8 4m8-4v10l-8 4m0-10L4 7m8 4v10M4 7v10l8 4" /></svg>
              <p className="text-slate-500 font-medium">No products found</p>
              <p className="text-slate-400 text-sm mt-1">Try adjusting your filters or add a new product</p>
              <button onClick={openAdd} className="mt-4 px-5 py-2.5 bg-slate-900 text-white rounded-xl text-sm font-medium hover:bg-slate-800 transition-colors">Add First Product</button>
            </div>
          )}
        </div>
      </div>

      {/* Delete Modal */}
      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md">
            <div className="flex items-center gap-3 mb-5 pb-4 border-b border-slate-200">
              <div className="w-11 h-11 bg-red-100 rounded-full flex items-center justify-center flex-shrink-0">
                <svg className="w-5 h-5 text-red-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
              </div>
              <div>
                <h2 className="text-lg font-bold text-slate-900">Delete Product</h2>
                <p className="text-sm text-slate-500 truncate max-w-[260px]">{showDeleteModal.name}</p>
              </div>
            </div>
            <div className="bg-red-50 border border-red-200 rounded-xl p-4 mb-5">
              <p className="text-sm font-semibold text-red-800 mb-1">⚠️ This action cannot be undone</p>
              <p className="text-xs text-red-700">The product and all associated images will be permanently deleted.</p>
            </div>
            <div className="flex gap-3">
              <button onClick={() => setShowDeleteModal(null)} disabled={isSubmitting} className="flex-1 py-2.5 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50 transition-colors disabled:opacity-50">Cancel</button>
              <button onClick={() => handleDelete(showDeleteModal._id)} disabled={isSubmitting} className="flex-1 py-2.5 rounded-xl bg-red-600 text-white text-sm font-semibold hover:bg-red-700 transition-colors disabled:opacity-50">
                {isSubmitting ? "Deleting..." : "Delete"}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
