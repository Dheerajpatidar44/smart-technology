"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  Calendar,
  CheckCircle,
  Wallet,
  BookOpen,
  UserCircle,
  LogOut,
  MapPin,
  User as UserIcon,
  Loader2,
  Clock,
  Phone,
  Wrench,
  TrendingUp,
  Award,
  X,
  Star,
  Settings,
  CalendarDays,
  ShieldCheck,
} from "lucide-react";
import { api } from "@/lib/api";
import { apiClient } from "@/lib/apiClient";
import Toast from "@/components/Toast";
import MobileBottomNav from "@/components/MobileBottomNav";
import { useWebSocket } from "@/contexts/WebSocketContext";
import { usePushNotification } from "@/contexts/PushNotificationContext";

type ToastState = {
  message: string;
  type: "success" | "error" | "warning";
} | null;

type StatCardProps = {
  icon: React.ReactNode;
  label: string;
  value: React.ReactNode;
  badge?: React.ReactNode;
  iconBg: string;
};

function StatCard({ icon, label, value, badge, iconBg }: StatCardProps) {
  return (
    <div className="bg-white rounded-xl md:rounded-2xl border border-slate-200/80 shadow-[0_10px_30px_rgba(15,23,42,0.06)] p-3 md:p-4 h-25 hover:scale-105 transition-all duration-300">
      <div className="flex items-start justify-between gap-2">
        <div className="flex items-center gap-3">
          <div
            className={`w-10 h-10 md:w-12 md:h-12 rounded-xl flex items-center justify-center shadow-sm ${iconBg}`}
          >
            {icon}
          </div>
          <div>
            <p className="text-[11px] md:text-xs text-slate-500">{label}</p>
            <div className="text-xl md:text-3xl font-semibold text-slate-900 leading-tight">
              {value}
            </div>
          </div>
        </div>
        {badge ? <div className="pt-1">{badge}</div> : null}
      </div>
    </div>
  );
}

