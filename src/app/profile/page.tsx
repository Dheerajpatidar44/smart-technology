"use client";
import React, { useState, useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import {
  User,
  Mail,
  Phone,
  MapPin,
  Edit2,
  Save,
  X,
  Shield,
  LayoutDashboard,
  CalendarPlus,
  Layers,
  LogOut,
  CheckCircle2,
  Package,
  Crown,
  Camera,
} from "lucide-react";
import { api } from "@/lib/api";
import { apiClient } from "@/lib/apiClient";
import Toast from "@/components/Toast";
import LocationPicker from "@/components/LocationPicker";

export default function ProfilePage() {
  const router = useRouter();
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [user, setUser] = useState<any>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [profilePhoto, setProfilePhoto] = useState<string | null>(null);
  const [formData, setFormData] = useState({
    name: "",
    email: "",
    phone: "",
    address: "",
  });
  const [bookingsCount, setBookingsCount] = useState(0);
  const [toast, setToast] = useState<{
    message: string;
    type: "success" | "error" | "warning";
  } | null>(null);
  const [locationCoords, setLocationCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [showOtpVerification, setShowOtpVerification] = useState(false);
  const [otp, setOtp] = useState("");
  const [otpSent, setOtpSent] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [emailChanged, setEmailChanged] = useState(false);

  // ── Load user + bookings ──
  useEffect(() => {
    const userData = localStorage.getItem("user");
    const token = localStorage.getItem("token");
    if (userData && token) {
      const parsedUser = JSON.parse(userData);
      setUser(parsedUser);
      setFormData({
        name: parsedUser.name || "",
        email: parsedUser.email || "",
        phone: parsedUser.phone || "",
        address: parsedUser.address || "",
      });
      // Restore saved photo
      const savedPhoto = localStorage.getItem("profilePhoto");
      if (savedPhoto) setProfilePhoto(savedPhoto);

      const loadProfileAndBookings = async () => {
        try {
          const profileRes = await apiClient("/users/profile", {}, "token");
          if (profileRes.status === 403) {
            localStorage.removeItem("token");
            localStorage.removeItem("token_refresh");
            localStorage.removeItem("user");
            window.dispatchEvent(new Event("storage"));
            router.push("/?deactivated=true");
            return;
          }
          if (profileRes.ok) {
            const profile = await profileRes.json();
            if (profile.status === "Inactive") {
              localStorage.removeItem("token");
              localStorage.removeItem("token_refresh");
              localStorage.removeItem("user");
              window.dispatchEvent(new Event("storage"));
              router.push("/?deactivated=true");
              return;
            }
            setUser(profile);
            localStorage.setItem("user", JSON.stringify(profile));
          }
          const bookings = await api.getMyBookings(token);
          setBookingsCount(Array.isArray(bookings) ? bookings.length : 0);
        } catch (err) {
          console.error("Error loading profile/bookings:", err);
        }
      };
      loadProfileAndBookings();
    } else {
      router.push("/");
    }
  }, [router]);

  // ── Status check every 5 min ──
  useEffect(() => {
    if (!user) return;
    const checkStatus = setInterval(async () => {
      try {
        const currentToken = localStorage.getItem("token");
        if (!currentToken) return;
        const res = await apiClient("/users/profile", {}, "token");
        if (res.status === 403) {
          clearInterval(checkStatus);
          localStorage.removeItem("token");
          localStorage.removeItem("token_refresh");
          localStorage.removeItem("user");
          window.dispatchEvent(new Event("storage"));
          router.push("/?deactivated=true");
        } else {
          const data = await res.json();
          if (data.status === "Inactive") {
            clearInterval(checkStatus);
            localStorage.removeItem("token");
            localStorage.removeItem("token_refresh");
            localStorage.removeItem("user");
            window.dispatchEvent(new Event("storage"));
            router.push("/?deactivated=true");
          }
        }
      } catch (e) { }
    }, 300000);
    return () => clearInterval(checkStatus);
  }, [user, router]);

  // ── Refresh bookings count every 1 min ──
  useEffect(() => {
    if (!user) return;
    const refreshBookingsCount = setInterval(async () => {
      const currentToken = localStorage.getItem("token");
      if (!currentToken) return;
      try {
        const bookings = await api.getMyBookings(currentToken);
        setBookingsCount(Array.isArray(bookings) ? bookings.length : 0);
      } catch (err) {
        console.error("Error refreshing bookings count:", err);
      }
    }, 60000);
    return () => clearInterval(refreshBookingsCount);
  }, [user]);

  // ── Listen for storage events ──
  useEffect(() => {
    const onStorage = () => {
      try {
        const s = localStorage.getItem("user");
        if (s) {
          const parsed = JSON.parse(s);
          setUser(parsed);
          setFormData({
            name: parsed.name || "",
            email: parsed.email || "",
            phone: parsed.phone || "",
            address: parsed.address || "",
          });
        }
      } catch (e) {
        console.error("Failed to parse user from storage event", e);
      }
    };
    window.addEventListener("storage", onStorage);
    return () => window.removeEventListener("storage", onStorage);
  }, []);

  // ── Profile photo upload ──
  const handlePhotoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setToast({ message: "Please select a valid image file", type: "error" });
      return;
    }
    if (file.size > 5 * 1024 * 1024) {
      setToast({ message: "Image must be less than 5MB", type: "error" });
      return;
    }
    const reader = new FileReader();
    reader.onload = (ev) => {
      const result = ev.target?.result as string;
      setProfilePhoto(result);
      localStorage.setItem("profilePhoto", result);
      setToast({ message: "Profile photo updated!", type: "success" });
    };
    reader.readAsDataURL(file);
  };

  // ── OTP: Send ──
  const handleSendOTP = async () => {
    try {
      setVerifying(true);
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || ""}/otp/send-otp-email-change`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: formData.email }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setToast({ message: data.message || "Failed to send OTP", type: "error" });
        setVerifying(false);
        return;
      }
      setOtpSent(true);
      setToast({ message: "OTP sent to new email!", type: "success" });
      setVerifying(false);
    } catch {
      setToast({ message: "Failed to send OTP", type: "error" });
      setVerifying(false);
    }
  };

  // ── OTP: Verify ──
  const handleVerifyOTP = async () => {
    try {
      setVerifying(true);
      const res = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || ""}/otp/verify-otp-email-change`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email: formData.email, otp }),
        }
      );
      const data = await res.json();
      if (!res.ok) {
        setToast({ message: data.message || "Invalid OTP", type: "error" });
        setVerifying(false);
        return;
      }
      setToast({ message: "Email verified! Updating profile...", type: "success" });
      setShowOtpVerification(false);
      setOtpSent(false);
      setOtp("");
      await saveProfile();
      setVerifying(false);
    } catch {
      setToast({ message: "Failed to verify OTP", type: "error" });
      setVerifying(false);
    }
  };

  // ── Save profile ──
  const saveProfile = async () => {
    try {
      const token = localStorage.getItem("token");
      if (!token) {
        setToast({ message: "Please login again", type: "error" });
        return;
      }
      const updatedUser = await api.updateProfile(token, formData);
      localStorage.setItem("user", JSON.stringify(updatedUser));
      setUser(updatedUser);
      setIsEditing(false);
      setEmailChanged(false);
      window.dispatchEvent(new Event("storage"));
      setToast({ message: "Profile updated successfully!", type: "success" });
    } catch {
      setToast({ message: "Failed to update profile", type: "error" });
    }
  };

  const handleSave = async () => {
    if (formData.email !== user?.email) {
      setShowOtpVerification(true);
      setEmailChanged(true);
      return;
    }
    await saveProfile();
  };

  const handleCancel = () => {
    setFormData({
      name: user?.name || "",
      email: user?.email || "",
      phone: user?.phone || "",
      address: user?.address || "",
    });
    setIsEditing(false);
    setShowOtpVerification(false);
    setOtpSent(false);
    setOtp("");
    setEmailChanged(false);
  };

  const handleLogout = () => {
    localStorage.removeItem("token");
    localStorage.removeItem("token_refresh");
    localStorage.removeItem("user");
    window.dispatchEvent(new Event("storage"));
    router.push("/");
  };

  const isActive = user?.status === "Active";
  const memberSince = new Date(user?.createdAt || Date.now()).toLocaleDateString(
    "en-US",
    { month: "short", year: "numeric" }
  );

  // ── Sidebar nav ──
  const navItems = [
    {
      label: "Dashboard",
      icon: <LayoutDashboard className="w-5 h-5" />,
      onClick: () => router.push("/dashboard"),
    },
    {
      label: "Book Service",
      icon: <CalendarPlus className="w-5 h-5" />,
      onClick: () => router.push("/book"),
    },
    {
      label: "Services",
      icon: <Layers className="w-5 h-5" />,
      onClick: () => router.push("/services"),
    },
    {
      label: "Logout",
      icon: <LogOut className="w-5 h-5" />,
      onClick: handleLogout,
      danger: true,
    },
  ];

  // ── Skeleton loader ──
  if (!user) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 flex items-center justify-center p-6">
        <div className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl overflow-hidden flex animate-pulse">
          <div className="w-56 bg-slate-100 p-6 flex flex-col gap-4">
            <div className="h-6 w-32 bg-slate-200 rounded mb-6" />
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-10 bg-slate-200 rounded-xl" />
            ))}
          </div>
          <div className="flex-1 p-8 space-y-6">
            <div className="h-56 bg-slate-100 rounded-2xl" />
            <div className="h-20 bg-slate-100 rounded-2xl" />
            <div className="h-48 bg-slate-100 rounded-2xl" />
            <div className="h-28 bg-slate-100 rounded-2xl" />
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 flex items-start justify-center p-4 md:p-8 pb-20 md:pb-8">
      <div className="w-full max-w-5xl bg-white rounded-3xl shadow-2xl overflow-hidden flex flex-col md:flex-row">

        {/* ══════════════════════════════════
            SIDEBAR
        ══════════════════════════════════ */}
        <aside className="w-full md:w-56 bg-white border-b md:border-b-0 md:border-r border-slate-100 flex md:flex-col">
          {/* Header */}
          <div className="hidden md:flex items-center gap-3 px-5 py-6 border-b border-slate-100">
            <div className="w-9 h-9 rounded-full bg-gradient-to-br from-[#0C1B33] to-[#1e3a5f] flex items-center justify-center">
              <User className="w-4 h-4 text-white" />
            </div>
            <span className="text-sm font-bold text-slate-800">My Profile</span>
          </div>

          {/* Nav links */}
          <nav className="flex md:flex-col overflow-x-auto md:overflow-visible px-3 md:px-3 py-2 md:py-4 gap-1 w-full">
            {navItems.map((item) => (
              <button
                key={item.label}
                onClick={item.onClick}
                className={`flex items-center gap-3 px-4 py-3 rounded-xl text-sm font-semibold transition-all whitespace-nowrap
                  ${item.danger
                    ? "text-red-500 hover:bg-red-50"
                    : "text-slate-600 hover:bg-blue-50 hover:text-[#0C1B33]"
                  }`}
              >
                <span className={item.danger ? "text-red-400" : "text-slate-400"}>
                  {item.icon}
                </span>
                {item.label}
              </button>
            ))}
          </nav>
        </aside>

        {/* ══════════════════════════════════
            MAIN CONTENT
        ══════════════════════════════════ */}
        <main className="flex-1 flex flex-col relative bg-slate-50/50 overflow-hidden ">

          {/* Integrated Mesh Gradient Background */}
          <div className="absolute top-0 left-0 right-0 h-[400px] pointer-events-none" style={{
            background: `radial-gradient(circle at 50% -10%, rgba(5, 26, 54, 0.15) 0%, transparent 60%),
                         radial-gradient(circle at 100% 10%, rgba(8, 78, 158, 0.12) 0%, transparent 50%),
                         radial-gradient(circle at 0% 15%, rgba(25, 118, 210, 0.1) 0%, transparent 50%),
                         linear-gradient(to bottom, #f8fafc, transparent)`
          }} />

          <div className="flex-1 overflow-y-auto relative z-10">
            {/* ── PROFILE HEADER ── */}
            <div className="flex flex-col items-center pt-4 pb-1 px-6">
              {/* Avatar with camera upload */}
              <div className="relative mb-4">
                <div className="w-24 h-24 md:w-28 md:h-28 rounded-full border-4 border-white shadow-xl overflow-hidden bg-gradient-to-br from-[#1e3a5f] to-[#0C1B33] flex items-center justify-center">
                  {profilePhoto ? (
                    <img
                      src={profilePhoto}
                      alt="Profile"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="text-white text-4xl font-bold select-none">
                      {user?.name?.charAt(0)?.toUpperCase() || "U"}
                    </span>
                  )}
                </div>

                <button
                  onClick={() => fileInputRef.current?.click()}
                  className="absolute bottom-0 right-0 w-8 h-8 bg-white rounded-full shadow-lg flex items-center justify-center border-2 border-[#1565c0] hover:bg-blue-50 transition-all hover:scale-110 active:scale-95"
                  title="Change profile photo"
                >
                  <Camera className="w-4 h-4 text-[#1565c0]" />
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept="image/*"
                  className="hidden"
                  onChange={handlePhotoChange}
                />
              </div>

              <h1 className="text-2xl md:text-3xl font-bold text-slate-800 mb-1">
                {user?.name || "User"}
              </h1>
              <p className="text-slate-500 text-sm mb-1 font-medium">
                @{user?.name?.toLowerCase().replace(/\s+/g, "") || "user"}
              </p>
              <p className="text-slate-400 text-xs mb-5 text-center">
                {user?.email || ""}
              </p>

              {/* Active badge */}
              {/* <button
                className={`inline-flex items-center gap-2 px-6 py-2 rounded-full text-xs font-bold transition-all shadow-sm border border-slate-200 bg-white hover:shadow-md
                  ${isActive ? "text-emerald-500" : "text-red-500"}`}
              >
                <span
                  className={`w-2 h-2 rounded-full animate-pulse ${isActive ? "bg-emerald-500" : "bg-red-500"
                    }`}
                />
                {isActive ? "Active Member" : "Inactive Account"}
              </button> */}
            </div>

            {/* ── MAIN BODY CONTENT ── */}
            <div className="px-5 md:px-8 pb-10 space-y-4">

              {/* ── Account Status ── */}
              <div className="bg-white rounded-3xl border border-slate-100 shadow-sm p-6">
                <h3 className="font-bold text-slate-800 text-base mb-5 px-1">Account Status</h3>
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                  {[
                    { label: "Member Since", value: memberSince, highlight: false },
                    { label: "Total Bookings", value: bookingsCount, highlight: false },
                    {
                      label: "Status",
                      value: user?.status || "Active",
                      highlight: true,
                      active: isActive,
                    },
                  ].map((s) => (
                    <div
                      key={s.label}
                      className="bg-slate-50 rounded-2xl p-4 text-center border border-slate-50 hover:border-slate-200 transition-colors"
                    >
                      <div
                        className={`text-xl font-bold mb-1 ${s.highlight
                          ? s.active
                            ? "text-emerald-500"
                            : "text-red-500"
                          : "text-slate-800"
                          }`}
                      >
                        {s.value}
                      </div>
                      <div className="text-slate-400 text-xs font-semibold uppercase tracking-wider">{s.label}</div>
                    </div>
                  ))}
                </div>
              </div>

              {/* ── Profile Information ── */}
              <div className="bg-white rounded-2xl border border-slate-200 shadow-sm p-6">
                <div className="flex items-center justify-between mb-5">
                  <h2 className="text-base font-bold text-slate-900">
                    Profile Information
                  </h2>
                  {!isEditing && (
                    <button
                      onClick={() => setIsEditing(true)}
                      className="w-8 h-8 rounded-lg bg-slate-100 hover:bg-blue-100 text-slate-500 hover:text-[#0C1B33] flex items-center justify-center transition-all"
                    >
                      <Edit2 className="w-4 h-4" />
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  {/* Full Name */}
                  <div>
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">
                      <User className="w-3.5 h-3.5" /> Full Name
                    </label>
                    {isEditing ? (
                      <input
                        type="text"
                        value={formData.name}
                        onChange={(e) =>
                          setFormData({ ...formData, name: e.target.value })
                        }
                        className="w-full border-2 border-slate-300 rounded-xl px-4 py-2.5 text-slate-900 focus:border-[#1565c0] focus:outline-none transition-colors text-sm"
                      />
                    ) : (
                      <p className="text-slate-800 font-medium px-1 py-1 rounded-sm text-sm">
                        {user?.name || "Not provided"}
                      </p>
                    )}
                  </div>

                  {/* Email */}
                  <div>
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">
                      <Mail className="w-3.5 h-3.5" /> Email Address
                    </label>
                    {isEditing ? (
                      <div>
                        <input
                          type="email"
                          value={formData.email}
                          onChange={(e) =>
                            setFormData({ ...formData, email: e.target.value })
                          }
                          className="w-full border-2 border-slate-300 rounded-xl px-4 py-2.5 text-slate-900 focus:border-[#1565c0] focus:outline-none transition-colors text-sm"
                        />
                        {formData.email !== user?.email && (
                          <p className="text-xs text-amber-600 flex items-center gap-1 mt-1">
                            <Shield className="w-3 h-3" /> OTP verification required
                          </p>
                        )}
                      </div>
                    ) : (
                      <p className="text-slate-800 font-medium px-1 py-1 rounded-sm text-sm truncate">
                        {user?.email || "Not provided"}
                      </p>
                    )}
                  </div>

                  {/* Phone */}
                  <div>
                    <label className="flex items-center gap-2 text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">
                      <Phone className="w-3.5 h-3.5" /> Phone Number
                    </label>
                    {isEditing ? (
                      <input
                        type="tel"
                        value={formData.phone}
                        onChange={(e) =>
                          setFormData({ ...formData, phone: e.target.value })
                        }
                        placeholder="+91 98765 43210"
                        className="w-full border-2 border-slate-300 rounded-xl px-4 py-2.5 text-slate-900 focus:border-[#1565c0] focus:outline-none transition-colors text-sm"
                      />
                    ) : (
                      <p className="text-slate-800 font-medium px-1 py-1 rounded-sm text-sm">
                        {formData.phone || "Not provided"}
                      </p>
                    )}
                  </div>

                  {/* Address */}
                  <div>
                    {isEditing ? (
                      <LocationPicker
                        address={formData.address}
                        setAddress={(addr) =>
                          setFormData({ ...formData, address: addr })
                        }
                        onLocationSelect={(lat, lng) =>
                          setLocationCoords({ lat, lng })
                        }
                      />
                    ) : (
                      <>
                        <label className="flex items-center gap-2 text-xs font-semibold text-slate-400 uppercase tracking-wide mb-2">
                          <MapPin className="w-3.5 h-3.5" /> Address
                        </label>
                        <p className="text-slate-800 font-medium px-1 py-1 rounded-sm text-sm">
                          {formData.address || "Not provided"}
                        </p>
                      </>
                    )}
                  </div>
                </div>

                {/* Save / Cancel */}
                {isEditing && !showOtpVerification && (
                  <div className="flex gap-3 mt-6 pt-5 border-t border-slate-100">
                    <button
                      onClick={handleSave}
                      className="flex-1 bg-gradient-to-r from-[#0C1B33] to-[#1e3a5f] text-white py-3 rounded-xl font-semibold flex items-center justify-center gap-2 hover:shadow-lg transition-all text-sm"
                    >
                      <Save className="w-4 h-4" />
                      Save Changes
                    </button>
                    <button
                      onClick={handleCancel}
                      className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all text-sm"
                    >
                      <X className="w-4 h-4" />
                      Cancel
                    </button>
                  </div>
                )}

                {/* OTP Verification panel */}
                {showOtpVerification && (
                  <div className="mt-6 p-6 bg-gradient-to-br from-blue-50 to-indigo-50 rounded-xl border-2 border-blue-200">
                    <div className="flex items-center gap-2 mb-3">
                      <Shield className="w-5 h-5 text-blue-600" />
                      <h3 className="font-bold text-slate-900">Verify New Email</h3>
                    </div>
                    <p className="text-sm text-slate-600 mb-4">
                      We need to verify your new email:{" "}
                      <span className="font-semibold">{formData.email}</span>
                    </p>
                    {!otpSent ? (
                      <button
                        onClick={handleSendOTP}
                        disabled={verifying}
                        className="w-full bg-blue-600 hover:bg-blue-700 text-white py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                      >
                        <Mail className="w-5 h-5" />
                        {verifying ? "Sending..." : "Send OTP"}
                      </button>
                    ) : (
                      <div className="space-y-3">
                        <label className="text-sm font-medium text-slate-700 block">
                          Enter 6-digit OTP
                        </label>
                        <input
                          type="tel"
                          inputMode="numeric"
                          pattern="[0-9]*"
                          value={otp}
                          onChange={(e) =>
                            setOtp(e.target.value.replace(/\D/g, "").slice(0, 6))
                          }
                          maxLength={6}
                          placeholder="000000"
                          className="w-full border-2 border-blue-300 rounded-xl px-4 py-3 text-center text-2xl tracking-widest font-bold focus:border-blue-500 focus:outline-none text-slate-900 bg-white"
                        />
                        <div className="flex gap-2">
                          <button
                            onClick={handleVerifyOTP}
                            disabled={verifying || otp.length !== 6}
                            className="flex-1 bg-green-600 hover:bg-green-700 text-white py-3 rounded-xl font-semibold flex items-center justify-center gap-2 transition-all disabled:opacity-50"
                          >
                            <CheckCircle2 className="w-5 h-5" />
                            {verifying ? "Verifying..." : "Verify & Save"}
                          </button>
                          <button
                            onClick={() => { setOtpSent(false); setOtp(""); }}
                            className="px-6 py-3 bg-blue-100 hover:bg-blue-200 text-blue-700 rounded-xl font-semibold transition-all border-2 border-blue-300"
                          >
                            Resend
                          </button>
                        </div>
                      </div>
                    )}
                    <button
                      onClick={handleCancel}
                      className="w-full mt-3 text-sm text-slate-600 hover:text-slate-900 underline"
                    >
                      Cancel email change
                    </button>
                  </div>
                )}
              </div>
            </div>
          </div>
        </main>
      </div>

      {/* Toast notification */}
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
