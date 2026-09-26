import React from 'react';
import { Sparkles, Syringe, Activity, Star, MapPin, Phone, Menu, ArrowRight } from 'lucide-react';

export default function VersaiDermatologyLanding() {
  return (
    <div className="min-h-screen bg-[#FDFBF9] font-sans text-[#1E293B]">
      {/* Header */}
      <header className="sticky top-0 z-50 bg-[#FDFBF9]/95 backdrop-blur-md border-b border-stone-200 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-20 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 bg-[#1E293B] text-[#D4AF37] flex items-center justify-center rounded-sm">
              <Sparkles size={20} />
            </div>
            <div className="flex flex-col">
              <span className="text-xl font-serif font-bold tracking-wide text-[#1E293B] leading-none">VERSAI</span>
              <span className="text-[10px] font-semibold tracking-widest text-stone-500 uppercase mt-1">Dermatology & Aesthetics</span>
            </div>
          </div>
          <nav className="hidden md:flex items-center gap-8 font-medium text-sm tracking-widest uppercase text-stone-600">
            <a href="#expertise" className="hover:text-[#D4AF37] transition-colors">Expertise</a>
            <a href="#treatments" className="hover:text-[#D4AF37] transition-colors">Treatments</a>
            <button className="bg-[#D4AF37] hover:bg-[#b5952f] text-white px-7 py-2.5 rounded-none font-semibold transition-all shadow-md">
              Book Consultation
            </button>
          </nav>
          <button className="md:hidden text-[#1E293B]">
            <Menu size={28} />
          </button>
        </div>
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-stone-200">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 lg:py-32 flex flex-col-reverse lg:flex-row items-center gap-12">
          <div className="w-full lg:w-1/2 flex flex-col justify-center text-center lg:text-left z-10">
            <span className="text-[#D4AF37] font-bold tracking-widest uppercase mb-4 block text-sm flex items-center justify-center lg:justify-start gap-2">
              <Activity size={16} /> Board-Certified Medical Clinic
            </span>
            <h1 className="text-5xl md:text-6xl lg:text-7xl font-serif leading-tight mb-6 text-[#1E293B]">
              Clinical Precision.<br/>
              <span className="italic text-[#D4AF37]">Premium Results.</span>
            </h1>
            <p className="text-lg md:text-xl text-stone-600 mb-10 leading-relaxed max-w-lg mx-auto lg:mx-0 font-light">
              Advanced medical, aesthetic, and laser treatments using FDA-cleared technology. Experience personalized care tailored to your unique skin biology.
            </p>
            <div className="flex flex-col sm:flex-row items-center gap-4 justify-center lg:justify-start">
              <button className="w-full sm:w-auto bg-[#1E293B] hover:bg-[#0F172A] text-white px-10 py-4 font-bold tracking-widest uppercase text-sm transition-all flex items-center justify-center gap-3">
                Schedule a Visit <ArrowRight size={18} />
              </button>
            </div>
          </div>
          
          <div className="w-full lg:w-1/2 relative">
            <div className="absolute inset-0 bg-[#D4AF37] rounded-tl-[100px] rounded-br-[100px] transform translate-x-4 translate-y-4 opacity-10"></div>
            <img 
              src="https://images.unsplash.com/photo-1616394584738-fc6e612e71b9?auto=format&fit=crop&w=1200&q=80" 
              alt="Medical Dermatology Clinic" 
              className="relative z-10 w-full h-[500px] lg:h-[650px] object-cover rounded-tl-[100px] rounded-br-[100px] shadow-2xl grayscale-[20%]"
            />
          </div>
        </div>
      </section>

      {/* Services Section */}
      <section id="treatments" className="py-24 bg-white">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-20">
            <h2 className="text-4xl md:text-5xl font-serif text-[#1E293B] mb-4">World-Class Treatments</h2>
            <div className="w-16 h-1 bg-[#D4AF37] mx-auto mt-6"></div>
          </div>
          
          <div className="grid grid-cols-1 md:grid-cols-3 gap-10">
            {/* Service 1 */}
            <div className="group bg-[#FDFBF9] p-10 border border-stone-200 hover:border-[#D4AF37] transition-all duration-300 hover:shadow-xl cursor-pointer">
              <div className="w-16 h-16 bg-white text-[#D4AF37] rounded-sm flex items-center justify-center mb-8 shadow-sm group-hover:bg-[#1E293B] transition-colors">
                <Sparkles size={32} />
              </div>
              <h3 className="text-2xl font-serif font-bold text-[#1E293B] mb-4">Laser & Energy Devices</h3>
              <p className="text-stone-600 font-light leading-relaxed mb-4">
                State-of-the-art systems including Sofwave, Morpheus 8, and RevLite SI for precision skin tightening, lifting, and pigment correction.
              </p>
            </div>
            
            {/* Service 2 */}
            <div className="group bg-[#FDFBF9] p-10 border border-stone-200 hover:border-[#D4AF37] transition-all duration-300 hover:shadow-xl cursor-pointer">
              <div className="w-16 h-16 bg-white text-[#D4AF37] rounded-sm flex items-center justify-center mb-8 shadow-sm group-hover:bg-[#1E293B] transition-colors">
                <Syringe size={32} />
              </div>
              <h3 className="text-2xl font-serif font-bold text-[#1E293B] mb-4">Injectables & Bio-Remodeling</h3>
              <p className="text-stone-600 font-light leading-relaxed mb-4">
                Refined, natural results using premium neuromodulators, Profhilo, Rejuran Healer, and AnteAge MDX Exosomes.
              </p>
            </div>
            
            {/* Service 3 */}
            <div className="group bg-[#FDFBF9] p-10 border border-stone-200 hover:border-[#D4AF37] transition-all duration-300 hover:shadow-xl cursor-pointer">
              <div className="w-16 h-16 bg-white text-[#D4AF37] rounded-sm flex items-center justify-center mb-8 shadow-sm group-hover:bg-[#1E293B] transition-colors">
                <Activity size={32} />
              </div>
              <h3 className="text-2xl font-serif font-bold text-[#1E293B] mb-4">Medical Dermatology</h3>
              <p className="text-stone-600 font-light leading-relaxed mb-4">
                Evidence-based protocols for acne management, clinical scar repair, and advanced scalp therapies like Keravive.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Social Proof */}
      <section className="py-24 bg-[#1E293B] text-white relative">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center">
          <div className="flex justify-center gap-2 mb-10">
            {[1, 2, 3, 4, 5].map((star) => (
              <Star key={star} size={28} className="text-[#D4AF37] fill-[#D4AF37]" />
            ))}
          </div>
          <blockquote className="text-2xl md:text-3xl font-serif leading-relaxed mb-10 italic">
            "Finally, a clinic that uses real, medical-grade science. The board-certified approach completely changed my skin texture, and the results from the Morpheus 8 were incredible."
          </blockquote>
          <p className="text-[#D4AF37] font-semibold tracking-widest uppercase text-sm">
            — Verified Patient
          </p>
        </div>
      </section>

      {/* Footer */}
      <footer className="bg-white border-t border-stone-200 py-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 grid grid-cols-1 md:grid-cols-3 gap-16 text-center md:text-left">
          <div className="flex flex-col items-center md:items-start">
            <div className="flex items-center gap-3 mb-6">
              <div className="w-8 h-8 bg-[#1E293B] text-[#D4AF37] flex items-center justify-center rounded-sm">
                <Sparkles size={16} />
              </div>
              <span className="text-xl font-serif font-bold tracking-wide text-[#1E293B]">VERSAI</span>
            </div>
            <p className="text-stone-500 font-light leading-relaxed">
              Expert Diagnosis. Precision Treatment. Ready to achieve healthier, radiant skin?
            </p>
          </div>
          
          <div className="flex flex-col items-center md:items-start">
            <h4 className="text-[#1E293B] font-bold text-sm tracking-widest uppercase mb-6">Antipolo Branch</h4>
            <div className="space-y-4 text-stone-600 font-light">
              <div className="flex items-start gap-3">
                <MapPin size={20} className="text-[#D4AF37] shrink-0 mt-1" />
                <span>GF LS1-17, XentroMall Antipolo,<br />Sumulong Hwy, Brgy. Mambugan</span>
              </div>
              <div className="flex items-center gap-3">
                <Phone size={20} className="text-[#D4AF37] shrink-0" />
                <span>(02) 8561 4922 | +63 998 173 4729</span>
              </div>
            </div>
          </div>
          
          <div className="flex flex-col items-center md:items-start">
            <h4 className="text-[#1E293B] font-bold text-sm tracking-widest uppercase mb-6">Patient Portal</h4>
            <p className="text-stone-500 font-light mb-6">
              Book your consultation with our board-certified dermatologist today.
            </p>
            <button className="bg-[#1E293B] hover:bg-[#0F172A] text-white px-8 py-3 rounded-none font-semibold transition-colors w-full sm:w-auto uppercase text-sm tracking-widest shadow-md">
              Message Us
            </button>
          </div>
        </div>
      </footer>
    </div>
  );
}