export default function Dashboard() {
  const router = useRouter();
  useWebSocket();
  const { permission, requestPermission } = usePushNotification();

  const [user, setUser] = useState<any>(null);
  const [activeTab, setActiveTab] = useState("active");
  const [bookings, setBookings] = useState<any[]>([]);
  const [orders, setOrders] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const [showLogoutModal, setShowLogoutModal] = useState(false);
  const [selectedBooking, setSelectedBooking] = useState<any>(null);
  const [showDetailsModal, setShowDetailsModal] = useState(false);
  const [showRescheduleModal, setShowRescheduleModal] = useState(false);
  const [showCancelModal, setShowCancelModal] = useState(false);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleTime, setRescheduleTime] = useState("");
  const [toast, setToast] = useState<ToastState>(null);
  const [showRatingModal, setShowRatingModal] = useState(false);
  const [rating, setRating] = useState(5);
  const [reviewText, setReviewText] = useState("");

  useEffect(() => {
    const userData = localStorage.getItem("user");
    const token = localStorage.getItem("token");
    const refreshToken = localStorage.getItem("token_refresh");

    if (userData && token) {
      const parsedUser = JSON.parse(userData);
      setUser(parsedUser);

      if (!refreshToken) {
        setToast({ message: "Session expired. Please login again.", type: "warning" });
        setTimeout(() => {
          localStorage.removeItem("token");
          localStorage.removeItem("user");
          router.push("/user-login?redirect=/dashboard");
        }, 2000);
        return;
      }

      Promise.all([fetchBookings(token, "token"), fetchOrders(token, "token")]).finally(() =>
        setLoading(false)
      );

      if (permission === "default") {
        requestPermission();
      }

      const statusCheck = setInterval(async () => {
        try {
          const currentToken = localStorage.getItem("token");
          if (!currentToken) {
            clearInterval(statusCheck);
            return;
          }

          const res = await apiClient("/users/profile", {}, "token");

          if (res.status === 403) {
            clearInterval(statusCheck);
            localStorage.removeItem("token");
            localStorage.removeItem("token_refresh");
            localStorage.removeItem("user");
            window.dispatchEvent(new Event("storage"));
            router.push("/?deactivated=true");
          } else if (res.ok) {
            const data = await res.json();
            if (data && data.status === "Inactive") {
              clearInterval(statusCheck);
              localStorage.removeItem("token");
              localStorage.removeItem("token_refresh");
              localStorage.removeItem("user");
              window.dispatchEvent(new Event("storage"));
              router.push("/?deactivated=true");
            }
          }
        } catch {
          // ignore
        }
      }, 300000);

      return () => {
        clearInterval(statusCheck);
      };
    } else {
      router.push("/user-login?redirect=/dashboard");
    }
  }, [router]);

  const fetchBookings = async (token: string, tokenKey: "token" | "adminToken" = "token") => {
    try {
      const freshToken = localStorage.getItem(tokenKey) || token;
      const data = await api.getMyBookings(freshToken);
      setBookings(Array.isArray(data) ? data : []);
    } catch (error: any) {
      setBookings([]);
      if (error.message !== "Account deactivated" && error.message !== "Unauthorized") {
        setToast({ message: "Failed to load bookings", type: "error" });
      }
    }
  };

  const fetchOrders = async (token: string, tokenKey: "token" | "adminToken" = "token") => {
    try {
      const freshToken = localStorage.getItem(tokenKey) || token;
      const res = await apiClient("/orders/my-orders", {}, tokenKey);
      if (!res.ok) {
        throw new Error(`Failed to fetch orders: ${res.status}`);
      }
      const data = await res.json();
      setOrders(Array.isArray(data.orders) ? data.orders : []);
    } catch (error: any) {
      setOrders([]);
      if (error.message !== "Account deactivated" && error.message !== "Unauthorized") {
        setToast({ message: "Failed to load orders", type: "error" });
      }
    }
  };

  useEffect(() => {
    if (!user) return;

    const interval = setInterval(() => {
      const currentToken = localStorage.getItem("token");
      if (currentToken) {
        fetchBookings(currentToken, "token");
        fetchOrders(currentToken, "token");
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [user]);

  useEffect(() => {
    const fetchServices = async () => {
      try {
        const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ""}/services/active`);
        const data = await res.json();
        setServices(data.services || []);
      } catch (err) {
        console.error("Error fetching services:", err);
        setServices([]);
      }
    };

    fetchServices();
  }, []);

  const getServiceName = (str: any) => {
    if (!str) return "";
    if (typeof str === "string") {
      const found = services.find((s) => s._id === str || String(s._id) === str || s.name === str);
      return found ? found.name : str;
    }
    if (typeof str === "object") return (str && (str.name || str.title)) || "";
    return String(str);
  };

  const getServiceImage = (str: any) => {
    if (!str) return "";
    if (typeof str === "object") return str.image || "";
    const found = services.find((s) => s._id === str || String(s._id) === str || s.name === str);
    return found ? found.image : "";
  };

  const getImageUrl = (path: string) => {
    if (!path) return "";
    if (path.startsWith("http")) return path;
    const baseUrl = process.env.NEXT_PUBLIC_API_URL?.replace('/api', '') || "http://localhost:5004";
    return `${baseUrl}${path.startsWith('/') ? '' : '/'}${path}`;
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("token_refresh");
    localStorage.removeItem("user");
    localStorage.removeItem("cart");
    setShowLogoutModal(false);
    window.dispatchEvent(new Event("storage"));
    router.push("/user-login");
  };

  const activeBookings = bookings.filter((b) => b.status !== "Completed" && b.status !== "Cancelled");
  const completedBookings = bookings.filter((b) => b.status === "Completed" || b.status === "Cancelled");
  const activeOrders = orders.filter((o) => o.status !== "Delivered" && o.status !== "Cancelled");
  const completedOrders = orders.filter((o) => o.status === "Delivered" || o.status === "Cancelled");

  const totalBookings = bookings.length;
  const activeCount = activeBookings.length + activeOrders.length;
  const completedCount =
    bookings.filter((b) => b.status === "Completed").length +
    orders.filter((o) => o.status === "Delivered").length;

  const totalSpent =
    bookings
      .filter((b) => b.status === "Completed")
      .reduce((sum, b) => sum + (b.amount || 0), 0) +
    orders
      .filter((o) => o.status === "Delivered")
      .reduce((sum, o) => sum + (o.totalAmount || 0), 0);

  const formatDate = (dateStr: string) => {
    const date = new Date(dateStr);
    return date.toLocaleDateString("en-US", {
      month: "short",
      day: "numeric",
      year: "numeric",
    });
  };

  const visibleItems =
    activeTab === "active"
      ? [...activeBookings, ...activeOrders]
      : [...completedBookings, ...completedOrders];

  const sortedVisibleItems = [...visibleItems].sort(
    (a, b) => new Date(b.createdAt || b.date).getTime() - new Date(a.createdAt || a.date).getTime()
  );

  return (
    <div className="min-h-screen bg-[#f2f7fd]">
      {/* Mobile Header */}
      <div className="md:hidden sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-slate-200/70">
        <div className="px-4 py-4">
          {!user ? (
            <div className="flex items-center gap-3 animate-pulse">
              <div className="w-12 h-12 bg-slate-200 rounded-2xl" />
              <div className="flex-1">
                <div className="w-24 h-3 bg-slate-200 rounded mb-2" />
                <div className="w-32 h-5 bg-slate-200 rounded" />
              </div>
            </div>
          ) : (
            <div>
              <p className="text-xs text-slate-600">Dashboard overview</p>

              <h1 className="text-lg font-bold text-slate-900 truncate">Welcome back,{user.name} <span className="text-slate-500">◦</span>
              </h1>
            </div>
          )}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-6 pt-4 md:pt-8">
        {/* Desktop Header */}
        <div className="hidden md:block mb-6">
          <p className="text-slate-600 text-sm mb-1">Dashboard overview</p>
          {!user ? (
            <div className="w-48 h-9 bg-gray-200 rounded animate-pulse" />
          ) : (
            <h1 className="text-3xl font-bold text-slate-900">Welcome back, {user.name}</h1>
          )}
        </div>

        {/* Stats */}
        <div className="grid grid-cols-2 xl:grid-cols-4 gap-3 md:gap-4 mb-6 md:mb-8 ">
          <StatCard
            label="Total Bookings"
            value={totalBookings}
            icon={<BookOpen className="w-4 h-4 md:w-5 md:h-5 text-[#1f4f9e]" />}
            iconBg="bg-[#e8f0ff]"
          />
          <StatCard
            label="Active Bookings"
            value={activeCount}
            icon={<Clock className="w-4 h-4 md:w-5 md:h-5 text-[#5b4db7]" />}
            iconBg="bg-[#efeaff]"
          />
          <StatCard
            label="Completed"
            value={completedCount}
            icon={<CheckCircle className="w-4 h-4 md:w-5 md:h-5 text-[#1f8f5a]" />}
            iconBg="bg-[#e8fbef]"
            badge={
              <span className="text-[11px] md:text-xs font-semibold text-[#1f8f5a] bg-[#e8fbef] px-2 py-1 rounded-full">
                +{completedCount}
              </span>
            }
          />
          <StatCard
            label="Money Saved"
            value={`₹${totalSpent}`}
            icon={<Wallet className="w-4 h-4 md:w-5 md:h-5 text-[#e04b92]" />}
            iconBg="bg-[#ffe8f3]"
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-[1.75fr_0.95fr] gap-4 md:gap-6 pb-8">
          {/* Main Left Panel */}
          <div className="bg-white rounded-2xl md:rounded-[28px] shadow-[0_14px_40px_rgba(15,23,42,0.08)] border border-slate-200/70 overflow-hidden">
            <div className="px-4 md:px-6 pt-4 md:pt-6">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div>
                  <h2 className="text-lg md:text-2xl font-semibold text-slate-900">
                    My Bookings & Orders
                  </h2>
                  <p className="text-xs md:text-sm text-slate-500 mt-1">
                    Track your active and completed bookings in one place
                  </p>
                </div>

                <div className="inline-flex items-center rounded-full bg-slate-100 p-1">
                  <button
                    onClick={() => setActiveTab("active")}
                    className={`px-4 md:px-6 py-2 rounded-full text-xs md:text-sm font-medium transition-all ${activeTab === "active"
                      ? "bg-[#1f4f9e] text-white shadow-md"
                      : "text-slate-600 hover:text-slate-900"
                      }`}
                  >
                    Active Bookings
                  </button>
                  <button
                    onClick={() => setActiveTab("history")}
                    className={`px-4 md:px-6 py-2 rounded-full text-xs md:text-sm font-medium transition-all ${activeTab === "history"
                      ? "bg-[#1f4f9e] text-white shadow-md"
                      : "text-slate-600 hover:text-slate-900"
                      }`}
                  >
                    Booking History
                  </button>
                </div>
              </div>
            </div>

            <div className="p-4 md:p-6">
              {loading ? (
                <div className="flex items-center justify-center py-14 md:py-20">
                  <Loader2 className="w-6 h-6 md:w-8 md:h-8 animate-spin text-[#1f4f9e]" />
                </div>
              ) : sortedVisibleItems.length === 0 ? (
                <div className="text-center py-12 md:py-16">
                  <div className="w-16 h-16 md:w-20 md:h-20 bg-slate-100 rounded-full flex items-center justify-center mx-auto mb-4">
                    <BookOpen className="w-8 h-8 md:w-10 md:h-10 text-slate-300" />
                  </div>
                  <p className="text-slate-500 font-medium text-sm md:text-base">
                    No {activeTab === "active" ? "active" : "completed"} items found
                  </p>
                  <div className="flex gap-3 justify-center mt-4 flex-wrap">
                    <button
                      onClick={() => router.push("/book")}
                      className="bg-[#1f4f9e] text-white px-4 md:px-6 py-2 rounded-lg hover:bg-[#163a73] transition-colors text-sm md:text-base"
                    >
                      Book Service
                    </button>
                    <button
                      onClick={() => router.push("/products")}
                      className="bg-slate-900 text-white px-4 md:px-6 py-2 rounded-lg hover:bg-slate-800 transition-colors text-sm md:text-base"
                    >
                      Shop Products
                    </button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3 md:space-y-4">
                  {sortedVisibleItems.map((item) =>
                    item.service ? (
                      <div
                        key={item._id}
                        className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_10px_25px_rgba(15,23,42,0.05)] hover:shadow-[0_14px_35px_rgba(15,23,42,0.10)] transition-all overflow-hidden flex flex-col md:flex-row gap-3 md:gap-4 p-3 md:p-4"
                      >
                        {/* Image Container */}
                        <div className="w-full md:w-48 h-40 md:h-auto flex-shrink-0 rounded-xl overflow-hidden bg-slate-50 border border-slate-100 flex items-center justify-center relative p-2">
                          {(() => {
                            const imgPath = getServiceImage(item.service);
                            return imgPath ? (
                              <img
                                src={getImageUrl(imgPath)}
                                alt="Service"
                                className="w-full h-full object-contain rounded-lg"
                              />
                            ) : (
                              <Wrench className="w-10 h-10 text-slate-300" />
                            );
                          })()}
                        </div>

                        {/* Content */}
                        <div className="flex-1 flex flex-col justify-between min-w-0">
                          {/* Header section: Title and Badge */}
                          <div className="flex justify-between items-start gap-4 mb-3">
                            <div className="min-w-0">
                              <h3 className="text-sm md:text-lg font-bold text-slate-900 leading-tight">
                                {getServiceName(item.service)}
                              </h3>
                              <p className="text-[11px] md:text-xs text-[#1f4f9e] font-mono mt-1">
                                {item._id ? `BK-${String(item._id).slice(-8).toUpperCase()}` : "N/A"}
                              </p>
                            </div>
                            <span
                              className={`px-3 py-1 rounded-full text-[10px] md:text-xs font-semibold whitespace-nowrap flex-shrink-0 ${item.status === "Scheduled" ? "bg-blue-50 text-blue-700 border border-blue-200" :
                                item.status === "Accepted" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" :
                                  item.status === "Paused" ? "bg-orange-50 text-orange-700 border border-orange-200" :
                                    item.status === "In Progress" ? "bg-amber-50 text-amber-700 border border-amber-200" :
                                      item.status === "Completed" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" :
                                        "bg-slate-100 text-slate-600 border border-slate-200"
                                }`}
                            >
                              {item.status}
                            </span>
                          </div>

                          {/* Details Grid */}
                          <div className="grid grid-cols-2 gap-3 mb-4 bg-slate-50/80 p-3 rounded-xl border border-slate-100">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-indigo-100/50 flex items-center justify-center flex-shrink-0">
                                <UserIcon className="w-4 h-4 text-black-600" />
                              </div>
                              <div className="flex flex-col min-w-0">
                                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Technician</span>
                                <span className="text-xs md:text-sm font-semibold text-slate-700 truncate">{item.technician?.name || "Assigning..."}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-indigo-100/50 flex items-center justify-center flex-shrink-0">
                                <Calendar className="w-4 h-4 text-black-600" />
                              </div>
                              <div className="flex flex-col min-w-0">
                                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Scheduled</span>
                                <span className="text-xs md:text-sm font-semibold text-slate-700 truncate">{formatDate(item.date)}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-indigo-100/50 flex items-center justify-center flex-shrink-0">
                                <Clock className="w-4 h-4 text-black-600" />
                              </div>
                              <div className="flex flex-col min-w-0">
                                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Time</span>
                                <span className="text-xs md:text-sm font-semibold text-slate-700 truncate">{item.time}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-indigo-100/50 flex items-center justify-center flex-shrink-0">
                                <Wallet className="w-4 h-4 text-black-600" />
                              </div>
                              <div className="flex flex-col min-w-0">
                                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Amount</span>
                                <span className="text-xs md:text-sm font-bold text-emerald-600 truncate">₹{item.amount}</span>
                              </div>
                            </div>
                          </div>

                          {/* Action Buttons */}
                          <div className="flex flex-wrap gap-5 mt-auto justify-center">
                            <button
                              onClick={() => {
                                setSelectedBooking(item);
                                setShowDetailsModal(true);
                              }}
                              className="px-4 py-2 rounded-xl bg-[#1f4f9e] text-white text-xs md:text-sm font-medium hover:bg-[#163a73] transition-colors shadow-sm"
                            >
                              View Details
                            </button>

                            {item.status === "Completed" && !item.rating && (
                              <button
                                onClick={() => {
                                  setSelectedBooking(item);
                                  setShowRatingModal(true);
                                }}
                                className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs md:text-sm font-medium hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5 shadow-sm"
                              >
                                <Star className="w-3.5 h-3.5" />
                                Rate
                              </button>
                            )}

                            {item.rating && (
                              <div className="px-3 py-2 rounded-xl bg-yellow-50 border border-yellow-200">
                                <div className="flex items-center gap-1">
                                  {[...Array(5)].map((_, i) => (
                                    <Star
                                      key={i}
                                      className={`w-3.5 h-3.5 ${i < item.rating ? "text-yellow-500 fill-current" : "text-slate-300"}`}
                                    />
                                  ))}
                                </div>
                              </div>
                            )}

                            {item.status !== "Completed" && item.status !== "Cancelled" && (
                              <>
                                <button
                                  onClick={() => {
                                    if (item.technician?.phone) {
                                      window.location.href = `tel:${item.technician.phone}`;
                                    }
                                  }}
                                  disabled={!item.technician?.phone}
                                  className={`p-2 rounded-xl transition-colors ${item.technician?.phone
                                    ? "bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-200"
                                    : "bg-slate-100 text-slate-400 cursor-not-allowed opacity-50"
                                    }`}
                                >
                                  <Phone className="w-4 h-4 md:w-5 md:h-5 text-black" />
                                </button>

                                <button
                                  onClick={() => {
                                    if (
                                      item.status !== "Accepted" &&
                                      item.status !== "In Progress" &&
                                      item.status !== "Paused"
                                    ) {
                                      setSelectedBooking(item);
                                      setRescheduleDate(item.date);
                                      setRescheduleTime(item.time);
                                      setShowRescheduleModal(true);
                                    }
                                  }}
                                  disabled={
                                    item.status === "Accepted" ||
                                    item.status === "In Progress" ||
                                    item.status === "Paused"
                                  }
                                  className={`px-4 py-2 rounded-xl text-xs md:text-sm font-medium transition-colors ${item.status === "Accepted" ||
                                    item.status === "In Progress" ||
                                    item.status === "Paused"
                                    ? "bg-slate-100 text-slate-400 cursor-not-allowed opacity-50"
                                    : "bg-slate-50 text-slate-700 hover:bg-slate-100 border border-slate-200 shadow-sm"
                                    }`}
                                >
                                  Edit
                                </button>

                                <button
                                  onClick={() => {
                                    if (
                                      item.status !== "Accepted" &&
                                      item.status !== "In Progress" &&
                                      item.status !== "Paused"
                                    ) {
                                      setSelectedBooking(item);
                                      setShowCancelModal(true);
                                    }
                                  }}
                                  disabled={
                                    item.status === "Accepted" ||
                                    item.status === "In Progress" ||
                                    item.status === "Paused"
                                  }
                                  className={`px-4 py-2 rounded-xl text-xs md:text-sm font-medium transition-colors ${item.status === "Accepted" ||
                                    item.status === "In Progress" ||
                                    item.status === "Paused"
                                    ? "bg-slate-100 text-slate-400 cursor-not-allowed opacity-50"
                                    : "bg-red-50 text-red-600 hover:bg-red-100 border border-red-200 shadow-sm"
                                    }`}
                                >
                                  Cancel
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div
                        key={item._id}
                        className="rounded-2xl border border-slate-200/80 bg-white shadow-[0_10px_25px_rgba(15,23,42,0.05)] hover:shadow-[0_14px_35px_rgba(15,23,42,0.10)] transition-all overflow-hidden flex flex-col md:flex-row gap-3 md:gap-4 p-3 md:p-4"
                      >
                        {/* Image Container */}
                        <div className="w-full md:w-48 h-40 md:h-auto flex-shrink-0 rounded-xl overflow-hidden bg-slate-50 border border-slate-100 flex items-center justify-center relative p-2">
                          {(() => {
                            const imgPath = item.product?.image || item.image;
                            return imgPath ? (
                              <img
                                src={getImageUrl(imgPath)}
                                alt="Product"
                                className="w-full h-full object-contain rounded-lg"
                              />
                            ) : (
                              <svg className="w-10 h-10 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M16 11V7a4 4 0 00-8 0v4M5 9h14l1 12H4L5 9z" />
                              </svg>
                            );
                          })()}
                        </div>

                        {/* Content */}
                        <div className="flex-1 flex flex-col justify-between min-w-0">
                          {/* Header section: Title and Badge */}
                          <div className="flex justify-between items-start gap-4 mb-3">
                            <div className="min-w-0">
                              <h3 className="text-sm md:text-lg font-bold text-slate-900 leading-tight line-clamp-2">
                                {item.productName}
                              </h3>
                              <p className="text-[11px] md:text-xs text-amber-600 font-mono mt-1">
                                {item.orderId || `ORD-${String(item._id).slice(-8).toUpperCase()}`}
                              </p>
                            </div>
                            <span
                              className={`px-3 py-1 rounded-full text-[10px] md:text-xs font-semibold whitespace-nowrap flex-shrink-0 ${item.status === "Delivered" ? "bg-emerald-50 text-emerald-700 border border-emerald-200" :
                                item.status === "Shipped" ? "bg-blue-50 text-blue-700 border border-blue-200" :
                                  item.status === "Confirmed" ? "bg-green-50 text-green-700 border border-green-200" :
                                    item.status === "Cancelled" ? "bg-red-50 text-red-700 border border-red-200" :
                                      "bg-amber-50 text-amber-700 border border-amber-200"
                                }`}
                            >
                              {item.status}
                            </span>
                          </div>

                          {/* Details Grid */}
                          <div className="grid grid-cols-2 md:grid-cols-3 gap-3 mb-4 bg-slate-50/80 p-3 rounded-xl border border-slate-100">
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-indigo-100/50 flex items-center justify-center flex-shrink-0">
                                <svg className="w-4 h-4 text-black-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                                  <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M7 7h.01M7 3h5c.512 0 1.024.195 1.414.586l7 7a2 2 0 010 2.828l-7 7a2 2 0 01-2.828 0l-7-7A1.994 1.994 0 013 12V7a4 4 0 014-4z" />
                                </svg>
                              </div>
                              <div className="flex flex-col min-w-0">
                                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Quantity</span>
                                <span className="text-xs md:text-sm font-semibold text-slate-700 truncate">{item.quantity}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-blue-100/50 flex items-center justify-center flex-shrink-0">
                                <Calendar className="w-4 h-4 text-black-600" />
                              </div>
                              <div className="flex flex-col min-w-0">
                                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">Ordered On</span>
                                <span className="text-xs md:text-sm font-semibold text-slate-700 truncate">{formatDate(item.createdAt)}</span>
                              </div>
                            </div>
                            <div className="flex items-center gap-2.5">
                              <div className="w-8 h-8 rounded-full bg-blue-100/50 flex items-center justify-center flex-shrink-0">
                                <MapPin className="w-4 h-4 text-black-600" />
                              </div>
                              <div className="flex flex-col w-full min-w-0">
                                <span className="text-[10px] text-slate-400 font-bold uppercase tracking-wider mb-0.5">Shipping To</span>
                                <div className="flex items-center gap-1.5 truncate">
                                  <span className="text-xs md:text-sm font-semibold text-slate-700 truncate">{item.shippingAddress}</span>
                                </div>
                              </div>
                            </div>
                          </div>

                          {/* Footer Action */}
                          <div className="flex flex-wrap items-center justify-between mt-auto gap-3">
                            <div className="flex items-center gap-2 text-slate-500 text-xs bg-slate-50 px-3 py-1.5 rounded-lg border border-slate-100">
                              <Phone className="w-3.5 h-3.5" />
                              <span>{item.phone}</span>
                            </div>
                            
                            <div className="flex items-center gap-3">
                              {item.status === 'Delivered' && !item.rating && (
                                <button
                                  onClick={() => {
                                    setSelectedBooking(item);
                                    setShowRatingModal(true);
                                  }}
                                  className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs md:text-sm font-medium hover:bg-slate-800 transition-colors inline-flex items-center gap-1.5 shadow-sm"
                                >
                                  <Star className="w-3.5 h-3.5" />
                                  Rate
                                </button>
                              )}

                              {item.rating && (
                                <div className="px-3 py-2 rounded-xl bg-yellow-50 border border-yellow-200">
                                  <div className="flex items-center gap-1">
                                    {[...Array(5)].map((_, i) => (
                                      <Star
                                        key={i}
                                        className={`w-3.5 h-3.5 ${i < item.rating ? "text-yellow-500 fill-current" : "text-slate-300"}`}
                                      />
                                    ))}
                                  </div>
                                </div>
                              )}

                              <div className="flex items-center gap-2">
                                <span className="text-xs text-slate-500 font-bold uppercase tracking-wider">Total</span>
                                <span className="text-lg md:text-xl font-bold text-emerald-600">₹{item.totalAmount}</span>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Sidebar */}
          <div className="space-y-4 md:space-y-6">
            {/* Profile Card */}
            <div className="bg-white rounded-2xl md:rounded-[28px] shadow-[0_14px_40px_rgba(15,23,42,0.08)] border border-slate-200/70 p-4 md:p-5">
              <div className="flex items-center gap-3 mb-4">
                <div className="w-12 h-12 md:w-14 md:h-14 rounded-2xl bg-[#1f4f9e] flex items-center justify-center text-white text-lg md:text-xl font-bold shadow-sm">
                  {user?.name?.charAt(0) || "U"}
                </div>
                <div className="min-w-0">
                  <h3 className="font-semibold text-slate-900 flex items-center gap-2 text-sm md:text-base truncate">
                    {user?.name || "User"}
                    <ShieldCheck className="w-4 h-4 text-blue-500" />
                  </h3>
                  <p className="text-xs md:text-sm text-slate-500 truncate">
                    {user?.email || "user@example.com"}
                  </p>
                </div>
              </div>

              <div className="space-y-2">
                <button
                  onClick={() => router.push("/profile")}
                  className="w-full flex items-center gap-3 px-3 md:px-4 py-2.5 md:py-3 rounded-xl border border-slate-200 hover:bg-slate-50 transition-colors text-slate-700"
                >
                  <Settings className="w-4 h-4 md:w-5 md:h-5 text-slate-500" />
                  <span className="text-sm md:text-base font-medium">Setting</span>
                </button>

                <button
                  onClick={() => setShowLogoutModal(true)}
                  className="w-full flex items-center gap-3 px-3 md:px-4 py-2.5 md:py-3 rounded-xl border border-red-100 hover:bg-red-50 transition-colors text-red-600"
                >
                  <LogOut className="w-4 h-4 md:w-5 md:h-5" />
                  <span className="text-sm md:text-base font-medium">Log Out</span>
                </button>
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-white rounded-2xl md:rounded-[28px] shadow-[0_14px_40px_rgba(15,23,42,0.08)] border border-slate-200/70 p-4 md:p-5 text-center">
              <h3 className="text-lg md:text-xl font-semibold text-slate-900 mb-4">
                Quick actions
              </h3>
              <div className="space-y-2.5 ">
                <button
                  onClick={() => router.push("/book")}
                  className="w-full text-center px-3 md:px-4 py-2.5 rounded-lg text-slate-700 hover:scale-105 transition-all duration-300 border border-slate-200"
                >
                  Book New Services
                </button>
                <button
                  onClick={() => router.push("/services")}
                  className="w-full text-center px-3 md:px-4 py-2.5 rounded-lg text-slate-700 hover:scale-105 transition-all duration-300 border border-slate-200"
                >
                  View All Services
                </button>
                <button
                  onClick={() => router.push("/contact")}
                  className="w-full text-center px-3 md:px-4 py-2.5 rounded-lg text-slate-700 hover:scale-105 transition-all duration-300 border border-slate-200"
                >
                  Contact Support
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* View Details Modal */}
      {showDetailsModal && selectedBooking && (
        <div className="fixed inset-0 bg-black/40 flex items-end md:items-center justify-center z-50">
          <div className="bg-white rounded-t-2xl md:rounded-2xl shadow-2xl w-full max-w-2xl md:max-h-[90vh] pb-20 md:pb-0">
            <div className="bg-gradient-to-r from-[#0C1B33] to-[#1e3a5f] text-white p-3 md:p-6 rounded-t-2xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 md:gap-3">
                  <div className="w-10 h-10 md:w-12 md:h-12 bg-white/20 backdrop-blur-sm rounded-lg md:rounded-xl flex items-center justify-center overflow-hidden flex-shrink-0">
                    {(() => {
                      const imgPath = getServiceImage(selectedBooking.service);
                      return imgPath ? (
                        <img
                          src={getImageUrl(imgPath)}
                          alt="Service"
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        <Wrench className="w-5 h-5 md:w-6 md:h-6 text-white" />
                      );
                    })()}
                  </div>
                  <div>
                    <h2 className="text-base md:text-xl font-bold">Booking Details</h2>
                    <p className="text-xs md:text-sm text-blue-200 font-mono">
                      {selectedBooking._id ? `BK-${String(selectedBooking._id).slice(-8).toUpperCase()}` : "N/A"}
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setShowDetailsModal(false)}
                  className="w-8 h-8 md:w-10 md:h-10 bg-white/20 hover:bg-white/30 rounded-lg md:rounded-xl flex items-center justify-center transition-all"
                >
                  <X className="w-4 h-4 md:w-5 md:h-5" />
                </button>
              </div>
            </div>

            <div className="p-3 md:p-6">
              <div className="bg-gradient-to-br from-blue-50 to-slate-50 rounded-lg md:rounded-xl p-2.5 md:p-5 mb-3 md:mb-6 border border-blue-100">
                <div className="flex items-center justify-between gap-2">
                  <h3 className="text-base md:text-2xl font-bold text-slate-900">
                    {getServiceName(selectedBooking.service)}
                  </h3>
                  <span
                    className={`px-2 md:px-3 py-1 rounded-full text-xs font-semibold ${selectedBooking.status === "Scheduled"
                      ? "bg-blue-100 text-blue-700"
                      : selectedBooking.status === "Paused"
                        ? "bg-orange-100 text-orange-700"
                        : selectedBooking.status === "In Progress"
                          ? "bg-amber-100 text-amber-700"
                          : selectedBooking.status === "Completed"
                            ? "bg-emerald-100 text-emerald-700"
                            : "bg-slate-100 text-slate-700"
                      }`}
                  >
                    {selectedBooking.status}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2 md:gap-4 mb-3 md:mb-6">
                <div className="bg-slate-50 rounded-lg md:rounded-xl p-2 md:p-4 border border-slate-200">
                  <div className="flex items-center gap-1 md:gap-2 text-slate-600 mb-1">
                    <UserIcon className="w-3 h-3 md:w-5 md:h-5" />
                    <span className="text-xs md:text-sm font-medium">Technician</span>
                  </div>
                  <p className="text-xs md:text-lg font-semibold text-slate-900 truncate">
                    {selectedBooking.technician?.name || "Assigning..."}
                  </p>
                </div>

                <div className="bg-slate-50 rounded-lg md:rounded-xl p-2 md:p-4 border border-slate-200">
                  <div className="flex items-center gap-1 md:gap-2 text-slate-600 mb-1">
                    <Calendar className="w-3 h-3 md:w-5 md:h-5" />
                    <span className="text-xs md:text-sm font-medium">Date</span>
                  </div>
                  <p className="text-xs md:text-lg font-semibold text-slate-900">
                    {formatDate(selectedBooking.date)}
                  </p>
                </div>

                <div className="bg-slate-50 rounded-lg md:rounded-xl p-2 md:p-4 border border-slate-200">
                  <div className="flex items-center gap-1 md:gap-2 text-slate-600 mb-1">
                    <Clock className="w-3 h-3 md:w-5 md:h-5" />
                    <span className="text-xs md:text-sm font-medium">Time</span>
                  </div>
                  <p className="text-xs md:text-lg font-semibold text-slate-900">{selectedBooking.time}</p>
                </div>

                <div className="bg-gradient-to-br from-emerald-50 to-green-50 rounded-lg md:rounded-xl p-2 md:p-4 border border-emerald-200">
                  <div className="flex items-center gap-1 md:gap-2 text-emerald-700 mb-1">
                    <Wallet className="w-4 h-4 md:w-5 md:h-5" />
                    <span className="text-xs md:text-sm font-medium">Amount</span>
                  </div>
                  <p className="text-xl md:text-2xl font-bold text-emerald-600">₹{selectedBooking.amount}</p>
                </div>
              </div>

              <button
                onClick={() => setShowDetailsModal(false)}
                className="w-full bg-slate-100 hover:bg-slate-200 text-slate-700 py-2.5 md:py-3 rounded-lg md:rounded-xl font-semibold transition-all text-sm md:text-base"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Reschedule Modal */}
      {showRescheduleModal && selectedBooking && (
        <div className="fixed inset-0 bg-black/40 flex items-end md:items-center justify-center z-50">
          <div className="bg-white rounded-t-2xl md:rounded-2xl shadow-2xl w-full max-w-2xl pb-20 md:pb-0">
            <div className="bg-gradient-to-r from-[#0C1B33] to-[#1e3a5f] text-white p-3 md:p-6 rounded-t-2xl">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2 md:gap-3">
                  <div className="w-10 h-10 md:w-12 md:h-12 bg-white/20 backdrop-blur-sm rounded-lg md:rounded-xl flex items-center justify-center">
                    <Calendar className="w-5 h-5 md:w-6 md:h-6 text-white" />
                  </div>
                  <div>
                    <h2 className="text-base md:text-xl font-bold">Reschedule Booking</h2>
                    <p className="text-xs md:text-sm text-orange-100">Choose new date and time</p>
                  </div>
                </div>
                <button
                  onClick={() => setShowRescheduleModal(false)}
                  className="w-8 h-8 md:w-10 md:h-10 bg-white/20 hover:bg-white/30 rounded-lg md:rounded-xl flex items-center justify-center transition-all"
                >
                  <X className="w-4 h-4 md:w-5 md:h-5" />
                </button>
              </div>
            </div>

            <div className="p-3 md:p-6">
              <div className="bg-gradient-to-br from-blue-50 to-blue-50 rounded-lg md:rounded-xl p-2.5 md:p-5 mb-3 md:mb-6 border-2 border-slate-300">
                <p className="text-xs md:text-sm text-amber-700 mb-1">Current Service</p>
                <p className="text-base md:text-xl font-bold text-slate-900">
                  {getServiceName(selectedBooking.service)}
                </p>
                <div className="flex items-center gap-2 md:gap-4 mt-2 md:mt-3 text-xs md:text-sm text-slate-600">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-4 h-4" />
                    {formatDate(selectedBooking.date)}
                  </span>
                  <span className="flex items-center gap-1">
                    <Clock className="w-4 h-4" />
                    {selectedBooking.time}
                  </span>
                </div>
              </div>

              <div className="space-y-3 md:space-y-5">
                <div>
                  <label className="flex items-center gap-1 md:gap-2 text-xs md:text-sm font-medium text-slate-700 mb-1 md:mb-2">
                    <Calendar className="w-3 h-3 md:w-4 md:h-4" />
                    New Date
                  </label>
                  <input
                    type="date"
                    value={rescheduleDate}
                    onChange={(e) => setRescheduleDate(e.target.value)}
                    min={new Date().toISOString().split("T")[0]}
                    className="w-full border-2 border-slate-300 rounded-lg md:rounded-xl px-3 md:px-4 py-2 md:py-3 bg-white text-slate-900 focus:border-amber-500 focus:outline-none transition-colors text-sm md:text-base"
                  />
                </div>

                <div>
                  <label className="flex items-center gap-1 md:gap-2 text-xs md:text-sm font-medium text-slate-700 mb-1 md:mb-2">
                    <Clock className="w-3 h-3 md:w-4 md:h-4" />
                    New Time Slot
                  </label>
                  <select
                    value={rescheduleTime}
                    onChange={(e) => setRescheduleTime(e.target.value)}
                    className="w-full border-2 border-slate-300 rounded-lg md:rounded-xl px-3 md:px-4 py-2 md:py-3 bg-white text-slate-900 focus:border-amber-500 focus:outline-none transition-colors text-sm md:text-base"
                  >
                    <option value="">Select time slot</option>
                    <option value="9:00 AM – 11:00 AM">9:00 AM – 11:00 AM</option>
                    <option value="11:00 AM – 1:00 PM">11:00 AM – 1:00 PM</option>
                    <option value="1:00 PM – 3:00 PM">1:00 PM – 3:00 PM</option>
                    <option value="3:00 PM – 5:00 PM">3:00 PM – 5:00 PM</option>
                    <option value="5:00 PM – 7:00 PM">5:00 PM – 7:00 PM</option>
                  </select>
                </div>
              </div>

              <div className="flex gap-2 md:gap-3 mt-4 md:mt-8">
                <button
                  onClick={() => setShowRescheduleModal(false)}
                  className="flex-1 bg-slate-200 hover:bg-slate-300 text-slate-700 py-2.5 md:py-3 rounded-lg md:rounded-xl font-semibold transition-all text-sm md:text-base"
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    if (!rescheduleDate || !rescheduleTime) {
                      setToast({ message: "Please select date and time", type: "warning" });
                      return;
                    }

                    try {
                      const token = localStorage.getItem("token");
                      if (!token) {
                        setToast({ message: "Please login again", type: "error" });
                        return;
                      }

                      await api.updateBooking(token, selectedBooking._id, {
                        date: rescheduleDate,
                        time: rescheduleTime,
                      });

                      setToast({ message: "Booking rescheduled successfully!", type: "success" });
                      setShowRescheduleModal(false);
                      fetchBookings(token, "token");
                    } catch (error: any) {
                      setToast({ message: error.message || "Failed to reschedule booking", type: "error" });
                    }
                  }}
                  className="flex-1 bg-slate-200 hover:bg-slate-300 text-slate-700 py-2.5 md:py-3 rounded-lg md:rounded-xl font-semibold transition-all text-sm md:text-base"
                >
                  Confirm
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Rating Modal */}
      {showRatingModal && selectedBooking && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md overflow-hidden">
            <div className="bg-gradient-to-r from-yellow-500 to-orange-500 text-white p-4 md:p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 bg-white/20 backdrop-blur-sm rounded-xl flex items-center justify-center">
                    <Award className="w-5 h-5 text-white" />
                  </div>
                  <div>
                    <h2 className="text-lg font-bold">Rate {selectedBooking.service ? 'Service' : 'Product'}</h2>
                    <p className="text-xs text-orange-100">Share your experience</p>
                  </div>
                </div>
                <button
                  onClick={() => {
                    setShowRatingModal(false);
                    setRating(5);
                    setReviewText("");
                  }}
                  className="w-8 h-8 bg-white/20 hover:bg-white/30 rounded-lg flex items-center justify-center transition-all"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            <div className="p-4 md:p-5">
              <div className="bg-gradient-to-br from-yellow-50 to-orange-50 rounded-xl p-4 mb-4 border border-yellow-200">
                <p className="text-[10px] md:text-xs text-yellow-700 font-bold uppercase tracking-wider mb-1">{selectedBooking.service ? 'Service' : 'Product'}</p>
                <p className="text-base md:text-lg font-bold text-slate-900 leading-tight">
                  {selectedBooking.service ? getServiceName(selectedBooking.service) : selectedBooking.productName}
                </p>
                {selectedBooking.service ? (
                  <p className="text-xs md:text-sm text-slate-600 mt-1.5 font-medium">
                    Technician: <span className="text-slate-900">{selectedBooking.technician?.name || 'Assigning...'}</span>
                  </p>
                ) : (
                  <p className="text-xs md:text-sm text-slate-600 mt-1.5 font-medium">
                    Order ID: <span className="text-amber-600 font-mono">{selectedBooking.orderId || `ORD-${String(selectedBooking._id).slice(-8).toUpperCase()}`}</span>
                  </p>
                )}
              </div>

              <div className="mb-4">
                <label className="block text-xs md:text-sm font-semibold text-slate-700 mb-2">Rating</label>
                <div className="flex gap-1.5 justify-center">
                  {[1, 2, 3, 4, 5].map((r) => (
                    <button
                      key={r}
                      onClick={() => setRating(r)}
                      title={`${r} star${r > 1 ? "s" : ""}`}
                      className={`text-4xl md:text-5xl transition-all hover:scale-110 relative group ${r <= rating ? "text-yellow-500" : "text-slate-300"
                        }`}
                    >
                      ★
                      <span className="absolute -bottom-7 left-1/2 transform -translate-x-1/2 bg-slate-900 text-white text-[10px] px-2 py-0.5 rounded opacity-0 group-hover:opacity-100 transition-opacity whitespace-nowrap z-10">
                        {r === 1 ? "Poor" : r === 2 ? "Fair" : r === 3 ? "Good" : r === 4 ? "Very Good" : "Excellent"}
                      </span>
                    </button>
                  ))}
                </div>
                <p className="text-center text-[10px] md:text-xs text-slate-500 mt-2">
                  Hover over stars to see rating description
                </p>
              </div>

              <div className="mb-4">
                <label className="block text-xs md:text-sm font-semibold text-slate-700 mb-1.5">Review (Optional)</label>
                <textarea
                  value={reviewText}
                  onChange={(e) => setReviewText(e.target.value)}
                  placeholder="Share your experience..."
                  className="w-full border-2 border-slate-200 rounded-xl px-3 py-2 text-sm bg-white text-slate-900 placeholder-slate-400 focus:border-yellow-500 focus:outline-none transition-colors"
                  rows={3}
                />
              </div>

              <div className="flex gap-2.5">
                <button
                  onClick={() => {
                    setShowRatingModal(false);
                    setRating(5);
                    setReviewText("");
                  }}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-2.5 rounded-xl font-bold text-sm transition-all"
                >
                  Cancel
                </button>
                <button
                  onClick={async () => {
                    try {
                      const token = localStorage.getItem("token");
                      if (!token) {
                        setToast({ message: "Please login again", type: "error" });
                        return;
                      }

                      const endpoint = selectedBooking.service 
                        ? `/users/bookings/${selectedBooking._id}/rate`
                        : `/users/orders/${selectedBooking._id}/rate`;

                      await apiClient(
                        endpoint,
                        {
                          method: "POST",
                          headers: { "Content-Type": "application/json" },
                          body: JSON.stringify({ rating, review: reviewText }),
                        },
                        "token"
                      );

                      setToast({ message: "Thank you for your feedback!", type: "success" });
                      setShowRatingModal(false);
                      setRating(5);
                      setReviewText("");
                      
                      // Refresh both to be safe
                      fetchBookings(token, "token");
                      fetchOrders(token, "token");
                    } catch {
                      setToast({ message: "Failed to submit rating", type: "error" });
                    }
                  }}
                  className="flex-1 bg-gradient-to-r from-yellow-500 to-orange-500 text-white py-2.5 rounded-xl font-bold text-sm hover:shadow-lg transition-all"
                >
                  Submit Rating
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Cancel Booking Modal */}
      {showCancelModal && selectedBooking && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 md:p-8 w-full max-w-md">
            <div className="text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <X className="w-8 h-8 text-red-600" />
              </div>
              <h2 className="text-xl font-bold text-slate-900 mb-2">Cancel Booking</h2>
              <p className="text-slate-600 mb-2">Are you sure you want to cancel this booking?</p>
              <div className="bg-slate-50 rounded-lg p-4 mb-6 text-left">
                <p className="text-sm font-semibold text-slate-900">{getServiceName(selectedBooking.service)}</p>
                <p className="text-xs text-slate-600 mt-1">
                  {formatDate(selectedBooking.date)} at {selectedBooking.time}
                </p>
                <p className="text-xs text-slate-500 mt-1">Status: {selectedBooking.status}</p>
              </div>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowCancelModal(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-3 rounded-xl font-medium transition-colors"
                >
                  Keep Booking
                </button>
                <button
                  onClick={async () => {
                    try {
                      const token = localStorage.getItem("token");
                      if (!token) {
                        setToast({ message: "Please login again", type: "error" });
                        return;
                      }

                      await api.cancelBooking(token, selectedBooking._id);
                      setToast({ message: "Booking cancelled successfully", type: "success" });
                      setShowCancelModal(false);
                      fetchBookings(token, "token");
                    } catch (error: any) {
                      setToast({ message: error.message || "Failed to cancel booking", type: "error" });
                    }
                  }}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3 rounded-xl font-medium transition-colors"
                >
                  Cancel Booking
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Logout Modal */}
      {showLogoutModal && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-sm">
            <div className="text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <LogOut className="w-8 h-8 text-red-600" />
              </div>
              <h2 className="text-xl font-bold text-slate-900 mb-2">Confirm Logout</h2>
              <p className="text-slate-600 mb-6">Are you sure you want to logout?</p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowLogoutModal(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-3 rounded-xl font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={handleLogout}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3 rounded-xl font-medium transition-colors"
                >
                  Logout
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Mobile Bottom Navigation */}
      <MobileBottomNav />

      {/* Toast */}
      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}