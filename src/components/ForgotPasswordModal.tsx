"use client";
import { useState } from "react";
import { X, Mail, KeyRound, Lock } from "lucide-react";
import Toast from "./Toast";

interface ForgotPasswordModalProps {
  onClose: () => void;
  role: "admin" | "technician";
}

export default function ForgotPasswordModal({ onClose, role }: ForgotPasswordModalProps) {
  const [step, setStep] = useState(1);
  const [email, setEmail] = useState("");
  const [otp, setOtp] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "warning" } | null>(null);

  const handleSendOTP = async () => {
    if (!email) {
      setToast({ message: "Please enter your email", type: "warning" });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/password-reset/send-reset-otp`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, role }),
      });

      const data = await res.json();

      if (!res.ok) {
        setToast({ message: data.message || "Failed to send OTP", type: "error" });
        return;
      }

      setToast({ message: "OTP sent to your email!", type: "success" });
      setStep(2);
    } catch (error) {
      setToast({ message: "Failed to send OTP", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const handleResetPassword = async () => {
    if (!otp || !newPassword || !confirmPassword) {
      setToast({ message: "Please fill all fields", type: "warning" });
      return;
    }

    if (newPassword !== confirmPassword) {
      setToast({ message: "Passwords do not match", type: "error" });
      return;
    }

    if (newPassword.length < 6) {
      setToast({ message: "Password must be at least 6 characters", type: "warning" });
      return;
    }

    setLoading(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/password-reset/reset-password`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, otp, newPassword, role }),
      });

      const data = await res.json();

      if (!res.ok) {
        setToast({ message: data.message || "Failed to reset password", type: "error" });
        return;
      }

      setToast({ message: "Password reset successfully!", type: "success" });
      setTimeout(() => onClose(), 2000);
    } catch (error) {
      setToast({ message: "Failed to reset password", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50 p-4">
      <div className="bg-white rounded-2xl shadow-2xl w-full max-w-md">
        <div className="bg-gradient-to-r from-blue-600 to-purple-600 text-white p-6 rounded-t-2xl">
          <div className="flex items-center justify-between">
            <h2 className="text-xl font-bold">Reset Password</h2>
            <button
              onClick={onClose}
              className="w-8 h-8 bg-white/20 hover:bg-white/30 rounded-lg flex items-center justify-center transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        <div className="p-6">
          {step === 1 ? (
            <>
              <p className="text-slate-600 mb-6">Enter your email address and we'll send you an OTP to reset your password.</p>
              
              <label className="text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                <Mail className="w-4 h-4" />
                Email Address
              </label>
              <input
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="your.email@example.com"
                className="w-full border-2 border-slate-300 rounded-xl px-4 py-3 mb-6 focus:border-blue-500 focus:outline-none"
              />

              <button
                onClick={handleSendOTP}
                disabled={loading}
                className="w-full bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50"
              >
                {loading ? "Sending..." : "Send OTP"}
              </button>
            </>
          ) : (
            <>
              <p className="text-slate-600 mb-6">Enter the OTP sent to {email} and your new password.</p>
              
              <label className="text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                <KeyRound className="w-4 h-4" />
                OTP
              </label>
              <input
                type="text"
                value={otp}
                onChange={(e) => setOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                placeholder="Enter 6-digit OTP"
                maxLength={6}
                className="w-full border-2 border-slate-300 rounded-xl px-4 py-3 mb-4 focus:border-blue-500 focus:outline-none text-center text-2xl tracking-widest"
              />

              <label className="text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                <Lock className="w-4 h-4" />
                New Password
              </label>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="Enter new password"
                className="w-full border-2 border-slate-300 rounded-xl px-4 py-3 mb-4 focus:border-blue-500 focus:outline-none"
              />

              <label className="text-sm font-medium text-slate-700 mb-2 flex items-center gap-2">
                <Lock className="w-4 h-4" />
                Confirm Password
              </label>
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                className="w-full border-2 border-slate-300 rounded-xl px-4 py-3 mb-6 focus:border-blue-500 focus:outline-none"
              />

              <div className="flex gap-3">
                <button
                  onClick={() => setStep(1)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-3 rounded-xl font-semibold transition-all"
                >
                  Back
                </button>
                <button
                  onClick={handleResetPassword}
                  disabled={loading}
                  className="flex-1 bg-gradient-to-r from-blue-600 to-purple-600 text-white py-3 rounded-xl font-semibold hover:shadow-lg transition-all disabled:opacity-50"
                >
                  {loading ? "Resetting..." : "Reset Password"}
                </button>
              </div>
            </>
          )}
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
