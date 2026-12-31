import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Cookie, Printer, Calendar, BookOpen, Settings, BarChart2, Shield, ToggleRight, Mail } from 'lucide-react';

const BRAND = 'Tripbone';
const SUPPORT_EMAIL = 'support@tripbone.com';
const EFFECTIVE_DATE = 'July 1, 2025';

const sections = [
  { id: 'what',       label: '1. What Are Cookies' },
  { id: 'types',      label: '2. Types We Use' },
  { id: 'essential',  label: '3. Essential Cookies' },
  { id: 'analytics',  label: '4. Analytics Cookies' },
  { id: 'marketing',  label: '5. Marketing Cookies' },
  { id: 'control',    label: '6. Your Controls' },
  { id: 'updates',    label: '7. Policy Updates' },
  { id: 'contact',    label: '8. Contact Us' },
];

export default function SaaSCookies() {
  const [activeSection, setActiveSection] = useState('what');

  const scrollTo = (id: string) => {
    setActiveSection(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0A0A0B]">
      <Helmet>
        <title>Cookie Policy – {BRAND}</title>
        <meta name="description" content={`Learn how ${BRAND} uses cookies and similar tracking technologies on our platform. You are in control.`} />
      </Helmet>

      {/* Atmospheric Editorial Hero */}
      <section className="soc-sky-soft pt-28 sm:pt-36 pb-14 sm:pb-16 px-6">
        <div className="max-w-6xl mx-auto">
          <p className="soc-eyebrow mb-3">Cookies &amp; Storage</p>
          <h1 className="soc-display text-[38px] md:text-[54px] font-semibold text-[#0A0A0B] tracking-[-0.03em] leading-[1.06] mb-5">
            Cookie Policy
          </h1>
          <p className="text-[#0A0A0B]/65 text-[17px] max-w-2xl leading-relaxed mb-7">
            We use cookies to keep {BRAND} reliable and help us understand how you interact with our platform.
          </p>
          <div className="flex flex-wrap items-center gap-5 text-[13px] text-[#0A0A0B]/60">
            <span className="flex items-center gap-2 font-mono tabular-nums">
              <Calendar className="h-4 w-4 text-[#0D74CE]" />
              Effective: {EFFECTIVE_DATE}
            </span>
            <span className="hidden md:inline text-[#0A0A0B]/20">·</span>
            <button
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 text-[#0A0A0B] font-medium hover:text-[#0A5EA8] transition-colors cursor-pointer"
            >
              <Printer className="h-4 w-4" />
              Print Policy
            </button>
          </div>
        </div>
      </section>

      {/* Content */}
      <div className="max-w-6xl mx-auto px-6 py-14 sm:py-16">
        <div className="grid grid-cols-1 lg:grid-cols-4 gap-8 lg:gap-10 items-start">

          {/* Sidebar */}
          <aside className="lg:sticky lg:top-28 space-y-4 lg:col-span-1">
            <div className="soc-card-flat p-5">
              <h3 className="font-semibold text-[11px] text-[#0A0A0B]/50 mb-3.5 uppercase tracking-[0.12em] flex items-center gap-2">
                <BookOpen className="h-3.5 w-3.5 text-[#0D74CE]" /> Contents
              </h3>
              <nav className="space-y-1">
                {sections.map((s) => (
                  <button
                    key={s.id}
                    onClick={() => scrollTo(s.id)}
                    className={`w-full text-left block px-3 py-2 rounded-[12px] text-[13px] font-medium transition-colors cursor-pointer ${
                      activeSection === s.id
                        ? 'bg-[#0D74CE] text-white'
                        : 'text-[#0A0A0B]/65 hover:text-[#0A0A0B] hover:bg-[#0A0A0B]/[0.04]'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </nav>
            </div>

            <div className="bg-[#0A0A0B] text-white rounded-[24px] p-6">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#60A5FA] mb-2">
                Preferences
              </p>
              <h4 className="soc-display font-semibold text-[16px] mb-1.5">Cookie Settings</h4>
              <p className="text-[12.5px] text-white/60 mb-5 leading-relaxed">
                Manage your cookie preferences at any time in your browser settings.
              </p>
              <a
                href={`mailto:${SUPPORT_EMAIL}?subject=Cookie Preferences`}
                className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#0A0A0B] hover:bg-[#F1F3F5] font-semibold text-[12px] px-4 py-2 transition"
              >
                <Mail className="h-3.5 w-3.5" /> Contact Us
              </a>
            </div>
          </aside>

          {/* Main Content */}
          <main className="lg:col-span-3 soc-card p-7 sm:p-10 lg:p-12 space-y-10">

            {/* 1 */}
            <section id="what" className="scroll-mt-32 space-y-4 pb-10 border-b border-dashed border-[#0A0A0B]/[0.12]">
              <div className="flex items-center gap-3.5">
                <div className="h-9 w-9 bg-[#F1F3F5] text-[#0D74CE] rounded-[11px] flex items-center justify-center shrink-0">
                  <Cookie className="h-4 w-4" />
                </div>
                <h2 className="soc-display text-[21px] sm:text-[23px] font-semibold text-[#0A0A0B] tracking-[-0.02em]">
                  1. What Are Cookies
                </h2>
              </div>
              <div className="text-[#0A0A0B]/70 text-[15px] leading-[1.7] space-y-4">
                <p>Cookies are small text files placed on your device (computer, tablet, or mobile) when you visit a website. They are widely used to make websites work efficiently and to provide information to website owners.</p>
                <p>In addition to traditional cookies, {BRAND} may use similar tracking technologies such as pixel tags, web beacons, and local storage. This policy covers all such technologies collectively referred to as &ldquo;cookies.&rdquo;</p>
              </div>
            </section>

            {/* 2 */}
            <section id="types" className="scroll-mt-32 space-y-4 pb-10 border-b border-dashed border-[#0A0A0B]/[0.12]">
              <div className="flex items-center gap-3.5">
                <div className="h-9 w-9 bg-[#F1F3F5] text-[#0D74CE] rounded-[11px] flex items-center justify-center shrink-0">
                  <Settings className="h-4 w-4" />
                </div>
                <h2 className="soc-display text-[21px] sm:text-[23px] font-semibold text-[#0A0A0B] tracking-[-0.02em]">
                  2. Types We Use
                </h2>
              </div>
              <div className="text-[#0A0A0B]/70 text-[15px] leading-[1.7] space-y-4">
                <div className="soc-quiet-surface p-6">
                  <div className="grid gap-4">
                    {[
                      { label: 'Essential', desc: 'Required for the platform to function. Cannot be disabled.' },
                      { label: 'Analytics', desc: 'Help us understand how users interact with our platform.' },
                      { label: 'Preferences', desc: 'Remember your settings like language and timezone.' },
                      { label: 'Marketing', desc: 'Used to deliver relevant ads and track campaign performance.' },
                    ].map((item) => (
                      <div key={item.label} className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4 border-b border-dashed border-[#0A0A0B]/[0.1] pb-3.5 last:border-0 last:pb-0">
                        <span className="text-[12px] font-semibold uppercase tracking-[0.08em] text-[#0D74CE] sm:w-28 shrink-0">
                          {item.label}
                        </span>
                        <span className="text-[14px] text-[#0A0A0B]/70">{item.desc}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </section>

            {/* 3 */}
            <section id="essential" className="scroll-mt-32 space-y-4 pb-10 border-b border-dashed border-[#0A0A0B]/[0.12]">
              <div className="flex items-center gap-3.5">
                <div className="h-9 w-9 bg-[#F1F3F5] text-[#0D74CE] rounded-[11px] flex items-center justify-center shrink-0">
                  <Shield className="h-4 w-4" />
                </div>
                <h2 className="soc-display text-[21px] sm:text-[23px] font-semibold text-[#0A0A0B] tracking-[-0.02em]">
                  3. Essential Cookies
                </h2>
              </div>
              <div className="text-[#0A0A0B]/70 text-[15px] leading-[1.7] space-y-4">
                <p>These cookies are strictly necessary for the platform to operate. They enable core functions like:</p>
                <ul className="list-disc pl-6 space-y-2">
                  <li>Maintaining your logged-in session.</li>
                  <li>Securing your account with authentication tokens.</li>
                  <li>Remembering your preferences during a single session.</li>
                  <li>Enabling secure payment processing flows.</li>
                </ul>
                <p>These cookies cannot be disabled without severely impacting platform functionality. They do not store any personally identifiable information beyond what is necessary for the service.</p>
              </div>
            </section>

            {/* 4 */}
            <section id="analytics" className="scroll-mt-32 space-y-4 pb-10 border-b border-dashed border-[#0A0A0B]/[0.12]">
              <div className="flex items-center gap-3.5">
                <div className="h-9 w-9 bg-[#F1F3F5] text-[#0D74CE] rounded-[11px] flex items-center justify-center shrink-0">
                  <BarChart2 className="h-4 w-4" />
                </div>
                <h2 className="soc-display text-[21px] sm:text-[23px] font-semibold text-[#0A0A0B] tracking-[-0.02em]">
                  4. Analytics Cookies
                </h2>
              </div>
              <div className="text-[#0A0A0B]/70 text-[15px] leading-[1.7] space-y-4">
                <p>We use analytics cookies to understand how visitors interact with {BRAND}. This helps us improve the platform, fix bugs, and prioritize new features. The following third-party analytics services may be active:</p>
                <ul className="list-disc pl-6 space-y-2">
                  <li><strong className="text-[#0A0A0B] font-semibold">Google Analytics:</strong> Collects anonymized data on page visits, session duration, and user flows. Data is processed in accordance with Google&apos;s Privacy Policy.</li>
                  <li><strong className="text-[#0A0A0B] font-semibold">Internal Analytics:</strong> {BRAND}&apos;s own lightweight analytics to track feature usage and performance metrics.</li>
                </ul>
                <p>Analytics data is aggregated and anonymized. We never sell analytics data to third parties.</p>
              </div>
            </section>

            {/* 5 */}
            <section id="marketing" className="scroll-mt-32 space-y-4 pb-10 border-b border-dashed border-[#0A0A0B]/[0.12]">
              <div className="flex items-center gap-3.5">
                <div className="h-9 w-9 bg-[#F1F3F5] text-[#0D74CE] rounded-[11px] flex items-center justify-center shrink-0">
                  <BarChart2 className="h-4 w-4" />
                </div>
                <h2 className="soc-display text-[21px] sm:text-[23px] font-semibold text-[#0A0A0B] tracking-[-0.02em]">
                  5. Marketing Cookies
                </h2>
              </div>
              <div className="text-[#0A0A0B]/70 text-[15px] leading-[1.7] space-y-4">
                <p>Marketing cookies may be set by advertising partners such as Google Ads and Meta to show {BRAND} ads on other platforms you visit. These cookies track your browsing activity across websites. They do not contain personally identifiable information directly.</p>
                <p>You can opt out of marketing cookies via your browser settings or by using the opt-out links provided by each advertising platform.</p>
              </div>
            </section>

            {/* 6 */}
            <section id="control" className="scroll-mt-32 space-y-4 pb-10 border-b border-dashed border-[#0A0A0B]/[0.12]">
              <div className="flex items-center gap-3.5">
                <div className="h-9 w-9 bg-[#F1F3F5] text-[#0D74CE] rounded-[11px] flex items-center justify-center shrink-0">
                  <ToggleRight className="h-4 w-4" />
                </div>
                <h2 className="soc-display text-[21px] sm:text-[23px] font-semibold text-[#0A0A0B] tracking-[-0.02em]">
                  6. Your Controls
                </h2>
              </div>
              <div className="text-[#0A0A0B]/70 text-[15px] leading-[1.7] space-y-4">
                <p>You have full control over non-essential cookies. Here&apos;s how to manage them:</p>
                <ul className="list-disc pl-6 space-y-2">
                  <li><strong className="text-[#0A0A0B] font-semibold">Browser Settings:</strong> Most browsers allow you to view, block, or delete cookies via their settings menu (usually under Privacy or Security).</li>
                  <li><strong className="text-[#0A0A0B] font-semibold">Opt-out Links:</strong>
                    <ul className="list-disc pl-6 mt-2 space-y-1">
                      <li><a href="https://tools.google.com/dlpage/gaoptout" target="_blank" rel="noreferrer" className="text-[#0A5EA8] font-medium hover:underline">Google Analytics Opt-out</a></li>
                      <li><a href="https://www.youronlinechoices.eu/" target="_blank" rel="noreferrer" className="text-[#0A5EA8] font-medium hover:underline">Your Online Choices (EU)</a></li>
                    </ul>
                  </li>
                  <li><strong className="text-[#0A0A0B] font-semibold">Disabling Cookies:</strong> Blocking all cookies may affect the functionality of {BRAND}. Essential cookies cannot be blocked while using the platform.</li>
                </ul>
              </div>
            </section>

            {/* 7 */}
            <section id="updates" className="scroll-mt-32 space-y-4 pb-10 border-b border-dashed border-[#0A0A0B]/[0.12]">
              <div className="flex items-center gap-3.5">
                <div className="h-9 w-9 bg-[#F1F3F5] text-[#0D74CE] rounded-[11px] flex items-center justify-center shrink-0">
                  <Calendar className="h-4 w-4" />
                </div>
                <h2 className="soc-display text-[21px] sm:text-[23px] font-semibold text-[#0A0A0B] tracking-[-0.02em]">
                  7. Policy Updates
                </h2>
              </div>
              <div className="text-[#0A0A0B]/70 text-[15px] leading-[1.7] space-y-4">
                <p>We may update this Cookie Policy from time to time to reflect changes in technology, regulation, or our services. We will notify you of significant changes via email or a notice on our website. The &ldquo;Effective Date&rdquo; at the top of this page indicates when the policy was last revised.</p>
                <p>Your continued use of {BRAND} after any changes constitutes your acceptance of the updated policy.</p>
              </div>
            </section>

            {/* 8 */}
            <section id="contact" className="scroll-mt-32 space-y-4">
              <div className="flex items-center gap-3.5">
                <div className="h-9 w-9 bg-[#F1F3F5] text-[#0D74CE] rounded-[11px] flex items-center justify-center shrink-0">
                  <Mail className="h-4 w-4" />
                </div>
                <h2 className="soc-display text-[21px] sm:text-[23px] font-semibold text-[#0A0A0B] tracking-[-0.02em]">
                  8. Contact Us
                </h2>
              </div>
              <div className="text-[#0A0A0B]/70 text-[15px] leading-[1.7] space-y-4">
                <p>If you have any questions about this Cookie Policy or how we use cookies, please reach out:</p>
                <p>
                  <strong className="text-[#0A0A0B] font-semibold">{BRAND}</strong><br />
                  Email:{' '}
                  <a href={`mailto:${SUPPORT_EMAIL}`} className="text-[#0A5EA8] font-medium hover:underline">
                    {SUPPORT_EMAIL}
                  </a>
                  <br />
                  Subject: Cookie Policy Inquiry
                </p>
              </div>
            </section>

          </main>
        </div>
      </div>
    </div>
  );
}

