"use client";
import { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import Link from "next/link";
import { useCart } from "@/contexts/CartContext";
import { useWishlist } from "@/contexts/WishlistContext";
import Toast from "@/components/Toast";
import { ShoppingCart, Heart, Star } from "lucide-react";

export default function Products() {
  const router = useRouter();
  const pathname = usePathname();
  const { addToCart } = useCart();
  const { toggleWishlist, isInWishlist } = useWishlist();
  const [products, setProducts] = useState<any[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [searchTerm, setSearchTerm] = useState<string>("");
  const [categoryFilter, setCategoryFilter] = useState<string>("All");
  const [priceFilter, setPriceFilter] = useState<string>("All");
  const [showFilters, setShowFilters] = useState<boolean>(false);
  const [isHomePage, setIsHomePage] = useState<boolean>(false);
  const [displayCount, setDisplayCount] = useState<number>(10);
  const [isLoadingMore, setIsLoadingMore] = useState<boolean>(false);
  const [toast, setToast] = useState<{ message: string, type: 'success' | 'error' } | null>(null);
  const [addingToCart, setAddingToCart] = useState<string | null>(null);

  const categories = Array.from(new Set(products.map(p => p.category).filter(Boolean)));

  const filteredProducts = products.filter(product => {
    const matchesSearch = searchTerm === "" ||
      product.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      product.category?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory = categoryFilter === "All" || product.category === categoryFilter;

    let matchesPrice = true;
    if (priceFilter === "0-5000") matchesPrice = product.price <= 5000;
    else if (priceFilter === "5000-10000") matchesPrice = product.price > 5000 && product.price <= 10000;
    else if (priceFilter === "10000-20000") matchesPrice = product.price > 10000 && product.price <= 20000;
    else if (priceFilter === "20000+") matchesPrice = product.price > 20000;

    return matchesSearch && matchesCategory && matchesPrice;
  });

  useEffect(() => {
    fetchProducts();
    const isHome = pathname === '/';
    setShowFilters(pathname === '/products');
    setIsHomePage(isHome);
  }, [pathname]);

  useEffect(() => {
    if (!isHomePage && pathname === '/products' && products.length > 0) {
      const filtered = products.filter(product => {
        const matchesSearch = searchTerm === "" ||
          product.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
          product.category?.toLowerCase().includes(searchTerm.toLowerCase());
        const matchesCategory = categoryFilter === "All" || product.category === categoryFilter;
        let matchesPrice = true;
        if (priceFilter === "0-5000") matchesPrice = product.price <= 5000;
        else if (priceFilter === "5000-10000") matchesPrice = product.price > 5000 && product.price <= 10000;
        else if (priceFilter === "10000-20000") matchesPrice = product.price > 10000 && product.price <= 20000;
        else if (priceFilter === "20000+") matchesPrice = product.price > 20000;
        return matchesSearch && matchesCategory && matchesPrice;
      });
      const handleScroll = () => {
        if (window.innerHeight + window.scrollY >= document.body.offsetHeight - 500 && !isLoadingMore && displayCount < filtered.length) {
          setIsLoadingMore(true);
          setTimeout(() => {
            setDisplayCount(prev => prev + 10);
            setIsLoadingMore(false);
          }, 500);
        }
      };
      window.addEventListener('scroll', handleScroll);
      return () => window.removeEventListener('scroll', handleScroll);
    }
  }, [isHomePage, pathname, isLoadingMore, displayCount, products, searchTerm, categoryFilter, priceFilter]);

  const fetchProducts = async () => {
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/products/active`);
      const data = await res.json();
      setProducts(data.products || []);
    } catch (error) {
      console.error("Error fetching products:", error);
      setProducts([]);
    } finally {
      setLoading(false);
    }
  };



  if (loading) {
    return (
      <section className="w-full text-black pt-8 pb-32 md:pb-16 bg-white">
        <div className="text-center mb-10">
          <div className="w-48 h-10 bg-gray-200 rounded mx-auto mb-3 animate-pulse"></div>
          <div className="w-96 h-6 bg-gray-100 rounded mx-auto animate-pulse"></div>
        </div>
        {showFilters && (
          <div className="max-w-6xl mx-auto mb-8 px-4">
            <div className="flex flex-col sm:flex-row gap-4">
              <div className="flex-1 h-12 bg-gray-200 rounded-xl animate-pulse"></div>
              <div className="w-full sm:w-48 h-12 bg-gray-200 rounded-xl animate-pulse"></div>
              <div className="w-full sm:w-48 h-12 bg-gray-200 rounded-xl animate-pulse"></div>
            </div>
          </div>
        )}
        <div className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 px-4">
          {[...Array(4)].map((_, i) => (
            <div key={i} className="bg-white rounded-xl border border-gray-200 shadow-sm p-4 animate-pulse">
              <div className="w-16 h-5 bg-gray-200 rounded-full mb-3"></div>
              <div className="w-full h-36 bg-gray-200 rounded-lg mb-3"></div>
              <div className="w-3/4 h-5 bg-gray-200 rounded mb-2"></div>
              <div className="w-1/2 h-4 bg-gray-100 rounded mb-3"></div>
              <div className="w-full h-16 bg-gray-100 rounded-lg mb-3"></div>
              <div className="w-full h-10 bg-gray-200 rounded-lg"></div>
            </div>
          ))}
        </div>
      </section>
    );
  }

  return (
    <section id="products" className="w-full text-black pt-8 pb-32 md:pb-16 bg-white">
      {/* Heading */}
      <div className="text-center mb-10">
        <h2 className="text-4xl font-bold">Our Products</h2>
        <p className="text-lg text-gray-600 mt-2">
          Quality products for all your needs
        </p>
      </div>

      {/* Search and Filter - Only show on /products page */}
      {showFilters && (
        <div className="max-w-6xl mx-auto mb-8 px-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="flex-1 relative">
              <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-gray-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="11" cy="11" r="8" />
                <path d="m21 21-4.35-4.35" />
              </svg>
              <input
                type="text"
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                placeholder="Search products by name or category..."
                className="w-full pl-12 pr-4 py-3 rounded-xl border border-gray-300 bg-white text-gray-900 placeholder-gray-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
              />
            </div>
            <select
              value={categoryFilter}
              onChange={(e) => setCategoryFilter(e.target.value)}
              className="px-6 py-3 rounded-xl border border-gray-300 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="All">All Categories</option>
              {categories.map(cat => <option key={cat} value={cat}>{cat}</option>)}
            </select>
            <select
              value={priceFilter}
              onChange={(e) => setPriceFilter(e.target.value)}
              className="px-6 py-3 rounded-xl border border-gray-300 bg-white text-gray-900 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent"
            >
              <option value="All">All Prices</option>
              <option value="0-5000">Under ₹5,000</option>
              <option value="5000-10000">₹5,000 - ₹10,000</option>
              <option value="10000-20000">₹10,000 - ₹20,000</option>
              <option value="20000+">Above ₹20,000</option>
            </select>
          </div>
        </div>
      )}

      {filteredProducts.length === 0 ? (
        <div className="text-center py-16">
          <div className="text-6xl mb-4">📦</div>
          <h3 className="text-2xl font-semibold text-gray-700 mb-2">No Products Found</h3>
          <p className="text-gray-500">{searchTerm || categoryFilter !== "All" || priceFilter !== "All" ? 'Try adjusting your filters' : 'Please check back later for our products.'}</p>
        </div>
      ) : (
        <div className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 px-4">
          {filteredProducts.slice(0, isHomePage ? 4 : displayCount).map((item: any, index: number) => {
            const currentPrice = item.price ?? item.serviceCharges ?? 0;
            const originalPrice = Math.round(currentPrice / 0.8);
            const isWishlisted = isInWishlist(item._id);

            return (
              <div
                key={item._id ?? item.id ?? index}
                className="group relative bg-[#fdfdfd] rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col h-full hover:shadow-md transition-shadow"
              >
                {/* Image Section - Full Bleed at top */}
                <div
                  className="relative aspect-[4/3] overflow-hidden cursor-pointer bg-white flex items-center justify-center p-4"
                  onClick={() => router.push(`/products/${item._id}`)}
                >
                  <img
                    src={item.image ? (item.image.startsWith('http') ? item.image : `${(process.env.NEXT_PUBLIC_API_URL || '').replace(/\/api$/, '')}${item.image}`) : '/placeholder.jpg'}
                    alt={item.name || item.title}
                    className="w-full h-full object-contain transition-transform duration-500 group-hover:scale-105"
                  />

                  {/* Wishlist Heart Overlay - Rounded White Circle with Green Heart */}
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      const token = localStorage.getItem('token');
                      if (!token) {
                        router.push(`/user-login?redirect=${window.location.pathname}`);
                        return;
                      }
                      toggleWishlist(item);
                      setToast({ message: isWishlisted ? 'Removed from wishlist' : 'Added to wishlist!', type: 'success' });
                    }}
                    className="absolute top-2.5 right-2.5 w-8 h-8 bg-white/95 border border-gray-100 shadow-md rounded-full flex items-center justify-center transition-all hover:scale-110 active:scale-95 group/heart z-10"
                  >
                    <Heart
                      className={`w-4 h-4 transition-colors ${isWishlisted ? 'text-red-500 fill-red-500' : 'text-black'}`}
                    />
                  </button>
                </div>

                {/* Content Section - Compact and strictly matched */}
                <div className="p-4 flex flex-col flex-grow text-left">
                  <h4
                    className="text-[16px] font-bold text-black uppercase mb-1 line-clamp-1 tracking-tight cursor-pointer leading-tight"
                    onClick={() => router.push(`/products/${item._id}`)}
                  >
                    {item.name || item.title}
                  </h4>

                  <p className="text-[12px] font-medium text-black mb-2">
                    {item.category === 'Seeds' ? '4 kg' : (item.category || '500g')}
                  </p>

                  {/* Rating Badge - Strict Match */}
                  <div className="flex items-center gap-2 mb-3">
                    <div className="flex items-center gap-1 bg-blue-900 text-white px-1.5 py-0.5 rounded text-[10px] font-bold">
                      <span>4.4</span>
                      <Star size={9} fill="white" />
                    </div>
                    <span className="text-[10px] font-medium text-gray-400">
                      (1,234 Ratings)
                    </span>
                  </div>

                  {/* Price Section - Strict Spacing */}
                  <div className="flex items-center gap-2 mb-4">
                    <span className="text-xl  text-black tracking-tight">
                      ₹{currentPrice.toLocaleString()}
                    </span>
                    {(item.mrp && item.mrp > currentPrice) && (
                      <>
                        <span className="text-[13px] text-gray-400 line-through font-medium">
                          ₹{item.mrp.toLocaleString()}
                        </span>
                        <span className="text-[12px] font-bold text-[#161e80]">
                          {item.discountPercent}% off
                        </span>
                      </>
                    )}
                    {(!item.mrp && currentPrice > 0) && (
                      <>
                        <span className="text-[13px] text-gray-400 line-through font-medium">
                          ₹{Math.round(currentPrice / 0.8).toLocaleString()}
                        </span>
                        <span className="text-[12px] font-bold text-[#161e80]">
                          20% off
                        </span>
                      </>
                    )}
                  </div>

                  {/* Action Button - Midnight Blue Add to Cart */}
                  <div className="mt-auto">
                    <button
                      onClick={() => {
                        const token = localStorage.getItem('token');
                        if (!token) {
                          router.push(`/user-login?redirect=${window.location.pathname}`);
                          return;
                        }
                        const productId = item._id ?? '';
                        setAddingToCart(productId);
                        addToCart({
                          _id: productId,
                          name: item.name || item.title,
                          price: currentPrice,
                          mrp: item.mrp,
                          discountPercent: item.discountPercent,
                          image: item.image,
                          stock: item.stock
                        });
                        setTimeout(() => {
                          setAddingToCart(null);
                          setToast({ message: "Added to cart successfully!", type: "success" });
                        }, 600);
                      }}
                      disabled={(item.stock ?? 0) === 0 || addingToCart === (item._id ?? '')}
                      className="w-full bg-[#161e80] hover:bg-[#2b3fb8] text-white h-[40px] rounded-lg text-sm font-bold tracking-tight transition-all active:scale-95 disabled:opacity-50 flex items-center justify-center gap-2"
                    >
                      {addingToCart === (item._id ?? '') ? (
                        <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      ) : (
                        <>
                          <ShoppingCart size={16} />
                          Add to Cart
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Loading More Indicator */}
      {!isHomePage && isLoadingMore && displayCount < filteredProducts.length && (
        <div className="text-center mt-8">
          <div className="inline-block w-8 h-8 border-4 border-blue-600 border-t-transparent rounded-full animate-spin"></div>
        </div>
      )}

      {/* View All Button - Only on home page */}
      {isHomePage && filteredProducts.length > 8 && (
        <div className="text-center mt-8">
          <Link href="/products">
            <button className="px-8 py-3 bg-gradient-to-r from-[#0C1B33] to-[#1d2d50] text-white rounded-xl font-semibold hover:shadow-lg transition-all">
              View All Products
            </button>
          </Link>
        </div>
      )}

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </section>
  );
}


