"use client";
import { useState, useEffect, Suspense } from "react";
import { User, Mail, Phone, Home, ShoppingCart, Package, CreditCard, CheckCircle2, ArrowLeft, ArrowRight } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import Toast from "@/components/Toast";
import LocationPicker from "@/components/LocationPicker";
import { useCart } from "@/contexts/CartContext";

function BuyForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { cart, clearCart, cartTotal } = useCart();
  const [step, setStep] = useState(1);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [phone, setPhone] = useState("");
  const [address, setAddress] = useState("");
  const [productName, setProductName] = useState("");
  const [productPrice, setProductPrice] = useState(0);
  const [productId, setProductId] = useState("");
  const [quantity, setQuantity] = useState(1);
  const [paymentMethod, setPaymentMethod] = useState("cash");
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "warning" } | null>(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [phoneError, setPhoneError] = useState("");
  const [emailError, setEmailError] = useState("");
  const [locationCoords, setLocationCoords] = useState<{ lat: number; lng: number } | null>(null);
  const [isCartCheckout, setIsCartCheckout] = useState(false);

  useEffect(() => {
    const fromCart = searchParams.get('fromCart');
    const product = searchParams.get('product');
    const price = searchParams.get('price');
    const id = searchParams.get('productId');
    
    if (fromCart === 'true') {
      setIsCartCheckout(true);
    } else {
      if (product) setProductName(product);
      if (price) setProductPrice(Number(price));
      if (id) setProductId(id);
    }
  }, [searchParams]);

  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/user-login?redirect=/buy");
      return;
    }
    
    const userData = localStorage.getItem("user");
    if (userData) {
      const user = JSON.parse(userData);
      setFullName(user.name || "");
      setEmail(user.email || "");
      setPhone(user.phone || "");
      setAddress(user.address || "");
    }
    
    setIsAuthenticated(true);
  }, [router]);

  const handleOrderSubmit = async () => {
    try {
      if (!fullName || !phone || !address) {
        setToast({ message: "Please fill all required fields", type: "warning" });
        return;
      }

      if (!/^[6-9]\d{9}$/.test(phone)) {
        setToast({ message: "Please enter a valid 10-digit Indian phone number", type: "error" });
        return;
      }

      if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
        setToast({ message: "Please enter a valid email address", type: "error" });
        return;
      }

      const token = localStorage.getItem("token");
      if (!token) {
        setToast({ message: "Session expired. Redirecting to login...", type: "error" });
        setTimeout(() => router.push("/user-login?redirect=/buy"), 2000);
        return;
      }

      if (isCartCheckout) {
        // Create multiple orders from cart
        const orders = cart.map(item => ({
          productId: item._id,
          quantity: item.quantity,
          shippingAddress: address,
          phone: phone,
        }));

        const results = await Promise.all(
          orders.map(order =>
            fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/orders`, {
              method: "POST",
              headers: {
                "Content-Type": "application/json",
                Authorization: `Bearer ${token}`,
              },
              body: JSON.stringify(order),
            })
          )
        );

        const allSuccess = results.every(r => r.ok);
        if (!allSuccess) {
          setToast({ message: "Some orders failed. Please try again.", type: "error" });
          return;
        }

        clearCart();
        setToast({ message: `${cart.length} orders placed successfully! Redirecting...`, type: "success" });
      } else {
        // Single product order
        const orderData = {
          productId,
          quantity,
          shippingAddress: address,
          phone: phone,
        };

        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/orders`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(orderData),
        });

        const data = await res.json();

        if (!res.ok) {
          setToast({ message: data.message || "Order failed", type: "error" });
          return;
        }

        setToast({ message: "Order placed successfully! Redirecting...", type: "success" });
      }

      setTimeout(() => router.push('/dashboard'), 1500);
    } catch (err) {
      console.error(err);
      setToast({ message: "Something went wrong. Please try again", type: "error" });
    }
  };

  if (!isAuthenticated) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 py-12 px-4">
        <div className="max-w-6xl mx-auto">
          <div className="text-center mb-12 animate-pulse">
            <div className="w-64 h-12 bg-gray-200 rounded mx-auto mb-3"></div>
            <div className="w-96 h-6 bg-gray-100 rounded mx-auto"></div>
          </div>
        </div>
      </div>
    );
  }

  const totalAmount = isCartCheckout ? cartTotal : productPrice * quantity;

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 py-6 sm:py-12 px-4 pb-24 md:pb-12">
      <div className="max-w-6xl mx-auto">
        <div className="text-center mb-8 sm:mb-12">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold text-slate-900 mb-3">
            Complete Your Purchase
          </h1>
          <p className="text-slate-600 text-base sm:text-lg px-4">
            Quick and secure checkout in 2 simple steps
          </p>
        </div>

        <div className="flex items-center justify-center gap-2 sm:gap-4 mb-8 sm:mb-12 px-4">
          {[
            { no: 1, label: "Details" },
            { no: 2, label: "Payment" },
          ].map((item, idx) => (
            <div key={item.no} className="flex items-center gap-3">
              <div className="flex flex-col items-center">
                <div
                  className={`w-10 h-10 sm:w-12 sm:h-12 rounded-full flex items-center justify-center font-bold text-base sm:text-lg transition-all ${
                    step >= item.no
                      ? "bg-gradient-to-br from-blue-600 to-indigo-600 text-white shadow-lg scale-110"
                      : "bg-white text-slate-400 border-2 border-slate-200"
                  }`}
                >
                  {step > item.no ? <CheckCircle2 className="w-6 h-6" /> : item.no}
                </div>
                <span
                  className={`text-xs sm:text-sm mt-2 font-medium ${
                    step >= item.no ? "text-slate-900" : "text-slate-400"
                  }`}
                >
                  {item.label}
                </span>
              </div>
              {idx < 1 && (
                <div
                  className={`h-1 w-12 sm:w-16 md:w-24 rounded-full transition-all ${
                    step > item.no ? "bg-blue-600" : "bg-slate-200"
                  }`}
                ></div>
              )}
            </div>
          ))}
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          <div className="lg:col-span-2">
            <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-4 sm:p-6 lg:p-8">
              {step === 1 && (
                <div className="space-y-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
                      <User className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-slate-900">Delivery Details</h2>
                      <p className="text-sm text-slate-500">Where should we deliver?</p>
                    </div>
                  </div>

                  <div>
                    <label className="flex items-center gap-2 mb-2 font-medium text-slate-700">
                      <User className="w-4 h-4" />
                      Full Name *
                    </label>
                    <input
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      placeholder="Enter your full name"
                      className="w-full border-2 border-slate-400 rounded-xl px-4 py-3 bg-white text-slate-900 focus:border-blue-500 focus:outline-none transition-colors"
                    />
                  </div>

                  <div>
                    <label className="flex items-center gap-2 mb-2 font-medium text-slate-700">
                      <Mail className="w-4 h-4" />
                      Email Address
                    </label>
                    <input
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (e.target.value && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e.target.value)) {
                          setEmailError('Enter a valid email address');
                        } else {
                          setEmailError('');
                        }
                      }}
                      placeholder="your.email@example.com"
                      className={`w-full border-2 rounded-xl px-4 py-3 bg-white text-slate-900 focus:outline-none transition-colors ${
                        emailError ? 'border-red-500' : 'border-slate-400 focus:border-blue-500'
                      }`}
                    />
                    {emailError && <p className="text-red-600 text-sm mt-1">{emailError}</p>}
                  </div>

                  <div>
                    <label className="flex items-center gap-2 mb-2 font-medium text-slate-700">
                      <Phone className="w-4 h-4" />
                      Phone Number *
                    </label>
                    <input
                      type="tel"
                      value={phone}
                      onChange={(e) => {
                        const val = e.target.value.replace(/\D/g, '');
                        setPhone(val);
                        if (val && !/^[6-9]\d{9}$/.test(val)) {
                          setPhoneError('Enter valid 10-digit number starting with 6-9');
                        } else {
                          setPhoneError('');
                        }
                      }}
                      placeholder="9876543210"
                      maxLength={10}
                      className={`w-full border-2 rounded-xl px-4 py-3 bg-white text-slate-900 focus:outline-none transition-colors ${
                        phoneError ? 'border-red-500' : 'border-slate-400 focus:border-blue-500'
                      }`}
                    />
                    {phoneError && <p className="text-red-600 text-sm mt-1">{phoneError}</p>}
                  </div>

                  <LocationPicker
                    address={address}
                    setAddress={setAddress}
                    onLocationSelect={(lat, lng) => setLocationCoords({ lat, lng })}
                  />

                  <div className="flex justify-end pt-6">
                    <button
                      onClick={() => {
                        if (!fullName || !phone || !address) {
                          setToast({ message: "Please fill all required fields", type: "warning" });
                          return;
                        }
                        if (!/^[6-9]\d{9}$/.test(phone)) {
                          setToast({ message: "Please enter a valid phone number", type: "error" });
                          return;
                        }
                        setStep(2);
                      }}
                      className="w-full sm:w-auto bg-gradient-to-r from-blue-600 to-indigo-600 text-white px-8 py-4 rounded-xl font-semibold flex items-center justify-center gap-2 hover:shadow-lg active:scale-95 transition-all"
                    >
                      Continue
                      <ArrowRight className="w-5 h-5" />
                    </button>
                  </div>
                </div>
              )}

              {step === 2 && (
                <div className="space-y-6">
                  <div className="flex items-center gap-3 mb-6">
                    <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-green-600 rounded-xl flex items-center justify-center">
                      <CreditCard className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h2 className="text-2xl font-bold text-slate-900">Payment Method</h2>
                      <p className="text-sm text-slate-500">Choose how you want to pay</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    <div className="w-full border-2 border-blue-600 bg-blue-50 rounded-xl px-6 py-4 font-medium flex items-center gap-4">
                      <div className="w-5 h-5 rounded-full border-2 border-blue-600 flex items-center justify-center">
                        <div className="w-3 h-3 rounded-full bg-blue-600"></div>
                      </div>
                      <div className="flex-1 text-left">
                        <p className="font-semibold text-blue-900">Cash on Delivery</p>
                        <p className="text-sm text-slate-600">Pay when you receive the product</p>
                      </div>
                    </div>
                  </div>

                  <div className="flex flex-col sm:flex-row justify-between gap-3 pt-6">
                    <button
                      onClick={() => setStep(1)}
                      className="flex items-center justify-center gap-2 px-6 py-4 rounded-xl font-semibold text-slate-600 hover:bg-slate-100 active:bg-slate-200 transition-all order-2 sm:order-1"
                    >
                      <ArrowLeft className="w-5 h-5" />
                      Back
                    </button>
                    <button
                      onClick={handleOrderSubmit}
                      className="bg-gradient-to-r from-emerald-500 to-green-600 text-white px-8 py-4 rounded-xl font-semibold flex items-center justify-center gap-2 hover:shadow-lg active:scale-95 transition-all order-1 sm:order-2"
                    >
                      <CheckCircle2 className="w-5 h-5" />
                      Place Order
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>

          <div className="lg:col-span-1 order-first lg:order-last">
            <div className="bg-white rounded-2xl shadow-xl border border-slate-200 p-4 sm:p-6 lg:sticky lg:top-6">
              <h3 className="text-xl font-bold text-slate-900 mb-6">Order Summary</h3>

              {isCartCheckout ? (
                <div className="space-y-3 mb-6">
                  {cart.map(item => (
                    <div key={item._id} className="flex items-center gap-3 p-3 bg-slate-50 rounded-lg">
                      <img
                        src={item.image ? (item.image.startsWith('http') ? item.image : `${(process.env.NEXT_PUBLIC_API_URL || '').replace(/\/api$/,'')}${item.image}`) : '/placeholder.jpg'}
                        alt={item.name}
                        className="w-12 h-12 object-contain rounded"
                      />
                      <div className="flex-1">
                        <p className="font-semibold text-sm text-slate-900">{item.name}</p>
                        <p className="text-xs text-slate-600">₹{item.price} × {item.quantity}</p>
                      </div>
                      <p className="font-bold text-slate-900">₹{item.price * item.quantity}</p>
                    </div>
                  ))}
                </div>
              ) : (
                <>
                  {productName && (
                    <div className="bg-gradient-to-br from-blue-50 to-slate-50 rounded-xl p-4 border border-blue-100 mb-6">
                      <div className="flex items-center gap-3 mb-2">
                        <Package className="w-5 h-5 text-blue-600" />
                        <span className="font-semibold text-slate-900">{productName}</span>
                      </div>
                      <p className="text-sm text-slate-600">High-quality product with warranty</p>
                    </div>
                  )}

                  <div className="space-y-4 mb-6">
                    <div>
                      <label className="text-sm font-medium text-slate-600 mb-2 block">
                        Quantity
                      </label>
                      <div className="flex items-center gap-3">
                        <button
                          onClick={() => setQuantity(Math.max(1, quantity - 1))}
                          className="w-10 h-10 rounded-lg bg-slate-200 hover:bg-slate-300 flex items-center justify-center font-bold text-slate-900"
                        >
                          −
                        </button>
                        <input
                          type="number"
                          value={quantity}
                          onChange={(e) => setQuantity(Math.max(1, parseInt(e.target.value) || 1))}
                          className="w-20 text-center border-2 border-slate-300 rounded-lg px-3 py-2 font-bold text-slate-900"
                          min="1"
                        />
                        <button
                          onClick={() => setQuantity(quantity + 1)}
                          className="w-10 h-10 rounded-lg bg-slate-200 hover:bg-slate-300 flex items-center justify-center font-bold text-slate-900"
                        >
                          +
                        </button>
                      </div>
                    </div>
                  </div>
                </>
              )}

              <div className="border-t border-slate-200 pt-4">
                {!isCartCheckout && (
                  <div className="space-y-3 mb-4">
                    <div className="flex justify-between text-slate-600">
                      <span>Price per unit</span>
                      <span className="font-semibold">₹{productPrice}</span>
                    </div>
                    <div className="flex justify-between text-slate-600">
                      <span>Quantity</span>
                      <span className="font-semibold">×{quantity}</span>
                    </div>
                  </div>
                )}
                <div className="bg-gradient-to-br from-slate-50 to-blue-50 rounded-xl p-4 border border-slate-200">
                  <div className="flex justify-between items-center">
                    <div>
                      <p className="text-sm text-slate-600 mb-1">Total Amount</p>
                      <p className="text-3xl font-bold text-slate-900">₹{totalAmount}</p>
                    </div>
                    <div className="w-12 h-12 bg-emerald-100 rounded-full flex items-center justify-center">
                      <ShoppingCart className="w-6 h-6 text-emerald-600" />
                    </div>
                  </div>
                </div>
              </div>

              <div className="mt-6 p-4 bg-gradient-to-br from-emerald-50 to-green-50 rounded-xl border border-emerald-200">
                <div className="flex items-start gap-2">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 mt-0.5" />
                  <div>
                    <p className="font-semibold text-emerald-900 text-sm">Secure Checkout</p>
                    <p className="text-xs text-emerald-700 mt-1">
                      Your payment information is safe with us
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {toast && (
        <Toast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </div>
  );
}

export default function BuyPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="text-slate-600">Loading...</div></div>}>
      <BuyForm />
    </Suspense>
  );
}
