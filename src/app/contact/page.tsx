"use client";
import { useState } from "react";
import { useRouter } from "next/navigation";
// import ThankYouPage from "@/components/thankyouPage";
import Toast from "@/components/Toast";
import MobileBottomNav from "@/components/MobileBottomNav";
import {
  Phone,
  Mail,
  MessageSquare,
  ChevronDown,
  User,
  PencilLine,
  ArrowLeft,
} from "lucide-react";

export default function Page() {
  const router = useRouter();
  const [formData, setFormData] = useState({ name: '', email: '', subject: '', message: '' });
  const [toast, setToast] = useState<{ message: string; type: "success" | "error" | "warning" } | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [expandedFaq, setExpandedFaq] = useState<number | null>(null);
  const faqs = [
    { q: "How do I book a service?", a: "Go to the 'Book Service' page, select your service, fill in your details, choose a date and time slot, and confirm your booking." },
    { q: "How can I track my booking?", a: "Login to your dashboard to see all your bookings with real-time status updates. You'll also receive notifications for any changes." },
    { q: "What payment methods do you accept?", a: "We accept cash on delivery, UPI, credit/debit cards, and net banking. Payment is collected after service completion." },
    { q: "Can I reschedule my booking?", a: "Yes! Go to your dashboard, find your booking, and click 'Reschedule' to choose a new date and time." },
    { q: "What is your service warranty?", a: "All our repairs come with a 90-day warranty on parts and labor. If you face any issues, contact us immediately." },
    { q: "How do I cancel a booking?", a: "Contact our support team at +91 96855 30890 or email us. Cancellations made 24 hours before the scheduled time are free." },
    { q: "Are your technicians certified?", a: "Yes, all our technicians are trained, certified, and background-verified professionals with years of experience." },
    { q: "What areas do you serve?", a: "We currently serve Dhar and nearby areas. Enter your location during booking to check service availability." },
    { q: "How do I update my profile?", a: "Go to your profile page from the dashboard and click 'Edit Profile' to update your name, email, phone, or address." },
    { q: "How can I rate my service?", a: "After service completion, you'll see a 'Rate Service' button in your dashboard. Share your experience and help us improve!" },
  ];

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!formData.name || !formData.email || !formData.subject || !formData.message) {
      setToast({ message: 'Please fill all fields', type: 'warning' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch(`${process.env.NEXT_PUBLIC_API_URL || ''}/contacts`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(formData)
      });

      const data = await res.json();
      
      if (!res.ok) {
        setToast({ message: data.message || 'Failed to send message', type: 'error' });
        return;
      }

      setToast({ message: 'Message sent successfully! We\'ll get back to you soon.', type: 'success' });
      setFormData({ name: '', email: '', subject: '', message: '' });
    } catch (error) {
      setToast({ message: 'Failed to send message. Please try again.', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-50 via-blue-50 to-slate-100 pb-24 md:pb-8">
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
          <div className="text-center">
            <h1 className="text-3xl md:text-5xl font-bold mb-3">Get in Touch</h1>
            <p className="text-blue-200 text-sm md:text-lg">We're here to help! Reach out to us anytime</p>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 md:px-6 py-8 md:py-12">
        {/* Support Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          <a href="tel:+919685530890" className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 text-center hover:shadow-lg hover:border-blue-300 transition-all cursor-pointer transform hover:-translate-y-1">
            <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <Phone className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Call Support</h3>
            <p className="text-sm text-slate-600 mb-4">Available 24/7 for your assistance</p>
            <span className="text-blue-600 font-semibold hover:underline">+91 96855 30890</span>
          </a>

          <a href="mailto:smarttechinfo68@gmail.com" className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 text-center hover:shadow-lg hover:border-emerald-300 transition-all cursor-pointer transform hover:-translate-y-1">
            <div className="w-16 h-16 bg-gradient-to-br from-emerald-500 to-green-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <Mail className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Email Us</h3>
            <p className="text-sm text-slate-600 mb-4">Get response within 24 hours</p>
            <span className="text-blue-600 font-semibold hover:underline text-sm break-all">smarttechinfo68@gmail.com</span>
          </a>

          <div className="bg-white rounded-xl border border-slate-200 shadow-sm p-6 text-center hover:shadow-lg hover:border-purple-300 transition-all transform hover:-translate-y-1">
            <div className="w-16 h-16 bg-gradient-to-br from-purple-500 to-pink-600 rounded-full flex items-center justify-center mx-auto mb-4">
              <MessageSquare className="w-8 h-8 text-white" />
            </div>
            <h3 className="text-lg font-bold text-slate-900 mb-2">Visit Us</h3>
            <p className="text-sm text-slate-600 mb-4">Come meet us at our office</p>
            <p className="text-sm text-slate-700 font-medium">Mandav Road, Dhar</p>
          </div>
        </div>

        {/* FAQ and Contact Form */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mb-12">
          {/* FAQ Section */}
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            <h2 className="text-2xl font-bold text-slate-900 mb-6">Frequently Asked Questions</h2>
            <div className="space-y-3">
              {faqs.map((faq, i) => (
                <div key={i} className="border border-gray-200 rounded-xl overflow-hidden">
                  <button
                    onClick={() => setExpandedFaq(expandedFaq === i ? null : i)}
                    className="w-full flex justify-between items-center p-4 bg-gray-50 hover:bg-gray-100 transition text-left"
                  >
                    <span className="text-sm md:text-base font-medium text-gray-900">{faq.q}</span>
                    <ChevronDown 
                      size={20} 
                      className={`transition-transform flex-shrink-0 ml-2 text-slate-600 ${expandedFaq === i ? 'rotate-180' : ''}`}
                    />
                  </button>
                  {expandedFaq === i && (
                    <div className="p-4 bg-white text-sm text-gray-600 border-t border-gray-200">
                      {faq.a}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>

          {/* Contact Form */}
          <form onSubmit={handleSubmit} className="bg-white rounded-xl border border-slate-200 shadow-sm p-6">
            <h2 className="text-xl font-bold text-slate-900 mb-6">Send us a Message</h2>

            <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
              <User size={18} /> Full Name
            </label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
              placeholder="Your Name"
              required
              className="w-full mt-1 mb-4 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-slate-900 placeholder:text-slate-400"
            />

            <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
              <Mail size={18} /> Email
            </label>
            <input
              type="email"
              value={formData.email}
              onChange={(e) => setFormData({ ...formData, email: e.target.value })}
              placeholder="Enter Email"
              required
              className="w-full mt-1 mb-4 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-slate-900 placeholder:text-slate-400"
            />

            <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
              <PencilLine size={18} /> Subject
            </label>
            <input
              type="text"
              value={formData.subject}
              onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
              placeholder="Subject"
              required
              className="w-full mt-1 mb-4 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 bg-white text-slate-900 placeholder:text-slate-400"
            />

            <label className="text-sm font-medium text-slate-700 flex items-center gap-2">
              <MessageSquare size={18} /> Message
            </label>
            <textarea
              rows={4}
              value={formData.message}
              onChange={(e) => setFormData({ ...formData, message: e.target.value })}
              placeholder="Write your message"
              required
              className="w-full mt-1 mb-6 px-3 py-2 border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none bg-white text-slate-900 placeholder:text-slate-400"
            ></textarea>

            <button 
              type="submit"
              disabled={submitting}
              className="w-full bg-[#0C1B33] hover:bg-[#1e3a5f] text-white px-5 py-3 rounded-lg transition disabled:opacity-50 font-semibold"
            >
              {submitting ? 'Sending...' : 'Send Message'}
            </button>
          </form>
        </div>

        {/* Common Issues Section */}
        <div className="mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-slate-900 text-center mb-8">
            Common Issues & Solutions
          </h2>
          <div className="bg-gradient-to-br from-[#0C1B33] to-[#1e3a5f] rounded-xl p-6 md:p-8 text-white grid grid-cols-1 md:grid-cols-3 gap-6">
            <div className="space-y-3">
              <h3 className="text-xl font-bold">Booking Issues</h3>
              <p className="text-sm text-white/80">
                Having trouble booking a service? Make sure you're logged in and all required fields are filled correctly.
              </p>
              <a href="/book" className="inline-block text-sm font-semibold hover:underline hover:text-blue-200 transition-colors mt-2">
                Try booking again →
              </a>
            </div>

            <div className="space-y-3">
              <h3 className="text-xl font-bold">Payment Issues</h3>
              <p className="text-sm text-white/80">
                Payment not going through? Try a different payment method or contact your bank for assistance.
              </p>
              <a href="tel:+919685530890" className="inline-block text-sm font-semibold hover:underline hover:text-blue-200 transition-colors mt-2">
                Contact support →
              </a>
            </div>

            <div className="space-y-3">
              <h3 className="text-xl font-bold">Track Booking</h3>
              <p className="text-sm text-white/80">
                Want to know your booking status? Check your dashboard for real-time updates and technician details.
              </p>
              <a href="/dashboard" className="inline-block text-sm font-semibold hover:underline hover:text-blue-200 transition-colors mt-2">
                Go to dashboard →
              </a>
            </div>
          </div>
        </div>
      </div>

      {/* <ThankYouPage /> */}
      <MobileBottomNav />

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
