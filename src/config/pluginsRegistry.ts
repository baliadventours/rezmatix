import React from 'react';
import {
  Car,
  FileCheck2,
  MessageSquare,
  Sparkles,
  CreditCard,
  QrCode,
  DollarSign,
  FileText,
  Tag,
  BarChart3,
  Bot,
  Compass,
  Radio,
  Printer,
  Globe,
  Share2,
  Calendar,
  ShieldCheck,
  Mail,
  Palette,
  KeyRound,
  Send,
  Zap,
  TrendingUp,
  Receipt,
  ScanLine,
  Sliders,
  Layers,
  LucideIcon
} from 'lucide-react';
import { SiteSettings } from '../types';

export type PluginCategory =
  | 'all'
  | 'installed'
  | 'sales'
  | 'operations'
  | 'communication'
  | 'ai'
  | 'payments'
  | 'accounting'
  | 'marketing'
  | 'distribution'
  | 'website'
  | 'hardware';

export interface TripbonePlugin {
  id: string;
  name: string;
  category: PluginCategory;
  description: string;
  badge?: 'Core' | 'Popular' | 'AI' | 'Pro' | 'BYOPG' | 'Hardware';
  icon: LucideIcon;
  isCore?: boolean;
  recommended?: boolean;
  defaultEnabled?: boolean;
  configureTarget?: {
    menu: string;
    tab?: string;
  };
  attentionCheck?: (settings: SiteSettings, paymentSettings?: any) => string | null;
}

export const CATEGORY_LABELS: Record<PluginCategory, string> = {
  all: 'All',
  installed: 'Installed',
  sales: 'Sales',
  operations: 'Operations',
  communication: 'Communication',
  ai: 'AI & Automation',
  payments: 'Payments & BYOPG',
  accounting: 'Accounting & Currency',
  marketing: 'Marketing & SEO',
  distribution: 'Distribution & OTAs',
  website: 'Website & Themes',
  hardware: 'Hardware & IoT'
};

