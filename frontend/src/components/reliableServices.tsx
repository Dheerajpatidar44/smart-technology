export default function ReliableServices() {
  const features = [
    { icon: "🔧", title: "Expert Technicians", desc: "Certified professionals with years of experience" },
    { icon: "⚡", title: "Quick Service", desc: "Same-day repairs for urgent issues" },
    { icon: "💯", title: "Genuine Parts", desc: "Only authentic spare parts used" },
    { icon: "🛡️", title: "90-Day Warranty", desc: "Quality guaranteed on all repairs" }
  ];

  return (
    <section className="bg-gradient-to-br from-[#0C1B33] to-[#1e3a5f] text-white py-12 md:py-16">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 md:gap-12 items-center">
          {/* LEFT TEXT SECTION */}
          <div>
            <h2 className="text-3xl md:text-4xl font-bold mb-4 md:mb-6">
              Reliable Home Appliance Repair Services
            </h2>
            <p className="text-white/90 leading-relaxed text-sm md:text-base mb-6">
              We provide expert repair solutions for all major home appliances, including washing machines, refrigerators, AC units, and televisions. Our certified technicians ensure fast, accurate, and long-lasting repairs.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-6">
              {features.map((feature, index) => (
                <div key={index} className="flex items-start gap-3 bg-white/10 backdrop-blur-sm rounded-xl p-4 border border-white/20">
                  <span className="text-2xl">{feature.icon}</span>
                  <div>
                    <h3 className="font-bold text-sm md:text-base mb-1">{feature.title}</h3>
                    <p className="text-xs md:text-sm text-white/80">{feature.desc}</p>
                  </div>
                </div>
              ))}
            </div>

            <p className="text-white/90 text-sm md:text-base italic">
              "When you choose us, you choose quality you can trust and service you can rely on."
            </p>
          </div>

          {/* RIGHT IMAGE SECTION */}
          <div className="flex justify-center lg:justify-end">
            <div className="relative">
              <div className="absolute inset-0 bg-blue-500/20 rounded-full blur-3xl"></div>
              <img
                src="/reliableServices.png"
                alt="Reliable Repair Service"
                className="relative rounded-full w-64 h-64 md:w-80 md:h-80 lg:w-96 lg:h-96 object-cover border-4 border-white/20 shadow-2xl"
              />
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
