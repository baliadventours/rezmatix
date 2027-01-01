import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Scale, Printer, Calendar, BookOpen, ShieldCheck, AlertCircle, FileText, CreditCard, Lock, Globe } from 'lucide-react';

const BRAND = 'Rezmatix';
const SUPPORT_EMAIL = 'support@rezmatix.com';
const EFFECTIVE_DATE = 'July 1, 2025';

const sections = [
  { id: 'acceptance',    label: '1. Acceptance of Terms' },
  { id: 'services',     label: '2. Description of Services' },
  { id: 'accounts',     label: '3. Accounts & Subscriptions' },
  { id: 'payments',     label: '4. Payments & Billing' },
  { id: 'acceptable',   label: '5. Acceptable Use' },
  { id: 'ip',           label: '6. Intellectual Property' },
  { id: 'liability',    label: '7. Limitation of Liability' },
  { id: 'termination',  label: '8. Termination' },
  { id: 'governing',    label: '9. Governing Law' },
];

export default function SaaSTerms() {
  const [activeSection, setActiveSection] = useState('acceptance');

  const scrollTo = (id: string) => {
    setActiveSection(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0A0A0B]">
      <Helmet>
        <title>Terms of Service – {BRAND}</title>
        <meta name="description" content={`Read ${BRAND}'s Terms of Service. Understand your rights and obligations when using our tour operator platform.`} />
      </Helmet>

      {/* Atmospheric Editorial Hero */}
      <section className="soc-sky-soft pt-28 sm:pt-36 pb-14 sm:pb-16 px-6">
        <div className="max-w-6xl mx-auto">
          <p className="soc-eyebrow mb-3">Legal Documentation</p>
          <h1 className="soc-display text-[38px] md:text-[54px] font-semibold text-[#0A0A0B] tracking-[-0.03em] leading-[1.06] mb-5">
            Terms of Service
          </h1>
          <p className="text-[#0A0A0B]/65 text-[17px] max-w-2xl leading-relaxed mb-7">
            These terms govern your access to and use of {BRAND}&apos;s platform, products, and services.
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
              Print Terms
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
                Legal Desk
              </p>
              <h4 className="soc-display font-semibold text-[16px] mb-1.5">Questions?</h4>
              <p className="text-[12.5px] text-white/60 mb-5 leading-relaxed">
                Our legal team is happy to clarify any part of these terms.
              </p>
              <a
                href={`mailto:${SUPPORT_EMAIL}`}
                className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#0A0A0B] hover:bg-[#F1F3F5] font-semibold text-[12px] px-4 py-2 transition"
              >
                Contact Us
              </a>
            </div>
          </aside>

          {/* Main Content */}
          <main className="lg:col-span-3 soc-card p-7 sm:p-10 lg:p-12 space-y-10">

            {/* 1 */}
            <section id="acceptance" className="scroll-mt-32 space-y-4 pb-10 border-b border-dashed border-[#0A0A0B]/[0.12]">
              <div className="flex items-center gap-3.5">
                <div className="h-9 w-9 bg-[#F1F3F5] text-[#0D74CE] rounded-[11px] flex items-center justify-center shrink-0">
                  <Scale className="h-4 w-4" />
                </div>
                <h2 className="soc-display text-[21px] sm:text-[23px] font-semibold text-[#0A0A0B] tracking-[-0.02em]">
                  1. Acceptance of Terms
                </h2>
              </div>
              <div className="text-[#0A0A0B]/70 text-[15px] leading-[1.7] space-y-4">
                <p>By accessing or using {BRAND}&apos;s platform (the &ldquo;Service&rdquo;), you confirm that you have read, understood, and agree to be bound by these Terms of Service (&ldquo;Terms&rdquo;) and our Privacy Policy. If you do not agree to these Terms, you may not use the Service.</p>
                <p>If you are accepting these Terms on behalf of a company or other legal entity, you represent that you have the authority to bind that entity to these Terms, in which case &ldquo;you&rdquo; refers to that entity.</p>
                <p>{BRAND} reserves the right to update these Terms at any time. Continued use of the Service after changes constitutes your acceptance of the revised Terms.</p>
              </div>
            </section>

            {/* 2 */}
            <section id="services" className="scroll-mt-32 space-y-4 pb-10 border-b border-dashed border-[#0A0A0B]/[0.12]">
              <div className="flex items-center gap-3.5">
                <div className="h-9 w-9 bg-[#F1F3F5] text-[#0D74CE] rounded-[11px] flex items-center justify-center shrink-0">
                  <Globe className="h-4 w-4" />
                </div>
                <h2 className="soc-display text-[21px] sm:text-[23px] font-semibold text-[#0A0A0B] tracking-[-0.02em]">
                  2. Description of Services
                </h2>
              </div>
              <div className="text-[#0A0A0B]/70 text-[15px] leading-[1.7] space-y-4">
                <p>{BRAND} provides a SaaS platform for tour operators that includes website creation, booking management, AI-powered tools, payment processing integrations, CRM, and related services (&ldquo;Service&rdquo;).</p>
                <ul className="list-disc pl-6 space-y-2">
                  <li>{BRAND} reserves the right to modify, suspend, or discontinue any aspect of the Service at any time with reasonable notice.</li>
                  <li>We may introduce new features or tools subject to additional terms.</li>
                  <li>Service availability is subject to our <a href="/sla" className="text-[#0A5EA8] font-medium hover:underline">Service Level Agreement (SLA)</a> for paid plans.</li>
                </ul>
              </div>
            </section>

            {/* 3 */}
            <section id="accounts" className="scroll-mt-32 space-y-4 pb-10 border-b border-dashed border-[#0A0A0B]/[0.12]">
              <div className="flex items-center gap-3.5">
                <div className="h-9 w-9 bg-[#F1F3F5] text-[#0D74CE] rounded-[11px] flex items-center justify-center shrink-0">
                  <ShieldCheck className="h-4 w-4" />
                </div>
                <h2 className="soc-display text-[21px] sm:text-[23px] font-semibold text-[#0A0A0B] tracking-[-0.02em]">
                  3. Accounts &amp; Subscriptions
                </h2>
              </div>
              <div className="text-[#0A0A0B]/70 text-[15px] leading-[1.7] space-y-4">
                <p>To access the Service, you must create an account and select a subscription plan. You are responsible for maintaining the confidentiality of your account credentials.</p>
                <ul className="list-disc pl-6 space-y-2">
                  <li><strong className="text-[#0A0A0B] font-semibold">Eligibility:</strong> You must be at least 18 years of age and have legal capacity to enter into contracts.</li>
                  <li><strong className="text-[#0A0A0B] font-semibold">Account Security:</strong> You are solely responsible for all activities that occur under your account.</li>
                  <li><strong className="text-[#0A0A0B] font-semibold">Accurate Information:</strong> You agree to provide accurate and up-to-date registration information.</li>
                  <li><strong className="text-[#0A0A0B] font-semibold">One Account per Business:</strong> Unless otherwise agreed, each subscription covers one business entity.</li>
                </ul>
              </div>
            </section>

            {/* 4 */}
            <section id="payments" className="scroll-mt-32 space-y-4 pb-10 border-b border-dashed border-[#0A0A0B]/[0.12]">
              <div className="flex items-center gap-3.5">
                <div className="h-9 w-9 bg-[#F1F3F5] text-[#0D74CE] rounded-[11px] flex items-center justify-center shrink-0">
                  <CreditCard className="h-4 w-4" />
                </div>
                <h2 className="soc-display text-[21px] sm:text-[23px] font-semibold text-[#0A0A0B] tracking-[-0.02em]">
                  4. Payments &amp; Billing
                </h2>
              </div>
              <div className="text-[#0A0A0B]/70 text-[15px] leading-[1.7] space-y-4">
                <div className="soc-quiet-surface p-6">
                  <h4 className="font-semibold text-[11px] text-[#0A0A0B]/50 mb-3.5 uppercase tracking-[0.12em]">
                    Billing Summary
                  </h4>
                  <div className="grid gap-3 text-[14px]">
                    <div className="flex justify-between gap-4 border-b border-dashed border-[#0A0A0B]/[0.1] pb-2.5">
                      <span className="text-[#0A0A0B]/60">Billing Cycle</span>
                      <span className="font-medium text-[#0A0A0B]">Monthly or Annual</span>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-dashed border-[#0A0A0B]/[0.1] pb-2.5">
                      <span className="text-[#0A0A0B]/60">Payment Methods</span>
                      <span className="font-medium text-[#0A0A0B]">Credit Card, Bank Transfer</span>
                    </div>
                    <div className="flex justify-between gap-4 border-b border-dashed border-[#0A0A0B]/[0.1] pb-2.5">
                      <span className="text-[#0A0A0B]/60">Refund Policy</span>
                      <span className="font-medium text-[#0A0A0B]">14-day money-back guarantee</span>
                    </div>
                    <div className="flex justify-between gap-4 pt-0.5">
                      <span className="text-[#0A0A0B]/60">Price Changes</span>
                      <span className="font-medium text-[#0A0A0B]">30 days notice</span>
                    </div>
                  </div>
                </div>
                <p>Subscription fees are charged in advance. Failure to pay may result in suspension or termination of your account. All fees are exclusive of applicable taxes unless stated otherwise.</p>
              </div>
            </section>

            {/* 5 */}
            <section id="acceptable" className="scroll-mt-32 space-y-4 pb-10 border-b border-dashed border-[#0A0A0B]/[0.12]">
              <div className="flex items-center gap-3.5">
                <div className="h-9 w-9 bg-[#F1F3F5] text-[#0D74CE] rounded-[11px] flex items-center justify-center shrink-0">
                  <AlertCircle className="h-4 w-4" />
                </div>
                <h2 className="soc-display text-[21px] sm:text-[23px] font-semibold text-[#0A0A0B] tracking-[-0.02em]">
                  5. Acceptable Use
                </h2>
              </div>
              <div className="text-[#0A0A0B]/70 text-[15px] leading-[1.7] space-y-4">
                <p>You agree not to misuse the Service. Prohibited activities include:</p>
                <ul className="list-disc pl-6 space-y-2">
                  <li>Violating any applicable law or regulation.</li>
                  <li>Uploading malicious code, viruses, or harmful content.</li>
                  <li>Attempting to reverse engineer, decompile, or disassemble any part of the platform.</li>
                  <li>Using the platform to send spam or unauthorized communications.</li>
                  <li>Reselling or sublicensing access without prior written consent from {BRAND}.</li>
                </ul>
                <p>Violations may result in immediate account suspension without refund.</p>
              </div>
            </section>

            {/* 6 */}
            <section id="ip" className="scroll-mt-32 space-y-4 pb-10 border-b border-dashed border-[#0A0A0B]/[0.12]">
              <div className="flex items-center gap-3.5">
                <div className="h-9 w-9 bg-[#F1F3F5] text-[#0D74CE] rounded-[11px] flex items-center justify-center shrink-0">
                  <FileText className="h-4 w-4" />
                </div>
                <h2 className="soc-display text-[21px] sm:text-[23px] font-semibold text-[#0A0A0B] tracking-[-0.02em]">
                  6. Intellectual Property
                </h2>
              </div>
              <div className="text-[#0A0A0B]/70 text-[15px] leading-[1.7] space-y-4">
                <p>All rights, title, and interest in the {BRAND} platform, including software, design, trademarks, and content, belong exclusively to {BRAND} or its licensors. Your subscription grants you a limited, non-exclusive, non-transferable license to use the Service.</p>
                <p>You retain full ownership of all content and data you upload to the platform (&ldquo;Your Content&rdquo;). By using our Service, you grant {BRAND} a non-exclusive license to host and process Your Content solely to provide the Service.</p>
              </div>
            </section>

            {/* 7 */}
            <section id="liability" className="scroll-mt-32 space-y-4 pb-10 border-b border-dashed border-[#0A0A0B]/[0.12]">
              <div className="flex items-center gap-3.5">
                <div className="h-9 w-9 bg-[#F1F3F5] text-[#0D74CE] rounded-[11px] flex items-center justify-center shrink-0">
                  <Lock className="h-4 w-4" />
                </div>
                <h2 className="soc-display text-[21px] sm:text-[23px] font-semibold text-[#0A0A0B] tracking-[-0.02em]">
                  7. Limitation of Liability
                </h2>
              </div>
              <div className="text-[#0A0A0B]/70 text-[15px] leading-[1.7] space-y-4">
                <p>To the maximum extent permitted by law, {BRAND} shall not be liable for any indirect, incidental, special, consequential, or punitive damages, including but not limited to loss of profits, data, or business opportunities, arising out of or in connection with your use of the Service.</p>
                <p>Our total aggregate liability to you for any claim shall not exceed the amounts paid by you in the twelve (12) months preceding the claim.</p>
              </div>
            </section>

            {/* 8 */}
            <section id="termination" className="scroll-mt-32 space-y-4 pb-10 border-b border-dashed border-[#0A0A0B]/[0.12]">
              <div className="flex items-center gap-3.5">
                <div className="h-9 w-9 bg-[#F1F3F5] text-[#0D74CE] rounded-[11px] flex items-center justify-center shrink-0">
                  <AlertCircle className="h-4 w-4" />
                </div>
                <h2 className="soc-display text-[21px] sm:text-[23px] font-semibold text-[#0A0A0B] tracking-[-0.02em]">
                  8. Termination
                </h2>
              </div>
              <div className="text-[#0A0A0B]/70 text-[15px] leading-[1.7] space-y-4">
                <p>You may cancel your subscription at any time via your account settings. {BRAND} may terminate or suspend your account at any time for violation of these Terms, with or without prior notice.</p>
                <p>Upon termination, you may request an export of your data within 30 days. After that, your data will be deleted in accordance with our data retention policy.</p>
              </div>
            </section>

            {/* 9 */}
            <section id="governing" className="scroll-mt-32 space-y-4">
              <div className="flex items-center gap-3.5">
                <div className="h-9 w-9 bg-[#F1F3F5] text-[#0D74CE] rounded-[11px] flex items-center justify-center shrink-0">
                  <Scale className="h-4 w-4" />
                </div>
                <h2 className="soc-display text-[21px] sm:text-[23px] font-semibold text-[#0A0A0B] tracking-[-0.02em]">
                  9. Governing Law
                </h2>
              </div>
              <div className="text-[#0A0A0B]/70 text-[15px] leading-[1.7] space-y-4">
                <p>These Terms are governed by the laws of the Republic of Indonesia. Any disputes arising out of these Terms shall be resolved through binding arbitration in Bali, Indonesia, unless otherwise required by law.</p>
                <p>
                  For questions, contact us at:{' '}
                  <a href={`mailto:${SUPPORT_EMAIL}`} className="text-[#0A5EA8] font-medium hover:underline">
                    {SUPPORT_EMAIL}
                  </a>
                </p>
              </div>
            </section>

          </main>
        </div>
      </div>
    </div>
  );
}

