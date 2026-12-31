import React, { useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ArrowLeft,
  Calendar,
  Users,
  Clock,
  Check,
  ChevronRight,
  ChevronDown,
  MapPin,
  Car,
  Bus,
  Plus,
  Minus,
  Tag,
  ShieldCheck,
  CreditCard,
  Wallet,
  Banknote,
  DollarSign,
  QrCode,
  Zap,
  Globe,
  Loader2,
  Copy,
  Info,
  Star,
  ExternalLink,
  Hotel,
  UserCheck,
  MessageSquare,
  X,
  FileText,
} from 'lucide-react';
import { AnimatePresence, motion } from 'motion/react';
import {
  Tour,
  TourPackage,
  AddOn,
  TransportOption,
  Coupon,
  Booking,
  PricingTier,
} from '../../types';
import { cn } from '../../lib/utils';
import FormattedPrice from '../FormattedPrice';
import SmartImage from '../SmartImage';
import BookingOptionsModal from '../TourDetails/BookingOptionsModal';
import PackageDetailsModal, { PackageDetailsTab } from '../TourDetails/PackageDetailsModal';
import { PayPalV6Container } from '../Payment/PayPalV6Container';
import { trackGAAddPaymentInfo } from '../../lib/googleAnalytics';

export type ModernPaymentMethod =
  | 'stripe'
  | 'midtrans'
  | 'xendit'
  | 'razorpay'
  | 'adyen'
  | 'wise'
  | 'card'
  | 'paypal'
  | 'bank_transfer'
  | 'pay_on_arrival';

export interface CountryCodeItem {
  name: string;
  dialCode: string;
}

export interface CheckoutSummaryData {
  packageTotal: number;
  accommodationTotal: number;
  guideTotal: number;
  transportTotal: number;
  addonsTotal: number;
  discount: number;
  agentDiscount: number;
  grandTotal: number;
  amountToPay: number;
  amountPaid: number;
}

interface CheckoutModernFlowProps {
  tour: Tour;
  tenantId: string;
  step: 'customer' | 'payment';
  onGoToStep: (nextStep: 'customer' | 'payment') => void;
  onContinueToPayment: () => void;
  date: string;
  selectedTime: string;
  adults: number;
  childrenCount: number;
  selectedPackage: TourPackage | null;
  onUpdateBookingOptions: (payload: {
    pkg: TourPackage;
    date: string;
    time: string;
    adults: number;
    children: number;
  }) => void;
  applicableTier: PricingTier | null;
  availableTransports: TransportOption[];
  selectedTransport: TransportOption | null;
  setSelectedTransport: (t: TransportOption | null) => void;
  selectedTransportType: 'meet' | 'shared' | 'private' | null;
  setSelectedTransportType: (t: 'meet' | 'shared' | 'private' | null) => void;
  selectedAccommodation: {
    accommodationId: string;
    accommodationName: string;
    category: string;
    roomTypeId: string;
    roomTypeName: string;
    price: number;
  } | null;
  setSelectedAccommodation: (acc: {
    accommodationId: string;
    accommodationName: string;
    category: string;
    roomTypeId: string;
    roomTypeName: string;
    price: number;
  } | null) => void;
  selectedGuideOption: {
    guideId: string;
    language: string;
    price: number;
  } | null;
  setSelectedGuideOption: (guide: {
    guideId: string;
    language: string;
    price: number;
  } | null) => void;
  selectedAddOns: { id: string; name: string; price: number; quantity: number }[];
  onToggleAddOn: (addon: AddOn) => void;
  onUpdateAddOnQty: (addonId: string, delta: number) => void;
  customerData: {
    fullName: string;
    email: string;
    phone: string;
    nationality: string;
    pickupAddress: string;
    specialRequirements: string;
  };
  setCustomerData: React.Dispatch<
    React.SetStateAction<{
      fullName: string;
      email: string;
      phone: string;
      nationality: string;
      pickupAddress: string;
      specialRequirements: string;
    }>
  >;
  countries: CountryCodeItem[];
  getInternationalPhone: (phone: string, countryName: string) => string;
  spotsLeft: number | null;
  isSoldOut: boolean;
  isUnderMinParticipants: boolean;
  summary: CheckoutSummaryData;
  couponInput: string;
  setCouponInput: (val: string) => void;
  appliedCoupon: Coupon | null;
  setAppliedCoupon: (c: Coupon | null) => void;
  couponError: React.ReactNode;
  isValidatingCoupon: boolean;
  handleApplyCoupon: () => void;
  paymentMethod: ModernPaymentMethod;
  setPaymentMethod: (m: ModernPaymentMethod) => void;
  paymentSettings: {
    paypalClientId?: string;
    paypalSandboxClientId?: string;
    paypalMode?: 'live' | 'sandbox';
    isPaypalEnabled?: boolean;
    creditCardEnabled?: boolean;
    isStripeEnabled?: boolean;
    isMidtransEnabled?: boolean;
    isXenditEnabled?: boolean;
    isRazorpayEnabled?: boolean;
    isAdyenEnabled?: boolean;
    isWiseEnabled?: boolean;
    isBankTransferEnabled?: boolean;
    isPayOnArrivalEnabled?: boolean;
    bankName?: string;
    accountNumber?: string;
    accountHolder?: string;
    providerConfigs?: Record<string, any>;
  } | null;
  agreedToTerms: boolean;
  setAgreedToTerms: (v: boolean) => void;
  isBooking: boolean;
  handleFinalBooking: (paymentId?: string) => Promise<void>;
  activePaypalAmount: number;
  activePaypalCurrency: string;
  safeDescription: string;
  existingBooking: Booking | null;
  selectedCurrency: string;
  formatPrice: (amt: number) => string;
  validationErrors: string[];
}

