import React, { useState, useEffect } from 'react';
import { doc, getDoc, setDoc, collection, addDoc, serverTimestamp, getDocs, limit, query } from '@/src/lib/firebase';
import { db, auth, handleFirestoreError, OperationType } from '../../lib/firebase';
import { SiteSettings, Booking, Payout } from '../../types';
import { uploadImage } from '../../lib/imgbb';
import { useTenant } from '../../lib/TenantContext';
import { 
  Save, 
  Globe, 
  Palette, 
  Mail, 
  Phone, 
  MapPin,
  Type, 
  Search, 
  Image as ImageIcon,
  Loader2,
  Check,
  Video,
  Instagram,
  Facebook,
  Twitter,
  Music2,
  Database,
  Bot,
  Layout,
  Zap,
  LayoutGrid,
  CreditCard,
  MessageSquare,
  ChevronRight,
  Upload,
  Trash2,
  ArrowUp,
  ArrowDown,
  Plus,
  Copy,
  ExternalLink,
  AlertCircle,
  CheckCircle2,
  RefreshCw,
  HelpCircle,
  Info,
  Star,
  ShieldCheck,
  Award,
  Smartphone,
  Code,
  Eye
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { updateTenantGA, extractMeasurementId } from '../../lib/googleAnalytics';
import CustomFooterEmbed from '../CustomFooterEmbed';
import { sanitizeFirestoreData } from '../../services/payment/PaymentService';
import { CustomDomainSettings } from './CustomDomainSettings';

const TOP_NAV_OPTIONS = [
  { id: 'default', name: 'Classic Dark Bar (Phone, Support Email, Currency)', category: 'TopBar' },
  { id: 'airbnb-classic', name: 'Airbnb White Bar (Welcome, WhatsApp assistance)', category: 'TopBar' },
  { id: 'emerald-safari', name: 'Emerald Tropical Bar (24/7 Hotline badge, WhatsApp)', category: 'TopBar' },
  { id: 'tokyo-neon', name: 'Cyberpunk Slate Bar (Live booking status, System status)', category: 'TopBar' },
  { id: 'sunset-ibiza', name: 'Gradient Sunset Bar (Promo discount banner)', category: 'TopBar' },
  { id: 'nordic-clean', name: 'Nordic Stone Grey Bar (Operating hours, Phone)', category: 'TopBar' },
  { id: 'royal-gold', name: 'Royal Black & Gold Bar (VIP Concierge)', category: 'TopBar' },
  { id: 'modern-dark', name: 'Modern Dark Bar (Adventure intelligence)', category: 'TopBar' },
  { id: 'modern-glass', name: 'Glassmorphism Bar (AI Planner CTA)', category: 'TopBar' },
  { id: 'minimal-type', name: 'Editorial Typographic Bar (Monospace contact details)', category: 'TopBar' },
  { id: 'saas-clean', name: 'SaaS Minimal Bar (Build version tag)', category: 'TopBar' },
];

const MAIN_NAV_OPTIONS = [
  { id: 'default', name: 'Standard Responsive Navigation (Logo, Links, Search, CTA)', category: 'MainNav' },
  { id: 'airbnb-classic', name: 'Airbnb Floating Search Pill Header ("Where next?")', category: 'MainNav' },
  { id: 'centered-logo', name: 'Centered Brand Logo Header (Left categories, Centered logo)', category: 'MainNav' },
  { id: 'floating-dock', name: 'Apple Floating Capsule Island (Floats centered with blur)', category: 'MainNav' },
  { id: 'split-action', name: 'Split Action Header (Brand left, Badge links, Dual CTAs)', category: 'MainNav' },
  { id: 'lux-editorial', name: 'High-End Editorial Serif Header (Serif logo, Concierge button)', category: 'MainNav' },
  { id: 'brutalist-bold', name: 'High-Contrast Brutalist Header (Yellow canvas, Thick black border)', category: 'MainNav' },
  { id: 'modern-glass', name: 'Glassmorphism Capsule Nav (Dark backdrop blur)', category: 'MainNav' },
  { id: 'minimal-type', name: 'Editorial Typographic Header (Monospace typography)', category: 'MainNav' },
  { id: 'saas-clean', name: 'SaaS Engine Header (Compact logo, Console button)', category: 'MainNav' },
];

const THEME_OPTIONS = [
  { id: 'slideshow-atv', name: 'Cinematic Multi-Image Slideshow Hero', category: 'Slideshow' },
  { id: 'airbnb-classic', name: 'Airbnb Split Search & Gallery Hero', category: 'Airbnb' },
  { id: 'youtube-video', name: 'Full Video Background Hero', category: 'Video' },
  { id: 'split-media-right', name: 'Split Content & Glass Media Card Hero', category: 'Modern Split' },
  { id: 'centered-overlay', name: 'Luxury Centered Cover & Search Overlay', category: 'Centered' },
  { id: 'bento-grid-hero', name: 'Bento Showcase Grid Hero', category: 'Bento UI' },
  { id: 'floating-card-hero', name: 'Floating Island Booking Card Hero', category: 'Floating Card' },
  { id: 'modern-glass', name: 'Glassmorphism Cyber Slate Hero', category: 'Dark Mode' },
  { id: 'minimal-type', name: 'Editorial Typographic Hero', category: 'Minimalist' },
];

const SECTIONS = [
  { id: 'topNav', name: 'Top Navigation' },
  { id: 'mainNav', name: 'Main Navigation' },
  { id: 'hero', name: 'Hero Section' },
  { id: 'featuredTours', name: 'Featured Tours' },
  { id: 'guestFavorites', name: 'Guest Favorites' },
  { id: 'reviews', name: 'Reviews' },
  { id: 'inspiration', name: 'Travel Inspiration' },
  { id: 'footer', name: 'Footer' },
  { id: 'aboutPage', name: 'About Us Page' },
  { id: 'contactPage', name: 'Contact Page' },
  { id: 'blogPage', name: 'Blog Page' },
];

export default function GeneralSettings({ activeTab = 'all' }: { activeTab?: 'company-info' | 'seo' | 'website' | 'domain' | 'builder' | 'all' }) {
  const { tenantId, tenant } = useTenant();
  const [settings, setSettings] = useState<SiteSettings | null>(null);
  const [initialCustomDomain, setInitialCustomDomain] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingFavicon, setUploadingFavicon] = useState(false);
  const [uploadingHero, setUploadingHero] = useState(false);
  const [uploadingHeroMultiple, setUploadingHeroMultiple] = useState(false);
  const [newImageUrl, setNewImageUrl] = useState('');
  const [verifyingDomain, setVerifyingDomain] = useState(false);
  const [showDomainCopied, setShowDomainCopied] = useState<string | null>(null);
  const [verificationResult, setVerificationResult] = useState<{
    domain: string;
    isSubdomain: boolean;
    verified: boolean;
    cnameRecords: string[];
    aRecords: string[];
    dnsError: string | null;
    expectedCname: string;
    expectedA: string;
    checkedAt: string;
    isSandboxEnvironment?: boolean;
  } | null>(null);

  const handleVerifyDomain = async () => {
    if (!settings?.customDomain) return;
    setVerifyingDomain(true);
    setVerificationResult(null);
    try {
      const token = auth.currentUser ? await auth.currentUser.getIdToken() : '';
      const res = await fetch(`/api/tenant/verify-domain?domain=${encodeURIComponent(settings.customDomain)}`, {
        headers: { 'Authorization': `Bearer ${token}` }
      });
      const data = await res.json();
      setVerificationResult(data);
    } catch (err: any) {
      console.error("DNS verification check failed", err);
    } finally {
      setVerifyingDomain(false);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setShowDomainCopied(label);
    setTimeout(() => setShowDomainCopied(null), 2000);
  };

  const defaultSettings: SiteSettings = {
    siteName: tenant?.companyName || 'Rezmatix',
    siteDescription: tenant?.companyName ? `Premium Tours & Adventure Experiences with ${tenant.companyName}` : 'Premium Tours & Adventure Experiences',
    siteKeywords: 'tours, adventure, travel, booking, vacation',
    supportEmail: tenant?.email || 'support@rezmatix.com',
    supportPhone: tenant?.phone || '+62 812-3456-7890',
    whatsappNumber: tenant?.phone || '+62 812-3456-7890',
    logoURL: tenant?.logo || '',
    faviconURL: tenant?.favicon || '',
    heroImage: '',
    officeAddress: tenant?.address || 'Jl. Raya Ubud, Gianyar, Bali, Indonesia 80571',
    primaryColor: tenant?.primaryColor || '#00A651',
    secondaryColor: tenant?.secondaryColor || '#ffffff',
    bodyFont: 'Inter',
    headingFont: 'Space Grotesk',
    currency: 'USD',
    customDomain: tenant?.customDomain || '',
    brandingPreset: 'default',
    footerEmbedCode: '',
    footerEmbedEnabled: true
  };

  useEffect(() => {
    async function fetchSettings() {
      const docRef = doc(db, 'settings', tenantId || 'general');
      const snap = await getDoc(docRef);
      if (snap.exists()) {
        const data = snap.data() as SiteSettings;
        setSettings({ ...defaultSettings, ...data });
        setInitialCustomDomain(data.customDomain || '');
      } else {
        setSettings(defaultSettings);
      }
      setLoading(false);
    }
    fetchSettings();
  }, [tenantId, tenant]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!settings) return;
    setSaving(true);
    setMessage(null);

    try {
      const settingsId = tenantId || 'general';
      await setDoc(doc(db, 'settings', settingsId), sanitizeFirestoreData(settings));

      // Sync footer embed code to website_builder if tenantId exists
      if (tenantId) {
        try {
          const wbRef = doc(db, 'website_builder', tenantId);
          const wbSnap = await getDoc(wbRef);
          if (wbSnap.exists()) {
            await setDoc(wbRef, sanitizeFirestoreData({
              footerEmbedCode: settings.footerEmbedCode || '',
              footerEmbedEnabled: settings.footerEmbedEnabled ?? true
            }), { merge: true });
          }
        } catch (wbErr) {
          console.warn("Failed to sync embed code to website_builder:", wbErr);
        }
      }

      // Sync GA4 settings live for this tenant
      let cleanGaId = (settings.gaMeasurementId || '').trim().toUpperCase();
      const cleanGaScript = (settings.gaCustomScript || '').trim();
      
      if (!cleanGaId && cleanGaScript) {
        cleanGaId = extractMeasurementId(cleanGaScript);
      }

      updateTenantGA(tenantId, cleanGaId, cleanGaScript);

      // Handle Vercel Custom Domain APIs if it changed
      if (tenantId && settings.customDomain !== initialCustomDomain) {
        // If there was an old domain, remove it first
        if (initialCustomDomain) {
          try {
            const token = auth.currentUser ? await auth.currentUser.getIdToken() : '';
            await fetch(`/api/tenant/remove-domain?domain=${encodeURIComponent(initialCustomDomain)}`, { 
              method: 'DELETE',
              headers: { 'Authorization': `Bearer ${token}` }
            });
          } catch (e) {
            console.error("Failed to remove old domain", e);
          }
        }
        
        // If a new domain was added
        if (settings.customDomain) {
          try {
            const token = auth.currentUser ? await auth.currentUser.getIdToken() : '';
            await fetch(`/api/tenant/add-domain`, {
              method: 'POST',
              headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
              body: JSON.stringify({ domain: settings.customDomain })
            });
          } catch (e) {
            console.error("Failed to add new domain", e);
          }
        }
        setInitialCustomDomain(settings.customDomain || '');
      }

      // Sync customDomain to tenant document
      if (tenantId) {
        await setDoc(doc(db, 'tenants', tenantId), {
          customDomain: settings.customDomain || '',
          updatedAt: new Date()
        }, { merge: true });
      }

      setMessage({ type: 'success', text: 'Settings saved successfully!' });
    } catch (err: any) {
      setMessage({ type: 'error', text: err.message });
    } finally {
      setSaving(false);
    }
  };

  const handleSeedData = async () => {
    setSaving(true);
    try {
      // 1. Get first tour for reference
      const toursSnap = await getDocs(query(collection(db, 'tours'), limit(1)));
      if (toursSnap.empty) {
        alert("Please create at least one tour before seeding!");
        return;
      }
      const tour = { id: toursSnap.docs[0].id, ...toursSnap.docs[0].data() } as any;
      const effectiveMax = tour.maxCapacity || 20;

      const dummyBookings: Partial<Booking>[] = Array.from({ length: 5 }, (_, i) => {
        const d = new Date();
        d.setDate(d.getDate() + i + 1);
        const dateStr = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
        
        return {
          tourId: tour.id,
          tourTitle: tour.title,
          supplierId: tour.supplierId || '',
          packageName: tour.packages?.[0]?.name || 'Standard',
          date: dateStr,
          time: '08:30 AM',
          status: 'confirmed',
          paymentStatus: 'paid',
          paymentMethod: 'paypal',
          totalAmount: 150 + (i * 20),
          customerData: {
            fullName: `Test Customer ${i + 1}`,
            email: `test${i + 1}@example.com`,
            phone: `+62812345678${i}`,
            nationality: 'Australia'
          },
          participants: { adults: 2, children: 1 },
          createdAt: serverTimestamp() as any,
          updatedAt: serverTimestamp() as any,
          payoutStatus: 'pending',
          logs: []
        };
      });

      for (const booking of dummyBookings) {
        await addDoc(collection(db, 'bookings'), booking);
        
        // --- Create Inventory for the booking ---
        const inventoryId = `${tour.id}_${booking.date}_08:30 AM`;
        await setDoc(doc(db, 'inventory', inventoryId), {
          tourId: tour.id,
          date: booking.date,
          timeSlot: '08:30 AM',
          bookedCount: 3, // 2 adults + 1 child from dummy booking
          maxCapacity: effectiveMax,
          updatedAt: serverTimestamp()
        });
      }

      // 3. Create a dummy payout
      const dummyPayout: Partial<Payout> = {
        supplierId: tour.supplierId || 'direct',
        supplierName: tour.supplierName || 'Test Supplier',
        amount: 450.00,
        currency: 'USD',
        status: 'pending',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
        bookingIds: [],
        payoutMethod: { 
          type: 'bank_transfer', 
          bankName: 'BCA', 
          accountNumber: '12345678', 
          accountHolder: 'Test Supplier' 
        }
      };
      await addDoc(collection(db, 'payouts'), dummyPayout);

      alert("Successfully seeded 5 bookings and 1 pending payout!");
    } catch (e: any) {
      console.error(e);
      try {
        handleFirestoreError(e, OperationType.CREATE, 'seeding');
      } catch (err: any) {
        alert("Failed to seed data: " + err.message);
      }
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="h-64 flex items-center justify-center"><Loader2 className="animate-spin h-6 w-6 text-slate-400" /></div>;

  if (activeTab === 'domain') {
    return <CustomDomainSettings tenantData={settings} setTenantData={setSettings as any} />;
  }

  const getHeaderInfo = () => {
    switch (activeTab) {
      case 'company-info':
        return { title: 'Company Information', subtitle: 'Manage company name, contacts, and social media handles' };
      case 'seo':
        return { title: 'SEO Settings', subtitle: 'Optimize search engine metadata for higher rank and click rates' };
      case 'website':
        return { title: 'Website Branding & Styles', subtitle: 'Manage colors, fonts, slideshows, and custom assets' };
      case 'builder':
        return { title: 'Website Section Builder', subtitle: 'Dynamically customize and design individual home sections' };
      default:
        return { title: 'General Site Settings', subtitle: 'Configure global branding and meta settings' };
    }
  };
  const headerInfo = getHeaderInfo();

  return (
    <form onSubmit={handleSave} className="space-y-6 max-w-5xl pb-16">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">{headerInfo.title}</h2>
          <p className="text-xs text-slate-500 mt-1">{headerInfo.subtitle}</p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="h-9 px-4 inline-flex items-center justify-center gap-2 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium text-xs transition-colors disabled:opacity-50 cursor-pointer shrink-0 self-start sm:self-auto"
        >
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Save className="h-3.5 w-3.5" />}
          Save changes
        </button>
      </div>

      {message && (
        <div className={cn(
          "px-4 py-3 rounded-xl border flex items-center gap-2.5 text-xs font-medium",
          message.type === 'success' ? "bg-emerald-50 border-emerald-200 text-emerald-800" : "bg-red-50 border-red-200 text-red-800"
        )}>
          {message.type === 'success' ? <Check className="h-4 w-4 text-emerald-600 shrink-0" /> : <Loader2 className="h-4 w-4 shrink-0" />}
          <span>{message.text}</span>
        </div>
      )}

      <div className={cn("grid grid-cols-1 md:grid-cols-2 gap-6", activeTab !== 'all' && "md:grid-cols-1 max-w-4xl")}>
        {/* Basic Info */}
        {(activeTab === 'all' || activeTab === 'company-info' || activeTab === 'website') && (
          <div className="space-y-5 bg-white p-6 rounded-xl border border-slate-200/80 shadow-2xs">
            <h3 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-3.5 flex items-center gap-2">
              <Globe className="h-4 w-4 text-slate-500" />
              Branding & info
            </h3>
            <div className="space-y-4">
              {(activeTab === 'all' || activeTab === 'company-info' || activeTab === 'website') && (
                <>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-700 block">Site name</label>
                    <input
                      type="text"
                      value={settings?.siteName}
                      onChange={(e) => setSettings(s => s ? {...s, siteName: e.target.value} : null)}
                      className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 focus:outline-none focus:border-slate-400 transition-colors"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-700 flex items-center justify-between">
                      <span>Primary destination / region</span>
                      <span className="text-[11px] text-slate-400 font-normal">e.g. Lombok, Tokyo, Bali</span>
                    </label>
                    <input
                      type="text"
                      value={settings?.destinationRegion || ''}
                      onChange={(e) => setSettings(s => s ? {...s, destinationRegion: e.target.value} : null)}
                      placeholder="e.g. Lombok, Tokyo, Bali, Paris"
                      className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-400 transition-colors"
                    />
                  </div>
                </>
              )}
            {activeTab === 'all' && tenantId && (
              <div className="pt-1">
                <div className="bg-slate-50/70 border border-slate-200/80 p-4 rounded-xl space-y-3">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div className="flex items-start gap-3">
                      <div className="h-8 w-8 bg-white border border-slate-200 text-slate-600 rounded-lg flex items-center justify-center shrink-0">
                        <Globe className="h-4 w-4" />
                      </div>
                      <div>
                        <h3 className="text-xs font-semibold text-slate-900">Custom domain pointing</h3>
                        <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                          Point your custom domain (<code className="px-1 py-0.5 bg-white border border-slate-200 rounded text-slate-700 font-mono text-[11px]">www</code>) to <code className="px-1 py-0.5 bg-white border border-slate-200 rounded text-slate-800 font-mono text-[11px]">{tenant?.slug ? `${tenant.slug}.rezmatix.com` : 'youragency.rezmatix.com'}</code>.
                        </p>
                      </div>
                    </div>
                    <a
                      href="?menu=custom-domain"
                      onClick={(e) => {
                        e.preventDefault();
                        const url = new URL(window.location.href);
                        url.searchParams.set('menu', 'custom-domain');
                        window.history.pushState({}, '', url.toString());
                        window.dispatchEvent(new PopStateEvent('popstate'));
                      }}
                      className="h-8 px-3 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-medium transition-colors inline-flex items-center justify-center gap-1 shrink-0 cursor-pointer"
                    >
                      <span>Manage domain</span>
                      <ChevronRight className="h-3.5 w-3.5" />
                    </a>
                  </div>
                </div>
              </div>
            )}
            {(activeTab === 'all' || activeTab === 'company-info' || activeTab === 'website') && (
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700 block">Logo</label>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
                    <div className="md:col-span-1 h-14 bg-slate-50 border border-slate-200/80 rounded-lg flex items-center justify-center p-2 relative overflow-hidden">
                      {settings?.logoURL ? (
                        <img src={settings.logoURL} alt="Logo Preview" className="max-h-full max-w-full object-contain" />
                      ) : (
                        <span className="text-[11px] text-slate-400 font-medium">No logo</span>
                      )}
                    </div>
                    <div className="md:col-span-3">
                      <div className="relative">
                        <ImageIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          value={settings?.logoURL || ''}
                          onChange={(e) => setSettings(s => s ? {...s, logoURL: e.target.value} : null)}
                          className="w-full h-9 bg-white border border-slate-200 rounded-lg pl-9 pr-24 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-400"
                          placeholder="https://example.com/logo.png"
                        />
                        <label className="absolute right-1.5 top-1/2 -translate-y-1/2 h-6 px-2.5 bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-md text-[11px] font-medium cursor-pointer transition-colors flex items-center gap-1">
                          {uploadingLogo ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Upload className="h-3 w-3" />
                          )}
                          <span>Upload</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              setUploadingLogo(true);
                              try {
                                const url = await uploadImage(file);
                                setSettings(s => s ? {...s, logoURL: url} : null);
                              } catch (err) {
                                console.error(err);
                                alert("Failed to upload logo image");
                              } finally {
                                setUploadingLogo(false);
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700 block">Favicon</label>
                  <div className="grid grid-cols-1 md:grid-cols-4 gap-3 items-center">
                    <div className="md:col-span-1 h-14 bg-slate-50 border border-slate-200/80 rounded-lg flex items-center justify-center p-2 relative overflow-hidden">
                      {settings?.faviconURL ? (
                        <div className="flex flex-col items-center justify-center gap-0.5">
                          <img src={settings.faviconURL} alt="Favicon Preview" className="h-6 w-6 object-contain rounded" />
                          <span className="text-[10px] text-slate-400 font-mono">16x16 / 32x32</span>
                        </div>
                      ) : (
                        <span className="text-[11px] text-slate-400 font-medium">No favicon</span>
                      )}
                    </div>
                    <div className="md:col-span-3">
                      <div className="relative">
                        <ImageIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                        <input
                          type="text"
                          value={settings?.faviconURL || ''}
                          onChange={(e) => setSettings(s => s ? {...s, faviconURL: e.target.value} : null)}
                          className="w-full h-9 bg-white border border-slate-200 rounded-lg pl-9 pr-24 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-400"
                          placeholder="https://example.com/favicon.ico"
                        />
                        <label className="absolute right-1.5 top-1/2 -translate-y-1/2 h-6 px-2.5 bg-slate-50 border border-slate-200 hover:bg-slate-100 text-slate-700 rounded-md text-[11px] font-medium cursor-pointer transition-colors flex items-center gap-1">
                          {uploadingFavicon ? (
                            <Loader2 className="h-3 w-3 animate-spin" />
                          ) : (
                            <Upload className="h-3 w-3" />
                          )}
                          <span>Upload</span>
                          <input
                            type="file"
                            accept="image/*"
                            className="hidden"
                            onChange={async (e) => {
                              const file = e.target.files?.[0];
                              if (!file) return;
                              setUploadingFavicon(true);
                              try {
                                const url = await uploadImage(file);
                                setSettings(s => s ? {...s, faviconURL: url} : null);
                              } catch (err) {
                                console.error(err);
                                alert("Failed to upload favicon image");
                              } finally {
                                setUploadingFavicon(false);
                              }
                            }}
                          />
                        </label>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {(activeTab === 'all' || activeTab === 'website') && (
              <div className="space-y-5 border border-slate-200/80 rounded-xl p-6 bg-white shadow-2xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Zap className="h-4 w-4 text-slate-600" />
                      <h3 className="text-sm font-semibold text-slate-900">Top Announcement Bar</h3>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Manage promotional messages, announcements, or updates displayed at the top bar across your website.
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={settings?.topBarEnabled ?? false}
                      onChange={(e) => setSettings(s => s ? { ...s, topBarEnabled: e.target.checked } : null)}
                      className="sr-only peer"
                    />
                    <div className="w-10 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-slate-900"></div>
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Badge / Tagline</label>
                    <input
                      type="text"
                      value={settings?.topBarBadge ?? ''}
                      onChange={(e) => setSettings(s => s ? { ...s, topBarBadge: e.target.value } : null)}
                      placeholder="e.g. NEW, SPECIAL OFFER, SEASONAL"
                      className="w-full h-9 px-3 rounded-lg text-xs border border-slate-200 focus:outline-none focus:border-slate-400 bg-white text-slate-900"
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">CTA Link Text</label>
                    <input
                      type="text"
                      value={settings?.topBarLinkText ?? ''}
                      onChange={(e) => setSettings(s => s ? { ...s, topBarLinkText: e.target.value } : null)}
                      placeholder="e.g. Book Now, View Deals, Contact Us"
                      className="w-full h-9 px-3 rounded-lg text-xs border border-slate-200 focus:outline-none focus:border-slate-400 bg-white text-slate-900"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">Announcement / Promotional Message</label>
                    <input
                      type="text"
                      value={settings?.topBarText ?? ''}
                      onChange={(e) => setSettings(s => s ? { ...s, topBarText: e.target.value } : null)}
                      placeholder="e.g. Save 15% on all Mount Batur & Ubud tours this week!"
                      className="w-full h-9 px-3 rounded-lg text-xs border border-slate-200 focus:outline-none focus:border-slate-400 bg-white text-slate-900"
                    />
                  </div>

                  <div className="md:col-span-2">
                    <label className="block text-xs font-medium text-slate-700 mb-1.5">CTA Redirect URL / Link</label>
                    <input
                      type="text"
                      value={settings?.topBarLink ?? ''}
                      onChange={(e) => setSettings(s => s ? { ...s, topBarLink: e.target.value } : null)}
                      placeholder="e.g. /tours, /contact, or WhatsApp link"
                      className="w-full h-9 px-3 rounded-lg text-xs border border-slate-200 focus:outline-none focus:border-slate-400 bg-white text-slate-900"
                    />
                  </div>
                </div>

                {/* Dark Live Preview */}
                <div className="pt-3 border-t border-slate-100">
                  <span className="text-xs font-medium text-slate-500 block mb-2">Live Top Bar Preview</span>
                  <div className="bg-slate-900 text-slate-100 rounded-lg px-3.5 py-2.5 border border-slate-800 flex items-center justify-between text-xs">
                    <div className="flex items-center gap-2 overflow-hidden truncate">
                      {settings?.topBarBadge && (
                        <span className="bg-white/10 text-slate-100 border border-white/15 text-[11px] font-medium px-2 py-0.5 rounded flex-shrink-0">
                          {settings.topBarBadge}
                        </span>
                      )}
                      <span className="truncate">{settings?.topBarText || 'Your announcement message preview...'}</span>
                    </div>
                    {settings?.topBarLinkText && (
                      <span className="font-medium text-white underline underline-offset-2 ml-2 flex-shrink-0">{settings.topBarLinkText} &rarr;</span>
                    )}
                  </div>
                </div>
              </div>
            )}

            {(activeTab === 'all' || activeTab === 'website') && (
              <div className="space-y-5 border border-slate-200/80 rounded-xl p-6 bg-white shadow-2xs">
                <div className="flex items-center justify-between border-b border-slate-100 pb-4">
                  <div>
                    <div className="flex items-center gap-2">
                      <Award className="h-4 w-4 text-slate-600" />
                      <h3 className="text-sm font-semibold text-slate-900">External Review Widgets</h3>
                    </div>
                    <p className="text-xs text-slate-500 mt-0.5">
                      Configure Tripadvisor, Google Maps, and Airbnb ratings displayed on your storefront.
                    </p>
                  </div>
                  <label className="relative inline-flex items-center cursor-pointer shrink-0">
                    <input
                      type="checkbox"
                      checked={settings?.externalReviewsEnabled ?? true}
                      onChange={(e) => setSettings(s => s ? { ...s, externalReviewsEnabled: e.target.checked } : null)}
                      className="sr-only peer"
                    />
                    <div className="w-10 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-slate-900"></div>
                  </label>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  {/* Google Maps Card */}
                  <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24">
                          <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/>
                          <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/>
                          <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"/>
                          <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"/>
                        </svg>
                        <span className="font-semibold text-xs text-slate-900">Google Maps</span>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings?.googleReviewsEnabled ?? true}
                          onChange={(e) => setSettings(s => s ? { ...s, googleReviewsEnabled: e.target.checked } : null)}
                          className="sr-only peer"
                        />
                        <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-slate-900"></div>
                      </label>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Review Link</label>
                      <input
                        type="text"
                        value={settings?.googleReviewUrl ?? ''}
                        onChange={(e) => setSettings(s => s ? { ...s, googleReviewUrl: e.target.value } : null)}
                        placeholder="https://maps.google.com/..."
                        className="w-full h-9 px-3 rounded-lg text-xs bg-white border border-slate-200 focus:outline-none focus:border-slate-400 text-slate-900"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Rating</label>
                        <input
                          type="number"
                          step="0.1"
                          max="5"
                          min="1"
                          value={settings?.googleRating ?? 4.9}
                          onChange={(e) => setSettings(s => s ? { ...s, googleRating: parseFloat(e.target.value) || 4.9 } : null)}
                          className="w-full h-9 px-3 rounded-lg text-xs bg-white border border-slate-200 focus:outline-none focus:border-slate-400 text-slate-900 font-medium tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Count</label>
                        <input
                          type="number"
                          value={settings?.googleReviewCount ?? 520}
                          onChange={(e) => setSettings(s => s ? { ...s, googleReviewCount: parseInt(e.target.value, 10) || 520 } : null)}
                          className="w-full h-9 px-3 rounded-lg text-xs bg-white border border-slate-200 focus:outline-none focus:border-slate-400 text-slate-900 font-medium tabular-nums"
                        />
                      </div>
                    </div>
                  </div>

                  {/* TripAdvisor Card */}
                  <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-4 h-4 rounded-full bg-emerald-600 text-white font-semibold text-[9px] flex items-center justify-center shrink-0">TA</span>
                        <span className="font-semibold text-xs text-slate-900">TripAdvisor</span>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings?.tripadvisorEnabled ?? true}
                          onChange={(e) => setSettings(s => s ? { ...s, tripadvisorEnabled: e.target.checked } : null)}
                          className="sr-only peer"
                        />
                        <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-slate-900"></div>
                      </label>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Listing Link</label>
                      <input
                        type="text"
                        value={settings?.tripadvisorUrl ?? ''}
                        onChange={(e) => setSettings(s => s ? { ...s, tripadvisorUrl: e.target.value } : null)}
                        placeholder="https://www.tripadvisor.com/..."
                        className="w-full h-9 px-3 rounded-lg text-xs bg-white border border-slate-200 focus:outline-none focus:border-slate-400 text-slate-900"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Rating</label>
                        <input
                          type="number"
                          step="0.1"
                          max="5"
                          min="1"
                          value={settings?.tripadvisorRating ?? 5.0}
                          onChange={(e) => setSettings(s => s ? { ...s, tripadvisorRating: parseFloat(e.target.value) || 5.0 } : null)}
                          className="w-full h-9 px-3 rounded-lg text-xs bg-white border border-slate-200 focus:outline-none focus:border-slate-400 text-slate-900 font-medium tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Count</label>
                        <input
                          type="number"
                          value={settings?.tripadvisorReviewCount ?? 342}
                          onChange={(e) => setSettings(s => s ? { ...s, tripadvisorReviewCount: parseInt(e.target.value, 10) || 342 } : null)}
                          className="w-full h-9 px-3 rounded-lg text-xs bg-white border border-slate-200 focus:outline-none focus:border-slate-400 text-slate-900 font-medium tabular-nums"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Airbnb Card */}
                  <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <span className="w-4 h-4 rounded-full bg-rose-600 text-white font-semibold text-[9px] flex items-center justify-center shrink-0">ab</span>
                        <span className="font-semibold text-xs text-slate-900">Airbnb</span>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={settings?.airbnbEnabled ?? true}
                          onChange={(e) => setSettings(s => s ? { ...s, airbnbEnabled: e.target.checked } : null)}
                          className="sr-only peer"
                        />
                        <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-slate-900"></div>
                      </label>
                    </div>

                    <div>
                      <label className="block text-xs font-medium text-slate-600 mb-1">Host Listing Link</label>
                      <input
                        type="text"
                        value={settings?.airbnbUrl ?? ''}
                        onChange={(e) => setSettings(s => s ? { ...s, airbnbUrl: e.target.value } : null)}
                        placeholder="https://www.airbnb.com/..."
                        className="w-full h-9 px-3 rounded-lg text-xs bg-white border border-slate-200 focus:outline-none focus:border-slate-400 text-slate-900"
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Rating</label>
                        <input
                          type="number"
                          step="0.1"
                          max="5"
                          min="1"
                          value={settings?.airbnbRating ?? 4.95}
                          onChange={(e) => setSettings(s => s ? { ...s, airbnbRating: parseFloat(e.target.value) || 4.95 } : null)}
                          className="w-full h-9 px-3 rounded-lg text-xs bg-white border border-slate-200 focus:outline-none focus:border-slate-400 text-slate-900 font-medium tabular-nums"
                        />
                      </div>
                      <div>
                        <label className="block text-xs font-medium text-slate-600 mb-1">Count</label>
                        <input
                          type="number"
                          value={settings?.airbnbReviewCount ?? 185}
                          onChange={(e) => setSettings(s => s ? { ...s, airbnbReviewCount: parseInt(e.target.value, 10) || 185 } : null)}
                          className="w-full h-9 px-3 rounded-lg text-xs bg-white border border-slate-200 focus:outline-none focus:border-slate-400 text-slate-900 font-medium tabular-nums"
                        />
                      </div>
                    </div>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between">
                  <p className="text-xs text-slate-500 flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                    Changes reflect on your storefront review section once saved.
                  </p>
                </div>
              </div>
            )}

            {(activeTab === 'all' || activeTab === 'website') && (
              <div className="space-y-4 border border-slate-200/80 rounded-xl p-6 bg-white shadow-2xs">
              <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
                <div>
                  <h3 className="text-sm font-semibold text-slate-900">Hero Gallery & Slideshow Images</h3>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Upload or paste URLs for images used in your homepage Hero Slideshow or Split Search gallery.
                  </p>
                </div>
                <label className="h-9 px-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-medium cursor-pointer transition-colors flex items-center gap-1.5 self-end sm:self-auto whitespace-nowrap shrink-0">
                  {uploadingHeroMultiple ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Upload className="h-3.5 w-3.5" />
                  )}
                  <span>Upload Image(s)</span>
                  <input 
                    type="file" 
                    accept="image/*" 
                    multiple
                    className="hidden" 
                    onChange={async (e) => {
                      const files = e.target.files;
                      if (!files || files.length === 0) return;
                      setUploadingHeroMultiple(true);
                      try {
                        const urls: string[] = [];
                        for (let i = 0; i < files.length; i++) {
                          const url = await uploadImage(files[i]);
                          urls.push(url);
                        }
                        setSettings(s => {
                          if (!s) return null;
                          const currentImages = s.heroImages || (s.heroImage ? [s.heroImage] : []);
                          const updatedImages = [...currentImages, ...urls];
                          return {
                            ...s,
                            heroImages: updatedImages,
                            heroImage: updatedImages[0] || ''
                          };
                        });
                      } catch (err) {
                        console.error(err);
                        alert("Failed to upload slideshow images");
                      } finally {
                        setUploadingHeroMultiple(false);
                      }
                    }}
                  />
                </label>
              </div>

              {/* Add URL Row */}
              <div className="flex gap-2">
                <div className="relative flex-1">
                  <ImageIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input 
                    type="text" 
                    value={newImageUrl}
                    onChange={(e) => setNewImageUrl(e.target.value)}
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg pl-9 pr-3 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                    placeholder="Paste external image URL (e.g. https://example.com/banner.jpg)"
                  />
                </div>
                <button
                  type="button"
                  onClick={() => {
                    if (!newImageUrl.trim()) return;
                    setSettings(s => {
                      if (!s) return null;
                      const currentImages = s.heroImages || (s.heroImage ? [s.heroImage] : []);
                      const updatedImages = [...currentImages, newImageUrl.trim()];
                      return {
                        ...s,
                        heroImages: updatedImages,
                        heroImage: updatedImages[0] || ''
                      };
                    });
                    setNewImageUrl('');
                  }}
                  className="h-9 px-3.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 flex-shrink-0 cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add URL</span>
                </button>
              </div>

              {/* Grid of images */}
              {settings?.heroImages && settings.heroImages.length > 0 ? (
                <div className="grid grid-cols-1 gap-2.5 mt-3">
                  {settings.heroImages.map((img, idx) => (
                    <div key={idx} className="flex flex-col sm:flex-row items-start sm:items-center gap-3.5 bg-slate-50/70 p-3 border border-slate-200/80 rounded-lg w-full">
                      {/* Thumbnail */}
                      <div className="h-14 w-24 rounded-md bg-white border border-slate-200 overflow-hidden flex-shrink-0 flex items-center justify-center self-center sm:self-auto">
                        <img src={img} alt={`Slide ${idx + 1}`} className="h-full w-full object-cover" />
                      </div>
                      
                      {/* URL text input */}
                      <div className="flex-1 min-w-0 w-full">
                        <span className="text-xs font-medium text-slate-600 block mb-1 tabular-nums">Slide {idx + 1} Image URL</span>
                        <input
                          type="text"
                          value={img}
                          onChange={(e) => {
                            const val = e.target.value;
                            setSettings(s => {
                              if (!s) return null;
                              const updated = [...(s.heroImages || [])];
                              updated[idx] = val;
                              return {
                                ...s,
                                heroImages: updated,
                                heroImage: updated[0] || ''
                              };
                            });
                          }}
                          className="w-full h-8 bg-white border border-slate-200 rounded-md px-2.5 text-xs text-slate-900 focus:outline-none focus:border-slate-400 truncate"
                        />
                      </div>

                      {/* Controls */}
                      <div className="flex items-center gap-1 flex-shrink-0 self-end sm:self-auto mt-1 sm:mt-0">
                        <button
                          type="button"
                          disabled={idx === 0}
                          onClick={() => {
                            if (idx === 0) return;
                            setSettings(s => {
                              if (!s) return null;
                              const updated = [...(s.heroImages || [])];
                              const temp = updated[idx];
                              updated[idx] = updated[idx - 1];
                              updated[idx - 1] = temp;
                              return {
                                ...s,
                                heroImages: updated,
                                heroImage: updated[0] || ''
                              };
                            });
                          }}
                          className="p-1.5 bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-30 text-slate-600 rounded-md transition-colors cursor-pointer"
                          title="Move Up"
                          aria-label={`Move slide ${idx + 1} up`}
                        >
                          <ArrowUp className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          disabled={idx === (settings.heroImages?.length || 0) - 1}
                          onClick={() => {
                            if (idx === (settings.heroImages?.length || 0) - 1) return;
                            setSettings(s => {
                              if (!s) return null;
                              const updated = [...(s.heroImages || [])];
                              const temp = updated[idx];
                              updated[idx] = updated[idx + 1];
                              updated[idx + 1] = temp;
                              return {
                                ...s,
                                heroImages: updated,
                                heroImage: updated[0] || ''
                              };
                            });
                          }}
                          className="p-1.5 bg-white border border-slate-200 hover:bg-slate-100 disabled:opacity-30 text-slate-600 rounded-md transition-colors cursor-pointer"
                          title="Move Down"
                          aria-label={`Move slide ${idx + 1} down`}
                        >
                          <ArrowDown className="h-3.5 w-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            setSettings(s => {
                              if (!s) return null;
                              const updated = (s.heroImages || []).filter((_, i) => i !== idx);
                              return {
                                ...s,
                                heroImages: updated,
                                heroImage: updated[0] || ''
                              };
                            });
                          }}
                          className="p-1.5 bg-white border border-slate-200 hover:bg-rose-50 hover:border-rose-200 text-rose-600 rounded-md transition-colors ml-1 cursor-pointer"
                          title="Remove Image"
                          aria-label={`Remove slide ${idx + 1}`}
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              ) : (
                settings?.heroImage ? (
                  <div className="flex items-center gap-4 bg-slate-50/70 p-3 border border-slate-200/80 rounded-lg">
                    <div className="h-14 w-24 rounded-md bg-white border border-slate-200 overflow-hidden flex-shrink-0 flex items-center justify-center">
                      <img src={settings.heroImage} alt="Single Hero" className="h-full w-full object-cover" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <span className="text-xs font-medium text-slate-700 block mb-0.5">Primary Hero Image (Migrate to slideshow)</span>
                      <p className="text-xs text-slate-500 truncate">{settings.heroImage}</p>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setSettings(s => {
                          if (!s) return null;
                          return {
                            ...s,
                            heroImages: [s.heroImage || ''],
                          };
                        });
                      }}
                      className="h-8 px-3 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-medium transition-colors cursor-pointer shrink-0"
                    >
                      Convert to Slideshow
                    </button>
                  </div>
                ) : (
                  <div className="border border-dashed border-slate-200 rounded-xl py-8 text-center text-slate-400">
                    <ImageIcon className="h-7 w-7 mx-auto mb-2 text-slate-300" />
                    <p className="text-xs font-medium text-slate-700">No custom slideshow images</p>
                    <p className="text-xs text-slate-500 mt-0.5 px-4">Upload or paste image URLs to replace the default homepage slideshow slides.</p>
                  </div>
                )
              )}
            </div>
          )}
            {(activeTab === 'all' || activeTab === 'company-info') && (
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">Office Address</label>
                <div className="relative">
                  <MapPin className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input 
                    type="text" 
                    value={settings?.officeAddress}
                    onChange={(e) => setSettings(s => s ? {...s, officeAddress: e.target.value} : null)}
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg pl-9 pr-3 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                    placeholder="Jl. Raya Ubud, Bali..."
                  />
                </div>
              </div>
            )}
          </div>
        </div>
      )}

        {/* Contact Info */}
        {(activeTab === 'all' || activeTab === 'company-info') && (
          <div className="space-y-5 bg-white p-6 rounded-xl border border-slate-200/80 shadow-2xs">
            <h3 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-3.5 flex items-center gap-2">
              <Mail className="h-4 w-4 text-slate-600" />
              Support & Contact Channels
            </h3>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">Support Email</label>
                <div className="relative">
                  <Mail className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input 
                    type="email" 
                    value={settings?.supportEmail}
                    onChange={(e) => setSettings(s => s ? {...s, supportEmail: e.target.value} : null)}
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg pl-9 pr-3 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">Support Phone</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input 
                    type="text" 
                    value={settings?.supportPhone}
                    onChange={(e) => setSettings(s => s ? {...s, supportPhone: e.target.value} : null)}
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg pl-9 pr-3 text-xs text-slate-900 tabular-nums focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">WhatsApp Number</label>
                <div className="relative">
                  <Phone className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input 
                    type="text" 
                    value={settings?.whatsappNumber}
                    onChange={(e) => setSettings(s => s ? {...s, whatsappNumber: e.target.value} : null)}
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg pl-9 pr-3 text-xs text-slate-900 tabular-nums focus:outline-none focus:border-slate-400"
                    placeholder="+62..."
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Visuals */}
        {(activeTab === 'all' || activeTab === 'website') && (
          <div className="space-y-5 bg-white p-6 rounded-xl border border-slate-200/80 shadow-2xs">
            <h3 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-3.5 flex items-center gap-2">
              <Palette className="h-4 w-4 text-slate-600" />
              Visual Identity & Design Presets
            </h3>

            {/* Visual Branding & Layout Presets Reference */}
            <div className="space-y-3 pb-5 border-b border-slate-100">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-slate-700">
                  Layout & Design Presets (Mobile & Desktop)
                </span>
                <span className="text-xs text-slate-500">
                  Managed in Website Builder
                </span>
              </div>
              <div className="bg-slate-50 border border-slate-200/80 rounded-lg p-4 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3">
                <div>
                  <h4 className="text-xs font-semibold text-slate-900">Desktop & Mobile Design Presets are in Website Builder</h4>
                  <p className="text-xs text-slate-500 mt-0.5">
                    Browse all desktop themes and mobile storefront layouts inside the Website Builder menu.
                  </p>
                </div>
                <div className="text-xs text-slate-600 shrink-0">
                  Active: <span className="font-semibold text-slate-900 font-mono">{settings?.brandingPreset || 'default'}</span>
                </div>
              </div>
            </div>

            {/* Manual Style Overrides (Collapsible or labeled appropriately if not using preset) */}
            <div className={cn(
              "space-y-4 transition-opacity duration-200",
              (settings?.brandingPreset || 'default') !== 'default' && "opacity-45 pointer-events-none"
            )}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700">
                  Manual Custom Style Overrides
                </span>
                {(settings?.brandingPreset || 'default') !== 'default' && (
                  <span className="text-xs text-slate-400">
                    Disabled while a design preset is active
                  </span>
                )}
              </div>
              <div className="grid grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">Primary Color</label>
                <div className="flex items-center gap-2">
                  <input 
                    type="color" 
                    value={settings?.primaryColor}
                    onChange={(e) => setSettings(s => s ? {...s, primaryColor: e.target.value} : null)}
                    className="h-9 w-9 p-0.5 border border-slate-200 rounded-lg bg-white cursor-pointer"
                  />
                  <input 
                    type="text" 
                    value={settings?.primaryColor}
                    onChange={(e) => setSettings(s => s ? {...s, primaryColor: e.target.value} : null)}
                    className="flex-1 h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono uppercase text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">Secondary Color</label>
                <div className="flex items-center gap-2">
                  <input 
                    type="color" 
                    value={settings?.secondaryColor}
                    onChange={(e) => setSettings(s => s ? {...s, secondaryColor: e.target.value} : null)}
                    className="h-9 w-9 p-0.5 border border-slate-200 rounded-lg bg-white cursor-pointer"
                  />
                  <input 
                    type="text" 
                    value={settings?.secondaryColor}
                    onChange={(e) => setSettings(s => s ? {...s, secondaryColor: e.target.value} : null)}
                    className="flex-1 h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono uppercase text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>
            </div>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">Heading Font (Google Font)</label>
                <div className="relative">
                  <Type className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input 
                    type="text" 
                    value={settings?.headingFont}
                    onChange={(e) => setSettings(s => s ? {...s, headingFont: e.target.value} : null)}
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg pl-9 pr-3 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                    placeholder="Plus Jakarta Sans"
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">Body Font (Google Font)</label>
                <div className="relative">
                  <Type className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input 
                    type="text" 
                    value={settings?.bodyFont}
                    onChange={(e) => setSettings(s => s ? {...s, bodyFont: e.target.value} : null)}
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg pl-9 pr-3 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                    placeholder="DM Sans"
                  />
                </div>
              </div>
            </div>
          </div>
          </div>
        )}

        {/* Mobile Experience & Header Hook Section */}
        {(activeTab === 'all' || activeTab === 'website') && (
          <div className="space-y-5 bg-white p-6 rounded-xl border border-slate-200/80 shadow-2xs">
            <div className="border-b border-slate-100 pb-3.5">
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Smartphone className="h-4 w-4 text-slate-600" />
                Mobile Presentation & Header Hook
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Customize conversion hooks, trust captions, and layout presets tailored for smartphone visitors.
              </p>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">Mobile Hook Title (Headline)</label>
                <input 
                  type="text" 
                  value={settings?.mobileHookTitle || ''}
                  onChange={(e) => setSettings(s => s ? {...s, mobileHookTitle: e.target.value} : null)}
                  className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                  placeholder="e.g. Book Your Bali Tour"
                />
                <span className="block text-[11px] text-slate-500">Replaces generic title with an actionable booking headline.</span>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">Mobile Hook Subtitle / Trust Label</label>
                <input 
                  type="text" 
                  value={settings?.mobileHookSubtitle || ''}
                  onChange={(e) => setSettings(s => s ? {...s, mobileHookSubtitle: e.target.value} : null)}
                  className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                  placeholder="e.g. Verified Local Partner"
                />
                <span className="block text-[11px] text-slate-500">Subtitle displayed directly under the mobile header hook.</span>
              </div>
            </div>

            <div className="space-y-1.5 pt-3 border-t border-slate-100">
              <label className="block text-xs font-medium text-slate-700">Mobile Frontpage Layout Preset</label>
              <select
                value={settings?.mobilePreset || 'joytime-special'}
                onChange={(e) => setSettings(s => s ? {...s, mobilePreset: e.target.value as any} : null)}
                className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-medium text-slate-900 focus:outline-none focus:border-slate-400 cursor-pointer"
              >
                <option value="joytime-special">JoyTime Super-App (Special Default Preset · Asian Travel Super-App)</option>
                <option value="klook-explorer">Klook Explorer (2-Column Tour Cards & Fast Filters)</option>
                <option value="getyourguide-activity">GetYourGuide Activity (Activity List & Bestseller Badges)</option>
                <option value="airbnb-experiences">Airbnb Experiences (Photo-First & Authentic)</option>
                <option value="viator-classic">Viator Classic (High Trust & Scarcity Badges)</option>
                <option value="tripadvisor-wanderer">Tripadvisor Wanderer (Bubble Ratings & Rank Badges)</option>
                <option value="luxury-concierge">Luxury Concierge (Obsidian & Champagne Gold)</option>
                <option value="boutique-minimalist">Boutique Minimalist (Clean Scandinavian Monochrome)</option>
                <option value="nordic-adventure">Nordic Adventure (Forest Green & Trail Badges)</option>
                <option value="tokyo-cyber">Tokyo Cyber (Slate & Instant Pass Sync)</option>
                <option value="island-breeze">Island Breeze (Tropical Resort & Turquoise)</option>
              </select>
            </div>
          </div>
        )}

        {/* Hero Section */}
        {(activeTab === 'all' || activeTab === 'website') && (
          <div className="space-y-5 bg-white p-6 rounded-xl border border-slate-200/80 shadow-2xs">
            <h3 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-3.5 flex items-center gap-2">
              <Video className="h-4 w-4 text-slate-600" />
              Hero Content
            </h3>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">Hero Title</label>
                <input 
                  type="text" 
                  value={settings?.heroTitle || ''}
                  onChange={(e) => setSettings(s => s ? {...s, heroTitle: e.target.value} : null)}
                  className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                  placeholder="e.g. Discover Balinese Wonders"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">Hero Subtitle / Kicker</label>
                <input 
                  type="text" 
                  value={settings?.heroSubtitle || ''}
                  onChange={(e) => setSettings(s => s ? {...s, heroSubtitle: e.target.value} : null)}
                  className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                  placeholder="e.g. Private Bali Expeditions"
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">Hero Description</label>
                <textarea 
                  value={settings?.heroDescription || ''}
                  onChange={(e) => setSettings(s => s ? {...s, heroDescription: e.target.value} : null)}
                  className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-slate-400 min-h-[80px]"
                  placeholder="e.g. Curated expeditions and private custom adventures..."
                />
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">Hero YouTube URL</label>
                <div className="relative">
                  <Video className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input 
                    type="text" 
                    value={settings?.heroYoutubeUrl || ''}
                    onChange={(e) => setSettings(s => s ? {...s, heroYoutubeUrl: e.target.value} : null)}
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg pl-9 pr-3 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                    placeholder="https://www.youtube.com/watch?v=..."
                  />
                </div>
                <p className="text-[11px] text-slate-500">
                  If provided, this video replaces the static hero image on the home page.
                </p>
              </div>
            </div>
          </div>
        )}

        {/* SEO & Social */}
        {(activeTab === 'all' || activeTab === 'seo') && (
          <div className="space-y-6 bg-white p-6 rounded-xl border border-slate-200/80 shadow-2xs col-span-1 md:col-span-2">
            <h3 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-3.5 flex items-center gap-2">
              <Search className="h-4 w-4 text-slate-600" />
              SEO & Generative Engine Optimization (GEO)
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">Default Meta Title</label>
                  <input 
                    type="text" 
                    value={settings?.metaTitle || ''}
                    onChange={(e) => setSettings(s => s ? {...s, metaTitle: e.target.value} : null)}
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                    placeholder="e.g. Best Adventure Tours in Bali"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">Home Title Format</label>
                  <input 
                    type="text" 
                    value={settings?.homeTitleFormat || '{{siteName}} - Adventure Tours in Bali'}
                    onChange={(e) => setSettings(s => s ? {...s, homeTitleFormat: e.target.value} : null)}
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                    placeholder="{{siteName}} - Your Slogan"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">Page Title Format</label>
                  <input 
                    type="text" 
                    value={settings?.pageTitleFormat || '{{title}} | {{siteName}}'}
                    onChange={(e) => setSettings(s => s ? {...s, pageTitleFormat: e.target.value} : null)}
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                    placeholder="{{title}} | {{siteName}}"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">Tour Title Format</label>
                  <input 
                    type="text" 
                    value={settings?.tourTitleFormat || '{{title}} | {{siteName}}'}
                    onChange={(e) => setSettings(s => s ? {...s, tourTitleFormat: e.target.value} : null)}
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                    placeholder="{{title}} | {{siteName}}"
                  />
                  <p className="text-[11px] text-slate-500">Use {"{{title}}"} and {"{{siteName}}"} placeholders.</p>
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">Blog Title Format</label>
                  <input 
                    type="text" 
                    value={settings?.blogTitleFormat || '{{title}} - {{siteName}}'}
                    onChange={(e) => setSettings(s => s ? {...s, blogTitleFormat: e.target.value} : null)}
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                    placeholder="{{title}} - {{siteName}}"
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">Global Meta Description</label>
                  <textarea 
                    rows={4}
                    value={settings?.siteDescription}
                    onChange={(e) => setSettings(s => s ? {...s, siteDescription: e.target.value} : null)}
                    className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2.5 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                    placeholder="Describe your travel agency for search engines and AI crawlers..."
                  />
                  <p className="text-[11px] text-slate-500">Optimal length: 110–160 characters for standard SEO.</p>
                </div>
              </div>

              <div className="space-y-4">
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">Keywords</label>
                  <input 
                    type="text" 
                    value={settings?.siteKeywords}
                    onChange={(e) => setSettings(s => s ? {...s, siteKeywords: e.target.value} : null)}
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                    placeholder="adventure, bali, tour, trekking..."
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="block text-xs font-medium text-slate-700">Default Social Sharing (OG) Image URL</label>
                  <div className="relative">
                    <ImageIcon className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                    <input 
                      type="text" 
                      value={settings?.ogImage || ''}
                      onChange={(e) => setSettings(s => s ? {...s, ogImage: e.target.value} : null)}
                      className="w-full h-9 bg-white border border-slate-200 rounded-lg pl-9 pr-3 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                      placeholder="https://example.com/social-preview.jpg"
                    />
                  </div>
                  <p className="text-[11px] text-slate-500">Appears when your storefront is shared on WhatsApp, Facebook, or X.</p>
                </div>
                
                <div className="p-4 bg-slate-50/70 rounded-xl border border-slate-200/80">
                  <div className="flex items-center justify-between gap-4">
                     <div className="flex items-center gap-3">
                        <Bot className="h-4 w-4 text-slate-600 shrink-0" />
                        <div>
                          <span className="block text-xs font-semibold text-slate-900">AI Crawler Visibility</span>
                          <span className="block text-[11px] text-slate-500">Allow GPTBot, ChatGPT, and other AI models to index your storefront for GEO.</span>
                        </div>
                     </div>
                     <button 
                      type="button"
                      onClick={() => setSettings(s => s ? {...s, allowAICrawlers: !s.allowAICrawlers} : null)}
                      aria-label="Toggle AI Crawler Visibility"
                      className={cn(
                        "relative inline-flex h-5 w-10 items-center rounded-full transition-colors shrink-0 cursor-pointer",
                        settings?.allowAICrawlers ? "bg-slate-900" : "bg-slate-200"
                      )}
                     >
                       <span className={cn(
                         "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                         settings?.allowAICrawlers ? "translate-x-5" : "translate-x-0.5"
                       )} />
                     </button>
                  </div>
                </div>
              </div>
            </div>

            {/* Google Analytics, Tag Manager & Google Ads Conversion Tracking Box */}
            <div className="mt-6 pt-6 border-t border-slate-100">
              <div className="p-5 bg-slate-50/70 rounded-xl border border-slate-200/80 space-y-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <div className="p-2 bg-white border border-slate-200 text-slate-700 rounded-lg">
                      <Zap className="h-4 w-4" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-slate-900">Google Tag Manager, GA4 & Google Ads Tracking</h4>
                      <p className="text-xs text-slate-500">Automatic pageviews, e-commerce transactions, and Google Ads conversion tracking.</p>
                    </div>
                  </div>
                  <span className="text-xs text-slate-500 self-start sm:self-auto">
                    Multi-tag ready
                  </span>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
                  <div>
                    <label className="text-xs font-medium text-slate-700 block mb-1.5">
                      Google Tag Manager ID
                    </label>
                    <input 
                      type="text" 
                      value={settings?.gtmId || ''}
                      onChange={(e) => {
                        const val = e.target.value.toUpperCase().trim();
                        setSettings(s => s ? {...s, gtmId: val} : null);
                      }}
                      placeholder="e.g. GTM-XXXXXXX"
                      className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-400"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">Container ID (starts with GTM-)</p>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-700 block mb-1.5">
                      Google Ads ID (Conversion ID)
                    </label>
                    <input 
                      type="text" 
                      value={settings?.googleAdsId || ''}
                      onChange={(e) => {
                        const val = e.target.value.toUpperCase().trim();
                        setSettings(s => s ? {...s, googleAdsId: val} : null);
                      }}
                      placeholder="e.g. AW-123456789"
                      className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-400"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">Account tracking ID (starts with AW-)</p>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-700 block mb-1.5">
                      Google Ads Conversion Label
                    </label>
                    <input 
                      type="text" 
                      value={settings?.googleAdsConversionLabel || ''}
                      onChange={(e) => {
                        const val = e.target.value.trim();
                        setSettings(s => s ? {...s, googleAdsConversionLabel: val} : null);
                      }}
                      placeholder="e.g. AbCdEfGhIjKlMnOp"
                      className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-400"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">Optional purchase/lead conversion label</p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-1">
                  <div>
                    <label className="text-xs font-medium text-slate-700 block mb-1.5">
                      GA4 Measurement ID
                    </label>
                    <input 
                      type="text" 
                      value={settings?.gaMeasurementId || ''}
                      onChange={(e) => {
                        const val = e.target.value.toUpperCase().trim();
                        setSettings(s => s ? {...s, gaMeasurementId: val} : null);
                      }}
                      placeholder="e.g. G-XXXXXXXXXX"
                      className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-400"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">Found in GA4 &gt; Data Streams (starts with G-)</p>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-700 block mb-1.5">
                      Custom Head Scripts (&lt;head&gt;)
                    </label>
                    <textarea 
                      rows={2}
                      value={settings?.gaCustomScript || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSettings(s => s ? {...s, gaCustomScript: val} : null);
                      }}
                      placeholder={`<!-- Custom head scripts (Meta Pixel, etc.) -->`}
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-[11px] font-mono text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-slate-400"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-700 block mb-1.5">
                      Custom Body Noscript (&lt;body&gt;)
                    </label>
                    <textarea 
                      rows={2}
                      value={settings?.gtmBodyScript || ''}
                      onChange={(e) => {
                        const val = e.target.value;
                        setSettings(s => s ? {...s, gtmBodyScript: val} : null);
                      }}
                      placeholder={`<!-- Custom body noscript iframe -->`}
                      className="w-full bg-white border border-slate-200 rounded-lg px-3 py-2 text-[11px] font-mono text-slate-800 placeholder:text-slate-400 focus:outline-none focus:border-slate-400"
                    />
                  </div>
                </div>

                {/* Footer Embedded Code (Directory Badges & Custom Scripts) */}
                <div className="pt-5 border-t border-slate-200/80 space-y-3.5">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="flex items-center gap-2 flex-wrap">
                      <Code className="h-4 w-4 text-slate-600" />
                      <label className="text-xs font-semibold text-slate-900">
                        Footer Embedded Code & Directory Badges
                      </label>
                      <span className="text-xs text-slate-400">
                        · Row.so · Product Hunt · SaaSHub
                      </span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer shrink-0">
                      <input
                        type="checkbox"
                        checked={settings?.footerEmbedEnabled ?? true}
                        onChange={(e) => setSettings(s => s ? { ...s, footerEmbedEnabled: e.target.checked } : null)}
                        className="sr-only peer"
                      />
                      <div className="w-9 h-5 bg-slate-200 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-slate-300 after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-slate-900"></div>
                      <span className="ml-2 text-xs font-medium text-slate-600">
                        {(settings?.footerEmbedEnabled ?? true) ? 'Active' : 'Disabled'}
                      </span>
                    </label>
                  </div>

                  <p className="text-xs text-slate-500">
                    Paste embed codes or badges required by directory websites (Row.so, Product Hunt, SaaSHub, Microlaunch) to verify your listing and display badges in your footer.
                  </p>

                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs text-slate-500 mr-1">Quick presets:</span>
                    <button
                      type="button"
                      onClick={() => {
                        const snippet = `<a href="https://row.so" target="_blank" rel="noopener noreferrer">\n  <img src="https://row.so/badge.svg" alt="Featured on Row.so" width="140" height="38" />\n</a>`;
                        setSettings(s => s ? { ...s, footerEmbedCode: snippet, footerEmbedEnabled: true } : null);
                      }}
                      className="px-2.5 py-1 text-xs font-medium bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-md transition-colors cursor-pointer"
                    >
                      + Row.so Badge
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        const snippet = `<a href="https://www.producthunt.com" target="_blank" rel="noopener noreferrer">\n  <img src="https://api.producthunt.com/widgets/embed.image?post_id=tripbone&theme=light" alt="Featured on Product Hunt" width="180" height="40" />\n</a>`;
                        setSettings(s => s ? { ...s, footerEmbedCode: snippet, footerEmbedEnabled: true } : null);
                      }}
                      className="px-2.5 py-1 text-xs font-medium bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-md transition-colors cursor-pointer"
                    >
                      + Product Hunt
                    </button>
                    {settings?.footerEmbedCode && (
                      <button
                        type="button"
                        onClick={() => setSettings(s => s ? { ...s, footerEmbedCode: '' } : null)}
                        className="px-2.5 py-1 text-xs font-medium text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                      >
                        Clear
                      </button>
                    )}
                  </div>

                  <textarea
                    rows={4}
                    value={settings?.footerEmbedCode || ''}
                    onChange={(e) => {
                      const val = e.target.value;
                      setSettings(s => s ? { ...s, footerEmbedCode: val } : null);
                    }}
                    placeholder={`<!-- Paste directory embed code or verification badge here -->\n<a href="https://row.so" target="_blank">\n  <img src="https://row.so/badge.svg" alt="Featured on Row.so" />\n</a>`}
                    className="w-full bg-slate-950 border border-slate-800 rounded-lg p-3 text-xs font-mono text-emerald-400 placeholder:text-slate-600 focus:outline-none focus:border-slate-600"
                  />

                  {settings?.footerEmbedCode?.trim() && (
                    <div className="p-4 bg-white border border-slate-200 rounded-lg text-center">
                      <div className="flex items-center justify-between mb-2">
                        <span className="text-xs font-medium text-slate-500 flex items-center gap-1.5">
                          <Eye className="w-3.5 h-3.5 text-slate-600" /> Live Footer Preview
                        </span>
                      </div>
                      <CustomFooterEmbed html={settings.footerEmbedCode} />
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Social Media Links */}
        {(activeTab === 'all' || activeTab === 'company-info') && (
          <div className="space-y-5 bg-white p-6 rounded-xl border border-slate-200/80 shadow-2xs">
            <h3 className="text-sm font-semibold text-slate-900 border-b border-slate-100 pb-3.5 flex items-center gap-2">
              <Globe className="h-4 w-4 text-slate-600" />
              Social Media Links
            </h3>
            <div className="space-y-4">
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">Instagram URL</label>
                <div className="relative">
                  <Instagram className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input 
                    type="text" 
                    value={settings?.instagramUrl || ''}
                    onChange={(e) => setSettings(s => s ? {...s, instagramUrl: e.target.value} : null)}
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg pl-9 pr-3 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                    placeholder="https://instagram.com/..."
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">Facebook URL</label>
                <div className="relative">
                  <Facebook className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input 
                    type="text" 
                    value={settings?.facebookUrl || ''}
                    onChange={(e) => setSettings(s => s ? {...s, facebookUrl: e.target.value} : null)}
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg pl-9 pr-3 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                    placeholder="https://facebook.com/..."
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">Twitter / X URL</label>
                <div className="relative">
                  <Twitter className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input 
                    type="text" 
                    value={settings?.twitterUrl || ''}
                    onChange={(e) => setSettings(s => s ? {...s, twitterUrl: e.target.value} : null)}
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg pl-9 pr-3 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                    placeholder="https://twitter.com/..."
                  />
                </div>
              </div>
              <div className="space-y-1.5">
                <label className="block text-xs font-medium text-slate-700">TikTok URL</label>
                <div className="relative">
                  <Music2 className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input 
                    type="text" 
                    value={settings?.tiktokUrl || ''}
                    onChange={(e) => setSettings(s => s ? {...s, tiktokUrl: e.target.value} : null)}
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg pl-9 pr-3 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                    placeholder="https://tiktok.com/@..."
                  />
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Theme Customization Section */}
      {(activeTab === 'all' || activeTab === 'builder') && (
        <div id="theme-customization" className="space-y-6 bg-white rounded-xl p-6 border border-slate-200/80 shadow-2xs">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div className="flex items-center gap-3">
              <div className="p-2 bg-slate-100 text-slate-700 rounded-lg shrink-0">
                <Palette className="h-4 w-4" />
              </div>
              <div>
                <h3 className="text-sm font-semibold text-slate-900">Theme & Section Layout System</h3>
                <p className="text-xs text-slate-500 mt-0.5">Choose the standard storefront layout or override individual section styles.</p>
              </div>
            </div>
            
            <div className="flex items-center gap-1 bg-slate-100 p-1 rounded-lg self-start sm:self-auto">
              <button
                type="button"
                className={cn(
                  "text-xs font-medium px-3 py-1.5 rounded-md transition-colors cursor-pointer",
                  settings?.themeMode !== 'custom' ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600 hover:text-slate-900"
                )}
                onClick={() => setSettings(s => s ? {...s, themeMode: 'default'} : null)}
              >
                Default
              </button>
              <button
                type="button"
                className={cn(
                  "text-xs font-medium px-3 py-1.5 rounded-md transition-colors cursor-pointer",
                  settings?.themeMode === 'custom' ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600 hover:text-slate-900"
                )}
                onClick={() => setSettings(s => s ? {...s, themeMode: 'custom'} : null)}
              >
                Custom
              </button>
            </div>
          </div>

          {settings?.themeMode === 'custom' && (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 animate-in fade-in duration-200">
              {SECTIONS.map(section => (
                <div key={section.id} className="space-y-1.5 bg-slate-50/70 p-4 rounded-xl border border-slate-200/80">
                  <label className="text-xs font-medium text-slate-700 block">
                    {section.name}
                  </label>
                  <select
                    value={settings?.sectionStyles?.[section.id as keyof typeof settings.sectionStyles] || ''}
                    onChange={(e) => {
                      const newStyles = { ...(settings?.sectionStyles || {}) };
                      (newStyles as any)[section.id] = e.target.value;
                      setSettings(s => s ? {...s, sectionStyles: newStyles} : null);
                    }}
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-medium text-slate-900 focus:outline-none focus:border-slate-400 cursor-pointer"
                  >
                    <option value="">Current Default Style</option>
                    {(section.id === 'topNav' ? TOP_NAV_OPTIONS : section.id === 'mainNav' ? MAIN_NAV_OPTIONS : THEME_OPTIONS).map(opt => (
                      <option key={opt.id} value={opt.id}>
                        [{opt.category}] {opt.name}
                      </option>
                    ))}
                  </select>
                </div>
              ))}
            </div>
          )}

          {settings?.themeMode === 'default' && (
            <div className="p-8 bg-slate-50/70 border border-dashed border-slate-200 rounded-xl text-center">
              <p className="text-xs text-slate-600 font-medium">The storefront is currently using the standard design layout.</p>
              <button 
                type="button"
                onClick={() => setSettings(s => s ? {...s, themeMode: 'custom'} : null)}
                className="mt-3 h-8 px-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium text-xs transition-colors cursor-pointer"
              >
                Switch to Custom Builder →
              </button>
            </div>
          )}
        </div>
      )}


    </form>
  );
}
