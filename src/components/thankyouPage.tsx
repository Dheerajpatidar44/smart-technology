"use client";
import { useRouter } from "next/navigation";
import { Phone, Mail, MapPin } from "lucide-react";

export default function ThankYouPage() {
  const router = useRouter();

  return (
    <section className="bg-gradient-to-br from-slate-50 to-white py-12 md:py-16">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="text-center mb-10">
          <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-3">
            Ready to Get Started?
          </h2>
          <p className="text-slate-600 text-sm md:text-base max-w-2xl mx-auto">
            Book your service now or get in touch with us for any queries
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto">
          {/* Book Service Card */}
          <div className="bg-gradient-to-br from-[#0C1B33] to-[#1e3a5f] rounded-xl p-8 text-white text-center">
            <div className="w-16 h-16 bg-white/20 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-3xl">📅</span>
            </div>
            <h3 className="text-xl font-bold mb-2">Book a Service</h3>
            <p className="text-white/80 text-sm mb-6">Schedule your repair in just a few clicks</p>
            <button
              onClick={() => {
                const token = localStorage.getItem("token");
                router.push(token ? "/book" : "/user-login?redirect=/book");
              }}
              className="bg-white text-[#0C1B33] px-6 py-3 rounded-lg font-semibold hover:bg-white/90 transition-all"
            >
              Book Now
            </button>
          </div>

          {/* Contact Card */}
          <div className="bg-white border-2 border-slate-200 rounded-xl p-8 text-center">
            <div className="w-16 h-16 bg-blue-50 rounded-full flex items-center justify-center mx-auto mb-4">
              <span className="text-3xl">💬</span>
            </div>
            <h3 className="text-xl font-bold text-slate-900 mb-2">Contact Us</h3>
            <p className="text-slate-600 text-sm mb-6">Have questions? We're here to help</p>
            <button
              onClick={() => router.push("/contact")}
              className="bg-[#0C1B33] text-white px-6 py-3 rounded-lg font-semibold hover:bg-[#16294d] transition-all"
            >
              Get in Touch
            </button>
          </div>
        </div>

        {/* Quick Contact Info */}
        <div className="flex flex-wrap justify-center items-center gap-6 mt-10 text-sm text-slate-600">
          <div className="flex items-center gap-2">
            <Phone className="w-4 h-4 text-blue-600" />
            <a href="tel:+919685530890" className="hover:text-blue-600">9685530890</a>
          </div>
          <div className="flex items-center gap-2">
            <Mail className="w-4 h-4 text-blue-600" />
            <a href="mailto:smarttechinfo68@gmail.com" className="hover:text-blue-600">smarttechinfo68@gmail.com</a>
          </div>
          <div className="flex items-center gap-2">
            <MapPin className="w-4 h-4 text-blue-600" />
            <span>Mandav Road, Dhar</span>
          </div>
        </div>
      </div>
    </section>
  );
}