export const PLUGINS_REGISTRY: TripbonePlugin[] = [
  // ─── RECOMMENDED & SALES ───
  {
    id: 'tour_booking',
    name: 'Direct Tour Booking Engine',
    category: 'sales',
    description: 'High-converting mobile-first checkout with calendar availability, tier pricing, and instant confirmation.',
    badge: 'Core',
    icon: Compass,
    isCore: true,
    recommended: false,
    defaultEnabled: true,
    configureTarget: { menu: 'all-tours' }
  },
  {
    id: 'car_rental',
    name: 'Car Rental & Chauffeur Fleet',
    category: 'sales',
    description: 'Complete vehicle fleet management, self-drive vs. with-driver charters, distance zones, and security deposits.',
    badge: 'Popular',
    icon: Car,
    recommended: true,
    defaultEnabled: true,
    configureTarget: { menu: 'car-rental-settings' },
    attentionCheck: (s) => (s?.carRentalModule?.enabled === false ? 'Fleet module disabled in settings' : null)
  },
  {
    id: 'coupons',
    name: 'Discounts & Promo Codes',
    category: 'sales',
    description: 'Create custom promo codes, percentage discounts, minimum spend rules, and expiry dates to drive conversions.',
    badge: 'Popular',
    icon: Tag,
    recommended: false,
    defaultEnabled: true,
    configureTarget: { menu: 'coupons' }
  },
  {
    id: 'proposal_generator',
    name: 'Interactive VIP Web Proposals',
    category: 'sales',
    description: 'Build and send stunning shareable web proposals (/proposal/:id) with custom itineraries and direct deposit checkout.',
    badge: 'Pro',
    icon: FileText,
    recommended: false,
    defaultEnabled: true,
    configureTarget: { menu: 'inquiries' }
  },
  {
    id: 'partner_portal',
    name: 'B2B Reseller & Agent Portal',
    category: 'sales',
    description: 'Empower hotel concierges, villas, and travel agents to book with exclusive net rates or commission splits.',
    badge: 'Pro',
    icon: KeyRound,
    recommended: false,
    defaultEnabled: true,
    configureTarget: { menu: 'partners' }
  },
  {
    id: 'deposit_payments',
    name: 'Split & Deposit Payments',
    category: 'sales',
    description: 'Allow guests to secure reservations with a 20%–50% upfront deposit and pay the remaining balance on arrival.',
    badge: 'Popular',
    icon: DollarSign,
    recommended: true,
    defaultEnabled: true,
    configureTarget: { menu: 'payment-settings' }
  },

  // ─── OPERATIONS & HARDWARE ───
  {
    id: 'waivers',
    name: 'Digital Safety Waivers',
    category: 'operations',
    description: 'Paperless liability waivers with mobile touch signature (/waiver/:bookingId), cloud storage, and check-in audit.',
    badge: 'Popular',
    icon: FileCheck2,
    recommended: true,
    defaultEnabled: true,
    configureTarget: { menu: 'waivers' }
  },
  {
    id: 'qr_checkin',
    name: 'QR Ticket Scanner & Mobile Check-in',
    category: 'operations',
    description: 'Scan guest QR e-tickets using mobile camera or barcode hardware to instantly mark arrivals and verify payments.',
    badge: 'Core',
    icon: QrCode,
    isCore: false,
    recommended: true,
    defaultEnabled: true,
    configureTarget: { menu: 'bookings' }
  },
  {
    id: 'rfid_checkin',
    name: 'RFID & NFC Wristband Check-in',
    category: 'hardware',
    description: 'Plug-and-play USB/Bluetooth RFID readers and Android Web NFC tap-to-verify for instant wristband and key dispatch.',
    badge: 'Hardware',
    icon: Radio,
    recommended: true,
    defaultEnabled: false,
    configureTarget: { menu: 'rfid-checkin' }
  },
  {
    id: 'driver_dispatch',
    name: 'Driver & Guide Dispatching',
    category: 'operations',
    description: 'Assign guides and chauffeurs to specific daily bookings with automated WhatsApp location & schedule alerts.',
    badge: 'Popular',
    icon: Send,
    recommended: false,
    defaultEnabled: true,
    configureTarget: { menu: 'bookings' }
  },
  {
    id: 'pos_printer',
    name: 'POS Thermal Ticket Printer',
    category: 'hardware',
    description: 'Print 58mm & 80mm ESC/POS receipts, boarding passes, and equipment vouchers directly from the desk.',
    badge: 'Hardware',
    icon: Printer,
    recommended: false,
    defaultEnabled: false,
    configureTarget: { menu: 'payment-settings' }
  },

  // ─── AI & AUTOMATION (TRIPBONE SPECIALTIES) ───
  {
    id: 'gemini_ai_magic',
    name: 'AI Tour Magic (Gemini Flash)',
    category: 'ai',
    description: 'Generate high-converting tour descriptions, structured day-by-day itineraries, inclusions, and SEO copy in seconds.',
    badge: 'AI',
    icon: Sparkles,
    recommended: true,
    defaultEnabled: true,
    configureTarget: { menu: 'all-tours' }
  },
  {
    id: 'ai_planner',
    name: 'Catalog-Grounded AI Trip Planner',
    category: 'ai',
    description: '24/7 smart assistant that drafts personalized multi-day Bali itineraries exclusively featuring your inventory.',
    badge: 'AI',
    icon: Compass,
    recommended: true,
    defaultEnabled: true,
    configureTarget: { menu: 'wb-blocks' }
  },
  {
    id: 'ai_chatbot',
    name: '24/7 Storefront AI Concierge',
    category: 'ai',
    description: 'Floating website concierge that answers guest questions about meeting points, packing lists, and pricing.',
    badge: 'AI',
    icon: Bot,
    recommended: false,
    defaultEnabled: true,
    configureTarget: { menu: 'communication' }
  },
  {
    id: 'ai_booking_extractor',
    name: 'AI Email Booking Extractor',
    category: 'ai',
    description: 'Paste raw confirmation emails or PDFs from OTAs (Viator, GetYourGuide, Klook) to auto-create reservations.',
    badge: 'AI',
    icon: ScanLine,
    recommended: false,
    defaultEnabled: true,
    configureTarget: { menu: 'import-bookings' }
  },
  {
    id: 'tinyfish_ota',
    name: 'TinyFish OTA Catalog Importer',
    category: 'distribution',
    description: '1-click scraper that ports full tour listings, galleries, and pricing from Viator or GetYourGuide into your catalog.',
    badge: 'Pro',
    icon: Zap,
    recommended: false,
    defaultEnabled: true,
    configureTarget: { menu: 'all-tours' }
  },

  // ─── COMMUNICATION & MESSAGING ───
  {
    id: 'whatsapp',
    name: 'WhatsApp Automation & Alerts',
    category: 'communication',
    description: 'Automated booking confirmations, pickup drop-pins, driver details, and waiver reminder links via WhatsApp.',
    badge: 'Popular',
    icon: MessageSquare,
    recommended: true,
    defaultEnabled: true,
    configureTarget: { menu: 'communication' },
    attentionCheck: (s) => (!s?.whatsappNumber ? 'WhatsApp business number not configured' : null)
  },
  {
    id: 'email_automations',
    name: 'Email Automations & PDF Vouchers',
    category: 'communication',
    description: 'Automated transactional emails powered by Resend/Mailjet, including branded PDF vouchers and departure notices.',
    badge: 'Core',
    icon: Mail,
    recommended: true,
    defaultEnabled: true,
    configureTarget: { menu: 'communication' },
    attentionCheck: (s) => (!s?.supportEmail ? 'Sender support email required' : null)
  },
  {
    id: 'abandoned_checkout',
    name: 'Abandoned Checkout Recovery',
    category: 'communication',
    description: 'Sends automated recovery emails and WhatsApp messages to travelers who entered details but dropped off before paying.',
    badge: 'Popular',
    icon: TrendingUp,
    recommended: true,
    defaultEnabled: true,
    configureTarget: { menu: 'communication' }
  },

  // ─── UNIVERSAL PAYMENT GATEWAYS (BYOPG) ───
  {
    id: 'stripe',
    name: 'Stripe Universal Payments',
    category: 'payments',
    description: 'Accept credit/debit cards, Apple Pay, Google Pay, and European localized payment methods with 0% extra platform fee.',
    badge: 'BYOPG',
    icon: CreditCard,
    recommended: true,
    defaultEnabled: true,
    configureTarget: { menu: 'payment-settings' },
    attentionCheck: (_, p) => {
      const cfg = p?.providerConfigs?.stripe || p?.stripe;
      return (!cfg?.publishableKey && !p?.stripePublishableKey) ? 'Stripe · connect your API keys' : null;
    }
  },
  {
    id: 'xendit',
    name: 'Xendit Southeast Asia Gateway',
    category: 'payments',
    description: 'Instant QRIS, OVO, DANA, ShopeePay, Virtual Accounts (BCA, Mandiri, BRI, BNI), and Alfamart retail counters.',
    badge: 'BYOPG',
    icon: CreditCard,
    recommended: true,
    defaultEnabled: true,
    configureTarget: { menu: 'payment-settings' },
    attentionCheck: (_, p) => {
      const cfg = p?.providerConfigs?.xendit || p?.xendit;
      return (!cfg?.secretKey && !p?.xenditSecretKey) ? 'Xendit · connect your secret key' : null;
    }
  },
  {
    id: 'midtrans',
    name: 'Midtrans Payment Gateway',
    category: 'payments',
    description: 'Snap payment popup supporting GoPay, QRIS, Indomaret, ShopeePay, and major Indonesian bank transfers.',
    badge: 'BYOPG',
    icon: CreditCard,
    recommended: false,
    defaultEnabled: true,
    configureTarget: { menu: 'payment-settings' },
    attentionCheck: (_, p) => {
      const cfg = p?.providerConfigs?.midtrans || p?.midtrans;
      return (!cfg?.serverKey && !p?.midtransServerKey) ? 'Midtrans · connect server key' : null;
    }
  },
  {
    id: 'paypal',
    name: 'PayPal & PayLater',
    category: 'payments',
    description: 'Accept PayPal balances, Venmo, and 4-installment interest-free PayLater financing for high-ticket tours.',
    badge: 'BYOPG',
    icon: CreditCard,
    recommended: false,
    defaultEnabled: true,
    configureTarget: { menu: 'payment-settings' }
  },
  {
    id: 'razorpay',
    name: 'Razorpay India Gateway',
    category: 'payments',
    description: 'Accept UPI (Google Pay, PhonePe, Paytm), RuPay, and NetBanking from travelers across India.',
    badge: 'BYOPG',
    icon: CreditCard,
    recommended: false,
    defaultEnabled: false,
    configureTarget: { menu: 'payment-settings' }
  },
  {
    id: 'bank_transfer',
    name: 'Manual Bank Transfer & Slip Verification',
    category: 'payments',
    description: 'Displays bank details at checkout with an upload field for guests to submit payment receipts for manual approval.',
    badge: 'BYOPG',
    icon: Receipt,
    recommended: false,
    defaultEnabled: true,
    configureTarget: { menu: 'payment-settings' }
  },
  {
    id: 'pay_on_arrival',
    name: 'Pay on Arrival / Cash at Basecamp',
    category: 'payments',
    description: 'Allow guests to reserve spots with zero upfront payment and settle in cash, card, or EDC terminal on arrival.',
    badge: 'BYOPG',
    icon: DollarSign,
    recommended: false,
    defaultEnabled: true,
    configureTarget: { menu: 'payment-settings' }
  },

  // ─── ACCOUNTING & FINANCE ───
  {
    id: 'currency_switcher',
    name: 'Real-Time Multi-Currency Switcher',
    category: 'accounting',
    description: 'Live automated foreign exchange conversion to USD, AUD, EUR, GBP, SGD, and IDR with zero manual updates.',
    badge: 'Popular',
    icon: DollarSign,
    recommended: true,
    defaultEnabled: true,
    configureTarget: { menu: 'payment-settings' }
  },
  {
    id: 'pdf_invoicing',
    name: 'PDF Tax Invoicing Engine',
    category: 'accounting',
    description: 'Generate and download tax-compliant PDF invoices with custom brand logo, VAT breakdown, and booking items.',
    badge: 'Core',
    icon: Receipt,
    recommended: false,
    defaultEnabled: true,
    configureTarget: { menu: 'invoices' }
  },
  {
    id: 'financial_reports',
    name: 'Financial Ledger & Revenue Analytics',
    category: 'accounting',
    description: 'Detailed analytics on revenue, cash vs. card splits, tax collected, and payout reconciliation reports.',
    badge: 'Core',
    icon: BarChart3,
    recommended: false,
    defaultEnabled: true,
    configureTarget: { menu: 'reports' }
  },

  // ─── MARKETING & SEO ───
  {
    id: 'ga4',
    name: 'Google Analytics 4 & Consent Mode v2',
    category: 'marketing',
    description: 'Full e-commerce purchase tracking, conversion funnels, and privacy-compliant Consent Mode v2 measurement.',
    badge: 'Popular',
    icon: BarChart3,
    recommended: true,
    defaultEnabled: true,
    configureTarget: { menu: 'google-analytics' }
  },
  {
    id: 'posthog',
    name: 'PostHog Session Replay & Product Analytics',
    category: 'marketing',
    description: 'Record user interactions, pinpoint drop-off friction points, and inspect live user session replays.',
    badge: 'Pro',
    icon: Zap,
    recommended: false,
    defaultEnabled: true,
    configureTarget: { menu: 'analytics' }
  },
  {
    id: 'meta_pixel',
    name: 'Meta Pixel & Facebook CAPI',
    category: 'marketing',
    description: 'Server-side and browser tracking for Instagram and Facebook retargeting campaigns.',
    badge: 'Popular',
    icon: Share2,
    recommended: false,
    defaultEnabled: false,
    configureTarget: { menu: 'google-analytics' }
  },
  {
    id: 'tripadvisor_reviews',
    name: 'TripAdvisor & External Reviews Sync',
    category: 'marketing',
    description: 'Embed verified TripAdvisor, Google Maps, and Airbnb ratings directly onto tour product pages.',
    badge: 'Popular',
    icon: ShieldCheck,
    recommended: false,
    defaultEnabled: true,
    configureTarget: { menu: 'seo' }
  },

  // ─── WEBSITE & THEMES ───
  {
    id: 'theme_engine',
    name: 'Installable Theme Engine',
    category: 'website',
    description: 'WordPress/Shopify-style theme system with 1-click import/export of theme.json templates and design presets.',
    badge: 'Pro',
    icon: Palette,
    recommended: true,
    defaultEnabled: true,
    configureTarget: { menu: 'wb-presets' }
  },
  {
    id: 'visual_cms',
    name: 'Visual On-Page CMS Editor',
    category: 'website',
    description: 'Click any headline or image on your live website to edit text and upload photos without touching code.',
    badge: 'Pro',
    icon: Sliders,
    recommended: true,
    defaultEnabled: true,
    configureTarget: { menu: 'wb-blocks' }
  },
  {
    id: 'custom_domain',
    name: 'Custom Domain & SSL Engine',
    category: 'website',
    description: 'Connect your own domain (e.g. tours.mybrand.com) with automated SSL certificate provisioning.',
    badge: 'Core',
    icon: Globe,
    recommended: true,
    defaultEnabled: true,
    configureTarget: { menu: 'custom-domain' },
    attentionCheck: (s) => (!s?.customDomain ? 'No custom domain linked' : null)
  },
  {
    id: 'pwa_app_builder',
    name: 'PWA Mobile App Generator',
    category: 'website',
    description: 'Lets guests and guides install your storefront directly onto iOS & Android home screens with offline support.',
    badge: 'Pro',
    icon: Radio,
    recommended: false,
    defaultEnabled: true,
    configureTarget: { menu: 'wb-android-builder' }
  }
];

