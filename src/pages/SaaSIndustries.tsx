import React, { useState, useEffect } from 'react';
import { Link, useParams, useNavigate } from 'react-router-dom';
import { Helmet } from 'react-helmet-async';
import {
  Bike,
  Anchor,
  Utensils,
  Compass,
  Key,
  Mountain,
  CheckCircle2,
  ArrowRight,
  ArrowUpRight,
  ShieldCheck,
  Zap,
  ChevronRight,
  ArrowLeft,
  Globe,
  Radio,
  Layers,
  TrendingUp,
  Check,
  X,
} from 'lucide-react';

interface WorkflowStep {
  step: string;
  title: string;
  mechanism: string;
  outcome: string;
}

interface IndustryMetric {
  value: string;
  label: string;
  detail: string;
}

interface CompetitorPoint {
  capability: string;
  rezmatix: string;
  tourtify: string;
  legacyOta: string;
}

interface Industry {
  id: string;
  slugs: string[];
  name: string;
  shortName: string;
  badge: string;
  icon: React.ElementType;
  tagline: string;
  description: string;
  keyFeatures: string[];
  painPointsSolved: string[];
  workflowBlueprint: WorkflowStep[];
  metrics: IndustryMetric[];
  octoChannels: string[];
  recommendedTheme: string;
  recommendedPlugins: string[];
  comparisonRows: CompetitorPoint[];
  sampleSiteTitle: string;
  sampleTenantSubdomain: string;
  previewStats: { label: string; value: string }[];
  metaTitle: string;
  metaDesc: string;
}

