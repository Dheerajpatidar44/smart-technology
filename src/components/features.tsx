"use client";
import React, { useEffect, useRef } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";

const FEATURES_DATA = [
  {
    name: "24x7 Support",
    description: "Always here for your emergencies with expert real-time solutions.",
    image: "/features/support.png",
  },
  {
    name: "Expert Technicians",
    description: "Certified & background checked professionals for your safety.",
    image: "/features/technician.png",
  },
  {
    name: "Easy Booking",
    description: "Schedule in seconds via our intuitive app and track progress.",
    image: "/features/booking.png",
  },
  {
    name: "Doorstep Service",
    description: "Quality care delivered to your home without any extra hassle.",
    image: "/features/doorstep.png",
  }
];

const Features = () => {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    gsap.registerPlugin(ScrollTrigger);

    const ctx = gsap.context(() => {
      gsap.fromTo(
        ".feature-card",
        { opacity: 0, y: 40 },
        {
          opacity: 1,
          y: 0,
          stagger: 0.1,
          duration: 0.6,
          ease: "power2.out",
          scrollTrigger: {
            trigger: containerRef.current,
            start: "top 80%",
            once: true
          }
        }
      );
    }, containerRef);

    return () => ctx.revert();
  }, []);

  return (
    <section className="w-full bg-gradient-to-br from-blue-50 to-white py-10 px-6 md:px-12" ref={containerRef}>
      <div className="max-w-7xl mx-auto text-center">
        {/* Title */}
        <h2 className="text-3xl md:text-4xl font-bold text-black mb-4">
          Why Choose Smart TechInfo?
        </h2>
        <p className="text-lg text-gray-600 mb-12 max-w-2xl mx-auto">
          Innovative appliance solutions blending professional expertise with smart technology – the future of home repair, today.
        </p>

        {/* Product Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
          {FEATURES_DATA.map((product, index) => (
            <div
              key={index}
              className="feature-card bg-white rounded-3xl shadow-xl hover:shadow-2xl transition-all overflow-hidden group"
            >
              <div className="h-52 overflow-hidden">
                <img
                  src={product.image}
                  alt={product.name}
                  className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                />
              </div>
              <div className="p-6 text-left">
                <h3 className="text-xl font-bold text-[#161F80] mb-2">{product.name}</h3>
                <p className="text-gray-600 text-sm">{product.description}</p>
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};

export default Features;
