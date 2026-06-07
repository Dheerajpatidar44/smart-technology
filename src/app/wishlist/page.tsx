"use client";
import React from 'react';
import { useWishlist } from '@/contexts/WishlistContext';
import { useCart } from '@/contexts/CartContext';
import { useRouter } from 'next/navigation';
import Link from 'next/link';
import { Heart, ShoppingCart, Trash2, ArrowRight, ShoppingBag, Star } from 'lucide-react';

export default function WishlistPage() {
  const { wishlist, toggleWishlist } = useWishlist();
  const { addToCart } = useCart();
  const router = useRouter();
  const [freshWishlist, setFreshWishlist] = React.useState<any[]>([]);
  const [loading, setLoading] = React.useState(true);

  // Fetch the latest stock/price data for each item
  React.useEffect(() => {
    const refreshData = async () => {
      try {
        const response = await fetch(`${process.env.NEXT_PUBLIC_API_URL}/products`);
        const data = await response.json();
        
        if (data.products) {
          // Merge fresh data into the wishlist items
          const updated = wishlist.map(item => {
            const fresh = data.products.find((p: any) => p._id === item._id);
            return fresh ? { ...item, ...fresh } : item;
          });
          setFreshWishlist(updated);
        } else {
          setFreshWishlist(wishlist);
        }
      } catch (error) {
        console.error("Failed to refresh wishlist data:", error);
        setFreshWishlist(wishlist);
      } finally {
        setLoading(false);
      }
    };

    if (wishlist.length > 0) {
      refreshData();
    } else {
      setLoading(false);
    }
  }, [wishlist]);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-white">
        <div className="w-10 h-10 border-4 border-blue-900 border-t-transparent rounded-full animate-spin"></div>
      </div>
    );
  }

  if (wishlist.length === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 py-12 px-4 flex justify-center">
        <div className="max-w-4xl w-full text-center">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-12">
            <Heart className="w-20 h-20 text-slate-300 mx-auto mb-6" />
            <h2 className="text-3xl font-bold text-slate-900 mb-3">Your Wishlist is Empty</h2>
            <p className="text-slate-600 mb-8">Add some products to get started!</p>
            <button
              onClick={() => router.push('/products')}
              className="bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-8 py-4 rounded-xl font-semibold hover:shadow-lg transition-all"
            >
              Browse Products
            </button>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-white pb-20">
      {/* Header - Refined Like Product Header */}
      <div className="bg-white border-b border-gray-100 py-3 mb-2">
        <div className="max-w-7xl mx-auto px-6 text-center md:text-left">
          <h1 className="text-2xl md:text-3xl font-bold text-black tracking-tight flex flex-wrap items-center justify-center md:justify-start gap-4">
            My Wishlist <span className="text-[#161e80]">({wishlist.length})</span>
          </h1>
          <p className="text-gray-500 mt-2 font-xs">Keep track of all the items you love</p>
        </div>
      </div>

      {/* Grid - Strictly Matched to Product Catalog */}
      <div className="max-w-6xl mx-auto grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6 px-4">
        {freshWishlist.map((item) => {
          const originalPrice = Math.round(item.price / 0.8);
          const isOutOfStock = item.stock <= 0;

          return (
            <div 
              key={item._id}
              className="group relative bg-[#fdfdfd] rounded-2xl border border-gray-100 shadow-sm overflow-hidden flex flex-col h-full hover:shadow-md transition-shadow"
            >
              {/* Image Section - Full Bleed at top */}
              <div 
                className="relative aspect-[4/3] overflow-hidden cursor-pointer bg-white flex items-center justify-center p-0"
                onClick={() => router.push(`/products/${item._id}`)}
              >
                <img 
                  src={item.image.startsWith('http') ? item.image : `${(process.env.NEXT_PUBLIC_API_URL || '').replace(/\/api$/, '')}${item.image}`}
                  alt={item.name}
                  className="w-full h-full object-cover transition-transform duration-500 group-hover:scale-105"
                />
                
                {/* Wishlist Heart Overlay - Standard Placement */}
                <button 
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleWishlist(item);
                  }}
                  className="absolute top-2.5 right-2.5 w-8 h-8 bg-white/95 border border-gray-100 shadow-md rounded-full flex items-center justify-center transition-all hover:scale-110 active:scale-95 group/heart z-10"
                >
                  <Heart className="w-4 h-4 text-red-500 fill-red-500" />
                </button>
              </div>

              {/* Content Section - Strict Synchronization with Products Display */}
              <div className="p-4 flex flex-col flex-grow text-left">
                <h4 
                  className="text-[16px] font-bold text-black uppercase mb-1 line-clamp-1 tracking-tight cursor-pointer leading-tight"
                  onClick={() => router.push(`/products/${item._id}`)}
                >
                  {item.name}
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
                  <span className="text-xl text-black tracking-tight">₹{item.price.toLocaleString()}</span>
                  <span className="text-[13px] text-gray-400 line-through font-medium">₹{originalPrice.toLocaleString()}</span>
                  <span className="text-[12px] font-bold text-[#161e80]">20% off</span>
                </div>

                {/* Action Button - Primary Midnight Blue 'Add to Cart' */}
                <div className="mt-auto">
                  <button
                    disabled={(item.stock ?? 0) <= 0}
                    onClick={() => {
                      if ((item.stock ?? 0) <= 0) return;
                      addToCart({
                        _id: item._id,
                        name: item.name,
                        price: item.price,
                        image: item.image,
                        stock: item.stock
                      });
                      // Remove from wishlist after adding to cart
                      toggleWishlist(item);
                    }}
                    className={`w-full h-[40px] rounded-lg text-sm font-bold tracking-tight transition-all flex items-center justify-center gap-2 ${
                      (item.stock ?? 0) <= 0 
                      ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200' 
                      : 'bg-[#161e80] hover:bg-[#2b3fb8] text-white active:scale-95 shadow-sm hover:shadow-md'
                    }`}
                  >
                    {(item.stock ?? 0) <= 0 ? (
                      'Currently Unavailable'
                    ) : (
                      <>
                        <ShoppingCart size={16} /> Add to Cart
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
 
