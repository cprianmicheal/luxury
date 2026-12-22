import React from 'react';
import type { Category, CustomerAccount, PageView, SiteConfig } from '../types';

interface SiteHeaderProps {
  cfg: SiteConfig;
  categories: Category[];
  productCount: number;
  activePage: PageView;
  searchOpen: boolean;
  searchQuery: string;
  shopDropdownOpen: boolean;
  mobileMenuOpen: boolean;
  cartQty: number;
  currentUser: CustomerAccount | null;
  shopDropdownRef: React.RefObject<HTMLDivElement | null>;
  mobileMenuRef: React.RefObject<HTMLDivElement | null>;
  onResetHome: () => void;
  onToggleShopDropdown: () => void;
  onToggleSearch: () => void;
  onSearchChange: (q: string) => void;
  onSearchSubmit: (e: React.FormEvent) => void;
  onNavigate: (page: PageView, catId?: string) => void;
  onScrollToSection: (sectionId: string) => void;
  onOpenCart: () => void;
  onOpenAuth: () => void;
  onToggleMobileMenu: () => void;
  onCloseMobileMenu: () => void;
}

export const SiteHeader: React.FC<SiteHeaderProps> = ({
  cfg,
  categories,
  productCount,
  activePage,
  searchOpen,
  searchQuery,
  shopDropdownOpen,
  mobileMenuOpen,
  cartQty,
  currentUser,
  shopDropdownRef,
  mobileMenuRef,
  onResetHome,
  onToggleShopDropdown,
  onToggleSearch,
  onSearchChange,
  onSearchSubmit,
  onNavigate,
  onScrollToSection,
  onOpenCart,
  onOpenAuth,
  onToggleMobileMenu,
  onCloseMobileMenu,
}) => {
  return (
    <header className="sticky top-0 z-40 bg-[#FFFDF8]/95 backdrop-blur-md border-b border-[#E5D9C8] shadow-xs">
      <div className="max-w-[1280px] mx-auto px-3 sm:px-8 lg:px-12 h-16 flex items-center justify-between gap-2 sm:gap-6 min-w-0">
        <button
          type="button"
          onClick={onResetHome}
          className="font-extrabold text-lg sm:text-xl tracking-tight text-[#2D1C12] hover:text-[#B57C2E] whitespace-nowrap shrink-0 transition"
        >
          {cfg.brandName.charAt(0) + cfg.brandName.slice(1).toLowerCase()}
        </button>

        <nav className="hidden md:flex items-center gap-5 lg:gap-7 text-xs font-bold text-[#2D1C12]/85 min-w-0">
          <div ref={shopDropdownRef} className="relative">
            <button
              type="button"
              onClick={onToggleShopDropdown}
              className={`flex items-center gap-1 whitespace-nowrap shrink-0 transition ${
                activePage === 'furniture' ? 'text-[#2D1C12] font-extrabold' : 'hover:text-[#B57C2E]'
              }`}
            >
              <span>Shop</span>
              <svg
                className={`w-3.5 h-3.5 shrink-0 transition-transform ${shopDropdownOpen ? 'rotate-180' : ''}`}
                fill="none"
                stroke="currentColor"
                strokeWidth="2.6"
                viewBox="0 0 24 24"
              >
                <path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" />
              </svg>
            </button>

            {shopDropdownOpen && (
              <div className="modal-fade absolute left-0 top-full mt-3 w-56 max-w-[calc(100vw-2rem)] bg-[#FFFDF8] rounded-xl shadow-[0_18px_45px_rgba(45,28,18,0.14)] border border-[#E5D9C8] py-2 z-50">
                <button
                  type="button"
                  onClick={() => onNavigate('furniture', 'all')}
                  className="w-full text-left px-4 py-2 text-xs font-bold text-[#2D1C12] hover:bg-[#D19A4A] hover:text-[#23140B] border-b border-[#E5D9C8] transition"
                >
                  All Products ({productCount})
                </button>
                {categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => onNavigate('furniture', cat.id)}
                    className="w-full text-left px-4 py-2 text-xs font-semibold text-[#2D1C12]/80 hover:bg-[#D19A4A] hover:text-[#23140B] transition"
                  >
                    {cat.name}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => onScrollToSection('newArrivals')}
            className="whitespace-nowrap shrink-0 hover:text-[#B57C2E] transition"
          >
            New Arrivals
          </button>

          <button
            type="button"
            onClick={() => onNavigate('custom-order')}
            className={`whitespace-nowrap shrink-0 transition ${
              activePage === 'custom-order' ? 'text-[#2D1C12] font-extrabold' : 'hover:text-[#B57C2E]'
            }`}
          >
            Custom Order
          </button>

          <button
            type="button"
            onClick={() => onNavigate('projects')}
            className={`whitespace-nowrap shrink-0 transition ${
              activePage === 'projects' ? 'text-[#2D1C12] font-extrabold' : 'hover:text-[#B57C2E]'
            }`}
          >
            Projects
          </button>

          <button
            type="button"
            onClick={() => onNavigate('about')}
            className={`whitespace-nowrap shrink-0 transition ${
              activePage === 'about' ? 'text-[#2D1C12] font-extrabold' : 'hover:text-[#B57C2E]'
            }`}
          >
            About Us
          </button>

          <button
            type="button"
            onClick={() => onNavigate('contact')}
            className={`whitespace-nowrap shrink-0 transition ${
              activePage === 'contact' ? 'text-[#2D1C12] font-extrabold' : 'hover:text-[#B57C2E]'
            }`}
          >
            Contact
          </button>
        </nav>

        <div className="flex items-center gap-1 sm:gap-2.5 shrink-0">
          {searchOpen && (
            <form
              onSubmit={onSearchSubmit}
              className="hidden sm:flex items-center bg-[#FAF5ED] border border-[#E5D9C8] rounded-full px-3.5 py-1.5 w-40 md:w-52 max-w-full"
            >
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
                placeholder="Search furniture..."
                className="w-full min-w-0 text-xs font-semibold text-[#2D1C12] placeholder:text-[#7A6555] bg-transparent focus:outline-none"
              />
            </form>
          )}

          <button
            type="button"
            onClick={onToggleSearch}
            aria-label="Search furniture"
            className="w-9 h-9 shrink-0 flex items-center justify-center rounded-full text-[#2D1C12] hover:bg-[#D19A4A] hover:text-[#23140B] transition"
          >
            <svg className="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M21 21l-4.35-4.35M17 11a6 6 0 11-12 0 6 6 0 0112 0z" />
            </svg>
          </button>

          <button
            type="button"
            onClick={onOpenCart}
            aria-label="Open Cart"
            className="relative w-9 h-9 shrink-0 flex items-center justify-center rounded-full text-[#2D1C12] hover:bg-[#D19A4A] hover:text-[#23140B] transition"
          >
            <svg className="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24">
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M3 3h2l.4 2M7 13h10l4-8H5.4M7 13L5.4 5M7 13l-2.293 2.293c-.63.63-.184 1.707.707 1.707H17m0 0a2 2 0 100 4 2 2 0 000-4zm-8 2a2 2 0 11-4 0 2 2 0 014 0z"
              />
            </svg>
            {cartQty > 0 && (
              <span className="absolute top-0 right-0 bg-[#D19A4A] text-[#23140B] text-[9px] font-extrabold w-4 h-4 rounded-full flex items-center justify-center tabular-nums">
                {cartQty}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenAuth}
            aria-label={currentUser ? `Account: ${currentUser.name}` : 'Sign In or Create Account'}
            title={currentUser ? `Signed in as ${currentUser.name}` : 'Sign In / Create Account'}
            className="relative h-9 min-w-[36px] px-2 shrink-0 rounded-full text-[#2D1C12] hover:bg-[#D19A4A] hover:text-[#23140B] transition flex items-center justify-center gap-1.5"
          >
            <svg className="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="2.4" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" d="M20 21v-2a4 4 0 00-4-4H8a4 4 0 00-4 4v2" />
              <circle cx="12" cy="7" r="4" />
            </svg>
            {currentUser && (
              <>
                <span className="hidden lg:inline text-[11px] font-bold max-w-[80px] truncate">
                  {currentUser.name.split(' ')[0]}
                </span>
                <span className="lg:hidden absolute top-1 right-1 w-2 h-2 rounded-full bg-[#B57C2E]" />
              </>
            )}
          </button>

          <div ref={mobileMenuRef} className="relative md:hidden shrink-0">
            <button
              type="button"
              onClick={onToggleMobileMenu}
              aria-label="Toggle Menu"
              className="w-9 h-9 shrink-0 flex items-center justify-center rounded-full text-[#2D1C12] hover:bg-[#D19A4A] hover:text-[#23140B] transition"
            >
              <svg className="w-[18px] h-[18px] shrink-0" fill="none" stroke="currentColor" strokeWidth="2.6" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
            </button>

            {mobileMenuOpen && (
              <div className="modal-fade absolute right-0 top-full mt-3 w-72 max-w-[calc(100vw-1.5rem)] bg-[#FFFDF8] rounded-2xl shadow-[0_22px_55px_rgba(45,28,18,0.16)] border border-[#E5D9C8] p-4 z-50 space-y-3">
                <form
                  onSubmit={onSearchSubmit}
                  className="flex items-center bg-[#FAF5ED] border border-[#E5D9C8] rounded-full px-3 py-1.5"
                >
                  <input
                    type="text"
                    value={searchQuery}
                    onChange={(e) => onSearchChange(e.target.value)}
                    placeholder="Search furniture..."
                    className="w-full min-w-0 text-xs font-semibold text-[#2D1C12] placeholder:text-[#7A6555] bg-transparent focus:outline-none"
                  />
                  <button
                    type="submit"
                    className="bg-[#D19A4A] hover:bg-[#B57C2E] text-[#23140B] px-2.5 py-0.5 rounded-full text-xs font-bold ml-2 transition shrink-0"
                  >
                    Go
                  </button>
                </form>

                <div className="space-y-1">
                  {[
                    { id: 'home' as PageView, label: 'Home' },
                    { id: 'furniture' as PageView, label: 'Shop All Products' },
                    { id: 'custom-order' as PageView, label: 'Custom Order' },
                    { id: 'projects' as PageView, label: 'Projects' },
                    { id: 'about' as PageView, label: 'About Us' },
                    { id: 'contact' as PageView, label: 'Contact' },
                    { id: 'track-order' as PageView, label: 'Track Order' },
                  ].map((item) => (
                    <button
                      key={item.id}
                      type="button"
                      onClick={() => onNavigate(item.id, item.id === 'furniture' ? 'all' : undefined)}
                      className={`w-full text-left px-3 py-2 rounded-lg text-xs font-bold flex items-center justify-between transition ${
                        activePage === item.id
                          ? 'bg-[#D19A4A] text-[#23140B]'
                          : 'text-[#2D1C12]/80 hover:bg-[#D19A4A] hover:text-[#23140B]'
                      }`}
                    >
                      <span>{item.label}</span>
                      <span>&rarr;</span>
                    </button>
                  ))}
                  <button
                    type="button"
                    onClick={() => {
                      onCloseMobileMenu();
                      onOpenAuth();
                    }}
                    className="w-full text-left px-3 py-2 rounded-lg text-xs font-bold text-[#2D1C12] hover:bg-[#D19A4A] hover:text-[#23140B] flex items-center justify-between transition"
                  >
                    <span>{currentUser ? `Account (${currentUser.name.split(' ')[0]})` : 'Sign In / Create Account'}</span>
                    <span>&rarr;</span>
                  </button>
                </div>

                <div className="border-t border-[#E5D9C8] pt-2.5 flex items-center justify-between gap-2 text-[11px] font-semibold text-[#6E5849]">
                  <span className="truncate">{cfg.phone}</span>
                  <span className="truncate">{cfg.hours}</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
