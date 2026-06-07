"use client";

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { Search, X, Loader2 } from "lucide-react";
import { api } from "@/lib/api";
import Link from "next/link";
import { useRouter } from "next/navigation";

export default function ServicesPage() {
  const router = useRouter();
  const [categories, setCategories] = useState<any[]>([]);
  const [selectedCategory, setSelectedCategory] = useState<any | null>(null);
  const [subcategories, setSubcategories] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [subsLoading, setSubsLoading] = useState(false);

  useEffect(() => {
    fetchCategories();
  }, []);

  const fetchCategories = async () => {
    try {
      const data = await api.getAllServiceCategories();
      setCategories(data.categories || []);
    } catch (error) {
      console.error("Error fetching categories:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCategoryClick = async (category: any) => {
    setSelectedCategory(category);
    setSubsLoading(true);
    try {
      const data = await api.getServiceSubcategoriesByCategory(category._id);
      setSubcategories(data.subcategories || []);
    } catch (error) {
      console.error("Error fetching subcategories:", error);
    } finally {
      setSubsLoading(false);
    }
  };

  const resolveImage = (img?: string) => {
    if (!img) return "/placeholder.png";
    const base = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/api$/, '');
    return img.startsWith('http') ? img : `${base}${img}`;
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <Loader2 className="w-12 h-12 text-blue-600 animate-spin" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-transparent font-sans">
      <div className="w-full max-w-7xl mx-auto px-6 md:px-8 py-4">

        {/* Hero Section */}
        <div className="w-full flex flex-col items-center text-center gap-4 mb-12 mt-4 relative z-10">
          <div className="space-y-1">
            <h1 className="text-4xl md:text-4xl font-semibold text-gray-900 tracking-tight">
              Our Services
            </h1>
            <p className="text-sm text-gray-500 font-medium">
              Track your services and booking services in your place
            </p>
          </div>

          <div className="relative w-full max-w-lg group mt-2">
            <div className="absolute inset-y-0 left-4 flex items-center pointer-events-none">
              <Search className="h-4 w-4 text-gray-400 group-focus-within:text-blue-500 transition-colors" />
            </div>
            <input
              type="text"
              placeholder="Search for home services..."
              className="w-full pl-11 pr-4 py-3 bg-white rounded-full shadow-[0_4px_20px_rgba(0,0,0,0.06)] border border-gray-200 outline-none focus:ring-2 focus:ring-blue-100 focus:border-blue-300 transition-all text-sm text-gray-800 placeholder:text-gray-400"
            />
          </div>
        </div>

        {/* Main Content Split Layout */}
        <div className="w-full flex flex-col lg:flex-row gap-10 lg:gap-20 xl:gap-28 lg:justify-between">

          {/* Left Side: Services Grid Container */}
          <div className="lg:w-[45%]">
            {/* <div className="text-3xl md:text-4xl text-gray-900 leading-tight tracking-tight mb-6">
              Smart services at your <br /> doorstep
            </div> */}
            <div className="w-full bg-white rounded-xl p-6 sm:p-8 border border-gray-300 relative z-10">
              <h2 className="text-xl md:text-xl font-medium text-gray-700 mb-8 tracking-tight">
                What are you looking for?
              </h2>

              <div className="grid grid-cols-3 gap-4 sm:gap-8 max-w-md">
                {categories.map((category) => (
                  <div
                    key={category._id}
                    onClick={() => handleCategoryClick(category)}
                    className="flex flex-col items-center cursor-pointer group"
                  >
                    {/* Card Box */}
                    <div className="relative w-full h-[76px] sm:h-[84px] max-w-[150px] bg-[#f5f5f5] rounded-2xl flex flex-col items-center justify-center transition-all duration-300 group-hover:bg-[#ebebeb] border border-transparent">

                      {/* Icon */}
                      <div className="relative w-18 h-18 mb-2 transition-transform duration-500 group-hover:scale-110 flex items-center justify-center">
                        <Image
                          src={resolveImage(category.iconImage)}
                          alt={category.name}
                          fill
                          className="object-contain"
                        />
                      </div>

                      {/* Time Badge (optional) */}
                      {category.time && (
                        <div className="absolute -bottom-3 left-1/2 -translate-x-1/2 bg-white border border-gray-100 shadow-sm px-2.5 py-0.5 rounded-full flex items-center gap-1.5 z-20">
                          <span className="text-[10px] text-[#059669] font-medium whitespace-nowrap">
                            {category.time}
                          </span>
                        </div>
                      )}
                    </div>

                    {/* 🔥 Title BELOW CARD */}
                    <p className="text-[13px] font-medium text-gray-800 text-center mt-3 leading-tight group-hover:text-blue-600 transition-colors">
                      {category.name}
                    </p>
                  </div>
                ))}
              </div>
            </div>

            {/* Support Badges */}
            <div className="flex flex-wrap gap-4 mt-8 justify-center lg:justify-start">
              <div className="flex items-center gap-3 bg-white px-5 py-3 rounded-2xl shadow-sm border border-slate-100 transition-all hover:shadow-md">
                <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-pulse shadow-[0_0_10px_rgba(16,185,129,0.5)]" />
                <span className="text-xs font-black text-slate-600 uppercase tracking-widest">Verified Pros</span>
              </div>
              <div className="flex items-center gap-3 bg-white px-5 py-3 rounded-2xl shadow-sm border border-slate-100 transition-all hover:shadow-md">
                <div className="w-2.5 h-2.5 bg-blue-500 rounded-full shadow-[0_0_10px_rgba(59,130,246,0.5)]" />
                <span className="text-xs font-black text-slate-600 uppercase tracking-widest">Secure Payments</span>
              </div>
            </div>
          </div>

          {/* Right Side: Showcase Images */}
          <div className="lg:w-1/2 hidden lg:flex gap-6 h-[550px]">
            <div className="relative flex-1 h-full rounded-xl overflow-hidden shadow-2xl group">
              <Image
                src="/services/image1.png"
                alt="Service showcase"
                fill
                className="object-cover transition-transform duration-700 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-slate-900/60 to-transparent" />

            </div>
            <div className="relative flex-1 h-full rounded-xl overflow-hidden shadow-2xl group">
              <Image
                src="/services/image2.png"
                alt="Service showcase"
                fill
                className="object-cover transition-transform duration-700 group-hover:scale-110"
              />
              <div className="absolute inset-0 bg-gradient-to-t from-blue-900/40 to-transparent" />

            </div>
          </div>

        </div>
      </div>



      {/* Subcategories Modal */}
      {selectedCategory && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-900/60 backdrop-blur-md">
          <div className="relative w-full max-w-3xl max-h-[85vh] overflow-y-auto bg-white rounded-[2.5rem] p-8 md:p-12 shadow-2xl animate-in fade-in zoom-in duration-300 hide-scrollbar">

            <button
              onClick={() => setSelectedCategory(null)}
              className="absolute top-6 right-6 w-12 h-12 bg-slate-50 hover:bg-slate-100 text-slate-400 hover:text-slate-900 rounded-full flex items-center justify-center transition-all z-20 group"
            >
              <X className="w-6 h-6 transition-transform group-hover:rotate-90" />
            </button>

            <div className="mb-10">

              <h2 className="text-lg md:text-xl font-medium text-slate-900 tracking-tight pr-12">
                {selectedCategory.name}
              </h2>
            </div>

            {subsLoading ? (
              <div className="py-20 flex flex-col items-center gap-4">
                <Loader2 className="w-10 h-10 text-blue-600 animate-spin" />
                <p className="text-slate-400 font-bold uppercase text-xs tracking-widest">Loading...</p>
              </div>
            ) : (
              <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-4 md:gap-6">
                {subcategories.length > 0 ? (
                  subcategories.map((sub) => (
                    <Link
                      key={sub._id}
                      href={`/services/subcategory/${sub._id}`}
                      className="flex flex-col items-center cursor-pointer group"
                    >
                      {/* Card Box SAME as category */}
                      <div className="relative w-full h-[76px] sm:h-[84px] max-w-[150px] bg-[#f5f5f5] rounded-2xl flex items-center justify-center transition-all duration-300 group-hover:bg-[#ebebeb] border border-transparent">

                        {/* Icon */}
                        <div className="relative w-[72px] h-[72px] transition-transform duration-500 group-hover:scale-110 flex items-center justify-center">
                          <Image
                            src={resolveImage(sub.iconImage)}
                            alt={sub.name}
                            fill
                            className="object-contain"
                          />
                        </div>
                      </div>

                      {/* Title BELOW */}
                      <p className="text-[13px] font-medium text-gray-800 text-center mt-3 leading-tight group-hover:text-blue-600 transition-colors">
                        {sub.name}
                      </p>
                    </Link>
                  ))
                ) : (
                  <div className="col-span-full py-12 text-center bg-slate-50 rounded-xl border-2 border-dashed border-slate-200">
                    <p className="text-slate-400 font-semibold text-[12px] tracking-widest">No categories found</p>
                  </div>
                )}
              </div>
            )}

          </div>
        </div>
      )}

      <style jsx global>{`
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>

    </div>
  );
}
