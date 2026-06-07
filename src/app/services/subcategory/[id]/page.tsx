"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import Image from "next/image";
import { Loader2, ArrowLeft, Star, Clock, ShieldCheck, ChevronRight } from "lucide-react";
import { api } from "@/lib/api";
import Toast from "@/components/Toast";

export default function SubcategoryServicesPage() {
  const { id } = useParams();
  const router = useRouter();
  const [subcategory, setSubcategory] = useState<any>(null);
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [bookingLoading, setBookingLoading] = useState<string | null>(null);
  const [toast, setToast] = useState<{ message: string, type: 'success' | 'error' | 'warning' | 'info' } | null>(null);

  useEffect(() => {
    if (id) {
      fetchData();
    }
  }, [id]);

  const fetchData = async () => {
    try {
      const [subData, servicesData] = await Promise.all([
        api.getServiceSubcategory(id as string),
        api.getServicesBySubcategory(id as string)
      ]);
      setSubcategory(subData.subcategory);
      setServices(servicesData.services || []);
    } catch (error) {
      console.error("Error fetching subcategory services:", error);
      setToast({ message: "Failed to load services", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const resolveImage = (img?: string) => {
    if (!img) return "/placeholder.png";
    const base = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/api$/, '');
    return img.startsWith('http') ? img : `${base}${img}`;
  };

  const handleBookService = async (service: any) => {
    setBookingLoading(service._id);
    // Simulate booking or redirect to checkout
    // For now, let's just show a success toast and maybe redirect to book-service page if it exists
    try {
      // Check if user is logged in
      const user = localStorage.getItem('user');
      if (!user) {
        setToast({ message: "Please login to book a service", type: "warning" });
        setTimeout(() => router.push('/login'), 2000);
        return;
      }

      // Navigate to the existing booking page with service info
      router.push(`/book?service=${encodeURIComponent(service.name)}&price=${service.serviceCharges}&subcategoryId=${id}`);

    } catch (error) {
      setToast({ message: "Something went wrong", type: "error" });
    } finally {
      setBookingLoading(null);
    }
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50/50">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="w-12 h-12 text-blue-600 animate-spin" />
          <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em]">Services...</p>
        </div>
      </div>
    );
  }

  if (!subcategory) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-6">
        <div className="text-slate-300">
          <svg className="w-24 h-24" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>
        </div>
        <p className="text-slate-500 font-bold">Services not found</p>
        <button onClick={() => router.back()} className="text-blue-600 font-black uppercase text-xs tracking-widest border-b-2 border-blue-100 pb-1">Go Back</button>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#fcfcfd] pb-20">
      {/* Header Section */}
      <div className="bg-white border-b border-slate-100 sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-6 py-6 flex items-center justify-between">
          <div className="flex items-center gap-6">
            <button
              onClick={() => router.back()}
              className="p-3 bg-slate-50 hover:bg-slate-100 rounded-2xl text-slate-400 hover:text-slate-900 transition-all flex items-center justify-center group"
            >
              <ArrowLeft className="w-5 h-5 transition-transform group-hover:-translate-x-1" />
            </button>
            <div>
              {/* <div className="flex items-center gap-2 mb-1"> */}
              {/* <span className="text-[10px] font-black uppercase tracking-[0.1em] text-blue-600">{subcategory.categoryId?.name}</span> */}
              {/* <ChevronRight className="w-3 h-3 text-slate-300" /> */}
              {/* <span className="text-[10px] font-black  tracking-[0.1em] text-slate-400">Subcategory</span> */}
              {/* </div> */}
              <h1 className="text-4xl text-slate-900 leading-none">{subcategory.name}</h1>
            </div>
          </div>

          {/* <div className="hidden md:flex items-center gap-4">
            <div className="flex -space-x-3">
              {[1,2,3].map(i => (
                <div key={i} className="w-10 h-10 rounded-full border-4 border-white bg-slate-100 overflow-hidden">
                   <img src={`https://i.pravatar.cc/100?u=${i}`} alt="pro" />
                </div>
              ))}
              <div className="w-10 h-10 rounded-full border-4 border-white bg-blue-600 flex items-center justify-center">
                 <span className="text-[10px] font-bold text-white">+50</span>
              </div>
            </div>
            <div className="text-right">
               <p className="text-[10px] font-black uppercase text-slate-500 tracking-tighter">Trusted by</p>
               <p className="text-xs font-bold text-slate-900">10k+ Customers</p>
            </div>
          </div> */}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 mt-2 grid grid-cols-1 lg:grid-cols-12 gap-12">

        {/* Left: Info Card */}
        <div className="lg:col-span-4 space-y-8">
          <div className="bg-white rounded-[2.5rem] p-10 border border-slate-100 shadow-[0_32px_64px_-12px_rgba(0,0,0,0.06)] relative overflow-hidden group">
            <div className="relative z-10">
              {/* <div className="w-40 h-20 bg-blue-50 rounded-3xl flex items-center justify-center mb-8 group-hover:scale-110 transition-transform duration-500"> */}
              <img src={resolveImage(subcategory.iconImage)} className="w-20 h-20" alt="icon" />
              {/* </div> */}
              <h2 className="text-2xl text-slate-900 mb-4 leading-tight">Professional <br />{subcategory.name} Services</h2>
              <p className="text-slate-500 text-sm font-medium leading-relaxed mb-8">
                Get high-quality service from our certified experts. Each service is backed by our safety and satisfaction guarantee.
              </p>

              <div className="space-y-4">
                <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-transparent hover:border-slate-100 transition-all">
                  <div className="w-10 h-10 bg-emerald-100 rounded-full flex items-center justify-center text-emerald-600">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-black uppercase text-slate-900">Safe & Secure</p>
                    <p className="text-[10px] font-bold text-slate-400">100% Secure doorstep service</p>
                  </div>
                </div>
                <div className="flex items-center gap-4 p-4 bg-slate-50 rounded-2xl border border-transparent hover:border-slate-100 transition-all">
                  <div className="w-10 h-10 bg-blue-100 rounded-full flex items-center justify-center text-blue-600">
                    <Clock className="w-5 h-5" />
                  </div>
                  <div>
                    <p className="text-xs font-black uppercase text-slate-900">Fast Response</p>
                    <p className="text-[10px] font-bold text-slate-400">Arrives within 45 minutes</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Background Decoration */}
            <div className="absolute top-0 right-0 w-40 h-40 bg-blue-50/50 rounded-full blur-3xl translate-x-20 -translate-y-20" />
          </div>
        </div>

        {/* Right: Services List */}
        <div className="lg:col-span-8">
          <div className="flex items-center justify-between mb-8">
            <h3 className="text-xl font-semibold text-slate-900 tracking-tight">Available Services</h3>
            <span className="px-4 py-1.5 bg-[#6f42e5] text-white rounded-full text-[10px] font-semibold uppercase tracking-widest">Total  {services.length} </span>
          </div>

          <div className="space-y-6">
            {services.length > 0 ? (
              services.map((service) => (
                <div key={service._id} className="bg-white rounded-[2rem] p-6 sm:p-8 border border-slate-100 shadow-sm hover:shadow-xl hover:-translate-y-1 transition-all duration-300 group flex flex-col sm:flex-row gap-8">
                  <div className="w-full sm:w-48 h-36 relative rounded-2xl overflow-hidden shrink-0 bg-white shadow-sm border border-slate-50">
                    {service.video ? (
                      <video
                        src={resolveImage(service.video)}
                        className="w-full h-full object-contain group-hover:scale-110 transition-transform duration-700"
                        autoPlay
                        muted
                        loop
                        playsInline
                      />
                    ) : (
                      <Image
                        src={resolveImage(service.image)}
                        alt={service.name}
                        fill
                        className="object-contain group-hover:scale-110 transition-transform duration-700"
                      />
                    )}
                    {/* <div className="absolute top-3 left-3 px-2 py-1 bg-white/90 backdrop-blur-sm rounded-lg text-[10px] font-black shadow-sm flex items-center gap-1">
                      <Star className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                      <span>4.8</span>
                    </div> */}
                  </div>

                  <div className="flex-1 flex flex-col">
                    <div className="mb-auto">
                      <h4 className="text-xl font-semibold text-slate-900 mb-2">{service.name}</h4>
                      <p className="text-slate-500 text-sm font-medium leading-relaxed line-clamp-2">{service.description}</p>
                    </div>

                    <div className="mt-8 pt-6 border-t border-slate-50 flex flex-wrap items-center justify-between gap-4">
                      <div className="flex flex-col">
                        <span className="text-[12px] font-semibold text-slate-400 tracking-widest mb-1">Service Charges</span>
                        <div className="text-2xl font-semibold text-slate-900">₹{service.serviceCharges}</div>
                      </div>

                      <button
                        onClick={() => handleBookService(service)}
                        disabled={bookingLoading === service._id}
                        className="px-3 py-3 bg-[#6f42e5] hover:bg-[#5729c7] text-white rounded-xl font-semibold text-sm tracking-widest shadow-xl shadow-slate-200 transition-all active:scale-95 flex items-center gap-3 disabled:opacity-70"
                      >
                        {bookingLoading === service._id ? (
                          <>
                            <Loader2 className="w-4 h-4 animate-spin" />
                            <span>Redirecting...</span>
                          </>
                        ) : (
                          <>
                            <span>Book Now</span>
                            <ChevronRight className="w-4 h-4" />
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                </div>
              ))
            ) : (
              <div className="py-32 text-center bg-white rounded-[3rem] border-2 border-dashed border-slate-100">
                <div className="mb-6 opacity-20">
                  <svg className="w-20 h-20 mx-auto" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1} d="M19 11H5m14 0a2 2 0 012 2v6a2 2 0 01-2 2H5a2 2 0 01-2-2v-6a2 2 0 012-2m14 0V9a2 2 0 00-2-2M5 11V9a2 2 0 002-2m0 0V5a2 2 0 012-2h6a2 2 0 012 2v2M7 7h10" /></svg>
                </div>
                <p className="text-slate-400 font-bold uppercase text-[10px] tracking-[0.2em]">No specialized services available yet</p>
              </div>
            )}
          </div>
        </div>

      </div>

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}

      <style jsx global>{`
        .hide-scrollbar::-webkit-scrollbar { display: none; }
        .hide-scrollbar { -ms-overflow-style: none; scrollbar-width: none; }
      `}</style>
    </div>
  );
}
