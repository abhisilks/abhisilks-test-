import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { MapPin, Phone, Mail, Instagram, Facebook, Youtube, MessageCircle } from 'lucide-react';
import AbhiSilksLogo from './AbhiSilksLogo';
import API from '../api/axios';

const PHONES = [
  { number: '+91 94407 77070', tel: '+919440777070' },
  { number: '+91 89855 38703', tel: '+918985538703' },
  { number: '+91 91821 98428', tel: '+919182198428' },
];

const WHATSAPP_MSG = encodeURIComponent("Hi! I'd like to know more about AbhiSilks sarees.");

export default function Footer() {
  const [categories, setCategories] = useState([]);

  useEffect(() => {
    API.get('/categories')
      .then(({ data }) => setCategories(data || []))
      .catch(() => setCategories([]));
  }, []);

  return (
    <footer className="bg-charcoal-950 text-white mt-0">
      <div className="h-1 rainbow-bar" />

      {/* Trust strip */}
      <div className="border-b border-white/10 py-4 px-4">
        <div className="max-w-7xl mx-auto flex flex-wrap items-center justify-center gap-x-8 gap-y-2">
          {[
            { icon:'🛡️', text:'100% Authentic Handlooms' },
            { icon:'🚚', text:'Free Shipping ₹15,000+' },
            { icon:'↩️', text:'7-Day Easy Returns' },
            { icon:'🔒', text:'Secure Payments' },
            { icon:'🏆', text:'GI Tagged Products' },
          ].map(b => (
            <div key={b.text} className="flex items-center gap-2 text-sm text-white/70">
              <span>{b.icon}</span><span className="font-medium">{b.text}</span>
            </div>
          ))}
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8">

          {/* Brand */}
          <div>
            <AbhiSilksLogo size="md" white />
            <p className="text-gray-400 text-sm leading-relaxed mt-4 mb-5">
              Curating India's finest handloom sarees since 2018. Every saree tells a story of artisan excellence, rich heritage and timeless elegance.
            </p>
            {/* Social icons */}
            <div className="flex gap-2">
              <a href="https://www.instagram.com/abhisilks_sarees" target="_blank" rel="noreferrer"
                className="w-9 h-9 rounded-xl flex items-center justify-center text-gray-400 hover:text-white border border-white/10 hover:border-white/30 hover:bg-gradient-to-br hover:from-purple-600 hover:to-pink-500 transition-all">
                <Instagram className="w-4 h-4" />
              </a>
              <a href="https://www.facebook.com/" target="_blank" rel="noreferrer"
                className="w-9 h-9 rounded-xl flex items-center justify-center text-gray-400 hover:text-white border border-white/10 hover:border-white/30 hover:bg-blue-600 transition-all">
                <Facebook className="w-4 h-4" />
              </a>
              <a href="https://www.youtube.com/@abhisilks3684" target="_blank" rel="noreferrer"
                className="w-9 h-9 rounded-xl flex items-center justify-center text-gray-400 hover:text-white border border-white/10 hover:border-white/30 hover:bg-red-600 transition-all">
                <Youtube className="w-4 h-4" />
              </a>
              <a href={`https://wa.me/919440777070?text=${WHATSAPP_MSG}`} target="_blank" rel="noreferrer"
                className="w-9 h-9 rounded-xl flex items-center justify-center text-gray-400 hover:text-white border border-white/10 hover:border-white/30 hover:bg-[#25D366] transition-all">
                <MessageCircle className="w-4 h-4" />
              </a>
            </div>
          </div>

          {/* Collections */}
          <div>
            <h4 className="font-display font-bold text-white mb-4">Collections</h4>
            <ul className="space-y-2">
              {categories.length === 0
                ? <li><span className="text-sm text-gray-600">Loading…</span></li>
                : categories.slice(0, 8).map(cat => (
                  <li key={cat._id || cat.name}>
                    <Link to={`/?cat=${encodeURIComponent(cat.name)}`}
                      className="text-sm text-gray-400 hover:text-white transition-colors flex items-center gap-2 group">
                      <span className="w-1.5 h-1.5 rounded-full bg-gradient-to-r from-brand-red to-brand-violet opacity-0 group-hover:opacity-100 transition-opacity shrink-0" />
                      {cat.name}
                    </Link>
                  </li>
                ))
              }
            </ul>
          </div>

          {/* Help */}
          <div>
            <h4 className="font-display font-bold text-white mb-4">Customer Care</h4>
            <ul className="space-y-2">
              {['Shipping Policy','Return & Exchange','Saree Size Guide','Care Instructions','Track Your Order','FAQs'].map(item => (
                <li key={item}><a href="#" className="text-sm text-gray-400 hover:text-white transition-colors">{item}</a></li>
              ))}
              <li><Link to="/about" className="text-sm text-gray-400 hover:text-white transition-colors">About Us</Link></li>
            </ul>
          </div>

          {/* Contact — real info */}
          <div>
            <h4 className="font-display font-bold text-white mb-4">Contact Us</h4>
            <ul className="space-y-3">
              <li className="flex items-start gap-3 text-sm text-gray-400">
                <MapPin className="w-4 h-4 text-brand-orange shrink-0 mt-0.5" />
                <span>Secunderabad, Hyderabad, Telangana, India</span>
              </li>
              <li className="flex items-start gap-3 text-sm">
                <Phone className="w-4 h-4 text-brand-green shrink-0 mt-0.5" />
                <div className="space-y-1.5">
                  {PHONES.map(p => (
                    <a key={p.tel} href={`tel:${p.tel}`}
                      className="block text-gray-400 hover:text-white transition-colors">{p.number}</a>
                  ))}
                </div>
              </li>
              <li className="flex items-center gap-3 text-sm">
                <Mail className="w-4 h-4 text-brand-blue shrink-0" />
                <a href="mailto:abhisilks777@gmail.com" className="text-gray-400 hover:text-white transition-colors">
                  abhisilks777@gmail.com
                </a>
              </li>
            </ul>

            {/* WhatsApp CTA */}
            <a href={`https://wa.me/919440777070?text=${WHATSAPP_MSG}`}
              target="_blank" rel="noreferrer"
              className="mt-4 flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-bold transition-all w-fit"
              style={{ background:'#25D366', color:'#fff' }}>
              <MessageCircle className="w-4 h-4" /> Chat on WhatsApp
            </a>

            <div className="mt-4 bg-white/5 border border-white/10 rounded-xl p-3.5">
              <p className="text-xs font-bold text-white mb-1.5">Store Timings</p>
              <p className="text-xs text-gray-400">Mon–Sat: 10:00 AM – 7:30 PM</p>
              <p className="text-xs text-gray-400">Sunday: 11:00 AM – 6:00 PM</p>
            </div>

            {/* Newsletter */}
            <div className="mt-4">
              <p className="text-xs font-bold text-white mb-2">Get Exclusive Offers</p>
              <div className="flex gap-2">
                <input type="email" placeholder="Your email"
                  className="flex-1 bg-white/10 border border-white/20 rounded-lg px-3 py-2 text-xs text-white placeholder-gray-500 focus:outline-none focus:border-brand-blue" />
                <button className="px-3 py-2 rounded-lg text-xs font-bold text-white" style={{ background:'linear-gradient(135deg,#E8272A,#8B2FC9)' }}>
                  Join
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-white/10 py-4 px-4">
        <div className="max-w-7xl mx-auto flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-gray-500">
          <p>© {new Date().getFullYear()} AbhiSilks™. All rights reserved.</p>
          <div className="flex items-center gap-4">
            <a href="#" className="hover:text-gray-300 transition-colors">Privacy Policy</a>
            <a href="#" className="hover:text-gray-300 transition-colors">Terms of Service</a>
          </div>
        </div>
      </div>
    </footer>
  );
}
