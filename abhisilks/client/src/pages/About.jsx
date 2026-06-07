// About page — cinematic redesign, 20-year journey, mixed layout
import React from 'react';
import { Link } from 'react-router-dom';
import Navbar from '../components/Navbar';
import Footer from '../components/Footer';
import CartDrawer from '../components/CartDrawer';
import WishlistDrawer from '../components/WishlistDrawer';
import BottomNav from '../components/ui/BottomNav';
import {
  Heart, Shield, Star, Truck, RotateCcw, Award,
  Users, Sparkles, MapPin, Phone, Mail, ArrowRight,
  CheckCircle, Quote
} from 'lucide-react';

const JOURNEY = [
  { year: '2004', title: 'The Beginning', desc: 'AbhiSilks was founded in Hyderabad\'s old city with a single belief: every handloom saree carries the soul of its weaver. We started with 12 handpicked sarees from Narayanpet weavers.' },
  { year: '2007', title: 'First Workshop', desc: 'We opened our first weaver partnership workshop in Narayanpet, Telangana — directly connecting artisans with customers. No middlemen. Pure craft.' },
  { year: '2010', title: 'GI Certification', desc: 'AbhiSilks became one of the first retailers to stock only GI-certified handloom sarees, guaranteeing authenticity to every customer.' },
  { year: '2014', title: 'Expanding Collections', desc: 'We expanded beyond Narayanpet to include Kanjivaram, Banarasi, Chanderi, Uppada, and Pochampally — 8 heritage traditions under one roof.' },
  { year: '2018', title: 'Digital Journey', desc: 'AbhiSilks went online — bringing India\'s finest handlooms to women across the country. Our first online order was delivered to Bengaluru in 2 days.' },
  { year: '2024', title: '20 Years of Heritage', desc: 'Two decades. 10,000+ happy customers. 500+ sarees. And still weaving the same promise — authentic, ethical, and elegant handlooms from India\'s master craftspeople.' },
];

const VALUES = [
  { icon: Shield, color: '#E3F2FD', accent: '#0071BC', title: 'GI Certified', desc: 'Every saree we sell carries a Geographical Indication certificate — your guarantee of authentic handloom heritage.' },
  { icon: Heart, color: '#FFE5EC', accent: '#E8272A', title: 'Weaver-First', desc: 'We pay weavers 40% more than market rate. When you buy from us, the artisan prospers.' },
  { icon: RotateCcw, color: '#E8F5E9', accent: '#39B54A', title: '7-Day Returns', desc: 'Changed your mind? Return any unworn saree within 7 days — hassle-free, no questions asked.' },
  { icon: Truck, color: '#FFF8E1', accent: '#F47920', title: 'Free Shipping', desc: 'Complimentary insured shipping on all orders above ₹15,000. Safe delivery across India.' },
];

const STATS = [
  { value: '20+', label: 'Years of Heritage', icon: '🏛️' },
  { value: '500+', label: 'Handpicked Sarees', icon: '👘' },
  { value: '10,000+', label: 'Happy Customers', icon: '❤️' },
  { value: '8', label: 'Weaving Traditions', icon: '🧵' },
];

const TESTIMONIALS = [
  { name: 'Priya Reddy', city: 'Hyderabad', text: 'The Narayanpet cotton saree I ordered is absolutely stunning. You can feel the quality of the weave — it\'s truly handmade with love.', rating: 5 },
  { name: 'Lakshmi Rao', city: 'Bengaluru', text: 'AbhiSilks has the finest collection I\'ve seen online. The video unboxing feature gave me so much confidence. Will order again!', rating: 5 },
  { name: 'Anitha Sharma', city: 'Chennai', text: 'Bought a silk saree for my daughter\'s wedding. The quality and customer service was exceptional. Highly recommend!', rating: 5 },
];

