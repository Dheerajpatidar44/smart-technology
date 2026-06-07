"use client";
import { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import { useCart } from "@/contexts/CartContext";
import { useWishlist } from "@/contexts/WishlistContext";
import Toast from "@/components/Toast";
import {
  ShoppingCart,
  Heart,
  Star,
  Tag,
  Zap,
  ChevronRight,
  ChevronDown,
  ArrowLeft,
  Truck,
  ShieldCheck,
  RotateCcw,
  Info,
  Play
} from "lucide-react";
import Link from "next/link";

const fallbackImage = "/placeholder.jpg";

const resolveImage = (img?: string) => {
  if (!img) return "";
  const base = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/api$/, "");
  return img.startsWith("http") ? img : `${base}${img}`;
};

const tokenize = (value = "") =>
  value
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2);

// ─── Sub-components ───────────────────────────────────────────────────────────

function SpecRow({ label, value }: { label: string; value?: string | number }) {
  if (value === undefined || value === null || value === "") return null;
  return (
    <div className="flex py-2.5 border-b border-gray-100 last:border-0 hover:bg-gray-50 transition-colors px-2">
      <span className="text-gray-500 text-[13px] w-1/2 flex-shrink-0 font-medium">{label}</span>
      <span className="text-gray-900 text-[13px] font-medium pr-2">{value}</span>
    </div>
  );
}

function SpecSection({ title, children, defaultOpen = false }: { title: string; children: React.ReactNode; defaultOpen?: boolean }) {
  const [isOpen, setIsOpen] = useState(defaultOpen);
  const hasVisibleChildren = React.Children.toArray(children).some(child => child !== null);
  if (!hasVisibleChildren) return null;

  return (
    <div className="border-b border-gray-200 last:border-b-0 overflow-hidden">
      <button
        onClick={() => setIsOpen(!isOpen)}
        className="w-full flex items-center justify-between py-3.5 group hover:bg-gray-50 transition-colors px-1 text-left"
      >
        <div className="flex items-center gap-3">
          <h3 className="text-gray-950 font-semibold text-xl tracking-tight">{title}</h3>
        </div>
        <div className={`transition-transform duration-300 ${isOpen ? 'rotate-180' : ''}`}>
          <ChevronDown size={22} className="text-black" />
        </div>
      </button>

      <div className={`grid transition-all duration-[350ms] ease-in-out ${isOpen ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0 overflow-hidden'}`}>
        <div className="overflow-hidden">
          <div className="pb-3 pt-0 border-t border-gray-50">
            {children}
          </div>
        </div>
      </div>
    </div>
  );
}

import React from "react";

