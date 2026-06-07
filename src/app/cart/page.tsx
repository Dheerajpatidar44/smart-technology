"use client";
import { useCart } from "@/contexts/CartContext";
import { useRouter } from "next/navigation";
import { Trash2, Plus, Minus, ShoppingCart, ArrowRight } from "lucide-react";
import Image from "next/image";
import { useState, useEffect } from "react";

export default function CartPage() {
  const { cart, removeFromCart, updateQuantity, cartTotal, cartCount } = useCart();
  const router = useRouter();
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);
  const [isLoggedIn, setIsLoggedIn] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem('token');
    if (!token) {
      router.push('/user-login?redirect=/cart');
    } else {
      setIsLoggedIn(true);
    }
  }, [router]);

  if (!isLoggedIn) {
    return null;
  }

  if (cartCount === 0) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 py-12 px-4">
        <div className="max-w-4xl mx-auto text-center">
          <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-12">
            <ShoppingCart className="w-20 h-20 text-slate-300 mx-auto mb-6" />
            <h2 className="text-3xl font-bold text-slate-900 mb-3">Your Cart is Empty</h2>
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
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 py-12 px-4">
      <div className="max-w-6xl mx-auto">
        <h1 className="text-3xl font-semibold text-slate-900 mb-8">Shopping Cart ({cartCount} items)</h1>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
          <div className="lg:col-span-2 space-y-4">
            {cart.map((item) => (
              <div key={item._id} className="bg-white rounded-xl shadow-md border border-slate-200 p-4 flex gap-4">
                <div className="w-24 h-24 bg-slate-100 rounded-lg overflow-hidden flex-shrink-0">
                  <img
                    src={item.image ? (item.image.startsWith('http') ? item.image : `${(process.env.NEXT_PUBLIC_API_URL || '').replace(/\/api$/, '')}${item.image}`) : '/placeholder.jpg'}
                    alt={item.name}
                    className="w-full h-full object-contain"
                  />
                </div>

                <div className="flex-1">
                  <h3 className="text-slate-900 mb-2">{item.name}</h3>
                  <div className="mb-4 flex items-baseline gap-2 flex-wrap">
                    <span className="text-xl font-semibold text-gray-900">₹{Number(item.price * item.quantity).toLocaleString('en-IN')}</span>
                    {(item.mrp && item.mrp > item.price) && (
                      <>
                        <span className="text-gray-400 line-through text-sm">₹{Number(item.mrp * item.quantity).toLocaleString('en-IN')}</span>
                        <span className="text-[#161e80] font-semibold text-sm">{item.discountPercent}% off</span>
                      </>
                    )}
                    {(!item.mrp && item.price > 0) && (
                      <>
                        <span className="text-gray-400 line-through text-sm">₹{Math.round((item.price * item.quantity) / 0.8).toLocaleString('en-IN')}</span>
                        <span className="text-[#161e80] font-semibold text-sm">20% off</span>
                      </>
                    )}
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      onClick={() => updateQuantity(item._id, item.quantity - 1)}
                      className="w-8 h-8 rounded-lg bg-slate-200 hover:bg-slate-300 flex items-center justify-center text-slate-700"
                    >
                      <Minus className="w-4 h-4" />
                    </button>
                    <span className="w-12 text-center font-bold text-slate-900">{item.quantity}</span>
                    <button
                      onClick={() => updateQuantity(item._id, item.quantity + 1)}
                      disabled={item.quantity >= item.stock}
                      className="w-8 h-8 rounded-lg bg-slate-200 hover:bg-slate-300 flex items-center justify-center text-slate-700 disabled:opacity-50"
                    >
                      <Plus className="w-4 h-4" />
                    </button>
                    <span className="text-sm text-slate-600 ml-2">Max: {item.stock}</span>
                  </div>
                </div>

                <div className="flex flex-col items-end justify-between">
                  <button
                    onClick={() => setDeleteConfirm(item._id)}
                    className="text-red-600 hover:bg-red-50 p-2 rounded-lg transition-colors"
                  >
                    <Trash2 className="w-5 h-5" />
                  </button>
                </div>
              </div>
            ))}
          </div>

          <div className="lg:col-span-1">
            <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-6 sticky top-6">
              <h3 className="text-xl font-bold text-slate-900 mb-6">Order Summary</h3>

              <div className="space-y-3 mb-6">
                <div className="flex justify-between text-slate-600">
                  <span>Subtotal ({cartCount} items)</span>
                  <span className="font-semibold">₹{cartTotal}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Delivery</span>
                  <span className="font-semibold text-emerald-600">FREE</span>
                </div>
              </div>

              <div className="border-t border-slate-200 pt-4 mb-6">
                <div className="flex justify-between items-center">
                  <span className="text-lg font-semibold text-slate-900">Total</span>
                  <span className="text-3xl font-bold text-slate-900">₹{cartTotal}</span>
                </div>
              </div>

              <button
                onClick={() => router.push('/buy?fromCart=true')}
                className="w-full bg-gradient-to-r from-emerald-500 to-green-600 text-white px-6 py-4 rounded-xl font-semibold flex items-center justify-center gap-2 hover:shadow-lg transition-all"
              >
                Proceed to Payment
                <ArrowRight className="w-5 h-5" />
              </button>

              <button
                onClick={() => router.push('/products')}
                className="w-full mt-3 border-2 border-slate-300 text-slate-700 px-6 py-3 rounded-xl font-semibold hover:bg-slate-50 transition-all"
              >
                Continue Shopping
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 max-w-md w-full">
            <div className="flex items-center gap-3 mb-4">
              <div className="w-12 h-12 bg-red-100 rounded-full flex items-center justify-center">
                <Trash2 className="w-6 h-6 text-red-600" />
              </div>
              <h3 className="text-xl font-bold text-slate-900">Remove Item?</h3>
            </div>
            <p className="text-slate-600 mb-6">Are you sure you want to remove this item from your cart?</p>
            <div className="flex gap-3">
              <button
                onClick={() => setDeleteConfirm(null)}
                className="flex-1 px-4 py-3 rounded-xl border-2 border-slate-300 text-slate-700 hover:bg-slate-50 font-semibold transition-all"
              >
                Cancel
              </button>
              <button
                onClick={() => {
                  removeFromCart(deleteConfirm);
                  setDeleteConfirm(null);
                }}
                className="flex-1 px-4 py-3 rounded-xl bg-red-600 text-white hover:bg-red-700 font-semibold transition-all"
              >
                Remove
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
