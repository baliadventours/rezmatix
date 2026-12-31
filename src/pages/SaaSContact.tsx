import React, { useState } from 'react';
import { Helmet } from 'react-helmet-async';
import { Mail, MessageCircle, MapPin, Phone, Send, CheckCircle, Loader2, AlertCircle } from 'lucide-react';

export default function SaaSContact() {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    phone: '',
    subject: '',
    message: ''
  });

  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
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
          tenantId: 'global', // Sending to general settings support email
          name: formData.name,
          email: formData.email,
          phone: formData.phone,
          subject: formData.subject || 'General Tripbone Inquiry',
          message: formData.message
        })
      });

      const data = await response.json();

      if (response.ok) {
        setSuccess('Thank you. Your message has been sent to support@tripbone.com and our team will reply shortly.');
        setFormData({
          name: '',
          email: '',
          phone: '',
          subject: '',
          message: ''
        });
      } else {
        throw new Error(data.error || 'Failed to submit form. Please try again.');
      }
    } catch (err: any) {
      console.error('Contact form error:', err);
      setError(err.message || 'There was an issue sending your message. Please try again or contact us directly via WhatsApp.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#FFFFFF] text-[#0A0A0B]">
      <Helmet>
        <title>Contact Us | Tripbone - Tour &amp; Travel Booking Platform</title>
        <meta name="description" content="Get in touch with Tripbone support. Connect with us via WhatsApp, phone, or submit our contact form for quick assistance." />
      </Helmet>

      {/* Atmospheric Editorial Hero */}
      <section className="soc-sky-soft pt-28 sm:pt-36 pb-16 sm:pb-20 px-6">
        <div className="max-w-3xl mx-auto text-center">
          <p className="soc-eyebrow mb-4">Operator Support &amp; Inquiries</p>
          <h1
            className="soc-display text-[38px] sm:text-[54px] lg:text-[62px] font-semibold tracking-[-0.03em] leading-[1.05] text-[#0A0A0B]"
            style={{ textWrap: 'balance' }}
          >
            <span className="text-[#0A0A0B]/46">Questions or onboarding?</span>{' '}
            Get in touch.
          </h1>
          <p className="text-[17px] sm:text-[18px] text-[#0A0A0B]/65 mt-5 max-w-2xl mx-auto leading-relaxed">
            Have a question about Tripbone or configuring your storefront? Our engineering and onboarding team is ready to help.
          </p>
        </div>
      </section>

      {/* Main Content */}
      <section className="py-16 sm:py-24 px-6">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-start">

            {/* Contact Details */}
            <div className="lg:col-span-5 space-y-4">
              <div className="mb-2">
                <p className="soc-eyebrow mb-1.5">Direct Channels</p>
                <h2 className="soc-display text-[22px] font-semibold text-[#0A0A0B] tracking-[-0.02em]">
                  Reach our team directly
                </h2>
              </div>

              {/* WhatsApp Card */}
              <a
                href="https://wa.me/6281246502939"
                target="_blank"
                rel="noopener noreferrer"
                className="soc-card-flat flex items-start gap-4 p-5 sm:p-6 hover:border-[#0D74CE]/35 hover:shadow-[0_12px_32px_-16px_rgba(11,11,10,0.12)] transition-all group cursor-pointer"
              >
                <div className="w-11 h-11 rounded-[13px] bg-[#F1F3F5] text-[#0D74CE] flex items-center justify-center shrink-0">
                  <MessageCircle className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#0A0A0B] text-[15px] mb-0.5">WhatsApp Support</h3>
                  <p className="text-[14px] text-[#0A5EA8] font-mono font-medium tabular-nums">+62 812 4650 2939</p>
                  <p className="text-[12.5px] text-[#0A0A0B]/55 mt-1.5">Chat directly with a tour operations engineer.</p>
                </div>
              </a>

              {/* Phone Card */}
              <a
                href="tel:+6281246502939"
                className="soc-card-flat flex items-start gap-4 p-5 sm:p-6 hover:border-[#0D74CE]/35 hover:shadow-[0_12px_32px_-16px_rgba(11,11,10,0.12)] transition-all group cursor-pointer"
              >
                <div className="w-11 h-11 rounded-[13px] bg-[#F1F3F5] text-[#0A0A0B] flex items-center justify-center shrink-0">
                  <Phone className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#0A0A0B] text-[15px] mb-0.5">Phone Line</h3>
                  <p className="text-[14px] text-[#0A0A0B] font-mono font-medium tabular-nums">+62 812 4650 2939</p>
                  <p className="text-[12.5px] text-[#0A0A0B]/55 mt-1.5">Available during business hours (GMT+8).</p>
                </div>
              </a>

              {/* Email Card */}
              <a
                href="mailto:support@tripbone.com"
                className="soc-card-flat flex items-start gap-4 p-5 sm:p-6 hover:border-[#0D74CE]/35 hover:shadow-[0_12px_32px_-16px_rgba(11,11,10,0.12)] transition-all group cursor-pointer"
              >
                <div className="w-11 h-11 rounded-[13px] bg-[#F1F3F5] text-[#0D74CE] flex items-center justify-center shrink-0">
                  <Mail className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#0A0A0B] text-[15px] mb-0.5">Email Helpdesk</h3>
                  <p className="text-[14px] text-[#0A0A0B] font-medium">support@tripbone.com</p>
                  <p className="text-[12.5px] text-[#0A0A0B]/55 mt-1.5">For onboarding assistance, migrations, and partnerships.</p>
                </div>
              </a>

              {/* Address Card */}
              <div className="soc-card-flat flex items-start gap-4 p-5 sm:p-6">
                <div className="w-11 h-11 rounded-[13px] bg-[#F1F3F5] text-[#0A0A0B] flex items-center justify-center shrink-0">
                  <MapPin className="w-5 h-5" />
                </div>
                <div>
                  <h3 className="font-semibold text-[#0A0A0B] text-[15px] mb-0.5">Headquarters</h3>
                  <p className="text-[13.5px] text-[#0A0A0B]/65 leading-relaxed">
                    Krisna Loka Residence,<br />Denpasar — Bali, Indonesia
                  </p>
                </div>
              </div>
            </div>

            {/* Interactive Contact Form Card */}
            <div className="lg:col-span-7 soc-card p-7 sm:p-10">
              <h2 className="soc-display text-[24px] font-semibold text-[#0A0A0B] tracking-[-0.02em] mb-1.5">
                Send a message
              </h2>
              <p className="text-[#0A0A0B]/60 text-[14px] mb-7">
                Inquiries route directly to our engineering and operator support desk.
              </p>

              <div className="soc-rule mb-7" />

              <form onSubmit={handleSubmit} className="space-y-5">

                {/* Alert Banners */}
                {error && (
                  <div className="p-4 bg-rose-50 border border-rose-200 text-rose-800 rounded-[14px] text-[13px] flex items-start gap-3">
                    <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                    <div>{error}</div>
                  </div>
                )}

                {success && (
                  <div className="p-4 bg-[#F1F3F5] border border-[#0D74CE]/25 text-[#0A0A0B] rounded-[14px] text-[13px] flex items-start gap-3">
                    <CheckCircle className="w-4 h-4 shrink-0 mt-0.5 text-[#0D74CE]" />
                    <div className="font-medium leading-relaxed">{success}</div>
                  </div>
                )}

                {/* Form Fields */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-medium text-[#0A0A0B]/65 block">
                      Your Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="text"
                      name="name"
                      required
                      value={formData.name}
                      onChange={handleChange}
                      placeholder="Jane Doe"
                      className="w-full px-4 py-3 rounded-[14px] bg-[#FFFFFF] border border-[#0A0A0B]/[0.08] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D74CE]/20 focus:border-[#0D74CE] text-[14px] text-[#0A0A0B] placeholder:text-[#0A0A0B]/35 transition"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-medium text-[#0A0A0B]/65 block">
                      Email Address <span className="text-rose-500">*</span>
                    </label>
                    <input
                      type="email"
                      name="email"
                      required
                      value={formData.email}
                      onChange={handleChange}
                      placeholder="jane@company.com"
                      className="w-full px-4 py-3 rounded-[14px] bg-[#FFFFFF] border border-[#0A0A0B]/[0.08] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D74CE]/20 focus:border-[#0D74CE] text-[14px] text-[#0A0A0B] placeholder:text-[#0A0A0B]/35 transition"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-medium text-[#0A0A0B]/65 block">
                      Phone / WhatsApp
                    </label>
                    <input
                      type="tel"
                      name="phone"
                      value={formData.phone}
                      onChange={handleChange}
                      placeholder="+62..."
                      className="w-full px-4 py-3 rounded-[14px] bg-[#FFFFFF] border border-[#0A0A0B]/[0.08] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D74CE]/20 focus:border-[#0D74CE] text-[14px] text-[#0A0A0B] placeholder:text-[#0A0A0B]/35 transition"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-[12px] font-medium text-[#0A0A0B]/65 block">
                      Subject
                    </label>
                    <input
                      type="text"
                      name="subject"
                      value={formData.subject}
                      onChange={handleChange}
                      placeholder="How can we help?"
                      className="w-full px-4 py-3 rounded-[14px] bg-[#FFFFFF] border border-[#0A0A0B]/[0.08] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D74CE]/20 focus:border-[#0D74CE] text-[14px] text-[#0A0A0B] placeholder:text-[#0A0A0B]/35 transition"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-[12px] font-medium text-[#0A0A0B]/65 block">
                    Message <span className="text-rose-500">*</span>
                  </label>
                  <textarea
                    name="message"
                    required
                    rows={5}
                    value={formData.message}
                    onChange={handleChange}
                    placeholder="Tell us about your tour operations or how we can help..."
                    className="w-full px-4 py-3 rounded-[14px] bg-[#FFFFFF] border border-[#0A0A0B]/[0.08] focus:bg-white focus:outline-none focus:ring-2 focus:ring-[#0D74CE]/20 focus:border-[#0D74CE] text-[14px] text-[#0A0A0B] placeholder:text-[#0A0A0B]/35 transition"
                  />
                </div>

                {/* Submit Button */}
                <button
                  type="submit"
                  disabled={loading}
                  className="soc-capsule-brand w-full py-3.5 text-[14px] justify-center cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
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

