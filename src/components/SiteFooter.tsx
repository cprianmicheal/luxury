import React from 'react';
import type { Category, PageView, SiteConfig } from '../types';

interface SiteFooterProps {
  cfg: SiteConfig;
  categories: Category[];
  cleanPhone: string;
  newsletterEmail: string;
  onNewsletterChange: (value: string) => void;
  onNewsletterSubmit: (e: React.FormEvent) => void;
  onNavigate: (page: PageView, catId?: string) => void;
}

export const SiteFooter: React.FC<SiteFooterProps> = ({
  cfg,
  categories,
  cleanPhone,
  newsletterEmail,
  onNewsletterChange,
  onNewsletterSubmit,
  onNavigate,
}) => {
  return (
    <footer className="bg-black border-t border-neutral-800 text-neutral-200 mt-auto overflow-x-clip">
      <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 py-12">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-12 gap-8 items-start">
          <div className="lg:col-span-4 space-y-3 min-w-0">
            <div className="text-xl font-extrabold text-[#FFFDF8] tracking-tight">
              {cfg.brandName}{' '}
              <span className="font-semibold text-xs text-neutral-300">| {cfg.subBrand}</span>
            </div>
            <p className="text-xs font-semibold text-neutral-200 leading-relaxed max-w-xs">
              NORVIK FURNITURE AND INTERIORS crafts timeless residential &amp; commercial furniture tailored for elegance, durability, and everyday comfort.
            </p>
            <div className="text-xs font-semibold text-neutral-200 space-y-1.5 pt-1 break-words">
              <div>
                Phone:{' '}
                <a href={`tel:${cleanPhone}`} className="text-[#D19A4A] font-bold hover:text-[#B57C2E] hover:underline transition">
                  {cfg.phone}
                </a>
              </div>
              <div>
                Hours: <span className="font-bold text-[#FFFDF8]">{cfg.hours}</span>
              </div>
              <div>
                Email: <span className="font-bold text-[#FFFDF8]">{cfg.email}</span>
              </div>
              <div>
                Address: <span className="font-bold text-[#FFFDF8]">{cfg.address}</span>
              </div>
            </div>
          </div>

          <div className="lg:col-span-2 min-w-0">
            <h3 className="font-extrabold text-[#FFFDF8] text-xs uppercase tracking-wider mb-3">Quick Links</h3>
            <ul className="space-y-2 text-xs font-semibold text-neutral-200">
              <li>
                <button type="button" onClick={() => onNavigate('home')} className="hover:text-[#D19A4A] transition">
                  Home
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('furniture', 'all')} className="hover:text-[#D19A4A] transition">
                  Shop All
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('custom-order')} className="hover:text-[#D19A4A] transition">
                  Custom Order
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('projects')} className="hover:text-[#D19A4A] transition">
                  Our Projects
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('about')} className="hover:text-[#D19A4A] transition">
                  About Us
                </button>
              </li>
              <li>
                <button type="button" onClick={() => onNavigate('contact')} className="hover:text-[#D19A4A] transition">
                  Contact Us
                </button>
              </li>
            </ul>
          </div>

          <div className="lg:col-span-2 min-w-0">
            <h3 className="font-extrabold text-[#FFFDF8] text-xs uppercase tracking-wider mb-3">Our Products</h3>
            <ul className="space-y-2 text-xs font-semibold text-neutral-200">
              {categories.map((cat) => (
                <li key={cat.id}>
                  <button
                    type="button"
                    onClick={() => onNavigate('furniture', cat.id)}
                    className="hover:text-[#D19A4A] transition text-left"
                  >
                    {cat.name}
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div className="lg:col-span-4 space-y-3 min-w-0">
            <h3 className="font-extrabold text-[#FFFDF8] text-xs uppercase tracking-wider">Stay Connected</h3>
            <p className="text-xs font-semibold text-neutral-300">Follow us for latest designs &amp; offers</p>
            <form
              onSubmit={onNewsletterSubmit}
              className="flex max-w-full rounded-full overflow-hidden bg-neutral-900 border border-neutral-700 p-1"
            >
              <input
                type="email"
                required
                value={newsletterEmail}
                onChange={(e) => onNewsletterChange(e.target.value)}
                placeholder="Enter your email address"
                className="w-full min-w-0 px-3.5 py-1.5 text-xs font-semibold text-[#FFFDF8] placeholder:text-neutral-400 bg-transparent focus:outline-none"
              />
              <button
                type="submit"
                className="bg-[#D19A4A] hover:bg-[#B57C2E] text-[#23140B] font-bold text-xs px-4 py-1.5 rounded-full transition shrink-0"
              >
                Subscribe
              </button>
            </form>

            <div className="pt-1 flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => onNavigate('track-order')}
                className="inline-flex items-center gap-2 bg-[#D19A4A] hover:bg-[#B57C2E] rounded-full px-4 py-2 text-xs font-bold text-[#23140B] transition"
              >
                Track Order
              </button>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-neutral-800">
        <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 py-4 flex flex-wrap items-center justify-between gap-3 text-xs font-semibold text-neutral-300">
          <span>&copy; 2026 NORVIK FURNITURE AND INTERIORS. All rights reserved.</span>
          <p className="italic font-bold text-neutral-200">{cfg.footerSlogan}</p>
        </div>
      </div>
    </footer>
  );
};
