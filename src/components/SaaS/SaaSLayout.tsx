import React, { useState, useEffect, useRef } from 'react';
import { Link, Outlet, useLocation } from 'react-router-dom';
import {
  ChevronDown,
  X,
  Menu,
  ArrowRight,
  ArrowUpRight,
  CheckCircle2,
} from 'lucide-react';
import { useSettings } from '../../lib/SettingsContext';
import { useAuth } from '../../lib/AuthContext';
import TopAnnouncementBar from '../TopAnnouncementBar';
import CustomFooterEmbed from '../CustomFooterEmbed';
import { RezmatixLogo } from './RezmatixLogo';
import {
  DEFAULT_SAAS_HEADER_MENU,
  DEFAULT_SAAS_FOOTER_COLUMNS,
  SaaSMenuItem,
  SaaSFooterColumn,
  SaaSCustomPage,
  renderMenuIcon,
  normalizeSaaSPath,
  FloatingSaaSVisualEditor,
} from './SaaSSiteEditor';
import {
  initPostHog,
  trackPostHogPageView,
  trackPostHogMarketingCTA,
  trackPostHogCookieConsent,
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

  const headerMenu: SaaSMenuItem[] =
    globalBrand?.headerMenu && Array.isArray(globalBrand.headerMenu) && globalBrand.headerMenu.length > 0
      ? globalBrand.headerMenu
      : DEFAULT_SAAS_HEADER_MENU;

  const footerColumns: SaaSFooterColumn[] =
    globalBrand?.footerColumns && Array.isArray(globalBrand.footerColumns) && globalBrand.footerColumns.length > 0
      ? globalBrand.footerColumns
      : DEFAULT_SAAS_FOOTER_COLUMNS;

  const customPages: SaaSCustomPage[] = Array.isArray(globalBrand?.customPages) ? globalBrand.customPages : [];
  const normPath = normalizeSaaSPath(location.pathname);
  const matchedCustomPage = customPages.find((cp) => normalizeSaaSPath(cp.slug) === normPath);

  const isSuperAdminUser = Boolean(
    profile?.role === 'superadmin' ||
      (user?.email && ['baliadventours@gmail.com', 'admin@rezmatix.com', 'kuotabox@gmail.com'].includes(user.email.toLowerCase()))
  );

  useEffect(() => {
    initPostHog(null);
  }, []);

  useEffect(() => {
    trackPostHogPageView(location.pathname + location.search, {
      site_section: isHome ? 'marketing_home' : location.pathname.replace('/', '') || 'root',
      platform_scope: 'tripbone_main_site',
    });
    setOpenDropdownId(null);
    setIsMobileMenuOpen(false);
  }, [location.pathname, location.search, isHome]);

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 18);
    };
    window.addEventListener('scroll', handleScroll, { passive: true });
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  useEffect(() => {
    const consent = localStorage.getItem('tripbone-cookie-consent');
    if (!consent) {
      const timer = setTimeout(() => {
        setShowCookieBanner(true);
      }, 1800);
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

  const saasFooterEmbed =
    (
      (globalBrand?.footerEmbedEnabled !== false && globalBrand?.footerEmbedCode) ||
      (settings?.footerEmbedEnabled !== false && settings?.footerEmbedCode)
    )?.trim() || null;

  const handleLoginClick = () => {
    trackPostHogMarketingCTA({
      ctaName: 'Log in',
      location: 'navbar_top',
      destination: '/login',
      section: 'main_header',
    });
    window.location.href = '/login';
  };

  const handleSignupClick = () => {
    trackPostHogMarketingCTA({
      ctaName: 'Sign Up',
      location: 'navbar_top',
      destination: '/signup',
      section: 'main_header',
    });
    window.location.href = '/signup';
  };

  const footerLinkCls =
    'text-[13.5px] font-medium text-[#A9C3BA] hover:text-[#9AE600] transition-colors text-left cursor-pointer';

  const platformName = globalBrand?.platformName || settings?.siteName || 'Rezmatix';
  const brandLogoUrl = globalBrand?.logoUrl || settings?.logoURL || null;

  return (
    <div className="soc-shell min-h-screen bg-white text-[#06231D] overflow-x-hidden relative flex flex-col antialiased">
      {/* Top Fixed Navigation Bar — Deep Forest Emerald Header matching Reference */}
      <div className="fixed top-0 left-0 right-0 z-50">
        <TopAnnouncementBar />
        <header
          onMouseLeave={() => setOpenDropdownId(null)}
          className={`w-full transition-all duration-200 border-b ${
            scrolled
              ? 'bg-[#05231D]/95 backdrop-blur-xl border-white/10 shadow-[0_8px_30px_-14px_rgba(0,0,0,0.55)]'
              : 'bg-[#05231D]/90 backdrop-blur-md border-white/[0.06]'
          }`}
        >
          <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 h-[68px] flex items-center justify-between gap-8">
            {/* Zone 1: Single-line Brand Wordmark */}
            <Link to="/" className="inline-flex items-center cursor-pointer group shrink-0 whitespace-nowrap">
              <RezmatixLogo logoUrl={brandLogoUrl} brandName={platformName} variant="dark" size="md" />
            </Link>

            {/* Zone 2: Clean Centered Navigation */}
            <nav
              aria-label="Primary Navigation"
              className="hidden lg:flex items-center gap-1.5 text-[14px] font-medium text-[#CBE0D9]"
            >
              {headerMenu
                .filter((m) => !m.hidden)
                .map((menuItem) => {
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
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                            isOpen ? 'text-white bg-white/10' : 'text-[#CBE0D9] hover:text-white hover:bg-white/[0.06]'
                          }`}
                        >
                          <span>{menuItem.label}</span>
                          <ChevronDown
                            className={`w-3.5 h-3.5 opacity-70 transition-transform duration-200 ${
                              isOpen ? 'rotate-180 opacity-100 text-[#9AE600]' : ''
                            }`}
                          />
                        </button>

                        {isOpen && (
                          <div className="absolute left-1/2 -translate-x-1/2 top-full pt-3 w-[600px] z-50">
                            <div className="rounded-2xl bg-white p-4 space-y-3 text-[#06231D] shadow-[0_24px_60px_-16px_rgba(5,35,29,0.45)] border border-[#E2ECE8]">
                              <div className="flex items-center justify-between px-2 pb-1">
                                <span className="text-[11.5px] font-semibold text-[#50655F]">
                                  Platform Capabilities
                                </span>
                                <Link
                                  to="/features"
                                  onClick={() => setOpenDropdownId(null)}
                                  className="text-xs font-semibold text-[#0F5B43] hover:text-[#05231D] inline-flex items-center gap-1 whitespace-nowrap"
                                >
                                  <span>Explore all features</span>
                                  <ArrowRight className="w-3.5 h-3.5" />
                                </Link>
                              </div>
                              <div className="h-px bg-[#EAF1EE]" />
                              <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                                {(menuItem.children || []).map((sub) => (
                                  <Link
                                    key={sub.id}
                                    to={sub.href}
                                    onClick={() => setOpenDropdownId(null)}
                                    className={`group/item p-2.5 rounded-xl hover:bg-[#F3F8F5] text-left flex items-start gap-3 transition-colors ${
                                      sub.fullWidth ? 'col-span-2 mt-0.5' : ''
                                    }`}
                                  >
                                    <div className="w-8 h-8 rounded-lg bg-[#EAF4EF] text-[#0A3A2E] flex items-center justify-center shrink-0 mt-0.5 group-hover/item:bg-[#05231D] group-hover/item:text-[#9AE600] transition-colors">
                                      {renderMenuIcon(sub.icon, 'w-4 h-4')}
                                    </div>
                                    <div className="min-w-0">
                                      <p className="text-[13.5px] font-semibold text-[#06231D]">{sub.label}</p>
                                      {sub.description && (
                                        <p className="text-xs text-[#5B706A] line-clamp-1 mt-0.5">{sub.description}</p>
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
                          className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                            isOpen ? 'text-white bg-white/10' : 'text-[#CBE0D9] hover:text-white hover:bg-white/[0.06]'
                          }`}
                        >
                          <span>{menuItem.label}</span>
                          <ChevronDown
                            className={`w-3.5 h-3.5 opacity-70 transition-transform duration-200 ${
                              isOpen ? 'rotate-180 opacity-100 text-[#9AE600]' : ''
                            }`}
                          />
                        </button>

                        {isOpen && (
                          <div className="absolute left-1/2 -translate-x-1/2 top-full pt-3 w-[270px] z-50">
                            <div className="rounded-2xl bg-white p-2 space-y-0.5 text-[#06231D] shadow-[0_24px_60px_-16px_rgba(5,35,29,0.45)] border border-[#E2ECE8]">
                              {(menuItem.children || []).map((sub) => (
                                <Link
                                  key={sub.id}
                                  to={sub.href}
                                  onClick={() => setOpenDropdownId(null)}
                                  className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl hover:bg-[#F3F8F5] text-[13.5px] font-medium text-[#06231D] transition-colors group/sub"
                                >
                                  <span className="text-[#126149] group-hover/sub:text-[#05231D]">
                                    {renderMenuIcon(sub.icon, 'w-4 h-4')}
                                  </span>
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
                  const linkStyle = `px-3.5 py-2 rounded-lg text-[14px] font-medium transition-colors whitespace-nowrap shrink-0 ${
                    isActive
                      ? 'text-[#9AE600] bg-white/[0.06]'
                      : 'text-[#CBE0D9] hover:text-white hover:bg-white/[0.06]'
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
                    <Link key={menuItem.id} to={href} className={linkStyle}>
                      {menuItem.label}
                    </Link>
                  );
                })}
            </nav>

            {/* Zone 3: Login text action + Signature Electric-Lime Sign Up CTA */}
            <div className="flex items-center gap-4 shrink-0">
              <button
                type="button"
                onClick={handleLoginClick}
                className="hidden sm:inline-flex items-center text-[14px] font-medium text-[#E2EFEA] hover:text-[#9AE600] transition-colors cursor-pointer whitespace-nowrap"
              >
                {user ? 'Open Console' : globalBrand?.signInLabel || 'Login'}
              </button>

              {!user && (
                <button
                  type="button"
                  onClick={handleSignupClick}
                  className="rz-btn-lime h-[40px] px-4 sm:px-5 text-[13.5px] whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <span>{globalBrand?.ctaButtonLabel || 'Sign Up'}</span>
                  <ArrowUpRight className="w-4 h-4 stroke-[2.4]" />
                </button>
              )}

              {/* Mobile Hamburger Toggle */}
              <button
                type="button"
                onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
                className="lg:hidden min-h-[40px] min-w-[40px] inline-flex items-center justify-center rounded-xl bg-white/[0.08] text-white border border-white/15 cursor-pointer"
                aria-label={isMobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
              >
                {isMobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
              </button>
            </div>
          </div>

          {/* Mobile Drawer — Deep Forest Theme */}
          {isMobileMenuOpen && (
            <div className="lg:hidden border-t border-white/10 bg-[#05231D] px-5 py-5 space-y-5 max-h-[82vh] overflow-y-auto shadow-2xl">
              <div className="space-y-3">
                {headerMenu
                  .filter((m) => !m.hidden)
                  .map((menuItem) => {
                    if (menuItem.children && menuItem.children.length > 0) {
                      return (
                        <div key={menuItem.id} className="space-y-2">
                          <p className="text-[11.5px] font-semibold text-[#8FB3A7] px-1">{menuItem.label}</p>
                          <div className="grid grid-cols-1 gap-1.5">
                            {menuItem.children.map((sub) => (
                              <Link
                                key={sub.id}
                                to={sub.href}
                                onClick={() => setIsMobileMenuOpen(false)}
                                className="p-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-left flex items-center justify-between text-[13.5px] font-medium text-white"
                              >
                                <span>{sub.label}</span>
                                <ArrowRight className="w-3.5 h-3.5 text-[#9AE600]" />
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
                        className="block p-3 rounded-xl bg-white/[0.06] hover:bg-white/[0.1] text-[13.5px] font-medium text-white"
                      >
                        {menuItem.label}
                      </Link>
                    );
                  })}
              </div>

              <div className="pt-3 border-t border-white/10 space-y-2.5">
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    handleSignupClick();
                  }}
                  className="rz-btn-lime w-full h-[46px] px-5 text-sm cursor-pointer"
                >
                  <span>{globalBrand?.ctaButtonLabel || 'Get Started Free'}</span>
                  <ArrowUpRight className="w-4 h-4" />
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setIsMobileMenuOpen(false);
                    handleLoginClick();
                  }}
                  className="rz-btn-outline-dark w-full h-[44px] px-5 text-[13.5px] cursor-pointer"
                >
                  {user ? 'Open Console' : 'Login'}
                </button>
              </div>
            </div>
          )}
        </header>
      </div>

      {/* Main Content Area */}
      <main ref={mainContentRef} id="tripbone-saas-main" className="flex-1 w-full relative">
        {matchedCustomPage ? (
          <div className="bg-white">
            <section className="rz-hero-dark pt-32 pb-20 px-6 text-white text-center">
              <div className="max-w-5xl mx-auto">
                {matchedCustomPage.badge && (
                  <p className="text-xs font-semibold text-[#9AE600] mb-4">{matchedCustomPage.badge}</p>
                )}
                <h1
                  className="soc-display text-4xl md:text-6xl font-bold mb-6 tracking-[-0.035em] text-white"
                  style={{ textWrap: 'balance' }}
                >
                  {matchedCustomPage.title}
                </h1>
                <p className="text-lg md:text-xl text-[#CBE0D9] max-w-2xl mx-auto mb-12 leading-relaxed">
                  {matchedCustomPage.subtitle}
                </p>
                {matchedCustomPage.heroImage && (
                  <div className="rounded-[24px] bg-white/10 p-3 border border-white/15 mx-auto max-w-5xl">
                    <img
                      src={matchedCustomPage.heroImage}
                      alt={matchedCustomPage.title}
                      referrerPolicy="no-referrer"
                      className="rounded-[18px] w-full object-cover"
                    />
                  </div>
                )}
              </div>
            </section>

            {(matchedCustomPage.sections || []).map((sec, idx) => (
              <section
                key={sec.id || idx}
                className={`py-24 px-6 border-b border-[#E3ECE8] ${idx % 2 === 1 ? 'bg-[#F4F8F6]' : 'bg-white'}`}
              >
                <div className="max-w-[1200px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-16 items-center">
                  <div>
                    {sec.badge && <p className="soc-eyebrow mb-3">{sec.badge}</p>}
                    <h2 className="soc-display text-3xl md:text-4xl font-bold mb-5 text-[#06231D] tracking-[-0.03em]">
                      {sec.heading}
                    </h2>
                    <p className="text-base md:text-lg text-[#50655F] mb-8 leading-relaxed">{sec.body}</p>
                    {sec.bullets && sec.bullets.length > 0 && (
                      <ul className="space-y-3.5">
                        {sec.bullets.map((b, bIdx) => (
                          <li key={bIdx} className="flex items-center gap-3 text-[#06231D] text-sm font-medium">
                            <CheckCircle2 className="w-4 h-4 text-[#126149] shrink-0" />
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

      {/* Footer — Deep Forest Architectural Sitemap */}
      <footer className="bg-[#05231D] border-t border-white/10 text-white mt-auto">
        <div className="max-w-[1280px] mx-auto px-4 sm:px-6 lg:px-8 py-14 lg:py-16">
          <div className="grid grid-cols-2 gap-8 md:grid-cols-3 lg:grid-cols-5">
            {/* Column 1: Brand Info */}
            <div className="col-span-2 md:col-span-3 lg:col-span-1">
              <div className="mb-4">
                <RezmatixLogo logoUrl={brandLogoUrl} brandName={platformName} variant="dark" size="sm" />
              </div>
              <p className="text-[13px] leading-relaxed mb-4 text-[#A9C3BA]">
                {globalBrand?.footerDescription ||
                  'Direct booking infrastructure for tour operators and car rental fleets. Keep 100% of your revenue with automated dispatch and checkout.'}
              </p>
              <p className="text-[12.5px] text-[#A9C3BA]">
                <span className="font-semibold text-white">Support:</span>{' '}
                <a
                  href={`mailto:${globalBrand?.supportEmail || 'support@rezmatix.com'}`}
                  className="text-[#9AE600] font-medium hover:underline"
                >
                  {globalBrand?.supportEmail || 'support@rezmatix.com'}
                </a>
              </p>
            </div>

            {/* Dynamic Footer Columns */}
            {footerColumns.map((col) => (
              <div key={col.id}>
                <h3 className="mb-4 text-[13px] font-bold text-white">{col.title}</h3>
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

          <div className="h-px bg-white/10 my-10" />

          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 text-[12.5px] text-[#8FB3A7]">
            <p>
              &copy; {new Date().getFullYear()} {platformName} · 0% Commission Direct Booking Infrastructure.
            </p>
            <div className="flex items-center gap-5">
              {globalBrand?.twitterUrl && (
                <a href={globalBrand.twitterUrl} target="_blank" rel="noopener noreferrer" className={footerLinkCls}>
                  Twitter
                </a>
              )}
              {globalBrand?.linkedinUrl && (
                <a href={globalBrand.linkedinUrl} target="_blank" rel="noopener noreferrer" className={footerLinkCls}>
                  LinkedIn
                </a>
              )}
              {globalBrand?.facebookUrl && (
                <a href={globalBrand.facebookUrl} target="_blank" rel="noopener noreferrer" className={footerLinkCls}>
                  Facebook
                </a>
              )}
              {globalBrand?.instagramUrl && (
                <a href={globalBrand.instagramUrl} target="_blank" rel="noopener noreferrer" className={footerLinkCls}>
                  Instagram
                </a>
              )}
            </div>
          </div>
        </div>
      </footer>

      {/* Cookie Consent Sheet */}
      {showCookieBanner && (
        <div className="fixed bottom-5 left-5 right-5 md:left-auto md:max-w-sm rounded-2xl bg-white border border-[#DCE7E2] shadow-[0_20px_50px_-16px_rgba(5,35,29,0.28)] p-5 z-[9999]">
          <div className="flex items-start justify-between gap-4">
            <div className="flex-1">
              <h3 className="text-[13.5px] font-bold text-[#05231D] mb-1">Cookie Preferences</h3>
              <p className="text-xs text-[#50655F] leading-relaxed">
                We use cookies to keep {platformName} fast and reliable. Read our{' '}
                <Link to="/cookies" className="underline text-[#126149] hover:text-[#05231D]">
                  Cookie Policy
                </Link>
                .
              </p>
            </div>
            <button
              type="button"
              onClick={() => setShowCookieBanner(false)}
              aria-label="Dismiss cookie notice"
              className="text-[#7D918B] hover:text-[#05231D] transition-colors cursor-pointer"
            >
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
              className="rz-btn-lime px-4 h-[34px] text-xs cursor-pointer"
            >
              Accept
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