export default function ProductDetails() {
  const { id } = useParams();
  const router = useRouter();
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();

  const [product, setProduct] = useState<any>(null);
  const [similarProducts, setSimilarProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [selectedImage, setSelectedImage] = useState<string>("");
  const [toast, setToast] = useState<{ message: string, type: 'success' | 'error' } | null>(null);
  const [addingToCart, setAddingToCart] = useState(false);

  useEffect(() => {
    const fetchProductDetails = async () => {
      try {
        setLoading(true);
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/products/${id}`);
        if (!res.ok) throw new Error("Product not found");
        const data = await res.json();

        setProduct(data);
        const imagesArr = [data.image, ...(Array.isArray(data.images) ? data.images : [])].filter(Boolean);
        const initialMedia = imagesArr?.[0] ? resolveImage(imagesArr[0]) : (data.video ? resolveImage(data.video) : fallbackImage);
        setSelectedImage(initialMedia);

        // Fetch for Similarity
        const listRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/products/active`);
        if (listRes.ok) {
          const listData = await listRes.json();
          const items = Array.isArray(listData.products) ? listData.products : listData;

          if (Array.isArray(items)) {
            const currentNameTokens = new Set(tokenize(data.name));
            const currentPrice = Number(data.price) || 0;

            const ranked = items
              .filter((item: any) => item?._id !== data?._id)
              .map((item: any) => {
                const itemTokens = tokenize(item.name);
                const commonTokenCount = itemTokens.filter((token) =>
                  currentNameTokens.has(token)
                ).length;
                const priceGap = Math.abs((Number(item.price) || 0) - currentPrice);
                return { ...item, _score: commonTokenCount * 10 - priceGap / 100 };
              })
              .sort((a, b) => b._score - a._score)
              .slice(0, 4);

            setSimilarProducts(ranked);
          }
        }
      } catch (err: any) {
        setError(err.message || "Unable to load product details.");
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchProductDetails();
  }, [id]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="w-10 h-10 border-4 border-slate-900 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (error || !product) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-white p-6">
        <h1 className="text-xl font-semibold text-gray-800 mb-4">{error || "Product not found"}</h1>
        <button
          onClick={() => router.push('/products')}
          className="flex items-center gap-2 text-slate-800 font-medium hover:underline"
        >
          <ArrowLeft size={18} /> Back to products
        </button>
      </div>
    );
  }

  const currentPrice = product.price ?? 0;
  const isWishlisted = isInWishlist(product._id);

  const handleAddToCart = async () => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push(`/user-login?redirect=${window.location.pathname}`);
      return;
    }
    setAddingToCart(true);
    addToCart({
      _id: product._id,
      name: product.name,
      price: currentPrice,
      mrp: product.mrp,
      discountPercent: product.discountPercent,
      image: product.image,
      stock: product.stock
    });
    await new Promise(resolve => setTimeout(resolve, 600));
    setAddingToCart(false);
    setToast({ message: "Added to cart successfully!", type: "success" });
  };

  const handleBuyNow = () => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push(`/user-login?redirect=${window.location.pathname}`);
      return;
    }
    router.push(`/buy?product=${encodeURIComponent(product.name)}&price=${encodeURIComponent(currentPrice)}&productId=${encodeURIComponent(product._id)}`);
  };

  // Helper to check if string has content
  const has = (val: any) => !!(val && String(val).trim() !== "");

  return (
    <div className="min-h-screen bg-slate-50 py-4 sm:py-8 font-sans">
      <div className="max-w-[1400px] mx-auto px-4 sm:px-6">

        {/* ── Breadcrumb ── */}
        <nav className="text-xs text-gray-400 mb-6 flex items-center flex-wrap gap-1">
          <Link href="/" className="hover:text-slate-900 transition-colors">Home</Link>
          <ChevronRight size={12} />
          <Link href="/products" className="hover:text-slate-900 transition-colors">Products</Link>
          <ChevronRight size={12} />
          <span className="text-slate-900 font-medium truncate max-w-[200px]">{product.name}</span>
        </nav>

        {/* ── Main Product Grid ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start mb-12">

          {/* Column 1: Gallery */}
          <div className="lg:col-span-5 space-y-4 sticky top-6">
            <div className="bg-white rounded-2xl p-6 shadow-sm border border-gray-100 flex items-center justify-center relative aspect-square overflow-hidden group">
              {selectedImage.includes('/video/') || selectedImage.includes('.mp4') || selectedImage.includes('.webm') ? (
                <video 
                  src={selectedImage} 
                  controls 
                  autoPlay
                  muted
                  className="w-full h-full object-contain z-0"
                />
              ) : (
                <img
                  src={selectedImage}
                  alt={product.name}
                  className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105"
                />
              )}
              {/* Wishlist Button Overlay */}
              <button
                onClick={() => {
                  const token = localStorage.getItem('token');
                  if (!token) { router.push(`/user-login?redirect=${window.location.pathname}`); return; }
                  toggleWishlist(product);
                }}
                className="absolute top-4 right-4 p-3 bg-white/80 backdrop-blur-md rounded-full shadow-lg border border-gray-100 text-slate-800 hover:scale-110 transition duration-300 z-10"
              >
                <Heart className={`w-5 h-5 ${isInWishlist(product._id) ? 'text-red-500 fill-red-500' : 'text-gray-300'}`} />
              </button>
            </div>

            {/* Thumbnails */}
            <div className="flex gap-3 overflow-x-auto py-2 no-scrollbar justify-center">
              {[product.image, ...(Array.isArray(product.images) ? product.images : []), product.video]
                .filter((img, i, arr) => img && arr.indexOf(img) === i)
                .map((img, idx) => {
                  const url = resolveImage(img);
                  const isVideo = img === product.video || url.includes('/video/') || url.includes('.mp4');
                  return (
                    <button
                      key={idx}
                      onClick={() => setSelectedImage(url)}
                      className={`h-20 w-20 flex-shrink-0 rounded-xl border-2 transition-all p-1 bg-white relative ${selectedImage === url ? "border-slate-900 ring-4 ring-slate-100" : "border-gray-200 hover:border-gray-300"}`}
                    >
                      {isVideo ? (
                        <div className="w-full h-full bg-slate-900 flex items-center justify-center relative rounded-lg overflow-hidden">
                           <Play size={20} className="text-white z-10 drop-shadow-lg" fill="currentColor" />
                           <video src={url} className="absolute inset-0 w-full h-full object-cover opacity-60" />
                        </div>
                      ) : (
                        <img src={url} alt="" className="h-full w-full object-contain" />
                      )}
                    </button>
                  );
                })}
            </div>
          </div>

          {/* Column 2: Main Info */}
          <div className="lg:col-span-4 space-y-6">
            <div>
              <div className="flex items-center gap-2 mb-3">
                {product.brandName && (
                  <span className="text-xs font-semibold text-slate-500 px-2 py-1 bg-slate-100 rounded-md">
                    {product.brandName}
                  </span>
                )}
                <span className="text-xs font-medium text-blue-600 bg-blue-50 px-2 py-1 rounded-md">
                  {product.category}
                </span>
              </div>
              <h1 className="text-2xl sm:text-xl text-slate-900 leading-tight mb-2">
                {product.name}
              </h1>
              <div className="flex items-center gap-4">
                <div className="flex items-center bg-emerald-100 text-emerald-800 text-xs font-bold px-2 py-1 rounded gap-1">
                  4.8 <Star size={12} fill="currentColor" />
                </div>
                <span className="text-slate-500 text-sm font-medium">Ratings & reviews verified</span>
              </div>
            </div>

            <div className="pt-4 border-t border-slate-200">
              <div className="flex items-baseline gap-3 mb-1">
                <span className="text-2xl text-slate-900">₹{Number(currentPrice).toLocaleString('en-IN')}</span>
                {product.mrp && product.mrp > currentPrice && (
                  <span className="text-slate-400 line-through text-sm">₹{Number(product.mrp).toLocaleString('en-IN')}</span>
                )}
                {product.discountPercent > 0 && (
                  <span className="text-emerald-600 text-lg">{product.discountPercent}% off</span>
                )}
              </div>
              <p className="text-xs text-slate-400">Inclusive of all taxes</p>
            </div>

            {/* Offers List */}
            {product.offers && product.offers.length > 0 && (
              <div className="space-y-3 bg-white rounded-2xl p-5 border border-slate-100 shadow-sm">
                <h3 className="font-medium text-slate-900 text-sm flex items-center gap-2">
                  <Tag size={16} className="text-blue-500" />
                  Available offers
                </h3>
                <div className="space-y-3">
                  {product.offers.map((offer: string, idx: number) => (
                    <div key={idx} className="flex items-start gap-3 text-sm text-slate-600 leading-snug">
                      <span className="text-emerald-500 font-bold">•</span>
                      <span>{offer}</span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Key Features / Summary (Quick specs) */}
            <div className="grid grid-cols-2 gap-4">
              {has(product.material) && (
                <div className="flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-100">
                  <Info size={16} className="text-slate-400" />
                  <div>
                    <p className="text-[12px] text-slate-400 font-semibold">Material</p>
                    <p className="text-xs font-semibold text-slate-800">{product.material}</p>
                  </div>
                </div>
              )}
              {has(product.color) && (
                <div className="flex items-center gap-3 p-3 bg-white rounded-xl border border-slate-100">
                  <Info size={16} className="text-slate-400" />
                  <div>
                    <p className="text-[12px] text-slate-400 font-semibold">Color</p>
                    <p className="text-xs font-semibold text-slate-800">{product.color}</p>
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Column 3: Buy Box */}
          <div className="lg:col-span-3 sticky top-6">
            <div className="bg-white rounded-3xl p-6 shadow-xl border border-slate-100 space-y-6">

              <div className="space-y-1">
                <span className="text-2xl text-slate-900">₹{Number(currentPrice).toLocaleString('en-IN')}</span>
                <div className="flex items-center gap-2">
                  {product.stock > 0 ? (
                    <span className="flex items-center gap-1.5 text-emerald-600 text-sm">
                      <div className="w-2 h-2 rounded-full bg-emerald-500"></div>
                      In Stock
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5 text-red-500 text-sm">
                      <div className="w-2 h-2 rounded-full bg-red-500"></div>
                      Currently unavailable
                    </span>
                  )}
                </div>
              </div>

              <div className="space-y-3 pt-4 border-t border-slate-50">
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <Truck size={16} className="text-slate-400" />
                  <span>Fast delivery — Order within 12 hrs</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <ShieldCheck size={16} className="text-slate-400" />
                  <span>Quality check verified original product</span>
                </div>
                <div className="flex items-center gap-3 text-xs text-slate-500">
                  <RotateCcw size={16} className="text-slate-400" />
                  <span>Easy 7-day return policy available</span>
                </div>
              </div>

              <div className="space-y-3 pt-2">
                <button
                  className="w-full h-10 bg-[#fed813] text-slate-900 rounded-full text-base flex items-center justify-center gap-2 hover:bg-[#ffce12] transition-all disabled:opacity-40"
                  onClick={handleAddToCart}
                  disabled={product.stock === 0 || addingToCart}
                >
                  {addingToCart ? <div className="w-5 h-5 border-2 border-slate-900 border-t-transparent rounded-full animate-spin"></div> : <><ShoppingCart size={20} /> Add to cart</>}
                </button>
                <button
                  className="w-full h-10 bg-[#ffa41d] text-black rounded-full text-base flex items-center justify-center gap-2 hover:bg-[#ff8500] shadow-lg shadow-slate-200 transition-all disabled:opacity-40"
                  onClick={handleBuyNow}
                  disabled={product.stock === 0}
                >
                  <Zap size={15} fill="black" /> Buy now
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* ── Tabs / Info Sections ── */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 pt-8 border-t border-slate-200">

          {/* Left Side: Technical Info */}
          <div className="lg:col-span-12">
            <h2 className="text-2xl font-bold text-slate-900 mb-8">Product Information</h2>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-x-12 gap-y-2 mb-10">
              <div className="space-y-2">
                <SpecSection title="General Specifications">
                  <SpecRow label="Brand name" value={product.brandName} />
                  <SpecRow label="Model number" value={product.modelNumber} />
                  <SpecRow label="Model name" value={product.modelName} />
                  <SpecRow label="Product type" value={product.productType} />
                  <SpecRow label="Item type name" value={product.itemTypeName} />
                </SpecSection>

                <SpecSection title="Design & Material">
                  <SpecRow label="Material" value={product.material} />
                  <SpecRow label="Color" value={product.color} />
                  <SpecRow label="Size" value={product.size} />
                  <SpecRow label="Shape" value={product.itemShape} />
                  <SpecRow label="Theme" value={product.theme} />
                </SpecSection>
              </div>

              <div className="space-y-2">
                <SpecSection title="Specifications & Features">
                  <SpecRow label="Item dimensions" value={product.itemDimensions} />
                  <SpecRow label="Item weight" value={product.itemWeight} />
                  <SpecRow label="Capacity" value={product.capacity ? `${product.capacity} ${product.capacityUnit || ''}` : undefined} />
                  <SpecRow label="Included components" value={product.includedComponents} />
                  <SpecRow label="Special features" value={product.specialFeatures} />
                </SpecSection>

                <SpecSection title="Other Information">
                  <SpecRow label="Number of items" value={product.numberOfItems} />
                  <SpecRow label="Number of pieces" value={product.numberOfPieces} />
                  <SpecRow label="Care instructions" value={product.careInstructions} />
                  <SpecRow label="Manufacturer" value={product.manufacturer} />
                  <SpecRow label="Country of origin" value={product.countryOfOrigin} />
                </SpecSection>
              </div>
            </div>

            {/* Detailed Description */}
            <div className="mt-10 mb-12">
               <h3 className="text-xl font-bold text-slate-900 mb-4">Description</h3>
               <p className="text-slate-600 leading-relaxed text-base whitespace-pre-line px-1">
                  {product.description || "No description available for this product."}
               </p>
            </div>
          </div>

          {/* Right Side: Trust signals or small ads? Leaving empty or for later */}
          <div className="lg:col-span-4 space-y-8">
            {/* Optional Sidebar info */}
          </div>
        </div>

        {/* Similar Products */}
        {similarProducts.length > 0 && (
          <div className="mt-20">
            <h2 className="text-2xl font-bold text-slate-900 mb-8">Related products</h2>
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6">
              {similarProducts.map((item) => {
                const itemPrice = item.price ?? 0;
                return (
                  <Link 
                    key={item._id}
                    href={`/products/${item._id}`}
                    className="group bg-white rounded-2xl border border-slate-100 p-4 hover:shadow-xl hover:shadow-slate-200/50 transition-all duration-300 flex flex-col"
                  >
                    <div className="aspect-square rounded-xl overflow-hidden mb-4 bg-white border border-slate-100 relative p-4">
                      <img 
                        src={resolveImage(item.image)} 
                        alt={item.name} 
                        className="w-full h-full object-contain group-hover:scale-110 transition-transform duration-500" 
                      />
                    </div>
                    <h3 className="text-sm font-bold text-slate-900 line-clamp-2 mb-2 group-hover:text-blue-600 transition-colors">
                      {item.name}
                    </h3>
                    <div className="mt-auto pt-2">
                      <span className="text-lg font-bold text-slate-900">₹{Number(itemPrice).toLocaleString("en-IN")}</span>
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        )}
      </div>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
