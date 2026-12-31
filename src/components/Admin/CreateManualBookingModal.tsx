import { useState, useEffect, useMemo, FC } from "react";
import { 
  db, 
  collection, 
  getDocs, 
  getDoc, 
  doc, 
  setDoc, 
  serverTimestamp, 
  runTransaction,
  getActiveTenantId 
} from "../../lib/firebase";
import { 
  Tour, 
  TourPackage, 
  Booking, 
  Guide, 
  UserProfile, 
  AddOn, 
  TransportOption 
} from "../../types";
import { formatPrice, cn } from "../../lib/utils";
import { format } from "date-fns";
import { sendBookingEmail } from "../../lib/emailService";
import { sendCustomWhatsApp, generateBookingMessage } from "../../lib/whatsappService";
import { sanitizeFirestoreData } from "../../services/payment/PaymentService";
import { 
  X, 
  Calendar, 
  Clock, 
  Users, 
  CheckCircle2, 
  UserCheck, 
  Mail, 
  Phone, 
  MapPin, 
  CreditCard, 
  Send, 
  ShieldCheck, 
  Building, 
  Car, 
  FileText, 
  AlertTriangle,
  ArrowRight,
  ArrowLeft,
  DollarSign
} from "lucide-react";

interface CreateManualBookingModalProps {
  isOpen: boolean;
  onClose: () => void;
  tours: Tour[];
  allGuides: Guide[];
  currentUserProfile: UserProfile | null;
  onBookingCreated?: (bookingId: string) => void;
}