export default function About() {
  return (
    <div className="min-h-screen bg-white">
      <Navbar />
      <CartDrawer />
      <WishlistDrawer />

      {/* HERO */}
      <section className="relative overflow-hidden"
        style={{ minHeight: 480, background: 'linear-gradient(135deg,#1E2028 0%,#2E3192 60%,#8B2FC9 100%)' }}>
        <div className="absolute inset-0 opacity-10"
          style={{
            backgroundImage: 'repeating-linear-gradient(45deg,transparent,transparent 35px,rgba(255,255,255,0.03) 35px,rgba(255,255,255,0.03) 70px)',
          }} />
        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 text-center">
          <div className="inline-flex items-center gap-2 px-4 py-2 rounded-full text-sm font-bold mb-6"
            style={{ background: 'rgba(244,196,100,0.2)', color: '#F4C464', border: '1px solid rgba(244,196,100,0.3)' }}>
            <Sparkles className="w-4 h-4" /> Celebrating 20 Years of Handloom Heritage
          </div>
          <h1 className="font-display font-black text-white leading-none mb-4"
            style={{ fontSize: 'clamp(2.5rem,8vw,5rem)' }}>
            Where Every Saree<br />
            <span style={{ background:'linear-gradient(135deg,#F4C464,#E8272A)', WebkitBackgroundClip:'text', WebkitTextFillColor:'transparent' }}>
              Tells a Story
            </span>
          </h1>
          <p className="text-white/70 text-lg max-w-2xl mx-auto leading-relaxed mb-8">
            For 20 years, AbhiSilks has been the bridge between India's finest handloom weavers and the women who cherish authentic craftsmanship. Every saree we sell is a living piece of heritage.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/" className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl font-bold text-white transition-all hover:scale-105 active:scale-95"
              style={{ background: 'linear-gradient(135deg,#E8272A,#F47920)' }}>
              Shop Our Collections <ArrowRight className="w-4 h-4" />
            </Link>
            <a href="tel:+919440777070" className="inline-flex items-center gap-2 px-6 py-3 rounded-2xl font-bold transition-all hover:scale-105 active:scale-95"
              style={{ background: 'rgba(255,255,255,0.15)', color:'white', backdropFilter:'blur(8px)' }}>
              <Phone className="w-4 h-4" /> Call Us
            </a>
          </div>
        </div>
      </section>

      {/* STATS */}
      <section className="py-10 sm:py-14" style={{ background: '#FDFAF6' }}>
        <div className="max-w-5xl mx-auto px-4 sm:px-6">
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
            {STATS.map((s, i) => (
              <div key={i} className="bg-white rounded-2xl p-5 text-center shadow-sm border border-gray-50">
                <div className="text-3xl mb-2">{s.icon}</div>
                <p className="font-display font-black text-2xl sm:text-3xl text-charcoal-950">{s.value}</p>
                <p className="text-xs text-gray-400 font-medium mt-0.5">{s.label}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 20-YEAR JOURNEY TIMELINE */}
      <section className="py-12 sm:py-20">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10 sm:mb-14">
            <h2 className="font-display text-3xl sm:text-4xl font-black text-charcoal-950">Our 20-Year Journey</h2>
            <div className="h-1 rainbow-bar rounded-full w-20 mx-auto mt-3" />
            <p className="text-gray-400 mt-3 text-sm sm:text-base">From a small shop in Hyderabad's old city to India's trusted handloom destination</p>
          </div>

          <div className="relative">
            {/* Timeline line */}
            <div className="absolute left-6 sm:left-1/2 top-0 bottom-0 w-0.5 bg-gradient-to-b from-brand-red via-brand-violet to-brand-blue opacity-20" />

            <div className="space-y-8 sm:space-y-12">
              {JOURNEY.map((item, idx) => (
                <div key={idx} className={`relative flex gap-6 sm:gap-8 ${idx % 2 === 0 ? 'sm:flex-row' : 'sm:flex-row-reverse'}`}>
                  {/* Year bubble */}
                  <div className="shrink-0 flex flex-col items-center">
                    <div className="w-12 h-12 rounded-full flex items-center justify-center text-white font-black text-xs shadow-lg z-10"
                      style={{ background: `linear-gradient(135deg,#E8272A,#8B2FC9)` }}>
                      {item.year.slice(2)}
                    </div>
                    <div className="sm:hidden w-0.5 flex-1 bg-gray-100 mt-2" />
                  </div>

                  {/* Card */}
                  <div className={`flex-1 pb-4 sm:pb-0 ${idx % 2 === 0 ? 'sm:pr-8 sm:text-right' : 'sm:pl-8 sm:text-left'}`}>
                    <div className="bg-white rounded-2xl p-5 shadow-sm border border-gray-50 hover:shadow-md transition-shadow">
                      <div className="flex items-center gap-2 mb-2">
                        <span className="font-display font-black text-brand-red text-sm">{item.year}</span>
                        <div className="h-px flex-1 bg-gray-100" />
                      </div>
                      <h3 className="font-display font-black text-charcoal-950 text-lg mb-1">{item.title}</h3>
                      <p className="text-gray-500 text-sm leading-relaxed">{item.desc}</p>
                    </div>
                  </div>

                  {/* Spacer for opposite side */}
                  <div className="hidden sm:block flex-1" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* VALUES */}
      <section className="py-12 sm:py-16" style={{ background: '#FDFAF6' }}>
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <h2 className="font-display text-3xl sm:text-4xl font-black text-charcoal-950">Our Promise to You</h2>
            <div className="h-1 rainbow-bar rounded-full w-20 mx-auto mt-3" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {VALUES.map((v, i) => {
              const Icon = v.icon;
              return (
                <div key={i} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-50 hover:shadow-md transition-all hover:-translate-y-0.5">
                  <div className="w-12 h-12 rounded-2xl flex items-center justify-center mb-3"
                    style={{ background: v.color }}>
                    <Icon className="w-5 h-5" style={{ color: v.accent }} />
                  </div>
                  <h3 className="font-display font-black text-charcoal-900 mb-1.5">{v.title}</h3>
                  <p className="text-gray-500 text-sm leading-relaxed">{v.desc}</p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* TESTIMONIALS */}
      <section className="py-12 sm:py-16">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="text-center mb-10">
            <h2 className="font-display text-3xl sm:text-4xl font-black text-charcoal-950">What Our Customers Say</h2>
            <div className="h-1 rainbow-bar rounded-full w-20 mx-auto mt-3" />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {TESTIMONIALS.map((t, i) => (
              <div key={i} className="bg-white rounded-2xl p-5 shadow-sm border border-gray-50">
                <Quote className="w-6 h-6 mb-3" style={{ color: '#E8272A', opacity: 0.4 }} />
                <p className="text-gray-600 text-sm leading-relaxed mb-4">"{t.text}"</p>
                <div className="flex items-center justify-between">
                  <div>
                    <p className="font-bold text-charcoal-900 text-sm">{t.name}</p>
                    <p className="text-xs text-gray-400 flex items-center gap-1">
                      <MapPin className="w-3 h-3" /> {t.city}
                    </p>
                  </div>
                  <div className="flex">
                    {[...Array(t.rating)].map((_, j) => <Star key={j} className="w-3.5 h-3.5 fill-amber-400 text-amber-400" />)}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CONTACT */}
      <section className="py-12 sm:py-16"
        style={{ background: 'linear-gradient(135deg,#1E2028,#2E3192)' }}>
        <div className="max-w-4xl mx-auto px-4 sm:px-6 text-center">
          <h2 className="font-display text-3xl font-black text-white mb-2">Get in Touch</h2>
          <p className="text-white/60 mb-8">We'd love to hear from you. Our team responds within 2 hours.</p>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            {[
              { icon: Phone, label: 'Call Us', value: '+91 94407 77070', href: 'tel:+919440777070' },
              { icon: Mail,  label: 'Email Us', value: 'care@abhisilks.com', href: 'mailto:care@abhisilks.com' },
              { icon: MapPin,label: 'Visit Us', value: 'Hyderabad, Telangana', href: '#' },
            ].map((c, i) => {
              const Icon = c.icon;
              return (
                <a key={i} href={c.href}
                  className="flex flex-col items-center gap-2 p-5 rounded-2xl transition-all hover:scale-105"
                  style={{ background: 'rgba(255,255,255,0.08)', backdropFilter: 'blur(8px)' }}>
                  <div className="w-10 h-10 rounded-xl flex items-center justify-center"
                    style={{ background: 'rgba(244,196,100,0.2)' }}>
                    <Icon className="w-5 h-5 text-amber-300" />
                  </div>
                  <p className="text-white/50 text-xs font-semibold uppercase tracking-wide">{c.label}</p>
                  <p className="text-white font-bold text-sm">{c.value}</p>
                </a>
              );
            })}
          </div>
        </div>
      </section>

      <Footer />
      <BottomNav />
    </div>
  );
}
