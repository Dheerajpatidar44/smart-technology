"use client";
import React, { useState, useEffect } from "react";
import { api } from "@/lib/api";
import { createPortal } from "react-dom";
import Toast from "@/components/Toast";
import LoadingSpinner from "@/components/LoadingSpinner";

type TabType = "categories" | "subcategories" | "services";

export default function ServicesPage() {
  const [activeTab, setActiveTab] = useState<TabType>("categories");
  const [categories, setCategories] = useState<any[]>([]);
  const [subcategories, setSubcategories] = useState<any[]>([]);
  const [services, setServices] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState<{ message: string, type: 'success' | 'error' | 'warning' | 'info' } | null>(null);

  // Modals state
  const [showModal, setShowModal] = useState<{ type: TabType | null, data: any | null }>({ type: null, data: null });
  const [showDeleteModal, setShowDeleteModal] = useState<{ type: TabType | null, data: any | null }>({ type: null, data: null });
  const [imagePreview, setImagePreview] = useState<string>("");
  const [videoPreview, setVideoPreview] = useState<string>("");
  const [shouldRemoveVideo, setShouldRemoveVideo] = useState(false);

  const fetchData = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("adminToken");
      if (!token) return;

      const [catsData, subsData, servicesData] = await Promise.all([
        api.getAllServiceCategories(),
        api.getAllServiceSubcategories(),
        api.getAllServices(token)
      ]);

      setCategories(catsData.categories || []);
      setSubcategories(subsData.subcategories || []);
      setServices(servicesData.services || []);
    } catch (error) {
      console.error("Error fetching data:", error);
      setToast({ message: "Failed to load data", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const resolveImage = (img?: string) => {
    if (!img) return "";
    const base = (process.env.NEXT_PUBLIC_API_URL || "").replace(/\/api$/, '');
    return img.startsWith('http') ? img : `${base}${img}`;
  };

  const handleImageChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setImagePreview(reader.result as string);
      reader.readAsDataURL(file);
    }
  };

  const handleVideoChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const reader = new FileReader();
      reader.onloadend = () => setVideoPreview(reader.result as string);
      reader.readAsDataURL(file);
      setShouldRemoveVideo(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setIsSubmitting(true);
    const formData = new FormData(e.currentTarget);
    if (shouldRemoveVideo) {
      formData.set('removeVideo', 'true');
    }
    const token = localStorage.getItem("adminToken");
    if (!token) return;

    const isEdit = !!showModal.data;
    const itemType = showModal.type;
    let url = "";

    if (itemType === "categories") {
      url = `${process.env.NEXT_PUBLIC_API_URL}/services/categories${isEdit ? `/${showModal.data._id}` : ""}`;
    } else if (itemType === "subcategories") {
      url = `${process.env.NEXT_PUBLIC_API_URL}/services/subcategories${isEdit ? `/${showModal.data._id}` : ""}`;
    } else if (itemType === "services") {
      url = `${process.env.NEXT_PUBLIC_API_URL}/services${isEdit ? `/${showModal.data._id}` : ""}`;
      const subId = formData.get('subcategoryId');
      const selectedSub = subcategories.find(s => s._id === subId);
      if (selectedSub && selectedSub.categoryId) {
        const catId = typeof selectedSub.categoryId === 'object' ? selectedSub.categoryId._id : selectedSub.categoryId;
        formData.append('category', catId);
      }
    }

    try {
      const res = await fetch(url, {
        method: isEdit ? 'PUT' : 'POST',
        headers: { Authorization: `Bearer ${token}` },
        body: formData
      });

      if (res.ok) {
        await fetchData();
        setShowModal({ type: null, data: null });
        setImagePreview("");
        setVideoPreview("");
        setShouldRemoveVideo(false);
        setToast({ message: `${itemType?.slice(0, -1)} ${isEdit ? 'updated' : 'created'} successfully`, type: 'success' });
      } else {
        const err = await res.json();
        setToast({ message: err.message || 'Failed to save', type: 'error' });
      }
    } catch (error) {
      setToast({ message: 'Error saving data', type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!showDeleteModal.data) return;
    setIsSubmitting(true);
    const token = localStorage.getItem("adminToken");
    const { type: itemType, data } = showDeleteModal;

    let url = "";
    if (itemType === "categories") url = `${process.env.NEXT_PUBLIC_API_URL}/services/categories/${data._id}`;
    else if (itemType === "subcategories") url = `${process.env.NEXT_PUBLIC_API_URL}/services/subcategories/${data._id}`;
    else if (itemType === "services") url = `${process.env.NEXT_PUBLIC_API_URL}/services/${data._id}`;

    try {
      const res = await fetch(url, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });

      if (res.ok) {
        await fetchData();
        setShowDeleteModal({ type: null, data: null });
        setToast({ message: `${itemType?.slice(0, -1)} deleted successfully`, type: 'success' });
      } else {
        const err = await res.json();
        setToast({ message: err.message || 'Failed to delete', type: 'error' });
      }
    } catch (error) {
      setToast({ message: 'Error deleting', type: 'error' });
    } finally {
      setIsSubmitting(false);
    }
  };

  if (loading) return <div className="flex items-center justify-center h-screen"><LoadingSpinner size="lg" /></div>;

  return (
    <div className="max-w-7xl mx-auto p-4 sm:p-6 lg:p-8">
      {/* Header & Stats */}
      <div className="flex flex-col md:flex-row justify-between items-start md:items-center mb-8 gap-4">
        <div>
          <h1 className="text-3xl font-semibold text-slate-900 tracking-tight">Service Management</h1>
          <p className="text-slate-500 mt-1">Manage categories, subcategories, and individual services.</p>
        </div>
        <div className="flex gap-4">
          <div className="bg-white px-6 py-3 rounded-2xl border border-slate-100 shadow-sm">
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Categories</div>
            <div className="text-2xl font-semibold text-slate-900">{categories.length}</div>
          </div>
          <div className="bg-white px-6 py-3 rounded-2xl border border-slate-100 shadow-sm">
            <div className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Total Services</div>
            <div className="text-2xl font-semibold text-slate-900">{services.length}</div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex p-1.5 bg-slate-100 rounded-2xl mb-8 w-fit shadow-inner">
        {(['categories', 'subcategories', 'services'] as TabType[]).map((tab) => (
          <button
            key={tab}
            onClick={() => setActiveTab(tab)}
            className={`px-8 py-3 rounded-xl text-sm font-semibold transition-all duration-300 ${activeTab === tab
              ? "bg-white text-slate-900 shadow-md ring-1 ring-slate-200"
              : "text-slate-500 hover:text-slate-700 hover:bg-slate-50"
              } capitalize`}
          >
            {tab}
          </button>
        ))}
      </div>

      {/* Main Action Bar */}
      <div className="flex justify-between items-center mb-6">
        <h2 className="text-xl font-bold text-slate-800 capitalize">{activeTab} List</h2>
        <button
          onClick={() => setShowModal({ type: activeTab, data: null })}
          className="bg-slate-900 text-white px-6 py-3 rounded-xl hover:bg-slate-800 transition-all flex items-center gap-2 shadow-lg shadow-slate-200 active:scale-95"
        >
          <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 4v16m8-8H4" /></svg>
          Add New {activeTab.slice(0, -1)}
        </button>
      </div>

      {/* Content Area */}
      {activeTab === 'categories' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {categories.map((cat) => (
            <div key={cat._id} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-xl transition-all group relative">
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-slate-50 flex items-center justify-center border border-slate-100 group-hover:bg-blue-50 transition-colors">
                  {cat.iconImage ? (
                    <img src={resolveImage(cat.iconImage)} className="w-10 h-10 object-contain" alt={cat.name} />
                  ) : (
                    <svg className="w-8 h-8 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                  )}
                </div>
                <div>
                  <h3 className="font-bold text-slate-800">{cat.name}</h3>
                  <p className="text-xs text-slate-400 font-medium">ID: {cat._id.slice(-6).toUpperCase()}</p>
                </div>
              </div>
              <div className="mt-6 flex gap-2">
                <button onClick={() => setShowModal({ type: 'categories', data: cat })} className="flex-1 py-2.5 bg-slate-50 text-slate-600 rounded-xl text-xs font-bold hover:bg-blue-50 hover:text-blue-600 transition-all">Edit</button>
                <button onClick={() => setShowDeleteModal({ type: 'categories', data: cat })} className="flex-1 py-2.5 bg-slate-50 text-slate-600 rounded-xl text-xs font-bold hover:bg-red-50 hover:text-red-600 transition-all">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'subcategories' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {subcategories.map((sub) => (
            <div key={sub._id} className="bg-white p-6 rounded-2xl border border-slate-100 shadow-sm hover:shadow-xl transition-all group relative">
              <span className="absolute top-0.5 right-4 px-2.5 py-1 bg-slate-100 text-[10px] text-slate-700 font-semibold rounded-full">
                {sub.categoryId?.name || 'No Category'}
              </span>
              <div className="flex items-center gap-4">
                <div className="w-16 h-16 rounded-2xl bg-slate-50 flex items-center justify-center border border-slate-100 group-hover:bg-emerald-50 transition-colors">
                  {sub.iconImage ? (
                    <img src={resolveImage(sub.iconImage)} className="w-10 h-10 object-contain" alt={sub.name} />
                  ) : (
                    <svg className="w-8 h-8 text-slate-300" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                  )}
                </div>
                <div>
                  <h3 className="font-bold text-slate-800">{sub.name}</h3>
                  <p className="text-xs text-slate-400 font-medium">Sub-ID: {sub._id.slice(-6).toUpperCase()}</p>
                </div>
              </div>
              <div className="mt-6 flex gap-2">
                <button onClick={() => setShowModal({ type: 'subcategories', data: sub })} className="flex-1 py-2.5 bg-slate-50 text-slate-600 rounded-xl text-xs font-bold hover:bg-blue-50 hover:text-blue-600 transition-all">Edit</button>
                <button onClick={() => setShowDeleteModal({ type: 'subcategories', data: sub })} className="flex-1 py-2.5 bg-slate-50 text-slate-600 rounded-xl text-xs font-bold hover:bg-red-50 hover:text-red-600 transition-all">Delete</button>
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'services' && (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {services.map((service) => (
            <div key={service._id} className="bg-white rounded-2xl border border-slate-100 shadow-sm overflow-hidden hover:shadow-xl transition-all group">
              <div className="relative aspect-video bg-white overflow-hidden p-2">
                <img src={resolveImage(service.image)} className="w-full h-full object-contain group-hover:scale-105 transition-transform duration-500" alt={service.name} />
                <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-transparent opacity-0 group-hover:opacity-100 transition-opacity" />
                <span className={`absolute top-4 right-4 px-3 py-1 rounded-full text-[10px] font-black uppercase text-white ${service.isActive ? 'bg-emerald-500' : 'bg-red-500 shadow-lg'}`}>
                  {service.isActive ? 'Active' : 'Inactive'}
                </span>
              </div>
              <div className="p-5">
                <div className="flex items-center gap-2 mb-2">
                  <span className="px-2 py-0.5 bg-blue-50 text-[10px] font-black uppercase text-blue-600 rounded-md">
                    {service.subcategoryId?.name || service.category || 'Legacy Service'}
                  </span>
                </div>
                <h3 className="font-extrabold text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1">{service.name}</h3>
                <p className="text-xs text-slate-500 mt-1 line-clamp-2 h-8 leading-relaxed font-medium">{service.description}</p>
                <div className="mt-4 pt-4 border-t border-slate-50 flex items-center justify-between">
                  <div className="text-xl font-black text-slate-900">₹{service.serviceCharges}</div>
                  <div className="flex gap-2">
                    <button onClick={() => setShowModal({ type: 'services', data: service })} className="p-2.5 bg-slate-50 text-slate-400 hover:text-blue-600 hover:bg-blue-50 rounded-xl transition-all">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M11 5H6a2 2 0 00-2 2v11a2 2 0 002 2h11a2 2 0 002-2v-5m-1.414-9.414a2 2 0 112.828 2.828L11.828 15H9v-2.828l8.586-8.586z" /></svg>
                    </button>
                    <button onClick={() => setShowDeleteModal({ type: 'services', data: service })} className="p-2.5 bg-slate-50 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-xl transition-all">
                      <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                    </button>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* Global Modal for Add/Edit */}
      {(showModal.type) && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[100] flex items-center justify-center p-4">
          <div className="bg-white rounded-3xl shadow-2xl w-full max-w-2xl max-h-[90vh] flex flex-col animate-in fade-in zoom-in duration-200">
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50/50 rounded-t-3xl">
              <div>
                <h3 className="text-2xl font-semibold text-slate-900">
                  {showModal.data ? 'Update' : 'Add New'} <span className="capitalize">{showModal.type?.slice(0, -1)}</span>
                </h3>
                <p className="text-slate-400 text-sm font-medium">Please fill in the details below</p>
              </div>
              <button
                onClick={() => { setShowModal({ type: null, data: null }); setImagePreview(""); }}
                className="p-2.5 hover:bg-white hover:shadow-sm rounded-full transition-all text-slate-400 hover:text-slate-600"
              >
                <svg className="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" /></svg>
              </button>
            </div>

            <div className="flex-1 overflow-y-auto p-8">
              <form id="main-form" onSubmit={handleSubmit} className="space-y-6">
                {/* CATEGORIES FORM */}
                {showModal.type === 'categories' && (
                  <>
                    <div>
                      <label className="block text-sm text-slate-700 tracking-wider mb-2">Category Name</label>
                      <input name="name" defaultValue={showModal.data?.name} required placeholder="e.g., Electronics, Home Care" className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:bg-white focus:border-blue-500 outline-none transition-all text-sm text-slate-900 shadow-inner" />
                    </div>
                    <div>
                      <label className="block text-sm text-slate-700 tracking-wider mb-2">Category Icon</label>
                      <div className="flex items-center gap-6 p-6 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200 group hover:border-blue-300 transition-all cursor-pointer relative overflow-hidden">
                        <input name="iconImage" type="file" accept="image/*" onChange={handleImageChange} required={!showModal.data} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
                        <div className="w-24 h-24 rounded-2xl bg-white shadow-sm flex items-center justify-center overflow-hidden border border-slate-100">
                          {(imagePreview || showModal.data?.iconImage) ? (
                            <img src={imagePreview || resolveImage(showModal.data?.iconImage)} className="w-full h-full object-contain p-2" alt="Preview" />
                          ) : (
                            <svg className="w-12 h-12 text-slate-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                          )}
                        </div>
                        <div className="flex-1">
                          <p className="text-slate-900 font-lg">Choose an icon image</p>
                          <p className="text-slate-400 text-xs font-lg mt-1">PNG, JPG or SVG up to 5MB</p>
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {/* SUBCATEGORIES FORM */}
                {showModal.type === 'subcategories' && (
                  <>
                    <div>
                      <label className="block text-sm text-slate-700 tracking-wider mb-2">Parent Category</label>
                      <select name="categoryId" defaultValue={showModal.data?.categoryId?._id || showModal.data?.categoryId} required className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:bg-white focus:border-blue-500 outline-none transition-all font-lg text-slate-900 shadow-inner appearance-none">
                        <option value="">Select a Category</option>
                        {categories.map(cat => <option key={cat._id} value={cat._id}>{cat.name}</option>)}
                      </select>
                    </div>
                    <div>
                      <label className="block text-sm text-slate-700 tracking-wider mb-2">Sub-Category Name</label>
                      <input name="name" defaultValue={showModal.data?.name} required placeholder="e.g., AC Repair, Washing Machine" className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:bg-white focus:border-blue-500 outline-none transition-all text-sm text-slate-900 shadow-inner" />
                    </div>
                    <div>
                      <label className="block text-sm text-slate-700 tracking-wider mb-2">Sub-Category Icon</label>
                      <div className="flex items-center gap-6 p-6 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200 group hover:border-emerald-300 transition-all cursor-pointer relative overflow-hidden">
                        <input name="iconImage" type="file" accept="image/*" onChange={handleImageChange} required={!showModal.data} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
                        <div className="w-24 h-24 rounded-2xl bg-white shadow-sm flex items-center justify-center overflow-hidden border border-slate-100">
                          {(imagePreview || showModal.data?.iconImage) ? (
                            <img src={imagePreview || resolveImage(showModal.data?.iconImage)} className="w-full h-full object-contain p-2" alt="Preview" />
                          ) : (
                            <svg className="w-12 h-12 text-slate-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                          )}
                        </div>
                        <div className="flex-1">
                          <p className="text-slate-900 font-lg">Choose a sub-icon</p>
                          {/* <p className="text-slate-400 text-sx font-lg tracking-tight">Best in 256x256 resolution</p> */}
                        </div>
                      </div>
                    </div>
                  </>
                )}

                {/* SERVICES FORM */}
                {showModal.type === 'services' && (
                  <>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm text-slate-700 tracking-wider mb-2">Subcategory</label>
                        <select name="subcategoryId" defaultValue={showModal.data?.subcategoryId?._id || showModal.data?.subcategoryId} required className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:bg-white focus:border-blue-500 outline-none transition-all font-lg text-slate-900 shadow-inner appearance-none">
                          <option value="">Select Subcategory</option>
                          {subcategories.map(sub => (
                            <option key={sub._id} value={sub._id}>
                              {sub.name} ({sub.categoryId?.name || 'Uncategorized'})
                            </option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="block text-sm text-slate-700 tracking-wider mb-2">Service Name</label>
                        <input name="name" defaultValue={showModal.data?.name} required className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:bg-white focus:border-blue-500 outline-none transition-all text-slate-900 shadow-inner" />
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm text-slate-700 tracking-wider mb-2">Description</label>
                      <textarea name="description" defaultValue={showModal.data?.description} required rows={3} className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:bg-white focus:border-blue-500 outline-none transition-all font-lg text-slate-900 shadow-inner resize-none appearance-none" />
                    </div>
                    <div className="grid grid-cols-2 gap-4">
                      <div>
                        <label className="block text-sm text-slate-700 tracking-wider mb-2">Charges (₹)</label>
                        <input name="serviceCharges" type="number" defaultValue={showModal.data?.serviceCharges} required className="w-full px-5 py-4 rounded-2xl bg-slate-50 border-2 border-transparent focus:bg-white focus:border-blue-500 outline-none transition-all  text-slate-900 shadow-inner" />
                      </div>
                      <div className="flex items-end">
                        <label className="flex items-center gap-3 p-4 bg-slate-50 rounded-2xl cursor-pointer w-full border border-transparent hover:border-blue-100 transition-all">
                          <input type="checkbox" name="isActive" defaultChecked={showModal.data ? showModal.data.isActive : true} className="w-6 h-6 rounded-lg text-blue-600 focus:ring-blue-500 border-slate-300 shadow-sm" />
                          <span className="text-slate-700 uppercase text-xs tracking-wider">Service Active</span>
                        </label>
                      </div>
                    </div>
                    <div>
                      <label className="block text-sm text-slate-700 tracking-wider mb-2">Showcase Image</label>
                      <div className="flex items-center gap-6 p-6 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200 group hover:border-blue-300 transition-all cursor-pointer relative overflow-hidden">
                        <input name="image" type="file" accept="image/*" onChange={handleImageChange} required={!showModal.data} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
                        <div className="w-32 h-20 rounded-xl bg-white shadow-sm flex items-center justify-center overflow-hidden border border-slate-100">
                          {(imagePreview || showModal.data?.image) ? (
                            <img src={imagePreview || resolveImage(showModal.data?.image)} className="w-full h-full object-contain p-2" alt="Preview" />
                          ) : (
                            <svg className="w-8 h-8 text-slate-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M4 16l4.586-4.586a2 2 0 012.828 0L16 16m-2-2l1.586-1.586a2 2 0 012.828 0L20 14m-6-6h.01M6 20h12a2 2 0 002-2V6a2 2 0 00-2-2H6a2 2 0 00-2 2v12a2 2 0 002 2z" /></svg>
                          )}
                        </div>
                        <div className="flex-1">
                          <p className="text-slate-900">Select service image</p>
                          <p className="text-slate-400 text-xs font-lg">Best quality for service banner</p>
                        </div>
                      </div>
                    </div>

                    <div>
                      <label className="block text-sm text-slate-700 tracking-wider mb-2">Service Video (Optional)</label>
                      <div className="space-y-4">
                        <div className="flex items-center gap-6 p-6 bg-slate-50 rounded-3xl border-2 border-dashed border-slate-200 group hover:border-indigo-300 transition-all cursor-pointer relative overflow-hidden">
                          <input name="video" type="file" accept="video/*" onChange={handleVideoChange} className="absolute inset-0 opacity-0 cursor-pointer z-10" />
                          <div className="w-32 h-20 rounded-xl bg-white shadow-sm flex items-center justify-center overflow-hidden border border-slate-100">
                            {(videoPreview || (showModal.data?.video && !shouldRemoveVideo)) ? (
                              <video src={videoPreview || resolveImage(showModal.data?.video)} className="w-full h-full object-contain" />
                            ) : (
                              <svg className="w-8 h-8 text-slate-200" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={1.5} d="M15 10l4.553-2.276A1 1 0 0121 8.618v6.764a1 1 0 01-1.447.894L15 14M5 18h8a2 2 0 002-2V8a2 2 0 00-2-2H5a2 2 0 00-2 2v8a2 2 0 002 2z" /></svg>
                            )}
                          </div>
                          <div className="flex-1">
                            <p className="text-slate-900">Select service video</p>
                            <p className="text-slate-400 text-xs">MP4, WebM up to 50MB</p>
                          </div>
                        </div>

                        {(videoPreview || (showModal.data?.video && !shouldRemoveVideo)) && (
                          <button
                            type="button"
                            onClick={() => {
                              setVideoPreview("");
                              setShouldRemoveVideo(true);
                              // Clear the file input
                              const input = document.querySelector('input[name="video"]') as HTMLInputElement;
                              if (input) input.value = "";
                            }}
                            className="text-red-500 text-xs font-black uppercase tracking-widest flex items-center gap-2 hover:text-red-600 transition-colors"
                          >
                            <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
                            Remove Video
                          </button>
                        )}
                      </div>
                    </div>
                  </>
                )}
              </form>
            </div>

            <div className="p-8 bg-slate-50/50 rounded-b-3xl border-t border-slate-100 flex gap-4">
              <button
                onClick={() => { setShowModal({ type: null, data: null }); setImagePreview(""); }}
                className="flex-1 py-4 px-6 rounded-2xl bg-white border border-slate-200 text-slate-600 font-semibold tracking-widest hover:bg-slate-50 transition-all active:scale-[0.98]"
              >
                Cancel
              </button>
              <button
                type="submit"
                form="main-form"
                disabled={isSubmitting}
                className="flex-1 py-4 px-6 rounded-2xl bg-slate-900 text-white font-semibold tracking-widest hover:bg-slate-800 transition-all shadow-xl shadow-slate-200 active:scale-[0.98] disabled:opacity-50"
              >
                {isSubmitting ? 'Processing...' : (showModal.data ? 'Update' : 'Create')}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {/* Delete Confirmation Modal */}
      {showDeleteModal.data && typeof document !== "undefined" && createPortal(
        <div className="fixed inset-0 bg-black/60 backdrop-blur-sm z-[110] flex items-center justify-center p-4">
          <div className="bg-white rounded-[2rem] shadow-2xl p-10 w-full max-w-md animate-in fade-in slide-in-from-bottom-4 duration-300">
            <div className="w-20 h-20 bg-red-50 rounded-full flex items-center justify-center mx-auto mb-6 border-4 border-white shadow-lg">
              <svg className="w-10 h-10 text-red-600" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2.5} d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" /></svg>
            </div>
            <h3 className="text-2xl text-center text-slate-900 mb-2">Are you sure?</h3>
            <p className="text-slate-400 text-center text-sm mb-8 leading-relaxed">
              This action will permanently delete <span className="text-slate-900">"{showDeleteModal.data.name}"</span> and cannot be undone.
            </p>
            <div className="flex gap-4">
              <button onClick={() => setShowDeleteModal({ type: null, data: null })} className="flex-1 py-4 rounded-2xl bg-slate-100 text-slate-800 font-semibold hover:bg-slate-200 transition-all active:scale-[0.98]">Cancel</button>
              <button
                onClick={handleDelete}
                disabled={isSubmitting}
                className="flex-1 py-4 rounded-2xl bg-red-600 text-white font-semibold shadow-lg shadow-red-200 hover:bg-red-700 transition-all active:scale-[0.98] disabled:opacity-50"
              >
                {isSubmitting ? 'Deleting...' : 'Confirm'}
              </button>
            </div>
          </div>
        </div>,
        document.body
      )}

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
