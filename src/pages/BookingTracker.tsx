import React, { useState, useEffect } from 'react';
import { useSearchParams, Link } from 'react-router-dom';
import { db } from '../lib/firebase';
import { doc, getDoc, collection, query, where, getDocs } from '@/src/lib/firebase';
import { Booking } from '../types';
import { motion, AnimatePresence } from 'motion/react';
import * as Icons from 'lucide-react';
import { formatPrice } from '../lib/utils';
import { useSettings } from '../lib/SettingsContext';
import { detectBackendMode, v1Api } from '../api';

export default function BookingTracker() {
  const { settings } = useSettings();
  const [searchParams] = useSearchParams();
  const [bookingId, setBookingId] = useState(searchParams.get('id') || '');
  const [email, setEmail] = useState('');
  const [booking, setBooking] = useState<Booking | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSearch = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!bookingId || !email) {
      setError('Please provide both Booking Reference and Email');
      return;
    }

    setLoading(true);
    setError(null);
    setBooking(null);

    try {
      const normalizedEmail = email.trim().toLowerCase();
      let cleanId = bookingId.trim();
      if (cleanId.startsWith('#')) {
        cleanId = cleanId.substring(1).trim();
      }

      const backendMode = await detectBackendMode();
      if (backendMode === 'mysql') {
        try {
          const tracked = await v1Api.bookings.track(cleanId, normalizedEmail);
          if (tracked) {
            setBooking({
              ...tracked,
              date: tracked.serviceDate || tracked.date,
              totalPrice: Number(tracked.totalAmount ?? tracked.totalPrice ?? 0),
              customerData: {
                fullName: tracked.customerName,
                email: tracked.customerEmail,
                phone: tracked.customerPhone,
              },
              participants: {
                adults: tracked.adultsCount ?? 1,
                children: tracked.childrenCount ?? 0,
              },
            } as unknown as Booking);
            return;
          }
        } catch {
          setError('No booking found matching this reference and email address.');
          return;
        }
      }

      // 1. First attempt: call secure server tracking endpoint (handles both full IDs & 8-char short references)
      try {
        const res = await fetch('/api/track-booking', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ bookingId: cleanId, email: normalizedEmail })
        });
        const json = await res.json();
        if (res.ok && json.success && json.booking) {
          setBooking(json.booking);
          return;
        }
      } catch (apiErr) {
        console.warn('[Booking Tracker API Notice]', apiErr);
      }

      // 2. Fallback: direct doc get (for confirmed/direct docs)
      try {
        const docRef = doc(db, 'bookings', cleanId);
        const docSnap = await getDoc(docRef);

        if (docSnap.exists()) {
          const data = docSnap.data() as Booking;
          const bEmail = (data.customerData?.email || (data as any).customerDetails?.email || (data as any).email || "").toLowerCase();
          if (bEmail === normalizedEmail) {
            setBooking({ id: docSnap.id, ...data });
            return;
          }
        }
      } catch (docErr) {
        console.warn('[Booking Tracker Direct Get Notice]', docErr);
      }

      setError('No booking found matching this reference and email address.');
    } catch (err: any) {
      console.error(err);
      setError('An error occurred while fetching the booking. Please check your details and try again.');
    } finally {
      setLoading(false);
    }
  };

  // Auto-search if ID is in URL (we still need email though)
  useEffect(() => {
    if (searchParams.get('id')) {
      setBookingId(searchParams.get('id') || '');
    }
  }, [searchParams]);

  return (
    <div className="min-h-screen bg-slate-50/60 pt-28 pb-20 font-sans">
      <div className="max-w-4xl mx-auto px-6">
        <div className="text-center mb-10">
          <h1 className="text-3xl md:text-4xl font-bold text-slate-900 mb-2.5 tracking-tight">
            Track Your Booking
          </h1>
          <p className="text-slate-600 text-base">Check your reservation status using your booking reference and email</p>
        </div>

        {/* Search Box */}
        <motion.div 
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="bg-white rounded-2xl p-7 md:p-10 shadow-sm mb-10 max-w-2xl mx-auto border border-slate-200/80"
        >
          <form onSubmit={handleSearch} className="space-y-5">
            <div className="grid md:grid-cols-2 gap-5">
              <div className="space-y-1.5">
                <label htmlFor="tracker-booking-ref" className="text-xs font-semibold text-slate-700 block">Booking Reference</label>
                <div className="relative">
                  <Icons.Hash className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input 
                    id="tracker-booking-ref"
                    type="text"
                    value={bookingId}
                    onChange={(e) => setBookingId(e.target.value)}
                    placeholder="e.g. ABC123XYZ"
                    className="w-full h-12 bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 text-sm font-medium text-slate-900 transition-all focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15 outline-none"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label htmlFor="tracker-email" className="text-xs font-semibold text-slate-700 block">Email Address</label>
                <div className="relative">
                  <Icons.Mail className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input 
                    id="tracker-email"
                    type="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="your@email.com"
                    className="w-full h-12 bg-slate-50 border border-slate-200 rounded-xl pl-10 pr-4 text-sm font-medium text-slate-900 transition-all focus:border-primary focus:bg-white focus:ring-2 focus:ring-primary/15 outline-none"
                  />
                </div>
              </div>
            </div>

            <button 
              type="submit"
              disabled={loading}
              className="w-full h-12 bg-primary text-white rounded-xl flex items-center justify-center gap-2 font-semibold text-sm hover:brightness-95 transition-all disabled:opacity-50 cursor-pointer"
            >
              {loading ? (
                <div className="h-5 w-5 border-2 border-white border-t-transparent rounded-full animate-spin" />
              ) : (
                <>Track Booking <Icons.ArrowRight className="h-4 w-4" /></>
              )}
            </button>

            <AnimatePresence>
              {error && (
                <motion.div 
                  initial={{ opacity: 0, height: 0 }}
                  animate={{ opacity: 1, height: 'auto' }}
                  exit={{ opacity: 0, height: 0 }}
                  className="p-3.5 bg-red-50 border border-red-200 text-red-700 rounded-xl text-xs font-semibold flex items-center gap-2.5"
                >
                  <Icons.AlertCircle className="h-4 w-4 shrink-0" />
                  <span>{error}</span>
                </motion.div>
              )}
            </AnimatePresence>
          </form>
        </motion.div>

        {/* Results Area */}
        <AnimatePresence>
          {booking && (
            <motion.div 
              initial={{ opacity: 0, y: 12 }}
              animate={{ opacity: 1, y: 0 }}
              className="max-w-3xl mx-auto"
            >
              <div className="bg-white rounded-2xl shadow-sm overflow-hidden border border-slate-200/80">
                {/* Status Bar */}
                <div className={`px-6 py-3.5 text-center border-b ${
                  booking.status === 'confirmed' ? 'bg-emerald-50 text-emerald-800 border-emerald-100' : 
                  booking.status === 'pending' ? 'bg-amber-50 text-amber-800 border-amber-100' : 
                  booking.status === 'review_required' ? 'bg-sky-50 text-sky-800 border-sky-100' : 'bg-slate-100 text-slate-700 border-slate-200'
                }`}>
                  <div className="flex items-center justify-center gap-2">
                    {booking.status === 'confirmed' && <Icons.CheckCircle className="h-4 w-4 text-emerald-600" />}
                    {booking.status === 'pending' && <Icons.Clock className="h-4 w-4 text-amber-600" />}
                    <span className="text-xs font-semibold uppercase tracking-[0.14em]">Status: {booking.status.replace('_', ' ')}</span>
                  </div>
                </div>

                <div className="p-7 md:p-10">
                   <div className="flex flex-col md:flex-row justify-between gap-6 mb-8">
                      <div>
                        <h2 className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight leading-snug mb-2">{booking.tourTitle}</h2>
                        <span className="inline-block px-3 py-1 bg-slate-100 text-slate-700 font-medium text-xs rounded-lg">{booking.packageName}</span>
                      </div>
                      <div className="md:text-right shrink-0">
                         <span className="text-xs font-medium text-slate-500 block mb-0.5">Total Payment</span>
                         <span className="text-2xl md:text-3xl font-bold text-slate-900 tracking-tight tabular-nums">{formatPrice(booking.totalAmount)}</span>
                      </div>
                   </div>

                   <div className="grid grid-cols-2 md:grid-cols-4 gap-5 mb-8 p-6 bg-slate-50/70 rounded-2xl border border-slate-200/80">
                      <div className="space-y-1">
                        <span className="text-xs font-medium text-slate-500 block">Date</span>
                        <span className="text-sm font-bold text-slate-900 tabular-nums">{booking.date}</span>
                      </div>
                      <div className="space-y-1 md:border-l md:border-slate-200 md:pl-5">
                        <span className="text-xs font-medium text-slate-500 block">Time</span>
                        <span className="text-sm font-bold text-slate-900 tabular-nums">{booking.time || 'TBA'}</span>
                      </div>
                      <div className="space-y-1 md:border-l md:border-slate-200 md:pl-5">
                        <span className="text-xs font-medium text-slate-500 block">Adults</span>
                        <span className="text-sm font-bold text-slate-900 tabular-nums">{(booking.participants?.adults || 0)}</span>
                      </div>
                      <div className="space-y-1 md:border-l md:border-slate-200 md:pl-5">
                        <span className="text-xs font-medium text-slate-500 block">Children</span>
                        <span className="text-sm font-bold text-slate-900 tabular-nums">{(booking.participants?.children || 0)}</span>
                      </div>
                   </div>

                   <div className="space-y-4">
                      {booking.status === 'confirmed' ? (
                        <Link 
                          to={`/booking-success/${booking.id}`}
                          className="w-full h-12 bg-primary text-white rounded-xl flex items-center justify-center gap-2 font-semibold text-sm hover:brightness-95 transition-all cursor-pointer"
                        >
                          View Official Voucher <Icons.Ticket className="h-4 w-4" />
                        </Link>
                      ) : (
                        <div className="p-5 bg-amber-50/70 rounded-xl border border-amber-200/80">
                          <p className="text-xs font-medium text-amber-900 leading-relaxed text-center">
                            Your booking is currently processing. Please check your email for payment instructions; once verified, your voucher will appear here automatically.
                          </p>
                        </div>
                      )}
                      
                      <div className="text-center pt-6 border-t border-slate-100">
                        <p className="text-slate-500 font-medium text-xs mb-3.5">Need help with this reservation?</p>
                        <div className="flex flex-wrap justify-center gap-3">
                           <a href={`mailto:${settings?.supportEmail || 'info@gorillaatvadventure.com'}`} className="h-10 px-5 bg-white border border-slate-200 text-slate-800 rounded-xl inline-flex items-center gap-2 text-xs font-semibold hover:border-slate-400 transition-colors">
                             <Icons.Mail className="h-3.5 w-3.5" /> Email Us
                           </a>
                           <Link to="/contact" className="h-10 px-5 bg-white border border-slate-200 text-slate-800 rounded-xl inline-flex items-center gap-2 text-xs font-semibold hover:border-slate-400 transition-colors">
                             <Icons.MessageCircle className="h-3.5 w-3.5" /> Contact Support
                           </Link>
                        </div>
                      </div>
                   </div>
                </div>
              </div>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
    </div>
  );
}
