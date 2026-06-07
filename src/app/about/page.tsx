"use client";
import React from "react";
import { useRouter } from "next/navigation";
import { ArrowLeft, Award, Target, Zap, Shield, Clock } from "lucide-react";
import MobileBottomNav from "@/components/MobileBottomNav";

export default function AboutPage() {
  const router = useRouter();

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100">
      {/* Header */}
      <div className="bg-gradient-to-r from-[#0C1B33] to-[#1e3a5f] text-white py-8 md:py-12">
        <div className="max-w-7xl mx-auto px-4 md:px-6">
          <button
            onClick={() => router.back()}
            className="flex items-center gap-2 text-white/80 hover:text-white mb-4 transition-colors"
          >
            <ArrowLeft className="w-4 h-4 md:w-5 md:h-5" />
            <span className="text-sm md:text-base">Back</span>
          </button>
          <h1 className="text-3xl md:text-5xl font-bold mb-2">About Us</h1>
          <p className="text-blue-200 text-sm md:text-lg">Your trusted partner in home appliance repair</p>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-6 py-8 md:py-12 pb-24 md:pb-12">
        {/* Mission Section */}
        <div className="bg-white rounded-xl md:rounded-2xl border border-slate-200 shadow-sm md:shadow-lg p-6 md:p-8 mb-6">
          <div className="flex items-center gap-3 mb-4">
            <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center">
              <Target className="w-6 h-6 text-white" />
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-slate-900">Our Mission</h2>
          </div>
          <p className="text-slate-600 leading-relaxed text-sm md:text-base">
            At Smart TechInfo, we are committed to providing exceptional home appliance repair services with a focus on quality, reliability, and customer satisfaction. Our mission is to make your life easier by ensuring your appliances work perfectly, every time.
          </p>
        </div>

        {/* Why Choose Us */}
        <div className="mb-6">
          <h2 className="text-2xl md:text-3xl font-bold text-slate-900 mb-6">Why Choose Us</h2>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 md:gap-6">
            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 hover:shadow-md transition-all">
              <div className="w-12 h-12 bg-gradient-to-br from-emerald-500 to-green-600 rounded-xl flex items-center justify-center mb-4">
                <Award className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Expert Technicians</h3>
              <p className="text-slate-600 text-sm">Certified professionals with years of experience in appliance repair.</p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 hover:shadow-md transition-all">
              <div className="w-12 h-12 bg-gradient-to-br from-blue-500 to-blue-600 rounded-xl flex items-center justify-center mb-4">
                <Clock className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Quick Service</h3>
              <p className="text-slate-600 text-sm">Same-day service available for urgent repairs and maintenance.</p>
            </div>

            <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 hover:shadow-md transition-all">
              <div className="w-12 h-12 bg-gradient-to-br from-purple-500 to-pink-600 rounded-xl flex items-center justify-center mb-4">
                <Shield className="w-6 h-6 text-white" />
              </div>
              <h3 className="text-lg font-bold text-slate-900 mb-2">Quality Assured</h3>
              <p className="text-slate-600 text-sm">90-day warranty on all repairs with genuine spare parts.</p>
            </div>
          </div>
        </div>

        {/* Stats */}
        <div className="bg-gradient-to-br from-[#0C1B33] to-[#1e3a5f] rounded-xl md:rounded-2xl p-6 md:p-8 mb-6 text-white">
          <h2 className="text-2xl md:text-3xl font-bold mb-6 text-center">Our Impact</h2>
          <div className="grid grid-cols-2 md:grid-cols-4 gap-4 md:gap-6">
            <div className="text-center">
              <div className="text-3xl md:text-4xl font-bold mb-2">5000+</div>
              <div className="text-blue-200 text-sm">Happy Customers</div>
            </div>
            <div className="text-center">
              <div className="text-3xl md:text-4xl font-bold mb-2">50+</div>
              <div className="text-blue-200 text-sm">Expert Technicians</div>
            </div>
            <div className="text-center">
              <div className="text-3xl md:text-4xl font-bold mb-2">15+</div>
              <div className="text-blue-200 text-sm">Years Experience</div>
            </div>
            <div className="text-center">
              <div className="text-3xl md:text-4xl font-bold mb-2">98%</div>
              <div className="text-blue-200 text-sm">Success Rate</div>
            </div>
          </div>
        </div>

        {/* Our Values */}
        <div className="bg-white rounded-xl md:rounded-2xl border border-slate-200 shadow-sm md:shadow-lg p-6 md:p-8">
          <div className="flex items-center gap-3 mb-6">
            <div className="w-12 h-12 bg-gradient-to-br from-amber-500 to-orange-600 rounded-xl flex items-center justify-center">
              <Zap className="w-6 h-6 text-white" />
            </div>
            <h2 className="text-2xl md:text-3xl font-bold text-slate-900">Our Values</h2>
          </div>
          <div className="space-y-4">
            <div className="flex gap-4">
              <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
              <div>
                <h3 className="font-bold text-slate-900 mb-1">Customer First</h3>
                <p className="text-slate-600 text-sm">Your satisfaction is our top priority in every service we provide.</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
              <div>
                <h3 className="font-bold text-slate-900 mb-1">Transparency</h3>
                <p className="text-slate-600 text-sm">Clear pricing, honest assessments, and no hidden charges.</p>
              </div>
            </div>
            <div className="flex gap-4">
              <div className="w-2 h-2 bg-blue-500 rounded-full mt-2"></div>
              <div>
                <h3 className="font-bold text-slate-900 mb-1">Excellence</h3>
                <p className="text-slate-600 text-sm">Continuous improvement and commitment to delivering the best service.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <MobileBottomNav />
    </div>
  );
}
