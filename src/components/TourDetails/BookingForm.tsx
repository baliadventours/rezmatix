import { useState, FormEvent, useMemo, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { Calendar, Users, Info, Rocket, Check, X, Plus, Minus, ChevronRight, ChevronLeft, ShieldCheck, Mail, Phone, User as UserIcon, CreditCard, Loader2, ChevronDown, Clock, AlertTriangle } from 'lucide-react';
import { Tour, TourPackage, PricingTier, Booking, AddOn } from '../../types';
import { formatPrice, cn } from '../../lib/utils';
import FormattedPrice from '../FormattedPrice';
import { motion, AnimatePresence } from 'motion/react';
import { db, auth } from '../../lib/firebase';
import { collection, addDoc, serverTimestamp, doc, onSnapshot } from '@/src/lib/firebase';
import { getEffectiveCutOffHours, isSlotCutOff, isDateFullyCutOff, formatCutOffNotice, validateBookingCutOff } from '../../lib/cutOffUtils';
import PriceSummaryModal from './PriceSummaryModal';

interface BookingFormProps {
  tour: Tour;
}

type BookingStep = 'package' | 'addons' | 'customer' | 'payment';

export default function BookingForm({ tour }: BookingFormProps) {
  const navigate = useNavigate();
  
  const getDefaultDateString = () => {
    const tmr = new Date();
    tmr.setDate(tmr.getDate() + 1);
    const year = tmr.getFullYear();
    const month = String(tmr.getMonth() + 1).padStart(2, '0');
    const day = String(tmr.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };

  const [date, setDate] = useState<string>(() => getDefaultDateString());
  const [selectedTime, setSelectedTime] = useState('');
  const [currentMonth, setCurrentMonth] = useState(new Date());
  const [cutOffError, setCutOffError] = useState<string | null>(null);
  const [isNavigating, setIsNavigating] = useState(false);

  // Effective cut-off time in hours
  const cutOffHours = useMemo(() => getEffectiveCutOffHours(tour), [tour]);

  const minRequired = useMemo(() => {
    if (!tour || !tour.packages || tour.packages.length === 0) return 1;
    return Math.min(...tour.packages.map(pkg => 
      pkg.tiers && pkg.tiers.length > 0 ? Math.min(...pkg.tiers.map(t => t.minParticipants)) : 1
    ));
  }, [tour]);

  const [adults, setAdults] = useState(Math.max(1, minRequired));
  const [children, setChildren] = useState(0);
  const [showDatePicker, setShowDatePicker] = useState(false);
  const [showGuestPicker, setShowGuestPicker] = useState(false);
  const [showPriceSummary, setShowPriceSummary] = useState(false);
  const [step, setStep] = useState<BookingStep>('package');
  const [isBooking, setIsBooking] = useState(false);

  // Auto select default time slot if available
  useEffect(() => {
    if (tour?.timeSlots && tour.timeSlots.length > 0 && !selectedTime) {
      const validSlot = tour.timeSlots.find(t => !date || !isSlotCutOff(date, t, cutOffHours));
      setSelectedTime(validSlot || tour.timeSlots[0]);
    }
  }, [tour, date, selectedTime, cutOffHours]);

  // Inventory tracking
  const [currentInventory, setCurrentInventory] = useState<{ bookedCount: number; max: number } | null>(null);

  useEffect(() => {
    if (!tour || !date) {
      setCurrentInventory(null);
      return;
    }
    const inventoryId = `${tour.id}_${date}_${selectedTime || 'daily'}`;
    const unsub = onSnapshot(doc(db, "inventory", inventoryId), (snapshot) => {
       if (snapshot.exists()) {
          const data = snapshot.data();
          setCurrentInventory({ bookedCount: data.bookedCount, max: data.maxCapacity });
       } else {
          setCurrentInventory({ 
            bookedCount: 0, 
            max: (tour.slotCapacity && selectedTime) ? tour.slotCapacity : (tour.maxCapacity || 999) 
          });
       }
    });
    return () => unsub();
  }, [tour, date, selectedTime]);

  const spotsLeft = currentInventory ? Math.max(0, currentInventory.max - currentInventory.bookedCount) : null;
  const isSoldOut = spotsLeft !== null && spotsLeft <= 0;
  const isLowCapacity = spotsLeft !== null && spotsLeft > 0 && spotsLeft <= 5;

  // Selection state
  const [selectedPackage, setSelectedPackage] = useState<TourPackage | null>(() => {
    return tour?.packages && tour.packages.length > 0 ? tour.packages[0] : null;
  });
  const [selectedAddOns, setSelectedAddOns] = useState<{ id: string; name: string; price: number; quantity: number }[]>([]);
  const [customerData, setCustomerData] = useState({
    fullName: auth.currentUser?.displayName || '',
    email: auth.currentUser?.email || '',
    phone: '',
    specialRequirements: ''
  });

  // Basic package price calculation helper
  const calculatePackagePrice = (pkg: TourPackage) => {
    if (!pkg.tiers || pkg.tiers.length === 0) return 0;
    const totalPax = adults + children;
    const tiers = pkg.tiers;
    const tier = tiers.find(t => totalPax >= t.minParticipants && totalPax <= t.maxParticipants);
    const applicableTier = tier || (totalPax < (tiers[0]?.minParticipants || 0)
                                     ? tiers[0] 
                                     : tiers[tiers.length - 1]);
    
    const adultRate = applicableTier?.adultPrice || 0;
    const childRate = applicableTier?.childPrice || 0;
    return (adultRate * adults) + (childRate * children);
  };

  // Total summary calculation
  const summary = useMemo(() => {
    if (!selectedPackage) return { packageTotal: 0, addonsTotal: 0, grandTotal: 0 };
    
    const packageTotal = calculatePackagePrice(selectedPackage);
    const addonsTotal = selectedAddOns.reduce((sum, addon) => sum + (addon.price * addon.quantity), 0);
    
    return {
      packageTotal,
      addonsTotal,
      grandTotal: packageTotal + addonsTotal
    };
  }, [selectedPackage, selectedAddOns, adults, children]);

  const availableAddOns = useMemo(() => {
    const map = new Map<string, AddOn>();
    (tour.addOns || []).forEach(a => { if (a && a.id) map.set(a.id, a); });
    (tour.customAddOns || []).forEach(a => { if (a && a.id) map.set(a.id, a); });
    return Array.from(map.values());
  }, [tour.addOns, tour.customAddOns]);

  const toggleAddOn = (addon: AddOn) => {
    const existing = selectedAddOns.find(a => a.id === addon.id);
    if (existing) {
      setSelectedAddOns(selectedAddOns.filter(a => a.id !== addon.id));
    } else {
      const quantity = addon.unit === 'per person' ? Math.max(1, adults + children) : 1;
      setSelectedAddOns([...selectedAddOns, { id: addon.id, name: addon.name, price: addon.price, quantity }]);
    }
  };

  // Starting rate calculation per person (lowest price across packages/tiers or base tour price)
  const startingPrice = useMemo(() => {
    if (tour.packages && tour.packages.length > 0) {
      const tierRates = tour.packages
        .flatMap(p => (p.tiers && p.tiers.length > 0 ? p.tiers.map(t => Number(t.adultPrice)) : []))
        .filter(r => !isNaN(r) && r > 0);
      if (tierRates.length > 0) {
        const minTierRate = Math.min(...tierRates);
        const baseRate = Number(tour.discountPrice || tour.regularPrice || 0);
        return baseRate > 0 ? Math.min(baseRate, minTierRate) : minTierRate;
      }
    }
    if (tour.discountPrice) return tour.discountPrice;
    if (tour.regularPrice) return tour.regularPrice;
    return 0;
  }, [tour]);

  const totalGuests = Math.max(1, adults + children);
  const addonsTotal = selectedAddOns.reduce((sum, addon) => sum + (addon.price * addon.quantity), 0);
  const estimatedTotal = startingPrice * totalGuests;
  const grandEstimatedTotal = estimatedTotal + addonsTotal;

  const handleAvailabilityCheck = (
    e?: FormEvent | React.MouseEvent,
    overrideAddOns?: { id: string; name: string; price: number; quantity: number }[]
  ) => {
    if (e && e.preventDefault) e.preventDefault();
    setCutOffError(null);

    let targetDate = date;
    if (!targetDate) {
      targetDate = getDefaultDateString();
      setDate(targetDate);
    }

    setIsNavigating(true);

    const activeAddOns = overrideAddOns !== undefined ? overrideAddOns : selectedAddOns;
    const addonsParam = activeAddOns.length > 0
      ? `&addons=${encodeURIComponent(activeAddOns.map(a => `${a.id}:${a.quantity}`).join(','))}`
      : '';

    // Navigate to checkout page where customer picks package and time slot
    const targetTourId = tour.id || (tour as any).slug || (tour as any)._id;
    navigate(`/checkout/${targetTourId}?date=${targetDate}&adults=${adults}&children=${children}${addonsParam}`);
  };

  if (!tour.packages || tour.packages.length === 0) {
    return (
      <div className="rounded-[10px] border-2 border-dashed border-gray-200 p-8 text-center text-gray-400">
        <p className="font-bold">No packages available for this tour.</p>
      </div>
    );
  }

  return (
    <>
      {/* Sticky Booking Card */}
      <div id="package" className="rounded-2xl border border-slate-200/90 bg-white p-6 shadow-sm scroll-mt-[100px] text-left">
        {/* Header: Clean Price & Micro-Trust */}
        <div className="flex items-end justify-between mb-5">
          <div>
            <span className="block text-xs font-medium text-slate-500 mb-0.5">
              From
            </span>
            <div className="flex items-baseline gap-1.5">
              <span className="text-2xl lg:text-3xl font-semibold text-slate-900 tracking-tight tabular-nums">
                <FormattedPrice amount={startingPrice} />
              </span>
              <span className="text-sm text-slate-500">/ person</span>
              {tour.discountPrice && tour.regularPrice && (
                <span className="text-xs text-slate-400 line-through ml-1 tabular-nums">
                  <FormattedPrice amount={tour.regularPrice} />
                </span>
              )}
            </div>
          </div>

          <div className="flex items-center gap-1 text-xs font-medium text-slate-600 pb-1">
            <ShieldCheck className="w-4 h-4 text-slate-400" />
            <span>Best price</span>
          </div>
        </div>

        {cutOffError && (
          <div className="mb-4 p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-2.5 text-rose-700 text-xs font-medium">
            <AlertTriangle className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
            <div className="flex-1 leading-relaxed">
              {cutOffError}
            </div>
          </div>
        )}

        <form id="tour-booking-form" onSubmit={handleAvailabilityCheck} className="space-y-4">
          {/* Segmented Date & Guests Box */}
          <div className="border border-slate-200 rounded-xl divide-y divide-slate-200 bg-white focus-within:ring-2 focus-within:ring-slate-900/10 focus-within:border-slate-400 transition-all overflow-hidden">
            {/* Date Cell */}
            <div 
              onClick={() => {
                setShowDatePicker(!showDatePicker);
                setShowGuestPicker(false);
              }}
              className="p-3.5 cursor-pointer hover:bg-slate-50/70 transition-colors flex items-center justify-between"
            >
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-0.5">
                  Date
                </label>
                <div className="text-sm font-medium text-slate-900 truncate">
                  {date ? new Date(date).toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' }) : 'Add date'}
                </div>
              </div>
              <ChevronDown className={cn("w-4 h-4 text-slate-400 transition-transform duration-200", showDatePicker && "rotate-180")} />
            </div>

            {/* Guests Cell */}
            <div 
              onClick={() => {
                setShowGuestPicker(!showGuestPicker);
                setShowDatePicker(false);
              }}
              className="p-3.5 cursor-pointer hover:bg-slate-50/70 transition-colors flex items-center justify-between"
            >
              <div>
                <label className="block text-[11px] font-medium text-slate-500 mb-0.5">
                  Travelers
                </label>
                <div className="text-sm font-medium text-slate-900 tabular-nums">
                  {totalGuests} {totalGuests === 1 ? 'guest' : 'guests'} ({adults} {adults === 1 ? 'adult' : 'adults'}{children > 0 ? `, ${children} ${children === 1 ? 'child' : 'children'}` : ''})
                </div>
              </div>
              <ChevronDown className={cn("w-4 h-4 text-slate-400 transition-transform duration-200", showGuestPicker && "rotate-180")} />
            </div>
          </div>

          {/* Date Picker Popover */}
          <AnimatePresence>
            {showDatePicker && (
              <motion.div 
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                className="bg-white rounded-xl shadow-lg border border-slate-200 p-4 relative z-50 mt-1"
              >
                <div className="flex items-center justify-between mb-3">
                  <button type="button" aria-label="Previous month" onClick={() => {
                    const d = new Date(currentMonth);
                    d.setMonth(d.getMonth() - 1);
                    setCurrentMonth(d);
                  }} className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors text-slate-600 cursor-pointer">
                    <ChevronLeft className="h-4 w-4" />
                  </button>
                  <span className="font-semibold text-slate-900 text-xs">
                    {currentMonth.toLocaleString('en-US', { month: 'long', year: 'numeric' })}
                  </span>
                  <button type="button" aria-label="Next month" onClick={() => {
                    const d = new Date(currentMonth);
                    d.setMonth(d.getMonth() + 1);
                    setCurrentMonth(d);
                  }} className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors text-slate-600 cursor-pointer">
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
                
                <div className="grid grid-cols-7 gap-1 mb-1 text-center text-[11px] font-medium text-slate-400">
                  {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
                    <div key={d}>{d}</div>
                  ))}
                </div>

                <div className="grid grid-cols-7 gap-1">
                  {Array.from({ length: new Date(currentMonth.getFullYear(), currentMonth.getMonth(), 1).getDay() }).map((_, i) => (
                    <div key={`empty-${i}`} className="aspect-square" />
                  ))}
                  {Array.from({ length: new Date(currentMonth.getFullYear(), currentMonth.getMonth() + 1, 0).getDate() }).map((_, i) => {
                    const d = i + 1;
                    const dateObj = new Date(currentMonth.getFullYear(), currentMonth.getMonth(), d);
                    const isPast = dateObj < new Date(new Date().setHours(0,0,0,0));
                    const dateString = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}-${String(dateObj.getDate()).padStart(2, '0')}`;
                    const isSelected = date === dateString;
                    const isCutOff = isDateFullyCutOff(dateString, tour.timeSlots, cutOffHours);
                    const isDisabled = isPast || isCutOff;

                    return (
                      <button
                        key={d}
                        type="button"
                        disabled={isDisabled}
                        title={isPast ? "Past date" : isCutOff ? `Cut-off reached` : undefined}
                        onClick={() => {
                          setDate(dateString);
                          setCutOffError(null);
                          setShowDatePicker(false);
                        }}
                        className={cn(
                          "aspect-square rounded-lg text-xs font-medium tabular-nums transition-colors flex flex-col items-center justify-center cursor-pointer",
                          isSelected 
                            ? "bg-slate-900 text-white font-semibold" 
                            : isDisabled 
                              ? "text-slate-300 cursor-not-allowed line-through decoration-slate-300" 
                              : "text-slate-800 hover:bg-slate-100"
                        )}
                      >
                        <span>{d}</span>
                      </button>
                    );
                  })}
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Guest Picker Popover */}
          <AnimatePresence>
            {showGuestPicker && (
              <motion.div 
                initial={{ opacity: 0, y: 6 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: 6 }}
                className="bg-white rounded-xl shadow-lg border border-slate-200 p-4 space-y-4 relative z-50 mt-1"
              >
                {/* Adults row */}
                <div className="flex items-center justify-between">
                  <div>
                    <span className="block text-sm font-medium text-slate-900">Adults</span>
                    <span className="text-xs text-slate-500">Age 12+</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      aria-label="Decrease adults"
                      onClick={() => setAdults(Math.max(1, adults - 1))}
                      disabled={adults <= 1 || (adults + children) <= minRequired}
                      className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:border-slate-400 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-5 text-center font-semibold text-sm text-slate-900 tabular-nums">{adults}</span>
                    <button
                      type="button"
                      aria-label="Increase adults"
                      disabled={spotsLeft !== null && (adults + children + 1) > spotsLeft}
                      onClick={() => setAdults(adults + 1)}
                      className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:border-slate-400 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                {/* Children row */}
                <div className="flex items-center justify-between border-t border-slate-100 pt-3">
                  <div>
                    <span className="block text-sm font-medium text-slate-900">Children</span>
                    <span className="text-xs text-slate-500">Age 3–11</span>
                  </div>
                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      aria-label="Decrease children"
                      onClick={() => setChildren(Math.max(0, children - 1))}
                      disabled={children <= 0 || (adults + children) <= minRequired}
                      className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:border-slate-400 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                    >
                      <Minus className="w-3.5 h-3.5" />
                    </button>
                    <span className="w-5 text-center font-semibold text-sm text-slate-900 tabular-nums">{children}</span>
                    <button
                      type="button"
                      aria-label="Increase children"
                      disabled={spotsLeft !== null && (adults + children + 1) > spotsLeft}
                      onClick={() => setChildren(children + 1)}
                      className="w-8 h-8 rounded-lg border border-slate-200 flex items-center justify-center text-slate-600 hover:border-slate-400 hover:text-slate-900 disabled:opacity-30 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>

                <div className="border-t border-slate-100 pt-3 flex justify-end">
                  <button
                    type="button"
                    onClick={() => setShowGuestPicker(false)}
                    className="text-xs font-semibold text-slate-900 hover:underline cursor-pointer"
                  >
                    Done
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Subtle Cut-off / Cancellation notice */}
          <div className="flex items-center justify-center gap-1.5 text-xs text-slate-500 pt-0.5">
            <Clock className="w-3.5 h-3.5 text-slate-400 shrink-0" />
            <span>{formatCutOffNotice(cutOffHours)}</span>
          </div>

          {/* Primary Reserve Button */}
          <button
            type="button"
            onClick={(e) => handleAvailabilityCheck(e)}
            disabled={isSoldOut || (spotsLeft !== null && totalGuests > spotsLeft) || isNavigating}
            className="w-full py-3 px-5 rounded-xl bg-primary hover:opacity-95 text-white font-semibold text-sm transition-opacity active:scale-[0.99] disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer flex items-center justify-center gap-2"
          >
            {isNavigating ? (
              <>
                <span>Processing...</span>
                <Loader2 className="h-4 w-4 animate-spin" />
              </>
            ) : isSoldOut ? (
              'Sold out'
            ) : (spotsLeft !== null && totalGuests > spotsLeft) ? (
              'Not enough spots'
            ) : (
              <span>Check availability</span>
            )}
          </button>

          <p className="text-xs text-slate-500 text-center">
            You won&apos;t be charged yet
          </p>
        </form>
      </div>

      {/* Price Summary & Breakdown Modal */}
      {tour && (
        <PriceSummaryModal
          isOpen={showPriceSummary}
          onClose={() => setShowPriceSummary(false)}
          tour={tour}
          initialDate={date}
          initialTime={selectedTime}
          initialAdults={adults}
          initialChildren={children}
          initialPackage={selectedPackage}
          initialAddOns={selectedAddOns}
          onProceed={(d, t, a, c, p, modalAddOns) => {
            setDate(d);
            setSelectedTime(t);
            setAdults(a);
            setChildren(c);
            if (p) setSelectedPackage(p);
            if (modalAddOns) setSelectedAddOns(modalAddOns);
            handleAvailabilityCheck(undefined, modalAddOns);
          }}
        />
      )}
    </>
  );
}
