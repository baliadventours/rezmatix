import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import {
  Mail,
  MessageCircle,
  MapPin,
  Phone,
  Send,
  CheckCircle,
  Loader2,
  AlertCircle,
} from 'lucide-react';

export default function SaaSContact() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: '',
  });

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.message) {
      setError('Please fill in all required fields (Name, Email, and Message).');
      return;
    }

    setLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const response = await fetch('/api/contact', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          tenantId: 'global',
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          subject: formData.subject || 'General Rezmatix Inquiry',
          message: formData.message,
        }),
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess(
          'Thank you. Your message has been sent to support@rezmatix.com and our team will reply shortly.'
        );
        setFormData({
          name: '',
          email: '',
          phone: '',
          subject: '',
          message: '',
        });
      } else {
        throw new Error(data.error || 'Failed to submit form. Please try again.');
      }
    } catch (err: any) {
      console.error('Contact form error:', err);
      setError(
        err.message ||
          'There was an issue sending your message. Please try again or contact us directly via WhatsApp.'
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#06231D]">
      <Helmet>
        <title>Contact Us | Rezmatix - Tour &amp; Travel Booking Platform</title>
        <meta
          name="description"
          content="Get in touch with Rezmatix support. Connect with us via WhatsApp, phone, or submit our contact form for quick assistance."
        />
      </Helmet>

      {/* Deep Forest Hero */}
      <section className="rz-hero-dark pt-32 sm:pt-40 pb-24 sm:pb-28 px-6 text-white">
        <div className="max-w-3xl mx-auto text-center">
          <p className="text-[11.5px] font-mono font-semibold uppercase tracking-[0.14em] text-[#9AE600] mb-4">
            Operator Support &amp; Inquiries
          </p>
          <h1
            className="soc-display text-[38px] sm:text-[54px] lg:text-[60px] font-semibold tracking-[-0.032em] leading-[1.05] text-white"
            style={{ textWrap: 'balance' }}
          >
            Questions or onboarding?{' '}
            <span className="text-[#9AE600]">Get in touch.</span>
          </h1>
          <p className="text-[16.5px] sm:text-[18px] text-white/72 mt-5 max-w-2xl mx-auto leading-relaxed">
            Have a question about Rezmatix or migrating your existing storefront? Our engineering and onboarding team is ready to help.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="-mt-12 pb-20 sm:pb-24 px-6 relative z-10">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">
            {/* Contact Details */}
            <div className="lg:col-span-5 space-y-4 lg:pt-14">
              <div className="mb-2">
                <p className="soc-eyebrow mb-1.5">Direct Channels</p>
                <h2 className="soc-display text-[22px] font-semibold text-[#05231D] tracking-[-0.02em]">
                  Reach our team directly
                </h2>
              </div>

              {/* WhatsApp Card */}
              <a
                href="https://wa.me/6281246502939"
                target="_blank"
                rel="noopener noreferrer"
                className="bg-white rounded-[20px] border border-[#E3ECE8] flex items-start gap-4 p-5 sm:p-6 hover:border-[#126149] hover:shadow-[0_14px_34px_-18px_rgba(5,35,29,0.18)] transition-all group cursor-pointer"
              >
                <div className="w-11 h-11 rounded-[13px] bg-[#05231D] text-[#9AE600] flex items-center justify-center shrink-0">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#05231D] text-[15px] mb-0.5">
                    WhatsApp Support
                  </h3>
                  <p className="text-[14px] text-[#126149] font-mono font-semibold tabular-nums">
                    +62 812 4650 2939
                  </p>
                  <p className="text-[12.5px] text-[#50655F] mt-1.5">
                    Chat directly with a tour operations engineer.
                  </p>
                </div>
              </a>

              {/* Phone Card */}
              <a
                href="tel:+6281246502939"
                className="bg-white rounded-[20px] border border-[#E3ECE8] flex items-start gap-4 p-5 sm:p-6 hover:border-[#126149] hover:shadow-[0_14px_34px_-18px_rgba(5,35,29,0.18)] transition-all group cursor-pointer"
              >
                <div className="w-11 h-11 rounded-[13px] bg-[#E8F4EE] text-[#126149] flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#05231D] text-[15px] mb-0.5">Phone Line</h3>
                  <p className="text-[14px] text-[#05231D] font-mono font-medium tabular-nums">
                    +62 812 4650 2939
                  </p>
                  <p className="text-[12.5px] text-[#50655F] mt-1.5">
                    Available during business hours (GMT+8).
                  </p>
                </div>
              </a>

              {/* Email Card */}
              <a
                href="mailto:support@rezmatix.com"
                className="bg-white rounded-[20px] border border-[#E3ECE8] flex items-start gap-4 p-5 sm:p-6 hover:border-[#126149] hover:shadow-[0_14px_34px_-18px_rgba(5,35,29,0.18)] transition-all group cursor-pointer"
              >
                <div className="w-11 h-11 rounded-[13px] bg-[#E8F4EE] text-[#126149] flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#05231D] text-[15px] mb-0.5">Email Helpdesk</h3>
                  <p className="text-[14px] text-[#05231D] font-medium">support@rezmatix.com</p>
                  <p className="text-[12.5px] text-[#50655F] mt-1.5">
                    For onboarding assistance, migrations, and partnerships.
                  </p>
                </div>
              </a>

              {/* Address Card */}
              <div className="bg-[#F4F8F6] rounded-[20px] border border-[#E3ECE8] flex items-start gap-4 p-5 sm:p-6">
                <div className="w-11 h-11 rounded-[13px] bg-white text-[#05231D] border border-[#DCE7E2] flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#05231D] text-[15px] mb-0.5">Headquarters</h3>
                  <p className="text-[13.5px] text-[#50655F] leading-relaxed">
                    Krisna Loka Residence,
                    <br />
                    Denpasar — Bali, Indonesia
                  </p>
                </div>
              </div>
            </div>

            {/* Interactive Contact Form Card */}
            <div className="lg:col-span-7 bg-white rounded-[24px] border border-[#DCE7E2] shadow-[0_22px_54px_-22px_rgba(5,35,29,0.2)] p-7 sm:p-10">
              <h2 className="soc-display text-[24px] font-semibold text-[#05231D] tracking-[-0.02em] mb-1.5">
                Send a message
              </h2>
              <p className="text-[#50655F] text-[14px] mb-7">
                Inquiries route directly to our engineering and operator support desk.
              </p>

              <div className="border-t border-[#E3ECE8] mb-7" />

              <form onSubmit={handleSubmit} className="space-y-5">
                {error && (
                  <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-[14px] text-[13px] flex items-start gap-3">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                    <div>{error}</div>
                  </div>
                )}

                {success && (
                  <div className="p-4 bg-[#EEF9D6] border border-[#9AE600] text-[#05231D] rounded-[14px] text-[13px] flex items-start gap-3">
                    <CheckCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#126149]" />
                    <div className="font-medium leading-relaxed">{success}</div>
                  </div>
                )}

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-medium text-[#50655F] block">
                      Your Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="name"
                      required
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="Jane Doe"
                      className="w-full px-4 py-3 rounded-[12px] bg-[#F4F8F6] border border-[#DCE7E2] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#126149]/20 focus:border-[#126149] text-[14px] text-[#05231D] placeholder:text-[#50655F]/55 transition"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-medium text-[#50655F] block">
                      Email Address <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="email"
                      name="email"
                      required
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="jane@company.com"
                      className="w-full px-4 py-3 rounded-[12px] bg-[#F4F8F6] border border-[#DCE7E2] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#126149]/20 focus:border-[#126149] text-[14px] text-[#05231D] placeholder:text-[#50655F]/55 transition"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-medium text-[#50655F] block">
                      Phone / WhatsApp
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="+62..."
                      className="w-full px-4 py-3 rounded-[12px] bg-[#F4F8F6] border border-[#DCE7E2] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#126149]/20 focus:border-[#126149] text-[14px] text-[#05231D] placeholder:text-[#50655F]/55 transition"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-medium text-[#50655F] block">Subject</label>
                    <input
                      type="text"
                      name="subject"
                      value={formData.subject}
                      onChange={handleChange}
                      placeholder="How can we help?"
                      className="w-full px-4 py-3 rounded-[12px] bg-[#F4F8F6] border border-[#DCE7E2] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#126149]/20 focus:border-[#126149] text-[14px] text-[#05231D] placeholder:text-[#50655F]/55 transition"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[12px] font-medium text-[#50655F] block">
                    Message <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    name="message"
                    required
                    rows={5}
                    value={formData.message}
                    onChange={handleChange}
                    placeholder="Tell us about your tour operations or how we can help..."
                    className="w-full px-4 py-3 rounded-[12px] bg-[#F4F8F6] border border-[#DCE7E2] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#126149]/20 focus:border-[#126149] text-[14px] text-[#05231D] placeholder:text-[#50655F]/55 transition"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="rz-btn-lime w-full py-3.5 text-[14.5px] justify-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {loading ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Sending Message...</span>
                    </>
                  ) : (
                    <>
                      <Send className="w-4 h-4" />
                      <span>Send Message</span>
                    </>
                  )}
                </button>
              </form>
            </div>
          </div>
        </div>
      </section>
    </div>
  );
}