const INDUSTRIES_DATA: Industry[] = [
  {
    id: 'atv-offroad',
    slugs: ['atv-offroad', 'atv-adventure', 'atv', 'quad-bikes', 'buggy-tours'],
    name: 'ATV, Quad Bike & Off-Road Operators',
    shortName: 'ATV & Off-Road',
    badge: 'Quad Bikes, UTV Buggies & Dirt Bike Trails',
    icon: Bike,
    tagline:
      'Eliminate paper waivers, sync Single vs Tandem quad inventory across OTAs, and automate base-camp check-in.',
    description:
      'Purpose-built for high-volume quad bike, UTV buggy, and dirt bike operators. Replace morning clipboard chaos with mobile QR digital liability waivers, real-time Single vs Tandem unit inventory across Viator & GetYourGuide via OCTO API, and NFC wristband gate scanning.',
    keyFeatures: [
      'Single Rider vs Tandem Quad shared-fleet inventory deduction',
      'Mobile Digital Liability Waiver signed prior to hotel pickup',
      'RFID / NFC waterproof wristband assignment at base camp',
      'Automated WhatsApp driver dispatch with live hotel pin coordinates',
      'Real-time OCTO API v2 slot sync with Viator, GetYourGuide & Klook',
      'GoPro & drone action-photo bundle upsells at checkout',
    ],
    painPointsSolved: [
      'No more paper waiver clipboards delaying 08:30 AM trail departures',
      'Prevents double-booking quad fleets when Viator & direct bookings collide',
      'Automates driver assignment and hotel transfer routes the night before',
    ],
    workflowBlueprint: [
      {
        step: '01',
        title: 'Direct or OCTO OTA Reservation',
        mechanism:
          'Guest books Single or Tandem ATV slot on your storefront or via GetYourGuide/Viator OCTO webhook.',
        outcome: 'Exact quad inventory is decremented across all channels in under 400ms.',
      },
      {
        step: '02',
        title: 'Pre-Arrival Digital Waiver & Pickup Dispatch',
        mechanism:
          'Automated WhatsApp message sends unique /waiver/:bookingId link and assigned driver contact.',
        outcome: '100% of riders arrive at base camp with liability waivers already signed.',
      },
      {
        step: '03',
        title: 'RFID Wristband Tap & Helmet Allocation',
        mechanism:
          'Front desk scans guest QR or taps NFC wristband on the RFID Check-In Desk.',
        outcome: 'Check-in time drops from 14 minutes per group to 12 seconds.',
      },
      {
        step: '04',
        title: 'Post-Ride Action Media & Review Trigger',
        mechanism:
          'System dispatches Google Drive media link + automated TripAdvisor/Google review link.',
        outcome: '3.4x higher 5-star review velocity within 2 hours of trail completion.',
      },
    ],
    metrics: [
      {
        value: '12 sec',
        label: 'Base-Camp Check-In',
        detail: 'Down from 14 mins with pre-signed mobile waivers & NFC tap',
      },
      {
        value: '0%',
        label: 'Direct Booking Fee',
        detail: 'Keep 100% of direct website checkout & GoPro add-on revenue',
      },
      {
        value: '+38%',
        label: 'Add-On Upsell Lift',
        detail: 'From GoPro video, locker & private transfer checkout bundles',
      },
    ],
    octoChannels: ['Viator', 'GetYourGuide', 'Klook', 'Headout'],
    recommendedTheme: 'Jungle Pulse (High-Octane Dark Theme)',
    recommendedPlugins: [
      'Digital Waiver & e-Sign',
      'RFID & NFC Check-In Desk',
      'OTA Channel Manager (OCTO)',
      'WhatsApp Cloud Automation',
    ],
    comparisonRows: [
      {
        capability: 'Single vs Tandem Quad Shared Fleet Sync',
        rezmatix: 'Native unit-level deduction + OCTO sync',
        tourtify: 'Basic ticket count only',
        legacyOta: 'Manual extranet allotment',
      },
      {
        capability: 'Mobile Digital Liability Waivers',
        rezmatix: 'Built-in w/ PDF archive & QR check-in',
        tourtify: 'Requires 3rd-party waiver add-on',
        legacyOta: 'Charges per-waiver fee',
      },
      {
        capability: 'RFID / NFC Wristband Gate Check-In',
        rezmatix: 'Native WebNFC + USB Wedge Scanner',
        tourtify: 'Not supported',
        legacyOta: 'Enterprise custom hardware only',
      },
      {
        capability: 'Direct Checkout Commission Fee',
        rezmatix: '0% Platform Commission',
        tourtify: 'Tier-gated / transaction fees',
        legacyOta: '6% Online Booking Fee',
      },
    ],
    sampleSiteTitle: 'Bali ATV Jungle Quad & Buggy Adventure',
    sampleTenantSubdomain: 'baliadventours',
    previewStats: [
      { label: '08:30 Wave', value: '18 / 20 Quads' },
      { label: 'Waivers Signed', value: '100%' },
      { label: 'Direct Share', value: '74%' },
    ],
    metaTitle: 'Booking System & Website Builder for ATV & Quad Bike Operators | Rezmatix',
    metaDesc:
      'Streamline ATV quad bike bookings, digital safety waivers, RFID wristband check-in, and OCTO OTA sync with zero booking fees.',
  },
  {
    id: 'boat-charters',
    slugs: ['boat-charters', 'boat', 'cruises', 'yacht-charter', 'diving-snorkeling'],
    name: 'Boat Charters, Yachts & Marine Operators',
    shortName: 'Boat Charters & Marine',
    badge: 'Yachts, Catamarans, Fast Boats & Dive Centers',
    icon: Anchor,
    tagline:
      'One-click Harbor Master manifests, private vs shared cabin pricing, and weather reschedule automation.',
    description:
      'Engineered for island-hopping fast boats, luxury catamaran charters, and scuba dive centers. Generate compliant Coast Guard & Harbor Master passenger manifests automatically, support dual private-vessel vs shared-seat pricing, and sync live berth availability via OCTO API.',
    keyFeatures: [
      'One-click Port Authority & Harbor Master passenger manifest export (Passport, Nationality, Age)',
      'Dual Private Charter (whole vessel) vs Shared Seat availability locking',
      'Bulk weather & tide reschedule notifications via WhatsApp & Email',
      'Dietary restriction, fin size & PADI certification intake at checkout',
      'Split-payment deposits (30% charter retainer online, 70% prior to boarding)',
      'B2B PDF Charter Proposal Generator for VIP yacht inquiries',
    ],
    painPointsSolved: [
      'Eliminates manual Excel passenger manifest typing at the pier at 06:30 AM',
      'Automatically blocks shared-seat sales the moment a private charter is booked',
      'Prevents refund disputes during swell warnings with 1-click date transfer links',
    ],
    workflowBlueprint: [
      {
        step: '01',
        title: 'Vessel or Cabin Selection',
        mechanism:
          'Guest selects Shared Snorkeling Seat or Full Private Yacht Charter with custom catering add-ons.',
        outcome: 'Hull availability locks across direct website and connected OCTO resellers.',
      },
      {
        step: '02',
        title: 'Passenger Manifest & Gear Intake',
        mechanism:
          'Checkout & post-booking portal collects passport numbers, nationalities, fin sizes, and allergies.',
        outcome: 'Harbor Master manifest PDF is 100% ready 24 hours before departure.',
      },
      {
        step: '03',
        title: 'Pier Boarding & QR Verification',
        mechanism: 'Deck crew scans mobile boarding passes at the marina dock gate.',
        outcome: 'Real-time headcount verification ensures zero left-behind passengers.',
      },
      {
        step: '04',
        title: 'VIP Charter Proposal & Repeat Upsell',
        mechanism:
          'Send interactive /proposal/:id itineraries to luxury concierges and villa managers.',
        outcome: 'Closes high-ticket $2,500+ private yacht charters 2.8x faster.',
      },
    ],
    metrics: [
      {
        value: '1-Click',
        label: 'Port Authority Manifest',
        detail: 'Instant export with passport, nationality & emergency contact',
      },
      {
        value: '$0',
        label: 'Charter Commission',
        detail: 'Save $150–$400 per private yacht booking vs 6% OTA engines',
      },
      {
        value: '100%',
        label: 'Hull Conflict Protection',
        detail: 'Private charter immediately blocks shared seat inventory',
      },
    ],
    octoChannels: ['Viator', 'GetYourGuide', 'Klook', 'TourRadar'],
    recommendedTheme: 'Azure Horizon (Coastal & Marine Preset)',
    recommendedPlugins: [
      'B2B Proposal & Itinerary Builder',
      'Digital Waiver & e-Sign',
      'OTA Channel Manager (OCTO)',
      'PDF Invoice & Tax Ledger',
    ],
    comparisonRows: [
      {
        capability: 'Shared Seat vs Private Charter Mutual Lock',
        rezmatix: 'Automatic hull-level cross-blocking',
        tourtify: 'Manual calendar blocking required',
        legacyOta: 'Requires separate product listings',
      },
      {
        capability: 'Harbor Master Passport Manifest Export',
        rezmatix: '1-Click CSV/PDF port compliance export',
        tourtify: 'Generic guest list only',
        legacyOta: 'Custom report building required',
      },
      {
        capability: 'Luxury B2B Yacht Proposal Generator',
        rezmatix: 'Included (/proposal/:id interactive link)',
        tourtify: 'Not available',
        legacyOta: 'Not available',
      },
      {
        capability: 'Multi-Currency & Local Asian/EU Gateways',
        rezmatix: '9 Native Gateways (Stripe, Midtrans, Xendit...)',
        tourtify: 'Stripe only on standard tiers',
        legacyOta: 'Payouts locked to single currency',
      },
    ],
    sampleSiteTitle: 'Nusa Penida Luxury Catamaran & Speedboat Charters',
    sampleTenantSubdomain: 'penidaocean',
    previewStats: [
      { label: 'Manifest Status', value: '42 Pax Verified' },
      { label: 'Hull Lock', value: 'Synced' },
      { label: 'Deposit Paid', value: '30% Online' },
    ],
    metaTitle: 'Booking System & Website Builder for Boat Charters & Cruises | Rezmatix',
    metaDesc:
      'Manage Harbor Master passenger manifests, private yacht vs shared seat pricing, and OCTO OTA availability with zero booking fees.',
  },
  {
    id: 'rentals',
    slugs: ['rentals', 'car-rentals', 'scooter-rental', 'equipment-rental', 'vehicle-rental'],
    name: 'Car, Scooter & Adventure Fleet Rentals',
    shortName: 'Car & Scooter Rentals',
    badge: 'Self-Drive Cars, Chauffeur Vans, Scooters & E-Bikes',
    icon: Key,
    tagline:
      'Multi-day fleet availability, Self-Drive vs With-Driver pricing, and hotel delivery logistics.',
    description:
      'A complete fleet management and rental booking engine built natively into Rezmatix. Manage individual vehicles, offer Self-Drive vs Chauffeur-Driven daily rates, verify International Driving Permits prior to key handover, and automate return reminders.',
    keyFeatures: [
      'Dedicated Car & Scooter Rental Fleet Manager with unit calendars',
      'Dual Pricing Mode: Self-Drive vs With Private Driver daily rates',
      'Multi-day duration calculator with automatic weekly/monthly tier discounts',
      'Passport & International Driver License upload before airport/villa delivery',
      'Airport Meet-and-Greet & Villa Drop-Off zone pricing at checkout',
      'Automated WhatsApp return-time & lease-extension payment links',
    ],
    painPointsSolved: [
      'Stops overbooking popular NMAX scooters, Defenders, or Alphard vans during peak season',
      'Cuts villa/airport vehicle handover time in half with pre-verified driver licenses',
      'Eliminates unpaid late returns with automated WhatsApp extension checkout links',
    ],
    workflowBlueprint: [
      {
        step: '01',
        title: 'Multi-Day Date & Transmission Selection',
        mechanism:
          'Renter chooses pickup/return dates, Self-Drive or With-Driver mode, and helmet/surf-rack add-ons.',
        outcome: 'Fleet unit availability updates instantly across your rental storefront.',
      },
      {
        step: '02',
        title: 'License Upload & Rental Agreement e-Sign',
        mechanism:
          'Guest uploads Passport + Driving License and signs digital vehicle condition & damage waiver.',
        outcome: 'Zero paperwork required when delivering the vehicle to the guest hotel.',
      },
      {
        step: '03',
        title: 'Airport / Villa Delivery Dispatch',
        mechanism:
          'Delivery staff receives automated WhatsApp job card with flight number or Google Maps villa pin.',
        outcome: 'On-time vehicle handoffs with photo condition logging.',
      },
      {
        step: '04',
        title: 'Return Reminder & 1-Click Extension',
        mechanism:
          '24 hours before rental expiry, guest receives automated return check or 1-click extension link.',
        outcome: '+22% incremental revenue from effortless multi-day rental extensions.',
      },
    ],
    metrics: [
      {
        value: '+22%',
        label: 'Rental Extension Revenue',
        detail: 'Driven by automated WhatsApp lease extension links',
      },
      {
        value: '2 Modes',
        label: 'Self-Drive & Chauffeur',
        detail: 'Native toggle for self-drive or driver-included pricing',
      },
      {
        value: '100%',
        label: 'Fleet Utilization Visibility',
        detail: 'Track active, maintenance, and available units in real time',
      },
    ],
    octoChannels: ['Viator', 'Klook', 'GetYourGuide'],
    recommendedTheme: 'Joytime Velocity (High-Conversion Rental & Activity Theme)',
    recommendedPlugins: [
      'Car & Scooter Fleet Manager',
      'Digital Waiver & e-Sign',
      'WhatsApp Cloud Automation',
      'PDF Invoice & Tax Ledger',
    ],
    comparisonRows: [
      {
        capability: 'Dedicated Fleet Management Module',
        rezmatix: 'Native Fleet Manager + Rental Ledger built-in',
        tourtify: 'Tours only (no dedicated fleet module)',
        legacyOta: 'Requires separate rental software',
      },
      {
        capability: 'Self-Drive vs With-Driver Pricing Toggle',
        rezmatix: 'Built-in per vehicle with instant rate calc',
        tourtify: 'Not supported',
        legacyOta: 'Workaround via complex ticket tiers',
      },
      {
        capability: 'Pre-Arrival License & Condition Waiver',
        rezmatix: 'Integrated digital agreement & ID intake',
        tourtify: 'Manual collection on arrival',
        legacyOta: 'Paid third-party integration',
      },
      {
        capability: 'Local Payment Methods (QRIS, VA, Cards)',
        rezmatix: '9 Native Gateways + Pay on Delivery',
        tourtify: 'Limited gateway coverage',
        legacyOta: 'Credit card only',
      },
    ],
    sampleSiteTitle: 'Island Mobility Car, Van & Scooter Rental Fleet',
    sampleTenantSubdomain: 'islandmobility',
    previewStats: [
      { label: 'Active Fleet', value: '34 / 38 Units' },
      { label: 'Airport Drop-Off', value: '6 Scheduled' },
      { label: 'Extensions', value: '+22% Rev' },
    ],
    metaTitle: 'Car, Scooter & Vehicle Rental Booking Software | Rezmatix',
    metaDesc:
      'Manage multi-day car and scooter rentals, self-drive vs chauffeur pricing, digital rental agreements, and villa delivery dispatch.',
  },
  {
    id: 'day-tours',
    slugs: ['day-tours', 'day-trips-tours', 'day-tour', 'private-driver', 'sightseeing'],
    name: 'Day Trips, Sightseeing & Private Driver Agencies',
    shortName: 'Day Trips & Drivers',
    badge: 'Full-Day Sightseeing, Private Cars & Custom Itineraries',
    icon: Compass,
    tagline:
      'Turn custom itinerary browsers into instant deposit bookings with AI Trip Planner & automated driver dispatch.',
    description:
      'Built for sightseeing agencies, private driver collectives, and cultural day-tour operators. Let travelers build custom multi-stop itineraries using your Catalog-Grounded AI Trip Planner, collect 20% online deposits (with balance paid to driver), and automate WhatsApp driver assignments.',
    keyFeatures: [
      'Catalog-Grounded AI Trip Planner that builds bookable multi-day itineraries from your real tours',
      'Flexible Deposit Engine (Pay 20% online now, pay 80% cash to driver on tour day)',
      'Tiered Group Pricing (1–2 pax private car vs 3–6 pax minivan automatic scaling)',
      'Automated night-before WhatsApp dispatch connecting guest and assigned driver',
      'TinyFish 1-Click Import to clone your existing Viator/GetYourGuide listings in 30 seconds',
      'Full OCTO API v2 synchronization with global OTAs and hotel concierges',
    ],
    painPointsSolved: [
      'Eliminates 40+ back-and-forth WhatsApp messages negotiating custom day tour routes',
      'Stops no-shows on cash bookings by securing an instant 20% online deposit',
      'Automates driver assignment and tracks cash balances collected in the field',
    ],
    workflowBlueprint: [
      {
        step: '01',
        title: 'AI Itinerary Generation or Direct Selection',
        mechanism:
          'Traveler uses your storefront AI Trip Planner or selects a tiered Private Day Tour package.',
        outcome: 'Higher conversion from undecided travelers looking for personalized routes.',
      },
      {
        step: '02',
        title: 'Deposit Checkout & Hotel Pickup Pin',
        mechanism:
          'Guest pays 20% deposit or 100% full amount via Stripe/Midtrans/Xendit and enters hotel lobby details.',
        outcome: 'Guaranteed commitment with zero no-shows.',
      },
      {
        step: '03',
        title: 'Automated Driver Dispatch',
        mechanism:
          'Admin assigns driver in 1 click; WhatsApp notifies both driver and guest with vehicle plate & pickup time.',
        outcome: 'Saves 2+ hours of manual dispatcher coordination every evening.',
      },
      {
        step: '04',
        title: 'Balance Settlement & Multi-Day Cross-Sell',
        mechanism:
          'Driver marks cash balance collected; system sends airport transfer & next-day tour discount code.',
        outcome: '+31% repeat booking rate during the same vacation stay.',
      },
    ],
    metrics: [
      {
        value: '3.2x',
        label: 'Look-to-Book Conversion',
        detail: 'Powered by Catalog-Grounded AI Itinerary Planner',
      },
      {
        value: '-85%',
        label: 'No-Show Rate Reduction',
        detail: 'Using hybrid 20% online deposit + cash balance flows',
      },
      {
        value: '30 sec',
        label: 'OTA Listing Migration',
        detail: 'Import existing Viator/GYG tours via TinyFish AI extractor',
      },
    ],
    octoChannels: ['Viator', 'GetYourGuide', 'Klook', 'TourRadar', 'Tiqets'],
    recommendedTheme: 'Editorial Luxe (Bespoke Private Touring Preset)',
    recommendedPlugins: [
      'AI Trip Planner & Concierge',
      'OTA Channel Manager (OCTO)',
      'WhatsApp Cloud Automation',
      'B2B Proposal & Itinerary Builder',
    ],
    comparisonRows: [
      {
        capability: 'Catalog-Grounded AI Trip Planner',
        rezmatix: 'Included (Gemini grounded on your real catalog)',
        tourtify: 'Not available',
        legacyOta: 'Not available',
      },
      {
        capability: '1-Click Viator / GYG Tour Importer',
        rezmatix: 'Included (TinyFish AI Extractor)',
        tourtify: 'Manual copy-paste entry',
        legacyOta: 'Manual setup',
      },
      {
        capability: 'Hybrid Deposit + Driver Cash Tracking',
        rezmatix: 'Native deposit % + driver balance ledger',
        tourtify: 'Full payment or manual offline only',
        legacyOta: 'Complex accounting reconciliation',
      },
      {
        capability: 'OCTO v2 Open Connectivity API',
        rezmatix: 'Full Supplier & Booking REST Adapter',
        tourtify: 'Limited channel sync',
        legacyOta: 'Proprietary closed API',
      },
    ],
    sampleSiteTitle: 'Bali UNESCO Temples & Private Driver Tours',
    sampleTenantSubdomain: 'baliprivatedriver',
    previewStats: [
      { label: 'Drivers Dispatched', value: '14 Active' },
      { label: 'AI Leads Today', value: '19 Plans' },
      { label: 'No-Show Rate', value: '< 1.2%' },
    ],
    metaTitle: 'Website Builder & Booking Engine for Day Tour & Private Driver Operators | Rezmatix',
    metaDesc:
      'Launch your direct day tour website in minutes. Offer AI itinerary planning, 20% online deposits, automated driver WhatsApp dispatch, and OCTO OTA sync.',
  },
  {
    id: 'rafting-outdoor',
    slugs: ['rafting-outdoor', 'rafting', 'outdoor-adventure', 'zipline', 'canyoning', 'water-parks'],
    name: 'Rafting, Zipline & High-Throughput Adventure Parks',
    shortName: 'Rafting & Adventure Parks',
    badge: 'White Water Rafting, Ziplines, Canyoning & Eco-Parks',
    icon: Mountain,
    tagline:
      'Timed-entry capacity slots, RFID wristband gate admission, and high-margin photo package upsells.',
    description:
      'Built for high-throughput outdoor attractions, white water rafting centers, zipline parks, and canyoning operators. Prevent morning bottleneck queues with timed session caps, batch group waiver links, and ultra-fast QR / RFID wristband gate verification.',
    keyFeatures: [
      'Timed-entry session capacity management (09:00 Morning Wave, 13:00 Afternoon Wave)',
      'RFID / NFC Wristband & USB Barcode Scanner gate check-in desk',
      'Shareable Group Leader Waiver Link so every raft participant signs on their own phone',
      'Harness, wetsuit, and helmet size collection prior to arrival',
      'Dynamic Stop-Sell rules protecting last 15% of capacity for higher-margin direct sales',
      'Action Photo & Buffet Lunch bundle upsells at checkout',
    ],
    painPointsSolved: [
      'Eliminates 45-minute lobby queues when 5 tour buses arrive simultaneously',
      'Stops OTAs from consuming peak morning slots when direct demand is high',
      'Pre-stages wetsuits, PFD life jackets, and helmets before guests step off the shuttle',
    ],
    workflowBlueprint: [
      {
        step: '01',
        title: 'Timed Session Booking & Dynamic Stop-Sell',
        mechanism:
          'Bookings flow in from direct checkout and OCTO OTAs (Tiqets, Klook, GYG) with automatic 85% OTA stop-sell protection.',
        outcome:
          'Peak sessions never oversell, and your final 15% capacity stays reserved for 0%-fee direct guests.',
      },
      {
        step: '02',
        title: 'Group Shareable Digital Waiver',
        mechanism:
          'Group organizer forwards waiver link to all 8 rafters; each signs and selects helmet/PFD size on mobile.',
        outcome: 'Gear room pre-packs exact sizes before the shuttle arrives.',
      },
      {
        step: '03',
        title: 'RFID Wristband Gate Tap',
        mechanism:
          'Desk binds waterproof RFID wristband in 1 tap; river guides verify waiver & lunch eligibility instantly.',
        outcome: 'Zero paper vouchers lost in the river.',
      },
      {
        step: '04',
        title: 'Rapid Photo Package Settlement',
        mechanism: 'Rafters tap wristband at photo kiosk to unlock high-res action shots.',
        outcome: '+$18 average ancillary revenue per guest.',
      },
    ],
    metrics: [
      {
        value: '500+',
        label: 'Guests Checked In / Hr',
        detail: 'Using USB Wedge Scanner & WebNFC Wristband Desk',
      },
      {
        value: '+$18',
        label: 'Per-Guest Ancillary Lift',
        detail: 'From pre-booked photo, towel & buffet upgrades',
      },
      {
        value: '85%',
        label: 'Auto OTA Stop-Sell Rule',
        detail: 'Protects final capacity for 0%-commission direct walk-ins',
      },
    ],
    octoChannels: ['Klook', 'Tiqets', 'GetYourGuide', 'Viator', 'Headout'],
    recommendedTheme: 'Jungle Pulse (High-Contrast Adventure Theme)',
    recommendedPlugins: [
      'RFID & NFC Check-In Desk',
      'Digital Waiver & e-Sign',
      'OTA Channel Manager (OCTO)',
      'Promo & Coupon Engine',
    ],
    comparisonRows: [
      {
        capability: 'RFID / NFC Wristband & Barcode Gate Desk',
        rezmatix: 'Included native module',
        tourtify: 'Not available',
        legacyOta: 'Requires expensive POS hardware',
      },
      {
        capability: 'Dynamic OTA Stop-Sell Thresholds',
        rezmatix: 'Automated % threshold per tour in OCTO engine',
        tourtify: 'Manual stop-sell only',
        legacyOta: 'Manual rule configuration',
      },
      {
        capability: 'Group Participant Waiver Tracking',
        rezmatix: 'Real-time signed/unsigned status badge on manifest',
        tourtify: 'No native waiver tracking',
        legacyOta: 'Paid waiver add-on',
      },
      {
        capability: 'Timed Wave & Guide Ratio Caps',
        rezmatix: 'Granular timeslot capacity & resource locking',
        tourtify: 'Basic daily cap',
        legacyOta: 'Supported with 6% fee',
      },
    ],
    sampleSiteTitle: 'Ayung River White Water Rafting & Zipline Park',
    sampleTenantSubdomain: 'ayungrafting',
    previewStats: [
      { label: '09:00 Wave', value: '96 / 100 Pax' },
      { label: 'OTA Stop-Sell', value: 'Armed @ 85%' },
      { label: 'Gate Speed', value: '500+ / hr' },
    ],
    metaTitle: 'Booking System for White Water Rafting, Ziplines & Adventure Parks | Rezmatix',
    metaDesc:
      'Empower rafting centers, zipline parks, and canyoning operators with timed entry QR/RFID tickets, digital waivers, and OCTO OTA connectivity.',
  },
  {
    id: 'food-culinary',
    slugs: ['food-culinary', 'food-tours', 'culinary', 'cooking-classes', 'walking-tours'],
    name: 'Food Tours, Cooking Classes & Cultural Walks',
    shortName: 'Food & Culinary Tours',
    badge: 'Street Food Walks, Cooking Schools & Wine Tastings',
    icon: Utensils,
    tagline:
      'Automate dietary allergy intake, street vendor headcount alerts, and intimate group caps.',
    description:
      'Crafted for culinary walking tours, farm-to-table cooking schools, and wine/coffee tasting experiences. Collect granular dietary restrictions per guest at checkout, enforce strict small-group guide ratios, and dispatch automated headcount alerts to partner restaurants and market stalls.',
    keyFeatures: [
      'Per-guest dietary & allergy matrix (Vegan, Halal, Gluten-Free, Nut/Shellfish Allergy)',
      'Strict small-group capacity caps (max 8 guests per culinary guide)',
      'Automated WhatsApp meeting-point Google Maps pin & guide selfie sent 3 hours prior',
      'Private group buyout option for corporate team-building & celebrations',
      'Digital Recipe Book PDF & post-tour Google/TripAdvisor review automation',
      'Instant OCTO sync with GetYourGuide, Viator & Klook culinary verticals',
    ],
    painPointsSolved: [
      'Eliminates awkward last-minute allergy surprises at street food stalls',
      'Prevents lost guests at busy night markets with automated WhatsApp live location pins',
      'Keeps intimate group sizes synchronized across Viator, GetYourGuide, and direct bookings',
    ],
    workflowBlueprint: [
      {
        step: '01',
        title: 'Seat Booking & Dietary Intake',
        mechanism:
          'Guest books Morning Market Cooking Class or Night Street Food Walk and checks dietary preferences.',
        outcome: 'Remaining seats sync across all OTAs via OCTO API within milliseconds.',
      },
      {
        step: '02',
        title: 'Vendor Prep & Guide Sheet Generation',
        mechanism:
          'System compiles total headcount + allergy breakdown for your chef/guide and partner stalls.',
        outcome: 'Zero ingredient waste and flawless hospitality for guests with allergies.',
      },
      {
        step: '03',
        title: 'Meeting Point Pin & Mobile Check-In',
        mechanism:
          '3 hours before start, WhatsApp sends exact meeting point pin; guide checks guests in via mobile.',
        outcome: 'Tours depart strictly on time without chasing missing guests.',
      },
      {
        step: '04',
        title: 'Digital Recipe PDF & Review Boost',
        mechanism:
          'Post-class message delivers downloadable recipe booklet alongside a direct 5-star review link.',
        outcome: 'Delights foodies and drives organic TripAdvisor & Google ranking growth.',
      },
    ],
    metrics: [
      {
        value: '100%',
        label: 'Allergy Accuracy',
        detail: 'Structured per-guest dietary capture at checkout',
      },
      {
        value: '4.9★',
        label: 'Avg Review Rating',
        detail: 'Boosted by post-tour recipe PDF + WhatsApp review follow-up',
      },
      {
        value: '0',
        label: 'Overbooked Walks',
        detail: 'Strict small-group cap synced across Viator & GYG via OCTO',
      },
    ],
    octoChannels: ['GetYourGuide', 'Viator', 'Klook', 'TripAdvisor'],
    recommendedTheme: 'Terra Artisan (Warm Culinary & Cultural Theme)',
    recommendedPlugins: [
      'OTA Channel Manager (OCTO)',
      'WhatsApp Cloud Automation',
      'Promo & Coupon Engine',
      'AI Concierge Chatbot',
    ],
    comparisonRows: [
      {
        capability: 'Per-Guest Dietary & Allergy Checkout Matrix',
        rezmatix: 'Structured intake surfaced on guide manifest',
        tourtify: 'Single generic notes box',
        legacyOta: 'Supported with 6% fee',
      },
      {
        capability: 'Automated Meeting Point Pin via WhatsApp',
        rezmatix: 'Native WhatsApp dispatch w/ map coordinates',
        tourtify: 'Email confirmation only',
        legacyOta: 'Extra SMS segment charges',
      },
      {
        capability: '24/7 AI Foodie Concierge (Menu/Allergy Qs)',
        rezmatix: 'Included (Gemini catalog-grounded chat)',
        tourtify: 'Not available',
        legacyOta: 'Not available',
      },
      {
        capability: 'Gift Voucher & Promo Code Engine',
        rezmatix: 'Included native module',
        tourtify: 'Basic discount codes',
        legacyOta: 'Supported',
      },
    ],
    sampleSiteTitle: 'Ubud Night Market & Organic Farm Cooking School',
    sampleTenantSubdomain: 'ubudculinary',
    previewStats: [
      { label: 'Evening Walk', value: '8 / 8 Seats' },
      { label: 'Dietary Flags', value: '2 Vegan · 1 GF' },
      { label: 'Pin Sent', value: 'T-3h WhatsApp' },
    ],
    metaTitle: 'Booking System & Website Builder for Food Tours & Cooking Classes | Rezmatix',
    metaDesc:
      'Automate guest dietary restriction collection, small-group OCTO OTA sync, meeting point WhatsApp pins, and recipe follow-ups.',
  },
];

