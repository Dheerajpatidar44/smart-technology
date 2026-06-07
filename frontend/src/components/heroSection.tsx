"use client";
import { useRouter } from "next/navigation";

export default function HeroSection() {
  const router = useRouter();

  const handleBookNow = () => {
    const token = localStorage.getItem("token");
    if (!token) {
      router.push("/user-login?redirect=/book");
    } else {
      router.push("/book");
    }
  };

  return (
    <section
      className="relative w-full h-screen bg-cover bg-center flex items-center"
      style={{
        backgroundImage: "url('/features/image.png')",
      }}
    >
      {/* Dark Overlay */}
      <div className="absolute inset-0 bg-black/40"></div>

      {/* Content */}
      <div className="relative z-10 w-full px-4 md:px-6 text-white flex items-center h-full pb-20 md:pb-0">
        <div className="max-w-3xl ml-0 md:ml-12 lg:ml-24">
          <div className="inline-block bg-blue-500/20 backdrop-blur-sm border border-blue-300/30 rounded-full px-4 py-2 mb-4">
            <span className="text-sm md:text-base font-semibold">⚡ Fast & Reliable Service</span>
          </div>
          <h1 className="text-3xl md:text-5xl lg:text-6xl font-bold leading-tight mb-4">
            Get Your Appliances
            <br />
            <span className="text-blue-300">Fixed Fast</span> by
            <br />
            Trusted Experts
          </h1>
          <p className="text-base md:text-lg text-white/90 mb-6 max-w-2xl">
            Professional repair service at your doorstep in just 2 hours. Quality guaranteed with 90-day warranty.
          </p>
          <div className="flex flex-col sm:flex-row gap-3 md:gap-4">

            <button
              onClick={handleBookNow}
              className="bg-[#161F80] px-6 md:px-8 py-3 md:py-4 rounded-xl text-white font-semibold cursor-pointer transition-all duration-200 hover:bg-[#2a3fb8] hover:shadow-lg active:scale-95 text-sm md:text-base"
            >
              Book Service Now
            </button>

            <button
              onClick={() => router.push("/contact")}
              className="bg-white/10 backdrop-blur-sm border border-white/30 px-6 md:px-8 py-3 md:py-4 rounded-xl text-white font-semibold cursor-pointer transition-all duration-200 hover:bg-white hover:text-[#0C1B33] hover:shadow-lg active:scale-95 text-sm md:text-base"
            >
              Contact Us
            </button>

          </div>

          {/* Trust Indicators */}
          <div className="flex flex-wrap items-center gap-4 md:gap-6 mt-8 text-xs md:text-sm">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                <span className="text-white font-bold">✓</span>
              </div>
              <span>5000+ Happy Customers</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-blue-500 rounded-full flex items-center justify-center">
                <span className="text-white font-bold">⚡</span>
              </div>
              <span>Same Day Service</span>
            </div>
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 bg-purple-500 rounded-full flex items-center justify-center">
                <span className="text-white font-bold">★</span>
              </div>
              <span>4.8/5 Rating</span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
