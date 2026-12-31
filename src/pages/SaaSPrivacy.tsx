import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Shield, Printer, Calendar, BookOpen, Eye, Database, Share2, Lock, UserCheck, Mail } from 'lucide-react';

const BRAND = 'Tripbone';
const SUPPORT_EMAIL = 'support@tripbone.com';
const EFFECTIVE_DATE = 'July 1, 2025';

const sections = [
  { id: 'overview',    label: '1. Overview' },
  { id: 'collect',    label: '2. Data We Collect' },
  { id: 'use',        label: '3. How We Use Data' },
  { id: 'sharing',    label: '4. Data Sharing' },
  { id: 'retention',  label: '5. Data Retention' },
  { id: 'rights',     label: '6. Your Rights' },
  { id: 'security',   label: '7. Security' },
  { id: 'children',   label: "8. Children's Privacy" },
  { id: 'contact',    label: '9. Contact Us' },
];

export default function SaaSPrivacy() {
  const [activeSection, setActiveSection] = useState('overview');

  const scrollTo = (id: string) => {
    setActiveSection(id);
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0A0A0B]">
      <Helmet>
        <title>Privacy Policy – {BRAND}</title>
        <meta name="description" content={`Learn how ${BRAND} collects, uses, and protects your personal data. We are committed to your privacy.`} />
      </Helmet>

      {/* Atmospheric Editorial Hero */}
      <section className="soc-sky-soft pt-28 sm:pt-36 pb-14 sm:pb-16 px-6">
        <div className="max-w-6xl mx-auto">
          <p className="soc-eyebrow mb-3">Privacy &amp; Data Protection</p>
          <h1 className="soc-display text-[38px] md:text-[54px] font-semibold text-[#0A0A0B] tracking-[-0.03em] leading-[1.06] mb-5">
            Privacy Policy
          </h1>
          <p className="text-[#0A0A0B]/65 text-[17px] max-w-2xl leading-relaxed mb-7">
            Your privacy matters to us. This policy explains what data we collect, why we collect it, and how we protect it.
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
                Data Rights
              </p>
              <h4 className="soc-display font-semibold text-[16px] mb-1.5">Privacy Request?</h4>
              <p className="text-[12.5px] text-white/60 mb-5 leading-relaxed">
                Submit a data access, correction, or deletion request directly to our privacy team.
              </p>
              <a
                href={`mailto:${SUPPORT_EMAIL}?subject=Privacy Request`}
                className="inline-flex items-center gap-1.5 rounded-full bg-white text-[#0A0A0B] hover:bg-[#F1F3F5] font-semibold text-[12px] px-4 py-2 transition"
              >
                <Mail className="h-3.5 w-3.5" /> Submit Request
              </a>
            </div>
          </aside>

          {/* Main Content */}
          <main className="lg:col-span-3 soc-card p-7 sm:p-10 lg:p-12 space-y-10">

            {/* 1 */}
            <section id="overview" className="scroll-mt-32 space-y-4 pb-10 border-b border-dashed border-[#0A0A0B]/[0.12]">
              <div className="flex items-center gap-3.5">
                <div className="h-9 w-9 bg-[#F1F3F5] text-[#0D74CE] rounded-[11px] flex items-center justify-center shrink-0">
                  <Shield className="h-4 w-4" />
                </div>
                <h2 className="soc-display text-[21px] sm:text-[23px] font-semibold text-[#0A0A0B] tracking-[-0.02em]">
                  1. Overview
                </h2>
              </div>
              <div className="text-[#0A0A0B]/70 text-[15px] leading-[1.7] space-y-4">
                <p>{BRAND} (&ldquo;we&rdquo;, &ldquo;our&rdquo;, or &ldquo;us&rdquo;) operates as a data controller for the personal data collected from customers using our platform. This Privacy Policy describes how we collect, use, store, and share your data when you use {BRAND}&apos;s website and services.</p>
                <p>By using our Service, you consent to data collection as described in this policy. This policy complies with applicable data protection regulations including GDPR and Indonesian Government Regulation No. 71 of 2019.</p>
              </div>
            </section>

            {/* 2 */}
            <section id="collect" className="scroll-mt-32 space-y-4 pb-10 border-b border-dashed border-[#0A0A0B]/[0.12]">
              <div className="flex items-center gap-3.5">
                <div className="h-9 w-9 bg-[#F1F3F5] text-[#0D74CE] rounded-[11px] flex items-center justify-center shrink-0">
                  <Database className="h-4 w-4" />
                </div>
                <h2 className="soc-display text-[21px] sm:text-[23px] font-semibold text-[#0A0A0B] tracking-[-0.02em]">
                  2. Data We Collect
                </h2>
              </div>
              <div className="text-[#0A0A0B]/70 text-[15px] leading-[1.7] space-y-4">
                <p>We collect information in the following categories:</p>
                <ul className="list-disc pl-6 space-y-2">
                  <li><strong className="text-[#0A0A0B] font-semibold">Account Data:</strong> Name, email, company name, phone number, and billing details provided during registration.</li>
                  <li><strong className="text-[#0A0A0B] font-semibold">Usage Data:</strong> Pages visited, features used, click interactions, session duration, and device/browser information.</li>
                  <li><strong className="text-[#0A0A0B] font-semibold">Customer Data:</strong> Data you import or generate within the platform (e.g., your customer bookings, tour lists) — we process this strictly on your behalf.</li>
                  <li><strong className="text-[#0A0A0B] font-semibold">Communication Data:</strong> Emails, support chat messages, and feedback forms you send to us.</li>
                  <li><strong className="text-[#0A0A0B] font-semibold">Payment Data:</strong> Processed securely by third-party payment processors; we never store raw card data.</li>
                </ul>
              </div>
            </section>

            {/* 3 */}
            <section id="use" className="scroll-mt-32 space-y-4 pb-10 border-b border-dashed border-[#0A0A0B]/[0.12]">
              <div className="flex items-center gap-3.5">
                <div className="h-9 w-9 bg-[#F1F3F5] text-[#0D74CE] rounded-[11px] flex items-center justify-center shrink-0">
                  <Eye className="h-4 w-4" />
                </div>
                <h2 className="soc-display text-[21px] sm:text-[23px] font-semibold text-[#0A0A0B] tracking-[-0.02em]">
                  3. How We Use Data
                </h2>
              </div>
              <div className="text-[#0A0A0B]/70 text-[15px] leading-[1.7] space-y-4">
                <p>We use your data to:</p>
                <ul className="list-disc pl-6 space-y-2">
                  <li>Provide, maintain, and improve our platform.</li>
                  <li>Process payments and manage subscriptions.</li>
                  <li>Send transactional and product emails (invoices, feature updates, security alerts).</li>
                  <li>Provide customer support.</li>
                  <li>Analyze usage trends to improve our product (using anonymized/aggregated data where possible).</li>
                  <li>Comply with legal obligations.</li>
                </ul>
                <p>We do not sell your personal data to any third parties.</p>
              </div>
            </section>

            {/* 4 */}
            <section id="sharing" className="scroll-mt-32 space-y-4 pb-10 border-b border-dashed border-[#0A0A0B]/[0.12]">
              <div className="flex items-center gap-3.5">
                <div className="h-9 w-9 bg-[#F1F3F5] text-[#0D74CE] rounded-[11px] flex items-center justify-center shrink-0">
                  <Share2 className="h-4 w-4" />
                </div>
                <h2 className="soc-display text-[21px] sm:text-[23px] font-semibold text-[#0A0A0B] tracking-[-0.02em]">
                  4. Data Sharing
                </h2>
              </div>
              <div className="text-[#0A0A0B]/70 text-[15px] leading-[1.7] space-y-4">
                <p>We may share your data with trusted sub-processors who help us deliver the Service (e.g., cloud hosting, analytics, payment processing). All sub-processors are contractually bound to protect your data.</p>
                <p>We may disclose data if required by law, legal process, or to protect the rights and safety of {BRAND} and its users.</p>
              </div>
            </section>

            {/* 5 */}
            <section id="retention" className="scroll-mt-32 space-y-4 pb-10 border-b border-dashed border-[#0A0A0B]/[0.12]">
              <div className="flex items-center gap-3.5">
                <div className="h-9 w-9 bg-[#F1F3F5] text-[#0D74CE] rounded-[11px] flex items-center justify-center shrink-0">
                  <Database className="h-4 w-4" />
                </div>
                <h2 className="soc-display text-[21px] sm:text-[23px] font-semibold text-[#0A0A0B] tracking-[-0.02em]">
                  5. Data Retention
                </h2>
              </div>
              <div className="text-[#0A0A0B]/70 text-[15px] leading-[1.7] space-y-4">
                <p>We retain your account data for as long as your subscription is active and for up to 90 days after account closure. Backup copies may be retained for up to 12 months for disaster recovery purposes.</p>
                <p>Upon written request, we will delete your personal data within 30 days, unless retention is required by law.</p>
              </div>
            </section>

            {/* 6 */}
            <section id="rights" className="scroll-mt-32 space-y-4 pb-10 border-b border-dashed border-[#0A0A0B]/[0.12]">
              <div className="flex items-center gap-3.5">
                <div className="h-9 w-9 bg-[#F1F3F5] text-[#0D74CE] rounded-[11px] flex items-center justify-center shrink-0">
                  <UserCheck className="h-4 w-4" />
                </div>
                <h2 className="soc-display text-[21px] sm:text-[23px] font-semibold text-[#0A0A0B] tracking-[-0.02em]">
                  6. Your Rights
                </h2>
              </div>
              <div className="text-[#0A0A0B]/70 text-[15px] leading-[1.7] space-y-4">
                <p>Depending on your location, you may have the following rights regarding your personal data:</p>
                <ul className="list-disc pl-6 space-y-2">
                  <li><strong className="text-[#0A0A0B] font-semibold">Access:</strong> Request a copy of the personal data we hold about you.</li>
                  <li><strong className="text-[#0A0A0B] font-semibold">Correction:</strong> Request correction of inaccurate or incomplete data.</li>
                  <li><strong className="text-[#0A0A0B] font-semibold">Deletion:</strong> Request erasure of your personal data (&ldquo;right to be forgotten&rdquo;).</li>
                  <li><strong className="text-[#0A0A0B] font-semibold">Portability:</strong> Request your data in a structured, machine-readable format.</li>
                  <li><strong className="text-[#0A0A0B] font-semibold">Objection:</strong> Object to processing based on legitimate interests.</li>
                  <li><strong className="text-[#0A0A0B] font-semibold">Withdraw Consent:</strong> Opt out of marketing communications at any time.</li>
                </ul>
                <p>
                  To exercise any right, email us at:{' '}
                  <a href={`mailto:${SUPPORT_EMAIL}`} className="text-[#0A5EA8] font-medium hover:underline">
                    {SUPPORT_EMAIL}
                  </a>
                </p>
              </div>
            </section>

            {/* 7 */}
            <section id="security" className="scroll-mt-32 space-y-4 pb-10 border-b border-dashed border-[#0A0A0B]/[0.12]">
              <div className="flex items-center gap-3.5">
                <div className="h-9 w-9 bg-[#F1F3F5] text-[#0D74CE] rounded-[11px] flex items-center justify-center shrink-0">
                  <Lock className="h-4 w-4" />
                </div>
                <h2 className="soc-display text-[21px] sm:text-[23px] font-semibold text-[#0A0A0B] tracking-[-0.02em]">
                  7. Security
                </h2>
              </div>
              <div className="text-[#0A0A0B]/70 text-[15px] leading-[1.7] space-y-4">
                <p>We implement industry-standard security measures including TLS encryption in transit, AES-256 encryption at rest, access controls, and regular security audits. However, no system is 100% secure. In the event of a data breach, we will notify affected users within 72 hours as required by applicable law.</p>
              </div>
            </section>

            {/* 8 */}
            <section id="children" className="scroll-mt-32 space-y-4 pb-10 border-b border-dashed border-[#0A0A0B]/[0.12]">
              <div className="flex items-center gap-3.5">
                <div className="h-9 w-9 bg-[#F1F3F5] text-[#0D74CE] rounded-[11px] flex items-center justify-center shrink-0">
                  <Shield className="h-4 w-4" />
                </div>
                <h2 className="soc-display text-[21px] sm:text-[23px] font-semibold text-[#0A0A0B] tracking-[-0.02em]">
                  8. Children&apos;s Privacy
                </h2>
              </div>
              <div className="text-[#0A0A0B]/70 text-[15px] leading-[1.7] space-y-4">
                <p>The {BRAND} platform is intended for business users aged 18 and over. We do not knowingly collect personal information from children under 13. If we become aware of such collection, we will delete the data immediately.</p>
              </div>
            </section>

            {/* 9 */}
            <section id="contact" className="scroll-mt-32 space-y-4">
              <div className="flex items-center gap-3.5">
                <div className="h-9 w-9 bg-[#F1F3F5] text-[#0D74CE] rounded-[11px] flex items-center justify-center shrink-0">
                  <Mail className="h-4 w-4" />
                </div>
                <h2 className="soc-display text-[21px] sm:text-[23px] font-semibold text-[#0A0A0B] tracking-[-0.02em]">
                  9. Contact Us
                </h2>
              </div>
              <div className="text-[#0A0A0B]/70 text-[15px] leading-[1.7] space-y-4">
                <p>If you have any questions or concerns about this Privacy Policy, please contact our Privacy Team:</p>
                <p>
                  <strong className="text-[#0A0A0B] font-semibold">{BRAND}</strong><br />
                  Email:{' '}
                  <a href={`mailto:${SUPPORT_EMAIL}`} className="text-[#0A5EA8] font-medium hover:underline">
                    {SUPPORT_EMAIL}
                  </a>
                  <br />
                  Subject: Privacy Inquiry
                </p>
              </div>
            </section>

          </main>
        </div>
      </div>
    </div>
  );
}

