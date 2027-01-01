import React from 'react';
import { Link } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import { useSettings } from '../lib/SettingsContext';
import { Compass, Target, ShieldCheck, Heart, Star, ArrowRight, ArrowUpRight } from 'lucide-react';
import { motion } from 'motion/react';

export default function SaaSAbout() {
  const { settings } = useSettings();
  const siteName = settings?.siteName || 'Rezmatix';

  const containerVariants = {
    hidden: { opacity: 0 },
    visible: {
      opacity: 1,
      transition: { staggerChildren: 0.08 },
    },
  } as const;

  const itemVariants = {
    hidden: { opacity: 0, y: 20 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { type: 'spring', stiffness: 90, damping: 16 },
    },
  } as const;

  return (
    <div className="bg-[#FFFFFF] text-[#06231D]">
      <Helmet>
        <title>{`Our Story & Vision | ${siteName}`}</title>
        <meta
          name="description"
          content="Discover the story behind Rezmatix: a tour booking platform built by travel industry veterans for operators demanding direct ownership."
        />
      </Helmet>

      {/* Deep Forest Hero */}
      <section className="rz-hero-dark pt-32 sm:pt-40 pb-20 sm:pb-24 px-6 text-white">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-[11.5px] font-mono font-semibold uppercase tracking-[0.14em] text-[#9AE600] mb-4">
            By Operators, For Operators
          </p>

          <h1
            className="soc-display text-[38px] sm:text-[54px] lg:text-[62px] font-semibold tracking-[-0.032em] leading-[1.05] text-white"
            style={{ textWrap: 'balance' }}
          >
            Crafting the backbone of{' '}
            <span className="text-[#9AE600]">modern tourism.</span>
          </h1>

          <p className="mt-6 text-[16.5px] sm:text-[18.5px] text-white/72 max-w-2xl mx-auto leading-relaxed">
            We got tired of clunky plugins, fragmented spreadsheets, and high commissions. So we built the operating system we needed to run our own tour company.
          </p>
        </div>
      </section>

      {/* The Story Section */}
      <section className="bg-[#FFFFFF] py-20 sm:py-24">
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-14 items-center">
            <div className="lg:col-span-7 space-y-6">
              <div>
                <p className="soc-eyebrow mb-3">Our Origin</p>
                <h2
                  className="soc-display text-[30px] sm:text-[40px] font-semibold text-[#05231D] tracking-[-0.03em] leading-[1.1]"
                  style={{ textWrap: 'balance' }}
                >
                  Why we built Rezmatix.
                </h2>
              </div>

              <div className="space-y-5 text-[#50655F] text-[16px] leading-[1.7]">
                <p>
                  Before writing a single line of code,{' '}
                  <strong className="font-semibold text-[#05231D]">we ran tours in Bali</strong>. We guided travelers through rice terraces, climbed active volcanoes before sunrise, and coordinated island expeditions. Behind every itinerary was a quiet operational tangle.
                </p>
                <p>
                  Our weeks were consumed by fragile website plugins, scattered spreadsheets, double-booking emergencies, and endless manual WhatsApp threads with drivers. Meanwhile, centralized marketplaces demanded up to{' '}
                  <strong className="font-semibold text-[#05231D] tabular-nums">
                    25% of revenue
                  </strong>{' '}
                  per booking.
                </p>
                <p>
                  Existing booking software felt dated and disconnected from field realities. So we engineered{' '}
                  <strong className="font-semibold text-[#05231D]">Rezmatix</strong> to act as a reliable digital backbone — quietly powering your storefront, domain, and guest relationships under your own brand.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2">
                <div className="bg-[#F4F8F6] rounded-[18px] border border-[#E3ECE8] flex items-center gap-3.5 px-5 py-4">
                  <div className="w-10 h-10 rounded-[12px] bg-[#05231D] text-[#9AE600] flex items-center justify-center shrink-0">
                    <Star className="w-5 h-5 fill-[#9AE600]" />
                  </div>
                  <div>
                    <div className="text-[14px] font-semibold text-[#05231D] leading-tight">
                      Tour Operator Veterans
                    </div>
                    <div className="text-[12px] text-[#50655F] mt-0.5">
                      Built from field experience
                    </div>
                  </div>
                </div>
                <div className="bg-[#F4F8F6] rounded-[18px] border border-[#E3ECE8] flex items-center gap-3.5 px-5 py-4">
                  <div className="w-10 h-10 rounded-[12px] bg-[#E8F4EE] text-[#126149] flex items-center justify-center shrink-0">
                    <ShieldCheck className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="text-[14px] font-semibold text-[#05231D] leading-tight">
                      Zero Commission Policy
                    </div>
                    <div className="text-[12px] text-[#50655F] mt-0.5">
                      Keep 100% of direct bookings
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* Founder Note */}
            <div className="lg:col-span-5">
              <div className="bg-[#05231D] p-8 sm:p-10 rounded-[24px] text-white shadow-[0_24px_60px_-24px_rgba(5,35,29,0.4)]">
                <p className="text-[11.5px] font-mono font-semibold uppercase tracking-[0.14em] text-[#9AE600] mb-6 pb-4 border-b border-dashed border-white/15">
                  Founder&apos;s Note
                </p>

                <blockquote className="text-[16px] sm:text-[18px] text-white/88 leading-[1.65] mb-8">
                  &ldquo;We didn&apos;t set out to build a generic software tool. We built a platform that respects how tours actually run on the ground — when guides are in the field and bookings arrive around the clock.&rdquo;
                </blockquote>

                <div className="flex items-center gap-4">
                  <div className="w-11 h-11 rounded-full bg-[#9AE600]/15 border border-[#9AE600]/35 flex items-center justify-center font-semibold text-[#9AE600] text-[14px]">
                    BA
                  </div>
                  <div>
                    <div className="font-semibold text-white text-[14px]">Bali Tour Operators</div>
                    <div className="text-[12px] text-white/60">Creators of Rezmatix</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Vision & Mission Section */}
      <section className="bg-[#F4F8F6] py-20 sm:py-24 border-y border-[#E3ECE8]">
        <div className="max-w-6xl mx-auto px-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6 sm:gap-8">
            <div className="bg-white rounded-[24px] border border-[#DCE7E2] p-8 sm:p-10">
              <div className="w-12 h-12 rounded-[14px] bg-[#05231D] text-[#9AE600] flex items-center justify-center mb-6">
                <Compass className="w-6 h-6" />
              </div>
              <h3 className="soc-display text-[22px] sm:text-[24px] font-semibold text-[#05231D] tracking-[-0.02em] mb-3">
                Our Vision
              </h3>
              <p className="text-[#50655F] text-[15px] leading-[1.7]">
                Independent, accessible travel infrastructure where local operators everywhere own their digital storefront, customer relationships, and margins under their own brand.
              </p>
            </div>

            <div className="bg-white rounded-[24px] border border-[#DCE7E2] p-8 sm:p-10">
              <div className="w-12 h-12 rounded-[14px] bg-[#E8F4EE] text-[#126149] flex items-center justify-center mb-6">
                <Target className="w-6 h-6" />
              </div>
              <h3 className="soc-display text-[22px] sm:text-[24px] font-semibold text-[#05231D] tracking-[-0.02em] mb-3">
                Our Mission
              </h3>
              <p className="text-[#50655F] text-[15px] leading-[1.7]">
                Simplify scheduling, guide dispatch, multi-currency payments, and localization into one cohesive mobile-first console so operators can focus on hospitality.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Philosophy Grid */}
      <section className="bg-[#FFFFFF] py-20 sm:py-24">
        <div className="max-w-6xl mx-auto px-6">
          <div className="text-center max-w-2xl mx-auto mb-14">
            <p className="soc-eyebrow mb-3">Philosophy</p>
            <h2
              className="soc-display text-[32px] sm:text-[44px] font-semibold text-[#05231D] tracking-[-0.03em] leading-[1.08]"
              style={{ textWrap: 'balance' }}
            >
              The principles behind Rezmatix.
            </h2>
            <p className="mt-4 text-[16px] text-[#50655F]">
              Independent infrastructure designed for direct operator ownership.
            </p>
          </div>

          <motion.div
            variants={containerVariants}
            initial="hidden"
            whileInView="visible"
            viewport={{ once: true, margin: '-80px' }}
            className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5 sm:gap-6"
          >
            {[
              {
                num: '01',
                title: 'Absolute Autonomy',
                desc: 'Travelers book directly on your custom domain. You own the relationship, analytics, and customer record.',
              },
              {
                num: '02',
                title: 'Mobile-First Operations',
                desc: 'Tourism happens outdoors. Guides can inspect manifests, verify tickets, and update pickups from any phone.',
              },
              {
                num: '03',
                title: 'AI-Assisted Workflows',
                desc: 'Practical automation for translating inquiries, drafting itineraries, and answering traveler questions around the clock.',
              },
              {
                num: '04',
                title: 'Direct Local Settlements',
                desc: 'Accept international cards and regional wallets while settling funds straight into your business bank account.',
              },
              {
                num: '05',
                title: 'Real Operator Support',
                desc: 'Direct access to engineers and former tour managers who understand real-time departure logistics.',
              },
              {
                num: '06',
                title: 'Flat-Rate Software Pricing',
                desc: 'Predictable monthly plans instead of a percentage penalty as your booking volume grows.',
              },
            ].map((item) => (
              <motion.div
                key={item.num}
                variants={itemVariants}
                className="bg-[#F4F8F6] rounded-[20px] border border-[#E3ECE8] p-7 sm:p-8 flex flex-col justify-between"
              >
                <div>
                  <span className="font-mono text-[13px] font-semibold text-[#126149] tabular-nums block mb-4">
                    {item.num}
                  </span>
                  <h4 className="soc-display text-[19px] font-semibold text-[#05231D] tracking-[-0.02em] mb-2.5">
                    {item.title}
                  </h4>
                  <p className="text-[#50655F] text-[14px] leading-[1.65]">{item.desc}</p>
                </div>
              </motion.div>
            ))}
          </motion.div>
        </div>
      </section>

      {/* Golden Rule */}
      <section className="bg-[#F4F8F6] py-16 sm:py-20 border-t border-[#E3ECE8]">
        <div className="max-w-5xl mx-auto px-6">
          <div className="bg-[#05231D] text-white rounded-[28px] px-8 py-12 sm:px-14 sm:py-16 text-center shadow-[0_24px_60px_-24px_rgba(5,35,29,0.4)]">
            <div className="w-12 h-12 rounded-[14px] bg-[#9AE600]/15 border border-[#9AE600]/30 text-[#9AE600] flex items-center justify-center mx-auto mb-6">
              <Heart className="w-6 h-6" />
            </div>
            <p className="text-[11.5px] font-mono font-semibold uppercase tracking-[0.14em] text-[#9AE600] mb-3">
              Our Golden Rule
            </p>
            <p
              className="soc-display text-[20px] sm:text-[26px] font-medium text-white/95 leading-[1.4] max-w-3xl mx-auto"
              style={{ textWrap: 'balance' }}
            >
              &ldquo;If a software feature isn&apos;t useful to a tour operator guiding a group in the field with limited signal, it doesn&apos;t belong in Rezmatix.&rdquo;
            </p>
          </div>
        </div>
      </section>

      {/* Deep Forest Closing CTA */}
      <section className="rz-hero-dark py-20 sm:py-24 px-6 text-white border-t border-white/10">
        <div className="max-w-3xl mx-auto text-center">
          <p className="text-[11.5px] font-mono font-semibold uppercase tracking-[0.14em] text-[#9AE600] mb-4">
            Built for Direct Bookings
          </p>
          <h2
            className="soc-display text-[32px] sm:text-[44px] font-semibold tracking-[-0.03em] leading-[1.08] text-white"
            style={{ textWrap: 'balance' }}
          >
            Ready to own <span className="text-[#9AE600]">your tour business?</span>
          </h2>
          <p className="mt-4 text-[16px] sm:text-[18px] text-white/72 max-w-xl mx-auto leading-relaxed">
            Launch your direct storefront with zero booking commissions and field-tested operations.
          </p>
          <div className="mt-9 flex flex-wrap items-center justify-center gap-3.5">
            <Link to="/signup" className="rz-btn-lime px-7 py-3.5 text-[14.5px]">
              Start Free Trial
              <ArrowUpRight className="w-4 h-4" />
            </Link>
            <Link to="/contact" className="rz-btn-outline-dark px-7 py-3.5 text-[14.5px]">
              Talk to Our Team <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
