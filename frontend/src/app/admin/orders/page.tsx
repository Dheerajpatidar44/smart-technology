"use client";
import React, { useState, useEffect } from "react";
import Toast from "@/components/Toast";
import LoadingSpinner from "@/components/LoadingSpinner";

export default function OrdersPage() {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchTerm, setSearchTerm] = useState("");
  const [statusFilter, setStatusFilter] = useState("All");
  const [toast, setToast] = useState<{message: string, type: 'success' | 'error' | 'warning' | 'info'} | null>(null);
  const [showStatusModal, setShowStatusModal] = useState<any>(null);
  const [showDeleteModal, setShowDeleteModal] = useState<any>(null);
  const [showEditModal, setShowEditModal] = useState<any>(null);
  const [productStock, setProductStock] = useState<number>(0);
  const [error, setError] = useState<string | null>(null);

  const fetchOrders = async () => {
    try {
      const token = localStorage.getItem("adminToken");
      if (!token) {
        setError("No authentication token found");
        setLoading(false);
        return;
      }
      
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/orders`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      
      if (!res.ok) {
        if (res.status === 401) {
          setError("Session expired. Please login again.");
          localStorage.removeItem("adminToken");
          window.location.href = "/admin";
          return;
        }
        throw new Error(`Failed to fetch orders: ${res.status}`);
      }
      
      const data = await res.json();
      setOrders(data.orders || []);
      setError(null);
    } catch (error) {
      console.error("Error fetching orders:", error);
      setError("Failed to load orders");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchOrders();
    
    // Auto-refresh every 30 seconds
    const interval = setInterval(() => {
      fetchOrders();
    }, 30000);
    
    return () => clearInterval(interval);
  }, []);

  const updateStatus = async (orderId: string, status: string) => {
    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/orders/${orderId}`, {
        method: 'PUT',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ status })
      });

      if (res.ok) {
        await fetchOrders();
        setShowStatusModal(null);
        setToast({ message: 'Order status updated', type: 'success' });
      }
    } catch (error) {
      setToast({ message: 'Failed to update status', type: 'error' });
    }
  };

  const filteredOrders = orders.filter(order => {
    const matchesSearch = searchTerm === "" || 
      order.productName?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.customer?.name?.toLowerCase().includes(searchTerm.toLowerCase()) ||
      order.orderId?.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesStatus = statusFilter === "All" || order.status === statusFilter;
    return matchesSearch && matchesStatus;
  });

  if (loading) {
    return (
      <div className="max-w-7xl mx-auto p-6 flex items-center justify-center h-96">
        <LoadingSpinner size="lg" message="Loading orders..." />
      </div>
    );
  }

  if (error) {
    return (
      <div className="max-w-7xl mx-auto p-6">
        <div className="bg-red-50 border border-red-200 rounded-lg p-4 text-red-700">
          <p className="font-medium">Error: {error}</p>
          <button 
            onClick={fetchOrders}
            className="mt-2 px-4 py-2 bg-red-600 text-white rounded-lg hover:bg-red-700"
          >
            Retry
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-7xl mx-auto p-6">
      <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-100 p-5 shadow-sm">
          <div className="text-sm text-slate-500">Total Orders</div>
          <div className="text-2xl font-bold text-slate-900 mt-2">{orders.length}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-100 p-5 shadow-sm">
          <div className="text-sm text-slate-500">Pending</div>
          <div className="text-2xl font-bold text-yellow-600 mt-2">{orders.filter(o => o.status === 'Pending').length}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-100 p-5 shadow-sm">
          <div className="text-sm text-slate-500">Confirmed</div>
          <div className="text-2xl font-bold text-blue-600 mt-2">{orders.filter(o => o.status === 'Confirmed').length}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-100 p-5 shadow-sm">
          <div className="text-sm text-slate-500">Shipped</div>
          <div className="text-2xl font-bold text-indigo-600 mt-2">{orders.filter(o => o.status === 'Shipped').length}</div>
        </div>
        <div className="bg-white rounded-xl border border-slate-100 p-5 shadow-sm">
          <div className="text-sm text-slate-500">Delivered</div>
          <div className="text-2xl font-bold text-emerald-600 mt-2">{orders.filter(o => o.status === 'Delivered').length}</div>
        </div>
      </div>

      <div className="bg-white rounded-2xl p-6 shadow-sm border border-slate-100">
        <div className="flex items-center gap-4 mb-6">
          <div className="flex-1 relative">
            <svg className="absolute left-4 top-1/2 -translate-y-1/2 w-5 h-5 text-slate-400" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
              <circle cx="11" cy="11" r="8" />
              <path d="m21 21-4.35-4.35" />
            </svg>
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Search orders..."
              className="w-full pl-12 pr-4 py-3 rounded-xl border border-slate-200 bg-slate-50 text-slate-700 placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-300"
            />
          </div>
          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-6 py-3 rounded-xl bg-slate-50 text-slate-700 border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-300"
          >
            <option>All</option>
            <option>Pending</option>
            <option>Confirmed</option>
            <option>Shipped</option>
            <option>Delivered</option>
            <option>Cancelled</option>
          </select>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-slate-200">
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Order ID</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Customer</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Product</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Qty</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Amount</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Status</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Date</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-slate-700">Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredOrders.map((order) => (
                <tr key={order._id} className="border-b border-slate-100 hover:bg-slate-50">
                  <td className="py-3 px-4 text-sm font-medium text-slate-900">{order.orderId}</td>
                  <td className="py-3 px-4">
                    <div className="text-sm font-medium text-slate-900">{order.customer?.name}</div>
                    <div className="text-xs text-slate-500">{order.customer?.phone || order.phone}</div>
                  </td>
                  <td className="py-3 px-4 text-sm text-slate-700">{order.productName}</td>
                  <td className="py-3 px-4 text-sm text-slate-700">{order.quantity}</td>
                  <td className="py-3 px-4 text-sm font-semibold text-slate-900">₹{order.totalAmount}</td>
                  <td className="py-3 px-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-semibold ${
                      order.status === 'Delivered' ? 'bg-emerald-100 text-emerald-700' :
                      order.status === 'Shipped' ? 'bg-indigo-100 text-indigo-700' :
                      order.status === 'Confirmed' ? 'bg-blue-100 text-blue-700' :
                      order.status === 'Cancelled' ? 'bg-red-100 text-red-700' :
                      'bg-yellow-100 text-yellow-700'
                    }`}>
                      {order.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-sm text-slate-600">{new Date(order.createdAt).toLocaleDateString()}</td>
                  <td className="py-3 px-4">
                    <div className="flex gap-2">
                      <button 
                        onClick={async () => {
                          try {
                            const token = localStorage.getItem("adminToken");
                            const productId = order.product?._id || order.product;
                            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/products`, {
                              headers: { Authorization: `Bearer ${token}` }
                            });
                            const data = await res.json();
                            const product = data.products?.find((p: any) => p._id === productId);
                            setProductStock(product?.stock || 0);
                            setShowEditModal(order);
                          } catch (error) {
                            console.error('Error fetching stock:', error);
                            setProductStock(0);
                            setShowEditModal(order);
                          }
                        }}
                        className="px-3 py-1 bg-blue-600 text-white rounded-lg text-xs hover:bg-blue-700"
                      >
                        Edit
                      </button>
                      <button 
                        onClick={() => setShowStatusModal(order)}
                        className="px-3 py-1 bg-slate-900 text-white rounded-lg text-xs hover:bg-slate-800"
                      >
                        Status
                      </button>
                      <button 
                        onClick={() => setShowDeleteModal(order)}
                        className="px-3 py-1 bg-red-600 text-white rounded-lg text-xs hover:bg-red-700"
                      >
                        Delete
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {filteredOrders.length === 0 && (
            <div className="text-center py-12">
              <p className="text-slate-500">No orders found</p>
            </div>
          )}
        </div>
      </div>

      {showStatusModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md">
            <h2 className="text-xl font-bold text-slate-900 mb-4">Update Order Status</h2>
            <div className="space-y-3">
              {['Pending', 'Confirmed', 'Shipped', 'Delivered', 'Cancelled'].map(status => (
                <button
                  key={status}
                  onClick={() => updateStatus(showStatusModal._id, status)}
                  className={`w-full px-4 py-3 rounded-xl text-left font-medium transition-colors ${
                    showStatusModal.status === status 
                      ? 'bg-slate-900 text-white' 
                      : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
                  }`}
                >
                  {status}
                </button>
              ))}
            </div>
            <button
              onClick={() => setShowStatusModal(null)}
              className="w-full mt-4 px-4 py-3 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50"
            >
              Cancel
            </button>
          </div>
        </div>
      )}

      {showEditModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-lg max-h-[85vh] overflow-y-auto">
            <h2 className="text-xl font-bold text-slate-900 mb-4">Edit Order Quantity</h2>
            <form onSubmit={async (e) => {
              e.preventDefault();
              const formData = new FormData(e.currentTarget);
              const newQty = Number(formData.get('quantity'));
              
              // Fetch current stock
              const token = localStorage.getItem("adminToken");
              const productId = showEditModal.product?._id || showEditModal.product;
              const stockRes = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/products`, {
                headers: { Authorization: `Bearer ${token}` }
              });
              const stockData = await stockRes.json();
              const productData = stockData.products?.find((p: any) => p._id === productId);
              const currentStock = productData?.stock || 0;
              
              if (newQty > currentStock + showEditModal.quantity) {
                setToast({ message: `Only ${currentStock + showEditModal.quantity} units available in stock`, type: 'error' });
                return;
              }
              
              const newTotal = showEditModal.price * newQty;
              try {
                const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/orders/${showEditModal._id}`, {
                  method: 'PUT',
                  headers: { 
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${token}` 
                  },
                  body: JSON.stringify({
                    quantity: newQty,
                    totalAmount: newTotal
                  })
                });
                if (res.ok) {
                  setShowEditModal(null);
                  setToast({ message: 'Order quantity updated successfully', type: 'success' });
                  fetchOrders();
                } else {
                  setToast({ message: 'Failed to update order', type: 'error' });
                }
              } catch (error) {
                setToast({ message: 'Failed to update order', type: 'error' });
              }
            }}>
              <div className="space-y-3">
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-slate-50 rounded-lg p-3 border border-slate-200">
                    <p className="text-xs text-slate-600 mb-1">Product</p>
                    <p className="font-bold text-slate-900">{showEditModal.productName}</p>
                  </div>
                  <div className="bg-blue-50 rounded-lg p-3 border border-blue-200">
                    <p className="text-xs text-blue-700 mb-1">Customer</p>
                    <p className="text-sm font-semibold text-slate-900 truncate">{showEditModal.customer?.name || 'N/A'}</p>
                  </div>
                </div>
                
                <div className="grid grid-cols-2 gap-3">
                  <div className="bg-amber-50 rounded-lg p-3 border border-amber-200">
                    <div className="flex items-center justify-between mb-2">
                      <div>
                        <p className="text-xs text-amber-700">Live Stock</p>
                        <p className="text-2xl font-bold text-amber-600">{productStock}</p>
                      </div>
                      <button
                        type="button"
                        onClick={async () => {
                          try {
                            const token = localStorage.getItem("adminToken");
                            const productId = showEditModal.product?._id || showEditModal.product;
                            const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/products`, {
                              headers: { Authorization: `Bearer ${token}` }
                            });
                            const data = await res.json();
                            const product = data.products?.find((p: any) => p._id === productId);
                            setProductStock(product?.stock || 0);
                          } catch (error) {
                            console.error('Error refreshing stock:', error);
                          }
                        }}
                        className="px-2 py-1 bg-amber-600 text-white rounded text-xs hover:bg-amber-700"
                      >
                        ↻
                      </button>
                    </div>
                    <p className="text-xs text-amber-700">Max: {productStock + showEditModal.quantity}</p>
                  </div>
                  
                  <div className="bg-emerald-50 rounded-lg p-3 border border-emerald-200">
                    <p className="text-xs text-emerald-700 mb-1">Price/unit</p>
                    <p className="text-2xl font-bold text-emerald-600">₹{showEditModal.price}</p>
                  </div>
                </div>
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-2">Quantity *</label>
                  <input 
                    name="quantity" 
                    type="number" 
                    defaultValue={showEditModal.quantity} 
                    min="1" 
                    max={productStock + showEditModal.quantity}
                    required 
                    className="w-full px-4 py-3 rounded-lg border-2 border-slate-300 bg-white text-slate-900 focus:border-blue-500 focus:outline-none" 
                  />
                </div>
              </div>
              <div className="flex gap-3 mt-5">
                <button type="button" onClick={() => setShowEditModal(null)} className="flex-1 px-4 py-3 rounded-xl border-2 border-slate-300 text-slate-700 hover:bg-slate-50 font-medium">
                  Cancel
                </button>
                <button type="submit" className="flex-1 px-4 py-3 rounded-xl bg-blue-600 text-white hover:bg-blue-700 font-medium">
                  Update Quantity
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {showDeleteModal && (
        <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-6 w-full max-w-md">
            <h2 className="text-xl font-bold text-slate-900 mb-4">Delete Order</h2>
            <p className="text-slate-600 mb-4">Are you sure you want to delete this order?</p>
            <div className="bg-slate-50 rounded-lg p-4 mb-6">
              <p className="text-sm font-semibold text-slate-900">{showDeleteModal.productName}</p>
              <p className="text-xs text-slate-600 mt-1">Order ID: {showDeleteModal.orderId}</p>
              <p className="text-xs text-slate-600">Customer: {showDeleteModal.customer?.name}</p>
            </div>
            <div className="flex gap-3">
              <button
                onClick={() => setShowDeleteModal(null)}
                className="flex-1 px-4 py-3 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                onClick={async () => {
                  try {
                    const token = localStorage.getItem("adminToken");
                    await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/orders/${showDeleteModal._id}`, {
                      method: 'DELETE',
                      headers: { Authorization: `Bearer ${token}` }
                    });
                    setShowDeleteModal(null);
                    setToast({ message: 'Order deleted successfully', type: 'success' });
                    fetchOrders();
                  } catch (error) {
                    setToast({ message: 'Failed to delete order', type: 'error' });
                  }
                }}
                className="flex-1 px-4 py-3 rounded-xl bg-red-600 text-white hover:bg-red-700"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <Toast message={toast.message} type={toast.type} onClose={() => setToast(null)} />}
    </div>
  );
}