export default function SaaSIndustries() {
  const { slug } = useParams<{ slug?: string }>();
  const navigate = useNavigate();

  const activeIndustry = slug
    ? INDUSTRIES_DATA.find(
        (ind) => ind.id === slug.toLowerCase() || ind.slugs.includes(slug.toLowerCase())
      )
    : null;

  const [selectedIndustry, setSelectedIndustry] = useState<Industry>(
    activeIndustry || INDUSTRIES_DATA[0]
  );

  useEffect(() => {
    if (activeIndustry) {
      setSelectedIndustry(activeIndustry);
    }
  }, [slug, activeIndustry]);

  const ActiveIcon = selectedIndustry.icon;

  return (
    <div className="bg-[#FFFFFF] min-h-screen text-[#06231D]">
      <Helmet>
        <title>
          {activeIndustry
            ? activeIndustry.metaTitle
            : 'Industry Solutions for Tour, Charter & Rental Operators | Rezmatix'}
        </title>
        <meta
          name="description"
          content={
            activeIndustry
              ? activeIndustry.metaDesc
              : 'Discover how Rezmatix powers ATV adventures, boat charters, car & scooter rentals, day tours, rafting parks, and culinary walks with OCTO OTA sync, digital waivers, and 0% direct booking fees.'
          }
        />
      </Helmet>

      {/* Deep Forest Hero */}
      <section className="rz-hero-dark pt-32 sm:pt-40 pb-20 sm:pb-24 px-6 text-white">
        <div className="max-w-6xl mx-auto text-center">
          {activeIndustry && (
            <div className="mb-6 flex justify-center">
              <Link
                to="/industries"
                className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-[12.5px] font-medium text-white/80 hover:text-white bg-white/[0.06] border border-white/15 transition"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>All Industry Solutions</span>
              </Link>
            </div>
          )}

          <p className="text-[11.5px] font-mono font-semibold uppercase tracking-[0.14em] text-[#9AE600] mb-4">
            {activeIndustry
              ? activeIndustry.badge
              : 'Vertical-Engineered Operating System · OCTO v2 Connectivity'}
          </p>

          <h1
            className="soc-display text-4xl sm:text-5xl md:text-[58px] font-semibold tracking-[-0.032em] text-white mb-6 leading-[1.05]"
            style={{ textWrap: 'balance' }}
          >
            {activeIndustry ? (
              <>
                Built specifically for{' '}
                <span className="text-[#9AE600]">{activeIndustry.shortName}</span> operators.
              </>
            ) : (
              <>
                Purpose-built solutions for every{' '}
                <span className="text-[#9AE600]">tour, charter &amp; rental</span> vertical.
              </>
            )}
          </h1>

          <p
            className="text-[16.5px] sm:text-[18px] text-white/72 max-w-3xl mx-auto leading-relaxed"
            style={{ textWrap: 'balance' }}
          >
            {activeIndustry
              ? activeIndustry.description
              : 'Generic booking widgets break on Single vs Tandem ATV inventory, Harbor Master manifests, or Self-Drive vs Chauffeur rental pricing. Rezmatix pairs specialized field workflows with native OCTO distribution and 0% direct booking fees.'}
          </p>

          {/* Industry Selector Bar */}
          <div className="mt-10 flex items-center justify-start lg:justify-center gap-2 overflow-x-auto pb-2 scrollbar-none">
            {INDUSTRIES_DATA.map((ind) => {
              const Icon = ind.icon;
              const isSelected = selectedIndustry.id === ind.id;
              return (
                <button
                  key={ind.id}
                  type="button"
                  onClick={() => {
                    setSelectedIndustry(ind);
                    navigate(`/solutions/${ind.id}`);
                  }}
                  className={`flex items-center gap-2 px-4 py-2.5 rounded-xl text-[13px] font-semibold transition-all whitespace-nowrap cursor-pointer border ${
                    isSelected
                      ? 'bg-[#9AE600] text-[#05231D] border-[#9AE600] shadow-[0_8px_22px_-6px_rgba(154,230,0,0.5)]'
                      : 'bg-white/[0.06] text-white/80 border-white/14 hover:text-white hover:bg-white/[0.11]'
                  }`}
                >
                  <Icon
                    className={`w-4 h-4 ${isSelected ? 'text-[#05231D]' : 'text-[#9AE600]'}`}
                  />
                  <span>{ind.shortName}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      {/* Main Content Body */}
      <div className="py-14 sm:py-16">
        {/* Quantified Proof Metric Strip */}
        <div className="max-w-6xl mx-auto px-6 mb-12">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            {selectedIndustry.metrics.map((metric, idx) => (
              <div
                key={idx}
                className="bg-[#F4F8F6] rounded-[20px] p-6 flex items-start justify-between gap-4 border border-[#E3ECE8]"
              >
                <div>
                  <div className="soc-display text-[36px] font-semibold text-[#05231D] tracking-[-0.03em] font-mono tabular-nums leading-none mb-2">
                    {metric.value}
                  </div>
                  <div className="text-[11.5px] font-mono font-semibold uppercase tracking-[0.08em] text-[#126149] mb-1.5">
                    {metric.label}
                  </div>
                  <p className="text-[13px] text-[#50655F] leading-relaxed">{metric.detail}</p>
                </div>
                <div className="w-9 h-9 rounded-xl bg-[#05231D] text-[#9AE600] flex items-center justify-center shrink-0">
                  <TrendingUp className="w-4 h-4" />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Featured Industry Deep Dive Card */}
        <div className="max-w-6xl mx-auto px-6 mb-20">
          <div className="bg-white rounded-[24px] border border-[#DCE7E2] shadow-[0_20px_54px_-24px_rgba(5,35,29,0.14)] p-7 md:p-11">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-start">
              {/* Left Content Column */}
              <div className="lg:col-span-7 space-y-6">
                <div className="flex flex-wrap items-center gap-2 text-[11px] font-mono font-semibold uppercase tracking-[0.1em]">
                  <span className="text-[#126149]">{selectedIndustry.badge}</span>
                  <span className="text-[#50655F]/35">·</span>
                  <span className="text-[#50655F] inline-flex items-center gap-1.5">
                    <Globe className="w-3.5 h-3.5 text-[#126149]" />
                    OCTO v2 OTA Ready
                  </span>
                </div>

                <h2 className="soc-display text-[28px] md:text-[36px] font-semibold text-[#05231D] tracking-[-0.03em] leading-[1.1]">
                  {selectedIndustry.name}
                </h2>

                <div className="bg-[#F4F8F6] rounded-2xl p-5 border border-[#E3ECE8]">
                  <p className="text-[15px] font-semibold text-[#05231D] leading-relaxed">
                    &ldquo;{selectedIndustry.tagline}&rdquo;
                  </p>
                </div>

                <p className="text-[15px] text-[#50655F] leading-relaxed">
                  {selectedIndustry.description}
                </p>

                {/* Key Features */}
                <div className="pt-6 border-t border-[#E3ECE8]">
                  <h3 className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-[#50655F] mb-4 flex items-center gap-2">
                    <Zap className="w-3.5 h-3.5 text-[#126149]" />
                    Included vertical capabilities
                  </h3>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {selectedIndustry.keyFeatures.map((feat, idx) => (
                      <div
                        key={idx}
                        className="flex items-start gap-2.5 bg-[#F4F8F6] p-3.5 rounded-xl border border-[#E3ECE8]"
                      >
                        <CheckCircle2 className="w-4 h-4 text-[#126149] shrink-0 mt-0.5" />
                        <span className="text-[13px] text-[#05231D] font-medium leading-snug">
                          {feat}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Pain Points Solved */}
                <div className="pt-2">
                  <h3 className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-[#50655F] mb-3 flex items-center gap-2">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#126149]" />
                    Operational bottlenecks eliminated
                  </h3>
                  <ul className="space-y-2.5">
                    {selectedIndustry.painPointsSolved.map((pain, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-2.5 text-[13.5px] text-[#50655F]"
                      >
                        <Check className="w-4 h-4 text-[#126149] mt-0.5 shrink-0" />
                        <span>{pain}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                {/* CTA Action Buttons */}
                <div className="pt-4 flex flex-col sm:flex-row items-center gap-3">
                  <Link
                    to="/signup"
                    className="w-full sm:w-auto rz-btn-lime px-7 py-3.5 text-[14px] justify-center"
                  >
                    <span>Launch {selectedIndustry.shortName} Storefront</span>
                    <ArrowUpRight className="w-4 h-4" />
                  </Link>
                  <Link
                    to="/compare/tourtify"
                    className="w-full sm:w-auto px-6 py-3.5 text-[14px] font-semibold text-[#05231D] bg-[#F4F8F6] hover:bg-[#E7F0EC] border border-[#DCE7E2] rounded-xl inline-flex items-center justify-center gap-2 transition"
                  >
                    Compare vs Tourtify
                  </Link>
                </div>
              </div>

              {/* Right Blueprint Preview + Stack Column */}
              <div className="lg:col-span-5 space-y-5">
                {/* Interactive Vertical Reference Architecture Preview Card */}
                <div className="rz-hero-dark rounded-[22px] p-6 text-white border border-white/10 shadow-[0_18px_40px_-20px_rgba(5,35,29,0.45)]">
                  <div className="flex items-center justify-between gap-3 pb-4 mb-5 border-b border-white/12">
                    <div className="flex items-center gap-2.5">
                      <div className="w-10 h-10 rounded-xl bg-[#9AE600] text-[#05231D] flex items-center justify-center shrink-0">
                        <ActiveIcon className="w-5 h-5" />
                      </div>
                      <div>
                        <p className="text-[10px] font-mono uppercase tracking-[0.12em] text-[#9AE600]">
                          Reference Architecture
                        </p>
                        <p className="text-[12px] font-mono text-white/75">
                          {selectedIndustry.sampleTenantSubdomain}.rezmatix.com
                        </p>
                      </div>
                    </div>
                    <span className="text-[10px] font-mono font-semibold uppercase tracking-[0.1em] text-[#05231D] bg-[#9AE600] px-2.5 py-1 rounded-md shrink-0">
                      Live Spec
                    </span>
                  </div>

                  <h4 className="soc-display text-[19px] font-semibold text-white leading-snug mb-5">
                    {selectedIndustry.sampleSiteTitle}
                  </h4>

                  <div className="grid grid-cols-3 gap-2.5 mb-5">
                    {selectedIndustry.previewStats.map((stat, idx) => (
                      <div
                        key={idx}
                        className="rounded-xl bg-white/[0.06] border border-white/10 p-3"
                      >
                        <div className="text-[10px] font-mono text-white/55 uppercase truncate">
                          {stat.label}
                        </div>
                        <div className="text-[13px] font-bold text-[#9AE600] mt-1 tabular-nums">
                          {stat.value}
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="rounded-xl bg-white/[0.05] border border-white/10 p-3.5 flex items-center justify-between text-xs">
                    <span className="text-white/70">Direct Checkout Commission</span>
                    <span className="font-mono font-bold text-white tabular-nums">0.00%</span>
                  </div>
                </div>

                {/* Pre-configured Stack & OCTO Channels Box */}
                <div className="bg-[#05231D] text-white rounded-[22px] p-6 space-y-5 border border-[#0E3A2F]">
                  <div className="flex items-center justify-between border-b border-dashed border-white/15 pb-3.5">
                    <div className="flex items-center gap-2">
                      <Layers className="w-4 h-4 text-[#9AE600]" />
                      <span className="text-[11px] font-mono font-semibold uppercase tracking-[0.12em] text-white/85">
                        Pre-configured Stack
                      </span>
                    </div>
                    <span className="text-[11px] font-mono font-semibold text-[#9AE600]">
                      1-Click Install
                    </span>
                  </div>

                  <div>
                    <div className="text-[11px] font-medium text-white/55 mb-1.5">
                      Recommended Theme Preset
                    </div>
                    <div className="text-[13px] font-medium text-white bg-white/[0.07] border border-white/10 px-3.5 py-2.5 rounded-xl">
                      {selectedIndustry.recommendedTheme}
                    </div>
                  </div>

                  <div>
                    <div className="text-[11px] font-medium text-white/55 mb-2">
                      Active Plugin Modules
                    </div>
                    <ul className="space-y-2">
                      {selectedIndustry.recommendedPlugins.map((plugin, i) => (
                        <li key={i} className="text-[12.5px] text-white/88 flex items-center gap-2">
                          <Check className="w-3.5 h-3.5 text-[#9AE600] shrink-0" />
                          <span>{plugin}</span>
                        </li>
                      ))}
                    </ul>
                  </div>

                  <div className="pt-3 border-t border-dashed border-white/15">
                    <div className="text-[11px] font-medium text-white/55 mb-1.5 flex items-center gap-1.5">
                      <Radio className="w-3.5 h-3.5 text-[#9AE600]" />
                      OCTO v2 Connected Resellers
                    </div>
                    <p className="text-[13px] font-medium text-white/90">
                      {selectedIndustry.octoChannels.join(' · ')}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 4-Step End-to-End Operational Blueprint */}
        <section className="bg-[#F4F8F6] py-20 border-t border-b border-[#E3ECE8] mb-20">
          <div className="max-w-6xl mx-auto px-6">
            <div className="mb-10 flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <p className="soc-eyebrow mb-2">Operational Architecture</p>
                <h3 className="soc-display text-[28px] md:text-[36px] font-semibold text-[#05231D] tracking-[-0.03em]">
                  How Rezmatix runs {selectedIndustry.shortName} operations
                </h3>
              </div>
              <Link
                to="/plugins"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-[13px] font-semibold bg-white border border-[#DCE7E2] text-[#05231D] hover:border-[#05231D] transition"
              >
                <span>Explore Modular Plugins</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
              {selectedIndustry.workflowBlueprint.map((wf, idx) => (
                <div
                  key={idx}
                  className="bg-white rounded-[20px] border border-[#E3ECE8] p-6 flex flex-col justify-between"
                >
                  <div>
                    <div className="flex items-center justify-between mb-4">
                      <span className="text-[11px] font-mono font-bold uppercase tracking-[0.1em] text-[#05231D] bg-[#EEF9D6] px-2.5 py-1 rounded-md tabular-nums">
                        STEP {wf.step}
                      </span>
                      {idx < 3 && (
                        <ChevronRight className="w-4 h-4 text-[#50655F]/40 hidden lg:block" />
                      )}
                    </div>
                    <h4 className="soc-display text-[17px] font-semibold text-[#05231D] mb-2 leading-snug">
                      {wf.title}
                    </h4>
                    <p className="text-[13px] text-[#50655F] leading-relaxed mb-5">
                      {wf.mechanism}
                    </p>
                  </div>
                  <div className="pt-4 border-t border-[#EBF2EE]">
                    <div className="text-[10.5px] font-mono font-semibold uppercase tracking-[0.08em] text-[#126149] mb-1">
                      Outcome
                    </div>
                    <p className="text-[13px] font-medium text-[#05231D] leading-snug">
                      {wf.outcome}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* Vertical Comparison Matrix */}
        <div className="max-w-6xl mx-auto px-6 mb-20">
          <div className="bg-white rounded-[24px] border border-[#DCE7E2] shadow-[0_18px_46px_-22px_rgba(5,35,29,0.14)] overflow-hidden">
            <div className="p-7 md:p-10 border-b border-[#E3ECE8] flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div>
                <p className="soc-eyebrow mb-2">Vertical Head-to-Head Comparison</p>
                <h3 className="soc-display text-[24px] md:text-[32px] font-semibold text-[#05231D] tracking-[-0.03em]">
                  Why {selectedIndustry.shortName} operators switch to Rezmatix
                </h3>
              </div>
              <Link
                to="/compare/tourtify"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl text-[13px] font-semibold bg-[#F4F8F6] border border-[#DCE7E2] text-[#05231D] hover:bg-[#E7F0EC] transition"
              >
                <span>View Full Comparison</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse min-w-[700px]">
                <thead>
                  <tr className="border-b border-[#E3ECE8] bg-[#F4F8F6] text-[11px] font-mono font-semibold uppercase tracking-[0.1em] text-[#50655F]">
                    <th className="py-4 px-6">{selectedIndustry.shortName} Capability</th>
                    <th className="py-4 px-6 text-[#9AE600] bg-[#05231D]">Rezmatix OS</th>
                    <th className="py-4 px-6">Tourtify</th>
                    <th className="py-4 px-6">Legacy Engines (FareHarbor / Bokun)</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#EBF2EE] text-[13.5px]">
                  {selectedIndustry.comparisonRows.map((row, idx) => (
                    <tr key={idx} className="hover:bg-[#F9FCFA] transition-colors">
                      <td className="py-4 px-6 font-medium text-[#05231D]">{row.capability}</td>
                      <td className="py-4 px-6 bg-[#F4F8F6] border-x border-[#DCE7E2] font-semibold text-[#05231D]">
                        <div className="flex items-center gap-2">
                          <Check className="w-4 h-4 text-[#126149] shrink-0" />
                          <span>{row.rezmatix}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-[#50655F]">
                        <div className="flex items-center gap-2">
                          <X className="w-4 h-4 text-rose-500 shrink-0" />
                          <span>{row.tourtify}</span>
                        </div>
                      </td>
                      <td className="py-4 px-6 text-[#50655F]">{row.legacyOta}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Grid of All 6 Industries */}
        <section className="bg-[#F4F8F6] py-20 border-t border-[#E3ECE8]">
          <div className="max-w-6xl mx-auto px-6">
            <div className="text-center mb-12">
              <p className="soc-eyebrow mb-2">Vertical Blueprints</p>
              <h3 className="soc-display text-[28px] sm:text-[36px] font-semibold text-[#05231D] tracking-[-0.03em] mb-2">
                Explore all 6 vertical solutions
              </h3>
              <p className="text-[#50655F] text-[15px]">
                Select a vertical to inspect its tailored operational blueprint and OCTO channel stack
              </p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
              {INDUSTRIES_DATA.map((ind) => {
                const Icon = ind.icon;
                const isCurrent = selectedIndustry.id === ind.id;
                return (
                  <Link
                    key={ind.id}
                    to={`/solutions/${ind.id}`}
                    className={`bg-white rounded-[20px] p-6 transition-all group block border ${
                      isCurrent
                        ? 'border-[#05231D] ring-2 ring-[#9AE600]/60 shadow-[0_14px_34px_-16px_rgba(5,35,29,0.2)]'
                        : 'border-[#E3ECE8] hover:border-[#126149]/50 hover:shadow-[0_14px_34px_-18px_rgba(5,35,29,0.16)]'
                    }`}
                  >
                    <div className="flex items-center justify-between mb-5">
                      <div
                        className={`w-11 h-11 rounded-xl flex items-center justify-center ${
                          isCurrent
                            ? 'bg-[#05231D] text-[#9AE600]'
                            : 'bg-[#E8F4EE] text-[#126149]'
                        }`}
                      >
                        <Icon className="w-5 h-5" />
                      </div>
                      <span className="text-[11px] font-mono font-semibold text-[#50655F] tabular-nums">
                        {ind.octoChannels.length} OCTO OTAs
                      </span>
                    </div>
                    <h4 className="soc-display text-[17px] font-semibold text-[#05231D] mb-2 flex items-center justify-between gap-2 group-hover:text-[#126149] transition-colors">
                      <span>{ind.name}</span>
                      <ChevronRight className="w-4 h-4 text-[#50655F]/50 group-hover:text-[#126149] transition-colors shrink-0" />
                    </h4>
                    <p className="text-[13px] text-[#50655F] leading-relaxed mb-4">
                      {ind.tagline}
                    </p>
                    <div className="flex items-center gap-1.5 text-[12.5px] font-semibold text-[#126149]">
                      <span>View {ind.shortName} blueprint</span>
                      <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                    </div>
                  </Link>
                );
              })}
            </div>
          </div>
        </section>
      </div>

      {/* Deep Forest Bottom CTA */}
      <section className="rz-hero-dark py-20 sm:py-24 px-6 text-white border-t border-white/10">
        <div className="max-w-3xl mx-auto text-center">
          <p className="text-[11.5px] font-mono font-semibold uppercase tracking-[0.14em] text-[#9AE600] mb-4">
            Built For {selectedIndustry.shortName}
          </p>
          <h2
            className="soc-display text-3xl sm:text-4xl md:text-[44px] font-semibold tracking-[-0.03em] leading-[1.1] text-white mb-5"
            style={{ textWrap: 'balance' }}
          >
            Ready to modernize your{' '}
            <span className="text-[#9AE600]">{selectedIndustry.shortName}</span> business?
          </h2>
          <p className="text-[16px] text-white/72 max-w-xl mx-auto mb-9 leading-relaxed">
            Launch your direct storefront in minutes. Connect Viator, GetYourGuide &amp; Klook via our native OCTO v2 API adapter and keep 100% of direct bookings.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3.5">
            <Link to="/signup" className="rz-btn-lime px-7 py-3.5 text-[14.5px]">
              <span>Start 7-Day Free Trial</span>
              <ArrowUpRight className="w-4 h-4" />
            </Link>
            <Link to="/plugins" className="rz-btn-outline-dark px-7 py-3.5 text-[14.5px]">
              <span>Browse All Modules</span>
              <ArrowRight className="w-4 h-4" />
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}
