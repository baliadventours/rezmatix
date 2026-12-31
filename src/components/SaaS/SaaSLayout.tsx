import React, { useState, useEffect, useRef } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import { 
  Compass, ChevronDown, Sparkles, LayoutTemplate, BriefcaseBusiness, 
  Navigation, ShieldCheck, X, Menu, BookOpen, Store, Building2, HelpCircle, ArrowRight, CheckCircle2
} from 'lucide-react';
import { useSettings } from '../../lib/SettingsContext';
import { useAuth } from '../../lib/AuthContext';
import TopAnnouncementBar from '../TopAnnouncementBar';
import CustomFooterEmbed from '../CustomFooterEmbed';
import {
  DEFAULT_SAAS_HEADER_MENU,
  DEFAULT_SAAS_FOOTER_COLUMNS,
  SaaSMenuItem,
  SaaSFooterColumn,
  SaaSCustomPage,
  renderMenuIcon,
  normalizeSaaSPath,
  FloatingSaaSVisualEditor
} from './SaaSSiteEditor';
import { 
  initPostHog, 
  trackPostHogPageView, 
  trackPostHogMarketingCTA, 
  trackPostHogCookieConsent 
} from '../../lib/posthog';

export default function SaaSLayout() {
  const { settings, globalBrand } = useSettings();
  const { user, profile } = useAuth();
  const location = useLocation();
  const isHome = location.pathname === '/';
  const mainContentRef = useRef<HTMLElement | null>(null);

  const [openDropdownId, setOpenDropdownId] = useState<string | null>(null);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [showCookieBanner, setShowCookieBanner] = useState(false);
  const [scrolled, setScrolled] = useState(false);

  const headerMenu: SaaSMenuItem[] = (globalBrand?.headerMenu && Array.isArray(globalBrand.headerMenu) && globalBrand.headerMenu.length > 0)
    ? globalBrand.headerMenu
    : DEFAULT_SAAS_HEADER_MENU;

  const footerColumns: SaaSFooterColumn[] = (globalBrand?.footerColumns && Array.isArray(globalBrand.footerColumns) && globalBrand.footerColumns.length > 0)
    ? globalBrand.footerColumns
    : DEFAULT_SAAS_FOOTER_COLUMNS;

  const customPages: SaaSCustomPage[] = Array.isArray(globalBrand?.customPages) ? globalBrand.customPages : [];
  const normPath = normalizeSaaSPath(location.pathname);
  const matchedCustomPage = customPages.find(cp => normalizeSaaSPath(cp.slug) === normPath);

  const isSuperAdminUser = Boolean(
    profile?.role === 'superadmin' ||
    (user?.email && ['baliadventours@gmail.com', 'admin@tripbone.com', 'kuotabox@gmail.com'].includes(user.email.toLowerCase()))
  );

  // Initialize PostHog for Tripbone.com main site platform
  useEffect(() => {
    initPostHog(null);
  }, []);

  // Track pageviews whenever route changes on main site
  useEffect(() => {
    trackPostHogPageView(location.pathname + location.search, {
      site_section: isHome ? 'marketing_home' : location.pathname.replace('/', '') || 'root',
      platform_scope: 'tripbone_main_site'
    });
  }, [location.pathname, location.search, isHome]);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const consent = localStorage.getItem('tripbone-cookie-consent');
    if (!consent) {
      const timer = setTimeout(() => {
        setShowCookieBanner(true);
      }, 1500);
      return () => clearTimeout(timer);
    }
  }, []);

  const handleAcceptCookies = () => {
    localStorage.setItem('tripbone-cookie-consent', 'accepted');
    setShowCookieBanner(false);
    trackPostHogCookieConsent({ decision: 'accepted' });
  };

  const handleDeclineCookies = () => {
    localStorage.setItem('tripbone-cookie-consent', 'declined');
    setShowCookieBanner(false);
    trackPostHogCookieConsent({ decision: 'declined' });
  };

  const brandColor = globalBrand?.brandColor || '#0A0A0B';
  const saasFooterEmbed = (
    (globalBrand?.footerEmbedEnabled !== false && globalBrand?.footerEmbedCode) ||
    (settings?.footerEmbedEnabled !== false && settings?.footerEmbedCode)
  )?.trim() || null;

  const handleLoginClick = () => {
    trackPostHogMarketingCTA({
      ctaName: 'Log in',
      location: 'navbar_top',
      destination: '/login',
      section: 'main_header'
    });
    const hostname = window.location.hostname;
    const port = window.location.port ? `:${window.location.port}` : '';
    const isAiStudioPlatform = 
      hostname.includes('run.app') || 
      hostname.includes('ai.studio') || 
      hostname.includes('aistudio.google.com') || 
      hostname.includes('vercel.app') || 
      hostname.includes('web.app') || 
      hostname.includes('firebaseapp.com');

    if (isAiStudioPlatform) {
      window.location.href = '/login';
    } else {
      window.location.href = hostname === 'localhost' 
        ? `http://app.localhost${port}/login` 
        : 'https://app.tripbone.com/login';
    }
  };

  const handleSignupClick = () => {
    trackPostHogMarketingCTA({
      ctaName: 'Start Free Trial',
      location: 'navbar_top',
      destination: '/signup',
      section: 'main_header'
    });
    const hostname = window.location.hostname;
    const port = window.location.port ? `:${window.location.port}` : '';
    const isAiStudioPlatform = 
      hostname.includes('run.app') || 
      hostname.includes('ai.studio') || 
      hostname.includes('aistudio.google.com') || 
      hostname.includes('vercel.app') || 
      hostname.includes('web.app') || 
      hostname.includes('firebaseapp.com');

    if (isAiStudioPlatform) {
      window.location.href = '/signup';
    } else {
      window.location.href = hostname === 'localhost' 
        ? `http://app.localhost${port}/signup` 
        : 'https://app.tripbone.com/signup';
    }
  };

  const footerLinkCls =
    'text-[13.5px] font-medium text-[#525866] hover:text-[#0A0A0B] transition-colors text-left cursor-pointer';

  return (
    <div className="soc-shell min-h-screen bg-white text-[#0A0A0B] overflow-x-hidden relative flex flex-col antialiased">
      <style>{`
        .text-brand { color: ${brandColor} !important; }
        .bg-brand { background-color: ${brandColor} !important; }
        .hover\\:text-brand:hover { color: ${brandColor} !important; }
        .hover\\:bg-brand:hover { background-color: ${brandColor} !important; }
        .border-brand { border-color: ${brandColor} !important; }
        .group\\/item:hover .group-hover\\/item\\:text-brand { color: ${brandColor} !important; }
      `}</style>
      
      {/* Top Fixed Header — Expo.dev Crisp White Bar */}
      <div className="fixed top-0 left-0 right-0 z-50">
        <TopAnnouncementBar />
        <header
          onMouseLeave={() => setOpenDropdownId(null)}
          className={`w-full transition-all duration-200 backdrop-blur-xl border-b text-[#0A0A0B] ${
            scrolled
              ? 'bg-white/95 border-[#E5E7EB]'
              : 'bg-white/90 border-transparent'
          }`}
        >
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-[64px] flex items-center justify-between gap-8">
            
            {/* Zone 1: Single-line Brand Wordmark */}
            <Link to="/" className="inline-flex items-center space-x-2 cursor-pointer group shrink-0 whitespace-nowrap">
              {globalBrand?.logoUrl || settings?.logoURL ? (
                <img src={globalBrand?.logoUrl || settings?.logoURL} alt={globalBrand?.platformName || settings?.siteName || "Tripbone"} className="h-6 max-w-[148px] w-auto object-contain block select-none" />
              ) : (
                <>
                  <div className="w-7 h-7 rounded-lg bg-[#0A0A0B] flex items-center justify-center text-white transition-transform duration-200 group-hover:scale-105">
                    <Compass className="h-4 w-4 text-white" />
                  </div>
                  <span className="soc-display text-[17px] font-bold tracking-[-0.03em] text-[#0A0A0B] whitespace-nowrap">
                    {globalBrand?.platformName || settings?.siteName || "Tripbone"}
                  </span>
                </>
              )}
            </Link>

            {/* Zone 2: Clean Single-Line Navigation */}
            <nav aria-label="Primary Navigation" className="hidden lg:flex items-center gap-1 text-[13.5px] font-medium text-[#525866]">
              {headerMenu.filter(m => !m.hidden).map((menuItem) => {
                if (menuItem.type === 'mega') {
                  const isOpen = openDropdownId === menuItem.id;
                  return (
                    <div
                      key={menuItem.id}
                      className="relative"
                      onMouseEnter={() => setOpenDropdownId(menuItem.id)}
                    >
                      <button
                        type="button"
                        onClick={() => setOpenDropdownId(isOpen ? null : menuItem.id)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          isOpen ? 'text-[#0A0A0B] bg-[#F5F6F8]' : 'text-[#525866] hover:text-[#0A0A0B] hover:bg-[#F5F6F8]'
                        }`}
                      >
                        <span>{menuItem.label}</span>
                        <ChevronDown className={`w-3.5 h-3.5 opacity-60 transition-transform duration-200 ${isOpen ? 'rotate-180 opacity-100' : ''}`} />
                      </button>

                      {isOpen && (
                        <div className="absolute left-1/2 -translate-x-1/2 top-full pt-2.5 w-[580px] z-50">
                          <div className="soc-card p-4 space-y-3 text-[#0A0A0B]">
                            <div className="flex items-center justify-between px-2 pb-1">
                              <span className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#6B7280]">Platform Capabilities</span>
                              <Link
                                to="/features"
                                onClick={() => setOpenDropdownId(null)}
                                className="text-xs font-medium text-[#0D74CE] hover:text-[#0A5EA8] inline-flex items-center gap-1 whitespace-nowrap"
                              >
                                <span>Explore all features</span>
                                <ArrowRight className="w-3.5 h-3.5" />
                              </Link>
                            </div>
                            <div className="soc-rule" />
                            <div className="grid grid-cols-2 gap-1 pt-0.5">
                              {(menuItem.children || []).map((sub) => (
                                <Link
                                  key={sub.id}
                                  to={sub.href}
                                  onClick={() => setOpenDropdownId(null)}
                                  className={`group/item p-2.5 rounded-xl hover:bg-[#F5F6F8] text-left flex items-start gap-3 transition-colors ${sub.fullWidth ? 'col-span-2 mt-0.5' : ''}`}
                                >
                                  <div className="w-8 h-8 rounded-lg bg-[#F1F3F5] text-[#0A0A0B] flex items-center justify-center shrink-0 mt-0.5 group-hover/item:bg-[#0A0A0B] group-hover/item:text-white transition-colors">
                                    {renderMenuIcon(sub.icon, 'w-4 h-4')}
                                  </div>
                                  <div className="min-w-0">
                                    <p className="text-[13.5px] font-semibold text-[#0A0A0B]">{sub.label}</p>
                                    {sub.description && (
                                      <p className="text-xs text-[#6B7280] line-clamp-1 mt-0.5">{sub.description}</p>
                                    )}
                                  </div>
                                </Link>
                              ))}
                            </div>
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }

                if (menuItem.type === 'dropdown') {
                  const isOpen = openDropdownId === menuItem.id;
                  return (
                    <div
                      key={menuItem.id}
                      className="relative"
                      onMouseEnter={() => setOpenDropdownId(menuItem.id)}
                    >
                      <button
                        type="button"
                        onClick={() => setOpenDropdownId(isOpen ? null : menuItem.id)}
                        className={`inline-flex items-center gap-1 px-3 py-1.5 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                          isOpen ? 'text-[#0A0A0B] bg-[#F5F6F8]' : 'text-[#525866] hover:text-[#0A0A0B] hover:bg-[#F5F6F8]'
                        }`}
                      >
                        <span>{menuItem.label}</span>
                        <ChevronDown className={`w-3.5 h-3.5 opacity-60 transition-transform duration-200 ${isOpen ? 'rotate-180 opacity-100' : ''}`} />
                      </button>

                      {isOpen && (
                        <div className="absolute left-1/2 -translate-x-1/2 top-full pt-2.5 w-[260px] z-50">
                          <div className="soc-card p-2 space-y-0.5 text-[#0A0A0B]">
                            {(menuItem.children || []).map((sub) => (
                              <Link
                                key={sub.id}
                                to={sub.href}
                                onClick={() => setOpenDropdownId(null)}
                                className="flex items-center gap-2.5 px-3 py-2 rounded-xl hover:bg-[#F5F6F8] text-[13.5px] font-medium text-[#0A0A0B] transition-colors"
                              >
                                <span className="text-[#525866]">{renderMenuIcon(sub.icon, 'w-4 h-4')}</span>
                                <span>{sub.label}</span>
                              </Link>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                }

                const href = menuItem.href || '/';
                const isExternal = /^https?:\/\//i.test(href);
                const isActive = !isExternal && location.pathname === href;
                const linkStyle = `px-3 py-1.5 rounded-lg text-[13.5px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                  isActive
                    ? 'text-[#0A0A0B] bg-[#F5F6F8]'
                    : 'text-[#525866] hover:text-[#0A0A0B] hover:bg-[#F5F6F8]'
                }`;

                return isExternal ? (
                  <a
                    key={menuItem.id}
                    href={href}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={linkStyle}
                  >
                    {menuItem.label}
                  </a>
                ) : (
                  <Link
                    key={menuItem.id}
                    to={href}
                    className={linkStyle}
                  >
                    {menuItem.label}
                  </Link>
                );
              })}
            </nav>

            {/* Zone 3: Outlined Log in + Solid Black Sign up */}
            <div className="flex items-center gap-2 shrink-0">
              <button 
                type="button"
                onClick={handleLoginClick} 
                className="hidden sm:inline-flex items-center h-[36px] px-4 rounded-full text-[13px] font-medium text-[#0A0A0B] bg-white border border-[#E2E5E9] hover:bg-[#F5F6F8] transition-colors cursor-pointer whitespace-nowrap"
              >
                {user ? 'Open Console' : (globalBrand?.signInLabel || 'Log in')}
              </button>

              {!user && (
                <button 
                  type="button"
                  onClick={handleSignupClick} 
                  className="soc-capsule-ink h-[36px] px-4 text-[13px] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{globalBrand?.ctaButtonLabel || 'Sign up'}</span>
                </button>
              )}

              {/* Mobile Hamburger Toggle */}
              <button 
                type="button"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="lg:hidden min-h-[38px] min-w-[38px] inline-flex items-center justify-center rounded-full bg-white text-[#0A0A0B] border border-[#E5E7EB] cursor-pointer"
                aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              >
                {isMobileMenuOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
              </button>
            </div>

          </div>

          {/* Mobile Drawer — Crisp White Canvas */}
          {isMobileMenuOpen && (
            <div className="lg:hidden border-t border-[#ECEEF1] bg-white px-5 py-5 space-y-5 max-h-[82vh] overflow-y-auto shadow-lg">
              <div className="space-y-3">
                {headerMenu.filter(m => !m.hidden).map((menuItem) => {
                  if (menuItem.children && menuItem.children.length > 0) {
                    return (
                      <div key={menuItem.id} className="space-y-2">
                        <p className="text-[11px] font-mono uppercase tracking-[0.06em] text-[#6B7280] px-1">
                          {menuItem.label}
                        </p>
                        <div className="grid grid-cols-1 gap-1.5">
                          {menuItem.children.map((sub) => (
                            <Link
                              key={sub.id}
                              to={sub.href}
                              onClick={() => setIsMobileMenuOpen(false)}
                              className="p-3 rounded-xl bg-[#F5F6F8] text-left flex items-center justify-between text-[13px] font-medium text-[#0A0A0B]"
                            >
                              <span>{sub.label}</span>
                              <ArrowRight className="w-3.5 h-3.5 text-[#525866]" />
                            </Link>
                          ))}
                        </div>
                      </div>
                    );
                  }
                  return (
                    <Link
                      key={menuItem.id}
                      to={menuItem.href || '/'}
                      onClick={() => setIsMobileMenuOpen(false)}
                      className="block p-3 rounded-xl bg-[#F5F6F8] text-[13px] font-medium text-[#0A0A0B]"
                    >
                      {menuItem.label}
                    </Link>
                  );
                })}
              </div>

              <div className="pt-2 space-y-2">
                <div className="soc-rule mb-3" />
                <button 
                  type="button"
                  onClick={() => { setIsMobileMenuOpen(false); handleSignupClick(); }}
                  className="soc-capsule-ink w-full h-[44px] px-5 text-sm cursor-pointer"
                >
                  {globalBrand?.ctaButtonLabel || 'Get started free'}
                </button>
                <button 
                  type="button"
                  onClick={() => { setIsMobileMenuOpen(false); handleLoginClick(); }}
                  className="soc-capsule-paper w-full h-[42px] px-5 text-[13px] cursor-pointer"
                >
                  {user ? 'Open Console' : 'Log in'}
                </button>
              </div>
            </div>
          )}

        </header>
      </div>

      {/* Main Content Area */}
      <main ref={mainContentRef} id="tripbone-saas-main" className="flex-1 w-full relative">
        {matchedCustomPage ? (
          <div className="pt-[64px] bg-white">
            <section className="soc-sky-soft py-24 px-6 text-[#0A0A0B] text-center border-b border-[#ECEEF1]">
              <div className="max-w-5xl mx-auto">
                {matchedCustomPage.badge && (
                  <p className="soc-eyebrow mb-4">
                    {matchedCustomPage.badge}
                  </p>
                )}
                <h1 className="soc-display text-4xl md:text-6xl font-semibold mb-6 tracking-[-0.035em] text-[#0A0A0B]" style={{ textWrap: 'balance' }}>
                  {matchedCustomPage.title}
                </h1>
                <p className="text-lg md:text-xl text-[#525866] max-w-2xl mx-auto mb-12 leading-relaxed">
                  {matchedCustomPage.subtitle}
                </p>
                {matchedCustomPage.heroImage && (
                  <div className="soc-bento p-3 mx-auto max-w-5xl">
                    <img
                      src={matchedCustomPage.heroImage}
                      alt={matchedCustomPage.title}
                      referrerPolicy="no-referrer"
                      className="rounded-[20px] w-full object-cover"
                    />
                  </div>
                )}
              </div>
            </section>

            {(matchedCustomPage.sections || []).map((sec, idx) => (
              <section key={sec.id || idx} className={`py-24 px-6 border-b border-[#ECEEF1] ${idx % 2 === 1 ? 'bg-[#F5F6F8]' : 'bg-white'}`}>
                <div className="max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                  <div>
                    {sec.badge && (
                      <p className="soc-eyebrow mb-3">
                        {sec.badge}
                      </p>
                    )}
                    <h2 className="soc-display text-3xl md:text-4xl font-semibold mb-5 text-[#0A0A0B] tracking-[-0.03em]">{sec.heading}</h2>
                    <p className="text-base md:text-lg text-[#525866] mb-8 leading-relaxed">{sec.body}</p>
                    {sec.bullets && sec.bullets.length > 0 && (
                      <ul className="space-y-3.5">
                        {sec.bullets.map((b, bIdx) => (
                          <li key={bIdx} className="flex items-center gap-3 text-[#0A0A0B] text-sm font-medium">
                            <CheckCircle2 className="w-4 h-4 text-[#0D74CE] shrink-0" />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    )}
                  </div>
                  {sec.imageUrl && (
                    <div className="soc-card p-3">
                      <img src={sec.imageUrl} alt={sec.heading} referrerPolicy="no-referrer" className="rounded-[18px] w-full" />
                    </div>
                  )}
                </div>
              </section>
            ))}
          </div>
        ) : (
          <Outlet />
        )}
      </main>

      {/* Live Visual Editor & DOM Page Override Engine */}
      <FloatingSaaSVisualEditor
        globalBrand={globalBrand}
        pathname={location.pathname}
        mainRef={mainContentRef}
        isSuperAdminUser={isSuperAdminUser}
      />

      {/* Footer — Expo.dev Clean Pure White Sitemap */}
      <footer className="bg-white border-t border-[#ECEEF1] text-[#0A0A0B] mt-auto">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-3 lg:grid-cols-5">
            
            {/* Column 1: Brand Info */}
            <div className="col-span-2 md:col-span-3 lg:col-span-1">
              <div className="flex items-center space-x-2 mb-4">
                {globalBrand?.logoUrl || settings?.logoURL ? (
                  <img src={globalBrand?.logoUrl || settings?.logoURL} alt={globalBrand?.platformName || settings?.siteName || "Tripbone"} className="h-6 max-w-[140px] object-contain" />
                ) : (
                  <>
                    <div className="w-6 h-6 rounded-md bg-[#0A0A0B] flex items-center justify-center text-white">
                      <Compass className="h-3.5 w-3.5 text-white" />
                    </div>
                    <span className="soc-display text-[16px] font-bold tracking-[-0.03em] text-[#0A0A0B]">
                      {globalBrand?.platformName || settings?.siteName || "Tripbone"}
                    </span>
                  </>
                )}
              </div>
              <p className="text-[13px] leading-relaxed mb-4 text-[#6B7280]">
                {globalBrand?.footerDescription || "Direct booking infrastructure for tour operators and fleets. Keep 100% of your revenue with automated dispatch and checkout."}
              </p>
              <p className="text-[12.5px] text-[#525866]">
                <span className="font-medium text-[#0A0A0B]">Support:</span>{' '}
                <a href={`mailto:${globalBrand?.supportEmail || 'support@tripbone.com'}`} className="text-[#0D74CE] font-medium hover:underline">
                  {globalBrand?.supportEmail || 'support@tripbone.com'}
                </a>
              </p>
            </div>
            
            {/* Dynamic Footer Columns */}
            {footerColumns.map((col) => (
              <div key={col.id}>
                <h3 className="mb-4 text-[13px] font-semibold text-[#0A0A0B]">{col.title}</h3>
                <ul className="space-y-2.5">
                  {(col.links || []).map((lnk) => (
                    <li key={lnk.id}>
                      {/^https?:\/\//i.test(lnk.href) ? (
                        <a href={lnk.href} target="_blank" rel="noopener noreferrer" className={footerLinkCls}>
                          {lnk.label}
                        </a>
                      ) : (
                        <Link to={lnk.href} className={footerLinkCls}>
                          {lnk.label}
                        </Link>
                      )}
                    </li>
                  ))}
                </ul>
              </div>
            ))}

          </div>

          {saasFooterEmbed && (
            <div className="pt-8 flex justify-center items-center">
              <CustomFooterEmbed html={saasFooterEmbed} />
            </div>
          )}

          <div className="soc-rule my-10" />
          
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-[12.5px] text-[#6B7280]">
            <p>
              &copy; {new Date().getFullYear()} {globalBrand?.platformName || "Tripbone"} · 0% Commission Direct Booking Infrastructure.
            </p>
            <div className="flex items-center gap-5">
              {globalBrand?.twitterUrl && (
                <a href={globalBrand.twitterUrl} target="_blank" rel="noopener noreferrer" className={footerLinkCls}>Twitter</a>
              )}
              {globalBrand?.linkedinUrl && (
                <a href={globalBrand.linkedinUrl} target="_blank" rel="noopener noreferrer" className={footerLinkCls}>LinkedIn</a>
              )}
              {globalBrand?.facebookUrl && (
                <a href={globalBrand.facebookUrl} target="_blank" rel="noopener noreferrer" className={footerLinkCls}>Facebook</a>
              )}
              {globalBrand?.instagramUrl && (
                <a href={globalBrand.instagramUrl} target="_blank" rel="noopener noreferrer" className={footerLinkCls}>Instagram</a>
              )}
            </div>
          </div>
        </div>
      </footer>

      {/* Cookie Consent Sheet — Minimal White Card */}
      {showCookieBanner && (
        <div className="fixed bottom-5 left-5 right-5 md:left-auto md:max-w-sm soc-card p-5 z-[9999]">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <h3 className="text-[13.5px] font-semibold text-[#0A0A0B] mb-1">
                Cookie Preferences
              </h3>
              <p className="text-xs text-[#6B7280] leading-relaxed">
                We use cookies to keep Tripbone fast and reliable. Read our <Link to="/cookies" className="underline text-[#0D74CE] hover:text-[#0A5EA8]">Cookie Policy</Link>.
              </p>
            </div>
            <button type="button" onClick={() => setShowCookieBanner(false)} aria-label="Dismiss cookie notice" className="text-[#9CA3AF] hover:text-[#0A0A0B] transition-colors cursor-pointer">
              <X className="w-4 h-4" />
            </button>
          </div>
          <div className="flex items-center gap-2 mt-4 justify-end">
            <button 
              type="button"
              onClick={handleDeclineCookies}
              className="soc-capsule-paper px-4 h-[34px] text-xs cursor-pointer"
            >
              Decline
            </button>
            <button 
              type="button"
              onClick={handleAcceptCookies}
              className="soc-capsule-ink px-4 h-[34px] text-xs cursor-pointer"
            >
              Accept
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