export const CreateManualBookingModal: FC<CreateManualBookingModalProps> = ({
  isOpen,
  onClose,
  tours = [],
  allGuides = [],
  currentUserProfile,
  onBookingCreated
}) => {
  // Wizard Step Control (1 to 5)
  const [activeStep, setActiveStep] = useState<number>(1);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [successBookingId, setSuccessBookingId] = useState<string | null>(null);

  // Step 1: Tour & Schedule
  const [selectedTourId, setSelectedTourId] = useState<string>('');
  const [travelDate, setTravelDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [timeSlot, setTimeSlot] = useState<string>('08:00');
  const [inventoryData, setInventoryData] = useState<{
    bookedCount: number;
    maxCapacity: number;
    isLoading: boolean;
  }>({
    bookedCount: 0,
    maxCapacity: 50,
    isLoading: false
  });
  const [bypassCapacity, setBypassCapacity] = useState<boolean>(false);

  // Step 2: Package & Guest Count
  const [selectedPackageName, setSelectedPackageName] = useState<string>('');
  const [adults, setAdults] = useState<number>(2);
  const [children, setChildren] = useState<number>(0);
  const [infants, setInfants] = useState<number>(0);

  // Step 3: Add-ons & Transports
  const [availableAddOns, setAvailableAddOns] = useState<AddOn[]>([]);
  const [selectedAddOns, setSelectedAddOns] = useState<{ id: string; name: string; price: number; quantity: number }[]>([]);
  const [availableTransports, setAvailableTransports] = useState<TransportOption[]>([]);
  const [selectedTransportId, setSelectedTransportId] = useState<string>('');
  const [pickupAddress, setPickupAddress] = useState<string>('');
  const [hotelName, setHotelName] = useState<string>('');
  const [pickupTime, setPickupTime] = useState<string>('');

  // Step 4: Customer Contact & Travelers
  const [fullName, setFullName] = useState<string>('');
  const [email, setEmail] = useState<string>('');
  const [phone, setPhone] = useState<string>('');
  const [country, setCountry] = useState<string>('Indonesia');
  const [specialRequirements, setSpecialRequirements] = useState<string>('');

  // Step 5: Payment, Source & Operations
  const [paymentStatus, setPaymentStatus] = useState<'paid' | 'pending' | 'failed'>('paid');
  const [paymentMethod, setPaymentMethod] = useState<string>('Cash on Arrival');
  const [bookingSource, setBookingSource] = useState<'Walk-in' | 'WhatsApp Direct' | 'Phone / Email' | 'Hotel Concierge' | 'OTA Offline' | 'Travel Agent' | 'Admin Backend'>('Walk-in');
  const [customPriceOverride, setCustomPriceOverride] = useState<boolean>(false);
  const [manualPrice, setManualPrice] = useState<number>(0);
  const [discountAmount, setDiscountAmount] = useState<number>(0);
  const [assignedGuideId, setAssignedGuideId] = useState<string>('');
  const [internalNotes, setInternalNotes] = useState<string>('');
  const [sendEmailVoucher, setSendEmailVoucher] = useState<boolean>(true);
  const [sendWhatsAppAlert, setSendWhatsAppAlert] = useState<boolean>(true);

  // Selected tour helper
  const selectedTour = useMemo(() => {
    return tours.find(t => t.id === selectedTourId) || null;
  }, [tours, selectedTourId]);

  // Load global add-ons and transports from Firestore
  useEffect(() => {
    if (!isOpen) return;
    const fetchGlobals = async () => {
      try {
        const [addOnSnap, transportSnap] = await Promise.all([
          getDocs(collection(db, 'globalAddOns')),
          getDocs(collection(db, 'globalTransports'))
        ]);
        const addOnsList = addOnSnap.docs.map(d => ({ id: d.id, ...d.data() } as AddOn));
        const transportsList = transportSnap.docs.map(d => ({ id: d.id, ...d.data() } as TransportOption));
        setAvailableAddOns(addOnsList);
        setAvailableTransports(transportsList);
      } catch (e) {
        console.error("Error fetching addOns or transports:", e);
      }
    };
    fetchGlobals();
  }, [isOpen]);

  // Available packages for selected tour
  const availablePackages = useMemo(() => {
    if (!selectedTour) return [];
    if (selectedTour.packages && selectedTour.packages.length > 0) {
      return selectedTour.packages;
    }
    return [{
      name: 'Standard Package',
      details: 'Standard tour reservation',
      inclusions: selectedTour.inclusions || [],
      exclusions: selectedTour.exclusions || [],
      tiers: [{
        minParticipants: 1,
        maxParticipants: 99,
        adultPrice: selectedTour.regularPrice || 0,
        childPrice: Math.round((selectedTour.regularPrice || 0) * 0.75)
      }]
    } as TourPackage];
  }, [selectedTour]);

  // Selected package helper
  const selectedPackage = useMemo(() => {
    if (!availablePackages.length) return null;
    return availablePackages.find(p => p.name === selectedPackageName) || availablePackages[0];
  }, [availablePackages, selectedPackageName]);

  // Combined add-ons for the selected tour (Tour-Specific + Selected Global + Global Catalog)
  const tourAvailableAddOns = useMemo(() => {
    const map = new Map<string, AddOn>();
    if (selectedTour) {
      (selectedTour.customAddOns || []).forEach(a => {
        if (a && a.id) map.set(a.id, a);
      });
      (selectedTour.addOns || []).forEach(a => {
        if (a && a.id) map.set(a.id, a);
      });
      if (Array.isArray(selectedTour.addOnIds)) {
        availableAddOns.forEach(g => {
          if (selectedTour.addOnIds?.includes(g.id)) {
            map.set(g.id, g);
          }
        });
      }
    }
    // Also include remaining global add-ons so admin can attach any global add-on during manual booking
    availableAddOns.forEach(g => {
      if (!map.has(g.id)) map.set(g.id, g);
    });
    return Array.from(map.values());
  }, [selectedTour, availableAddOns]);

  // Auto initialize tour, package, timeSlot on open
  useEffect(() => {
    if (isOpen && tours.length > 0 && !selectedTourId) {
      const firstTour = tours[0];
      setSelectedTourId(firstTour.id);
      if (firstTour.packages?.length) {
        setSelectedPackageName(firstTour.packages[0].name);
      }
      if (firstTour.timeSlots?.length) {
        setTimeSlot(firstTour.timeSlots[0]);
      } else {
        setTimeSlot('08:00');
      }
    }
  }, [isOpen, tours, selectedTourId]);

  // Update time slot and package when tour changes
  useEffect(() => {
    if (selectedTour) {
      if (selectedTour.packages?.length) {
        setSelectedPackageName(selectedTour.packages[0].name);
      }
      if (selectedTour.timeSlots?.length) {
        setTimeSlot(selectedTour.timeSlots[0]);
      } else {
        setTimeSlot('08:00');
      }
    }
  }, [selectedTour]);

  // Check live capacity from Firestore Inventory
  useEffect(() => {
    if (!isOpen || !selectedTourId || !travelDate) return;

    let isMounted = true;
    const fetchInventory = async () => {
      setInventoryData(prev => ({ ...prev, isLoading: true }));
      try {
        const slotKey = timeSlot || 'daily';
        const invId = `${selectedTourId}_${travelDate}_${slotKey}`;
        const invDoc = await getDoc(doc(db, 'inventory', invId));
        
        const maxCap = selectedTour?.maxCapacity || selectedTour?.slotCapacity || 50;
        
        if (invDoc.exists()) {
          const data = invDoc.data();
          if (isMounted) {
            setInventoryData({
              bookedCount: Number(data.bookedCount || 0),
              maxCapacity: Number(data.maxCapacity || maxCap),
              isLoading: false
            });
          }
        } else {
          if (isMounted) {
            setInventoryData({
              bookedCount: 0,
              maxCapacity: maxCap,
              isLoading: false
            });
          }
        }
      } catch (err) {
        console.error("Error checking inventory:", err);
        if (isMounted) {
          setInventoryData(prev => ({ ...prev, isLoading: false }));
        }
      }
    };

    fetchInventory();
    return () => { isMounted = false; };
  }, [isOpen, selectedTourId, travelDate, timeSlot, selectedTour]);

  // Dynamic Price Calculation
  const priceCalculations = useMemo(() => {
    const totalPax = adults + children;
    let adultRate = selectedTour?.regularPrice || 0;
    let childRate = Math.round((selectedTour?.regularPrice || 0) * 0.75);

    if (selectedPackage && selectedPackage.tiers && selectedPackage.tiers.length > 0) {
      const matchedTier = selectedPackage.tiers.find(
        t => totalPax >= t.minParticipants && (!t.maxParticipants || totalPax <= t.maxParticipants)
      ) || selectedPackage.tiers[0];

      if (matchedTier) {
        adultRate = matchedTier.adultPrice;
        childRate = matchedTier.childPrice || Math.round(matchedTier.adultPrice * 0.75);
      }
    }

    const packageTotal = (adults * adultRate) + (children * childRate);
    const addOnsTotal = selectedAddOns.reduce((acc, a) => acc + (a.price * a.quantity), 0);
    
    let transportPrice = 0;
    if (selectedTransportId) {
      const tr = availableTransports.find(t => t.id === selectedTransportId);
      if (tr) transportPrice = tr.price;
    }

    const subTotal = packageTotal + addOnsTotal + transportPrice;
    const finalTotal = Math.max(0, subTotal - discountAmount);

    return {
      adultRate,
      childRate,
      packageTotal,
      addOnsTotal,
      transportPrice,
      subTotal,
      finalTotal: customPriceOverride ? manualPrice : finalTotal
    };
  }, [
    adults, 
    children, 
    selectedTour, 
    selectedPackage, 
    selectedAddOns, 
    selectedTransportId, 
    availableTransports,
    discountAmount, 
    customPriceOverride, 
    manualPrice
  ]);

  // Toggle AddOn selection
  const handleToggleAddOn = (addon: AddOn) => {
    setSelectedAddOns(prev => {
      const exists = prev.find(a => a.id === addon.id);
      if (exists) {
        return prev.filter(a => a.id !== addon.id);
      } else {
        return [...prev, { id: addon.id, name: addon.name, price: addon.price, quantity: 1 }];
      }
    });
  };

  const handleUpdateAddOnQty = (addonId: string, delta: number) => {
    setSelectedAddOns(prev => prev.map(a => {
      if (a.id === addonId) {
        const newQty = Math.max(1, a.quantity + delta);
        return { ...a, quantity: newQty };
      }
      return a;
    }));
  };

  // Submit Manual Booking
  const handleCreateBooking = async () => {
    if (!selectedTour) {
      alert("Please select a tour experience.");
      setActiveStep(1);
      return;
    }
    if (!fullName.trim()) {
      alert("Please enter customer's full name.");
      setActiveStep(4);
      return;
    }
    if (!travelDate) {
      alert("Please select travel date.");
      setActiveStep(1);
      return;
    }

    const totalPax = adults + children;
    const spotsLeft = inventoryData.maxCapacity - inventoryData.bookedCount;
    if (totalPax > spotsLeft && !bypassCapacity) {
      const proceed = window.confirm(`Only ${spotsLeft} spots available on this date. Would you like to bypass capacity and force this manual booking?`);
      if (!proceed) return;
    }

    setIsSubmitting(true);
    try {
      const tenantId = getActiveTenantId() || 'global';
      const referenceId = `TB-${format(new Date(), 'yyMM')}-${Math.random().toString(36).substring(2, 7).toUpperCase()}`;
      
      const assignedGuide = allGuides.find(g => g.id === assignedGuideId);
      const selectedTransportObj = availableTransports.find(t => t.id === selectedTransportId) || null;

      const newBookingData: Omit<Booking, 'id'> = {
        tourId: selectedTour.id,
        tourTitle: selectedTour.title,
        userId: currentUserProfile?.uid || 'admin-manual',
        tenantId,
        supplierId: selectedTour.supplierId || '',
        supplierName: selectedTour.supplierName || '',
        customerData: {
          fullName: fullName.trim(),
          email: email.trim(),
          phone: phone.trim(),
          country: country || 'Indonesia',
          pickupAddress: pickupAddress.trim() || hotelName.trim(),
          specialRequirements: specialRequirements.trim()
        },
        date: travelDate,
        time: pickupTime || timeSlot || '08:00',
        timeSlot: timeSlot || '08:00',
        participants: {
          adults: Number(adults),
          children: Number(children)
        },
        packageName: selectedPackage?.name || 'Standard Package',
        selectedAddOns: selectedAddOns.map(a => ({
          id: a.id,
          name: a.name,
          price: a.price,
          quantity: a.quantity
        })),
        selectedTransport: selectedTransportObj,
        transportTotal: priceCalculations.transportPrice,
        discountAmount: Number(discountAmount || 0),
        totalAmount: Number(priceCalculations.finalTotal || 0),
        status: 'confirmed',
        paymentStatus: paymentStatus,
        paymentMethod: paymentMethod,
        paymentId: referenceId,
        bookingSource: bookingSource,
        internalNotes: internalNotes.trim(),
        assignedGuideId: assignedGuide?.id || '',
        assignedGuideName: assignedGuide?.name || '',
        assignedGuideWhatsapp: assignedGuide?.whatsapp || '',
        bookedBy: {
          uid: currentUserProfile?.uid || 'admin',
          name: currentUserProfile?.displayName || 'Admin Console',
          email: currentUserProfile?.email || '',
          role: currentUserProfile?.role || 'admin'
        },
        pricingBreakdown: {
          adultRate: priceCalculations.adultRate,
          childRate: priceCalculations.childRate,
          packageTotal: priceCalculations.packageTotal,
          transportTotal: priceCalculations.transportPrice
        },
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };

      // 1. Transactional Inventory Update (Atomic lock & reservation)
      const slotKey = timeSlot || 'daily';
      const invId = `${selectedTour.id}_${travelDate}_${slotKey}`;
      const invRef = doc(db, 'inventory', invId);

      await runTransaction(db, async (transaction) => {
        const invSnap = await transaction.get(invRef);
        const maxCap = selectedTour?.maxCapacity || selectedTour?.slotCapacity || 50;

        if (!invSnap.exists()) {
          transaction.set(invRef, {
            tourId: selectedTour.id,
            date: travelDate,
            timeSlot: slotKey,
            bookedCount: totalPax,
            maxCapacity: maxCap,
            tenantId,
            updatedAt: serverTimestamp()
          });
        } else {
          const currentBooked = Number(invSnap.data().bookedCount || 0);
          transaction.update(invRef, {
            bookedCount: currentBooked + totalPax,
            updatedAt: serverTimestamp()
          });
        }
      });

      // 2. Save Booking to Firestore (Sanitized)
      const bookingDocRef = doc(collection(db, 'bookings'));
      const sanitized = sanitizeFirestoreData({
        id: bookingDocRef.id,
        ...newBookingData
      });

      await setDoc(bookingDocRef, sanitized);

      const createdBooking: Booking = {
        id: bookingDocRef.id,
        ...newBookingData,
        createdAt: new Date().toISOString()
      };

      // 3. Dispatch Notifications if selected
      if (sendEmailVoucher && email.trim()) {
        try {
          await sendBookingEmail('confirmation', createdBooking);
        } catch (mailErr) {
          console.warn("Could not dispatch email:", mailErr);
        }
      }

      if (sendWhatsAppAlert && phone.trim()) {
        try {
          const defaultTemplate = "Hi {{customerName}}, your booking for {{tourTitle}} on {{date}} at {{time}} is confirmed! Ref ID: {{bookingId}}. See you soon!";
          const msg = generateBookingMessage(defaultTemplate, createdBooking);
          await sendCustomWhatsApp(phone.trim(), msg, createdBooking);
        } catch (waErr) {
          console.warn("Could not trigger WhatsApp:", waErr);
        }
      }

      setSuccessBookingId(bookingDocRef.id);
      if (onBookingCreated) {
        onBookingCreated(bookingDocRef.id);
      }
    } catch (err: any) {
      console.error("Failed to create manual booking:", err);
      alert(`Error creating booking: ${err?.message || 'Unknown error'}`);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Reset form
  const handleResetAndClose = () => {
    setActiveStep(1);
    setSuccessBookingId(null);
    setFullName('');
    setEmail('');
    setPhone('');
    setPickupAddress('');
    setHotelName('');
    setInternalNotes('');
    setSelectedAddOns([]);
    setSelectedTransportId('');
    setBypassCapacity(false);
    setCustomPriceOverride(false);
    setManualPrice(0);
    setDiscountAmount(0);
    onClose();
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 overflow-y-auto bg-slate-950/55 backdrop-blur-xs font-sans">
      <div 
        className="relative w-full max-w-4xl bg-white rounded-2xl shadow-2xl border border-slate-200 overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header Bar */}
        <div className="px-6 py-4 bg-white flex items-center justify-between border-b border-slate-200">
          <div>
            <h3 className="text-base font-semibold tracking-tight text-slate-900">
              New Reservation
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">Create walk-in, concierge, or phone reservations with real-time inventory sync.</p>
          </div>
          <button 
            type="button"
            onClick={handleResetAndClose}
            aria-label="Close modal"
            className="p-2 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition-colors cursor-pointer"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Step Indicator Bar */}
        {!successBookingId && (
          <div className="px-6 py-2.5 bg-slate-50/70 border-b border-slate-200/80 flex items-center justify-between overflow-x-auto gap-1.5 text-xs">
            {[
              { num: 1, label: 'Tour & Schedule' },
              { num: 2, label: 'Package & Guests' },
              { num: 3, label: 'Add-ons & Pickup' },
              { num: 4, label: 'Guest Details' },
              { num: 5, label: 'Payment & Dispatch' }
            ].map((step) => {
              const isPassed = activeStep > step.num;
              const isCurrent = activeStep === step.num;
              return (
                <button
                  key={step.num}
                  type="button"
                  onClick={() => setActiveStep(step.num)}
                  className={cn(
                    "flex items-center gap-2 px-3 py-1.5 rounded-lg transition-colors whitespace-nowrap cursor-pointer font-medium",
                    isCurrent 
                      ? "bg-white text-slate-900 shadow-2xs ring-1 ring-slate-200 font-semibold" 
                      : isPassed 
                        ? "text-emerald-700 hover:bg-white/60" 
                        : "text-slate-500 hover:text-slate-800 hover:bg-white/60"
                  )}
                >
                  <span className={cn(
                    "h-5 w-5 rounded-full flex items-center justify-center text-[11px] font-semibold tabular-nums",
                    isCurrent 
                      ? "bg-slate-900 text-white" 
                      : isPassed 
                        ? "bg-emerald-100 text-emerald-700" 
                        : "bg-slate-200/80 text-slate-600"
                  )}>
                    {isPassed ? "✓" : step.num}
                  </span>
                  <span>{step.label}</span>
                </button>
              );
            })}
          </div>
        )}

        {/* Body Container */}
        <div className="p-6 overflow-y-auto flex-1 space-y-6">
          {successBookingId ? (
            /* Success View */
            <div className="text-center py-8 space-y-5 max-w-md mx-auto">
              <div className="h-14 w-14 bg-emerald-50 border border-emerald-200 text-emerald-600 rounded-full flex items-center justify-center mx-auto">
                <CheckCircle2 className="h-7 w-7" />
              </div>
              <div className="space-y-1.5">
                <h3 className="text-xl font-semibold text-slate-900">Reservation Created</h3>
                <p className="text-xs text-slate-500">
                  Recorded and synced to your live dispatch schedule.
                </p>
                <div className="px-3.5 py-2 bg-slate-50 rounded-lg border border-slate-200 font-mono text-sm font-semibold text-slate-900 tracking-wider inline-block mt-2">
                  {successBookingId}
                </div>
              </div>

              <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 text-left space-y-2 text-xs">
                <div className="flex justify-between text-slate-600">
                  <span>Lead guest</span>
                  <span className="font-semibold text-slate-900">{fullName}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Tour</span>
                  <span className="font-semibold text-slate-900">{selectedTour?.title}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Departure</span>
                  <span className="font-semibold text-slate-900 tabular-nums">{travelDate} · {timeSlot}</span>
                </div>
                <div className="flex justify-between text-slate-600">
                  <span>Guests</span>
                  <span className="font-semibold text-slate-900 tabular-nums">{adults + children} pax</span>
                </div>
                <div className="flex justify-between text-slate-900 border-t border-slate-200 pt-2.5 mt-1">
                  <span className="font-semibold">Total amount</span>
                  <span className="text-sm font-semibold font-mono tabular-nums">{formatPrice(priceCalculations.finalTotal)}</span>
                </div>
              </div>

              <div className="flex justify-center pt-2">
                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="px-5 py-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold transition-colors cursor-pointer"
                >
                  Done
                </button>
              </div>
            </div>
          ) : (
            <div>
              {/* STEP 1: Tour & Schedule */}
              {activeStep === 1 && (
                <div className="space-y-5">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">Tour & Departure Schedule</h4>
                    <p className="text-xs text-slate-500 mt-0.5">Select the experience, travel date, and departure slot.</p>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-700">Tour Experience <span className="text-rose-500">*</span></label>
                    <select
                      value={selectedTourId}
                      onChange={(e) => setSelectedTourId(e.target.value)}
                      className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-xs font-medium text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 outline-none"
                    >
                      {tours.map(t => (
                        <option key={t.id} value={t.id}>
                          {t.title} ({formatPrice(t.regularPrice || 0)})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-700">Travel Date <span className="text-rose-500">*</span></label>
                      <div className="relative">
                        <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                          type="date"
                          value={travelDate}
                          min={format(new Date(), 'yyyy-MM-dd')}
                          onChange={(e) => setTravelDate(e.target.value)}
                          className="w-full h-10 pl-9 pr-3 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-700">Departure Slot</label>
                      <div className="relative">
                        <Clock className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        {selectedTour?.timeSlots && selectedTour.timeSlots.length > 0 ? (
                          <select
                            value={timeSlot}
                            onChange={(e) => setTimeSlot(e.target.value)}
                            className="w-full h-10 pl-9 pr-3 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:border-slate-900 outline-none"
                          >
                            {selectedTour.timeSlots.map(ts => (
                              <option key={ts} value={ts}>{ts}</option>
                            ))}
                          </select>
                        ) : (
                          <input
                            type="text"
                            value={timeSlot}
                            onChange={(e) => setTimeSlot(e.target.value)}
                            placeholder="e.g. 08:00 AM"
                            className="w-full h-10 pl-9 pr-3 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:border-slate-900 outline-none"
                          />
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Live Inventory Box */}
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <div className={cn(
                        "h-9 w-9 rounded-lg flex items-center justify-center border",
                        inventoryData.maxCapacity - inventoryData.bookedCount > 0 
                          ? "bg-emerald-50 text-emerald-700 border-emerald-200/70" 
                          : "bg-rose-50 text-rose-700 border-rose-200/70"
                      )}>
                        <Users className="h-4 w-4" />
                      </div>
                      <div>
                        <div className="text-xs font-semibold text-slate-900 flex items-center gap-2">
                          Live Capacity
                          {inventoryData.isLoading && <span className="text-[11px] text-slate-400 font-normal">(Checking...)</span>}
                        </div>
                        <p className="text-xs text-slate-500 tabular-nums mt-0.5">
                          Booked: <strong className="text-slate-900">{inventoryData.bookedCount}</strong> / {inventoryData.maxCapacity} spots ·{" "}
                          <span className={cn("font-semibold", inventoryData.maxCapacity - inventoryData.bookedCount > 0 ? "text-emerald-700" : "text-rose-700")}>
                            {Math.max(0, inventoryData.maxCapacity - inventoryData.bookedCount)} remaining
                          </span>
                        </p>
                      </div>
                    </div>

                    <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer self-start sm:self-auto">
                      <input
                        type="checkbox"
                        checked={bypassCapacity}
                        onChange={(e) => setBypassCapacity(e.target.checked)}
                        className="rounded border-slate-300 text-slate-900 focus:ring-slate-900 h-4 w-4"
                      />
                      <span>Override capacity limit</span>
                    </label>
                  </div>
                </div>
              )}

              {/* STEP 2: Package & Guest Count */}
              {activeStep === 2 && (
                <div className="space-y-5">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">Package & Guest Count</h4>
                    <p className="text-xs text-slate-500 mt-0.5">Choose a package tier and adjust party size.</p>
                  </div>

                  {/* Package Cards */}
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {availablePackages.map((pkg, idx) => {
                      const isSelected = pkg.name === selectedPackageName;
                      const firstTier = pkg.tiers?.[0];
                      const displayPrice = firstTier ? firstTier.adultPrice : (selectedTour?.regularPrice || 0);

                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() => setSelectedPackageName(pkg.name)}
                          className={cn(
                            "p-4 rounded-xl border transition-all cursor-pointer flex flex-col justify-between gap-3 text-left",
                            isSelected 
                              ? "border-slate-900 bg-slate-50/70 ring-1 ring-slate-900" 
                              : "border-slate-200 hover:border-slate-300 bg-white"
                          )}
                        >
                          <div className="w-full">
                            <div className="flex items-start justify-between gap-3">
                              <span className="text-sm font-semibold text-slate-900 leading-snug">{pkg.name}</span>
                              <span className="text-sm font-semibold text-slate-900 font-mono tabular-nums shrink-0">{formatPrice(displayPrice)}</span>
                            </div>
                            {(pkg.description || pkg.details) && (
                              <p className="text-xs text-slate-500 mt-1.5 line-clamp-2 leading-relaxed">{pkg.description || pkg.details}</p>
                            )}
                          </div>
                          {pkg.tiers && pkg.tiers.length > 0 && (
                            <div className="text-[11px] text-slate-500 font-medium pt-2 border-t border-slate-100 w-full flex items-center justify-between">
                              <span>{pkg.tiers.length} volume rate tiers</span>
                              {isSelected && <span className="text-slate-900 font-semibold">Selected</span>}
                            </div>
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {/* Participant Counters */}
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                    <div className="p-3.5 bg-slate-50/70 rounded-xl border border-slate-200/80 flex items-center justify-between">
                      <div>
                        <span className="text-xs font-semibold text-slate-900 block">Adults (12+)</span>
                        <span className="text-xs text-slate-500 font-mono tabular-nums">{formatPrice(priceCalculations.adultRate)} / pax</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setAdults(Math.max(1, adults - 1))}
                          aria-label="Decrease adults"
                          className="h-8 w-8 rounded-lg bg-white border border-slate-200 font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >−</button>
                        <span className="w-7 text-center font-semibold text-sm text-slate-900 tabular-nums">{adults}</span>
                        <button
                          type="button"
                          onClick={() => setAdults(adults + 1)}
                          aria-label="Increase adults"
                          className="h-8 w-8 rounded-lg bg-white border border-slate-200 font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >+</button>
                      </div>
                    </div>

                    <div className="p-3.5 bg-slate-50/70 rounded-xl border border-slate-200/80 flex items-center justify-between">
                      <div>
                        <span className="text-xs font-semibold text-slate-900 block">Children (3–11)</span>
                        <span className="text-xs text-slate-500 font-mono tabular-nums">{formatPrice(priceCalculations.childRate)} / pax</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setChildren(Math.max(0, children - 1))}
                          aria-label="Decrease children"
                          className="h-8 w-8 rounded-lg bg-white border border-slate-200 font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >−</button>
                        <span className="w-7 text-center font-semibold text-sm text-slate-900 tabular-nums">{children}</span>
                        <button
                          type="button"
                          onClick={() => setChildren(children + 1)}
                          aria-label="Increase children"
                          className="h-8 w-8 rounded-lg bg-white border border-slate-200 font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >+</button>
                      </div>
                    </div>

                    <div className="p-3.5 bg-slate-50/70 rounded-xl border border-slate-200/80 flex items-center justify-between">
                      <div>
                        <span className="text-xs font-semibold text-slate-900 block">Infants (0–2)</span>
                        <span className="text-xs text-emerald-700 font-medium">Complimentary</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <button
                          type="button"
                          onClick={() => setInfants(Math.max(0, infants - 1))}
                          aria-label="Decrease infants"
                          className="h-8 w-8 rounded-lg bg-white border border-slate-200 font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >−</button>
                        <span className="w-7 text-center font-semibold text-sm text-slate-900 tabular-nums">{infants}</span>
                        <button
                          type="button"
                          onClick={() => setInfants(infants + 1)}
                          aria-label="Increase infants"
                          className="h-8 w-8 rounded-lg bg-white border border-slate-200 font-semibold text-slate-700 hover:bg-slate-100 cursor-pointer"
                        >+</button>
                      </div>
                    </div>
                  </div>
                </div>
              )}

              {/* STEP 3: Add-ons & Pickup */}
              {activeStep === 3 && (
                <div className="space-y-5">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">Add-ons & Hotel Pickup</h4>
                    <p className="text-xs text-slate-500 mt-0.5">Configure transfer options, pickup location, and optional extras.</p>
                  </div>

                  {availableTransports.length > 0 && (
                    <div className="space-y-2">
                      <label className="text-xs font-medium text-slate-700">Transfer Option</label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        <button
                          type="button"
                          onClick={() => setSelectedTransportId('')}
                          className={cn(
                            "p-3 rounded-lg border text-xs font-medium cursor-pointer transition-all flex items-center justify-between",
                            !selectedTransportId ? "border-slate-900 bg-slate-50 ring-1 ring-slate-900 text-slate-900" : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                          )}
                        >
                          <span>Meet at Location (No Pickup)</span>
                          <span className="text-xs text-slate-500">Free</span>
                        </button>
                        {availableTransports.map((tr) => (
                          <button
                            key={tr.id}
                            type="button"
                            onClick={() => setSelectedTransportId(tr.id)}
                            className={cn(
                              "p-3 rounded-lg border text-xs font-medium cursor-pointer transition-all flex items-center justify-between",
                              selectedTransportId === tr.id ? "border-slate-900 bg-slate-50 ring-1 ring-slate-900 text-slate-900" : "border-slate-200 bg-white text-slate-700 hover:border-slate-300"
                            )}
                          >
                            <span>{tr.name}</span>
                            <span className="font-mono font-semibold tabular-nums">{formatPrice(tr.price)}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-700">Hotel / Property Name</label>
                      <input
                        type="text"
                        value={hotelName}
                        onChange={(e) => setHotelName(e.target.value)}
                        placeholder="e.g. Grand Hyatt Resort"
                        className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 focus:border-slate-900 outline-none"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-700">Pickup Address / Room</label>
                      <input
                        type="text"
                        value={pickupAddress}
                        onChange={(e) => setPickupAddress(e.target.value)}
                        placeholder="e.g. Main Lobby, Villa 4B"
                        className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 focus:border-slate-900 outline-none"
                      />
                    </div>
                  </div>

                  {tourAvailableAddOns.length > 0 && (
                    <div className="space-y-2 pt-1">
                      <label className="text-xs font-medium text-slate-700">Optional Add-ons</label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                        {tourAvailableAddOns.map((addon) => {
                          const selected = selectedAddOns.find(a => a.id === addon.id);
                          return (
                            <div
                              key={addon.id}
                              className={cn(
                                "p-3 rounded-lg border flex items-center justify-between gap-3 text-xs transition-all",
                                selected ? "border-slate-900 bg-slate-50 ring-1 ring-slate-900" : "border-slate-200 bg-white hover:border-slate-300"
                              )}
                            >
                              <div 
                                className="flex-1 cursor-pointer"
                                onClick={() => handleToggleAddOn(addon)}
                              >
                                <span className="font-semibold text-slate-900 block">{addon.name}</span>
                                <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                                  {formatPrice(addon.price)} {addon.unit ? `(${addon.unit})` : ''}
                                </span>
                              </div>
                              {selected && (
                                <div className="flex items-center gap-1.5 bg-white p-1 rounded-md border border-slate-200">
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateAddOnQty(addon.id, -1)}
                                    className="h-5 w-5 text-xs font-semibold text-slate-700 rounded hover:bg-slate-100 cursor-pointer"
                                  >−</button>
                                  <span className="w-4 text-center font-semibold text-xs tabular-nums">{selected.quantity}</span>
                                  <button
                                    type="button"
                                    onClick={() => handleUpdateAddOnQty(addon.id, 1)}
                                    className="h-5 w-5 text-xs font-semibold text-slate-700 rounded hover:bg-slate-100 cursor-pointer"
                                  >+</button>
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}

              {/* STEP 4: Customer Contact Details */}
              {activeStep === 4 && (
                <div className="space-y-5">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">Guest Contact Information</h4>
                    <p className="text-xs text-slate-500 mt-0.5">Lead passenger details for boarding manifests and automated vouchers.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-700">Lead Guest Full Name <span className="text-rose-500">*</span></label>
                      <input
                        type="text"
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder="e.g. Alex Morgan"
                        className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-xs font-medium text-slate-900 focus:border-slate-900 outline-none"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-700">Email Address</label>
                      <div className="relative">
                        <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                          type="email"
                          value={email}
                          onChange={(e) => setEmail(e.target.value)}
                          placeholder="alex@example.com"
                          className="w-full h-10 pl-9 pr-3 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:border-slate-900 outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-700">WhatsApp / Phone</label>
                      <div className="relative">
                        <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                          type="tel"
                          value={phone}
                          onChange={(e) => setPhone(e.target.value)}
                          placeholder="+1 555 010 2030"
                          className="w-full h-10 pl-9 pr-3 bg-white border border-slate-200 rounded-lg text-xs font-medium text-slate-900 focus:border-slate-900 outline-none"
                        />
                      </div>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-700">Nationality / Country</label>
                      <input
                        type="text"
                        value={country}
                        onChange={(e) => setCountry(e.target.value)}
                        placeholder="e.g. United States, Australia, Germany"
                        className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-xs font-medium text-slate-900 focus:border-slate-900 outline-none"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-700">Dietary & Accessibility Notes</label>
                    <textarea
                      rows={2}
                      value={specialRequirements}
                      onChange={(e) => setSpecialRequirements(e.target.value)}
                      placeholder="Vegetarian meals, child booster seat, mobility assistance..."
                      className="w-full bg-white border border-slate-200 rounded-lg p-3 text-xs text-slate-900 focus:border-slate-900 outline-none"
                    />
                  </div>
                </div>
              )}

              {/* STEP 5: Payment, Source & Operations */}
              {activeStep === 5 && (
                <div className="space-y-5">
                  <div>
                    <h4 className="text-sm font-semibold text-slate-900">Payment, Channel & Dispatch</h4>
                    <p className="text-xs text-slate-500 mt-0.5">Record settlement method, booking origin, and assign crew.</p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-700">Channel Source</label>
                      <select
                        value={bookingSource}
                        onChange={(e) => setBookingSource(e.target.value as any)}
                        className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-xs font-medium text-slate-900 focus:border-slate-900 outline-none"
                      >
                        <option value="Walk-in">Walk-in</option>
                        <option value="WhatsApp Direct">WhatsApp Direct</option>
                        <option value="Phone / Email">Phone / Email</option>
                        <option value="Hotel Concierge">Hotel Concierge</option>
                        <option value="OTA Offline">OTA Offline</option>
                        <option value="Travel Agent">Travel Agent</option>
                        <option value="Admin Backend">Admin Console</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-700">Payment Status</label>
                      <select
                        value={paymentStatus}
                        onChange={(e) => setPaymentStatus(e.target.value as any)}
                        className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-xs font-medium text-slate-900 focus:border-slate-900 outline-none"
                      >
                        <option value="paid">Paid in full</option>
                        <option value="unpaid">Unpaid (Pay later)</option>
                        <option value="deposit_paid">Deposit paid</option>
                        <option value="refunded">Refunded</option>
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-700">Payment Method</label>
                      <select
                        value={paymentMethod}
                        onChange={(e) => setPaymentMethod(e.target.value)}
                        className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-xs font-medium text-slate-900 focus:border-slate-900 outline-none"
                      >
                        <option value="Cash on Arrival">Cash on arrival</option>
                        <option value="Bank Transfer">Bank transfer / Wire</option>
                        <option value="Credit Card POS">Card POS terminal</option>
                        <option value="QRIS / E-Wallet">QR / Digital wallet</option>
                        <option value="PayPal">PayPal</option>
                        <option value="Wise">Wise</option>
                        <option value="Complimentary">Complimentary</option>
                      </select>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-700">Assign Guide / Driver</label>
                      <select
                        value={assignedGuideId}
                        onChange={(e) => setAssignedGuideId(e.target.value)}
                        className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-xs font-medium text-slate-900 focus:border-slate-900 outline-none"
                      >
                        <option value="">Assign later</option>
                        {allGuides.map(g => (
                          <option key={g.id} value={g.id}>
                            {g.name} ({g.whatsapp})
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-700">Internal Memo</label>
                      <input
                        type="text"
                        value={internalNotes}
                        onChange={(e) => setInternalNotes(e.target.value)}
                        placeholder="VIP partner guest, complimentary upgrade..."
                        className="w-full h-10 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 focus:border-slate-900 outline-none"
                      />
                    </div>
                  </div>

                  {/* Financial Summary */}
                  <div className="p-4 bg-slate-50 rounded-xl border border-slate-200/80 space-y-3">
                    <div className="flex items-center justify-between border-b border-slate-200/80 pb-2.5">
                      <span className="text-xs font-semibold text-slate-900">Price Breakdown</span>
                      <label className="flex items-center gap-2 text-xs font-medium text-slate-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={customPriceOverride}
                          onChange={(e) => {
                            setCustomPriceOverride(e.target.checked);
                            if (e.target.checked) setManualPrice(priceCalculations.finalTotal);
                          }}
                          className="rounded border-slate-300 text-slate-900 focus:ring-slate-900 h-4 w-4"
                        />
                        <span>Custom price override</span>
                      </label>
                    </div>

                    {customPriceOverride ? (
                      <div className="space-y-1.5">
                        <label className="text-xs font-medium text-slate-700">Agreed Total Amount</label>
                        <input
                          type="number"
                          value={manualPrice}
                          onChange={(e) => setManualPrice(Number(e.target.value))}
                          className="w-full h-10 bg-white border border-slate-300 rounded-lg px-3 text-sm font-semibold font-mono tabular-nums text-slate-900 focus:border-slate-900 outline-none"
                        />
                      </div>
                    ) : (
                      <div className="space-y-1.5 text-xs">
                        <div className="flex justify-between text-slate-600">
                          <span>Package ({adults} adults{children > 0 ? `, ${children} children` : ''})</span>
                          <span className="font-medium font-mono tabular-nums text-slate-900">{formatPrice(priceCalculations.packageTotal)}</span>
                        </div>
                        {priceCalculations.transportPrice > 0 && (
                          <div className="flex justify-between text-slate-600">
                            <span>Transfer upgrade</span>
                            <span className="font-medium font-mono tabular-nums text-slate-900">{formatPrice(priceCalculations.transportPrice)}</span>
                          </div>
                        )}
                        {priceCalculations.addOnsTotal > 0 && (
                          <div className="flex justify-between text-slate-600">
                            <span>Optional add-ons</span>
                            <span className="font-medium font-mono tabular-nums text-slate-900">{formatPrice(priceCalculations.addOnsTotal)}</span>
                          </div>
                        )}
                        <div className="flex items-center justify-between pt-1">
                          <span className="text-slate-600">Discount</span>
                          <div className="flex items-center gap-1.5">
                            <span className="text-xs text-slate-400">−</span>
                            <input
                              type="number"
                              value={discountAmount}
                              onChange={(e) => setDiscountAmount(Number(e.target.value))}
                              placeholder="0"
                              className="w-24 h-8 bg-white border border-slate-200 rounded-md px-2 text-xs font-mono font-medium text-right tabular-nums outline-none focus:border-slate-900"
                            />
                          </div>
                        </div>
                        <div className="flex justify-between text-sm font-semibold text-slate-900 pt-2.5 border-t border-slate-200">
                          <span>Total Due</span>
                          <span className="font-mono tabular-nums">{formatPrice(priceCalculations.finalTotal)}</span>
                        </div>
                      </div>
                    )}
                  </div>

                  {/* Notification Triggers */}
                  <div className="flex flex-wrap items-center gap-6 pt-1">
                    <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sendEmailVoucher}
                        onChange={(e) => setSendEmailVoucher(e.target.checked)}
                        className="rounded border-slate-300 text-slate-900 focus:ring-slate-900 h-4 w-4"
                      />
                      <span>Send email voucher to guest</span>
                    </label>

                    <label className="flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                      <input
                        type="checkbox"
                        checked={sendWhatsAppAlert}
                        onChange={(e) => setSendWhatsAppAlert(e.target.checked)}
                        className="rounded border-slate-300 text-slate-900 focus:ring-slate-900 h-4 w-4"
                      />
                      <span>Send WhatsApp confirmation</span>
                    </label>
                  </div>
                </div>
              )}
            </div>
          )}
        </div>

        {/* Footer Navigation Controls */}
        {!successBookingId && (
          <div className="px-6 py-3.5 bg-slate-50/70 border-t border-slate-200 flex items-center justify-between">
            <div>
              {activeStep > 1 ? (
                <button
                  type="button"
                  onClick={() => setActiveStep(activeStep - 1)}
                  className="px-3.5 py-2 bg-white border border-slate-200 rounded-lg text-xs font-semibold text-slate-700 hover:bg-slate-50 flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  <ArrowLeft className="h-3.5 w-3.5" /> Back
                </button>
              ) : (
                <button
                  type="button"
                  onClick={handleResetAndClose}
                  className="px-3.5 py-2 text-xs font-semibold text-slate-500 hover:text-slate-900 cursor-pointer transition-colors"
                >
                  Cancel
                </button>
              )}
            </div>

            <div className="flex items-center gap-4">
              <div className="text-right hidden sm:block">
                <span className="text-[11px] text-slate-500 block">Estimated total</span>
                <span className="text-sm font-semibold font-mono tabular-nums text-slate-900">{formatPrice(priceCalculations.finalTotal)}</span>
              </div>

              {activeStep < 5 ? (
                <button
                  type="button"
                  onClick={() => setActiveStep(activeStep + 1)}
                  className="px-5 py-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors"
                >
                  Continue <ArrowRight className="h-3.5 w-3.5" />
                </button>
              ) : (
                <button
                  type="button"
                  disabled={isSubmitting}
                  onClick={handleCreateBooking}
                  className="px-5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-colors disabled:opacity-50"
                >
                  {isSubmitting ? (
                    <>
                      <div className="h-3.5 w-3.5 border-2 border-white border-t-transparent rounded-full animate-spin" />
                      Creating reservation...
                    </>
                  ) : (
                    <>
                      <ShieldCheck className="h-4 w-4" /> Confirm Booking
                    </>
                  )}
                </button>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};

export default CreateManualBookingModal;
