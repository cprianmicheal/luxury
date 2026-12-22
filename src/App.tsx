import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  CART_STORAGE_KEY,
  FALLBACK_IMG,
  HERO_DEFAULT_IMAGE,
  STORAGE_KEY,
  formatNaira,
  loadCart,
  loadStore,
  safeSetStorage,
} from './data/defaultData';
import type {
  CartItem,
  CustomerAccount,
  CustomRequest,
  ModalType,
  Order,
  PageView,
  StoreData,
} from './types';
import { SiteHeader } from './components/SiteHeader';
import { SiteFooter } from './components/SiteFooter';
import { CartDrawer } from './components/CartDrawer';
import { PageViews } from './components/PageViews';
import { StoreModals } from './components/StoreModals';
import { AdminPortalModal } from './components/AdminPortalModal';
import { AuthModal } from './components/AuthModal';
import {
  type ApiHealthResult,
  checkApiConnection,
  fetchAdminStore,
  fetchPublicStore,
  saveAdminStore,
  submitRemoteSubscriber,
} from './utils/api';

interface ToastMessage {
  id: number;
  message: string;
  type: 'success' | 'info' | 'error';
}

export default function App() {
  const [store, setStore] = useState<StoreData>(() => loadStore());
  const [cart, setCart] = useState<CartItem[]>(() => loadCart());
  const [activePage, setActivePage] = useState<PageView>('home');
  const [activeCategory, setActiveCategory] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [searchOpen, setSearchOpen] = useState<boolean>(false);
  const [sortMode, setSortMode] = useState<string>('featured');
  const [isArrivalsHovered, setIsArrivalsHovered] = useState<boolean>(false);
  const [activeCraftIdx, setActiveCraftIdx] = useState<number>(3);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [shopDropdownOpen, setShopDropdownOpen] = useState<boolean>(false);
  const [cartOpen, setCartOpen] = useState<boolean>(false);
  const [modal, setModal] = useState<ModalType>({ type: 'none' });
  const [trackOrderId, setTrackOrderId] = useState<string>('');
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);
  const [signedInAccount, setSignedInAccount] = useState<CustomerAccount | null>(null);
  const [customerToken, setCustomerToken] = useState<string | null>(null);
  const [customerOrders, setCustomerOrders] = useState<Order[]>([]);
  const [supabaseReady, setSupabaseReady] = useState<boolean>(false);
  const [connectionInfo, setConnectionInfo] = useState<ApiHealthResult | null>(null);
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [isAdminAuthenticated, setIsAdminAuthenticated] = useState<boolean>(false);
  const [newsletterEmail, setNewsletterEmail] = useState<string>('');
  const [toasts, setToasts] = useState<ToastMessage[]>([]);

  const shopDropdownRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLDivElement>(null);
  const arrivalsScrollRef = useRef<HTMLDivElement>(null);
  const manualPauseUntilRef = useRef<number>(0);

  const currentUser = useMemo<CustomerAccount | null>(
    () =>
      supabaseReady
        ? signedInAccount
        : currentUserId
        ? store.accounts.find((a) => a.id === currentUserId) || null
        : null,
    [supabaseReady, signedInAccount, currentUserId, store.accounts]
  );

  const showToast = useCallback(
    (message: string, type: 'success' | 'info' | 'error' = 'success') => {
      const id = Date.now() + Math.random();
      setToasts((prev) => [...prev, { id, message, type }]);
      setTimeout(() => {
        setToasts((prev) => prev.filter((t) => t.id !== id));
      }, 3600);
    },
    []
  );

  const testAndSyncConnection = useCallback(
    async (silent = false): Promise<ApiHealthResult> => {
      const health = await checkApiConnection();
      setConnectionInfo(health);

      if (!health.configured || !health.connected) {
        setSupabaseReady(false);
        if (!silent) {
          showToast(
            health.error || 'Supabase backend is not connected yet.',
            'error'
          );
        }
        return health;
      }

      try {
        const res = await fetchPublicStore();
        if (res.configured && res.store) {
          setSupabaseReady(true);
          if (res.store.products.length > 0 || res.store.categories.length > 0) {
            setStore(res.store);
            safeSetStorage(STORAGE_KEY, JSON.stringify(res.store));
          }
          if (!silent) {
            showToast(
              `Connected to ${health.supabaseHost || 'Supabase'} (${res.store.products.length} products loaded)!`
            );
          }
        }
      } catch (err) {
        setSupabaseReady(false);
        if (!silent) {
          showToast(
            err instanceof Error ? err.message : 'Failed to load catalog from Supabase.',
            'error'
          );
        }
      }
      return health;
    },
    [showToast]
  );

  const updateStore = (next: StoreData) => {
    setStore(next);
    const ok = safeSetStorage(STORAGE_KEY, JSON.stringify(next));
    if (!ok) {
      showToast('Preview storage is restricted or full; changes stay active in this session.', 'info');
    }
    if (supabaseReady && adminToken) {
      saveAdminStore(next, adminToken).catch((err) => {
        showToast(
          err instanceof Error ? err.message : 'Failed to sync changes to Supabase.',
          'error'
        );
      });
    }
  };

  const updateCart = (nextCart: CartItem[]) => {
    setCart(nextCart);
    safeSetStorage(CART_STORAGE_KEY, JSON.stringify(nextCart));
  };

  const isManagerHash = (hash: string) => /^#\/?manager\/?$/i.test(hash.trim());

  const closeModal = () => {
    setModal({ type: 'none' });
    if (typeof window !== 'undefined' && isManagerHash(window.location.hash)) {
      window.history.replaceState(null, '', window.location.pathname + window.location.search);
    }
  };

  useEffect(() => {
    const syncManagerFromHash = () => {
      if (isManagerHash(window.location.hash)) {
        setModal({ type: 'admin' });
      }
    };
    syncManagerFromHash();

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        closeModal();
        setCartOpen(false);
        setSearchOpen(false);
        setShopDropdownOpen(false);
        setMobileMenuOpen(false);
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      if (shopDropdownRef.current && !shopDropdownRef.current.contains(e.target as Node)) {
        setShopDropdownOpen(false);
      }
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(e.target as Node)) {
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('hashchange', syncManagerFromHash);
    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('mousedown', handleClickOutside);
    return () => {
      window.removeEventListener('hashchange', syncManagerFromHash);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('mousedown', handleClickOutside);
    };
  }, []);

  useEffect(() => {
    void testAndSyncConnection(true);
  }, [testAndSyncConnection]);

  const handleImgFallback = (e: React.SyntheticEvent<HTMLImageElement>) => {
    e.currentTarget.onerror = null;
    e.currentTarget.src = FALLBACK_IMG;
  };

  const navigateTo = (page: PageView, catId?: string) => {
    setActivePage(page);
    if (catId !== undefined) setActiveCategory(catId);
    setShopDropdownOpen(false);
    setMobileMenuOpen(false);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const scrollToHomeSection = (sectionId: string) => {
    setShopDropdownOpen(false);
    setMobileMenuOpen(false);
    if (activePage !== 'home') {
      setActivePage('home');
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 60);
    } else {
      document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
    }
  };

  const orderedNewArrivals = useMemo(() => {
    const inSection = store.products.filter((p) => p.sections?.includes('new-arrivals'));
    if (inSection.length > 0) return inSection;
    const feat = store.products.filter((p) => p.featured);
    return feat.length > 0 ? feat : store.products;
  }, [store.products]);

  const marqueeNewArrivals = useMemo(() => {
    if (!orderedNewArrivals.length) return [];
    return [...orderedNewArrivals, ...orderedNewArrivals];
  }, [orderedNewArrivals]);

  useEffect(() => {
    if (activePage !== 'home' || isArrivalsHovered) return;
    if (typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches) {
      return;
    }

    let frameId = 0;
    let lastTime = performance.now();
    let pixelCarry = 0;

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const el = arrivalsScrollRef.current;
      if (el && now > manualPauseUntilRef.current) {
        const halfWidth = el.scrollWidth / 2;
        if (halfWidth > 0) {
          pixelCarry += dt * 44;
          if (pixelCarry >= 1) {
            const step = Math.floor(pixelCarry);
            pixelCarry -= step;
            el.scrollLeft += step;
            if (el.scrollLeft >= halfWidth) {
              el.scrollLeft -= halfWidth;
            }
          }
        }
      }
      frameId = requestAnimationFrame(tick);
    };

    frameId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frameId);
  }, [activePage, isArrivalsHovered, marqueeNewArrivals.length]);

  const scrollNewArrivals = (direction: 'prev' | 'next') => {
    const el = arrivalsScrollRef.current;
    if (!el) return;
    manualPauseUntilRef.current = performance.now() + 850;
    const step = Math.min(340, Math.max(260, el.clientWidth * 0.45));
    const halfWidth = el.scrollWidth / 2;

    if (direction === 'prev') {
      if (el.scrollLeft < step && halfWidth > 0) {
        el.scrollLeft += halfWidth;
      }
      el.scrollBy({ left: -step, behavior: 'smooth' });
    } else {
      if (halfWidth > 0 && el.scrollLeft >= halfWidth) {
        el.scrollLeft -= halfWidth;
      }
      el.scrollBy({ left: step, behavior: 'smooth' });
    }
  };

  const homeFilteredProducts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    const list = store.products.filter((p) => {
      const inAllSection = !p.sections || p.sections.length === 0 || p.sections.includes('all-products');
      const matchCat = activeCategory === 'all' || p.category === activeCategory;
      const matchSearch =
        !q ||
        p.name.toLowerCase().includes(q) ||
        (p.description || '').toLowerCase().includes(q) ||
        (p.category || '').toLowerCase().includes(q);
      return (inAllSection || activeCategory !== 'all' || Boolean(q)) && matchCat && matchSearch;
    });
    if (sortMode === 'price-asc') return [...list].sort((a, b) => a.price - b.price);
    if (sortMode === 'price-desc') return [...list].sort((a, b) => b.price - a.price);
    if (sortMode === 'name') return [...list].sort((a, b) => a.name.localeCompare(b.name));
    return [...list].sort((a, b) => (b.featured ? 1 : 0) - (a.featured ? 1 : 0));
  }, [store.products, activeCategory, searchQuery, sortMode]);

  const cartDetails = useMemo(() => {
    let subtotal = 0;
    const items = cart
      .map((c) => {
        const product = store.products.find((p) => p.id === c.productId);
        if (!product) return null;
        const lineTotal = product.price * c.qty;
        subtotal += lineTotal;
        return { ...product, qty: c.qty, lineTotal };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
    const totalQty = items.reduce((sum, item) => sum + item.qty, 0);
    return { items, subtotal, totalQty };
  }, [cart, store.products]);

  const addToCart = (productId: string, qty = 1) => {
    const product = store.products.find((p) => p.id === productId);
    if (!product) return;
    const existing = cart.find((item) => item.productId === productId);
    const nextCart = existing
      ? cart.map((item) => (item.productId === productId ? { ...item, qty: item.qty + qty } : item))
      : [...cart, { productId, qty }];
    updateCart(nextCart);
    showToast(`"${product.name}" added to cart!`);
  };

  const updateCartQty = (productId: string, delta: number) => {
    const nextCart = cart
      .map((item) => (item.productId === productId ? { ...item, qty: item.qty + delta } : item))
      .filter((item) => item.qty > 0);
    updateCart(nextCart);
  };

  const removeFromCart = (productId: string) => {
    updateCart(cart.filter((item) => item.productId !== productId));
  };

  const handlePlaceOrder = (order: Order) => {
    if (supabaseReady) {
      if (customerToken) setCustomerOrders((prev) => [order, ...prev]);
      if (adminToken) setStore((prev) => ({ ...prev, orders: [order, ...prev.orders] }));
    } else {
      updateStore({ ...store, orders: [order, ...store.orders] });
    }
    updateCart([]);
    showToast(`Order ${order.id} confirmed!`);
  };

  const handleSubmitCustomRequest = (req: CustomRequest) => {
    if (supabaseReady) {
      if (adminToken) {
        setStore((prev) => ({ ...prev, customRequests: [req, ...prev.customRequests] }));
      }
    } else {
      updateStore({ ...store, customRequests: [req, ...store.customRequests] });
    }
    showToast('Custom design request submitted!');
  };

  const handleNewsletterSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const email = newsletterEmail.trim();
    if (!email) return;
    if (supabaseReady) {
      try {
        await submitRemoteSubscriber(email);
        if (
          adminToken &&
          !store.subscribers.some((s) => s.email.toLowerCase() === email.toLowerCase())
        ) {
          setStore((prev) => ({
            ...prev,
            subscribers: [{ email, subscribedAt: new Date().toISOString() }, ...prev.subscribers],
          }));
        }
        setNewsletterEmail('');
        showToast('Subscribed to Norvik design updates & offers!');
      } catch (err) {
        showToast(err instanceof Error ? err.message : 'Subscription failed.', 'error');
      }
      return;
    }
    if (!store.subscribers.some((s) => s.email.toLowerCase() === email.toLowerCase())) {
      updateStore({
        ...store,
        subscribers: [{ email, subscribedAt: new Date().toISOString() }, ...store.subscribers],
      });
    }
    setNewsletterEmail('');
    showToast('Subscribed to Norvik design updates & offers!');
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    navigateTo('furniture');
  };

  const cfg = store.siteConfig;
  const cleanPhone = (cfg.phone || '+2347067194177').replace(/[^+\d]/g, '');
  const customHeroProduct = store.products.find(
    (p) => p.id !== 'p1' && p.sections?.includes('hero')
  );
  const heroBgImage =
    customHeroProduct?.image || cfg.heroSlides?.[0]?.image || HERO_DEFAULT_IMAGE;

  const curatedComboProducts = store.products.filter((p) =>
    p.sections?.includes('curated-combos')
  );
  const curatedComboFeatured = curatedComboProducts[0];
  const curatedComboMinPrice = curatedComboProducts.length
    ? Math.min(...curatedComboProducts.map((p) => p.price))
    : 195000;

  return (
    <div className="min-h-screen w-full max-w-full overflow-x-clip bg-[#FAF5ED] text-[#2D1C12] flex flex-col">
      <SiteHeader
        cfg={cfg}
        categories={store.categories}
        productCount={store.products.length}
        activePage={activePage}
        searchOpen={searchOpen}
        searchQuery={searchQuery}
        shopDropdownOpen={shopDropdownOpen}
        mobileMenuOpen={mobileMenuOpen}
        cartQty={cartDetails.totalQty}
        currentUser={currentUser}
        shopDropdownRef={shopDropdownRef}
        mobileMenuRef={mobileMenuRef}
        onResetHome={() => {
          setActiveCategory('all');
          setSearchQuery('');
          navigateTo('home');
        }}
        onToggleShopDropdown={() => setShopDropdownOpen((v) => !v)}
        onToggleSearch={() => setSearchOpen((v) => !v)}
        onSearchChange={setSearchQuery}
        onSearchSubmit={handleSearchSubmit}
        onNavigate={navigateTo}
        onScrollToSection={scrollToHomeSection}
        onOpenCart={() => setCartOpen(true)}
        onOpenAuth={() => setModal({ type: 'auth', initialTab: 'signin' })}
        onToggleMobileMenu={() => setMobileMenuOpen((v) => !v)}
        onCloseMobileMenu={() => setMobileMenuOpen(false)}
      />

      <main className="flex-1 bg-[#FAF5ED]">
        {activePage === 'home' ? (
          <>
            {/* 1. HERO */}
            <section className="relative w-full min-h-[540px] sm:min-h-[620px] lg:min-h-[680px] flex items-center justify-center overflow-hidden bg-[#2D1C12]">
              <img
                src={heroBgImage}
                alt="Norvik Modern Living Room"
                referrerPolicy="no-referrer"
                onError={handleImgFallback}
                className="absolute inset-0 w-full h-full object-cover object-center"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#2D1C12]/60 via-[#2D1C12]/25 to-[#2D1C12]/70" />
              <div className="relative z-10 max-w-4xl mx-auto px-5 sm:px-8 text-center space-y-6">
                <h1 className="text-3xl sm:text-5xl lg:text-[58px] font-extrabold uppercase tracking-tight leading-[1.08] text-[#FFFDF8] drop-shadow-[0_6px_24px_rgba(45,28,18,0.55)] text-balance">
                  MODERN FURNITURE
                  <br />
                  FOR MODERN LIVING
                </h1>
                <div className="flex flex-wrap items-center justify-center gap-3.5">
                  <button
                    type="button"
                    onClick={() => scrollToHomeSection('allProducts')}
                    className="bg-[#D19A4A] hover:bg-[#B57C2E] text-[#23140B] text-xs sm:text-sm font-bold px-8 py-3 rounded-full shadow-xl transition active:scale-95"
                  >
                    Shop Now
                  </button>
                  <button
                    type="button"
                    onClick={() => navigateTo('custom-order')}
                    className="bg-[#FFFDF8] border border-[#E5D9C8] hover:bg-[#B57C2E] hover:text-[#1D1008] hover:border-[#B57C2E] text-[#2D1C12] text-xs sm:text-sm font-bold px-8 py-3 rounded-full shadow-xl transition active:scale-95"
                  >
                    Custom Design
                  </button>
                </div>
              </div>
            </section>

            {/* 2. NEW ARRIVALS */}
            <div className="bg-[#FAF5ED] py-6 sm:py-9" />
            <section id="newArrivals" className="relative overflow-hidden bg-[#FFFDF8] border-y border-[#E5D9C8] py-14 sm:py-20">
              <img
                src="/src/assets/images/new_arrivals_bedroom_bg_1795846150700.jpg"
                alt="Luxury interior bedroom backdrop"
                referrerPolicy="no-referrer"
                onError={handleImgFallback}
                className="absolute inset-0 w-full h-full object-cover object-center scale-105"
              />
              <div className="absolute inset-0 bg-gradient-to-b from-[#2D1C12]/60 via-[#2D1C12]/35 to-[#2D1C12]/70" />
              <div className="relative z-10 max-w-[1360px] mx-auto px-5 sm:px-8 lg:px-12">
                <div className="text-center max-w-xl mx-auto mb-10">
                  <h2 className="text-2xl sm:text-4xl font-extrabold uppercase tracking-tight text-[#FFFDF8] drop-shadow-sm">
                    NEW ARRIVALS
                  </h2>
                </div>
                <div
                  ref={arrivalsScrollRef}
                  onMouseEnter={() => setIsArrivalsHovered(true)}
                  onMouseLeave={() => setIsArrivalsHovered(false)}
                  onTouchStart={() => setIsArrivalsHovered(true)}
                  onTouchEnd={() => setIsArrivalsHovered(false)}
                  onFocus={() => setIsArrivalsHovered(true)}
                  onBlur={() => setIsArrivalsHovered(false)}
                  className="arrivals-scroll flex gap-5 sm:gap-6 overflow-x-auto pb-5 pt-2 select-none"
                >
                  {marqueeNewArrivals.map((product, idx) => {
                    const catName =
                      store.categories.find((c) => c.id === product.category)?.name || 'Furniture';
                    return (
                      <div
                        key={`${product.id}-${idx}`}
                        className="group w-[260px] sm:w-[300px] shrink-0 bg-[#FFFDF8] rounded-2xl p-3 shadow-[0_18px_45px_rgba(45,28,18,0.22)] border border-[#E5D9C8] transition-transform duration-300 hover:-translate-y-1.5 hover:border-[#D19A4A] flex flex-col"
                      >
                        <div className="relative aspect-[4/3] bg-[#FAF5ED] rounded-xl overflow-hidden mb-3">
                          <img
                            src={product.image}
                            alt={product.name}
                            referrerPolicy="no-referrer"
                            onError={handleImgFallback}
                            onClick={() => setModal({ type: 'product', productId: product.id })}
                            className="w-full h-full object-cover cursor-pointer group-hover:scale-105 transition-transform duration-500"
                          />
                          <button
                            type="button"
                            onClick={() => addToCart(product.id)}
                            aria-label={`Add ${product.name} to cart`}
                            className="absolute bottom-3 right-3 w-8 h-8 shrink-0 rounded-full bg-[#D19A4A] hover:bg-[#B57C2E] text-[#23140B] flex items-center justify-center shadow-md transition active:scale-95"
                          >
                            <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.8" viewBox="0 0 24 24">
                              <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14M5 12h14" />
                            </svg>
                          </button>
                        </div>
                        <div className="flex items-start justify-between gap-2 px-0.5 min-w-0">
                          <h3
                            onClick={() => setModal({ type: 'product', productId: product.id })}
                            className="text-xs font-extrabold uppercase tracking-wide text-[#2D1C12] cursor-pointer hover:text-[#B57C2E] truncate transition min-w-0"
                          >
                            {product.name}
                          </h3>
                          <span className="text-xs font-extrabold text-[#2D1C12] tabular-nums shrink-0">
                            {formatNaira(product.price)}
                          </span>
                        </div>
                        <div className="text-[11px] font-semibold text-[#7A6555] mt-0.5 px-0.5 flex items-center gap-1.5">
                          <span className="text-[#D19A4A]">&#9733;</span>
                          <span>4.9</span>
                          <span aria-hidden="true">&middot;</span>
                          <span className="truncate">{catName}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
                <div className="flex items-center justify-center gap-3 mt-6">
                  <button
                    type="button"
                    onClick={() => scrollNewArrivals('prev')}
                    aria-label="Scroll back through new arrivals"
                    title="Previous"
                    className="w-10 h-10 shrink-0 rounded-full bg-[#D19A4A] hover:bg-[#B57C2E] text-[#23140B] shadow-lg flex items-center justify-center transition active:scale-95"
                  >
                    <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.8" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M15 19l-7-7 7-7" />
                    </svg>
                  </button>
                  <button
                    type="button"
                    onClick={() => scrollNewArrivals('next')}
                    aria-label="Scroll forward through new arrivals"
                    title="Next"
                    className="w-10 h-10 shrink-0 rounded-full bg-[#D19A4A] hover:bg-[#B57C2E] text-[#23140B] shadow-lg flex items-center justify-center transition active:scale-95"
                  >
                    <svg className="w-5 h-5 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.8" viewBox="0 0 24 24">
                      <path strokeLinecap="round" strokeLinejoin="round" d="M9 5l7 7-7 7" />
                    </svg>
                  </button>
                </div>
              </div>
            </section>

            {/* 3. ALL PRODUCTS */}
            <section id="allProducts" className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 py-12 sm:py-16 bg-[#FAF5ED]">
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-8">
                <h2 className="text-2xl sm:text-3xl font-extrabold uppercase tracking-tight text-[#2D1C12] shrink-0">
                  ALL PRODUCTS
                </h2>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setActiveCategory('all')}
                    className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition border ${
                      activeCategory === 'all'
                        ? 'bg-[#D19A4A] text-[#23140B] border-[#D19A4A] hover:bg-[#B57C2E] hover:border-[#B57C2E]'
                        : 'bg-[#FFFDF8] text-[#6E5849] border-[#E5D9C8] hover:bg-[#D19A4A] hover:text-[#23140B] hover:border-[#D19A4A]'
                    }`}
                  >
                    All
                  </button>
                  {store.categories.map((cat) => (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => setActiveCategory(cat.id)}
                      className={`px-3.5 py-1.5 rounded-full text-[11px] font-bold whitespace-nowrap transition border ${
                        activeCategory === cat.id
                          ? 'bg-[#D19A4A] text-[#23140B] border-[#D19A4A] hover:bg-[#B57C2E] hover:border-[#B57C2E]'
                          : 'bg-[#FFFDF8] text-[#6E5849] border-[#E5D9C8] hover:bg-[#D19A4A] hover:text-[#23140B] hover:border-[#D19A4A]'
                      }`}
                    >
                      {cat.name}
                    </button>
                  ))}
                  <select
                    value={sortMode}
                    onChange={(e) => setSortMode(e.target.value)}
                    aria-label="Sort products"
                    className="ml-1 px-3 py-1.5 rounded-full text-[11px] font-bold bg-[#FFFDF8] border border-[#E5D9C8] text-[#2D1C12] focus:outline-none focus:border-[#D19A4A]"
                  >
                    <option value="featured">Featured First</option>
                    <option value="price-asc">Price: Low to High</option>
                    <option value="price-desc">Price: High to Low</option>
                    <option value="name">Name: A – Z</option>
                  </select>
                </div>
              </div>

              {homeFilteredProducts.length > 0 ? (
                <>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-7">
                    {homeFilteredProducts.slice(0, 6).map((product) => {
                      const catName =
                        store.categories.find((c) => c.id === product.category)?.name || 'Furniture';
                      return (
                        <div
                          key={product.id}
                          className="group flex flex-col bg-[#FFFDF8] border border-[#E5D9C8] hover:border-[#D19A4A] rounded-2xl p-3 shadow-xs transition"
                        >
                          <div className="relative aspect-[4/3] bg-[#FAF5ED] rounded-xl overflow-hidden mb-3">
                            <img
                              src={product.image}
                              alt={product.name}
                              referrerPolicy="no-referrer"
                              onError={handleImgFallback}
                              onClick={() => setModal({ type: 'product', productId: product.id })}
                              className="w-full h-full object-cover cursor-pointer group-hover:scale-105 transition-transform duration-500"
                            />
                            <button
                              type="button"
                              onClick={() => addToCart(product.id)}
                              aria-label={`Add ${product.name} to cart`}
                              className="absolute bottom-3 right-3 w-8 h-8 shrink-0 rounded-full bg-[#D19A4A] hover:bg-[#B57C2E] text-[#23140B] flex items-center justify-center shadow-md transition active:scale-95"
                            >
                              <svg className="w-4 h-4 shrink-0" fill="none" stroke="currentColor" strokeWidth="2.8" viewBox="0 0 24 24">
                                <path strokeLinecap="round" strokeLinejoin="round" d="M12 5v14M5 12h14" />
                              </svg>
                            </button>
                          </div>
                          <div className="flex items-start justify-between gap-2 px-0.5 min-w-0">
                            <h3
                              onClick={() => setModal({ type: 'product', productId: product.id })}
                              className="text-xs font-extrabold uppercase tracking-wide text-[#2D1C12] cursor-pointer hover:text-[#B57C2E] truncate transition min-w-0"
                            >
                              {product.name}
                            </h3>
                            <span className="text-xs font-extrabold text-[#2D1C12] tabular-nums shrink-0">
                              {formatNaira(product.price)}
                            </span>
                          </div>
                          <div className="text-[11px] font-semibold text-[#7A6555] mt-0.5 px-0.5 flex items-center gap-1.5">
                            <span className="text-[#D19A4A]">&#9733;</span>
                            <span>4.9</span>
                            <span aria-hidden="true">&middot;</span>
                            <span className="truncate">{catName}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-10 text-center">
                    <button
                      type="button"
                      onClick={() => navigateTo('furniture', activeCategory)}
                      className="bg-[#D19A4A] hover:bg-[#B57C2E] text-[#23140B] text-xs font-bold px-8 py-2.5 rounded-full transition"
                    >
                      See All ({homeFilteredProducts.length})
                    </button>
                  </div>
                </>
              ) : (
                <div className="bg-[#FFFDF8] border border-[#E5D9C8] rounded-2xl p-10 text-center space-y-3">
                  <p className="text-lg font-extrabold text-[#2D1C12]">No matching furniture found</p>
                  <button
                    type="button"
                    onClick={() => {
                      setActiveCategory('all');
                      setSearchQuery('');
                    }}
                    className="bg-[#D19A4A] hover:bg-[#B57C2E] text-[#23140B] text-xs font-bold px-6 py-2 rounded-full transition"
                  >
                    Show All Furniture
                  </button>
                </div>
              )}
            </section>

            {/* 4. STYLE MEETS COMFORT */}
            <section className="border-y border-[#E5D9C8] bg-[#FFFDF8]">
              <div className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 py-12 sm:py-16 grid grid-cols-1 lg:grid-cols-12 gap-10 items-center">
                <div className="lg:col-span-6 space-y-5">
                  <h2 className="text-2xl sm:text-4xl font-extrabold uppercase tracking-tight leading-tight text-[#2D1C12]">
                    STYLE MEETS
                    <br />
                    COMFORT
                  </h2>
                  <p className="text-xs sm:text-sm font-medium text-[#6E5849] leading-relaxed max-w-md">
                    {cfg.craftsmanshipDesc} NORVIK FURNITURE AND INTERIORS crafts residential sofas, solid timber beds, fitted kitchens, and commercial interiors built in Nigeria to stand the test of time.
                  </p>
                  <div className="grid grid-cols-2 gap-6 pt-3 max-w-sm border-t border-[#E5D9C8]">
                    <div>
                      <div className="text-2xl sm:text-3xl font-extrabold text-[#2D1C12] tabular-nums">1,200+</div>
                      <div className="text-[11px] font-medium text-[#7A6555] mt-1 leading-snug">
                        Unique furniture pieces crafted by our workshop team.
                      </div>
                    </div>
                    <div>
                      <div className="text-2xl sm:text-3xl font-extrabold text-[#2D1C12] tabular-nums">98%</div>
                      <div className="text-[11px] font-medium text-[#7A6555] mt-1 leading-snug">
                        Customer satisfaction rate with our products and service.
                      </div>
                    </div>
                  </div>
                  <div className="pt-2 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => navigateTo('projects')}
                      className="bg-[#D19A4A] hover:bg-[#B57C2E] text-[#23140B] text-xs font-bold px-6 py-2.5 rounded-full transition"
                    >
                      Our Projects
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('custom-order')}
                      className="bg-[#FAF5ED] border border-[#E5D9C8] hover:bg-[#B57C2E] hover:text-[#1D1008] hover:border-[#B57C2E] text-[#2D1C12] text-xs font-bold px-6 py-2.5 rounded-full transition"
                    >
                      Custom Order
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-6">
                  {(() => {
                    const craftList = cfg.craftsmanshipImages || [];
                    const safeCraftIdx =
                      craftList.length > 0 ? Math.min(activeCraftIdx, craftList.length - 1) : 0;
                    const activeCraft = craftList[safeCraftIdx];
                    return (
                      <div className="rounded-2xl overflow-hidden border border-[#E5D9C8] shadow-sm bg-[#FAF5ED]">
                        <div className="relative aspect-[4/3] overflow-hidden bg-[#FAF5ED]">
                          <img
                            src={
                              activeCraft?.image ||
                              'https://images.unsplash.com/photo-1600607687939-ce8a6c25118c?auto=format&fit=crop&w=1200&q=85'
                            }
                            alt={activeCraft?.title || 'Norvik Style Meets Comfort'}
                            referrerPolicy="no-referrer"
                            onError={handleImgFallback}
                            className="w-full h-full object-cover transition-all duration-500"
                          />
                          <div className="absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-[#2D1C12]/75 via-[#2D1C12]/30 to-transparent pointer-events-none" />
                          {activeCraft?.title && (
                            <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between gap-3">
                              <span className="text-xs font-bold text-[#FFFDF8] tracking-wide truncate">
                                {activeCraft.title}
                              </span>
                              <button
                                type="button"
                                onClick={() => navigateTo('projects')}
                                className="text-[11px] font-bold text-[#FFFDF8] hover:text-[#D19A4A] underline whitespace-nowrap shrink-0 transition"
                              >
                                View Projects &rarr;
                              </button>
                            </div>
                          )}
                        </div>
                        {craftList.length > 0 && (
                          <div className="grid grid-cols-4 gap-0 divide-x divide-[#E5D9C8] border-t border-[#E5D9C8]">
                            {craftList.map((item, idx) => {
                              const isActive = idx === safeCraftIdx;
                              return (
                                <button
                                  key={idx}
                                  type="button"
                                  onClick={() => setActiveCraftIdx(idx)}
                                  aria-label={`Preview ${item.title}`}
                                  className="group relative h-20 sm:h-24 w-full overflow-hidden bg-[#FAF5ED] focus:outline-none"
                                >
                                  <img
                                    src={item.image}
                                    alt={item.title}
                                    referrerPolicy="no-referrer"
                                    onError={handleImgFallback}
                                    className={`w-full h-full object-cover transition duration-500 ${
                                      isActive
                                        ? 'scale-105 brightness-100'
                                        : 'brightness-85 group-hover:brightness-100 group-hover:scale-105'
                                    }`}
                                  />
                                  {isActive && (
                                    <span className="absolute inset-x-0 top-0 h-0.5 bg-[#D19A4A]" />
                                  )}
                                </button>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })()}
                </div>
              </div>
            </section>

            {/* 5. CURATED COMBOS */}
            <section className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 py-12 sm:py-14">
              <div className="bg-[#FFFDF8] border border-[#E5D9C8] rounded-2xl p-6 sm:p-10 grid grid-cols-1 lg:grid-cols-12 gap-8 items-center shadow-xs">
                <div className="lg:col-span-6">
                  <div
                    onClick={() =>
                      curatedComboFeatured &&
                      setModal({ type: 'product', productId: curatedComboFeatured.id })
                    }
                    className={`rounded-xl overflow-hidden h-64 sm:h-72 bg-[#FAF5ED] border border-[#E5D9C8] ${
                      curatedComboFeatured ? 'cursor-pointer' : ''
                    }`}
                  >
                    <img
                      src={
                        curatedComboFeatured?.image ||
                        'https://images.unsplash.com/photo-1555041469-a586c61ea9bc?auto=format&fit=crop&w=1200&q=85'
                      }
                      alt={curatedComboFeatured?.name || 'Curated Norvik Living Set'}
                      referrerPolicy="no-referrer"
                      onError={handleImgFallback}
                      className="w-full h-full object-cover"
                    />
                  </div>
                </div>
                <div className="lg:col-span-6 space-y-4 lg:pl-6">
                  <div className="text-xs font-bold uppercase tracking-widest text-[#7A6555]">
                    {cfg.hours} &middot; {cfg.phone}
                  </div>
                  <h2 className="text-2xl sm:text-4xl font-extrabold uppercase tracking-tight text-[#2D1C12] leading-tight">
                    CURATED COMBOS
                    <br />
                    <span className="text-[#B57C2E]">FROM {formatNaira(curatedComboMinPrice)}</span>
                  </h2>
                  <p className="text-xs sm:text-sm font-medium text-[#6E5849] max-w-md leading-relaxed">
                    Complete room packages, fitted kitchen cabinetry, walk-in wardrobes, and bespoke sofas built to your exact room measurements.
                  </p>
                  <div className="pt-1 flex flex-wrap gap-3">
                    <button
                      type="button"
                      onClick={() => navigateTo('custom-order')}
                      className="bg-[#D19A4A] hover:bg-[#B57C2E] text-[#23140B] text-xs font-bold px-7 py-2.5 rounded-full transition"
                    >
                      Shop Now
                    </button>
                    <button
                      type="button"
                      onClick={() => navigateTo('furniture', 'all')}
                      className="bg-[#FAF5ED] border border-[#E5D9C8] hover:bg-[#B57C2E] hover:text-[#1D1008] hover:border-[#B57C2E] text-[#2D1C12] text-xs font-bold px-6 py-2.5 rounded-full transition"
                    >
                      Explore Catalog
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* 6. CATEGORIES & GUARANTEES */}
            <section className="max-w-[1280px] mx-auto px-5 sm:px-8 lg:px-12 pb-12 pt-4 bg-[#FAF5ED]">
              <div className="flex items-center justify-between mb-6">
                <h2 className="text-lg sm:text-xl font-extrabold uppercase tracking-tight text-[#2D1C12]">
                  Our Furniture Categories
                </h2>
                <button
                  type="button"
                  onClick={() => navigateTo('furniture', 'all')}
                  className="text-xs font-bold text-[#B57C2E] hover:text-[#2D1C12] hover:underline transition"
                >
                  Browse All &rarr;
                </button>
              </div>
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 mb-12">
                {store.categories.map((cat) => (
                  <button
                    key={cat.id}
                    type="button"
                    onClick={() => navigateTo('furniture', cat.id)}
                    className="group bg-[#FFFDF8] hover:border-[#D19A4A] border border-[#E5D9C8] rounded-xl p-3 text-center transition flex flex-col items-center shadow-xs"
                  >
                    <div className="w-full h-24 rounded-lg overflow-hidden mb-2.5 bg-[#FAF5ED]">
                      <img
                        src={cat.image}
                        alt={cat.name}
                        referrerPolicy="no-referrer"
                        onError={handleImgFallback}
                        className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-500"
                      />
                    </div>
                    <span className="text-xs font-bold text-[#2D1C12] group-hover:text-[#B57C2E] transition">
                      {cat.name}
                    </span>
                  </button>
                ))}
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-8 border-t border-[#E5D9C8]">
                {[
                  { title: 'Fast & Reliable Delivery', desc: 'White-glove delivery & installation across Nigeria.' },
                  { title: 'Secure Online Payment', desc: 'Bank transfer, card payment & deposit options.' },
                  { title: 'Professional Support', desc: `Advisors available ${cfg.hours}.` },
                  { title: 'Custom Designs', desc: 'Tailored dimensions, fabrics & timber finishes.' },
                ].map((item, idx) => (
                  <div key={idx} className="bg-[#FFFDF8] border border-[#E5D9C8] rounded-xl p-4 space-y-1">
                    <div className="text-xs font-extrabold uppercase tracking-wide text-[#2D1C12]">{item.title}</div>
                    <p className="text-xs font-medium text-[#6E5849]">{item.desc}</p>
                  </div>
                ))}
              </div>
            </section>
          </>
        ) : (
          <PageViews
            page={activePage}
            store={store}
            supabaseReady={supabaseReady}
            activeCategory={activeCategory}
            searchQuery={searchQuery}
            sortMode={sortMode}
            initialTrackOrderId={trackOrderId}
            onSelectCategory={setActiveCategory}
            onSearchChange={setSearchQuery}
            onSortChange={setSortMode}
            onNavigate={(p) => navigateTo(p)}
            onOpenProduct={(id) => setModal({ type: 'product', productId: id })}
            onAddToCart={addToCart}
            onSubmitCustomRequest={handleSubmitCustomRequest}
            onShowToast={showToast}
          />
        )}
      </main>

      <SiteFooter
        cfg={cfg}
        categories={store.categories}
        cleanPhone={cleanPhone}
        newsletterEmail={newsletterEmail}
        onNewsletterChange={setNewsletterEmail}
        onNewsletterSubmit={handleNewsletterSubmit}
        onNavigate={navigateTo}
      />

      <CartDrawer
        isOpen={cartOpen}
        items={cartDetails.items}
        subtotal={cartDetails.subtotal}
        onClose={() => setCartOpen(false)}
        onUpdateQty={updateCartQty}
        onRemoveItem={removeFromCart}
        onProceedCheckout={() => {
          setCartOpen(false);
          setModal({ type: 'checkout' });
        }}
        onImgFallback={handleImgFallback}
      />

      <StoreModals
        modal={modal}
        store={store}
        currentUser={currentUser}
        supabaseReady={supabaseReady}
        customerToken={customerToken}
        cartItems={cartDetails.items}
        cartSubtotal={cartDetails.subtotal}
        onClose={closeModal}
        onAddToCart={addToCart}
        onPlaceOrder={handlePlaceOrder}
        onNavigateToTrackOrder={(orderId) => {
          setTrackOrderId(orderId);
          navigateTo('track-order');
        }}
        onShowToast={showToast}
      />

      <AuthModal
        isOpen={modal.type === 'auth'}
        initialTab={modal.type === 'auth' ? modal.initialTab : 'signin'}
        store={store}
        supabaseReady={supabaseReady}
        currentUser={currentUser}
        customerOrders={customerOrders}
        onClose={closeModal}
        onUpdateStore={updateStore}
        onLoginSuccess={(acc, token, orders) => {
          setCurrentUserId(acc.id);
          setSignedInAccount(acc);
          if (token) setCustomerToken(token);
          if (orders) setCustomerOrders(orders);
        }}
        onLogout={() => {
          setCurrentUserId(null);
          setSignedInAccount(null);
          setCustomerToken(null);
          setCustomerOrders([]);
          showToast('Signed out of your Norvik client account', 'info');
        }}
        onNavigateToTrackOrder={(orderId) => {
          setTrackOrderId(orderId);
          navigateTo('track-order');
        }}
        onShowToast={showToast}
      />

      <AdminPortalModal
        isOpen={modal.type === 'admin'}
        isAuthenticated={Boolean(isAdminAuthenticated && adminToken)}
        supabaseReady={supabaseReady}
        connectionInfo={connectionInfo}
        onTestConnection={() => testAndSyncConnection(false)}
        adminToken={adminToken}
        store={store}
        onAuthenticate={async (token) => {
          setAdminToken(token);
          setIsAdminAuthenticated(true);
          if (supabaseReady) {
            try {
              const res = await fetchAdminStore(token);
              setStore(res.store);
              safeSetStorage(STORAGE_KEY, JSON.stringify(res.store));
            } catch (err) {
              showToast(
                err instanceof Error
                  ? err.message
                  : 'Could not load global admin workspace from Supabase.',
                'error'
              );
            }
          }
        }}
        onLogout={async () => {
          setAdminToken(null);
          setIsAdminAuthenticated(false);
          if (supabaseReady) {
            try {
              const res = await fetchPublicStore();
              if (res.configured && res.store) {
                setStore(res.store);
              }
            } catch {
              // ignore cleanup fetch error
            }
          }
          showToast('Signed out of Operations Console', 'info');
        }}
        onClose={closeModal}
        onUpdateStore={updateStore}
        onShowToast={showToast}
      />

      <div className="fixed top-6 right-3 sm:right-6 left-3 sm:left-auto z-[60] space-y-2 pointer-events-none flex flex-col items-end">
        {toasts.map((t) => {
          const bg =
            t.type === 'error'
              ? 'bg-red-700 border-red-400 text-white'
              : t.type === 'info'
              ? 'bg-[#FFFDF8] border-[#E5D9C8] text-[#2D1C12]'
              : 'bg-[#2D1C12] border-[#D19A4A] text-[#FFFDF8]';
          return (
            <div
              key={t.id}
              className={`pointer-events-auto ${bg} border px-4 py-3 rounded-lg shadow-xl text-xs sm:text-sm font-bold flex items-center gap-2 max-w-sm w-full sm:w-auto break-words modal-fade`}
            >
              <span>{t.message}</span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
