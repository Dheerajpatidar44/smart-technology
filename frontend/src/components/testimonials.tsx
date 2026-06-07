"use client";
import React, { useEffect, useRef } from "react";
import { gsap } from "gsap";

export default function Testimonials() {
  const marqueeRef = useRef<HTMLDivElement>(null);
  const animationRef = useRef<gsap.core.Tween | null>(null);

  const testimonials = [
    {
      name: "Priya Sharma",
      location: "Dhar",
      rating: 5,
      review: "Excellent service! The technician fixed my washing machine in just 30 minutes. Very professional and courteous.",
      service: "Washing Machine Repair",
      image: "https://www.shutterstock.com/image-photo/happy-cute-latin-teenage-student-260nw-2438190507.jpg"
    },
    {
      name: "Rajesh Kumar",
      location: "Indore",
      rating: 5,
      review: "Quick response and quality work. My AC is working perfectly now. Highly recommend Smart TechInfo!",
      service: "AC Repair",
      image: "https://media.istockphoto.com/id/1332358775/photo/young-couple-shaking-hands-deal-contract-real-estate-investment-business-agreement-agent.jpg?s=612x612&w=0&k=20&c=tADtuQ9F_eKe_hMH0k5Ldg7N4p5BojisWf2n-jXar_I="
    },
    {
      name: "Anita Desai",
      location: "Dhar",
      rating: 5,
      review: "Best repair service I've ever used. Transparent pricing and genuine parts. Will definitely use again!",
      service: "Refrigerator Repair",
      image: "https://www.searchenginejournal.com/wp-content/uploads/2023/01/customer-reviews-63d8b1a454172-sej.png"
    },
  
  ];

  // Doubling testimonials for a seamless loop
  const doubledTestimonials = [...testimonials, ...testimonials];

  useEffect(() => {
    const marquee = marqueeRef.current;
    if (!marquee) return;

    animationRef.current = gsap.to(marquee, {
      xPercent: -50,
      duration: 25, // Adjusted for a smooth experience
      ease: "none",
      repeat: -1,
    });

    return () => {
      if (animationRef.current) animationRef.current.kill();
    };
  }, []);

  const handleMouseEnter = () => {
    if (animationRef.current) animationRef.current.pause();
  };

  const handleMouseLeave = () => {
    if (animationRef.current) animationRef.current.play();
  };

  return (
    <section id="testimonials" className="py-12 md:py-16 bg-gradient-to-b from-slate-50 to-white overflow-hidden">
      <div className="max-w-7xl mx-auto px-4 md:px-6">
        <div className="text-center mb-10 md:mb-12">
          <h2 className="text-3xl md:text-4xl font-bold text-slate-900 mb-3">
            Our Happy Customers
          </h2>
          <p className="text-slate-600 text-sm md:text-base max-w-2xl mx-auto">
            Don't just take our word for it - hear what our satisfied customers have to say about their experience
          </p>
        </div>

        {/* Marquee Wrapper */}
        <div
          className="relative overflow-visible"
          onMouseEnter={handleMouseEnter}
          onMouseLeave={handleMouseLeave}
        >
          <div
            ref={marqueeRef}
            className="flex gap-6 w-max"
          >
            {doubledTestimonials.map((testimonial, index) => (
              <div
                key={index}
                className="bg-white rounded-xl border border-slate-200 shadow-sm hover:shadow-xl transition-all duration-300 hover:-translate-y-2 p-6 w-[320px] md:w-[380px] flex-shrink-0"
              >
                <div className="flex items-center gap-4 mb-4">
                  <div className="relative">
                    <img
                      src={testimonial.image}
                      alt={testimonial.name}
                      className="w-16 h-16 rounded-full object-cover border-2 border-blue-500 shadow-sm"
                    />
                    <div className="absolute -bottom-1 -right-1 bg-blue-500 text-white rounded-full p-1 border-2 border-white">
                      <svg className="w-3 h-3 fill-current" viewBox="0 0 24 24">
                        <path d="M20.285 2l-11.285 11.567-5.286-5.011-3.714 3.716 9 8.728 15-15.285z" />
                      </svg>
                    </div>
                  </div>
                  <div>
                    <h3 className="font-bold text-slate-900 tracking-tight">{testimonial.name}</h3>
                    <p className="text-xs text-slate-500 font-medium">{testimonial.location}</p>
                  </div>
                </div>

                <div className="flex items-center gap-1 mb-3">
                  {[...Array(testimonial.rating)].map((_, i) => (
                    <span key={i} className="text-yellow-500 text-lg">★</span>
                  ))}
                </div>

                <p className="text-slate-600 text-sm mb-4 leading-relaxed italic font-medium">
                  "{testimonial.review}"
                </p>

                <div className="pt-4 border-t border-slate-100 flex items-center justify-between">
                  <span className="inline-block bg-blue-50 text-blue-700 text-[10px] font-black tracking-widest uppercase px-3 py-1 rounded-full">
                    {testimonial.service}
                  </span>
                  <div className="flex items-center gap-1 text-[10px] font-bold text-slate-400">
                    <svg className="w-3 h-3" fill="currentColor" viewBox="0 0 24 24">
                      <path d="M12 .587l3.668 7.568 8.332 1.151-6.064 5.828 1.48 8.279-7.416-3.967-7.417 3.967 1.481-8.279-6.064-5.828 8.332-1.151z" />
                    </svg>
                    VERIFIED
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}
