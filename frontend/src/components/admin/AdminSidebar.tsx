"use client"
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useState, useEffect, useRef } from "react";
import { createPortal } from "react-dom";
import Image from "next/image";
import logo from "../../assets/logo.jpeg";

const navItems = [
  { key: "dashboard", label: "Dashboard", href: "/admin/dashboard" },
  { key: "bookings", label: "Bookings", href: "/admin/bookings" },
  { key: "orders", label: "Orders", href: "/admin/orders" },
  { key: "services", label: "Services", href: "/admin/services" },
  { key: "products", label: "Products", href: "/admin/products" },
  { key: "technicians", label: "Technicians", href: "/admin/technicians" },
  { key: "users", label: "Users", href: "/admin/users" },
  { key: "ratings", label: "Ratings", href: "/admin/ratings" },
  { key: "contacts", label: "Contacts", href: "/admin/contacts" },
  { key: "analytics", label: "Analytics", href: "/admin/analytics" },
];

export default function AdminSidebar() {
  const pathname = usePathname() || "/admin";
  const router = useRouter();
  const [showLogoutPopup, setShowLogoutPopup] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const navRef = useRef<HTMLElement>(null);
  const activeItemRef = useRef<HTMLButtonElement>(null);

  // Auto-scroll to active item on mount and pathname change
  useEffect(() => {
    if (activeItemRef.current && navRef.current) {
      const activeElement = activeItemRef.current;
      const navContainer = navRef.current;
      
      // Calculate if the active item is visible
      const containerRect = navContainer.getBoundingClientRect();
      const activeRect = activeElement.getBoundingClientRect();
      
      if (activeRect.bottom > containerRect.bottom || activeRect.top < containerRect.top) {
        activeElement.scrollIntoView({
          behavior: 'smooth',
          block: 'center'
        });
      }
    }
  }, [pathname]);

  return (
    <>
      {/* Mobile Menu Button - Only show when closed */}
      {!isMobileMenuOpen && (
        <button
          onClick={() => setIsMobileMenuOpen(true)}
          className="lg:hidden fixed top-4 left-4 z-50 w-10 h-10 bg-white rounded-lg shadow-lg flex items-center justify-center border border-slate-200"
          aria-label="Open menu"
        >
          <svg className="w-6 h-6 text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
          </svg>
        </button>
      )}

      {/* Mobile Overlay */}
      {isMobileMenuOpen && (
        <div
          className="lg:hidden fixed inset-0 bg-black/50 z-40"
          onClick={() => setIsMobileMenuOpen(false)}
        />
      )}

      {/* Sidebar */}
      <aside className={`
        fixed lg:sticky top-0 h-screen bg-white border-r border-slate-200 p-6 shadow-sm z-40 transition-transform duration-300
        w-72
        ${isMobileMenuOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'}
      `}>
      {/* Close button inside sidebar - Only on mobile */}
      {isMobileMenuOpen && (
        <button
          onClick={() => setIsMobileMenuOpen(false)}
          className="lg:hidden absolute top-4 right-4 w-8 h-8 bg-slate-100 hover:bg-slate-200 rounded-lg flex items-center justify-center transition-colors"
          aria-label="Close menu"
        >
          <svg className="w-5 h-5 text-slate-700" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      )}

      <div className="mb-8 flex items-center gap-3 pb-6 border-b border-slate-100">
        <div className="flex items-center">
          <Image src={logo} alt="SmartTech logo" className="h-12 w-12 rounded-xl object-cover shadow-md" />
        </div>
        <div>
          <div className="text-2xl font-bold bg-gradient-to-r from-slate-900 to-slate-700 bg-clip-text text-transparent">SmartTech</div>
          <div className="text-xs text-slate-500 mt-0.5">Admin Panel</div>
        </div>
      </div>

      <nav ref={navRef} className="space-y-2 overflow-y-auto" style={{ maxHeight: 'calc(100vh - 240px)' }}>
        {navItems.map((item) => {
          const active = pathname === item.href || pathname === item.href + "/" || pathname.startsWith(item.href + "/");
          return (
            <button
              key={item.key}
              ref={active ? activeItemRef : null}
              onClick={() => {
                router.push(item.href);
                setIsMobileMenuOpen(false);
              }}
              className={
                `w-full text-left flex items-center gap-3 px-4 py-3 rounded-xl transition-all text-sm font-medium ` +
                (active
                  ? "bg-gradient-to-r from-[#0b3b5c] to-[#1d4b6b] text-white"
                  : "text-slate-700 hover:bg-slate-50")
              }
              aria-current={active ? "page" : undefined}
            >
              <span className="w-6 h-6 flex items-center justify-center">
                {getIcon(item.key, active)}
              </span>
              <span className="truncate">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <div className="absolute bottom-4 left-6 right-6 space-y-1">
        <div className="border-t border-slate-100 pt-2">
          <button
            onClick={() => {
              router.push("/admin/profile");
              setIsMobileMenuOpen(false);
            }}
            className={
              `w-full text-left flex items-center gap-3 px-4 py-2 rounded-xl transition-all text-sm font-medium ` +
              ((pathname === "/admin/profile" || pathname === "/admin/profile/" || pathname.startsWith("/admin/profile/"))
                ? "bg-gradient-to-r from-[#0b3b5c] to-[#1d4b6b] text-white"
                : "text-slate-700 hover:bg-slate-50")
            }
          >
            <span className="w-6 h-6 flex items-center justify-center">
              {getIcon("profile", pathname === "/admin/profile" || pathname === "/admin/profile/" || pathname.startsWith("/admin/profile/"))}
            </span>
            <span>Profile</span>
          </button>
        </div>
        
        <button
          onClick={() => {
            setShowLogoutPopup(true);
            setIsMobileMenuOpen(false);
          }}
          className="w-full text-left flex items-center gap-3 px-4 py-2 rounded-xl transition-all text-sm font-medium text-red-600 hover:bg-red-50"
        >
          <span className="w-6 h-6 flex items-center justify-center">
            <svg className="w-5 h-5" viewBox="0 0 24 24" fill="currentColor">
              <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z" />
            </svg>
          </span>
          <span>Logout</span>
        </button>
      </div>

      {showLogoutPopup &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
            <div className="bg-gradient-to-br from-slate-600 to-slate-700 rounded-2xl shadow-2xl p-8 w-full max-w-sm mx-4">
              <div className="flex flex-col items-center mb-6">
                <div className="w-16 h-16 bg-white rounded-full flex items-center justify-center mb-4">
                  <svg className="w-8 h-8 text-red-600" viewBox="0 0 24 24" fill="currentColor">
                    <path d="M17 7l-1.41 1.41L18.17 11H8v2h10.17l-2.58 2.58L17 17l5-5zM4 5h8V3H4c-1.1 0-2 .9-2 2v14c0 1.1.9 2 2 2h8v-2H4V5z" />
                  </svg>
                </div>
                <h2 className="text-white text-xl font-semibold">Confirm Logout</h2>
                <p className="text-white/70 text-sm mt-2 text-center">Are you sure you want to logout?</p>
              </div>

              <div className="flex gap-3">
                <button
                  onClick={() => setShowLogoutPopup(false)}
                  className="flex-1 bg-white/10 hover:bg-white/20 text-white font-medium py-2 px-4 rounded-full transition-colors border border-white/30"
                >
                  Cancel
                </button>
                <button
                  onClick={() => {
                    // clear client auth and redirect to admin login route
                    try {
                      if (typeof window !== "undefined") {
                            // Only clear admin session keys to avoid logging out the regular user
                            localStorage.removeItem("adminToken");
                            localStorage.removeItem("adminToken_refresh");
                            localStorage.removeItem("adminUser");
                            // notify other components/tabs
                            window.dispatchEvent(new Event('storage'));
                      }
                    } catch (e) {
                      console.warn("Failed to clear local storage on logout", e);
                    }
                    setShowLogoutPopup(false);
                    router.push("/admin/login");
                  }}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white font-medium py-2 px-4 rounded-full transition-colors"
                >
                  Logout
                </button>
              </div>
            </div>
          </div>,
          document.body
        )}
    </aside>
    </>
  );
}

function getIcon(key: string, active: boolean) {
  const color = active ? "text-white" : "text-slate-500";
  switch (key) {
    case "dashboard":
      return (
        <svg className={`${color} w-5 h-5`} viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
          <path d="M3 13h8V3H3v10zm0 8h8v-6H3v6zM13 21h8V11h-8v10zm0-18v6h8V3h-8z" />
        </svg>
      );
    case "bookings":
      return (
        <svg className={`${color} w-5 h-5`} viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
          <path d="M19 3h-1V1h-2v2H8V1H6v2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zm0 16H5V8h14v11z" />
        </svg>
      );
    case "orders":
      return (
        <svg className={`${color} w-5 h-5`} viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
          <path d="M7 18c-1.1 0-1.99.9-1.99 2S5.9 22 7 22s2-.9 2-2-.9-2-2-2zM1 2v2h2l3.6 7.59-1.35 2.45c-.16.28-.25.61-.25.96 0 1.1.9 2 2 2h12v-2H7.42c-.14 0-.25-.11-.25-.25l.03-.12.9-1.63h7.45c.75 0 1.41-.41 1.75-1.03l3.58-6.49A1.003 1.003 0 0020 4H5.21l-.94-2H1zm16 16c-1.1 0-1.99.9-1.99 2s.89 2 1.99 2 2-.9 2-2-.9-2-2-2z" />
        </svg>
      );
    case "technicians":
      return (
        <svg className={`${color} w-5 h-5`} viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 12a5 5 0 1 0 0-10 5 5 0 0 0 0 10zm6 2h-2a4 4 0 0 0-8 0H6a6 6 0 0 0-6 6v1h24v-1a6 6 0 0 0-6-6z" />
        </svg>
      );
    case "users":
      return (
        <svg className={`${color} w-5 h-5`} viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
          <path d="M16 11c1.66 0 2.99-1.34 2.99-3S17.66 5 16 5s-3 1.34-3 3 1.34 3 3 3zM8 11c1.66 0 3-1.34 3-3S9.66 5 8 5 5 6.34 5 8s1.34 3 3 3zm0 2c-2.33 0-7 1.17-7 3.5V20h14v-3.5C15 14.17 10.33 13 8 13zm8 0c-.29 0-.62.02-.97.05 1.16.84 1.97 1.97 1.97 3.45V20h6v-3.5C23 14.17 18.33 13 16 13z" />
        </svg>
      );
    case "services":
      return (
        <svg className={`${color} w-5 h-5`} viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
          <path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z" />
        </svg>
      );
    case "products":
      return (
        <svg className={`${color} w-5 h-5`} viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
          <path d="M20 2H4c-1 0-2 .9-2 2v3.01c0 .72.43 1.34 1 1.69V20c0 1.1 1.1 2 2 2h14c.9 0 2-.9 2-2V8.7c.57-.35 1-.97 1-1.69V4c0-1.1-1-2-2-2zm-5 12H9v-2h6v2zm5-7H4V4h16v3z" />
        </svg>
      );
    case "ratings":
      return (
        <svg className={`${color} w-5 h-5`} viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
          <path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01L12 2z" />
        </svg>
      );
    case "contacts":
      return (
        <svg className={`${color} w-5 h-5`} viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
          <path d="M20 4H4c-1.1 0-2 .9-2 2v12c0 1.1.9 2 2 2h16c1.1 0 2-.9 2-2V6c0-1.1-.9-2-2-2zm0 4l-8 5-8-5V6l8 5 8-5v2z" />
        </svg>
      );
    case "analytics":
      return (
        <svg className={`${color} w-5 h-5`} viewBox="0 0 24 24" fill="currentColor" xmlns="http://www.w3.org/2000/svg">
          <path d="M3 13h4v8H3v-8zm7-6h4v14h-4V7zm7-4h4v18h-4V3z" />
        </svg>
      );
    case "profile":
      return (
        <svg className={`${color} w-5 h-5`} viewBox="0 0 24 24" fill="currentColor">
          <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm0 3c1.66 0 3 1.34 3 3s-1.34 3-3 3-3-1.34-3-3 1.34-3 3-3zm0 14.2c-2.5 0-4.71-1.28-6-3.22.03-1.99 4-3.08 6-3.08 1.99 0 5.97 1.09 6 3.08-1.29 1.94-3.5 3.22-6 3.22z" />
        </svg>
      );
    default:
      return null;
  }
}
