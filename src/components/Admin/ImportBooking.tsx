import { useState, useEffect } from 'react';
import { db, handleFirestoreError, OperationType } from '../../lib/firebase';
import { 
  collection, addDoc, query, where, getDocs, serverTimestamp 
} from '@/src/lib/firebase';
import { Tour, Booking } from '../../types';
import * as Icons from 'lucide-react';
import { cn, formatPrice } from '../../lib/utils';
import { extractBookingFromEmail, ExtractedBooking } from '../../services/geminiService';

interface ImportBookingProps {
  onSuccess?: () => void;
  commSettings?: any;
}

export default function ImportBooking({ onSuccess, commSettings }: ImportBookingProps) {
  const [activeTab, setActiveTab] = useState<'ai' | 'manual'>('ai');
  const [emailText, setEmailText] = useState('');
  const [isExtracting, setIsExtracting] = useState(false);
  const [tours, setTours] = useState<Tour[]>([]);
  const [loadingTours, setLoadingTours] = useState(true);
  
  // Form State
  const [formData, setFormData] = useState<Partial<ExtractedBooking>>({
    customerName: '',
    customerEmail: '',
    customerPhone: '',
    tourTitle: '',
    date: '',
    adults: 1,
    children: 0,
    totalAmount: 0,
    currency: 'USD',
    source: 'Manual'
  });

  const [selectedTourId, setSelectedTourId] = useState('');

  useEffect(() => {
    async function fetchTours() {
      try {
        const q = query(collection(db, 'tours'), where('status', 'in', ['published', 'active']));
        const snap = await getDocs(q);
        setTours(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Tour)));
      } catch (err) {
        console.error("Error fetching tours:", err);
      } finally {
        setLoadingTours(false);
      }
    }
    fetchTours();
  }, []);

  const handleExtract = async () => {
    if (!emailText.trim()) return;
    setIsExtracting(true);
    try {
      const extracted = await extractBookingFromEmail(emailText, commSettings?.geminiApiKey);
      setFormData(extracted);
      
      // Try to auto-match tour
      const matchedTour = tours.find(t => 
        t.title.toLowerCase().includes(extracted.tourTitle.toLowerCase()) ||
        extracted.tourTitle.toLowerCase().includes(t.title.toLowerCase())
      );
      if (matchedTour) {
        setSelectedTourId(matchedTour.id);
      }
      
      setActiveTab('manual');
    } catch (error: any) {
      alert("AI Extraction failed: " + error.message);
    } finally {
      setIsExtracting(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.customerName || !formData.date || !selectedTourId) {
      alert("Please fill all required fields and select a tour.");
      return;
    }

    const selectedTour = tours.find(t => t.id === selectedTourId);
    if (!selectedTour) return;

    // Check for duplicates
    try {
      const bookingsRef = collection(db, 'bookings');
      
      // 1. Check by Reference ID
      if (formData.bookingReference) {
        const qRef = query(bookingsRef, where('paymentId', '==', formData.bookingReference));
        const snapRef = await getDocs(qRef);
        if (!snapRef.empty) {
          const confirm = window.confirm(`A booking with Reference ID "${formData.bookingReference}" already exists. Are you sure you want to add it again?`);
          if (!confirm) return;
        }
      }

      // 2. Check by Name + Date + Pax (Fuzzy check for same person same day)
      const qPax = query(
        bookingsRef, 
        where('customerData.fullName', '==', formData.customerName),
        where('date', '==', formData.date)
      );
      const snapPax = await getDocs(qPax);
      const isDuplicatePax = snapPax.docs.some(doc => {
        const d = doc.data() as Booking;
        return (d.participants?.adults || 0) === formData.adults && (d.participants?.children || 0) === formData.children;
      });

      if (isDuplicatePax) {
        const confirm = window.confirm(`A booking for "${formData.customerName}" on ${formData.date} with the same number of participants already exists. Are you sure you want to add it again?`);
        if (!confirm) return;
      }

      const bookingData: Omit<Booking, 'id'> = {
        tourId: selectedTourId,
        tourTitle: selectedTour.title,
        userId: 'admin-manual', // Manual bookings made by admin
        customerData: {
          fullName: formData.customerName || '',
          email: formData.customerEmail || '',
          phone: formData.customerPhone || '',
          specialRequirements: formData.specialRequirements || ''
        },
        date: formData.date || '',
        participants: {
          adults: formData.adults || 1,
          children: formData.children || 0
        },
        packageName: formData.packageName || selectedTour.packages[0]?.name || 'Standard',
        selectedAddOns: [],
        totalAmount: formData.totalAmount || 0,
        status: 'confirmed',
        paymentMethod: 'Outside System',
        paymentStatus: 'paid',
        paymentId: formData.bookingReference || `EXT-${Date.now()}`,
        bookingSource: formData.source || 'Manual',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      if (selectedTour.supplierId) {
        try {
          const { checkQuota } = await import('../../lib/quotaUtils');
          const { getDoc, doc } = await import('firebase/firestore');
          const supplierDoc = await getDoc(doc(db, "users", selectedTour.supplierId));
          if (supplierDoc.exists()) {
            const supplierData = supplierDoc.data();
            const quota = await checkQuota(supplierData, 'bookings');
            if (!quota.allowed) {
              alert(`Booking Quota Exceeded! The tour operator has reached their limit of ${quota.maxLimit} bookings.`);
              return;
            }
          }
        } catch (err) {
          console.error("Quota check failed", err);
        }
      }

      await addDoc(collection(db, 'bookings'), bookingData);
      alert("Booking saved successfully!");
      if (onSuccess) onSuccess();
      
      // Reset
      setFormData({
        customerName: '',
        customerEmail: '',
        customerPhone: '',
        tourTitle: '',
        date: '',
        adults: 1,
        children: 0,
        totalAmount: 0,
        currency: 'USD',
        source: 'Manual'
      });
      setSelectedTourId('');
      setEmailText('');
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, 'bookings');
    }
  };

  return (
    <div className="max-w-4xl space-y-6 motion-safe:animate-in motion-safe:fade-in duration-300">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">Import External Booking</h2>
          <p className="text-sm text-slate-500 mt-0.5">Centralize reservations from Klook, Viator, GetYourGuide, or direct agents into your dispatch schedule.</p>
        </div>

        <div className="inline-flex p-1 bg-slate-100 rounded-lg border border-slate-200/80 self-start">
          <button
            type="button"
            onClick={() => setActiveTab('ai')}
            className={cn(
              "flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer",
              activeTab === 'ai' ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-900"
            )}
          >
            <Icons.Mail className="h-3.5 w-3.5" /> Email Parser
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('manual')}
            className={cn(
              "flex items-center gap-1.5 px-3.5 py-1.5 rounded-md text-xs font-semibold transition-all cursor-pointer",
              activeTab === 'manual' ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-900"
            )}
          >
            <Icons.Edit2 className="h-3.5 w-3.5" /> Manual Entry
          </button>
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="p-6 sm:p-8">
          {activeTab === 'ai' ? (
            <div className="space-y-5">
              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 flex items-start gap-3.5">
                <div className="h-9 w-9 bg-white border border-slate-200 text-slate-700 rounded-lg flex items-center justify-center shrink-0">
                  <Icons.FileText className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-sm font-semibold text-slate-900">Automated Email Extraction</h4>
                  <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                    Paste the full booking confirmation email from Klook, Viator, GetYourGuide, or TripAdvisor. Guest details, date, pax count, and booking reference will be parsed for review before saving.
                  </p>
                </div>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-xs font-semibold text-slate-700 mb-1.5">Confirmation Email Content</label>
                  <textarea
                    value={emailText}
                    onChange={(e) => setEmailText(e.target.value)}
                    placeholder="Paste raw confirmation email text here..."
                    className="w-full h-60 p-4 rounded-xl border border-slate-200 bg-slate-50/40 focus:border-slate-900 focus:bg-white focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-all font-mono text-xs leading-relaxed text-slate-800 placeholder:text-slate-400"
                  />
                </div>
                <div className="flex items-center justify-between gap-4 pt-1">
                  <span className="text-xs text-slate-400">
                    Supports English, Indonesian, Spanish, French, and German OTA templates.
                  </span>
                  <button
                    type="button"
                    onClick={handleExtract}
                    disabled={isExtracting || !emailText.trim()}
                    className="bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-lg font-semibold text-xs transition-colors disabled:opacity-40 disabled:cursor-not-allowed flex items-center gap-2 cursor-pointer shrink-0"
                  >
                    {isExtracting ? (
                      <>
                        <Icons.Loader2 className="h-4 w-4 animate-spin" />
                        Parsing confirmation...
                      </>
                    ) : (
                      <>
                        <Icons.ArrowRight className="h-4 w-4" />
                        Extract Booking Details
                      </>
                    )}
                  </button>
                </div>
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-8">
              <div className="grid md:grid-cols-2 gap-8">
                {/* Customer Info */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                    <Icons.User className="h-4 w-4 text-slate-500" />
                    <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">Guest Details</h3>
                  </div>
                  
                  <div className="space-y-3.5">
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1.5">Full Name <span className="text-rose-500">*</span></label>
                      <input
                        required
                        value={formData.customerName}
                        onChange={e => setFormData({ ...formData, customerName: e.target.value })}
                        className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-all text-sm text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1.5">Email Address</label>
                      <input
                        type="email"
                        value={formData.customerEmail}
                        onChange={e => setFormData({ ...formData, customerEmail: e.target.value })}
                        className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-all text-sm text-slate-900"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1.5">Phone / WhatsApp</label>
                      <input
                        value={formData.customerPhone}
                        onChange={e => setFormData({ ...formData, customerPhone: e.target.value })}
                        className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-all text-sm text-slate-900"
                        placeholder="+1 555 010 2030"
                      />
                    </div>
                  </div>
                </div>

                {/* Tour Info */}
                <div className="space-y-4">
                  <div className="flex items-center gap-2 pb-2 border-b border-slate-100">
                    <Icons.Compass className="h-4 w-4 text-slate-500" />
                    <h3 className="text-xs font-semibold text-slate-900 uppercase tracking-wider">Reservation Details</h3>
                  </div>

                  <div className="space-y-3.5">
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1.5">Select Tour <span className="text-rose-500">*</span></label>
                      <select
                        required
                        value={selectedTourId}
                        onChange={e => setSelectedTourId(e.target.value)}
                        className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-all text-sm text-slate-900"
                      >
                        <option value="">Select an active tour...</option>
                        {tours.map(t => (
                          <option key={t.id} value={t.id}>{t.title}</option>
                        ))}
                      </select>
                      {formData.tourTitle && !selectedTourId && (
                        <p className="text-xs text-amber-700 font-medium mt-1.5">Detected title: "{formData.tourTitle}". Map this to an active tour above.</p>
                      )}
                    </div>
                    
                    <div className="grid grid-cols-2 gap-3.5">
                      <div>
                        <label className="text-xs font-medium text-slate-700 block mb-1.5">Departure Date <span className="text-rose-500">*</span></label>
                        <input
                          type="date"
                          required
                          value={formData.date}
                          onChange={e => setFormData({ ...formData, date: e.target.value })}
                          className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-all text-sm text-slate-900"
                        />
                      </div>
                      <div>
                        <label className="text-xs font-medium text-slate-700 block mb-1.5">Channel Source <span className="text-rose-500">*</span></label>
                        <select
                          required
                          value={formData.source}
                          onChange={e => setFormData({ ...formData, source: e.target.value })}
                          className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-all text-sm text-slate-900"
                        >
                          <option value="Manual">Manual Entry</option>
                          <option value="Klook">Klook</option>
                          <option value="Viator">Viator</option>
                          <option value="GetYourGuide">GetYourGuide</option>
                          <option value="Agent">Agent / Affiliate</option>
                        </select>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Finance & Pax */}
                <div className="p-5 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-4">
                  <div className="grid grid-cols-2 gap-4">
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1.5">Adults</label>
                      <input
                        type="number"
                        min="1"
                        value={formData.adults}
                        onChange={e => setFormData({ ...formData, adults: Number(e.target.value) })}
                        className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white focus:border-slate-900 focus:outline-none transition-all font-semibold text-sm text-center tabular-nums"
                      />
                    </div>
                    <div>
                      <label className="text-xs font-medium text-slate-700 block mb-1.5">Children</label>
                      <input
                        type="number"
                        min="0"
                        value={formData.children}
                        onChange={e => setFormData({ ...formData, children: Number(e.target.value) })}
                        className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white focus:border-slate-900 focus:outline-none transition-all font-semibold text-sm text-center tabular-nums"
                      />
                    </div>
                  </div>
                  
                  <div className="pt-3 border-t border-slate-200/80">
                    <label className="text-xs font-medium text-slate-700 block mb-1.5">Total Paid</label>
                    <div className="relative">
                      <Icons.DollarSign className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                      <input
                        type="number"
                        step="0.01"
                        value={formData.totalAmount}
                        onChange={e => setFormData({ ...formData, totalAmount: Number(e.target.value) })}
                        className="w-full h-10 pl-9 pr-3 rounded-lg border border-slate-200 bg-white focus:border-slate-900 focus:outline-none transition-all font-semibold text-sm tabular-nums"
                      />
                    </div>
                  </div>
                </div>

                {/* Additional */}
                <div className="space-y-3.5">
                  <div>
                    <label className="text-xs font-medium text-slate-700 block mb-1.5">External Reference ID</label>
                    <input
                      value={formData.bookingReference}
                      onChange={e => setFormData({ ...formData, bookingReference: e.target.value })}
                      placeholder="e.g. KLK-948201, VTR-39201"
                      className="w-full h-10 px-3 rounded-lg border border-slate-200 bg-white focus:border-slate-900 focus:outline-none transition-all font-mono text-sm text-slate-900"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-medium text-slate-700 block mb-1.5">Special Notes</label>
                    <textarea
                      rows={3}
                      value={formData.specialRequirements}
                      onChange={e => setFormData({ ...formData, specialRequirements: e.target.value })}
                      className="w-full p-3 rounded-lg border border-slate-200 bg-white focus:border-slate-900 focus:outline-none transition-all text-sm text-slate-900"
                      placeholder="Pickup address, dietary requests, or flight number..."
                    />
                  </div>
                </div>
              </div>

              <div className="pt-5 border-t border-slate-100 flex items-center justify-end gap-3">
                <button
                  type="button"
                  onClick={() => setActiveTab('ai')}
                  className="px-4 py-2.5 rounded-lg text-xs font-semibold text-slate-600 hover:text-slate-900 hover:bg-slate-100 transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="bg-slate-900 hover:bg-slate-800 text-white px-5 py-2.5 rounded-lg font-semibold text-xs transition-colors flex items-center gap-2 cursor-pointer"
                >
                  <Icons.Save className="h-4 w-4" />
                  Save External Booking
                </button>
              </div>
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