/**
 * Robust helper to check if a plugin is currently enabled for a tenant.
 * Guarantees 100% backward compatibility for existing tenants.
 */
export function isPluginActive(
  settings: SiteSettings | null | undefined,
  pluginId: string,
  paymentSettings?: any
): boolean {
  // If explicitly configured in tenant's plugins dictionary, respect that setting
  if (settings?.plugins && typeof settings.plugins[pluginId] === 'boolean') {
    return settings.plugins[pluginId];
  }

  // Fallback to registry default
  const reg = PLUGINS_REGISTRY.find(p => p.id === pluginId);
  if (!reg) return true;

  if (reg.isCore) return true;

  // Granular legacy checks for specific plugins
  if (pluginId === 'car_rental') {
    return settings?.carRentalModule?.enabled ?? true;
  }
  if (pluginId === 'stripe') {
    return Boolean(paymentSettings?.stripeEnabled ?? paymentSettings?.providerConfigs?.stripe?.enabled ?? true);
  }
  if (pluginId === 'xendit') {
    return Boolean(paymentSettings?.xenditEnabled ?? paymentSettings?.providerConfigs?.xendit?.enabled ?? true);
  }
  if (pluginId === 'midtrans') {
    return Boolean(paymentSettings?.midtransEnabled ?? paymentSettings?.providerConfigs?.midtrans?.enabled ?? true);
  }
  if (pluginId === 'paypal') {
    return Boolean(paymentSettings?.paypalEnabled ?? paymentSettings?.providerConfigs?.paypal?.enabled ?? true);
  }

  return reg.defaultEnabled ?? true;
}
