"use client";
import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { api } from "@/lib/api";
import { sessionManager } from "@/lib/sessionManager";
import Toast from "@/components/Toast";
import ForgotPasswordModal from "@/components/ForgotPasswordModal";
import React from "react";

function LoginForm() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [showForgotPassword, setShowForgotPassword] = useState(false);
  const router = useRouter();
  const searchParams = useSearchParams();
  const [toast, setToast] = React.useState<{ message: string; type: "success" | "error" | "warning" } | null>(null);

  useEffect(() => {
    const expired = searchParams.get('expired');
    const message = searchParams.get('message');
    const unauthorized = searchParams.get('unauthorized');

    if (expired === 'true' && message) {
      setErrorMessage(decodeURIComponent(message));
    } else if (unauthorized === 'true') {
      setErrorMessage('Please login to access admin panel');
    }
  }, [searchParams]);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      setLoading(true);
      const res = await api.adminLogin(email, password);
      if (!res || res.message) {
        setToast({ message: res?.message || 'Login failed', type: 'error' });
        return;
      }

      // save token with timestamp using session manager
      if (typeof window !== "undefined") {
        sessionManager.storeToken('admin', res.token);
        if (res.refreshToken) {
          localStorage.setItem("adminToken_refresh", res.refreshToken);
        }
        localStorage.setItem("adminUser", JSON.stringify(res.admin || {}));
        // notify other components in this window/tab that adminUser changed
        window.dispatchEvent(new Event('storage'));
      }

      router.push("/admin/dashboard");
    } catch (err) {
      console.error(err);
      setToast({ message: 'Login failed', type: 'error' });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-slate-100 to-slate-200">
      <div className="bg-gradient-to-br from-slate-600 to-slate-700 rounded-2xl shadow-2xl p-8 w-full max-w-sm">
        <div className="flex flex-col items-center mb-2">
          <div className="w-24 h-24 bg-white rounded-full flex items-center justify-center mb-3 shadow-lg">
            <img src="/LOGO1.png" alt="SmartTechInfo Logo" className="w-14" />
          </div>
          <h1 className="text-white text-2xl font-semibold">Welcome to</h1>
          <p className="text-white text-sm">SmartTechInfo</p>
        </div>

        <div className="text-center mb-4">
          <p className="text-white text-sm">We truly value your trust.</p>
        </div>

        <form onSubmit={handleLogin} className="space-y-4">
          <div>
            <label className="text-white text-xs flex items-center gap-1 mb-2">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path d="M2.003 5.884L10 9.882l7.997-3.998A2 2 0 0016 4H4a2 2 0 00-1.997 1.884z" />
                <path d="M18 8.118l-8 4-8-4V14a2 2 0 002 2h12a2 2 0 002-2V8.118z" />
              </svg>
              Email address
            </label>
            <input
              type="email"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="Your.email@mail.com"
              className="w-full px-4 py-2 rounded-lg bg-transparent border border-white/30 text-white placeholder-white/50 focus:outline-none focus:border-white"
              required
            />
          </div>

          <div>
            <label className="text-white text-xs flex items-center gap-1 mb-2">
              <svg className="w-4 h-4" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M5 9V7a5 5 0 0110 0v2a2 2 0 012 2v5a2 2 0 01-2 2H5a2 2 0 01-2-2v-5a2 2 0 012-2zm8-2v2H7V7a3 3 0 016 0z" clipRule="evenodd" />
              </svg>
              Password
            </label>
            <div className="relative">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="••••••••••"
                className="w-full px-4 py-2 rounded-lg bg-transparent border border-white/30 text-white placeholder-white/50 focus:outline-none focus:border-white"
                required
              />
              <button
                type="button"
                onClick={() => setShowPassword(!showPassword)}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-900 hover:text-gray-300"
              >
                {showPassword ? (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13.875 18.825A10.05 10.05 0 0112 19c-4.478 0-8.268-2.943-9.543-7a9.97 9.97 0 011.563-3.029m5.858.908a3 3 0 114.243 4.243M9.878 9.878l4.242 4.242M9.88 9.88l-3.29-3.29m7.532 7.532l3.29 3.29M3 3l3.59 3.59m0 0A9.953 9.953 0 0112 5c4.478 0 8.268 2.943 9.543 7a10.025 10.025 0 01-4.132 5.411m0 0L21 21" />
                  </svg>
                ) : (
                  <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M15 12a3 3 0 11-6 0 3 3 0 016 0z" />
                    <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M2.458 12C3.732 7.943 7.523 5 12 5c4.478 0 8.268 2.943 9.542 7-1.274 4.057-5.064 7-9.542 7-4.477 0-8.268-2.943-9.542-7z" />
                  </svg>
                )}
              </button>
            </div>
          </div>

          {errorMessage && (
            <div className="bg-red-500/20 border border-red-500/50 rounded-lg p-3 text-sm text-white">
              <div className="flex items-center gap-2">
                <svg className="w-4 h-4" viewBox="0 0 24 24" fill="currentColor">
                  <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm1 15h-2v-2h2v2zm0-4h-2V7h2v6z" />
                </svg>
                {errorMessage}
              </div>
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full bg-slate-900 hover:bg-slate-800 text-white font-medium py-2 px-6 rounded-full transition-colors disabled:opacity-60"
          >
            {loading ? 'Signing in...' : 'Login'}
          </button>

          <button
            type="button"
            onClick={() => setShowForgotPassword(true)}
            className="w-full text-white text-sm underline hover:text-blue-300 transition-colors mt-1"
          >
            Forgot Password?
          </button>
        </form>
      </div>

      {showForgotPassword && (
        <ForgotPasswordModal
          role="admin"
          onClose={() => setShowForgotPassword(false)}
        />
      )}

      {toast && (
        <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />
      )}
    </div>
  );
}

export default function AdminLoginPage() {
  return (
    <Suspense fallback={<div className="min-h-screen flex items-center justify-center"><div className="text-slate-600">Loading...</div></div>}>
      <LoginForm />
    </Suspense>
  );
}