export default function CheckoutModernFlow({
  tour,
  tenantId,
  step,
  onGoToStep,
  onContinueToPayment,
  date,
  selectedTime,
  adults,
  childrenCount,
  selectedPackage,
  onUpdateBookingOptions,
  applicableTier,
  availableTransports,
  selectedTransport,
  setSelectedTransport,
  selectedTransportType,
  setSelectedTransportType,
  selectedAccommodation,
  setSelectedAccommodation,
  selectedGuideOption,
  setSelectedGuideOption,
  selectedAddOns,
  onToggleAddOn,
  onUpdateAddOnQty,
  customerData,
  setCustomerData,
  countries,
  getInternationalPhone,
  spotsLeft,
  isSoldOut,
  isUnderMinParticipants,
  summary,
  couponInput,
  setCouponInput,
  appliedCoupon,
  setAppliedCoupon,
  couponError,
  isValidatingCoupon,
  handleApplyCoupon,
  paymentMethod,
  setPaymentMethod,
  paymentSettings,
  agreedToTerms,
  setAgreedToTerms,
  isBooking,
  handleFinalBooking,
  activePaypalAmount,
  activePaypalCurrency,
  safeDescription,
  existingBooking,
  selectedCurrency,
  formatPrice,
  validationErrors,
}: CheckoutModernFlowProps) {
  const navigate = useNavigate();

  const [showEditOptionsModal, setShowEditOptionsModal] = useState(false);
  const [detailsModalState, setDetailsModalState] = useState<{
    isOpen: boolean;
    pkg: TourPackage | null;
    initialTab: PackageDetailsTab;
  }>({
    isOpen: false,
    pkg: null,
    initialTab: 'itinerary',
  });
  const [expandedAddOnId, setExpandedAddOnId] = useState<string | null>(null);
  const [showMobileSummary, setShowMobileSummary] = useState(false);
  const [showInlineItinerary, setShowInlineItinerary] = useState(false);

  const pkgItineraryStops = useMemo(() => {
    const raw = selectedPackage?.packageItinerary;
    if (!Array.isArray(raw)) return [];
    return raw.filter(
      (s) =>
        s &&
        Boolean(
          s.title?.trim() ||
            s.description?.trim() ||
            s.time?.trim() ||
            s.location?.trim() ||
            s.image?.trim()
        )
    );
  }, [selectedPackage]);

  const hasAnyItinerary =
    pkgItineraryStops.length > 0 ||
    (Array.isArray(tour.itinerary) && tour.itinerary.length > 0) ||
    (tour.tourDurationType === 'multi_day' &&
      Array.isArray(tour.multiDayItinerary) &&
      tour.multiDayItinerary.length > 0);

  const tourUrl = `/tour/${tour.slug || tour.id}`;
  const totalTravelers = adults + childrenCount;

  const formattedOptionDate = useMemo(() => {
    if (!date) return 'Select date';
    const dt = new Date(date + 'T00:00:00');
    return dt.toLocaleDateString('en-US', {
      weekday: 'short',
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });
  }, [date]);

  const formattedSidebarDate = useMemo(() => {
    if (!date) return 'Select date';
    const dt = new Date(date + 'T00:00:00');
    return dt.toLocaleDateString('en-US', {
      month: '2-digit',
      day: '2-digit',
      year: 'numeric',
    });
  }, [date]);

  const activeMeetingPoint = useMemo(() => {
    const rawMp = (selectedPackage?.meetingPoint || tour.meetingPoint || '').trim();
    const mpUrlMatch = rawMp.match(/(https?:\/\/[^\s]+)/);
    const mpUrl = mpUrlMatch ? mpUrlMatch[0].trim() : '';
    const mpTitle = rawMp
      .replace(/(https?:\/\/[^\s]+)/g, '')
      .replace(/^[\s\-,.:;]+|[\s\-,.:;]+$/g, '')
      .trim();
    const isPlaceholderMp = /^your\s+hotel$/i.test(mpTitle) && !mpUrl;
    const hasValid = Boolean(!isPlaceholderMp && (mpTitle || mpUrl));
    const effectiveUrl =
      mpUrl ||
      (mpTitle ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(mpTitle)}` : '');
    return { hasValid, title: mpTitle, url: effectiveUrl };
  }, [selectedPackage?.meetingPoint, tour.meetingPoint]);

  const enabledGateways = useMemo(
    () =>
      [
        {
          id: 'stripe' as ModernPaymentMethod,
          label: 'Credit / Debit Card (Stripe)',
          tag: 'Instant',
          icon: CreditCard,
          enabled:
            paymentSettings?.isStripeEnabled ??
            (paymentSettings?.providerConfigs?.stripe?.enabled ?? false),
        },
        {
          id: 'midtrans' as ModernPaymentMethod,
          label: 'QRIS / GoPay / Indo Banks',
          tag: 'IDR Instant',
          icon: QrCode,
          enabled:
            paymentSettings?.isMidtransEnabled ??
            (paymentSettings?.providerConfigs?.midtrans?.enabled ?? false),
        },
        {
          id: 'xendit' as ModernPaymentMethod,
          label: 'E-Wallets & Virtual Accounts',
          tag: 'Instant',
          icon: Zap,
          enabled:
            paymentSettings?.isXenditEnabled ??
            (paymentSettings?.providerConfigs?.xendit?.enabled ?? false),
        },
        {
          id: 'razorpay' as ModernPaymentMethod,
          label: 'UPI / NetBanking / Cards',
          tag: 'UPI / INR',
          icon: CreditCard,
          enabled:
            paymentSettings?.isRazorpayEnabled ??
            (paymentSettings?.providerConfigs?.razorpay?.enabled ?? false),
        },
        {
          id: 'adyen' as ModernPaymentMethod,
          label: 'Global Cards (Adyen)',
          tag: 'Global',
          icon: CreditCard,
          enabled:
            paymentSettings?.isAdyenEnabled ??
            (paymentSettings?.providerConfigs?.adyen?.enabled ?? false),
        },
        {
          id: 'wise' as ModernPaymentMethod,
          label: 'Wise (TransferWise)',
          tag: 'Low Fee',
          icon: Globe,
          enabled:
            paymentSettings?.isWiseEnabled ??
            (paymentSettings?.providerConfigs?.wise?.enabled ?? false),
        },
        {
          id: 'paypal' as ModernPaymentMethod,
          label: 'PayPal Account',
          tag: 'Popular',
          icon: Wallet,
          enabled:
            paymentSettings?.isPaypalEnabled ??
            (paymentSettings?.providerConfigs?.paypal?.enabled ?? true),
        },
        {
          id: 'card' as ModernPaymentMethod,
          label: 'Credit Card (PayPal)',
          tag: 'Major Cards',
          icon: CreditCard,
          enabled:
            paymentSettings?.creditCardEnabled ??
            (paymentSettings?.providerConfigs?.paypal?.enabled ?? true),
        },
        {
          id: 'bank_transfer' as ModernPaymentMethod,
          label: 'Manual Bank Transfer',
          tag: 'Direct',
          icon: Banknote,
          enabled:
            paymentSettings?.isBankTransferEnabled ??
            (paymentSettings?.providerConfigs?.bank_transfer?.enabled ?? true),
        },
        {
          id: 'pay_on_arrival' as ModernPaymentMethod,
          label: 'Cash on Arrival',
          tag: 'Pay Later',
          icon: DollarSign,
          enabled:
            paymentSettings?.isPayOnArrivalEnabled ??
            (paymentSettings?.providerConfigs?.pay_on_arrival?.enabled ?? true),
        },
      ].filter((m) => m.enabled),
    [paymentSettings]
  );

  const hasMultiDayAccommodations =
    tour.tourDurationType === 'multi_day' &&
    Array.isArray(tour.accommodations) &&
    tour.accommodations.length > 0;
  const hasMultiDayGuides =
    tour.tourDurationType === 'multi_day' &&
    Array.isArray(tour.multiDayGuides) &&
    tour.multiDayGuides.length > 0;
  const hasTransports = availableTransports.length > 0;
  const hasAddOns = Array.isArray(tour.addOns) && tour.addOns.length > 0;

  const isLowCapacity = spotsLeft !== null && spotsLeft > 0 && spotsLeft <= 5;
  const overCapacity = spotsLeft !== null && totalTravelers > spotsLeft;
  const adultRate = applicableTier?.adultPrice || 0;
  const childRate = applicableTier?.childPrice || 0;
  const requiresPickupAddress =
    selectedTransportType === 'shared' || selectedTransportType === 'private';

  return (
    <div className="min-h-screen bg-slate-50/70 pb-28 md:pb-16 text-left">
      {/* Slim Top Sub-Header with Back to Tour & 1-2 Stepper */}
      <div className="bg-white border-b border-slate-200/80 sticky top-0 md:top-[116px] z-40">
        <div className="container mx-auto px-4 lg:px-8 h-14 flex items-center justify-between gap-4">
          <Link
            to={tourUrl}
            className="inline-flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-600 hover:text-slate-950 transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Tour</span>
          </Link>

          <div className="flex items-center gap-2.5 tabular-nums">
            <button
              type="button"
              onClick={() => {
                if (step === 'payment') onGoToStep('customer');
              }}
              aria-label="Step 1: Traveler Details"
              className={cn(
                'h-6 w-6 rounded-full text-[11px] font-semibold flex items-center justify-center transition-colors',
                step === 'customer'
                  ? 'bg-primary text-white cursor-default'
                  : 'bg-primary/15 text-primary border border-primary/30 cursor-pointer hover:bg-primary/25'
              )}
            >
              {step === 'payment' ? <Check className="h-3 w-3 stroke-[2.5]" /> : '1'}
            </button>

            <span className="w-8 h-px bg-slate-200" />

            <span
              aria-label="Step 2: Payment"
              className={cn(
                'h-6 w-6 rounded-full text-[11px] font-semibold flex items-center justify-center transition-colors',
                step === 'payment'
                  ? 'bg-primary text-white'
                  : 'bg-slate-100 text-slate-400'
              )}
            >
              2
            </span>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <main className="container mx-auto px-4 lg:px-8 py-8 md:py-10">
        <div className="grid lg:grid-cols-12 gap-8 lg:gap-10 items-start">
          {/* LEFT COLUMN */}
          <div className="lg:col-span-7 xl:col-span-8 space-y-6">
            {validationErrors.length > 0 && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 font-medium flex items-start gap-2.5">
                <Info className="h-4 w-4 text-rose-500 shrink-0 mt-0.5" />
                <span>{validationErrors[0]}</span>
              </div>
            )}

            {/* STEP 1: Who's Traveling? + Conditional Transport & Add-ons */}
            {step === 'customer' && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-200">
                <div>
                  <h1 className="text-2xl sm:text-3xl font-bold text-slate-950 tracking-tight">
                    Who&apos;s Traveling?
                  </h1>
                  <p className="text-xs sm:text-sm text-slate-500 mt-1">
                    Your package, date, and guests are locked in. Enter your details to complete the booking.
                  </p>
                </div>

                {/* Locked Selection Summary Card */}
                <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-2xs space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400 block">
                        SELECTED OPTION
                      </span>
                      <h2 className="text-base font-bold text-slate-950 leading-snug truncate">
                        {selectedPackage?.name || tour.title}
                      </h2>
                      <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-500 font-medium tabular-nums pt-0.5">
                        <span className="inline-flex items-center gap-1.5">
                          <Calendar className="h-3.5 w-3.5 text-slate-400" />
                          {formattedOptionDate}
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <Users className="h-3.5 w-3.5 text-slate-400" />
                          {totalTravelers} Traveler{totalTravelers !== 1 ? 's' : ''}
                        </span>
                        {selectedTime && (
                          <span className="inline-flex items-center gap-1.5">
                            <Clock className="h-3.5 w-3.5 text-slate-400" />
                            {selectedTime}
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 self-start sm:self-center shrink-0">
                      {hasAnyItinerary && (
                        <button
                          type="button"
                          onClick={() => {
                            if (pkgItineraryStops.length > 0) {
                              setShowInlineItinerary((prev) => !prev);
                            } else {
                              setDetailsModalState({
                                isOpen: true,
                                pkg: selectedPackage,
                                initialTab: 'itinerary',
                              });
                            }
                          }}
                          className="px-3.5 py-2 rounded-lg border border-slate-200 bg-white hover:border-primary/40 hover:text-primary text-slate-700 text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer tabular-nums"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          <span>
                            {pkgItineraryStops.length > 0
                              ? `Itinerary (${pkgItineraryStops.length})`
                              : 'View itinerary'}
                          </span>
                          {pkgItineraryStops.length > 0 && (
                            <ChevronDown
                              className={cn(
                                'h-3.5 w-3.5 transition-transform',
                                showInlineItinerary && 'rotate-180'
                              )}
                            />
                          )}
                        </button>
                      )}
                      <button
                        type="button"
                        onClick={() => setShowEditOptionsModal(true)}
                        className="px-3.5 py-2 rounded-lg border border-primary/35 bg-primary/[0.04] hover:bg-primary/10 text-primary text-xs font-semibold transition-colors cursor-pointer"
                      >
                        Edit options
                      </button>
                    </div>
                  </div>

                  {showInlineItinerary && pkgItineraryStops.length > 0 && (
                    <div className="pt-4 border-t border-slate-100 space-y-3">
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-slate-900 tabular-nums">
                          Package itinerary ({pkgItineraryStops.length}{' '}
                          {pkgItineraryStops.length === 1 ? 'stop' : 'stops'})
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            setDetailsModalState({
                              isOpen: true,
                              pkg: selectedPackage,
                              initialTab: 'itinerary',
                            })
                          }
                          className="text-xs font-semibold text-primary hover:underline cursor-pointer"
                        >
                          Full itinerary &amp; photos
                        </button>
                      </div>
                      <div className="space-y-0">
                        {pkgItineraryStops.map((stop, sIdx) => {
                          const isLast = sIdx === pkgItineraryStops.length - 1;
                          return (
                            <div
                              key={sIdx}
                              className="relative pl-7 pb-3.5 last:pb-0 flex items-start justify-between gap-3"
                            >
                              {!isLast && (
                                <div className="absolute left-[9px] top-5 bottom-0 w-px bg-primary/25" />
                              )}
                              <div className="absolute left-0 top-0.5 h-5 w-5 rounded-full bg-primary text-white text-[10px] font-semibold flex items-center justify-center tabular-nums">
                                {sIdx + 1}
                              </div>
                              <div className="min-w-0 space-y-0.5">
                                {stop.time && (
                                  <p className="text-[11px] font-semibold text-primary tabular-nums">
                                    {stop.time}
                                  </p>
                                )}
                                <p className="text-xs font-semibold text-slate-900 leading-snug">
                                  {stop.title || `Stop ${sIdx + 1}`}
                                </p>
                                {stop.location && (
                                  <p className="text-[11px] text-slate-500">{stop.location}</p>
                                )}
                                {stop.description && (
                                  <p className="text-xs text-slate-600 leading-relaxed line-clamp-2">
                                    {stop.description}
                                  </p>
                                )}
                              </div>
                              {stop.image && (
                                <button
                                  type="button"
                                  onClick={() =>
                                    setDetailsModalState({
                                      isOpen: true,
                                      pkg: selectedPackage,
                                      initialTab: 'itinerary',
                                    })
                                  }
                                  aria-label={`View ${stop.title || 'stop'} itinerary photo`}
                                  className="h-11 w-14 rounded-lg overflow-hidden border border-slate-200/80 shrink-0 bg-slate-100 cursor-pointer"
                                >
                                  <img
                                    src={stop.image}
                                    alt={stop.title || `Stop ${sIdx + 1}`}
                                    className="h-full w-full object-cover"
                                    referrerPolicy="no-referrer"
                                  />
                                </button>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>

                {(isSoldOut || overCapacity || isUnderMinParticipants) && (
                  <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs text-rose-700 font-medium flex items-center justify-between gap-3">
                    <div className="flex items-center gap-2">
                      <Info className="h-4 w-4 text-rose-500 shrink-0" />
                      <span>
                        {isSoldOut
                          ? 'Selected departure date/time is sold out. Please pick another date.'
                          : overCapacity
                            ? `Only ${spotsLeft} spot(s) remaining for this date/time.`
                            : 'Current guest count is below the minimum required for this package.'}
                      </span>
                    </div>
                    <button
                      type="button"
                      onClick={() => setShowEditOptionsModal(true)}
                      className="text-xs font-semibold underline shrink-0 cursor-pointer"
                    >
                      Change
                    </button>
                  </div>
                )}

                {/* Conditional Multi-Day Accommodations & Guides (Above Traveler Details) */}
                {(hasMultiDayAccommodations || hasMultiDayGuides) && (
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-5">
                    {hasMultiDayAccommodations && (
                      <div className="space-y-3">
                        <div className="flex items-center gap-2">
                          <Hotel className="h-4 w-4 text-primary" />
                          <h3 className="text-sm font-semibold text-slate-950">
                            Hotel &amp; Room Arrangement
                          </h3>
                        </div>
                        <div className="grid sm:grid-cols-2 gap-3">
                          {tour.accommodations!.map((acc) => {
                            const isAccSelected = selectedAccommodation?.accommodationId === acc.id;
                            return (
                              <div
                                key={acc.id}
                                className={cn(
                                  'rounded-xl border p-3.5 space-y-2.5 transition-all',
                                  isAccSelected
                                    ? 'border-primary bg-primary/[0.03] ring-1 ring-inset ring-primary/25'
                                    : 'border-slate-200/90 bg-white'
                                )}
                              >
                                <div>
                                  <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                                    {acc.category}
                                  </span>
                                  <p className="text-xs sm:text-sm font-semibold text-slate-950 mt-0.5">
                                    {acc.name}
                                  </p>
                                </div>
                                {acc.roomTypes && acc.roomTypes.length > 0 && (
                                  <div className="space-y-1.5 pt-2 border-t border-slate-100">
                                    {acc.roomTypes.map((rt) => {
                                      const isRoomSelected =
                                        isAccSelected && selectedAccommodation?.roomTypeId === rt.id;
                                      return (
                                        <button
                                          key={rt.id}
                                          type="button"
                                          onClick={() =>
                                            setSelectedAccommodation({
                                              accommodationId: acc.id,
                                              accommodationName: acc.name,
                                              category: acc.category,
                                              roomTypeId: rt.id,
                                              roomTypeName: rt.name,
                                              price: rt.price,
                                            })
                                          }
                                          className={cn(
                                            'w-full text-left px-3 py-2 rounded-lg border text-xs flex items-center justify-between transition-colors cursor-pointer tabular-nums',
                                            isRoomSelected
                                              ? 'border-primary bg-primary/10 text-slate-950 font-semibold'
                                              : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                                          )}
                                        >
                                          <span className="truncate">{rt.name}</span>
                                          <span className={cn('font-semibold shrink-0', isRoomSelected ? 'text-primary' : 'text-slate-900')}>
                                            +<FormattedPrice amount={rt.price} />
                                          </span>
                                        </button>
                                      );
                                    })}
                                  </div>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    )}

                    {hasMultiDayGuides && (
                      <div className={cn('space-y-3', hasMultiDayAccommodations && 'pt-4 border-t border-slate-100')}>
                        <div className="flex items-center gap-2">
                          <UserCheck className="h-4 w-4 text-primary" />
                          <h3 className="text-sm font-semibold text-slate-950">
                            Tour Guide Language
                          </h3>
                        </div>
                        <div className="grid sm:grid-cols-3 gap-2.5">
                          {tour.multiDayGuides!.map((guide) => {
                            const isSelected = selectedGuideOption?.guideId === guide.id;
                            return (
                              <button
                                key={guide.id}
                                type="button"
                                onClick={() =>
                                  setSelectedGuideOption({
                                    guideId: guide.id,
                                    language: guide.language,
                                    price: guide.price || 0,
                                  })
                                }
                                className={cn(
                                  'px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer tabular-nums',
                                  isSelected
                                    ? 'border-primary bg-primary/[0.04] ring-1 ring-inset ring-primary/25'
                                    : 'border-slate-200/90 bg-white hover:border-slate-300'
                                )}
                              >
                                <span className="text-xs font-semibold text-slate-900">
                                  {guide.language}
                                </span>
                                <span className="text-xs font-semibold text-slate-700 shrink-0">
                                  {guide.price === 0 ? 'Included' : <span>+<FormattedPrice amount={guide.price} /></span>}
                                </span>
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Conditional Transportation Options Card (Above Traveler Details) */}
                {hasTransports && (
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
                    <div className="flex items-center justify-between gap-2">
                      <div>
                        <h3 className="text-sm sm:text-base font-semibold text-slate-950">
                          Transportation Option
                        </h3>
                        <p className="text-xs text-slate-500 mt-0.5">
                          Select your pickup or meeting arrangement for {totalTravelers} traveler{totalTravelers !== 1 ? 's' : ''}.
                        </p>
                      </div>
                    </div>

                    <div className="grid sm:grid-cols-3 gap-3">
                      {/* Own Transport */}
                      {availableTransports.some((t) => t.type === 'meet') &&
                        (() => {
                          const meetOpt = availableTransports.find((t) => t.type === 'meet');
                          const isSelected = selectedTransportType === 'meet';
                          return (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedTransportType('meet');
                                if (meetOpt) setSelectedTransport(meetOpt);
                                setCustomerData((prev) => ({
                                  ...prev,
                                  pickupAddress:
                                    selectedPackage?.meetingPoint ||
                                    tour.meetingPoint ||
                                    'Meet directly at our adventure basecamp.',
                                }));
                              }}
                              className={cn(
                                'rounded-xl border p-3.5 text-left flex flex-col justify-between gap-2.5 transition-all cursor-pointer',
                                isSelected
                                  ? 'border-primary bg-primary/[0.035] ring-1 ring-inset ring-primary/25'
                                  : 'border-slate-200/90 bg-white hover:border-slate-300'
                              )}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <MapPin className={cn('h-4 w-4 shrink-0', isSelected ? 'text-primary' : 'text-slate-400')} />
                                  <span className="text-xs sm:text-sm font-semibold text-slate-950">
                                    Own Transport
                                  </span>
                                </div>
                                <span
                                  className={cn(
                                    'h-4 w-4 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5',
                                    isSelected ? 'border-primary bg-primary' : 'border-slate-300'
                                  )}
                                >
                                  {isSelected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                                </span>
                              </div>
                              <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-100">
                                <span className="text-slate-500">Meet on location</span>
                                <span className="font-semibold text-primary">Free</span>
                              </div>
                            </button>
                          );
                        })()}

                      {/* Shared Transfer */}
                      {availableTransports.some((t) => t.type === 'shared') &&
                        (() => {
                          const sharedOpt = availableTransports.find((t) => t.type === 'shared');
                          const isSelected = selectedTransportType === 'shared';
                          return (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedTransportType('shared');
                                if (sharedOpt) setSelectedTransport(sharedOpt);
                                setCustomerData((prev) => {
                                  const activeMp =
                                    selectedPackage?.meetingPoint ||
                                    tour.meetingPoint ||
                                    'Meet directly at our adventure basecamp.';
                                  const wasMp =
                                    prev.pickupAddress === activeMp ||
                                    prev.pickupAddress === tour.meetingPoint ||
                                    prev.pickupAddress === 'Meet directly at our adventure basecamp.';
                                  return {
                                    ...prev,
                                    pickupAddress: wasMp ? '' : prev.pickupAddress,
                                  };
                                });
                              }}
                              className={cn(
                                'rounded-xl border p-3.5 text-left flex flex-col justify-between gap-2.5 transition-all cursor-pointer',
                                isSelected
                                  ? 'border-primary bg-primary/[0.035] ring-1 ring-inset ring-primary/25'
                                  : 'border-slate-200/90 bg-white hover:border-slate-300'
                              )}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <Bus className={cn('h-4 w-4 shrink-0', isSelected ? 'text-primary' : 'text-slate-400')} />
                                  <span className="text-xs sm:text-sm font-semibold text-slate-950">
                                    Shared Transfer
                                  </span>
                                </div>
                                <span
                                  className={cn(
                                    'h-4 w-4 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5',
                                    isSelected ? 'border-primary bg-primary' : 'border-slate-300'
                                  )}
                                >
                                  {isSelected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                                </span>
                              </div>
                              <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-100 tabular-nums">
                                <span className="text-slate-500">Hotel pickup</span>
                                <span className="font-semibold text-slate-950">
                                  {sharedOpt ? `${formatPrice(sharedOpt.price)}/pax` : 'Available'}
                                </span>
                              </div>
                            </button>
                          );
                        })()}

                      {/* Private Transfer */}
                      {availableTransports.some((t) => t.type === 'private') &&
                        (() => {
                          const pOpts = availableTransports.filter((t) => t.type === 'private');
                          const matchingCars = pOpts.filter(
                            (t) =>
                              t.maxCapacity === undefined ||
                              t.maxCapacity === null ||
                              totalTravelers <= t.maxCapacity
                          );
                          const lowest =
                            matchingCars.length > 0
                              ? Math.min(...matchingCars.map((c) => c.price))
                              : Math.min(...pOpts.map((c) => c.price));
                          const isSelected = selectedTransportType === 'private';

                          return (
                            <button
                              type="button"
                              onClick={() => {
                                setSelectedTransportType('private');
                                const best = matchingCars[0] || pOpts[0];
                                if (best) setSelectedTransport(best);
                                setCustomerData((prev) => {
                                  const activeMp =
                                    selectedPackage?.meetingPoint ||
                                    tour.meetingPoint ||
                                    'Meet directly at our adventure basecamp.';
                                  const wasMp =
                                    prev.pickupAddress === activeMp ||
                                    prev.pickupAddress === tour.meetingPoint ||
                                    prev.pickupAddress === 'Meet directly at our adventure basecamp.';
                                  return {
                                    ...prev,
                                    pickupAddress: wasMp ? '' : prev.pickupAddress,
                                  };
                                });
                              }}
                              className={cn(
                                'rounded-xl border p-3.5 text-left flex flex-col justify-between gap-2.5 transition-all cursor-pointer',
                                isSelected
                                  ? 'border-primary bg-primary/[0.035] ring-1 ring-inset ring-primary/25'
                                  : 'border-slate-200/90 bg-white hover:border-slate-300'
                              )}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <Car className={cn('h-4 w-4 shrink-0', isSelected ? 'text-primary' : 'text-slate-400')} />
                                  <span className="text-xs sm:text-sm font-semibold text-slate-950">
                                    Private Transfer
                                  </span>
                                </div>
                                <span
                                  className={cn(
                                    'h-4 w-4 rounded-full border-2 flex items-center justify-center shrink-0 mt-0.5',
                                    isSelected ? 'border-primary bg-primary' : 'border-slate-300'
                                  )}
                                >
                                  {isSelected && <span className="h-1.5 w-1.5 rounded-full bg-white" />}
                                </span>
                              </div>
                              <div className="flex items-center justify-between text-[11px] pt-1 border-t border-slate-100 tabular-nums">
                                <span className="text-slate-500">Dedicated car</span>
                                <span className="font-semibold text-slate-950">
                                  {lowest > 0 ? `From ${formatPrice(lowest)}/car` : 'Available'}
                                </span>
                              </div>
                            </button>
                          );
                        })()}
                    </div>

                    {/* Private Vehicle Sub-Selection */}
                    {selectedTransportType === 'private' &&
                      (() => {
                        const matchingCars = availableTransports.filter(
                          (t) =>
                            t.type === 'private' &&
                            (t.maxCapacity === undefined ||
                              t.maxCapacity === null ||
                              totalTravelers <= t.maxCapacity)
                        );
                        if (matchingCars.length <= 1) return null;
                        return (
                          <div className="pt-2 border-t border-slate-100 space-y-2">
                            <span className="text-[11px] font-medium text-slate-500 block">
                              Select vehicle type
                            </span>
                            <div className="grid sm:grid-cols-2 gap-2.5">
                              {matchingCars.map((car) => {
                                const isCarSelected = selectedTransport?.id === car.id;
                                return (
                                  <button
                                    key={car.id}
                                    type="button"
                                    onClick={() => setSelectedTransport(car)}
                                    className={cn(
                                      'px-3.5 py-2.5 rounded-xl border text-left flex items-center justify-between gap-2 transition-all cursor-pointer tabular-nums',
                                      isCarSelected
                                        ? 'border-primary bg-primary/[0.04] ring-1 ring-inset ring-primary/25'
                                        : 'border-slate-200 bg-slate-50/50 hover:border-slate-300'
                                    )}
                                  >
                                    <div>
                                      <p className="text-xs font-semibold text-slate-950">{car.name}</p>
                                      {car.maxCapacity && (
                                        <p className="text-[10px] text-slate-500">
                                          Up to {car.maxCapacity} passengers
                                        </p>
                                      )}
                                    </div>
                                    <span className="text-xs font-semibold text-slate-950">
                                      <FormattedPrice amount={car.price} />
                                    </span>
                                  </button>
                                );
                              })}
                            </div>
                          </div>
                        );
                      })()}

                    {/* Meeting point / pickup note */}
                    {selectedTransportType === 'meet' && activeMeetingPoint.hasValid && (
                      <div className="rounded-xl bg-slate-50 border border-slate-200/80 px-3.5 py-2.5 text-xs text-slate-700 flex items-start gap-2">
                        <MapPin className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                        <div>
                          <span className="font-semibold text-slate-900">Meeting point: </span>
                          <a
                            href={activeMeetingPoint.url}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="font-medium text-primary hover:underline inline-flex items-center gap-1"
                          >
                            <span>{activeMeetingPoint.title || 'View on Google Maps'}</span>
                            <ExternalLink className="h-3 w-3 shrink-0" />
                          </a>
                        </div>
                      </div>
                    )}
                  </div>
                )}

                {/* Conditional Add-on Extras Card (Above Traveler Details) */}
                {hasAddOns && (
                  <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-6 shadow-2xs space-y-4">
                    <div>
                      <h3 className="text-sm sm:text-base font-semibold text-slate-950">
                        Add-on Extras
                      </h3>
                      <p className="text-xs text-slate-500 mt-0.5">
                        Optional upgrades to customize your trip.
                      </p>
                    </div>

                    <div className="grid sm:grid-cols-2 gap-3">
                      {tour.addOns!.map((addon) => {
                        const activeItem = selectedAddOns.find((a) => a.id === addon.id);
                        const isSelected = Boolean(activeItem);
                        const isExpanded = expandedAddOnId === addon.id;

                        return (
                          <div
                            key={addon.id}
                            className={cn(
                              'rounded-xl border p-3.5 transition-all flex flex-col justify-between gap-2.5',
                              isSelected
                                ? 'border-primary bg-primary/[0.03] ring-1 ring-inset ring-primary/25'
                                : 'border-slate-200/90 bg-white hover:border-slate-300'
                            )}
                          >
                            <div className="flex items-start justify-between gap-2">
                              <div className="flex items-start gap-2.5 min-w-0">
                                <button
                                  type="button"
                                  aria-label={isSelected ? `Remove ${addon.name}` : `Add ${addon.name}`}
                                  onClick={() => onToggleAddOn(addon)}
                                  className={cn(
                                    'h-4 w-4 rounded border-2 flex items-center justify-center shrink-0 mt-0.5 cursor-pointer transition-colors',
                                    isSelected
                                      ? 'bg-primary border-primary text-white'
                                      : 'border-slate-300 bg-white hover:border-slate-400'
                                  )}
                                >
                                  {isSelected && <Check className="h-3 w-3 stroke-[3]" />}
                                </button>
                                <div className="min-w-0">
                                  <p className="text-xs sm:text-sm font-semibold text-slate-950 leading-snug">
                                    {addon.name}
                                  </p>
                                  <p className="text-xs text-slate-600 font-medium mt-0.5 tabular-nums">
                                    <FormattedPrice amount={addon.price} />{' '}
                                    <span className="text-slate-400 font-normal">/ {addon.unit}</span>
                                  </p>
                                </div>
                              </div>

                              {addon.description && (
                                <button
                                  type="button"
                                  aria-label={`Details for ${addon.name}`}
                                  onClick={() =>
                                    setExpandedAddOnId(isExpanded ? null : addon.id)
                                  }
                                  className="p-1 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer shrink-0"
                                >
                                  <Info className="h-3.5 w-3.5" />
                                </button>
                              )}
                            </div>

                            {isExpanded && addon.description && (
                              <p className="text-[11px] text-slate-600 bg-slate-50 rounded-lg p-2.5 border border-slate-200/70 leading-relaxed">
                                {addon.description}
                              </p>
                            )}

                            {isSelected && activeItem && (
                              <div className="flex items-center justify-between pt-2 border-t border-slate-100">
                                <span className="text-[11px] text-slate-500 font-medium">
                                  Quantity
                                </span>
                                <div className="inline-flex items-center gap-2 tabular-nums">
                                  <button
                                    type="button"
                                    aria-label={`Decrease ${addon.name}`}
                                    onClick={() => onUpdateAddOnQty(addon.id, -1)}
                                    className="h-6 w-6 rounded-md border border-slate-200 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
                                  >
                                    <Minus className="h-3 w-3" />
                                  </button>
                                  <span className="text-xs font-semibold text-slate-950 w-4 text-center">
                                    {activeItem.quantity}
                                  </span>
                                  <button
                                    type="button"
                                    aria-label={`Increase ${addon.name}`}
                                    onClick={() => onUpdateAddOnQty(addon.id, 1)}
                                    className="h-6 w-6 rounded-md border border-slate-200 bg-white flex items-center justify-center text-slate-700 hover:bg-slate-50 cursor-pointer"
                                  >
                                    <Plus className="h-3 w-3" />
                                  </button>
                                </div>
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}

                {/* Traveler Details Form Card */}
                <div className="bg-white rounded-2xl border border-slate-200/90 p-5 sm:p-7 shadow-2xs space-y-5">
                  <div className="space-y-1.5">
                    <label htmlFor="modern-full-name" className="text-xs font-semibold text-slate-700 block">
                      Full Name <span className="text-rose-500">*</span>
                    </label>
                    <input
                      id="modern-full-name"
                      type="text"
                      required
                      value={customerData.fullName}
                      onChange={(e) =>
                        setCustomerData((prev) => ({ ...prev, fullName: e.target.value }))
                      }
                      placeholder="e.g. John Doe"
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-950 placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none transition-all"
                    />
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="modern-email" className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
                        Email Address <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="modern-email"
                        type="email"
                        required
                        value={customerData.email}
                        onChange={(e) =>
                          setCustomerData((prev) => ({ ...prev, email: e.target.value }))
                        }
                        placeholder="you@example.com"
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-950 placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none transition-all"
                      />
                    </div>

                    <div className="space-y-1.5">
                      <label htmlFor="modern-nationality" className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
                        Nationality <span className="text-rose-500">*</span>
                      </label>
                      <select
                        id="modern-nationality"
                        required
                        value={customerData.nationality}
                        onChange={(e) =>
                          setCustomerData((prev) => ({ ...prev, nationality: e.target.value }))
                        }
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-950 focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none transition-all"
                      >
                        <option value="">Select Country</option>
                        {countries.map((c) => (
                          <option key={c.name} value={c.name}>
                            {c.name} {c.dialCode ? `(${c.dialCode})` : ''}
                          </option>
                        ))}
                      </select>
                    </div>
                  </div>

                  <div className="grid sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label htmlFor="modern-phone" className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block">
                        Phone / WhatsApp Number <span className="text-rose-500">*</span>
                      </label>
                      <input
                        id="modern-phone"
                        type="tel"
                        required
                        value={customerData.phone}
                        onChange={(e) =>
                          setCustomerData((prev) => ({ ...prev, phone: e.target.value }))
                        }
                        placeholder="e.g. 081238363366"
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-950 placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none transition-all"
                      />
                      {customerData.phone && customerData.nationality && (
                        <p className="text-[11px] text-slate-500 tabular-nums">
                          WhatsApp voucher format:{' '}
                          <span className="font-mono font-semibold text-slate-800">
                            {getInternationalPhone(customerData.phone, customerData.nationality)}
                          </span>
                        </p>
                      )}
                    </div>

                    <div className="space-y-1.5">
                      <label
                        htmlFor="modern-pickup"
                        className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 inline-flex items-center gap-1"
                      >
                        <MapPin className="h-3 w-3 text-primary" />
                        <span>Hotel / Pickup Address</span>
                        {requiresPickupAddress && <span className="text-rose-500">*</span>}
                      </label>
                      <input
                        id="modern-pickup"
                        type="text"
                        required={requiresPickupAddress}
                        value={customerData.pickupAddress}
                        onChange={(e) =>
                          setCustomerData((prev) => ({
                            ...prev,
                            pickupAddress: e.target.value,
                          }))
                        }
                        placeholder="Hotel name or villa area (e.g. Ubud, Seminyak)"
                        className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-950 placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none transition-all"
                      />
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label
                      htmlFor="modern-notes"
                      className="text-[11px] font-semibold uppercase tracking-wider text-slate-500 block"
                    >
                      Special Requirements (Optional)
                    </label>
                    <textarea
                      id="modern-notes"
                      rows={3}
                      value={customerData.specialRequirements}
                      onChange={(e) =>
                        setCustomerData((prev) => ({
                          ...prev,
                          specialRequirements: e.target.value,
                        }))
                      }
                      placeholder="Allergies, child seats, dietary preferences..."
                      className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-medium text-slate-950 placeholder:text-slate-400 focus:border-primary focus:ring-2 focus:ring-primary/15 focus:outline-none transition-all resize-none"
                    />
                  </div>
                </div>

                {/* Desktop Footer CTA Row */}
                <div className="hidden md:flex items-center justify-between pt-2">
                  <button
                    type="button"
                    onClick={() => navigate(tourUrl)}
                    className="text-sm font-medium text-slate-600 hover:text-slate-950 transition-colors cursor-pointer"
                  >
                    Back to Tour
                  </button>

                  <button
                    type="button"
                    disabled={isSoldOut || overCapacity || isUnderMinParticipants}
                    onClick={onContinueToPayment}
                    className="bg-primary hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed text-white px-7 py-3.5 rounded-xl font-semibold text-sm inline-flex items-center gap-2 shadow-xs transition-all cursor-pointer"
                  >
                    <span>
                      {isSoldOut
                        ? 'Sold Out'
                        : overCapacity
                          ? 'Not Enough Spots'
                          : isUnderMinParticipants
                            ? 'Under Min Travelers'
                            : 'Continue To Payment'}
                    </span>
                    <ChevronRight className="h-4 w-4" />
                  </button>
                </div>
              </div>
            )}

            {/* STEP 2: Payment */}
            {step === 'payment' && (
              <div className="space-y-6 animate-in fade-in slide-in-from-bottom-2 duration-200">
                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2">
                  <div>
                    <h1 className="text-2xl sm:text-3xl font-bold text-slate-950 tracking-tight">
                      Choose how to pay
                    </h1>
                    <p className="text-xs sm:text-sm text-slate-500 mt-1">
                      All transactions are secure and encrypted.
                    </p>
                  </div>
                  <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-800 text-xs font-semibold border border-emerald-200/80 self-start sm:self-auto">
                    <ShieldCheck className="h-4 w-4 text-emerald-600" />
                    <span>256-Bit SSL Encrypted</span>
                  </div>
                </div>

                {/* Enabled Gateways */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {enabledGateways.map((method) => {
                    const isSelected = paymentMethod === method.id;
                    const Icon = method.icon;
                    return (
                      <div
                        key={method.id}
                        onClick={() => {
                          setPaymentMethod(method.id);
                          try {
                            trackGAAddPaymentInfo({
                              tourTitle: tour.title || 'Tour Booking',
                              totalAmount: summary.amountToPay || summary.grandTotal || 0,
                              paymentType: method.label || method.id,
                              currency: selectedCurrency || 'USD',
                            });
                          } catch (e) {
                            console.warn('[Analytics] Payment selection notice:', e);
                          }
                        }}
                        className={cn(
                          'p-4 rounded-xl border transition-all cursor-pointer flex items-center justify-between gap-3 select-none',
                          isSelected
                            ? 'border-primary bg-primary/[0.035] ring-1 ring-inset ring-primary/25 shadow-2xs'
                            : 'border-slate-200/90 bg-white hover:border-slate-300'
                        )}
                      >
                        <div className="flex items-center gap-3 min-w-0">
                          <div
                            className={cn(
                              'h-9 w-9 rounded-xl flex items-center justify-center shrink-0 border transition-colors',
                              isSelected
                                ? 'bg-primary/10 text-primary border-primary/20'
                                : 'bg-slate-100/90 text-slate-600 border-slate-200/60'
                            )}
                          >
                            <Icon className="h-4 w-4" />
                          </div>
                          <div className="min-w-0">
                            <p className="font-semibold text-xs sm:text-sm text-slate-950 truncate leading-snug">
                              {method.label}
                            </p>
                            {method.tag && (
                              <span
                                className={cn(
                                  'text-[11px] font-medium',
                                  isSelected ? 'text-primary font-semibold' : 'text-slate-500'
                                )}
                              >
                                {method.tag}
                              </span>
                            )}
                          </div>
                        </div>

                        <div
                          className={cn(
                            'h-4 w-4 rounded-full border-2 flex items-center justify-center shrink-0 transition-all',
                            isSelected ? 'border-primary bg-primary' : 'border-slate-300 bg-white'
                          )}
                        >
                          {isSelected && <div className="h-1.5 w-1.5 rounded-full bg-white" />}
                        </div>
                      </div>
                    );
                  })}
                </div>

                {/* Gateway Instructions Cards */}
                {paymentMethod === 'pay_on_arrival' && (
                  <div className="bg-emerald-50/50 rounded-xl p-5 border border-emerald-200 space-y-3">
                    <div className="flex items-center gap-3 text-emerald-950">
                      <div className="h-8 w-8 rounded-lg bg-emerald-100 flex items-center justify-center">
                        <DollarSign className="h-4 w-4 text-emerald-800" />
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-emerald-950">Cash on Arrival</h4>
                        <p className="text-xs text-emerald-700">
                          Pay directly to our guide or driver on the tour date
                        </p>
                      </div>
                    </div>
                    <div className="text-xs text-emerald-900 leading-relaxed bg-white p-3 rounded-lg border border-emerald-100 tabular-nums">
                      Please prepare{' '}
                      <span className="font-bold text-slate-950">
                        {formatPrice(summary.grandTotal)}
                      </span>{' '}
                      in cash (IDR or USD equivalent) on the day of your tour.
                    </div>
                  </div>
                )}

                {paymentMethod === 'wise' && (
                  <div className="bg-white rounded-xl p-5 border border-slate-200/90 space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-lg bg-slate-100 flex items-center justify-center">
                        <Globe className="h-4 w-4 text-slate-700" />
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-slate-950">
                          Wise (TransferWise) Bank Transfer
                        </h4>
                        <p className="text-xs text-slate-500">
                          Mid-market exchange rate &amp; low transfer fees
                        </p>
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-0.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Payment Destination
                        </span>
                        <p className="font-semibold text-slate-950 text-xs sm:text-sm">
                          {paymentSettings?.bankName || 'Wise Account'} (
                          {paymentSettings?.accountHolder || 'Tour Operator'})
                        </p>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-0.5 tabular-nums">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Amount To Transfer
                        </span>
                        <p className="font-bold text-base text-slate-950">
                          <FormattedPrice amount={summary.amountToPay} />
                        </p>
                      </div>
                    </div>
                  </div>
                )}

                {paymentMethod === 'bank_transfer' && paymentSettings && (
                  <div className="bg-white rounded-xl p-5 border border-slate-200/90 space-y-4">
                    <div className="flex items-center gap-3">
                      <div className="h-8 w-8 rounded-lg bg-slate-100 flex items-center justify-center">
                        <Banknote className="h-4 w-4 text-slate-700" />
                      </div>
                      <div>
                        <h4 className="font-bold text-sm text-slate-950">Direct Bank Transfer</h4>
                        <p className="text-xs text-slate-500">
                          Deposit directly to our merchant bank account
                        </p>
                      </div>
                    </div>
                    <div className="grid sm:grid-cols-2 gap-3">
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-0.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Bank Name
                        </span>
                        <p className="font-semibold text-slate-950 text-xs sm:text-sm">
                          {paymentSettings.bankName || 'N/A'}
                        </p>
                      </div>
                      <div className="bg-slate-50 p-3 rounded-xl border border-slate-200/80 space-y-0.5">
                        <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider">
                          Account Number
                        </span>
                        <div className="flex items-center justify-between gap-2">
                          <span className="font-mono font-bold text-xs sm:text-sm text-slate-950">
                            {paymentSettings.accountNumber || 'N/A'}
                          </span>
                          {paymentSettings.accountNumber && (
                            <button
                              type="button"
                              onClick={() => {
                                navigator.clipboard.writeText(paymentSettings.accountNumber || '');
                                alert('Account number copied to clipboard!');
                              }}
                              className="px-2 py-0.5 rounded bg-white border border-slate-200 hover:bg-slate-100 text-slate-800 text-[10px] font-bold inline-flex items-center gap-1 cursor-pointer"
                            >
                              <Copy className="h-2.5 w-2.5" /> Copy
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                )}

                {/* Terms Agreement */}
                <div
                  onClick={() => setAgreedToTerms(!agreedToTerms)}
                  className="flex items-center gap-3 p-4 bg-white rounded-xl border border-slate-200/90 shadow-2xs cursor-pointer hover:bg-slate-50/50 transition-colors"
                >
                  <button
                    type="button"
                    aria-label="Agree to Terms and Conditions"
                    className={cn(
                      'h-5 w-5 rounded-md border-2 flex items-center justify-center transition-all shrink-0 cursor-pointer',
                      agreedToTerms
                        ? 'bg-primary border-primary text-white'
                        : 'border-slate-300 bg-white'
                    )}
                  >
                    {agreedToTerms && <Check className="h-3.5 w-3.5 stroke-[3]" />}
                  </button>
                  <p className="text-xs text-slate-600">
                    By continuing, I agree to the{' '}
                    <Link
                      to="/pages/terms-and-conditions"
                      target="_blank"
                      onClick={(e) => e.stopPropagation()}
                      className="text-slate-950 font-semibold underline hover:text-primary"
                    >
                      Terms &amp; Conditions
                    </Link>{' '}
                    and Cancellation Policy.
                  </p>
                </div>

                {/* Step 2 Navigation & Payment CTA */}
                <div className="flex flex-col gap-4 pt-2">
                  <div className="hidden md:flex items-center justify-between">
                    <button
                      type="button"
                      onClick={() => onGoToStep('customer')}
                      className="text-sm font-medium text-slate-600 hover:text-slate-950 transition-colors cursor-pointer"
                    >
                      &larr; Back to Details
                    </button>

                    {(paymentMethod === 'bank_transfer' ||
                      paymentMethod === 'pay_on_arrival' ||
                      paymentMethod === 'wise' ||
                      paymentMethod === 'stripe' ||
                      paymentMethod === 'midtrans' ||
                      paymentMethod === 'xendit' ||
                      paymentMethod === 'razorpay' ||
                      paymentMethod === 'adyen' ||
                      summary.grandTotal <= 0) && (
                      <button
                        type="button"
                        onClick={() => handleFinalBooking()}
                        disabled={isBooking || !agreedToTerms}
                        className="bg-primary hover:opacity-95 disabled:opacity-45 disabled:cursor-not-allowed text-white px-8 py-3.5 rounded-xl font-semibold text-sm inline-flex items-center gap-2 shadow-xs transition-all cursor-pointer"
                      >
                        {isBooking ? (
                          <Loader2 className="h-4 w-4 animate-spin" />
                        ) : (
                          <>
                            <span>
                              {paymentMethod === 'stripe' && 'Pay with Credit Card (Stripe)'}
                              {paymentMethod === 'midtrans' && 'Pay with Midtrans (QRIS/E-Wallet)'}
                              {paymentMethod === 'xendit' && 'Pay with Xendit (E-Wallet/VA)'}
                              {paymentMethod === 'razorpay' && 'Pay with Razorpay (UPI/Card)'}
                              {paymentMethod === 'adyen' && 'Pay with Adyen'}
                              {paymentMethod === 'wise' && 'Complete Wise Booking'}
                              {(paymentMethod === 'bank_transfer' ||
                                paymentMethod === 'pay_on_arrival' ||
                                summary.grandTotal <= 0) &&
                                'Confirm and Pay'}
                            </span>
                            <Check className="h-4 w-4 stroke-[2.5]" />
                          </>
                        )}
                      </button>
                    )}
                  </div>

                  {paymentMethod !== 'bank_transfer' &&
                    paymentMethod !== 'pay_on_arrival' &&
                    paymentMethod !== 'wise' &&
                    paymentMethod !== 'stripe' &&
                    paymentMethod !== 'midtrans' &&
                    paymentMethod !== 'xendit' &&
                    paymentMethod !== 'razorpay' &&
                    paymentMethod !== 'adyen' &&
                    summary.grandTotal > 0 && (
                      <div
                        className={cn(
                          'w-full relative z-0 min-h-[140px] flex flex-col transition-opacity',
                          !agreedToTerms && 'opacity-50 pointer-events-none'
                        )}
                      >
                        {!agreedToTerms && (
                          <p className="text-xs font-semibold text-amber-700 mb-3">
                            Please agree to Terms &amp; Conditions above
                          </p>
                        )}
                        <PayPalV6Container
                          tenantId={tenantId || 'global'}
                          clientId={paymentSettings?.paypalClientId || ''}
                          sandboxClientId={paymentSettings?.paypalSandboxClientId || ''}
                          mode={paymentSettings?.paypalMode || 'live'}
                          amount={activePaypalAmount}
                          currency={activePaypalCurrency}
                          description={safeDescription}
                          bookingId={existingBooking?.id || `bk_${Date.now()}`}
                          agreedToTerms={agreedToTerms}
                          onSuccess={async (orderId, captureId) => {
                            await handleFinalBooking(captureId || orderId);
                          }}
                          onError={(err) => {
                            console.warn('[PayPal Error]', err);
                          }}
                        />
                      </div>
                    )}
                </div>
              </div>
            )}
          </div>

          {/* RIGHT COLUMN: Sticky Order Summary & Consultation Card */}
          <div className="hidden lg:block lg:col-span-5 xl:col-span-4">
            <div className="sticky top-28 space-y-5">
              <div className="bg-white rounded-2xl border border-slate-200/90 overflow-hidden shadow-xs">
                {/* Hero Image Header */}
                <div className="relative h-44 w-full bg-slate-200 overflow-hidden">
                  <SmartImage
                    src={tour.gallery?.[0] || tour.featuredImage || ''}
                    alt={tour.title}
                    className="h-full w-full object-cover"
                    aspectRatio="auto"
                  />
                  <div className="absolute inset-0 bg-gradient-to-t from-slate-950/85 via-slate-950/25 to-transparent" />
                  <div className="absolute bottom-3.5 left-4 right-4 space-y-1.5">
                    <div className="flex items-center gap-2">
                      <span className="inline-block px-2 py-0.5 rounded bg-primary text-white text-[10px] font-bold uppercase tracking-wider">
                        EXPERIENCE
                      </span>
                      {tour.rating && (
                        <span className="inline-flex items-center gap-1 text-xs font-semibold text-white tabular-nums">
                          <Star className="h-3 w-3 fill-amber-400 text-amber-400" />
                          {tour.rating}
                        </span>
                      )}
                    </div>
                    <h3 className="text-base font-bold text-white leading-snug line-clamp-2">
                      {tour.title}
                    </h3>
                  </div>
                </div>

                <div className="p-5 space-y-5">
                  {/* Spots Available Pill */}
                  <div
                    className={cn(
                      'rounded-xl px-3.5 py-2.5 flex items-center gap-2 text-xs font-semibold tracking-wide border tabular-nums',
                      isSoldOut || overCapacity
                        ? 'bg-rose-50 text-rose-700 border-rose-200/80'
                        : isLowCapacity
                          ? 'bg-amber-50 text-amber-800 border-amber-200/80'
                          : 'bg-amber-50/55 text-slate-700 border-amber-200/60'
                    )}
                  >
                    <Check
                      className={cn(
                        'h-3.5 w-3.5 shrink-0',
                        isSoldOut || overCapacity ? 'text-rose-600' : 'text-primary'
                      )}
                    />
                    <span className="uppercase">
                      {isSoldOut
                        ? 'SOLD OUT FOR SELECTED DATE'
                        : `${spotsLeft ?? 999} SPOTS AVAILABLE`}
                    </span>
                  </div>

                  {/* Date & Travelers Summary */}
                  <div className="grid grid-cols-2 gap-3 pb-4 border-b border-slate-100 tabular-nums">
                    <div className="flex items-start gap-2.5">
                      <Calendar className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="text-[11px] text-slate-400 font-medium block">Date</span>
                        <span className="text-xs font-bold text-slate-950 block truncate">
                          {formattedSidebarDate}
                        </span>
                      </div>
                    </div>

                    <div className="flex items-start gap-2.5">
                      <Users className="h-4 w-4 text-primary shrink-0 mt-0.5" />
                      <div className="min-w-0">
                        <span className="text-[11px] text-slate-400 font-medium block">
                          Travelers
                        </span>
                        <span className="text-xs font-bold text-slate-950 block truncate">
                          {totalTravelers} Total
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Package Price & Breakdown */}
                  <div className="space-y-3 tabular-nums">
                    <div>
                      <span className="text-[11px] font-medium text-slate-400 block">
                        Package Price
                      </span>
                      <p className="text-sm font-bold text-slate-950 leading-snug mt-0.5">
                        {selectedPackage?.name || tour.title}
                      </p>
                    </div>

                    <div className="space-y-2 text-xs">
                      {adults > 0 && (
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-slate-700 font-medium">Adults (x{adults})</p>
                            <p className="text-[11px] font-semibold text-primary">
                              <FormattedPrice amount={adultRate} /> / person
                            </p>
                          </div>
                          <span className="font-semibold text-slate-950">
                            <FormattedPrice amount={adultRate * adults} />
                          </span>
                        </div>
                      )}

                      {childrenCount > 0 && (
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <p className="text-slate-700 font-medium">
                              Children (x{childrenCount})
                            </p>
                            <p className="text-[11px] font-semibold text-primary">
                              <FormattedPrice amount={childRate} /> / person
                            </p>
                          </div>
                          <span className="font-semibold text-slate-950">
                            <FormattedPrice amount={childRate * childrenCount} />
                          </span>
                        </div>
                      )}

                      {summary.accommodationTotal > 0 && selectedAccommodation && (
                        <div className="flex items-center justify-between gap-3 text-slate-600">
                          <span className="truncate">
                            Hotel ({selectedAccommodation.accommodationName})
                          </span>
                          <span className="font-semibold text-slate-950 shrink-0">
                            <FormattedPrice amount={summary.accommodationTotal} />
                          </span>
                        </div>
                      )}

                      {summary.guideTotal > 0 && selectedGuideOption && (
                        <div className="flex items-center justify-between gap-3 text-slate-600">
                          <span className="truncate">
                            {selectedGuideOption.language} Guide
                          </span>
                          <span className="font-semibold text-slate-950 shrink-0">
                            <FormattedPrice amount={summary.guideTotal} />
                          </span>
                        </div>
                      )}

                      {summary.transportTotal > 0 && (
                        <div className="flex items-center justify-between gap-3 text-slate-600">
                          <span className="truncate">
                            Transport ({selectedTransport?.name})
                          </span>
                          <span className="font-semibold text-slate-950 shrink-0">
                            <FormattedPrice amount={summary.transportTotal} />
                          </span>
                        </div>
                      )}

                      {summary.addonsTotal > 0 && (
                        <div className="flex items-center justify-between gap-3 text-slate-600">
                          <span>Add-on extras</span>
                          <span className="font-semibold text-slate-950 shrink-0">
                            <FormattedPrice amount={summary.addonsTotal} />
                          </span>
                        </div>
                      )}

                      {summary.discount > 0 && (
                        <div className="flex items-center justify-between gap-3 text-emerald-700 font-semibold">
                          <span>Discount</span>
                          <span>-<FormattedPrice amount={summary.discount} /></span>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Total Estimate */}
                  <div className="pt-4 border-t border-slate-100 flex items-center justify-between gap-3 tabular-nums">
                    <div>
                      <p className="text-sm font-bold text-slate-950">Total Estimate</p>
                      <p className="text-[11px] text-slate-400">All taxes included</p>
                    </div>
                    <div className="flex items-center gap-2.5">
                      <span className="text-2xl font-bold text-primary tracking-tight">
                        <FormattedPrice amount={summary.grandTotal} />
                      </span>
                    </div>
                  </div>

                  {/* Coupon Section */}
                  <div className="pt-4 border-t border-slate-100 space-y-2.5">
                    <div className="flex items-center gap-1.5 text-[11px] font-bold uppercase tracking-wider text-slate-700">
                      <Tag className="h-3.5 w-3.5 text-primary" />
                      <span>HAVE A COUPON?</span>
                    </div>

                    {appliedCoupon ? (
                      <div className="flex items-center justify-between bg-primary/[0.05] border border-primary/25 rounded-xl px-3 py-2.5">
                        <div className="flex items-center gap-1.5 text-xs font-semibold text-primary">
                          <Check className="h-3.5 w-3.5" />
                          <span>{appliedCoupon.code} applied</span>
                        </div>
                        <button
                          type="button"
                          onClick={() => setAppliedCoupon(null)}
                          className="text-xs font-semibold text-rose-600 hover:underline cursor-pointer"
                        >
                          Remove
                        </button>
                      </div>
                    ) : (
                      <div className="flex gap-2">
                        <input
                          type="text"
                          placeholder="CODE"
                          value={couponInput}
                          onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                          className="flex-1 rounded-xl border border-slate-200 bg-slate-50/70 px-3.5 py-2.5 text-xs font-semibold uppercase text-slate-950 placeholder:text-slate-400 focus:border-primary focus:bg-white focus:outline-none transition-all"
                        />
                        <button
                          type="button"
                          onClick={handleApplyCoupon}
                          disabled={isValidatingCoupon || !couponInput}
                          className="px-4 py-2.5 rounded-xl bg-slate-500 hover:bg-slate-700 disabled:bg-slate-200 disabled:text-slate-400 text-white text-xs font-semibold transition-colors cursor-pointer"
                        >
                          {isValidatingCoupon ? (
                            <Loader2 className="h-3.5 w-3.5 animate-spin" />
                          ) : (
                            'Apply'
                          )}
                        </button>
                      </div>
                    )}

                    {couponError && (
                      <p className="text-xs text-rose-600 font-medium">{couponError}</p>
                    )}
                  </div>
                </div>
              </div>

              {/* Need Consultation Dark Card */}
              <div className="bg-slate-950 text-white rounded-2xl p-6 space-y-3 shadow-xs">
                <div className="h-9 w-9 rounded-xl bg-white/10 text-amber-400 flex items-center justify-center">
                  <MessageSquare className="h-4 w-4" />
                </div>
                <div className="space-y-1">
                  <h3 className="text-base font-semibold tracking-tight">Need Consultation?</h3>
                  <p className="text-xs text-slate-400 leading-relaxed">
                    Our local experts are available 24/7 to help you refine your itinerary.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => window.dispatchEvent(new Event('chat:toggle'))}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-amber-400 hover:text-amber-300 transition-colors cursor-pointer pt-0.5"
                >
                  <span>Chat With Us Now</span>
                  <ChevronRight className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        </div>
      </main>

      {/* Mobile Sticky Bottom Bar */}
      <div className="fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 px-4 py-3 lg:hidden">
        <div className="flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => setShowMobileSummary(true)}
            className="text-left min-w-0 cursor-pointer"
          >
            <span className="text-[11px] font-medium text-slate-500 flex items-center gap-1">
              <span>Total Estimate</span>
              <ChevronDown className="h-3 w-3 rotate-180" />
            </span>
            <span className="text-lg font-bold text-primary tabular-nums block truncate">
              <FormattedPrice amount={summary.grandTotal} />
            </span>
          </button>

          {step === 'customer' ? (
            <button
              type="button"
              disabled={isSoldOut || overCapacity || isUnderMinParticipants}
              onClick={onContinueToPayment}
              className="px-5 py-3 rounded-xl bg-primary hover:opacity-95 disabled:opacity-45 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer shrink-0"
            >
              <span>Continue To Payment</span>
              <ChevronRight className="h-4 w-4" />
            </button>
          ) : (
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => onGoToStep('customer')}
                className="px-3 py-3 rounded-xl border border-slate-200 text-xs font-semibold text-slate-700 cursor-pointer"
              >
                Back
              </button>
              {(paymentMethod === 'bank_transfer' ||
                paymentMethod === 'pay_on_arrival' ||
                paymentMethod === 'wise' ||
                paymentMethod === 'stripe' ||
                paymentMethod === 'midtrans' ||
                paymentMethod === 'xendit' ||
                paymentMethod === 'razorpay' ||
                paymentMethod === 'adyen' ||
                summary.grandTotal <= 0) && (
                <button
                  type="button"
                  onClick={() => handleFinalBooking()}
                  disabled={isBooking || !agreedToTerms}
                  className="px-5 py-3 rounded-xl bg-primary hover:opacity-95 disabled:opacity-45 text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {isBooking ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <span>Confirm &amp; Pay</span>
                  )}
                </button>
              )}
            </div>
          )}
        </div>
      </div>

      {/* Mobile Summary Drawer */}
      <AnimatePresence>
        {showMobileSummary && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[105] bg-slate-950/55 lg:hidden"
            onClick={() => setShowMobileSummary(false)}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              onClick={(e) => e.stopPropagation()}
              className="absolute bottom-0 left-0 right-0 bg-white rounded-t-2xl p-5 max-h-[85vh] overflow-y-auto space-y-4"
            >
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <h3 className="text-base font-bold text-slate-950">Order summary</h3>
                <button
                  type="button"
                  aria-label="Close summary"
                  onClick={() => setShowMobileSummary(false)}
                  className="h-8 w-8 rounded-full flex items-center justify-center text-slate-500 hover:bg-slate-100 cursor-pointer"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>

              <div className="space-y-2 text-xs tabular-nums">
                <p className="font-semibold text-sm text-slate-950">
                  {selectedPackage?.name || tour.title}
                </p>
                <p className="text-slate-500">
                  {formattedOptionDate} &middot; {totalTravelers} traveler
                  {totalTravelers !== 1 ? 's' : ''}
                  {selectedTime ? ` · ${selectedTime}` : ''}
                </p>

                <div className="pt-2 space-y-1.5 border-t border-slate-100">
                  {adults > 0 && (
                    <div className="flex justify-between">
                      <span className="text-slate-600">
                        Adults (x{adults}) @ <FormattedPrice amount={adultRate} />
                      </span>
                      <span className="font-semibold text-slate-950">
                        <FormattedPrice amount={adultRate * adults} />
                      </span>
                    </div>
                  )}
                  {childrenCount > 0 && (
                    <div className="flex justify-between">
                      <span className="text-slate-600">
                        Children (x{childrenCount}) @ <FormattedPrice amount={childRate} />
                      </span>
                      <span className="font-semibold text-slate-950">
                        <FormattedPrice amount={childRate * childrenCount} />
                      </span>
                    </div>
                  )}
                  {summary.transportTotal > 0 && (
                    <div className="flex justify-between">
                      <span className="text-slate-600">Transport ({selectedTransport?.name})</span>
                      <span className="font-semibold text-slate-950">
                        <FormattedPrice amount={summary.transportTotal} />
                      </span>
                    </div>
                  )}
                  {summary.addonsTotal > 0 && (
                    <div className="flex justify-between">
                      <span className="text-slate-600">Add-ons</span>
                      <span className="font-semibold text-slate-950">
                        <FormattedPrice amount={summary.addonsTotal} />
                      </span>
                    </div>
                  )}
                  {summary.discount > 0 && (
                    <div className="flex justify-between text-emerald-700 font-semibold">
                      <span>Discount</span>
                      <span>-<FormattedPrice amount={summary.discount} /></span>
                    </div>
                  )}
                </div>

                {/* Mobile Coupon Box */}
                <div className="pt-3 border-t border-slate-100">
                  {appliedCoupon ? (
                    <div className="flex items-center justify-between bg-primary/[0.05] border border-primary/25 rounded-xl px-3 py-2">
                      <span className="font-semibold text-primary">{appliedCoupon.code} applied</span>
                      <button
                        type="button"
                        onClick={() => setAppliedCoupon(null)}
                        className="text-rose-600 font-semibold underline cursor-pointer"
                      >
                        Remove
                      </button>
                    </div>
                  ) : (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="COUPON CODE"
                        value={couponInput}
                        onChange={(e) => setCouponInput(e.target.value.toUpperCase())}
                        className="flex-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold uppercase"
                      />
                      <button
                        type="button"
                        onClick={handleApplyCoupon}
                        disabled={isValidatingCoupon || !couponInput}
                        className="px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-semibold disabled:opacity-40 cursor-pointer"
                      >
                        Apply
                      </button>
                    </div>
                  )}
                  {couponError && <p className="text-rose-600 mt-1">{couponError}</p>}
                </div>

                <div className="pt-3 border-t border-slate-200 flex items-center justify-between text-base font-bold text-slate-950">
                  <span>Total Estimate</span>
                  <span className="text-primary text-xl">
                    <FormattedPrice amount={summary.grandTotal} />
                  </span>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Edit Options Modal (Reused BookingOptionsModal) */}
      <BookingOptionsModal
        isOpen={showEditOptionsModal}
        onClose={() => setShowEditOptionsModal(false)}
        tour={tour}
        selectedPackage={selectedPackage}
        onSelectPackage={() => {}}
        date={date}
        selectedTime={selectedTime}
        adults={adults}
        childrenCount={childrenCount}
        onOpenPackageDetails={(pkg) =>
          setDetailsModalState({ isOpen: true, pkg, initialTab: 'itinerary' })
        }
        onConfirm={(payload) => {
          onUpdateBookingOptions(payload);
          setShowEditOptionsModal(false);
        }}
        confirmLabel="Update options"
      />

      {/* Package Details Modal when triggered from inside Edit options */}
      <PackageDetailsModal
        isOpen={detailsModalState.isOpen}
        onClose={() => setDetailsModalState((prev) => ({ ...prev, isOpen: false }))}
        tour={tour}
        pkg={detailsModalState.pkg}
        initialTab={detailsModalState.initialTab}
        onSelectPackage={(pkg) => {
          onUpdateBookingOptions({
            pkg,
            date,
            time: selectedTime,
            adults,
            children: childrenCount,
          });
          setDetailsModalState((prev) => ({ ...prev, isOpen: false }));
        }}
      />
    </div>
  );
}
