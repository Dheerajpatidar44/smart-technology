"use client";
import { useState, useEffect } from "react";
import { Mail, User, Calendar, MessageSquare, Trash2, Eye, CheckCircle, Archive } from "lucide-react";
import Toast from "@/components/Toast";

export default function AdminContactsPage() {
  const [contacts, setContacts] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedContact, setSelectedContact] = useState<any>(null);
  const [showModal, setShowModal] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "warning" } | null>(null);
  const [filter, setFilter] = useState("all");
  const [deleteConfirm, setDeleteConfirm] = useState<string | null>(null);

  useEffect(() => {
    fetchContacts();
  }, []);

  const fetchContacts = async () => {
    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/contacts`, {
        headers: { Authorization: `Bearer ${token}` }
      });
      const data = await res.json();
      setContacts(data);
    } catch (error) {
      console.error("Error fetching contacts:", error);
      setToast({ message: "Failed to load contacts", type: "error" });
    } finally {
      setLoading(false);
    }
  };

  const updateStatus = async (id: string, status: string) => {
    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/contacts/${id}`, {
        method: 'PATCH',
        headers: { 
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}` 
        },
        body: JSON.stringify({ status })
      });

      if (!res.ok) throw new Error();

      setToast({ message: "Status updated successfully", type: "success" });
      fetchContacts();
      setShowModal(false);
    } catch (error) {
      setToast({ message: "Failed to update status", type: "error" });
    }
  };

  const deleteContact = async (id: string) => {
    try {
      const token = localStorage.getItem("adminToken");
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/contacts/${id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` }
      });

      if (!res.ok) throw new Error();

      setToast({ message: "Message deleted successfully", type: "success" });
      fetchContacts();
      setShowModal(false);
      setDeleteConfirm(null);
    } catch (error) {
      setToast({ message: "Failed to delete message", type: "error" });
    }
  };

  const filteredContacts = contacts.filter(c => 
    filter === "all" || c.status === filter
  );

  const stats = {
    total: contacts.length,
    new: contacts.filter(c => c.status === 'new').length,
    read: contacts.filter(c => c.status === 'read').length,
    replied: contacts.filter(c => c.status === 'replied').length
  };

  if (loading) {
    return (
      <div className="p-3 sm:p-6">
        <div className="animate-pulse space-y-4">
          <div className="h-8 bg-gray-200 rounded w-48"></div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[...Array(4)].map((_, i) => (
              <div key={i} className="h-24 bg-gray-200 rounded-xl"></div>
            ))}
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="p-3 sm:p-6">
      <div className="mb-6">
        <h1 className="text-2xl sm:text-3xl font-bold text-slate-900 mb-2">Contact Messages</h1>
        <p className="text-slate-600 text-sm sm:text-base">Manage customer inquiries and support requests</p>
      </div>

      {/* Stats */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6">
        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <Mail className="w-8 h-8 text-blue-600" />
          </div>
          <p className="text-sm text-slate-600">Total Messages</p>
          <h3 className="text-2xl font-bold text-slate-900">{stats.total}</h3>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <MessageSquare className="w-8 h-8 text-amber-600" />
          </div>
          <p className="text-sm text-slate-600">New</p>
          <h3 className="text-2xl font-bold text-slate-900">{stats.new}</h3>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <Eye className="w-8 h-8 text-purple-600" />
          </div>
          <p className="text-sm text-slate-600">Read</p>
          <h3 className="text-2xl font-bold text-slate-900">{stats.read}</h3>
        </div>

        <div className="bg-white rounded-xl border border-slate-200 p-4 shadow-sm">
          <div className="flex items-center justify-between mb-2">
            <CheckCircle className="w-8 h-8 text-green-600" />
          </div>
          <p className="text-sm text-slate-600">Replied</p>
          <h3 className="text-2xl font-bold text-slate-900">{stats.replied}</h3>
        </div>
      </div>

      {/* Filters */}
      <div className="flex gap-2 mb-4 overflow-x-auto pb-2">
        {['all', 'new', 'read', 'replied', 'archived'].map(f => (
          <button
            key={f}
            onClick={() => setFilter(f)}
            className={`px-4 py-2 rounded-lg font-medium text-sm whitespace-nowrap transition-all ${
              filter === f
                ? 'bg-[#0C1B33] text-white'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {f.charAt(0).toUpperCase() + f.slice(1)}
          </button>
        ))}
      </div>

      {/* Messages List */}
      <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden">
        {filteredContacts.length === 0 ? (
          <div className="text-center py-12">
            <Mail className="w-16 h-16 text-slate-300 mx-auto mb-4" />
            <p className="text-slate-500">No messages found</p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full">
              <thead className="bg-slate-50 border-b border-slate-200">
                <tr>
                  <th className="text-left p-4 text-sm font-semibold text-slate-700">Name</th>
                  <th className="text-left p-4 text-sm font-semibold text-slate-700 hidden sm:table-cell">Email</th>
                  <th className="text-left p-4 text-sm font-semibold text-slate-700 hidden md:table-cell">Subject</th>
                  <th className="text-left p-4 text-sm font-semibold text-slate-700 hidden lg:table-cell">Date</th>
                  <th className="text-left p-4 text-sm font-semibold text-slate-700">Status</th>
                  <th className="text-left p-4 text-sm font-semibold text-slate-700">Actions</th>
                </tr>
              </thead>
              <tbody>
                {filteredContacts.map((contact) => (
                  <tr key={contact._id} className="border-b border-slate-100 hover:bg-slate-50">
                    <td className="p-4">
                      <div className="flex items-center gap-2">
                        <User className="w-4 h-4 text-slate-400" />
                        <span className="font-medium text-slate-900 text-sm">{contact.name}</span>
                      </div>
                    </td>
                    <td className="p-4 text-sm text-slate-600 hidden sm:table-cell">{contact.email}</td>
                    <td className="p-4 text-sm text-slate-600 hidden md:table-cell truncate max-w-xs">{contact.subject}</td>
                    <td className="p-4 text-sm text-slate-600 hidden lg:table-cell">
                      {new Date(contact.createdAt).toLocaleDateString()}
                    </td>
                    <td className="p-4">
                      <span className={`px-2 py-1 rounded-full text-xs font-semibold ${
                        contact.status === 'new' ? 'bg-amber-100 text-amber-700' :
                        contact.status === 'read' ? 'bg-purple-100 text-purple-700' :
                        contact.status === 'replied' ? 'bg-green-100 text-green-700' :
                        'bg-slate-100 text-slate-700'
                      }`}>
                        {contact.status}
                      </span>
                    </td>
                    <td className="p-4">
                      <div className="flex gap-2">
                        <button
                          onClick={() => { setSelectedContact(contact); setShowModal(true); }}
                          className="p-2 hover:bg-blue-50 rounded-lg transition-colors"
                          title="View"
                        >
                          <Eye className="w-4 h-4 text-blue-600" />
                        </button>
                        <button
                          onClick={() => setDeleteConfirm(contact._id)}
                          className="p-2 hover:bg-red-50 rounded-lg transition-colors"
                          title="Delete"
                        >
                          <Trash2 className="w-4 h-4 text-red-600" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* View Modal */}
      {showModal && selectedContact && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl w-full max-w-2xl max-h-[90vh] overflow-y-auto">
            <div className="bg-gradient-to-r from-[#0C1B33] to-[#1e3a5f] text-white p-6 rounded-t-2xl">
              <h2 className="text-xl font-bold">Message Details</h2>
            </div>

            <div className="p-6 space-y-4">
              <div>
                <label className="text-sm font-medium text-slate-600">From</label>
                <p className="text-slate-900 font-medium">{selectedContact.name}</p>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-600">Email</label>
                <p className="text-slate-900">{selectedContact.email}</p>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-600">Subject</label>
                <p className="text-slate-900 font-medium">{selectedContact.subject}</p>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-600">Message</label>
                <p className="text-slate-900 bg-slate-50 p-4 rounded-lg">{selectedContact.message}</p>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-600">Date</label>
                <p className="text-slate-900">{new Date(selectedContact.createdAt).toLocaleString()}</p>
              </div>

              <div>
                <label className="text-sm font-medium text-slate-600 mb-2 block">Update Status</label>
                <div className="flex gap-2 flex-wrap">
                  {['new', 'read', 'replied', 'archived'].map(status => (
                    <button
                      key={status}
                      onClick={() => updateStatus(selectedContact._id, status)}
                      className={`px-4 py-2 rounded-lg font-medium text-sm transition-all ${
                        selectedContact.status === status
                          ? 'bg-[#0C1B33] text-white'
                          : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                      }`}
                    >
                      {status.charAt(0).toUpperCase() + status.slice(1)}
                    </button>
                  ))}
                </div>
              </div>

              <div className="flex gap-3 pt-4">
                <button
                  onClick={() => setShowModal(false)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-3 rounded-xl font-semibold transition-all"
                >
                  Close
                </button>
                <button
                  onClick={() => deleteContact(selectedContact._id)}
                  className="px-6 bg-red-600 hover:bg-red-700 text-white py-3 rounded-xl font-semibold transition-all"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirm && (
        <div className="fixed inset-0 bg-black/40 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-2xl shadow-2xl p-8 w-full max-w-sm">
            <div className="text-center">
              <div className="w-16 h-16 bg-red-100 rounded-full flex items-center justify-center mx-auto mb-4">
                <Trash2 className="w-8 h-8 text-red-600" />
              </div>
              <h2 className="text-xl font-bold text-slate-900 mb-2">Delete Message</h2>
              <p className="text-slate-600 mb-6">Are you sure you want to delete this message? This action cannot be undone.</p>
              <div className="flex gap-3">
                <button
                  onClick={() => setDeleteConfirm(null)}
                  className="flex-1 bg-slate-100 hover:bg-slate-200 text-slate-700 py-3 rounded-xl font-medium transition-colors"
                >
                  Cancel
                </button>
                <button
                  onClick={() => deleteContact(deleteConfirm)}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white py-3 rounded-xl font-medium transition-colors"
                >
                  Delete
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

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
