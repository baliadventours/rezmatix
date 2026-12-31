import { 
  format, addDays, parseISO, isSameDay, addMonths, subMonths, 
  isSameMonth, isToday, startOfMonth, endOfMonth, startOfWeek, 
  endOfWeek, eachDayOfInterval, isBefore 
} from "date-fns";
import { generateTourData } from "../services/geminiService";
import BulkAvailabilityModal from "../components/Admin/BulkAvailabilityModal";
import BookingManagementPanel from "../components/Admin/BookingManager";
import TourListing from "../components/Admin/TourListing";
import AnalyticsManager from "../components/Admin/AnalyticsManager";
import ImportBooking from "../components/Admin/ImportBooking";
import ChannelManager from "../components/Admin/ChannelManager";
import TicketManager from "../components/Admin/TicketManager";
import DisasterRecoveryBackup from "../components/Admin/DisasterRecoveryBackup";
import BookingReports from "../components/Admin/BookingReports";
import PayoutManager from "../components/Admin/PayoutManager";
import ProposalGenerator from "../components/Admin/ProposalGenerator";
import UserManager from "../components/Admin/UserManager";
import PaymentManager from "../components/Admin/PaymentManager";
import WebsiteBuilder from "../components/Admin/WebsiteBuilder";
import GeneralSettings from "../components/Admin/GeneralSettings";
import PopupManager from "../components/Admin/PopupManager";
import CarRentalBookingManager from "../components/Admin/CarRental/CarRentalBookingManager";
import FleetManager from "../components/Admin/CarRental/FleetManager";
import RentalAutomations from "../components/Admin/CarRental/RentalAutomations";
import RentalModuleSettings from "../components/Admin/CarRental/RentalModuleSettings";
import BookingDetailModal from "../components/Admin/BookingDetailModal";
import CreateManualBookingModal from "../components/Admin/CreateManualBookingModal";
import { FundamentalOnboardingBanner } from "../components/Admin/FundamentalOnboardingBanner";
import { ReviewManager } from "../components/Admin/BookingTimeManager";
import { BlogManager } from "../components/Admin/PartnerListing";

type MenuId = string;
type Tab = string;
interface AdminProps {
  overrideMenu?: string;
  overrideTab?: string;
  isCentralPortal?: boolean;
}

// Tripbone SaaS Admin Dashboard - Production Clean Build v2.1
import { useState, useEffect, FormEvent, ChangeEvent, useMemo, useRef } from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, AnimatePresence } from 'motion/react';
import { db, auth, storage, handleFirestoreError, OperationType, getActiveTenantId } from '../lib/firebase';
import { checkQuota } from '../lib/quotaUtils';
import { signOut } from 'firebase/auth';
import { 
  collection, addDoc, updateDoc, deleteDoc, 
  doc, onSnapshot, serverTimestamp, query, orderBy,
  getDoc, setDoc, getDocs, collectionGroup, where 
} from '@/src/lib/firebase';
import { Tour, TourPackage, PricingTier, AddOn, TransportOption, Coupon, PageContent, ImportantInfoSection, UrgencyPoint, Booking, Review, UserProfile, Guide, BlogPost, CommunicationSettings, SiteSettings, BookingLog, TourLabel, Category, TourType, LocationMeta, Inquiry } from '../types';
import RichTextEditor from '../components/RichTextEditor';
import { sendBookingEmail } from '../lib/emailService';
import { sendWhatsAppNotification, getWhatsAppLink, generateBookingMessage, sendCustomWhatsApp } from '../lib/whatsappService';
import * as LucideIcons from 'lucide-react';
const Icons = LucideIcons;
import { 
  Plus, Edit2, Trash2, Save, X, Check,
  Layout, LayoutTemplate, Image as ImageIcon, DollarSign, Map as MapIcon, 
  Info, List, CheckCircle, ChevronRight, 
  PlusCircle, MinusCircle, MessageCircle, Database,
  Upload, Loader2, BarChart3, FileText, TrendingUp, 
  MessageSquare, Monitor, Users, CreditCard, Settings, Wallet,
  Calendar as CalendarIcon, LayoutGrid, Clock, Briefcase, Star,
  Layers, Users2, ChevronDown, PieChart, Tag, MapPin, Globe,
  ShieldAlert, BookOpen, ShieldCheck, Phone, CheckCheck, Copy,
  Wand2, Lightbulb, LogOut, LifeBuoy,
  Camera, Compass, Waves, Mountain, Sun, Tent,
  Bike, Bus, Car, Plane, Sailboat, Palmtree, Navigation, Activity,
  User, CheckCircle2, AlertCircle, FileCode, Terminal, ChevronLeft,
  Share2, Printer, XCircle, ExternalLink, UserCheck, ArrowRight,
  ArrowLeft, Clock4, Ban, Bot,
  Zap, Send, Mail, Search, Hotel, Bed, Home, Building,
  Puzzle
} from 'lucide-react';

import { cn, formatPrice } from '../lib/utils';
import { uploadImage } from '../lib/imgbb';
import SimpleAnalyticsDashboard from '../components/Admin/SimpleAnalyticsDashboard';
import LandingPageGenerator from '../components/Admin/LandingPageGenerator';
import { useTenant } from '../lib/TenantContext';
import { useSettings } from '../lib/SettingsContext';
import { useAuth } from '../lib/AuthContext';
import InvoiceManager from '../components/Admin/Invoice/InvoiceManager';
import WaiverManager from '../components/Admin/Waiver/WaiverManager';
import PluginManager from '../components/Admin/PluginManager';
import RFIDCheckInDesk from '../components/Admin/RFIDCheckInDesk';
import { isPluginActive } from '../config/pluginsRegistry';

interface NominatimResult {
  place_id: number;
  display_name: string;
  lat: string;
  lon: string;
  boundingbox: string[];
}


import { OSMLocationSelector, MetaManager } from "../components/Admin/MetaManager";
import { CouponManager } from "../components/Admin/CouponManager";
import { PageManager } from "../components/Admin/PageManager";
import { BookingTimeManager } from "../components/Admin/BookingTimeManager";
import { UrgencyPointManager, AddOnManager, TransportOptionManager } from "../components/Admin/AddOnManagers";
import { BackupManager } from "../components/Admin/BackupManager";
import { CommunicationManager } from "../components/Admin/CommunicationManager";
import { PartnerListing } from "../components/Admin/PartnerListing";

import { AdminDashboardOverview } from "../components/Admin/AdminDashboardOverview";
import { TourEditorForm } from "../components/Admin/TourEditorForm";


import { CustomDomainSettings } from "../components/Admin/CustomDomainSettings";
import { DeveloperHub } from "../components/Admin/DeveloperHub";
import { BillingView } from "../components/Admin/BillingView";
import { AccessRolesManager } from "../components/Admin/AccessRolesManager";
import { PartnerDetailView } from "../components/Admin/PartnerDetailView";
import { AssignGuideModal } from "../components/Admin/Modals/AssignGuideModal";
import { AdminAiModal } from "../components/Admin/Modals/AdminAiModal";
import { CopyTourModal } from "../components/Admin/Modals/CopyTourModal";
import { MediaGalleryModal } from "../components/Admin/Modals/MediaGalleryModal";
import { CompanyProfile } from "../components/Admin/CompanyProfile";
import { GuideManager } from "../components/Admin/GuideManager";
import { LiveInventoryManager } from "../components/Admin/LiveInventoryManager";
import { InquiryManager } from "../components/Admin/InquiryManager";



export default function Admin({ overrideMenu, overrideTab, isCentralPortal = false }: AdminProps = {}) {
  const navigate = useNavigate();
  const { tenant, isImpersonating, loading: tenantLoading, stopImpersonation } = useTenant();
  const { settings } = useSettings();
  const { authMode, user: authContextUser, profile: authContextProfile, loading: authContextLoading, logout } = useAuth();
  const [currentUserProfile, setCurrentUserProfile] = useState<UserProfile | null>(null);
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);
  const [autoOpenBlogModal, setAutoOpenBlogModal] = useState(false);

  // Client-side image WebP conversion tracker UI notifications
  const [optToast, setOptToast] = useState<{
    originalName: string;
    originalSizeKb: number;
    optimizedSizeKb: number;
    percentSaved: number;
    width: number;
    height: number;
  } | null>(null);

  useEffect(() => {
    const handleOptimized = (e: Event) => {
      const customEvent = e as CustomEvent;
      if (customEvent.detail) {
        setOptToast(customEvent.detail);
        // Auto-dismiss after 7 seconds
        setTimeout(() => {
          setOptToast(prev => {
            if (prev?.originalName === customEvent.detail.originalName) {
              return null;
            }
            return prev;
          });
        }, 7000);
      }
    };

    window.addEventListener('image-optimized', handleOptimized);
    return () => {
      window.removeEventListener('image-optimized', handleOptimized);
    };
  }, []);
  const handleLogout = async () => {
    try {
      if (isImpersonating) {
        stopImpersonation();
        return;
      }
      await logout();
      navigate('/login');
    } catch (error) {
      console.error('Error signing out:', error);
      alert('Failed to log out. Please try again.');
    }
  };

  const handleDeleteUser = async (user: UserProfile) => {
    if (user.role === 'admin') {
      alert("For security reasons, admin accounts cannot be deleted directly from the dashboard.");
      return;
    }

    const confirmation = window.confirm(
      `Are you sure you want to delete ${user.displayName || user.email}?\n\n` +
      `This will permanently remove their profile, settings, and partner associations. This action cannot be undone.`
    );

    if (!confirmation) return;

    try {
      await deleteDoc(doc(db, 'users', user.uid));
      alert("User profile deleted successfully.");
    } catch (error) {
      console.error("Error deleting user", error);
      alert("Failed to delete user profile. They may have active associations.");
    }
  };

  const [tours, setTours] = useState<Tour[]>([]);
  const [inquiries, setInquiries] = useState<Inquiry[]>([]);
  const [leadForProposal, setLeadForProposal] = useState<Inquiry | null>(null);
  const [categories, setCategories] = useState<Category[]>([]);
  const [tourTypes, setTourTypes] = useState<TourType[]>([]);
  const [locations, setLocations] = useState<LocationMeta[]>([]);
  const [labels, setLabels] = useState<TourLabel[]>([]);
  const [globalAddOns, setGlobalAddOns] = useState<AddOn[]>([]);
  const [globalTransports, setGlobalTransports] = useState<TransportOption[]>([]);
  const [coupons, setCoupons] = useState<Coupon[]>([]);

  // Reusable Platform-wide Media Gallery Picker state
  const [isGalleryOpen, setIsGalleryOpen] = useState(false);
  const [galleryUrls, setGalleryUrls] = useState<string[]>([]);
  const [loadingGallery, setLoadingGallery] = useState(false);
  const [gallerySelected, setGallerySelected] = useState<string[]>([]);
  const [isMultiSelect, setIsMultiSelect] = useState(false);
  const [galleryCallback, setGalleryCallback] = useState<((urls: string[]) => void) | null>(null);
  const [gallerySearch, setGallerySearch] = useState('');
  const [galleryFilterTab, setGalleryFilterTab] = useState('all');

  
  const handleOpenGallery = (
    target: "cover" | "gallery" | "itinerary" | ((urls: string[]) => void),
    dayIndexOrMultiSelect?: number | boolean
  ) => {
    if (typeof target === "function") {
      openMediaGallery(target, Boolean(dayIndexOrMultiSelect));
      return;
    }
    const dayIndex = typeof dayIndexOrMultiSelect === "number" ? dayIndexOrMultiSelect : undefined;
    if (target === "cover") {
      openMediaGallery((urls) => {
        if (urls[0]) setFormData((prev: any) => ({ ...prev, featuredImage: urls[0] }));
      });
    } else if (target === "gallery") {
      openMediaGallery((urls) => {
        setFormData((prev: any) => ({ ...prev, gallery: [...(prev.gallery || []), ...urls] }));
      }, true);
    } else if (target === "itinerary" && dayIndex !== undefined) {
      openMediaGallery((urls) => {
        if (urls[0]) {
          setFormData((prev: any) => {
            const newItinerary = [...(prev.itinerary || [])];
            if (newItinerary[dayIndex]) {
              newItinerary[dayIndex] = { ...newItinerary[dayIndex], image: urls[0] };
            }
            return { ...prev, itinerary: newItinerary };
          });
        }
      });
    }
  };

  const openMediaGallery = async (callback: (urls: string[]) => void, multiSelect = false) => {
    setGalleryCallback(() => callback);
    setIsMultiSelect(multiSelect);
    setGallerySelected([]);
    setGallerySearch('');
    setGalleryFilterTab('all');
    setIsGalleryOpen(true);
    setLoadingGallery(true);
    
    try {
      const urlsSet = new Set<string>();
      
      // 1. Scan in-memory Tours (including single-day & multi-day itinerary & accommodations)
      tours.forEach(t => {
        if (t.featuredImage) urlsSet.add(t.featuredImage);
        if (t.gallery) t.gallery.forEach(url => { if (url) urlsSet.add(url); });
        if (t.itinerary) {
          t.itinerary.forEach(day => {
            if (day.image) urlsSet.add(day.image);
            if (typeof day.pickup === 'object' && day.pickup?.image) {
              urlsSet.add(day.pickup.image);
            }
          });
        }
        if ((t as any).multiDayItinerary) {
          ((t as any).multiDayItinerary as any[]).forEach(day => {
            (day.itineraryItems || []).forEach((item: any) => {
              if (item.image) urlsSet.add(item.image);
            });
          });
        }
        if ((t as any).accommodations) {
          ((t as any).accommodations as any[]).forEach(acc => {
            if (acc.image) urlsSet.add(acc.image);
          });
        }
        if (t.packages) {
          t.packages.forEach((pkg: any) => {
            (pkg.packageItinerary || []).forEach((stop: any) => {
              if (stop?.image) urlsSet.add(stop.image);
            });
          });
        }
        if (t.seo?.ogImage) urlsSet.add(t.seo.ogImage);
      });

      // 2. Scan Tour Editor form state (current edit session)
      if (formData?.featuredImage) urlsSet.add(formData.featuredImage);
      if (formData?.gallery) formData.gallery.forEach((url: string) => { if (url) urlsSet.add(url); });
      if (formData?.itinerary) {
        formData.itinerary.forEach((day: any) => {
          if (day.image) urlsSet.add(day.image);
          if (typeof day.pickup === 'object' && day.pickup?.image) {
            urlsSet.add(day.pickup.image);
          }
        });
      }
      if (formData?.multiDayItinerary) {
        formData.multiDayItinerary.forEach((day: any) => {
          (day.itineraryItems || []).forEach((item: any) => {
            if (item.image) urlsSet.add(item.image);
          });
        });
      }
      if (formData?.accommodations) {
        formData.accommodations.forEach((acc: any) => {
          if (acc.image) urlsSet.add(acc.image);
        });
      }
      if (formData?.seo?.ogImage) urlsSet.add(formData.seo.ogImage);

      // 2b. Scan Categories & Destinations in memory
      categories.forEach((c: any) => {
        if (c.image) urlsSet.add(c.image);
      });
      locations.forEach((l: any) => {
        if (l.image) urlsSet.add(l.image);
      });

      // 3. Scan posts from Firestore
      const postsSnap = await getDocs(collection(db, 'posts'));
      postsSnap.docs.forEach(doc => {
        const data = doc.data();
        if (data.featuredImage) urlsSet.add(data.featuredImage);
        if (data.gallery) {
          (data.gallery as string[]).forEach(url => { if (url) urlsSet.add(url); });
        }
        if (data.seo?.ogImage) urlsSet.add(data.seo.ogImage);
      });

      const cleanUrls = Array.from(urlsSet).filter(url => 
        url && (url.startsWith('http://') || url.startsWith('https://') || url.startsWith('/'))
      );
      setGalleryUrls(cleanUrls);
    } catch (err) {
      console.error("Error building media gallery list:", err);
    } finally {
      setLoadingGallery(false);
    }
  };

  const filteredGalleryUrls = useMemo(() => {
    let result = galleryUrls;
    
    // 1. Tab filtering
    if (galleryFilterTab === 'unsplash') {
      result = result.filter(url => url.toLowerCase().includes('unsplash') || url.toLowerCase().includes('picsum'));
    } else if (galleryFilterTab === 'imgbb') {
      result = result.filter(url => url.toLowerCase().includes('ibb.co'));
    } else if (galleryFilterTab === 'other') {
      result = result.filter(url => !url.toLowerCase().includes('unsplash') && !url.toLowerCase().includes('picsum') && !url.toLowerCase().includes('ibb.co'));
    }

    // 2. Keyword Search filtering
    if (gallerySearch.trim()) {
      const q = gallerySearch.toLowerCase();
      result = result.filter(url => url.toLowerCase().includes(q));
    }

    return result;
  }, [galleryUrls, galleryFilterTab, gallerySearch]);

  const handleToggleSelectImage = (url: string) => {
    if (isMultiSelect) {
      if (gallerySelected.includes(url)) {
        setGallerySelected(prev => prev.filter(u => u !== url));
      } else {
        setGallerySelected(prev => [...prev, url]);
      }
    } else {
      setGallerySelected([url]);
    }
  };

  const handleConfirmPickImages = () => {
    if (galleryCallback && gallerySelected.length > 0) {
      galleryCallback(gallerySelected);
    }
    setIsGalleryOpen(false);
  };

  const [bookings, setBookings] = useState<Booking[]>([]);
  
  // Auto-complete bookings logic: Mark confirmed bookings as completed 1 day after the tour date
  useEffect(() => {
    if (!bookings.length || !currentUserProfile) return;

    // Only Admin can perform bulk auto-completes to avoid client-side update storms
    // But suppliers should also see their bookings auto-complete for their own view
    const now = new Date();
    
    // Find segments that are ready to be marked as completed
    const readyToComplete = bookings.filter(b => {
      if (b.status !== 'confirmed') return false;
      try {
        const tourDate = parseISO(b.date);
        const completionDate = addDays(tourDate, 1);
        return isBefore(completionDate, now);
      } catch (e) {
        return false;
      }
    });

    if (readyToComplete.length > 0) {
      readyToComplete.forEach(async (b) => {
        try {
          await updateDoc(doc(db, 'bookings', b.id), {
            status: 'completed',
            updatedAt: serverTimestamp()
          });
        } catch (error) {
          // Ignore errors if they happen due to permission issues or concurrent updates
        }
      });
    }
  }, [bookings, currentUserProfile]);

  const [users, setUsers] = useState<UserProfile[]>([]);
  const [urgencyPoints, setUrgencyPoints] = useState<UrgencyPoint[]>([]);
  
  const [activeMenu, setActiveMenu] = useState<MenuId>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const menu = params.get('menu') as MenuId;
      if (menu) {
        if ((menu as string).startsWith('wb-')) return 'website-builder';
        if (menu === 'domain') return 'custom-domain';
        return menu;
      }
    }
    return 'dashboard';
  });
  const [settingsActiveTab, setSettingsActiveTab] = useState<string>('all');
  const [websiteBuilderTab, setWebsiteBuilderTab] = useState<'siteSettings' | 'blocks' | 'tours' | 'menus' | 'pages' | 'designPresets' | 'joytimeStudio' | 'androidApp' | 'footerEmbed'>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const menu = params.get('menu');
      if (menu === 'wb-site-settings') return 'siteSettings';
      if (menu === 'wb-blocks') return 'blocks';
      if (menu === 'wb-tours') return 'tours';
      if (menu === 'wb-menus') return 'menus';
      if (menu === 'wb-pages') return 'pages';
      if (menu === 'wb-themes' || menu === 'wb-presets') return 'designPresets';
      if (menu === 'wb-joytime') return 'joytimeStudio';
      if (menu === 'wb-android-builder') return 'androidApp';
      if (menu === 'wb-footer-embed') return 'footerEmbed';
    }
    return 'blocks';
  });
  const [autoOpenCreateUser, setAutoOpenCreateUser] = useState(false);
  const [expandedMenu, setExpandedMenu] = useState<string | null>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const menu = params.get('menu');
      if (menu === 'tours' || menu === 'all-tours' || menu === 'categories' || menu === 'tour-types' || menu === 'locations' || menu === 'addons' || menu === 'transports' || menu === 'labels' || menu === 'urgency-points') {
        return 'tours-group';
      }
      if (menu === 'bookings' || menu === 'schedule' || menu === 'reports' || menu === 'import-bookings' || menu === 'add-manual-booking') {
        return 'booking-group';
      }
      if (menu === 'car-rental-bookings' || menu === 'car-fleet' || menu === 'car-rental-automations' || menu === 'car-rental-settings') {
        return 'car-rental-group';
      }
      if (menu === 'waivers' || menu === 'channel-manager' || menu === 'invoices' || menu === 'ai-hub' || menu === 'inquiries' || menu === 'guides' || menu === 'rfid-checkin') {
        return 'operations-group';
      }
      if (menu === 'analytics' || menu === 'analytics-overview' || menu === 'conversion-funnel' || menu === 'google-analytics') {
        return 'analytics-group';
      }
      if (menu === 'coupons' || menu === 'popups-manager') {
        return 'marketing-group';
      }
      if (menu === 'blog' || menu === 'blog-categories') {
        return 'blog-group';
      }
      if (menu === 'pages' || menu === 'landing-page-generator') {
        return 'pages-group';
      }
      if (menu === 'payouts') {
        return 'finance-group';
      }
      if (menu === 'website-builder' || menu?.startsWith('wb-')) {
        return 'website-builder-group';
      }
      if (menu === 'users' || menu === 'access-roles' || menu?.startsWith('users-')) {
        return 'users-group';
      }
      if (menu === 'settings' || menu === 'payments' || menu === 'general-settings' || menu === 'payment-settings' || menu === 'communication' || menu === 'backup' || menu === 'company-info' || menu === 'seo' || menu === 'domain' || menu === 'custom-domain') {
        return 'settings-group';
      }
    }
    return 'tours-group';
  });
  const [tourSupplierFilter, setTourSupplierFilter] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<Tab>(() => {
    if (typeof window !== 'undefined') {
      const params = new URLSearchParams(window.location.search);
      const tab = params.get('tab') as Tab;
      if (tab) {
        return tab;
      }
    }
    return 'basic';
  });
  const [isSidebarOpen, setIsSidebarOpen] = useState(
    typeof window !== 'undefined' ? window.innerWidth >= 1024 : true
  );

  useEffect(() => {
    if (overrideMenu) {
      setActiveMenu(overrideMenu as MenuId);
      // Expand parents
      const parentMap: Record<string, string> = {
        'bookings': 'booking-group',
        'add-manual-booking': 'booking-group',
        'import-bookings': 'booking-group',
        'schedule': 'booking-group',
        'reports': 'booking-group',
        'all-tours': 'tours-group',
        'tours': 'tours-group',
        'categories': 'tours-group',
        'locations': 'tours-group',
        'labels': 'tours-group',
        'addons': 'tours-group',
        'transports': 'tours-group',
        'urgency-points': 'tours-group',
        'car-fleet': 'car-rental-group',
        'car-rental-bookings': 'car-rental-group',
        'car-rental-automations': 'car-rental-group',
        'car-rental-settings': 'car-rental-group',
        'waivers': 'operations-group',
        'channel-manager': 'operations-group',
        'invoices': 'operations-group',
        'ai-hub': 'operations-group',
        'inquiries': 'operations-group',
        'guides': 'operations-group',
        'rfid-checkin': 'operations-group',
        'analytics-overview': 'analytics-group',
        'conversion-funnel': 'analytics-group',
        'google-analytics': 'analytics-group',
        'coupons': 'marketing-group',
        'popups-manager': 'marketing-group',
        'blog': 'blog-group',
        'blog-categories': 'blog-group',
        'pages': 'pages-group',
        'landing-page-generator': 'pages-group',
        'payouts': 'finance-group',
        'wb-site-settings': 'website-builder-group',
        'wb-blocks': 'website-builder-group',
        'wb-tours': 'website-builder-group',
        'wb-menus': 'website-builder-group',
        'wb-pages': 'website-builder-group',
        'wb-themes': 'website-builder-group',
        'wb-presets': 'website-builder-group',
        'wb-joytime': 'website-builder-group',
        'wb-android-builder': 'website-builder-group',
        'wb-footer-embed': 'website-builder-group',
        'website-builder': 'website-builder-group',
        'users': 'users-group',
        'access-roles': 'users-group',
        'users-admins': 'users-group',
        'users-suppliers': 'users-group',
        'users-agents': 'users-group',
        'users-customers': 'users-group',
        'payment-settings': 'settings-group',
        'company-info': 'settings-group',
        'communication': 'settings-group',
        'seo': 'settings-group',
        'domain': 'settings-group',
        'custom-domain': 'settings-group',
        'backup': 'settings-group'
      };
      const parent = parentMap[overrideMenu];
      if (parent) {
        setExpandedMenu(parent);
      }
    }
  }, [overrideMenu]);

  useEffect(() => {
    if (overrideTab) {
      setActiveTab(overrideTab as Tab);
    }
  }, [overrideTab]);

  // --- PROGRESSIVE WEB APP & NOTIFICATION STATES ---
  const [inAppNotifications, setInAppNotifications] = useState<{
    id: number;
    title: string;
    body: string;
    url: string;
    read: boolean;
    createdAt: Date;
  }[]>([]);
  const [isNotificationsOpen, setIsNotificationsOpen] = useState(false);
  const [notificationPermissionGranted, setNotificationPermissionGranted] = useState(
    'Notification' in window ? Notification.permission === 'granted' : false
  );
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [isInstallable, setIsInstallable] = useState(false);

  const isInitialBookingsLoaded = useRef(false);
  const isInitialInquiriesLoaded = useRef(false);

  useEffect(() => {
    const handleBeforeInstall = (e: Event) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setIsInstallable(true);
    };
    window.addEventListener('beforeinstallprompt', handleBeforeInstall);
    return () => window.removeEventListener('beforeinstallprompt', handleBeforeInstall);
  }, []);

  const handleInstallApp = async () => {
    if (!deferredPrompt) return;
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    console.log(`PWA installment selection: ${outcome}`);
    setDeferredPrompt(null);
    setIsInstallable(false);
  };

  const requestNotificationPermission = async () => {
    if (!('Notification' in window)) {
      console.warn("Notifications are not supported in this browser.");
      return;
    }
    try {
      const permission = await Notification.requestPermission();
      setNotificationPermissionGranted(permission === 'granted');
      if (permission === 'granted') {
        triggerPWSNotification(
          "Alerts Enabled!",
          "Excellent! You will now receive high-priority desktop & mobile notifications for booking inquiries."
        );
      }
    } catch (err) {
      console.error("Error setting notification permission:", err);
    }
  };

  const triggerPWSNotification = (title: string, body: string, url: string = '/admin') => {
    // 1. Play alert chime
    try {
      const audio = new Audio('https://assets.mixkit.co/active_storage/sfx/2869/2869-600.wav');
      const playPromise = audio.play();
      if (playPromise !== undefined) {
        playPromise.catch((err) => {
          console.warn("Audio chime autoplay postponed until click gesture:", err);
        });
      }
    } catch (err) {
      console.warn("Audio chime autoplay postponed until click gesture:", err);
    }

    // 2. Dispatch a system notification
    if ('Notification' in window && Notification.permission === 'granted') {
      const brandIcon = siteSettings?.faviconURL || tenant?.favicon || tenant?.logo || '/api/uploads/q08dkhNCIxtWc4kuqnrv';
      if ('serviceWorker' in navigator) {
        navigator.serviceWorker.ready.then((reg) => {
          reg.showNotification(title, {
            body,
            icon: brandIcon,
            badge: brandIcon,
            vibrate: [200, 100, 200],
            data: { url }
          } as any);
        }).catch(() => {
          new Notification(title, { body });
        });
      } else {
        new Notification(title, { body });
      }
    }

    // 3. Keep in-app feed updated
    setInAppNotifications(prev => [
      { id: Date.now(), title, body, url, read: false, createdAt: new Date() },
      ...prev
    ]);
  };

  const [isUploading, setIsUploading] = useState(false);
  const [isAiBuilding, setIsAiBuilding] = useState(false);
  const [aiPrompt, setAiPrompt] = useState('');
  const [showAiModal, setShowAiModal] = useState(false);
  const [showCopyModal, setShowCopyModal] = useState(false);
  const [selectedCopySourceTourId, setSelectedCopySourceTourId] = useState('');
  const [copyPackages, setCopyPackages] = useState(true);
  const [copyInclusions, setCopyInclusions] = useState(true);
  const [copyFaqs, setCopyFaqs] = useState(true);
  const [copyImportantInfo, setCopyImportantInfo] = useState(true);
  const [copyHighlights, setCopyHighlights] = useState(false);
  const [copyItinerary, setCopyItinerary] = useState(false);
  const [aiGenMode, setAiGenMode] = useState<'complete' | 'partial'>('complete');
  const [tenantInvoices, setTenantInvoices] = useState<any[]>([]);
  const [commSettings, setCommSettings] = useState<CommunicationSettings | null>(null);
  const [siteSettings, setSiteSettings] = useState<SiteSettings | null>(null);
  const [tenantData, setTenantData] = useState<any>(null);

  // Overdue subscription invoices calculation for the tenant workspace
  const overdueSubscriptionInvoices = useMemo(() => {
    const today = new Date();
    return tenantInvoices.filter(inv => {
      const isPaid = (inv.status || '').toUpperCase() === 'PAID';
      if (isPaid) return false;
      const isLifetime = inv.billingInterval === 'lifetime' || String(inv.dueDate || '').toLowerCase().includes('lifetime');
      if (isLifetime) return false;
      if ((inv.status || '').toUpperCase() === 'OVERDUE') return true;
      if (inv.dueDate) {
        const due = new Date(inv.dueDate);
        if (!isNaN(due.getTime()) && due.getTime() < today.getTime()) return true;
      }
      if (tenantData?.trialEnds && new Date(tenantData.trialEnds).getTime() < today.getTime() && tenantData.status === 'past_due') return true;
      return false;
    });
  }, [tenantInvoices, tenantData]);
  const [selectedPartner, setSelectedPartner] = useState<UserProfile | null>(null);
  
  // Shared Booking State for Detail Modal
  const [globalSelectedBooking, setGlobalSelectedBooking] = useState<Booking | null>(null);
  const [originalBooking, setOriginalBooking] = useState<Booking | null>(null);
  const [isBookingDetailOpen, setIsBookingDetailOpen] = useState(false);
  const [isManualBookingModalOpen, setIsManualBookingModalOpen] = useState(false);
  const [isEditingTrip, setIsEditingTrip] = useState(false);
  const [isAssignOpen, setIsAssignOpen] = useState(false);
  const [assignBooking, setAssignBooking] = useState<Booking | null>(null);
  const [allGuides, setAllGuides] = useState<Guide[]>([]);
  const [newNote, setNewNote] = useState('');
  const [loadingStates, setLoadingStates] = useState({
    updatingBooking: false,
    deletingBooking: false,
    addingNote: false,
    assigningGuide: false,
    statusUpdating: false,
    sendingWA: false,
  });

  const [formData, setFormData] = useState<Partial<Tour>>({
    title: '',
    slug: '',
    description: '',
    categoryId: '',
    tourTypeId: '',
    locationId: '',
    location: '',
    duration: '',
    regularPrice: 0,
    discountPrice: 0,
    gallery: [],
    featuredImage: '',
    highlights: [],
    inclusions: [],
    exclusions: [],
    itinerary: [],
    infoSections: [],
    languages: [],
    packages: [],
    addOnIds: [],
    customAddOns: [],
    transportIds: [],
    meetingPoint: '',
    labelIds: [],
    imageLabelId: '',
    belowTitleLabelId: '',
    priceLabelId: '',
    faqs: [],
    locationMapUrl: '',
    importantInfo: '',
    supplierId: '',
    supplierName: '',
    status: 'draft'
  });

  const [highlightsText, setHighlightsText] = useState('');
  const [inclusionsText, setInclusionsText] = useState('');
  const [exclusionsText, setExclusionsText] = useState('');
  const [languagesText, setLanguagesText] = useState('');
  
  const handleAiGenerate = async () => {
    if (!aiPrompt.trim()) return;
    setIsAiBuilding(true);
    try {
      const data = await generateTourData(aiPrompt, commSettings?.geminiApiKey);
      if (aiGenMode === 'complete') {
        setFormData(prev => ({
          ...prev,
          title: data.title,
          description: data.description,
          duration: data.duration,
          highlights: data.highlights,
          inclusions: data.inclusions,
          exclusions: data.exclusions,
          itinerary: data.itinerary.map(item => ({
            day: item.day,
            title: item.title,
            description: item.description
          })),
          importantInfo: data.importantInfo || ''
        }));
      } else {
        // partial update: only replace tour description, highlights, inclusions, exclusions
        setFormData(prev => ({
          ...prev,
          description: data.description,
          highlights: data.highlights,
          inclusions: data.inclusions,
          exclusions: data.exclusions,
          importantInfo: data.importantInfo || prev.importantInfo || ''
        }));
      }
      setHighlightsText(data.highlights.join('\n'));
      setInclusionsText(data.inclusions.join('\n'));
      setExclusionsText(data.exclusions.join('\n'));
      setShowAiModal(false);
      setAiPrompt('');
      alert("Success! Tour content generated by AI. Please review and save.");
    } catch (error: any) {
      console.error("AI Generation Error:", error);
      alert(error.message || "Failed to generate tour content. Please try again.");
    } finally {
      setIsAiBuilding(false);
    }
  };

  const handleFastCopyContent = () => {
    if (!selectedCopySourceTourId) {
      alert("Please select a source tour first.");
      return;
    }
    const sourceTour = tours.find(t => t.id === selectedCopySourceTourId);
    if (!sourceTour) {
      alert("Selected source tour not found.");
      return;
    }

    setFormData(prev => {
      const updated = { ...prev };
      
      if (copyPackages && sourceTour.packages) {
        updated.packages = sourceTour.packages.map(pkg => ({
          ...pkg,
          name: pkg.name || ""
        }));
      }
      
      if (copyInclusions) {
        updated.inclusions = [...(sourceTour.inclusions || [])];
        updated.exclusions = [...(sourceTour.exclusions || [])];
        setInclusionsText((sourceTour.inclusions || []).join('\n'));
        setExclusionsText((sourceTour.exclusions || []).join('\n'));
      }
      
      if (copyFaqs) {
        updated.faqs = sourceTour.faqs ? sourceTour.faqs.map(faq => ({ ...faq })) : [];
      }
      
      if (copyImportantInfo) {
        updated.importantInfo = sourceTour.importantInfo || '';
      }
      
      if (copyHighlights && sourceTour.highlights) {
        updated.highlights = [...(sourceTour.highlights || [])];
        setHighlightsText((sourceTour.highlights || []).join('\n'));
      }
      
      if (copyItinerary && sourceTour.itinerary) {
        updated.itinerary = sourceTour.itinerary ? sourceTour.itinerary.map(item => ({ ...item })) : [];
      }
      
      return updated;
    });

    setShowCopyModal(false);
    alert(`Successfully copied selected elements from "${sourceTour.title}"! Remember to save or publish the tour.`);
  };

  const [expandedPackages, setExpandedPackages] = useState<number[]>([]);
  const [expandedItinerary, setExpandedItinerary] = useState<number[]>([]);

  useEffect(() => {
    if (!editingId && formData.title) {
        const generatedSlug = formData.title
            .toLowerCase()
            .replace(/[^\w\s-]/g, '') // Remove non-alphanumeric except space and dash
            .replace(/\s+/g, '-') // Replace spaces with dashes
            .replace(/-+/g, '-') // Remove consecutive dashes
            .trim();
        setFormData(prev => ({ ...prev, slug: generatedSlug }));
    }
  }, [formData.title, editingId]);

  useEffect(() => {
    if (tenantLoading) return;

    if (isImpersonating) {
      setCurrentUserProfile({
        uid: 'superadmin-impersonator',
        email: 'superadmin@tripbone.com',
        role: 'admin',
        displayName: `Super Admin (Impersonating ${tenant?.companyName || tenant?.slug || 'Tenant'})`,
        companyName: tenant?.companyName || tenant?.slug || 'Tenant',
        photoURL: '',
        status: 'active',
        createdAt: new Date().toISOString(),
      });
      setIsAuthorized(true);
      return;
    }

    // Self-hosted MySQL + VPS auth gate
    if (authMode === 'mysql') {
      if (authContextLoading) return;
      if (!authContextUser || !authContextProfile) {
        setIsAuthorized(false);
        navigate('/login');
        return;
      }
      const role = authContextProfile.role;
      if (['admin', 'staff', 'supplier', 'agent', 'superadmin'].includes(role || '')) {
        setCurrentUserProfile(authContextProfile);
        setIsAuthorized(true);
      } else {
        setIsAuthorized(false);
        navigate('/');
      }
      return;
    }

    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      if (!user) {
        setIsAuthorized(false);
        navigate('/login');
        return;
      }

      try {
        const userRef = doc(db, 'users', user.uid);
        let snap = await getDoc(userRef);
        
        let userData = snap.data() as UserProfile | undefined;
        const userEmailLower = user.email ? user.email.trim().toLowerCase() : '';

        // Check if there is an existing staff/admin profile by email that needs to be linked/merged
        if ((!userData || userData.role === 'customer') && userEmailLower) {
          try {
            const emailQuery = query(collection(db, 'users'), where('email', '==', user.email));
            const emailSnaps = await getDocs(emailQuery);
            const staffDoc = emailSnaps.docs.find(d => d.id !== user.uid && ['admin', 'staff', 'supplier', 'agent', 'superadmin'].includes(d.data()?.role));
            if (staffDoc) {
              const staffData = staffDoc.data();
              const merged = {
                ...staffData,
                uid: user.uid,
                email: user.email,
                displayName: userData?.displayName || staffData.displayName || user.displayName || 'Staff Member',
                updatedAt: serverTimestamp()
              };
              await setDoc(userRef, merged, { merge: true });
              userData = merged as UserProfile;
              if (staffDoc.id.startsWith('usr_')) {
                try {
                  await deleteDoc(doc(db, 'users', staffDoc.id));
                } catch (delErr) {
                  console.warn("Could not remove placeholder staff doc:", delErr);
                }
              }
            }
          } catch (mergeErr) {
            console.warn("Error auto-merging staff profile in Admin.tsx:", mergeErr);
          }
        }

        let userRole = userData?.role;

        // Auto-upgrade master admin and tenant owner (and keep tenantId synchronized without downgrading superadmin)
        const adminEmailRaw = (import.meta.env.VITE_ADMIN_EMAIL || 'baliadventours@gmail.com').trim().toLowerCase();
        const isMasterAdmin = userEmailLower === adminEmailRaw || ['baliadventours@gmail.com', 'admin@tripbone.com', 'kuotabox@gmail.com'].includes(userEmailLower);
        const isTenantOwner = !!(tenant && (
          (tenant.adminEmail && userEmailLower === tenant.adminEmail.trim().toLowerCase()) ||
          (tenant.email && userEmailLower === tenant.email.trim().toLowerCase())
        ));
        const currentUserTenantId = (userData as any)?.tenantId || null;
        const targetTenantId = tenant?.id || currentUserTenantId || null;
        const needsAdminSync = (isMasterAdmin || isTenantOwner) && userRole !== 'superadmin' && (
          userRole !== 'admin' || (Boolean(tenant?.id) && currentUserTenantId !== tenant?.id)
        );

        if (needsAdminSync) {
          const profileData = {
            email: user.email,
            role: 'admin' as const,
            tenantId: targetTenantId,
            updatedAt: serverTimestamp()
          };
          await setDoc(userRef, profileData, { merge: true });
          userRole = 'admin';
          userData = { uid: user.uid, ...(userData || {}), ...profileData } as UserProfile;
        } else if (userData) {
          userData.uid = user.uid;
        }

        if (userRole === 'admin' || userRole === 'staff' || userRole === 'supplier' || userRole === 'agent' || userRole === 'superadmin' || isMasterAdmin || isTenantOwner) {
          setCurrentUserProfile(userData || null);
          setIsAuthorized(true);
        } else {
          console.warn("Unauthorized access attempt to dashboard", user.email);
          setIsAuthorized(false);
          alert("Unauthorized access. Dashboard privileges required.");
          navigate('/');
        }
      } catch (err) {
        console.error("Error verifying admin status:", err);
        setIsAuthorized(false);
        navigate('/');
      }
    });
    return unsubscribe;
  }, [navigate, isImpersonating, tenantLoading, tenant, authMode, authContextLoading, authContextUser, authContextProfile]);

  useEffect(() => {
    if (isAuthorized !== true || !currentUserProfile) return;
    
    const isSupplier = currentUserProfile.role === 'supplier';
    const isAgent = currentUserProfile.role === 'agent';

    // Tours Query
    let toursQuery;
    if (isSupplier) {
      toursQuery = query(collection(db, 'tours'), where('supplierId', '==', currentUserProfile.uid), orderBy('createdAt', 'desc'));
    } else if (isAgent) {
      toursQuery = query(collection(db, 'tours'), where('status', 'in', ['published', 'active']), orderBy('createdAt', 'desc'));
    } else {
      toursQuery = query(collection(db, 'tours'), orderBy('createdAt', 'desc'));
    }
    
    let unsubToursFallback: (() => void) | null = null;
    let unsubBookingsFallback: (() => void) | null = null;
    let unsubGuidesFallback: (() => void) | null = null;

    const unsubscribe = onSnapshot(toursQuery, (snapshot) => {
      setTours(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Tour)));
    }, (error) => {
      console.warn("Tours snapshot error:", error);
      if (error.code === 'permission-denied') {
        handleFirestoreError(error, OperationType.LIST, 'tours');
      }
      // Universal Fallback: query collection without order-by or complex filtering (zero indexes needed!)
      if (unsubToursFallback) unsubToursFallback();
      unsubToursFallback = onSnapshot(collection(db, 'tours'), (snap) => {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as Tour));
        // Filter in memory for safety based on role if needed
        let filtered = list;
        if (isSupplier) {
          filtered = list.filter(t => t.supplierId === currentUserProfile.uid);
        } else if (isAgent) {
          filtered = list.filter(t => t.status === 'published' || t.status === 'active');
        }
        // Sort in memory (desc)
        filtered.sort((a, b) => {
          const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return tB - tA;
        });
        setTours(filtered);
      }, (err) => handleFirestoreError(err, OperationType.LIST, 'tours-fallback'));
    });

    // Bookings Query
    let bookingsQuery;
    if (isSupplier) {
      bookingsQuery = query(collection(db, 'bookings'), where('supplierId', '==', currentUserProfile.uid), orderBy('date', 'asc'));
    } else if (isAgent) {
      bookingsQuery = query(collection(db, 'bookings'), where('userId', '==', currentUserProfile.uid), orderBy('date', 'asc'));
    } else {
      bookingsQuery = query(collection(db, 'bookings'), orderBy('date', 'asc'));
    }

    const unsubscribeBookings = onSnapshot(bookingsQuery, (snapshot) => {
      const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Booking));
      setBookings(data);

      if (isInitialBookingsLoaded.current) {
        snapshot.docChanges().forEach((change) => {
          if (change.type === 'added') {
            const booking = change.doc.data() as Booking;
            const tourTitle = booking.tourTitle || "Selected Tour Activity";
            const customerName = booking.customerData?.fullName || "A Customer";
            triggerPWSNotification(
              "New Booking Received!",
              `${customerName} just booked "${tourTitle}". Click to view details.`,
              '/admin'
            );
          }
        });
      } else {
        isInitialBookingsLoaded.current = true;
      }
    }, (error) => {
       console.warn("Bookings snapshot error:", error);
       if (error.code === 'permission-denied') {
         handleFirestoreError(error, OperationType.LIST, 'bookings');
       }
       // Universal Fallback: query collection without order-by or complex filtering (zero indexes needed!)
       if (unsubBookingsFallback) unsubBookingsFallback();
       unsubBookingsFallback = onSnapshot(collection(db, 'bookings'), (snap) => {
         const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as Booking));
         let filtered = list;
         if (isSupplier) {
           filtered = list.filter(b => b.supplierId === currentUserProfile.uid);
         } else if (isAgent) {
           filtered = list.filter(b => b.userId === currentUserProfile.uid);
         }
         // Sort in memory (asc)
         filtered.sort((a, b) => {
           const tA = a.date ? new Date(a.date).getTime() : 0;
           const tB = b.date ? new Date(b.date).getTime() : 0;
           return tA - tB;
         });
         setBookings(filtered);
       }, (err) => handleFirestoreError(err, OperationType.LIST, 'bookings-fallback'));
    });

    const unsubscribeCategories = onSnapshot(collection(db, 'categories'), (snapshot) => {
      setCategories(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Category)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'categories'));

    let unsubInquiriesFallback: (() => void) | null = null;
    const unsubscribeInquiries = onSnapshot(query(collection(db, 'inquiries'), orderBy('createdAt', 'desc')), (snapshot) => {
      const data = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Inquiry));
      setInquiries(data);

      if (isInitialInquiriesLoaded.current) {
        snapshot.docChanges().forEach((change) => {
          if (change.type === 'added') {
            const inquiry = change.doc.data() as Inquiry;
            const tourTitle = inquiry.planTitle || inquiry.summary || "Selected Tour Package";
            const customerName = inquiry.userName || "Interested traveler";
            triggerPWSNotification(
              "💬 New Trip Inquiry!",
              `${customerName} registered interest for "${tourTitle}". Click to open inquiries.`,
              '/admin'
            );
          }
        });
      } else {
        isInitialInquiriesLoaded.current = true;
      }
    }, (error) => {
      console.warn("Inquiries snapshot error:", error);
      if (unsubInquiriesFallback) unsubInquiriesFallback();
      unsubInquiriesFallback = onSnapshot(collection(db, 'inquiries'), (snap) => {
        const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as Inquiry));
        // Sort in memory (desc)
        list.sort((a, b) => {
          const tA = a.createdAt ? new Date(a.createdAt).getTime() : 0;
          const tB = b.createdAt ? new Date(b.createdAt).getTime() : 0;
          return tB - tA;
        });
        setInquiries(list);
      }, (err) => handleFirestoreError(err, OperationType.LIST, 'inquiries-fallback'));
    });

    const unsubscribeTypes = onSnapshot(collection(db, 'tourTypes'), (snapshot) => {
      setTourTypes(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as TourType)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'tourTypes'));

    let unsubscribeUsers = () => {};
    const tenantIdForUsers = getActiveTenantId();
    if (!isSupplier && !isAgent) {
      const userQ = tenantIdForUsers 
          ? query(collection(db, 'users'), where('tenantId', '==', tenantIdForUsers))
          : collection(db, 'users');
      unsubscribeUsers = onSnapshot(userQ, (snapshot) => {
          setUsers(snapshot.docs.map(doc => ({ uid: doc.id, ...doc.data() } as UserProfile)));
      }, (error) => handleFirestoreError(error, OperationType.LIST, 'users'));
    }

    const unsubscribeLocations = onSnapshot(collection(db, 'locationMeta'), (snapshot) => {
      setLocations(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as LocationMeta)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'locationMeta'));

    const unsubscribeAddOns = onSnapshot(collection(db, 'globalAddOns'), (snapshot) => {
      setGlobalAddOns(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as AddOn)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'globalAddOns'));

    const unsubscribeTransports = onSnapshot(collection(db, 'globalTransports'), (snapshot) => {
      setGlobalTransports(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as TransportOption)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'globalTransports'));

    const unsubscribeCoupons = onSnapshot(collection(db, 'coupons'), (snapshot) => {
      setCoupons(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Coupon)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'coupons'));

    const tenantId = getActiveTenantId();
    const urgencyQuery = tenantId 
      ? query(collection(db, 'urgencyPoints'), where('tenantId', '==', tenantId))
      : collection(db, 'urgencyPoints');

    const unsubscribeUrgency = onSnapshot(urgencyQuery, (snapshot) => {
      const allPoints = snapshot.docs.map(d => ({ id: d.id, ...d.data() } as UrgencyPoint));
      const seen = new Set<string>();
      const uniquePoints: UrgencyPoint[] = [];
      for (const pItem of allPoints) {
        const title = (pItem.title || (pItem as any).text || '').trim().toLowerCase();
        if (title && !seen.has(title)) {
          seen.add(title);
          uniquePoints.push(pItem);
        } else if (!title) {
          uniquePoints.push(pItem);
        }
      }
      setUrgencyPoints(uniquePoints);
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'urgencyPoints'));

    // Filter guides based on supplierId if the user is a supplier
    let guidesQuery;
    if (isSupplier) {
      guidesQuery = query(collection(db, 'guides'), where('supplierId', '==', currentUserProfile.uid), orderBy('name', 'asc'));
    } else {
      guidesQuery = query(collection(db, 'guides'), orderBy('name', 'asc'));
    }
    
    const unsubscribeGuides = onSnapshot(
      guidesQuery, 
      (snapshot) => {
        setAllGuides(snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() } as Guide)));
      },
      (error) => {
        console.warn("Guides global snapshot error:", error);
        handleFirestoreError(error, OperationType.LIST, 'guides');
        // Universal Fallback: query collection without order-by or complex filtering (zero indexes needed!)
        if (unsubGuidesFallback) unsubGuidesFallback();
        unsubGuidesFallback = onSnapshot(collection(db, 'guides'), (snap) => {
          const list = snap.docs.map(d => ({ id: d.id, ...d.data() } as Guide));
          let filtered = list;
          if (isSupplier) {
            filtered = list.filter(g => g.supplierId === currentUserProfile.uid);
          }
          // Sort in memory (asc)
          filtered.sort((a, b) => (a.name || '').localeCompare(b.name || ''));
          setAllGuides(filtered);
        });
      }
    );

    const unsubscribeLabels = onSnapshot(collection(db, 'tourLabels'), (snapshot) => {
      setLabels(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as TourLabel)));
    }, (error) => handleFirestoreError(error, OperationType.LIST, 'tourLabels'));

    const unsubscribeInvoices = onSnapshot(collection(db, 'invoices'), (snapshot) => {
      const activeId = getActiveTenantId() || tenantData?.id || tenantData?.slug || tenant?.id;
      const candIds = new Set<string>();
      if (activeId) {
        candIds.add(String(activeId));
        candIds.add(String(activeId).replace(/^tenant_/, ''));
        if (!String(activeId).startsWith('tenant_')) candIds.add(`tenant_${activeId}`);
      }
      if (tenant?.id) {
        candIds.add(String(tenant.id));
        candIds.add(String(tenant.id).replace(/^tenant_/, ''));
        if (!String(tenant.id).startsWith('tenant_')) candIds.add(`tenant_${tenant.id}`);
      }
      if (tenant?.slug) {
        candIds.add(String(tenant.slug));
        candIds.add(`tenant_${tenant.slug}`);
      }
      const candArr = Array.from(candIds).filter(Boolean);

      const list: any[] = [];
      snapshot.forEach(d => {
        const raw = d.data();
        const docId = d.id;
        const matches = candArr.length === 0 || 
          candArr.includes(raw.tenantId) || 
          candArr.includes(raw.tenant) || 
          candArr.includes(raw.tenant_id) || 
          candArr.some(cid => docId.startsWith(cid + '_') || docId === cid);
        if (matches) {
          list.push({ id: docId, ...raw });
        }
      });
      setTenantInvoices(list);
    }, (error) => console.warn("Tenant invoices listener note:", error));

    const unsubscribeComm = onSnapshot(doc(db, 'communicationSettings', getActiveTenantId() || 'global'), (snap) => {
      if (snap.exists()) {
        setCommSettings(snap.data() as CommunicationSettings);
      }
    }, (error) => handleFirestoreError(error, OperationType.GET, 'communicationSettings/global'));

    const unsubscribeSiteSettings = onSnapshot(doc(db, 'settings', getActiveTenantId() || 'general'), (snap) => {
      if (snap.exists()) {
        setSiteSettings(snap.data() as SiteSettings);
      }
    }, (error) => handleFirestoreError(error, OperationType.GET, 'settings/general'));

    const tenantIdForSubs = getActiveTenantId();
    let unsubscribeTenant = () => {};
    if (tenantIdForSubs) {
      unsubscribeTenant = onSnapshot(doc(db, 'tenants', tenantIdForSubs), (snap) => {
        if (snap.exists()) {
          setTenantData({ id: snap.id, ...snap.data() });
        }
      });
    }

    return () => {
      unsubscribe();
      if (unsubToursFallback) unsubToursFallback();
      if (unsubBookingsFallback) unsubBookingsFallback();
      if (unsubGuidesFallback) unsubGuidesFallback();
      unsubscribeCategories();
      unsubscribeTypes();
      unsubscribeLocations();
      unsubscribeAddOns();
      unsubscribeTransports();
      unsubscribeCoupons();
      unsubscribeUrgency();
      unsubscribeBookings();
      unsubscribeGuides();
      unsubscribeLabels();
      unsubscribeInvoices();
      unsubscribeComm();
      unsubscribeSiteSettings();
      unsubscribeTenant();
      unsubscribeUsers();
    };
  }, [isAuthorized]);

  // Auto-recalculate Price for Admin Manual Updates
  useEffect(() => {
    if (!isEditingTrip || !globalSelectedBooking || tours.length === 0) return;

    const tour = tours.find(t => t.id === globalSelectedBooking.tourId);
    if (!tour) return;

    const pkg = tour.packages.find(p => p.name === globalSelectedBooking.packageName);
    if (!pkg || !pkg.tiers || pkg.tiers.length === 0) return;

    const adults = (globalSelectedBooking.participants?.adults || 0);
    const children = (globalSelectedBooking.participants?.children || 0);

    // Pricing Logic
    const adultTier = pkg.tiers.find(
      (t) => adults >= t.minParticipants && adults <= t.maxParticipants,
    ) || (adults < (pkg.tiers[0]?.minParticipants || 0) ? pkg.tiers[0] : pkg.tiers[pkg.tiers.length - 1]);
    
    const childTier = children > 0 
      ? (pkg.tiers.find((t) => children >= t.minParticipants && children <= t.maxParticipants) || 
         (children < (pkg.tiers[0]?.minParticipants || 0) ? pkg.tiers[0] : pkg.tiers[pkg.tiers.length - 1]))
      : adultTier;

    const adultRate = adultTier?.adultPrice || 0;
    const childRate = childTier?.childPrice || 0;
    
    const packageTotal = (adultRate * adults) + (childRate * children);
    
    // Add-ons total
    const addonsTotal = (globalSelectedBooking.selectedAddOns || []).reduce(
      (sum, addon) => sum + (addon.price * addon.quantity), 
      0
    );

    const newTotal = packageTotal + addonsTotal;

    // Only update if the price has actually changed and it's not a manual override 
    // We check against the current value to avoid infinite loops
    if (newTotal !== globalSelectedBooking.totalAmount) {
      setGlobalSelectedBooking(prev => {
        if (!prev) return null;
        return { ...prev, totalAmount: newTotal };
      });
    }
  }, [
    isEditingTrip,
    globalSelectedBooking?.participants.adults,
    globalSelectedBooking?.participants.children,
    globalSelectedBooking?.packageName,
    JSON.stringify(globalSelectedBooking?.selectedAddOns),
    globalSelectedBooking?.tourId,
    tours
  ]);

  const menuItems = useMemo(() => {
    const isSupplier = currentUserProfile?.role === 'supplier';
    const isAgent = currentUserProfile?.role === 'agent';
    const isStaff = currentUserProfile?.role === 'staff';
    const staffPerms = currentUserProfile?.permissions || {};
    
    interface MenuItem {
      id: string;
      label: string;
      icon?: any;
      hidden?: boolean;
      children?: { id: string; label: string; hidden?: boolean }[];
    }

    const items: MenuItem[] = [
      { 
        id: 'dashboard', 
        label: 'Dashboard', 
        icon: Layout,
      },
      { 
        id: 'booking-group', 
        label: 'Booking', 
        icon: Briefcase,
        hidden: isSupplier ? false : isAgent ? false : (isStaff ? !(staffPerms.bookings ?? true) : false),
        children: [
          { id: 'bookings', label: 'Booking List' },
          { id: 'add-manual-booking', label: 'Create Booking' },
          { id: 'import-bookings', label: 'Import Booking', hidden: isAgent || isSupplier },
          { id: 'schedule', label: 'Calendar Schedule', hidden: isAgent },
          { id: 'reports', label: 'Booking Reports', hidden: isAgent || isSupplier }
        ].filter(c => !c.hidden)
      },
      { 
        id: 'tours-group', 
        label: 'Tours', 
        icon: MapIcon,
        hidden: isAgent ? true : (isStaff ? !(staffPerms.tours ?? true) : false),
        children: [
          { id: 'all-tours', label: 'All Tours' },
          { id: 'tours', label: 'Add Tours' },
          { id: 'categories', label: 'Categories', hidden: isSupplier },
          { id: 'locations', label: 'Destinations', hidden: isSupplier },
          { id: 'labels', label: 'Labels', hidden: isSupplier },
          { id: 'addons', label: 'Add Ons', hidden: isSupplier },
          { id: 'transports', label: 'Transport', hidden: isSupplier },
          { id: 'urgency-points', label: 'Urgency Features', hidden: isSupplier }
        ].filter(c => !c.hidden)
      },
      { 
        id: 'car-rental-group', 
        label: 'Car Rental', 
        icon: Car,
        hidden: isSupplier || isAgent || (isStaff && !(staffPerms.carRental ?? true)) || !isPluginActive(settings, 'car_rental'),
        children: [
          { id: 'car-fleet', label: 'Car Management' },
          { id: 'car-rental-bookings', label: 'Rental Booking' },
          { id: 'car-rental-automations', label: 'Booking Automation' },
          { id: 'car-rental-settings', label: 'Setting & Zones' },
        ]
      },
      { 
        id: 'operations-group', 
        label: 'Operations', 
        icon: Layers,
        hidden: isSupplier || isAgent,
        children: [
          { id: 'waivers', label: 'Digital Waivers' },
          { id: 'channel-manager', label: 'Channel Manager (OTAs)' },
          { id: 'invoices', label: 'Invoice & Billing' },
          { id: 'ai-hub', label: 'Proposal Generator' },
          { id: 'inquiries', label: 'Inquiry' },
          { id: 'guides', label: 'Drivers & Guide' },
          { id: 'rfid-checkin', label: 'RFID / NFC Turnstile Desk' },
        ]
      },
      { 
        id: 'analytics-group', 
        label: 'Analytics', 
        icon: BarChart3,
        hidden: isAgent || isSupplier || (isStaff && !staffPerms.analytics),
        children: [
          { id: 'analytics-overview', label: 'Traffic & Visitor' },
          { id: 'conversion-funnel', label: 'Conversion Funnel' },
          { id: 'google-analytics', label: 'GA4 & GTM Tracking' },
        ]
      },
      { 
        id: 'marketing-group', 
        label: 'Marketing', 
        icon: Tag,
        hidden: isSupplier || isAgent || (isStaff && !staffPerms.marketing && !staffPerms.coupons),
        children: [
          { id: 'coupons', label: 'Coupons' },
          { id: 'popups-manager', label: 'Pop Ups' }
        ]
      },
      {
        id: 'reviews',
        label: 'Reviews',
        icon: Star,
        hidden: isSupplier || isAgent || (isStaff && !staffPerms.reviews)
      },
      {
        id: 'tickets',
        label: 'Support & Tickets',
        icon: LifeBuoy,
        hidden: isSupplier || isAgent || (isStaff && !(staffPerms.tickets ?? true))
      },
      { 
        id: 'blog-group', 
        label: 'Blog', 
        icon: FileText,
        hidden: isSupplier || isAgent || (isStaff && !staffPerms.websiteBuilder),
        children: [
          { id: 'blog', label: 'All Blog' },
          { id: 'add-blog-trigger', label: 'Add Blog' },
          { id: 'blog-categories', label: 'Categories' }
        ]
      },
      { 
        id: 'pages-group', 
        label: 'Pages', 
        icon: LayoutTemplate,
        hidden: isSupplier || isAgent || (isStaff && !staffPerms.websiteBuilder),
        children: [
          { id: 'pages', label: 'All Pages' },
          { id: 'add-page-trigger', label: 'Add Pages' },
          { id: 'landing-page-generator', label: 'Landing Page Generator' }
        ]
      },
      { 
        id: 'finance-group', 
        label: 'Finance', 
        icon: Wallet,
        hidden: isSupplier || isAgent || (isStaff && !staffPerms.finance),
        children: [
          { id: 'payouts', label: 'Financial Report' }
        ]
      },
      { 
        id: 'website-builder-group', 
        label: 'Website Builder', 
        icon: LayoutGrid,
        hidden: isSupplier || isAgent || (isStaff && !staffPerms.websiteBuilder),
        children: [
          { id: 'wb-site-settings', label: 'Site Setting (Branding & Style)' },
          { id: 'wb-blocks', label: 'Page Builder' },
          { id: 'wb-tours', label: 'Feature & Favorite Tours' },
          { id: 'wb-menus', label: 'Custom menu' },
          { id: 'wb-pages', label: 'System Page Design' },
          { id: 'wb-themes', label: 'Theme Store & Custom Themes (JSON)' },
          { id: 'wb-presets', label: 'Design Preset (Mobile & Desktop)' },
          { id: 'wb-joytime', label: 'JoyTime Mobile Customizer' },
          { id: 'wb-android-builder', label: 'Android App Builder (APK)' },
          { id: 'wb-footer-embed', label: 'Footer Embedded Code & Badges' }
        ]
      },
      { 
        id: 'users-group', 
        label: 'User Management', 
        icon: Users,
        hidden: isSupplier || isAgent || (isStaff && !staffPerms.userManagement),
        children: [
          { id: 'users', label: 'All Users' },
          { id: 'add-user-trigger', label: 'Add Users' },
          { id: 'access-roles', label: 'Roles & Permissions' }
        ]
      },
      { 
        id: 'settings-group', 
        label: 'Setting', 
        icon: Settings,
        hidden: isSupplier || isAgent || (isStaff && !staffPerms.settings),
        children: [
          { id: 'payment-settings', label: 'Payment Setting' },
          { id: 'company-info', label: 'Company Info' },
          { id: 'communication', label: 'Communication Setting' },
          { id: 'seo', label: 'SEO Setting' },
          { id: 'custom-domain', label: 'Custom Domain' },
          { id: 'backup', label: 'Disaster Recovery & Backup' },
          { id: 'company-profile', label: 'My Company Profile', hidden: !isSupplier && !isAgent }
        ].filter(c => !c.hidden)
      },
      { 
        id: 'plugins', 
        label: 'Plugins', 
        icon: Puzzle,
        hidden: isSupplier || isAgent
      }
    ];

    return items.filter(i => !i.hidden);
  }, [currentUserProfile, inquiries.length, settings?.plugins, settings?.carRentalModule?.enabled]);

  const activeMenuItemLabel = useMemo(() => {
    const labelsMap: Record<string, string> = {
      'dashboard': 'Dashboard Overview',
      'plugins': 'Plugins & Modules',
      'bookings': 'Booking List',
      'add-manual-booking': 'Create Booking',
      'import-bookings': 'Import Booking',
      'schedule': 'Calendar Schedule',
      'reports': 'Booking Reports',
      'all-tours': 'All Tours',
      'tours': 'Add Tours',
      'categories': 'Tour Categories',
      'locations': 'Destinations',
      'labels': 'Tour Labels',
      'addons': 'Tour Add-ons',
      'transports': 'Transport Options',
      'urgency-points': 'Urgency Features',
      'car-fleet': 'Car Management',
      'car-rental-bookings': 'Rental Booking',
      'car-rental-automations': 'Booking Automation',
      'car-rental-settings': 'Setting & Zones',
      'waivers': 'Digital Waivers',
      'channel-manager': 'Channel Manager (OTAs)',
      'invoices': 'Invoice & Billing',
      'ai-hub': 'Proposal Generator',
      'inquiries': 'Customer Inquiries',
      'guides': 'Drivers & Guide',
      'rfid-checkin': 'RFID / NFC Turnstile Desk',
      'analytics': 'Analytics & Growth Hub',
      'analytics-overview': 'Traffic & Visitor',
      'conversion-funnel': 'Conversion Funnel',
      'google-analytics': 'GA4 & GTM Tracking',
      'analytics-integration': 'GA4 & GTM Tracking',
      'coupons': 'Coupons',
      'popups-manager': 'Pop Ups',
      'reviews': 'Customer Reviews',
      'tickets': 'Support & Tickets',
      'blog': 'All Blog Articles',
      'add-blog-trigger': 'Add Blog',
      'blog-categories': 'Blog Categories',
      'pages': 'All Pages',
      'add-page-trigger': 'Add Pages',
      'landing-page-generator': 'Landing Page Generator',
      'payouts': 'Financial Report',
      'website-builder': 'Website Builder',
      'wb-site-settings': 'Site Setting (Branding & Style)',
      'wb-blocks': 'Page Builder',
      'wb-tours': 'Feature & Favorite Tours',
      'wb-menus': 'Custom menu',
      'wb-pages': 'System Page Design',
      'wb-themes': 'Theme Store & Custom Themes (JSON)',
      'wb-presets': 'Design Preset (Mobile & Desktop)',
      'wb-android-builder': 'Android App Builder (APK)',
      'wb-footer-embed': 'Footer Embedded Code & Badges',
      'users': 'All Users',
      'add-user-trigger': 'Add Users',
      'access-roles': 'Roles & Permissions',
      'payment-settings': 'Payment Setting',
      'company-info': 'Company Info',
      'communication': 'Communication Setting',
      'seo': 'SEO Setting',
      'domain': 'Custom Domain',
      'backup': 'Disaster Recovery & Backup',
      'billing': 'Billing & Plans',
      'custom-domain': 'Custom Domain',
      'developer-hub': 'Developer Hub',
      'user-settings': 'User Setting',
    };
    if (labelsMap[activeMenu]) return labelsMap[activeMenu];

    const top = menuItems.find(m => m.id === activeMenu);
    if (top) return top.label;
    const child = menuItems.flatMap(m => m.children || []).find(c => c.id === activeMenu);
    return child?.label || 'Admin Dashboard';
  }, [menuItems, activeMenu]);

  if (isAuthorized === null) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="flex flex-col items-center gap-4">
          <Icons.Loader2 className="h-12 w-12 text-primary animate-spin" />
          <p className="text-xs font-black text-gray-400 uppercase tracking-widest">Verifying Admin Access...</p>
        </div>
      </div>
    );
  }

  if (isAuthorized === false) {
    return null;
  }

  const handleAssignToGuide = async (booking: Booking, guide: Guide) => {
    if (currentUserProfile?.role === 'supplier' && guide.supplierId !== currentUserProfile.uid) {
        alert("Action restricted: You can only assign guides you have created.");
        return;
    }
    if (!booking) return;

    setLoadingStates(prev => ({ ...prev, assigningGuide: true }));
    try {
      const tourDoc = await getDoc(doc(db, 'tours', booking.tourId));
      const tour = tourDoc.exists() ? tourDoc.data() as Tour : null;
      
      const customer: any = booking.customerData || {};
      const pax = booking.participants || { adults: 0, children: 0 };
      
      let message = `*Tour Details Assignment*\n\n`;
      message += `Name of guest: ${customer.fullName || 'N/A'}\n`;
      message += `No of guest: ${pax.adults || 0} Adults, ${pax.children || 0} Children\n`;
      message += `Pick up address: ${customer.pickupAddress || 'N/A'}\n`;
      message += `Guest Whatsapp Number: ${customer.phone || 'N/A'}\n`;
      message += `Tour date: ${booking.date}\n`;
      message += `Tours: ${booking.tourTitle}\n`;
      message += `Package Booked: ${booking.packageName}\n`;
      
      if (booking.selectedAddOns && booking.selectedAddOns.length > 0) {
        message += `\n*Add-ons:*\n`;
        booking.selectedAddOns.forEach(addon => {
          message += `- ${addon.name} (x${addon.quantity})\n`;
        });
      }
      
      if (tour && tour.itinerary && tour.itinerary.length > 0) {
         message += `\n*Itinerary:*\n`;
         tour.itinerary.forEach(item => {
           message += `- ${item.title}\n`;
         });
      }

      const enrichedBookingForWhatsApp = {
        ...booking,
        assignedGuideId: guide.id,
        assignedGuideName: guide.name,
        assignedGuideWhatsapp: guide.whatsapp
      };

      // Send Automated WhatsApp via Whapi to Guide
      try {
        await sendCustomWhatsApp(guide.whatsapp, message, enrichedBookingForWhatsApp, true, false);
        console.log(`[WhatsApp] Auto-sent assignment to guide with Manifest PDF: ${guide.name}`);
      } catch (waErr) {
        console.error('[WhatsApp] Failed to auto-send to guide:', waErr);
      }

      // Send Automated WhatsApp via Whapi to Customer
      try {
        const commSettingsSnap = await getDoc(doc(db, 'communicationSettings', getActiveTenantId() || 'global'));
        const commSettings = commSettingsSnap.exists() ? commSettingsSnap.data() as CommunicationSettings : null;
        
        let customerMsg = `*Guide Assigned*\n\nHello ${customer.fullName || 'Guest'}, we have assigned a guide for your tour "${booking.tourTitle}" on ${booking.date}.\n\n*Your Guide:* ${guide.name}\n*Guide WhatsApp:* ${guide.whatsapp}\n\nOur guide will contact you soon for pickup details. Enjoy your trip!`;
        
        if (commSettings?.whatsappTemplates?.guide_assigned?.enabled) {
          const template = commSettings.whatsappTemplates.guide_assigned.message;
          customerMsg = generateBookingMessage(template, {
            ...booking,
            assignedGuideName: guide.name,
            assignedGuideWhatsapp: guide.whatsapp
          });
        }
        
        await sendCustomWhatsApp(customer.phone || '', customerMsg, enrichedBookingForWhatsApp, false, true);
        console.log(`[WhatsApp] Auto-sent notification to customer with Tour Voucher PDF: ${customer.fullName || 'Guest'}`);
      } catch (waErr) {
        console.error('[WhatsApp] Failed to auto-send to customer:', waErr);
      }

      // Send Email Notification for Guide Assigned
      try {
        await sendBookingEmail('guide_assigned', {
          ...booking,
          assignedGuideName: guide.name,
          assignedGuideWhatsapp: guide.whatsapp
        });
      } catch (emailErr) {
        console.error('Failed to send guide assignment email:', emailErr);
      }

      // Update Booking with assigned guide
      const newLog: BookingLog = {
        timestamp: new Date().toISOString(),
        message: `Guide assigned: ${guide.name} (${guide.whatsapp})`,
        type: 'assignment',
        userName: auth.currentUser?.displayName || auth.currentUser?.email || 'Admin'
      };

      await updateDoc(doc(db, 'bookings', booking.id), {
        assignedGuideId: guide.id,
        assignedGuideName: guide.name,
        assignedGuideWhatsapp: guide.whatsapp,
        updatedAt: serverTimestamp(),
        logs: [
          ...(booking.logs || []),
          newLog
        ]
      });
      setIsAssignOpen(false);
      setAssignBooking(null);
      alert("Success! Guide assigned and WhatsApp notifications sent via API.");
    } catch (error) {
      console.error(error);
      handleFirestoreError(error, 'update' as any, `bookings/${booking?.id}`);
    } finally {
      setLoadingStates(prev => ({ ...prev, assigningGuide: false }));
    }
  };

  const handlePrintManifest = (booking: Booking) => {
    const printWindow = window.open('', '_blank');
    if (!printWindow) return;

    const primaryColor = siteSettings?.primaryColor || '#10b981';
    const logoUrl = siteSettings?.logoURL || tenant?.logo;
    const siteName = siteSettings?.siteName || tenant?.companyName || 'Tripbone';

    const manifestHtml = `
      <html>
        <head>
          <title>Tour Manifest - ${booking.id.toUpperCase()}</title>
          <style>
            @import url('https://fonts.googleapis.com/css2?family=Plus+Jakarta+Sans:wght@400;500;600;700;800&display=swap');
            
            :root {
              --primary: ${primaryColor};
              --primary-light: ${primaryColor}15;
              --text-main: #1a1a1a;
              --text-muted: #64748b;
              --border-color: #f1f5f9;
            }

            body { 
              font-family: 'Plus Jakarta Sans', sans-serif; 
              color: var(--text-main); 
              line-height: 1.5; 
              padding: 0; 
              margin: 0; 
              background: #fff; 
            }

            .container { 
              max-width: 900px; 
              margin: 20px auto; 
              padding: 40px;
              border: 1px solid var(--border-color);
              border-radius: 24px;
            }

            .header { 
              display: flex; 
              justify-content: space-between; 
              align-items: flex-start; 
              margin-bottom: 40px; 
            }

            .logo-container { 
              display: flex; 
              flex-direction: column;
              gap: 8px;
            }
            
            .logo-img { height: 48px; width: auto; object-fit: contain; }
            .logo-placeholder { 
                background: var(--primary); 
                color: white; 
                padding: 10px 20px; 
                border-radius: 12px; 
                font-weight: 800; 
                font-size: 18px;
                display: block;
            }
            
            .booking-badge {
                background: var(--primary-light);
                color: var(--primary);
                padding: 6px 12px;
                border-radius: 100px;
                font-size: 11px;
                font-weight: 800;
                text-transform: uppercase;
                letter-spacing: 0.05em;
            }

            .manifest-title-area {
                margin-bottom: 40px;
            }
            .manifest-title-area h1 {
                font-size: 38px;
                font-weight: 800;
                margin: 0;
                letter-spacing: -0.04em;
                color: var(--text-main);
            }
            .manifest-title-area p {
                color: var(--text-muted);
                font-weight: 500;
                margin: 4px 0 0;
                font-size: 16px;
            }

            .main-grid {
                display: grid;
                grid-template-columns: 1.8fr 1.2fr;
                gap: 32px;
            }

            .section { margin-bottom: 24px; }
            .section-label {
                font-size: 10px;
                font-weight: 900;
                color: var(--text-muted);
                text-transform: uppercase;
                letter-spacing: 0.12em;
                margin-bottom: 12px;
                display: flex;
                align-items: center;
                gap: 8px;
            }
            .section-label::after {
                content: '';
                flex: 1;
                height: 1px;
                background: var(--border-color);
            }

            .info-card {
                background: #fcfdfe;
                border: 1px solid var(--border-color);
                border-radius: 16px;
                padding: 20px;
            }

            .data-row {
                display: grid;
                grid-template-columns: repeat(2, 1fr);
                gap: 16px;
            }
            .data-item .label {
                font-size: 9px;
                font-weight: 700;
                color: var(--text-muted);
                text-transform: uppercase;
                margin-bottom: 2px;
                display: block;
            }
            .data-item .value {
                font-size: 13px;
                font-weight: 700;
                color: var(--text-main);
                display: block;
            }
            .data-item.full { grid-column: span 2; }

            .pax-summary {
                display: flex;
                gap: 12px;
                margin-top: 16px;
            }
            .pax-pill {
                background: #fff;
                border: 1px solid var(--border-color);
                border-radius: 12px;
                padding: 10px 16px;
                flex: 1;
                text-align: center;
            }
            .pax-pill .count {
                font-size: 18px;
                font-weight: 800;
                color: var(--primary);
                display: block;
            }
            .pax-pill .label {
                font-size: 9px;
                font-weight: 700;
                color: var(--text-muted);
                text-transform: uppercase;
            }

            .addon-box {
                border: 1px solid var(--border-color);
                border-radius: 16px;
                overflow: hidden;
            }
            .addon-line {
                display: flex;
                justify-content: space-between;
                padding: 10px 16px;
                background: #fff;
                border-bottom: 1px solid var(--border-color);
            }
            .addon-line:last-child { border-bottom: none; }
            .addon-name { font-weight: 600; font-size: 12px; }
            .addon-qty { font-weight: 800; color: var(--primary); }

            .notes-area {
                background: #fff9eb;
                border-radius: 16px;
                padding: 16px;
                color: #854d0e;
                font-size: 12px;
                font-weight: 600;
                border: 1px solid #fef3c7;
                line-height: 1.5;
            }

            .footer {
                margin-top: 40px;
                padding-top: 24px;
                border-top: 1px solid var(--border-color);
                display: flex;
                justify-content: space-between;
                font-size: 10px;
                color: var(--text-muted);
                font-weight: 600;
            }

            @media print {
              body { padding: 0; }
              .container {
                  margin: 0;
                  padding: 10px;
                  border: none;
                  max-width: 100%;
              }
              @page { margin: 1cm; }
            }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <div class="logo-container">
                ${logoUrl ? `<img src="${logoUrl}" class="logo-img" alt="${siteName}" onerror="this.style.display='none'; this.nextElementSibling.style.display='block';">` : ''}
                <span class="logo-placeholder" style="${logoUrl ? 'display:none;' : ''}">${siteName.toUpperCase()}</span>
              </div>
              <div style="text-align: right;">
                <div class="booking-badge">#${booking.id.toUpperCase()}</div>
                <div style="margin-top: 6px; font-size:11px; font-weight:700; color: var(--text-muted);">Booking Reference</div>
              </div>
            </div>

            <div class="manifest-title-area">
              <h1>Tour Manifest</h1>
              <p>Operational summary for on-ground field team</p>
            </div>

            <div class="main-grid">
              <div class="left-col">
                <div class="section">
                  <div class="section-label">General Information</div>
                  <div class="info-card">
                    <div class="data-row">
                      <div class="data-item full">
                        <span class="label">Tour / Activity Name</span>
                        <span class="value" style="font-size: 16px; color: var(--primary);">${booking.tourTitle}</span>
                      </div>
                      <div class="data-item">
                        <span class="label">Package Type</span>
                        <span class="value">${booking.packageName}</span>
                      </div>
                      <div class="data-item">
                        <span class="label">Trip Date</span>
                        <span class="value">${booking.date}</span>
                      </div>
                      <div class="data-item">
                        <span class="label">Meeting / Pickup</span>
                        <span class="value">${booking.time || booking.timeSlot || 'TBA'}</span>
                      </div>
                      <div class="data-item">
                        <span class="label">Status</span>
                        <span class="value" style="text-transform: uppercase;">${booking.status}</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div class="section">
                  <div class="section-label">Participant Details</div>
                  <div class="info-card">
                    <div class="data-row">
                      <div class="data-item">
                        <span class="label">Guest Name</span>
                        <span class="value">${booking.customerData?.fullName || 'N/A'}</span>
                      </div>
                      <div class="data-item">
                        <span class="label">Nationality</span>
                        <span class="value">${booking.customerData?.nationality || 'N/A'}</span>
                      </div>
                      <div class="data-item">
                        <span class="label">Contact Number</span>
                        <span class="value">${booking.customerData?.phone || 'N/A'}</span>
                      </div>
                      <div class="data-item">
                        <span class="label">Email</span>
                        <span class="value">${booking.customerData?.email || 'N/A'}</span>
                      </div>
                    </div>
                    
                    <div class="pax-summary">
                      <div class="pax-pill">
                        <span class="count">${booking.participants?.adults || 0}</span>
                        <span class="label">Adults</span>
                      </div>
                      <div class="pax-pill">
                        <span class="count">${booking.participants?.children || 0}</span>
                        <span class="label">Children</span>
                      </div>
                      <div class="pax-pill" style="background: var(--primary-light); border-color: var(--primary);">
                        <span class="count">${(booking.participants?.adults || 0) + (booking.participants?.children || 0)}</span>
                        <span class="label" style="color: var(--primary);">Total Pax</span>
                      </div>
                    </div>
                  </div>
                </div>

                <div class="section">
                    <div class="section-label">Pickup & Arrival Info</div>
                    <div class="info-card">
                        <div class="data-item full">
                            <span class="label">Location / Hotel Name</span>
                            <span class="value">${booking.customerData?.pickupAddress || 'No Pickup Requested'}</span>
                        </div>
                    </div>
                </div>
              </div>

              <div class="right-col">
                ${booking.selectedAddOns?.length > 0 ? `
                <div class="section">
                  <div class="section-label">Booked Add-Ons</div>
                  <div class="addon-box">
                    ${booking.selectedAddOns.map(addon => `
                      <div class="addon-line">
                        <span class="addon-name">${addon.name}</span>
                        <span class="addon-qty">x${addon.quantity}</span>
                      </div>
                    `).join('')}
                  </div>
                </div>
                ` : ''}

                <div class="section">
                    <div class="section-label">Special Requirements</div>
                    <div class="notes-area">
                        ${booking.customerData?.specialRequirements || 'No special requirements noted for this trip.'}
                    </div>
                </div>

                <div class="section">
                    <div class="section-label">Guide Assignment</div>
                    <div class="info-card" style="padding: 16px;">
                        <span class="label" style="font-size: 9px; margin-bottom: 2px;">Assigned Field Team</span>
                        <span class="value">${booking.assignedGuideName || 'Pending Assignment'}</span>
                        ${booking.assignedGuideWhatsapp ? `<span class="label" style="font-size: 8px; margin-top: 4px;">Contact: ${booking.assignedGuideWhatsapp}</span>` : ''}
                    </div>
                </div>
              </div>
            </div>

            <div class="footer">
              <span>Verified Operational Document • ${siteName}</span>
              <span>Generated: ${new Date().toLocaleString()}</span>
            </div>
          </div>
          <script>
            window.onload = function() {
              window.print();
              setTimeout(function() { window.close(); }, 1200);
            };
          </script>
        </body>
      </html>
    `;

    printWindow.document.write(manifestHtml);
    printWindow.document.close();
  };

  const updateBookingStatus = async (id: string, status: 'confirmed' | 'cancelled' | 'pending' | 'review_required' | 'completed') => {
    if (currentUserProfile?.role !== 'admin') {
        alert("Action restricted: Payments and status updates must be processed by the Super Admin.");
        return;
    }
    
    setLoadingStates(prev => ({ ...prev, statusUpdating: true }));
    try {
      await updateDoc(doc(db, 'bookings', id), { status });
      
      // Send Email Notification
      const bookingSnap = await getDoc(doc(db, 'bookings', id));
      if (bookingSnap.exists()) {
         const bookingData = { id: bookingSnap.id, ...bookingSnap.data() } as Booking;
         
         const emailPromises: Promise<any>[] = [];

         if (status === 'confirmed') {
           // Customer: Booking Status Changed from Pending to Confirmed
           emailPromises.push(sendBookingEmail('booking_status_confirmed', bookingData));
           // Admin: Booking Confirmed by Admin
           emailPromises.push(sendBookingEmail('admin_booking_confirmed', bookingData));
           // Supplier: Booking Confirmed by Admin
           emailPromises.push(sendBookingEmail('supplier_booking_confirmed', bookingData));
         } else if (status === 'cancelled') {
           // Customer: Booking Canceled (Approved by admin)
           emailPromises.push(sendBookingEmail('booking_cancelled', bookingData));
           // Admin: Booking Canceled Approved
           emailPromises.push(sendBookingEmail('admin_booking_cancellation_approved', bookingData));
           // Supplier: Booking Canceled Approved
           emailPromises.push(sendBookingEmail('supplier_booking_cancellation_approved', bookingData));
         } else if (status === 'completed') {
           // Customer: Tour Completed, Thank you and Review Request
           emailPromises.push(sendBookingEmail('tour_completed_review_request', bookingData));
           // Admin: Booking Completed
           emailPromises.push(sendBookingEmail('admin_booking_completed', bookingData));
           // Supplier: Booking Completed
           emailPromises.push(sendBookingEmail('supplier_booking_completed', bookingData));
         } else if (status === 'review_required') {
           if (bookingData.cancellationRequested) {
             emailPromises.push(sendBookingEmail('booking_cancellation_request', bookingData));
             emailPromises.push(sendBookingEmail('admin_booking_cancellation_request', bookingData));
             emailPromises.push(sendBookingEmail('supplier_booking_cancellation_request', bookingData));
           } else {
             emailPromises.push(sendBookingEmail('booking_change_request', bookingData));
             emailPromises.push(sendBookingEmail('admin_booking_change_request', bookingData));
             emailPromises.push(sendBookingEmail('supplier_booking_change_request', bookingData));
           }
         } else {
           emailPromises.push(sendBookingEmail('booking_status_updated', bookingData));
         }

         await Promise.all(emailPromises).catch(err => console.error("Error sending role-based status emails:", err));
         
         // Trigger WhatsApp
         await sendWhatsAppNotification('booking_status_updated', bookingData);
      }

      alert(`Booking status changed to ${status} successfully and notifications sent!`);
    } catch (err) {
      console.error(err);
      alert("Failed to update status.");
    } finally {
      setLoadingStates(prev => ({ ...prev, statusUpdating: false }));
    }
  };

  const handleDeleteBooking = async (id: string) => {
    if (currentUserProfile?.role !== 'admin') {
        alert("Action restricted: Only the Super Admin can delete bookings.");
        return;
    }
    if (confirm("Are you sure you want to PERMANENTLY delete this booking? This action cannot be undone.")) {
      setLoadingStates(prev => ({ ...prev, deletingBooking: true }));
      try {
        await deleteDoc(doc(db, 'bookings', id));
        setIsBookingDetailOpen(false);
        setGlobalSelectedBooking(null);
        alert("Booking deleted successfully!");
      } catch (err) {
        console.error(err);
        alert("Failed to delete booking.");
      } finally {
        setLoadingStates(prev => ({ ...prev, deletingBooking: false }));
      }
    }
  };

  const handleAddInternalNote = async () => {
    if (!newNote.trim() || !globalSelectedBooking) return;
    
    setLoadingStates(prev => ({ ...prev, addingNote: true }));
    const newLog: BookingLog = {
      timestamp: new Date().toISOString(),
      message: newNote,
      type: 'note',
      userName: auth.currentUser?.displayName || auth.currentUser?.email || 'Admin'
    };
    
    const updatedLogs = [...(globalSelectedBooking.logs || []), newLog];
    const updatedBooking = { ...globalSelectedBooking, logs: updatedLogs };
    
    setGlobalSelectedBooking(updatedBooking);
    setNewNote('');
    
    try {
      await updateDoc(doc(db, 'bookings', globalSelectedBooking.id), {
        logs: updatedLogs,
        updatedAt: serverTimestamp()
      });
    } catch (err) {
      console.error("Failed to save note:", err);
    } finally {
      setLoadingStates(prev => ({ ...prev, addingNote: false }));
    }
  };

  const handleSaveBookingChange = async (e: FormEvent) => {
    e.preventDefault();
    if (currentUserProfile?.role !== 'admin') {
        alert("Action restricted: Booking modifications must be processed by the Super Admin.");
        return;
    }
    if (!globalSelectedBooking) return;
    setLoadingStates(prev => ({ ...prev, updatingBooking: true }));
    try {
      const { id, ...data } = globalSelectedBooking;
      
      // Handle Auto-logging of changes
      const newLogs: BookingLog[] = [...(globalSelectedBooking.logs || [])];
      const adminName = auth.currentUser?.displayName || auth.currentUser?.email || 'Admin';
      
      if (originalBooking) {
        if (globalSelectedBooking.status !== originalBooking.status) {
          newLogs.push({
            timestamp: new Date().toISOString(),
            message: `Status changed from ${originalBooking.status} to ${globalSelectedBooking.status}`,
            type: 'status_change',
            userName: adminName
          });
        }
        if (globalSelectedBooking.date !== originalBooking.date) {
            newLogs.push({
              timestamp: new Date().toISOString(),
              message: `Tour date changed from ${originalBooking.date} to ${globalSelectedBooking.date}`,
              type: 'system',
              userName: adminName
            });
        }
        if (globalSelectedBooking.paymentStatus !== originalBooking.paymentStatus) {
            newLogs.push({
              timestamp: new Date().toISOString(),
              message: `Payment status changed from ${originalBooking.paymentStatus} to ${globalSelectedBooking.paymentStatus}`,
              type: 'system',
              userName: adminName
            });
        }
        if (globalSelectedBooking.packageName !== originalBooking.packageName) {
            newLogs.push({
              timestamp: new Date().toISOString(),
              message: `Package changed from ${originalBooking.packageName} to ${globalSelectedBooking.packageName}`,
              type: 'system',
              userName: adminName
            });
        }
        if ((globalSelectedBooking.participants?.adults || 0) !== (originalBooking.participants?.adults || 0) || (globalSelectedBooking.participants?.children || 0) !== (originalBooking.participants?.children || 0)) {
            newLogs.push({
              timestamp: new Date().toISOString(),
              message: `Participants updated: ${(globalSelectedBooking.participants?.adults || 0)}A, ${(globalSelectedBooking.participants?.children || 0)}C`,
              type: 'system',
              userName: adminName
            });
        }
      }

      const finalData = { ...data, logs: newLogs };
      await updateDoc(doc(db, 'bookings', id), finalData as any);
      
      // Determine logical change for specific email branding and send to stakeholders
      const emailPromises: Promise<any>[] = [];
      const updatedBookingWithLogs = { ...globalSelectedBooking, logs: newLogs } as Booking;
      
      if (originalBooking) {
        const statusChanged = globalSelectedBooking.status !== originalBooking.status;
        const dateChanged = globalSelectedBooking.date !== originalBooking.date;
        const participantsChanged = 
          (globalSelectedBooking.participants?.adults || 0) !== (originalBooking.participants?.adults || 0) ||
          (globalSelectedBooking.participants?.children || 0) !== (originalBooking.participants?.children || 0);
        const addOnsChanged = JSON.stringify(globalSelectedBooking.selectedAddOns || []) !== JSON.stringify(originalBooking.selectedAddOns || []);
        
        const isApproved = statusChanged && 
          originalBooking.status === 'review_required' && 
          globalSelectedBooking.status === 'confirmed';

        if (isApproved) {
          // Booking Change Approved
          emailPromises.push(sendBookingEmail('booking_change_approved', updatedBookingWithLogs));
          emailPromises.push(sendBookingEmail('admin_booking_change_approved', updatedBookingWithLogs));
          emailPromises.push(sendBookingEmail('supplier_booking_change_approved', updatedBookingWithLogs));
        } else if (statusChanged) {
          if (globalSelectedBooking.status === 'confirmed') {
            emailPromises.push(sendBookingEmail('booking_status_confirmed', updatedBookingWithLogs));
            emailPromises.push(sendBookingEmail('admin_booking_confirmed', updatedBookingWithLogs));
            emailPromises.push(sendBookingEmail('supplier_booking_confirmed', updatedBookingWithLogs));
          } else if (globalSelectedBooking.status === 'cancelled') {
            emailPromises.push(sendBookingEmail('booking_cancelled', updatedBookingWithLogs));
            emailPromises.push(sendBookingEmail('admin_booking_cancellation_approved', updatedBookingWithLogs));
            emailPromises.push(sendBookingEmail('supplier_booking_cancellation_approved', updatedBookingWithLogs));
          } else if (globalSelectedBooking.status === 'completed') {
            emailPromises.push(sendBookingEmail('tour_completed_review_request', updatedBookingWithLogs));
            emailPromises.push(sendBookingEmail('admin_booking_completed', updatedBookingWithLogs));
            emailPromises.push(sendBookingEmail('supplier_booking_completed', updatedBookingWithLogs));
          } else {
            emailPromises.push(sendBookingEmail('booking_status_updated', updatedBookingWithLogs));
          }
        } else if (dateChanged || participantsChanged || addOnsChanged) {
          // Booking Changed by admin
          emailPromises.push(sendBookingEmail('booking_updated_by_admin', updatedBookingWithLogs));
          emailPromises.push(sendBookingEmail('admin_booking_change_approved', updatedBookingWithLogs));
          emailPromises.push(sendBookingEmail('supplier_booking_change_approved', updatedBookingWithLogs));
        } else if (globalSelectedBooking.paymentStatus !== originalBooking.paymentStatus && globalSelectedBooking.paymentStatus === 'paid') {
          emailPromises.push(sendBookingEmail('booking_payment_received', updatedBookingWithLogs));
        } else {
          // Default fallback
          emailPromises.push(sendBookingEmail('booking_status_updated', updatedBookingWithLogs));
        }
      } else {
        emailPromises.push(sendBookingEmail('booking_status_updated', updatedBookingWithLogs));
      }
      
      // Trigger notifications in the background to ensure instant and ultra-resilient save operations
      Promise.all([
        ...emailPromises,
        sendWhatsAppNotification('booking_status_updated', updatedBookingWithLogs).catch(err => console.error("Error sending WhatsApp save notification:", err))
      ]).catch(err => {
        console.error("Error processing booking save notifications:", err);
      });
      
      alert("Booking updated successfully and notifications sent!");
      setIsBookingDetailOpen(false);

      setOriginalBooking(null);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `bookings/${globalSelectedBooking?.id}`);
      console.error(err);
      alert("Failed to save booking. " + (err instanceof Error ? err.message : 'Unknown error'));
    } finally {
      setLoadingStates(prev => ({ ...prev, updatingBooking: false }));
    }
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    try {
      if (!editingId && currentUserProfile?.role === 'supplier' && tenantData) {
        const quota = await checkQuota(tenantData, 'tours', tours.length);
        if (!quota.allowed) {
          alert(`Tour Quota Exceeded! You have ${tours.length} tours but your ${tenantData.plan || 'Starter'} plan only allows ${quota.maxLimit === 999999 ? 'Unlimited' : quota.maxLimit}. Please upgrade your plan in the Billing & Plans section.`);
          return;
        }
      }

      // Hydrate selected add-ons from global list + tour-specific direct add-ons for frontend snapshots
      const selectedAddOnObjects = globalAddOns.filter(a => formData.addOnIds?.includes(a.id));
      const validCustomAddOns: AddOn[] = (formData.customAddOns || [])
        .filter(a => a && a.name && a.name.trim() !== '')
        .map((a, idx) => ({
          id: a.id || `custom_addon_${Date.now()}_${idx}`,
          name: a.name.trim(),
          price: Number(a.price) || 0,
          unit: (a.unit === 'per booking' ? 'per booking' : 'per person') as 'per person' | 'per booking',
          description: (a.description || '').trim()
        }));
      const mergedAddOnsMap = new Map<string, AddOn>();
      selectedAddOnObjects.forEach(a => mergedAddOnsMap.set(a.id, a));
      validCustomAddOns.forEach(a => mergedAddOnsMap.set(a.id, a));
      const mergedAddOns = Array.from(mergedAddOnsMap.values());

      const selectedTransportObjects = globalTransports.filter(t => formData.transportIds?.includes(t.id));

      const isSupplier = currentUserProfile?.role === 'supplier';
      const dataToSave = {
        ...formData,
        bookingFlowStyle: formData.bookingFlowStyle || 'classic',
        ...(isSupplier && {
          supplierId: currentUserProfile.uid,
          supplierName: currentUserProfile.companyName || currentUserProfile.displayName,
          status: editingId ? (formData.status || 'draft') : 'draft'
        }),
        customAddOns: validCustomAddOns,
        addOns: mergedAddOns, // Full objects (Global + Tour-Specific) for frontend
        transports: selectedTransportObjects, // Full objects for frontend
        highlights: highlightsText.split('\n').filter(line => line.trim() !== ''),
        inclusions: inclusionsText.split('\n').filter(line => line.trim() !== ''),
        exclusions: exclusionsText.split('\n').filter(line => line.trim() !== ''),
        languages: languagesText.split('\n').filter(line => line.trim() !== ''),
        packages: (formData.packages || []).map(pkg => ({
          ...pkg,
          description: pkg.description || pkg.details || '',
          details: pkg.details || pkg.description || '',
          transportIds: pkg.transportIds ?? (formData.transportIds && formData.transportIds.length > 0 ? formData.transportIds : globalTransports.map(gt => gt.id)),
          inclusions: (pkg.inclusions || []).filter(l => l.trim() !== ''),
          exclusions: (pkg.exclusions || []).filter(l => l.trim() !== ''),
          tiers: (pkg.tiers || []).map(t => ({
            minParticipants: Number(t.minParticipants) || 1,
            maxParticipants: Number(t.maxParticipants) || 1,
            adultPrice: Number(t.adultPrice) || 0,
            childPrice: Number(t.childPrice) || 0,
            ...(t.label && t.label.trim() ? { label: t.label.trim() } : {}),
          })),
          packageItinerary: Array.isArray(pkg.packageItinerary)
            ? pkg.packageItinerary
                .filter(stop => stop && ((stop.title || '').trim() || (stop.description || '').trim() || (stop.time || '').trim() || (stop.image || '').trim()))
                .map(stop => ({
                  time: (stop.time || '').trim(),
                  title: (stop.title || '').trim(),
                  location: (stop.location || '').trim(),
                  description: (stop.description || '').trim(),
                  image: (stop.image || '').trim(),
                }))
            : [],
          importantInfo: (pkg.importantInfo || '').trim(),
          infoSections: Array.isArray(pkg.infoSections)
            ? pkg.infoSections.map(sec => ({
                title: (sec.title || '').trim(),
                content: Array.isArray(sec.content) ? sec.content.filter(l => l.trim() !== '') : [],
              }))
            : [],
        })),
        infoSections: (formData.infoSections || []).map(section => ({
          ...section,
          content: Array.isArray(section.content) ? section.content.filter(l => l.trim() !== '') : []
        })),
        updatedAt: serverTimestamp()
      };

      if (editingId) {
        await updateDoc(doc(db, 'tours', editingId), dataToSave);
      } else {
        await addDoc(collection(db, 'tours'), {
          ...dataToSave,
          createdAt: serverTimestamp(),
        });
        resetForm();
      }
      alert("Success!");
    } catch (error) {
      console.error("Error saving tour", error);
      alert("Error saving tour. Check permissions.");
    }
  };

  const resetForm = () => {
    setEditingId(null);
    setExpandedPackages([]);
    setExpandedItinerary([]);
    setActiveTab('basic');
    setHighlightsText('');
    setInclusionsText('');
    setExclusionsText('');
    setLanguagesText('');
    setFormData({
      title: '', slug: '', description: '', categoryId: '', tourTypeId: '', locationId: '',
      location: '', duration: '',
      regularPrice: 0, discountPrice: 0, gallery: [], featuredImage: '',
      highlights: [], inclusions: [], exclusions: [], itinerary: [],
      languages: [], packages: [], addOnIds: [], customAddOns: [], transportIds: [], meetingPoint: '', labelIds: [], 
      imageLabelId: '', belowTitleLabelId: '', priceLabelId: '',
      faqs: [], locationMapUrl: '',
      infoSections: [], importantInfo: '',
      maxCapacity: 0, slotCapacity: 0,
      cutOffHours: 0,
      cutOffNotice: '',
      supplierId: '', supplierName: '', status: 'draft',
      tourDurationType: 'single_day',
      bookingFlowStyle: 'classic',
      multiDayItinerary: [],
      accommodations: [],
      multiDayGuides: []
    });
  };

  const handleEdit = (tour: Tour) => {
    setEditingId(tour.id);
    setExpandedPackages([]);
    setExpandedItinerary([]);
    setHighlightsText(tour.highlights?.join('\n') || '');
    setInclusionsText(tour.inclusions?.join('\n') || '');
    setExclusionsText(tour.exclusions?.join('\n') || '');
    setLanguagesText(tour.languages?.join('\n') || '');

    const globalIdSet = new Set(globalAddOns.map(g => g.id));
    const tourAddOnIds = new Set(tour.addOnIds || []);
    const derivedCustomAddOns = Array.isArray(tour.customAddOns) && tour.customAddOns.length > 0
      ? tour.customAddOns
      : (tour.addOns || []).filter(a => a && a.id && !globalIdSet.has(a.id) && !tourAddOnIds.has(a.id));

    setFormData({
      ...formData, // default values
      ...tour,
      tourDurationType: tour.tourDurationType || 'single_day',
      bookingFlowStyle: tour.bookingFlowStyle || 'classic',
      multiDayItinerary: tour.multiDayItinerary || [],
      accommodations: tour.accommodations || [],
      multiDayGuides: tour.multiDayGuides || [],
      gallery: tour.gallery || [],
      highlights: tour.highlights || [],
      inclusions: tour.inclusions || [],
      exclusions: tour.exclusions || [],
      itinerary: tour.itinerary || [],
      packages: tour.packages || [],
      addOns: tour.addOns || [],
      customAddOns: derivedCustomAddOns,
      faqs: tour.faqs || [],
      languages: tour.languages || [],
      labelIds: tour.labelIds || [],
      infoSections: tour.infoSections || []
    });
    setActiveTab('basic');
    setActiveMenu('tours');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleCloneTour = async (tour: Tour) => {
    if (currentUserProfile?.role === 'supplier' && tenantData) {
      const quota = await checkQuota(tenantData, 'tours', tours.length);
      if (!quota.allowed) {
        alert(`Tour Quota Exceeded! You have ${tours.length} tours but your ${tenantData.plan || 'Starter'} plan only allows ${quota.maxLimit === 999999 ? 'Unlimited' : quota.maxLimit}. Please upgrade your plan in the Billing & Plans section.`);
        return;
      }
    }

    if (!confirm(`Clone "${tour.title}"?`)) return;
    try {
      const { id, createdAt, updatedAt, ...clonedData } = tour;
      const newTitle = `${clonedData.title} (Copy)`;
      const newSlug = `${clonedData.slug}-copy-${Math.floor(Math.random() * 1000)}`;
      
      await addDoc(collection(db, 'tours'), {
        ...clonedData,
        title: newTitle,
        slug: newSlug,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      alert("Tour cloned successfully!");
    } catch (error) {
      console.error("Error cloning tour", error);
      alert("Failed to clone tour.");
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm("Are you sure you want to delete this tour?")) {
      await deleteDoc(doc(db, 'tours', id));
    }
  };

  const handleImportTours = async (importedTours: Partial<Tour>[]): Promise<number> => {
    if (!importedTours || importedTours.length === 0) return 0;

    if (currentUserProfile?.role === 'supplier' && tenantData) {
      const quota = await checkQuota(tenantData, 'tours', tours.length + importedTours.length);
      if (!quota.allowed) {
        alert(`Tour Quota Exceeded! Importing ${importedTours.length} tour(s) would exceed your ${tenantData.plan || 'Starter'} plan limit of ${quota.maxLimit === 999999 ? 'Unlimited' : quota.maxLimit}. Current tours: ${tours.length}.`);
        return 0;
      }
    }

    const activeTenantId = getActiveTenantId() || (currentUserProfile as any)?.tenantId || '';
    let count = 0;

    const sanitizeForFirestore = (obj: any): any => {
      if (obj === undefined) return null;
      if (obj === null || typeof obj !== 'object') return obj;
      if (obj.toDate || obj._methodName) return obj;
      if (obj instanceof Date) return obj;
      if (Array.isArray(obj)) {
        return obj.map(sanitizeForFirestore).filter(v => v !== undefined && v !== null);
      }
      const result: Record<string, any> = {};
      for (const [key, value] of Object.entries(obj)) {
        if (value !== undefined) {
          const sanitized = sanitizeForFirestore(value);
          if (sanitized !== undefined) {
            result[key] = sanitized;
          }
        }
      }
      return result;
    };

    for (const rawTour of importedTours) {
      if (!rawTour || !rawTour.title || typeof rawTour.title !== 'string') continue;

      const { id, createdAt, updatedAt, tenantId: oldTenantId, ...cleanTour } = rawTour as any;

      const baseTitle = cleanTour.title.trim();
      const baseSlug = cleanTour.slug ? String(cleanTour.slug).trim() : baseTitle.toLowerCase().replace(/[^a-z0-9]+/g, '-');
      const randomSuffix = Math.floor(1000 + Math.random() * 9000);
      const uniqueSlug = `${baseSlug}-${randomSuffix}`;

      const rawDiscount = (cleanTour.discountPrice !== undefined && cleanTour.discountPrice !== null && cleanTour.discountPrice !== '')
        ? Number(cleanTour.discountPrice)
        : 0;

      const tourDataToSave = sanitizeForFirestore({
        ...cleanTour,
        title: baseTitle,
        slug: uniqueSlug,
        description: cleanTour.description || '',
        regularPrice: Number(cleanTour.regularPrice) || 0,
        discountPrice: rawDiscount,
        duration: cleanTour.duration || 'Full Day',
        bookingFlowStyle: cleanTour.bookingFlowStyle === 'package_modal' ? 'package_modal' : 'classic',
        status: cleanTour.status || 'published',
        featuredImage: cleanTour.featuredImage || (cleanTour.gallery && cleanTour.gallery[0]) || '',
        gallery: Array.isArray(cleanTour.gallery) ? cleanTour.gallery : [],
        highlights: Array.isArray(cleanTour.highlights) ? cleanTour.highlights : [],
        inclusions: Array.isArray(cleanTour.inclusions) ? cleanTour.inclusions : [],
        exclusions: Array.isArray(cleanTour.exclusions) ? cleanTour.exclusions : [],
        packages: Array.isArray(cleanTour.packages) ? cleanTour.packages : [],
        itinerary: Array.isArray(cleanTour.itinerary) ? cleanTour.itinerary : [],
        categoryId: cleanTour.categoryId || '',
        locationId: cleanTour.locationId || '',
        tourTypeId: cleanTour.tourTypeId || '',
        supplierId: currentUserProfile?.role === 'supplier' ? currentUserProfile.uid : (cleanTour.supplierId || ''),
        supplierName: currentUserProfile?.role === 'supplier' ? currentUserProfile.displayName : (cleanTour.supplierName || ''),
        tenantId: activeTenantId,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      });

      try {
        await addDoc(collection(db, 'tours'), tourDataToSave);
        count++;
      } catch (error) {
        console.error("Error importing tour:", error);
        handleFirestoreError(error, OperationType.WRITE, 'tours');
      }
    }

    return count;
  };

  // Helper for adding/removing items in arrays
  const addArrayItem = (field: keyof Tour, defaultValue: any) => {
    const current = Array.isArray(formData[field]) ? (formData[field] as any[]) : [];
    const newList = [...current, defaultValue];
    setFormData({ ...formData, [field]: newList });
    
    // Automatically expand the new item
    if (field === 'packages') {
      setExpandedPackages(prev => [...prev, current.length]);
    } else if (field === 'itinerary') {
      setExpandedItinerary(prev => [...prev, current.length]);
    }
  };

  const updateArrayItem = (field: keyof Tour, index: number, value: any) => {
    const current = Array.isArray(formData[field]) ? [...(formData[field] as any[])] : [];
    current[index] = value;
    setFormData({ ...formData, [field]: current });
  };

  const removeArrayItem = (field: keyof Tour, index: number) => {
    const current = Array.isArray(formData[field]) ? [...(formData[field] as any[])] : [];
    current.splice(index, 1);
    setFormData({ ...formData, [field]: current });

    // Update expanded states
    if (field === 'packages') {
      setExpandedPackages(prev => prev.filter(i => i !== index).map(i => i > index ? i - 1 : i));
    } else if (field === 'itinerary') {
      setExpandedItinerary(prev => prev.filter(i => i !== index).map(i => i > index ? i - 1 : i));
    }
  };

  const handleItineraryImageUpload = async (index: number, e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploading(true);
    try {
      const url = await uploadImage(file);
      setFormData(prev => {
        const newItinerary = [...(prev.itinerary || [])];
        newItinerary[index] = { ...newItinerary[index], image: url };
        return { ...prev, itinerary: newItinerary };
      });
    } catch (error) {
      alert("Image upload failed");
    } finally {
      setIsUploading(false);
    }
  };

  // File Upload to Imgbb (Multi-file Support)
  const handleFileUpload = async (e: ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (!files || files.length === 0) return;

    setIsUploading(true);
    try {
      const uploadPromises = Array.from(files).map(file => uploadImage(file as File));
      const urls = await Promise.all(uploadPromises);
      setFormData(prev => ({ ...prev, gallery: [...(prev.gallery || []), ...urls] }));
    } catch (error) {
      alert("Upload failed. Make sure your IMGBB API key is correct.");
    } finally {
      setIsUploading(false);
      e.target.value = '';
    }
  };

  const tabs: { id: Tab; label: string; icon: any }[] = [
    { id: 'basic', label: 'Basic Info', icon: Layout },
    { id: 'content', label: 'Highlights', icon: ImageIcon },
    { id: 'inclusions', label: 'Incl/Excl', icon: CheckCircle },
    { id: 'pricing', label: 'Pricing & Pkgs', icon: DollarSign },
    { id: 'itinerary', label: 'Itinerary', icon: MapIcon },
    ...(formData.tourDurationType === 'multi_day' ? [
      { id: 'accommodations' as Tab, label: 'Hotel & Accommodations', icon: Hotel },
      { id: 'guides' as Tab, label: 'Guide Options', icon: UserCheck },
    ] : []),
    { id: 'addOns', label: 'Add-ons', icon: PlusCircle },
    { id: 'info', label: 'Important Info', icon: ShieldAlert },
    { id: 'faq', label: 'Policies & FAQ', icon: Info },
    { id: 'seo', label: 'SEO Settings', icon: Globe },
  ];

  const seedDummyData = async () => {
    // Get the first supplier to assign dummy tours to if exists
    const firstSupplier = users.find(u => u.role === 'supplier');
    const supplierId = firstSupplier?.uid || '';
    const supplierName = firstSupplier ? (firstSupplier.companyName || firstSupplier.displayName) : '';

    const dummyTours: Partial<Tour>[] = [
      {
        title: "Ultimate Bali Adventure: Jungle & Beaches",
        slug: "ultimate-bali-adventure",
        supplierId,
        supplierName,
        status: 'published',
        description: "Experience the best of Bali in this 7-day comprehensive tour. From the lush jungles of Ubud to the pristine beaches of Uluwatu, this tour covers the island's most iconic spots. You'll visit ancient temples, witness traditional kecak dances, and enjoy world-class surf breaks. Our expert local guides will ensure you get an authentic experience away from the crowds.",
        highlights: ["Sunrise hike at Mount Batur", "Ubud Monkey Forest visit", "Tegalalang Rice Terrace tour", "Surfing lessons in Canggu"],
        inclusions: ["6 nights accommodation", "Daily breakfast", "Private transport"],
        exclusions: ["International flights", "Travel insurance", "Personal expenses"],
        itinerary: [
          { day: 1, title: "Arrival in Denpasar", description: "Pick up from airport and check-in at your hotel in Seminyak." },
          { day: 2, title: "Cultural Ubud", description: "Visit the Monkey Forest and Tegalalang Rice Terraces." }
        ],
        importantInfo: "Bring comfortable walking shoes and swimwear.",
        languages: ["English", "Indonesian"],
        location: "Ubud & Seminyak",
        locationMapUrl: "https://www.google.com/maps/embed?pb=!1m18!1m12!1m3!1d1010372!2d114.475!3d-8.45!2m3!1f0!2f0!3f0!3m2!1i1024!2i768!4f13.1!3m3!1m2!1s0x2dd141d3e8101539%3A0x740dfc3444053b6!2sBali!5e0!3m2!1sen!2sid!4v1713480000000!5m2!1sen!2sid",
        duration: "7 Days",
        gallery: ["https://picsum.photos/seed/bali-jungle/1200/800", "https://picsum.photos/seed/bali-beach/1200/800", "https://picsum.photos/seed/bali-temple/1200/800"],
        regularPrice: 1200,
        discountPrice: 999,
        packages: [
          {
            name: "Standard Package",
            inclusions: ["Airport Transfer", "Breakfast"],
            exclusions: ["Lunch", "Dinner"],
            tiers: [{ minParticipants: 1, maxParticipants: 10, adultPrice: 999, childPrice: 799 }]
          }
        ],
        faqs: [{ question: "Is it difficult?", answer: "Moderate fitness required." }]
      },
      {
        title: "Nusa Penida Island Escape",
        slug: "nusa-penida-escape",
        supplierId,
        supplierName,
        status: 'published',
        description: "Rugged Nusa islands adventure.",
        highlights: ["Broken Beach", "Angel Billabong"],
        itinerary: [{ day: 1, title: "Arrival", description: "Boat to Nusa." }],
        location: "Nusa Penida",
        duration: "3 Days",
        gallery: ["https://picsum.photos/seed/nusa1/1200/800"],
        regularPrice: 450,
        packages: [
          {
            name: "Standard",
            inclusions: ["Boat Transfer"],
            exclusions: ["Dinner"],
            tiers: [{ minParticipants: 1, maxParticipants: 10, adultPrice: 450, childPrice: 350 }]
          }
        ]
      }
    ];

    try {
      const activeTenantId = getActiveTenantId() || '';
      for (const tour of dummyTours) {
        await addDoc(collection(db, 'tours'), {
          ...tour,
          tenantId: activeTenantId,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp()
        });
      }
      
      // Seed urgency points if none exist
      if (urgencyPoints.length === 0) {
        const defaultUrgency = [
          { title: "Free Cancellation", description: "Up to 24 hours in advance", icon: "CheckCircle", tenantId: activeTenantId },
          { title: "Instant Confirmation", description: "Receive your voucher immediately", icon: "Clock", tenantId: activeTenantId },
          { title: "No Hidden Fees", description: "All taxes and service fees included", icon: "Calendar", tenantId: activeTenantId }
        ];
        defaultUrgency.forEach(p => addDoc(collection(db, 'urgencyPoints'), p));
      }

      // Seed a sample page if none exist
      const pagesSnap = await getDocs(collection(db, 'pages'));
      if (pagesSnap.empty) {
        await addDoc(collection(db, 'pages'), {
          title: "Terms and Conditions",
          slug: "terms-and-conditions",
          content: "Welcome to Bali Adventours. By booking with us, you agree to...",
          updatedAt: serverTimestamp()
        });
      }
      
      alert("Dummy tours, urgency points, and pages seeded successfully!");
    } catch (error) {
       console.error("Error seeding", error);
       alert("Failed to seed. Make sure you are an admin.");
    }
  };


  return (
    <div className={cn("admin-panel flex bg-[#F8FAFC] relative", !isCentralPortal && "min-h-screen")}>
      {/* Mobile Sidebar Backdrop Overlay */}
      {!isCentralPortal && isSidebarOpen && (
        <div 
          onClick={() => setIsSidebarOpen(false)}
          className="md:hidden fixed inset-0 bg-black/30 z-45 transition-opacity backdrop-blur-sm"
        />
      )}

      {/* Sidebar */}
      {!isCentralPortal && (() => {
        const workspaceName = siteSettings?.siteName || tenant?.companyName || 'Tripbone';
        const workspaceLogo = siteSettings?.logoURL || tenant?.logo;
        const workspaceInitials = workspaceName
          .split(/\s+/)
          .filter(Boolean)
          .slice(0, 2)
          .map((w: string) => w[0]?.toUpperCase() || '')
          .join('') || 'TB';
        const roleLabel =
          currentUserProfile?.role === 'admin' ? 'Administrator' :
          currentUserProfile?.role === 'staff' ? 'Staff Console' :
          currentUserProfile?.role === 'supplier' ? 'Supplier Portal' :
          currentUserProfile?.role === 'agent' ? 'Agent Portal' :
          currentUserProfile?.role === 'superadmin' ? 'Superadmin' : 'Workspace';

        return (
        <aside 
        className={cn(
          "fixed inset-y-0 left-0 z-50 bg-slate-50/95 backdrop-blur-sm border-r border-slate-200/80 transition-all duration-300",
          isSidebarOpen ? "w-64 translate-x-0" : "w-20 -translate-x-full md:translate-x-0"
        )}
      >
        <div className="flex flex-col h-full">
          <div className="h-14 px-4 border-b border-slate-200/70 flex items-center gap-3 shrink-0">
            {workspaceLogo ? (
              <div className="h-8 w-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center overflow-hidden shrink-0">
                <img src={workspaceLogo} alt={workspaceName} className="h-full w-full object-contain p-0.5" />
              </div>
            ) : (
              <div className="bg-slate-900 h-8 w-8 rounded-lg flex items-center justify-center shrink-0 shadow-2xs">
                <span className="text-white font-semibold text-xs tracking-tight">{workspaceInitials}</span>
              </div>
            )}
            {isSidebarOpen && (
              <div className="min-w-0 flex-1">
                <p className="font-semibold text-slate-900 tracking-tight text-[13.5px] leading-tight truncate">
                  {workspaceName}
                </p>
                <p className="text-[11px] font-medium text-slate-500 leading-tight truncate mt-0.5">
                  {roleLabel}
                </p>
              </div>
            )}
          </div>

          <nav className="flex-1 px-3 py-3 space-y-0.5 overflow-y-auto scrollbar-hide">
            {menuItems.map((item) => {
              const isActive = activeMenu === item.id;
              const isChildActive = item.children?.some(c => {
                if (item.id === 'website-builder-group' && (activeMenu === 'website-builder' || activeMenu.startsWith('wb-'))) return true;
                if (item.id === 'settings-group' && (activeMenu === 'general-settings' || activeMenu === 'payment-settings' || activeMenu === 'communication' || activeMenu === 'backup' || activeMenu === 'domain' || activeMenu === 'custom-domain' || activeMenu === 'company-info' || activeMenu === 'seo')) return true;
                if (item.id === 'booking-group' && (activeMenu === 'bookings' || activeMenu === 'schedule' || activeMenu === 'reports' || activeMenu === 'import-bookings')) return true;
                if (item.id === 'tours-group' && (activeMenu === 'all-tours' || activeMenu === 'tours' || activeMenu === 'categories' || activeMenu === 'locations' || activeMenu === 'labels' || activeMenu === 'addons' || activeMenu === 'transports' || activeMenu === 'urgency-points')) return true;
                if (item.id === 'car-rental-group' && (activeMenu === 'car-rental-bookings' || activeMenu === 'car-fleet' || activeMenu === 'car-rental-automations' || activeMenu === 'car-rental-settings')) return true;
                if (item.id === 'operations-group' && (activeMenu === 'waivers' || activeMenu === 'channel-manager' || activeMenu === 'invoices' || activeMenu === 'ai-hub' || activeMenu === 'inquiries' || activeMenu === 'guides' || activeMenu === 'rfid-checkin')) return true;
                if (item.id === 'analytics-group' && (activeMenu === 'analytics' || activeMenu === 'analytics-overview' || activeMenu === 'conversion-funnel' || activeMenu === 'google-analytics' || activeMenu === 'analytics-integration')) return true;
                if (item.id === 'marketing-group' && (activeMenu === 'coupons' || activeMenu === 'popups-manager')) return true;
                if (item.id === 'blog-group' && activeMenu === 'blog') return true;
                if (item.id === 'pages-group' && activeMenu === 'pages') return true;
                if (item.id === 'finance-group' && activeMenu === 'payouts') return true;
                if (item.id === 'users-group' && (activeMenu === 'users' || activeMenu === 'access-roles' || activeMenu.startsWith('users-'))) return true;
                return activeMenu === c.id;
              });
              const isExpanded = expandedMenu === item.id;

              return (
                <div key={item.id} className="space-y-0.5">
                  <button
                    onClick={() => {
                        setSelectedPartner(null);
                        if (item.children) {
                            if (!isSidebarOpen) {
                                setIsSidebarOpen(true);
                                setExpandedMenu(item.id);
                            } else {
                                setExpandedMenu(isExpanded ? null : item.id);
                            }
                        } else {
                            setActiveMenu(item.id as MenuId);
                            setExpandedMenu(null);
                        }
                        if (item.id === 'tours') setActiveTab('basic');
                    }}
                    className={cn(
                      "w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-all group cursor-pointer",
                      !isSidebarOpen && "justify-center px-2",
                      isActive || isChildActive
                        ? "bg-white text-slate-950 font-semibold shadow-2xs ring-1 ring-slate-200/80" 
                        : "text-slate-600 font-medium hover:bg-slate-200/50 hover:text-slate-950"
                    )}
                  >
                    <item.icon className={cn("h-4 w-4 shrink-0", isActive || isChildActive ? "text-slate-900" : "text-slate-400 group-hover:text-slate-700")} />
                    {isSidebarOpen && <span className="text-[13px] tracking-tight truncate">{item.label}</span>}
                    {isSidebarOpen && item.children && (
                        <ChevronDown className={cn("ml-auto h-3.5 w-3.5 text-slate-400 transition-transform", isExpanded && "rotate-180 text-slate-700")} />
                    )}
                  </button>
                  {isSidebarOpen && isExpanded && item.children && (
                    <div className="ml-4 pl-3 border-l border-slate-200/90 space-y-0.5 py-1">
                      {item.children.map((child) => {
                        const isChildHighlighted = 
                          activeMenu === child.id || 
                          (activeMenu === 'custom-domain' && (child.id === 'custom-domain' || child.id === 'domain')) ||
                          (activeMenu === 'general-settings' && settingsActiveTab === child.id) ||
                          (activeMenu === 'website-builder' && (
                            (child.id === 'wb-site-settings' && websiteBuilderTab === 'siteSettings') ||
                            (child.id === 'wb-blocks' && websiteBuilderTab === 'blocks') ||
                            (child.id === 'wb-tours' && websiteBuilderTab === 'tours') ||
                            (child.id === 'wb-menus' && websiteBuilderTab === 'menus') ||
                            (child.id === 'wb-pages' && websiteBuilderTab === 'pages') ||
                            ((child.id === 'wb-themes' || child.id === 'wb-presets') && websiteBuilderTab === 'designPresets') ||
                            (child.id === 'wb-joytime' && websiteBuilderTab === 'joytimeStudio') ||
                            (child.id === 'wb-android-builder' && websiteBuilderTab === 'androidApp') ||
                            (child.id === 'wb-footer-embed' && websiteBuilderTab === 'footerEmbed')
                          )) ||
                          (activeMenu === 'coupons' && child.id === 'coupons') ||
                          (activeMenu === 'popups-manager' && child.id === 'popups-manager') ||
                          (activeMenu === 'blog' && child.id === 'blog') ||
                          (activeMenu === 'pages' && child.id === 'pages') ||
                          (activeMenu === 'payouts' && child.id === 'payouts') ||
                          (activeMenu === 'users' && child.id === 'users') ||
                          (activeMenu === 'access-roles' && child.id === 'access-roles');

                        return (
                          <button
                            key={child.id}
                            onClick={() => {
                              setSelectedPartner(null);
                              if (child.id === 'wb-site-settings') {
                                  setActiveMenu('website-builder');
                                  setWebsiteBuilderTab('siteSettings');
                              } else if (child.id === 'wb-blocks') {
                                  setActiveMenu('website-builder');
                                  setWebsiteBuilderTab('blocks');
                              } else if (child.id === 'wb-tours') {
                                  setActiveMenu('website-builder');
                                  setWebsiteBuilderTab('tours');
                              } else if (child.id === 'wb-menus') {
                                  setActiveMenu('website-builder');
                                  setWebsiteBuilderTab('menus');
                              } else if (child.id === 'wb-pages') {
                                  setActiveMenu('website-builder');
                                  setWebsiteBuilderTab('pages');
                              } else if (child.id === 'wb-themes' || child.id === 'wb-presets') {
                                  setActiveMenu('website-builder');
                                  setWebsiteBuilderTab('designPresets');
                              } else if (child.id === 'wb-joytime') {
                                  setActiveMenu('website-builder');
                                  setWebsiteBuilderTab('joytimeStudio');
                              } else if (child.id === 'wb-android-builder') {
                                  setActiveMenu('website-builder');
                                  setWebsiteBuilderTab('androidApp');
                              } else if (child.id === 'wb-footer-embed') {
                                  setActiveMenu('website-builder');
                                  setWebsiteBuilderTab('footerEmbed');
                              } else if (child.id === 'company-info' || child.id === 'seo') {
                                  setActiveMenu('general-settings');
                                  setSettingsActiveTab(child.id);
                              } else if (child.id === 'custom-domain' || child.id === 'domain') {
                                  setActiveMenu('custom-domain');
                              } else if (child.id === 'add-manual-booking') {
                                  setActiveMenu('bookings');
                                  setIsManualBookingModalOpen(true);
                              } else if (child.id === 'tours') {
                                  resetForm();
                                  setActiveMenu('tours');
                              } else if (child.id === 'add-blog-trigger') {
                                  setActiveMenu('blog');
                                  setAutoOpenBlogModal(true);
                              } else if (child.id === 'add-page-trigger') {
                                  setActiveMenu('pages');
                              } else if (child.id === 'landing-page-generator') {
                                  setActiveMenu('pages');
                              } else if (child.id === 'add-user-trigger') {
                                  setActiveMenu('users');
                                  setAutoOpenCreateUser(true);
                              } else if (child.id === 'blog-categories') {
                                  setActiveMenu('blog');
                              } else if (child.id === 'guide-pdf') {
                                  navigate('/panduan');
                              } else if (child.id === 'docs-system') {
                                  navigate('/docs');
                              } else {
                                  setActiveMenu(child.id as MenuId);
                              }
                            }}
                            className={cn(
                              "w-full text-left px-2.5 py-1.5 text-[12.5px] rounded-md transition-colors flex items-center justify-between cursor-pointer",
                              isChildHighlighted
                                ? "text-slate-950 font-semibold bg-slate-200/70"
                                : "text-slate-500 font-medium hover:text-slate-900 hover:bg-slate-200/40"
                            )}
                          >
                            <span className="truncate">{child.label}</span>
                            {(child as any).count && (
                              <span className="bg-slate-900 text-white text-[10px] px-1.5 py-0.5 rounded-md font-semibold tabular-nums">
                                {(child as any).count}
                              </span>
                            )}
                          </button>
                        );
                      })}
                    </div>
                  )}
                </div>
              );
            })}

            {/* Workspace Utilities Section */}
            <div className="pt-4 mt-4 border-t border-slate-200/70 space-y-0.5">
              {isSidebarOpen && (
                <div className="px-3 pb-1.5">
                  <p className="text-[11px] font-medium text-slate-400">Workspace</p>
                </div>
              )}
              
              {[
                { id: 'billing', label: 'Billing & Plans', icon: CreditCard },
                { id: 'backup', label: 'Disaster Recovery', icon: Database },
                { id: 'tickets', label: 'Support & Tickets', icon: LifeBuoy },
                { id: 'slides-trigger', label: 'AI Builder Slides', icon: FileText },
                { id: 'developer-hub', label: 'Developer Hub', icon: Terminal },
                { id: 'user-settings', label: 'Account Settings', icon: User },
                { id: 'logout-trigger', label: 'Sign Out', icon: LogOut }
              ].map((item) => {
                const isActive = activeMenu === item.id;
                const isBilling = item.id === 'billing';
                const hasOverdueSubs = isBilling && overdueSubscriptionInvoices.length > 0;

                return (
                  <button
                    key={item.id}
                    onClick={() => {
                      if (item.id === 'logout-trigger') {
                        handleLogout();
                      } else if (item.id === 'slides-trigger') {
                        window.open('/slides', '_blank');
                      } else {
                        setSelectedPartner(null);
                        setActiveMenu(item.id as MenuId);
                        setExpandedMenu(null);
                      }
                    }}
                    className={cn(
                      "w-full flex items-center gap-2.5 px-3 py-2 rounded-lg transition-all group text-left cursor-pointer",
                      !isSidebarOpen && "justify-center px-2",
                      isActive
                        ? "bg-white text-slate-950 font-semibold shadow-2xs ring-1 ring-slate-200/80" 
                        : item.id === 'logout-trigger'
                        ? "text-slate-500 font-medium hover:bg-rose-50 hover:text-rose-700"
                        : "text-slate-600 font-medium hover:bg-slate-200/50 hover:text-slate-950"
                    )}
                  >
                    <item.icon className={cn("h-4 w-4 shrink-0", isActive ? "text-slate-900" : item.id === 'logout-trigger' ? "text-slate-400 group-hover:text-rose-600" : hasOverdueSubs ? "text-rose-600" : "text-slate-400 group-hover:text-slate-700")} />
                    {isSidebarOpen && <span className="text-[13px] tracking-tight truncate">{item.label}</span>}
                    {isSidebarOpen && hasOverdueSubs && (
                      <span className="ml-auto px-1.5 py-0.5 text-[10px] font-semibold rounded bg-rose-100 text-rose-700 border border-rose-200">
                        Past due
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </nav>

          <button 
            onClick={() => setIsSidebarOpen(!isSidebarOpen)}
            aria-label={isSidebarOpen ? "Collapse sidebar navigation" : "Expand sidebar navigation"}
            className="h-11 border-t border-slate-200/70 text-slate-400 hover:text-slate-900 hover:bg-slate-100/70 transition-colors flex items-center justify-center cursor-pointer shrink-0"
          >
            {isSidebarOpen ? <ChevronRight className="h-4 w-4 rotate-180" /> : <ChevronRight className="h-4 w-4" />}
          </button>
        </div>
      </aside>
        );
      })()}

      {/* Main Content */}
      <main className={cn(
        "flex-1 min-w-0 overflow-x-hidden",
        !isCentralPortal && "transition-all duration-300 min-h-screen pt-12 md:pt-0 pb-16 md:pb-0",
        !isCentralPortal && (isSidebarOpen ? "md:pl-64" : "md:pl-20")
      )}>
        {/* Dynamic Header */}
        {!isCentralPortal && (() => {
          const displayName = currentUserProfile?.displayName || auth.currentUser?.displayName || auth.currentUser?.email || 'Admin';
          const userInitials = displayName
            .split(/[\s@]+/)
            .filter(Boolean)
            .slice(0, 2)
            .map((part: string) => part[0]?.toUpperCase() || '')
            .join('') || 'A';

          return (
          <header className="sticky top-0 z-30 h-14 bg-white/90 backdrop-blur-md border-b border-slate-200/80 px-4 md:px-7 flex items-center justify-between gap-4">
           <div className="flex items-center gap-3 min-w-0">
              {/* Hamburger Toggle on Mobile */}
              <button 
                onClick={() => setIsSidebarOpen(!isSidebarOpen)}
                aria-label="Toggle mobile menu"
                className="md:hidden p-1.5 -ml-1.5 rounded-lg text-slate-500 hover:text-slate-900 hover:bg-slate-100 transition-colors focus-visible:outline-2 focus-visible:outline-slate-900"
              >
                <Icons.Menu className="h-5 w-5" />
              </button>
              <h2 className="text-[15px] font-semibold tracking-tight text-slate-900 truncate">
                {activeMenuItemLabel}
              </h2>
           </div>
           <div className="flex items-center gap-2 md:gap-3 shrink-0">
              {/* Unified Notification Center */}
              <div className="relative">
                <button
                  onClick={() => setIsNotificationsOpen(!isNotificationsOpen)}
                  aria-label="Open notifications"
                  className="relative h-8 w-8 rounded-lg border border-slate-200/90 hover:bg-slate-50 text-slate-600 hover:text-slate-900 transition-colors bg-white flex items-center justify-center cursor-pointer"
                  title="Notifications"
                >
                  <Icons.Bell className="h-4 w-4" />
                  {inAppNotifications.some(n => !n.read) && (
                    <span className="absolute -top-1 -right-1 bg-rose-600 text-white text-[9px] font-semibold h-4 min-w-4 px-1 rounded-full flex items-center justify-center ring-2 ring-white tabular-nums">
                      {inAppNotifications.filter(n => !n.read).length}
                    </span>
                  )}
                </button>

                {/* Notifications Panel Dropdown */}
                {isNotificationsOpen && (
                  <>
                    <div className="fixed inset-0 z-40" onClick={() => setIsNotificationsOpen(false)} />
                    <div className="absolute right-0 mt-2.5 w-80 md:w-96 bg-white rounded-xl border border-slate-200/90 shadow-lg z-50 p-4 overflow-hidden max-h-[450px] flex flex-col">
                      <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                        <div className="flex items-center gap-2">
                          <Icons.Bell className="h-4 w-4 text-slate-500" />
                          <h4 className="text-xs font-semibold text-slate-900">Notifications</h4>
                        </div>
                        <div className="flex gap-3">
                          {inAppNotifications.length > 0 && (
                            <button 
                              onClick={() => setInAppNotifications(prev => prev.map(n => ({ ...n, read: true })))}
                              className="text-[11px] font-medium text-slate-600 hover:text-slate-900 cursor-pointer"
                            >
                              Mark all read
                            </button>
                          )}
                          <button 
                            onClick={() => setInAppNotifications([])}
                            className="text-[11px] font-medium text-slate-400 hover:text-rose-600 cursor-pointer"
                          >
                            Clear
                          </button>
                        </div>
                      </div>

                      {/* Permission status prompt inside center */}
                      {!notificationPermissionGranted && (
                        <div className="mt-3 p-3 bg-slate-50 border border-slate-200/80 rounded-lg text-left">
                          <p className="text-xs text-slate-700 font-medium mb-2">Enable desktop alerts for new reservations and inquiries.</p>
                          <button
                            onClick={requestNotificationPermission}
                            className="w-full bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium py-1.5 rounded-lg transition-colors cursor-pointer"
                          >
                            Enable desktop notifications
                          </button>
                        </div>
                      )}

                      {/* Notification list */}
                      <div className="mt-3 overflow-y-auto space-y-2 max-h-[260px] flex-1 pr-0.5">
                        {inAppNotifications.length === 0 ? (
                          <div className="py-8 text-center text-slate-400">
                            <Icons.Inbox className="h-7 w-7 mx-auto stroke-1 text-slate-300 mb-2" />
                            <p className="text-xs font-medium text-slate-600">All caught up</p>
                            <p className="text-[11px] text-slate-400 mt-0.5">Real-time booking and inquiry alerts will appear here.</p>
                          </div>
                        ) : (
                          inAppNotifications.map(notification => (
                            <div 
                              key={notification.id}
                              className={cn(
                                "p-3 rounded-lg border text-left transition-colors cursor-pointer",
                                notification.read ? "bg-slate-50/50 border-slate-100 hover:bg-slate-50" : "bg-white border-slate-200 hover:border-slate-300"
                              )}
                              onClick={() => {
                                setInAppNotifications(prev => prev.map(n => n.id === notification.id ? { ...n, read: true } : n));
                                setActiveMenu(notification.url.includes('inquiries') ? 'inquiries' : 'bookings');
                                setIsNotificationsOpen(false);
                              }}
                            >
                              <div className="flex items-start justify-between gap-2">
                                <h5 className="text-xs font-semibold text-slate-900 leading-snug">{notification.title}</h5>
                                {!notification.read && <span className="h-2 w-2 rounded-full bg-slate-900 shrink-0 mt-1" />}
                              </div>
                              <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{notification.body}</p>
                              <span className="text-[10px] text-slate-400 font-medium mt-1.5 block tabular-nums">
                                {new Date(notification.createdAt).toLocaleTimeString()}
                              </span>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  </>
                )}
              </div>

              <button
                onClick={handleLogout}
                className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-slate-600 hover:text-slate-900 hover:bg-slate-100 text-xs font-medium transition-colors cursor-pointer"
                title="Sign out"
              >
                <LogOut className="h-3.5 w-3.5" />
                <span className="hidden sm:inline">Sign out</span>
              </button>
              <div
                className="h-8 w-8 rounded-full bg-slate-900 text-white flex items-center justify-center ring-1 ring-slate-200 overflow-hidden shrink-0 text-[11px] font-semibold select-none"
                title={displayName}
              >
                {auth.currentUser?.photoURL ? (
                  <img src={auth.currentUser.photoURL} alt={displayName} className="h-full w-full object-cover" />
                ) : (
                  <span>{userInitials}</span>
                )}
              </div>
           </div>
        </header>
          );
        })()}

        <div className={isCentralPortal ? "p-0" : "p-4 md:p-7"}>
          {/* Overdue Subscription Alert Banner */}
          {!isCentralPortal && overdueSubscriptionInvoices.length > 0 && activeMenu !== 'billing' && (
            <div className="mb-5 bg-rose-50 border border-rose-200/90 text-rose-950 p-4 rounded-xl flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex items-start md:items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-rose-100 text-rose-700 flex items-center justify-center shrink-0">
                  <Icons.AlertCircle className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-[11px] font-semibold bg-rose-600 text-white px-2 py-0.5 rounded">Past due</span>
                    <h4 className="text-sm font-semibold text-rose-950 tracking-tight">
                      Workspace invoice #{overdueSubscriptionInvoices[0].no || overdueSubscriptionInvoices[0].id} is overdue
                    </h4>
                  </div>
                  <p className="text-xs text-rose-800/90 mt-1 leading-relaxed">
                    Amount due: <strong className="font-semibold text-rose-950 tabular-nums">{overdueSubscriptionInvoices[0].amount}</strong> (Due {overdueSubscriptionInvoices[0].dueDate}). 
                    Settle this invoice to maintain continuous reservations, automated messaging, and payment gateways.
                  </p>
                </div>
              </div>
              <button
                onClick={() => setActiveMenu('billing')}
                className="px-4 py-2 bg-rose-700 hover:bg-rose-800 text-white font-medium text-xs rounded-lg transition-colors shrink-0 cursor-pointer flex items-center justify-center gap-1.5"
              >
                <Icons.CreditCard className="w-3.5 h-3.5" />
                <span>Pay invoice</span>
              </button>
            </div>
          )}

          {/* Fundamental Onboarding Notification Banner */}
          {!isCentralPortal && (
            <div className="mb-6">
              <FundamentalOnboardingBanner
                setActiveMenu={setActiveMenu}
                setSettingsActiveTab={setSettingsActiveTab}
                setWebsiteBuilderTab={setWebsiteBuilderTab}
              />
            </div>
          )}

          {/* Dashboard View */}
          {activeMenu === 'dashboard' && (
            <AdminDashboardOverview
              currentUserProfile={currentUserProfile}
              bookings={bookings}
              tours={tours}
              users={users}
              inquiries={inquiries}
              isInstallable={isInstallable}
              installApp={handleInstallApp}
              setActiveMenu={setActiveMenu}
              setTourSupplierFilter={setTourSupplierFilter}
              handleSeedDummyData={seedDummyData}
            />
          )}

          {/* Tour List View */}
          {activeMenu === 'all-tours' && (
            <div className="space-y-6">
              {tourSupplierFilter && (
                <div className="bg-orange-50 border border-orange-100 p-4 rounded-xl flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <div className="h-8 w-8 bg-orange-100 rounded-full flex items-center justify-center text-primary">
                      <Icons.Users className="h-4 w-4" />
                    </div>
                    <div>
                      <p className="text-xs font-black text-orange-800 uppercase tracking-widest">Supplier Filter Active</p>
                      <p className="text-sm font-bold text-primary">{users.find(u => u.uid === tourSupplierFilter)?.displayName || 'Unknown Supplier'}</p>
                    </div>
                  </div>
                  <button 
                    onClick={() => setTourSupplierFilter(null)}
                    className="px-4 py-2 bg-white text-primary rounded-lg text-[10px] font-black uppercase tracking-widest hover:bg-primary hover:text-white transition-all shadow-sm"
                  >
                    Clear Filter
                  </button>
                </div>
              )}
              <TourListing 
                tours={tourSupplierFilter ? tours.filter(t => t.supplierId === tourSupplierFilter) : tours}
                categories={categories}
                handleEdit={handleEdit}
                handleDelete={handleDelete}
                handleCloneTour={handleCloneTour}
                handleImportTours={handleImportTours}
                resetForm={resetForm}
                setActiveMenu={setActiveMenu}
                currentUserProfile={currentUserProfile}
              />
            </div>
          )}

          {/* Analytics & Conversion Hub */}
          {(activeMenu === 'analytics' || activeMenu === 'analytics-overview') && (
            <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
              <AnalyticsManager initialTab="traffic" bookings={bookings} />
            </div>
          )}
          {activeMenu === 'conversion-funnel' && (
            <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
              <AnalyticsManager initialTab="funnel" bookings={bookings} />
            </div>
          )}
          {(activeMenu === 'google-analytics' || activeMenu === 'analytics-integration') && (
            <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
              <AnalyticsManager initialTab="ga4" bookings={bookings} />
            </div>
          )}
          {['categories', 'tour-types', 'locations', 'labels'].includes(activeMenu) && (
            <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
               <MetaManager 
                 type={activeMenu as 'categories' | 'tour-types' | 'locations' | 'labels'}
                 items={
                   activeMenu === 'categories' ? categories : 
                   activeMenu === 'tour-types' ? tourTypes : 
                   activeMenu === 'labels' ? labels :
                   locations
                 }
                 openMediaGallery={openMediaGallery}
               />
            </div>
          )}
          {activeMenu === 'addons' && (
             <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
                <AddOnManager items={globalAddOns} />
             </div>
          )}
          {activeMenu === 'transports' && (
             <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
                <TransportOptionManager items={globalTransports} />
             </div>
          )}
          {activeMenu === 'bookings' && (
            <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
              <BookingManagementPanel
                setGlobalSelectedBooking={setGlobalSelectedBooking}
                setOriginalBooking={setOriginalBooking}
                setIsBookingDetailOpen={setIsBookingDetailOpen}
                setAssignBooking={setAssignBooking}
                setIsAssignOpen={setIsAssignOpen}
                handlePrintManifest={handlePrintManifest}
                updateBookingStatus={updateBookingStatus}
                handleDeleteBooking={handleDeleteBooking}
                allGuides={allGuides}
                currentUserProfile={currentUserProfile}
                bookings={bookings}
                tours={tours}
              />
            </div>
          )}
          {activeMenu === 'import-bookings' && (
            <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
              <ImportBooking 
                onSuccess={() => setActiveMenu('bookings')}
                commSettings={commSettings}
              />
            </div>
          )}
          {activeMenu === 'channel-manager' && (
            <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
              <ChannelManager allTours={tours} />
            </div>
          )}
          {activeMenu === 'inquiries' && (
            <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
              <InquiryManager
                inquiries={inquiries}
                onOpenProposalFromLead={(inq) => {
                  setLeadForProposal(inq);
                  setActiveMenu('ai-hub');
                }}
              />
            </div>
          )}
          {activeMenu === 'tickets' && (
            <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
              <TicketManager />
            </div>
          )}
          {activeMenu === 'billing' && (
            <BillingView 
              tenantData={tenantData} 
              setTenantData={setTenantData}
              tours={tours}
              bookings={bookings}
              tenantInvoices={tenantInvoices}
              currentUser={auth.currentUser}
            />
          )}
          {(activeMenu === 'custom-domain' || activeMenu === 'domain') && (
            <CustomDomainSettings tenantData={tenantData} setTenantData={setTenantData} />
          )}
          {activeMenu === 'developer-hub' && (
            <DeveloperHub tenantId={getActiveTenantId() || ""} />
          )}
          {activeMenu === 'user-settings' && currentUserProfile && (
            <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
              <CompanyProfile
                userData={currentUserProfile}
                currentUserUid={currentUserProfile.uid}
                onPartnerUpdated={setSelectedPartner}
              />
            </div>
          )}
          {activeMenu === 'live-inventory' && (
            <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
               <LiveInventoryManager tours={tours} />
            </div>
          )}
          {activeMenu === 'guides' && (
            <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
              <GuideManager currentUserProfile={currentUserProfile} />
            </div>
          )}
          {activeMenu === 'schedule' && (
            <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
              <BookingManagementPanel
                setGlobalSelectedBooking={setGlobalSelectedBooking}
                setOriginalBooking={setOriginalBooking}
                setIsBookingDetailOpen={setIsBookingDetailOpen}
                setAssignBooking={setAssignBooking}
                setIsAssignOpen={setIsAssignOpen}
                handlePrintManifest={handlePrintManifest}
                updateBookingStatus={updateBookingStatus}
                handleDeleteBooking={handleDeleteBooking}
                allGuides={allGuides}
                currentUserProfile={currentUserProfile}
                bookings={bookings}
                initialView="calendar"
                tours={tours}
              />
            </div>
          )}
          {activeMenu === 'reports' && (
            <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
               <BookingReports currentUserProfile={currentUserProfile} />
            </div>
          )}
          {activeMenu === 'payouts' && (
            <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
               <PayoutManager currentUserProfile={currentUserProfile} />
            </div>
          )}
          {activeMenu === 'coupons' && (
             <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
                <CouponManager items={coupons} />
             </div>
          )}
          {activeMenu === 'pages' && (
             <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
                <LandingPageGenerator openMediaGallery={openMediaGallery} allTours={tours} />
             </div>
          )}
          {activeMenu === 'blog' && (
            <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
               <BlogManager 
                 commSettings={commSettings}
                 openMediaGallery={openMediaGallery}
                 autoOpenModal={autoOpenBlogModal}
                 onHandledAutoOpenModal={() => setAutoOpenBlogModal(false)}
               />
            </div>
          )}
          {activeMenu === 'ai-hub' && (
            <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
               <ProposalGenerator 
                 tenantId={tenant?.id} 
                 initialLead={leadForProposal}
                 onClearInitialLead={() => setLeadForProposal(null)}
               />
            </div>
          )}
          {(['users', 'users-admins', 'users-suppliers', 'users-agents', 'users-customers'] as MenuId[]).includes(activeMenu) && (
            <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
               <UserManager 
                 users={users} 
                 setUsers={setUsers} 
                 onDeleteUser={handleDeleteUser} 
                 allTours={tours}
                 resetForm={resetForm}
                 setFormData={setFormData}
                 formData={formData}
                 setActiveMenu={setActiveMenu}
                 initialOpenCreate={autoOpenCreateUser}
                 onHandledOpenCreate={() => setAutoOpenCreateUser(false)}
                 roleFilter={
                   activeMenu === 'users-admins' ? 'admin' :
                   activeMenu === 'users-suppliers' ? 'supplier' :
                   activeMenu === 'users-agents' ? 'agent' :
                   activeMenu === 'users-customers' ? 'customer' :
                   undefined
                 }
               />
            </div>
          )}
          {activeMenu === 'access-roles' && (
            <AccessRolesManager currentUserProfile={currentUserProfile} setActiveMenu={setActiveMenu} />
          )}
          {activeMenu === 'urgency-points' && (
             <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
                <UrgencyPointManager items={urgencyPoints} />
             </div>
          )}
          {activeMenu === 'reviews' && (
            <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
              <ReviewManager tours={tours} />
            </div>
          )}
          {activeMenu === 'communication' && (
            <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
              <CommunicationManager initialTab={settingsActiveTab === 'whatsapp' ? 'whatsapp' : (settingsActiveTab === 'ai' || settingsActiveTab === 'gemini') ? 'gemini' : 'email'} />
            </div>
          )}
          {activeMenu === 'payment-settings' && (
             <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
                <PaymentManager />
             </div>
          )}
          {activeMenu === 'company-profile' && currentUserProfile && (
             <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
                <CompanyProfile userData={currentUserProfile} />
             </div>
          )}
          {activeMenu === 'website-builder' && (
             <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
                <WebsiteBuilder initialTab={websiteBuilderTab} key={websiteBuilderTab} />
             </div>
          )}
          {activeMenu === 'general-settings' && (
             <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
                <GeneralSettings activeTab={settingsActiveTab as any} />
             </div>
          )}
          {activeMenu === 'backup' && (
             <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
                <BackupManager />
             </div>
          )}
          {activeMenu === 'popups-manager' && (
             <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
                <PopupManager />
             </div>
          )}
          {activeMenu === 'timeslots' && (
             <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
                <BookingTimeManager />
             </div>
          )}
          {/* Add/Edit Tour View */}
          {activeMenu === 'tours' && (
            <TourEditorForm
              activeTab={activeTab}
              setActiveTab={setActiveTab}
              tabs={tabs}
              editingId={editingId}
              setEditingId={setEditingId}
              formData={formData}
              setFormData={setFormData}
              handleSubmit={handleSubmit}
              resetForm={resetForm}
              setShowAiModal={setShowAiModal}
              setAiGenMode={setAiGenMode}
              setActiveMenu={setActiveMenu}
              setSelectedCopySourceTourId={setSelectedCopySourceTourId}
              setShowCopyModal={setShowCopyModal}
              tours={tours}
              categories={categories}
              tourTypes={tourTypes}
              locations={locations}
              labels={labels}
              globalAddOns={globalAddOns}
              globalTransports={globalTransports}
              allGuides={allGuides}
              users={users}
              urgencyPoints={urgencyPoints}
              isUploading={isUploading}
              setIsUploading={setIsUploading}
              languagesText={languagesText}
              setLanguagesText={setLanguagesText}
              currentUserProfile={currentUserProfile}
              loadingStates={loadingStates}
              highlightsText={highlightsText}
              setHighlightsText={setHighlightsText}
              inclusionsText={inclusionsText}
              setInclusionsText={setInclusionsText}
              exclusionsText={exclusionsText}
              setExclusionsText={setExclusionsText}
              expandedPackages={expandedPackages}
              setExpandedPackages={setExpandedPackages}
              expandedItinerary={expandedItinerary}
              setExpandedItinerary={setExpandedItinerary}
              handleFileUpload={handleFileUpload}
              handleItineraryImageUpload={handleItineraryImageUpload}
              handleOpenGallery={openMediaGallery}
              openMediaGallery={openMediaGallery}
            />
          )}
      {(activeMenu === 'suppliers' || activeMenu === 'agents') && (
        <PartnerDetailView
          selectedPartner={selectedPartner}
          setSelectedPartner={setSelectedPartner}
          activeMenu={activeMenu}
          tours={tours}
          bookings={bookings}
          users={users}
          handleDeleteUser={handleDeleteUser}
          resetForm={resetForm}
          setFormData={setFormData}
          formData={formData}
          setActiveMenu={setActiveMenu}
          setTourSupplierFilter={setTourSupplierFilter}
        />
      )}

      {/* Invoice Generator & Billing */}
      {activeMenu === 'invoices' && (
        <InvoiceManager />
      )}

      {/* Digital Liability Waivers & Safety Kiosk */}
      {activeMenu === 'waivers' && (
        <WaiverManager />
      )}

      {/* RFID & NFC Hardware Turnstile Check-in Desk */}
      {activeMenu === 'rfid-checkin' && (
        <RFIDCheckInDesk />
      )}

      {/* Car Rental Unified Header & Tab Navigation */}
      {['car-fleet', 'car-rental', 'car-rental-bookings', 'car-rental-automations', 'car-rental-settings'].includes(activeMenu) && (
        <div className="bg-white rounded-xl p-1.5 border border-slate-200/80 shadow-2xs inline-flex flex-wrap items-center gap-1 mb-5">
          <button
            type="button"
            onClick={() => setActiveMenu('car-fleet')}
            className={cn(
              "flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer",
              (activeMenu === 'car-fleet' || activeMenu === 'car-rental')
                ? "bg-slate-900 text-white shadow-2xs"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            )}
          >
            <Car className="w-3.5 h-3.5" />
            <span>Fleet</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveMenu('car-rental-bookings')}
            className={cn(
              "flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer",
              activeMenu === 'car-rental-bookings'
                ? "bg-slate-900 text-white shadow-2xs"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            )}
          >
            <CalendarIcon className="w-3.5 h-3.5" />
            <span>Rental Bookings</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveMenu('car-rental-automations')}
            className={cn(
              "flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer",
              activeMenu === 'car-rental-automations'
                ? "bg-slate-900 text-white shadow-2xs"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            )}
          >
            <Zap className="w-3.5 h-3.5" />
            <span>Automations</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveMenu('car-rental-settings')}
            className={cn(
              "flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-medium transition-colors cursor-pointer",
              activeMenu === 'car-rental-settings'
                ? "bg-slate-900 text-white shadow-2xs"
                : "text-slate-600 hover:text-slate-900 hover:bg-slate-100"
            )}
          >
            <Settings className="w-3.5 h-3.5" />
            <span>Settings & Zones</span>
          </button>
        </div>
      )}

      {/* Car Rental Booking Management */}
      {activeMenu === 'car-rental-bookings' && (
        <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
          <CarRentalBookingManager allGuides={allGuides} />
        </div>
      )}

      {/* Car Rental Fleet & Pricing Management */}
      {(activeMenu === 'car-fleet' || activeMenu === 'car-rental') && (
        <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
          <FleetManager openMediaGallery={openMediaGallery} />
        </div>
      )}

      {/* Car Rental Customer Booking Automations */}
      {activeMenu === 'car-rental-automations' && (
        <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
          <RentalAutomations />
        </div>
      )}

      {/* Car Rental Module Activation & Settings */}
      {activeMenu === 'car-rental-settings' && (
        <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
          <RentalModuleSettings />
        </div>
      )}

      {/* Modular Plugins & Integrations Manager (Tourtify Model) */}
      {activeMenu === 'plugins' && (
        <div className="space-y-8 motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-4">
          <PluginManager
            onNavigate={(targetMenu, tabId) => {
              setActiveMenu(targetMenu as any);
              if (tabId) {
                setSettingsActiveTab(tabId);
              }
              const parentMap: Record<string, string> = {
                'bookings': 'booking-group',
                'schedule': 'booking-group',
                'reports': 'booking-group',
                'all-tours': 'tours-group',
                'tours': 'tours-group',
                'car-fleet': 'car-rental-group',
                'car-rental-bookings': 'car-rental-group',
                'car-rental-settings': 'car-rental-group',
                'waivers': 'operations-group',
                'rfid-checkin': 'operations-group',
                'invoices': 'operations-group',
                'inquiries': 'operations-group',
                'payment-settings': 'settings-group',
                'communication': 'settings-group',
                'seo': 'settings-group',
                'custom-domain': 'settings-group',
                'google-analytics': 'analytics-group',
                'analytics': 'analytics-group',
                'coupons': 'marketing-group',
                'wb-blocks': 'website-builder-group',
                'wb-themes': 'website-builder-group',
                'wb-presets': 'website-builder-group',
                'wb-android-builder': 'website-builder-group'
              };
              if (parentMap[targetMenu]) {
                setExpandedMenu(parentMap[targetMenu]);
              }
            }}
          />
        </div>
      )}

      {/* Other Views Placeholders */}
        {['payments'].includes(activeMenu) && (
           <div className="h-[70vh] flex flex-col items-center justify-center bg-white rounded-[10px] border border-gray-100 border-dashed motion-safe:animate-in motion-safe:fade-in">
              <div className="h-20 w-20 bg-orange-50 rounded-full flex items-center justify-center mb-6">
                {menuItems.find(m => m.id === activeMenu)?.icon && (
                  (() => {
                    const Icon = menuItems.find(m => m.id === activeMenu)?.icon;
                    return <Icon className="h-10 w-10 text-primary" />;
                  })()
                )}
              </div>
              <h3 className="text-2xl font-black tracking-tight text-gray-900 mb-2">
                {activeMenuItemLabel} Module
              </h3>
              <p className="text-gray-400 font-medium">This professional suite is currently being optimized for your workflow.</p>
           </div>
        )}

        </div>
      </main>

      {/* Global Booking Modals */}
      <AnimatePresence>
        <AssignGuideModal
          isOpen={isAssignOpen}
          onClose={() => setIsAssignOpen(false)}
          booking={assignBooking}
          allGuides={allGuides}
          bookings={bookings}
          loading={loadingStates.assigningGuide}
          onAssign={handleAssignToGuide}
        />
      </AnimatePresence>
      <BookingDetailModal 
        isOpen={isBookingDetailOpen}
        onClose={() => { setIsBookingDetailOpen(false); setIsEditingTrip(false); }}
        booking={globalSelectedBooking}
        setBooking={setGlobalSelectedBooking}
        isEditingTrip={isEditingTrip}
        setIsEditingTrip={setIsEditingTrip}
        tours={tours}
        newNote={newNote}
        setNewNote={setNewNote}
        handleAddInternalNote={handleAddInternalNote}
        handleSaveBookingChange={handleSaveBookingChange}
        handlePrintManifest={handlePrintManifest}
        handleDeleteBooking={handleDeleteBooking}
        sendBookingEmail={sendBookingEmail}
        formatPrice={formatPrice}
        userRole={currentUserProfile?.role}
        loadingStates={loadingStates}
        updateBookingStatus={updateBookingStatus}
        onAssignGuide={(b) => { setAssignBooking(b); setIsAssignOpen(true); }}
      />

      {/* Global Manual Booking Creation Modal */}
      <CreateManualBookingModal
        isOpen={isManualBookingModalOpen}
        onClose={() => setIsManualBookingModalOpen(false)}
        tours={tours}
        allGuides={allGuides}
        currentUserProfile={currentUserProfile}
      />

      <AnimatePresence>
        <AdminAiModal
          isOpen={showAiModal}
          onClose={() => setShowAiModal(false)}
          isEditing={!!editingId}
          aiPrompt={aiPrompt}
          setAiPrompt={setAiPrompt}
          aiGenMode={aiGenMode}
          setAiGenMode={setAiGenMode}
          isAiBuilding={isAiBuilding}
          onGenerate={handleAiGenerate}
        />
        {showCopyModal && (
          <div className="fixed inset-0 z-[100] flex items-center justify-center p-4">
            <motion.div
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setShowCopyModal(false)}
              className="absolute inset-0 bg-black/60 backdrop-blur-sm"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="relative w-full max-w-xl bg-white rounded-xl border border-slate-200 overflow-hidden shadow-2xl z-10"
            >
              <div className="px-6 py-5 border-b border-slate-200/80 bg-slate-50/50">
                <div className="flex items-center gap-3.5">
                  <div className="w-10 h-10 bg-slate-900 text-white rounded-lg flex items-center justify-center shrink-0">
                    <Copy className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold text-slate-900 tracking-tight">Fast Copy Elements</h3>
                    <p className="text-slate-500 text-xs mt-0.5">Copy selected components from another existing tour into this draft.</p>
                  </div>
                </div>
              </div>

              <div className="p-6 space-y-5">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700 block">Select Source Tour</label>
                  <select
                    value={selectedCopySourceTourId}
                    onChange={(e) => setSelectedCopySourceTourId(e.target.value)}
                    className="w-full h-10 rounded-lg border border-slate-200 px-3 focus:border-slate-400 focus:outline-none bg-white transition-colors font-medium text-xs text-slate-900 cursor-pointer"
                  >
                    <option value="">-- Choose an Existing Tour to Copy From --</option>
                    {tours
                      .filter(t => t.id !== editingId)
                      .map(t => (
                        <option key={t.id} value={t.id}>{t.title}</option>
                      ))
                    }
                  </select>
                </div>

                <div className="space-y-2.5">
                  <label className="text-xs font-medium text-slate-700 block">Select Elements to Copy</label>
                  <div className="grid grid-cols-2 gap-2.5">
                    <label className={cn(
                      "flex items-center gap-2.5 p-3 border rounded-lg cursor-pointer select-none transition-colors",
                      copyPackages ? "bg-slate-900/5 border-slate-900 text-slate-900" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                    )}>
                      <input 
                        type="checkbox" 
                        checked={copyPackages} 
                        onChange={() => setCopyPackages(!copyPackages)}
                        className="rounded accent-slate-900"
                      />
                      <span className="text-xs font-medium">Packages & Pricing</span>
                    </label>

                    <label className={cn(
                      "flex items-center gap-2.5 p-3 border rounded-lg cursor-pointer select-none transition-colors",
                      copyInclusions ? "bg-slate-900/5 border-slate-900 text-slate-900" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                    )}>
                      <input 
                        type="checkbox" 
                        checked={copyInclusions} 
                        onChange={() => setCopyInclusions(!copyInclusions)}
                        className="rounded accent-slate-900"
                      />
                      <span className="text-xs font-medium">Inclusions & Exclusions</span>
                    </label>

                    <label className={cn(
                      "flex items-center gap-2.5 p-3 border rounded-lg cursor-pointer select-none transition-colors",
                      copyFaqs ? "bg-slate-900/5 border-slate-900 text-slate-900" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                    )}>
                      <input 
                        type="checkbox" 
                        checked={copyFaqs} 
                        onChange={() => setCopyFaqs(!copyFaqs)}
                        className="rounded accent-slate-900"
                      />
                      <span className="text-xs font-medium">FAQs & Policies</span>
                    </label>

                    <label className={cn(
                      "flex items-center gap-2.5 p-3 border rounded-lg cursor-pointer select-none transition-colors",
                      copyImportantInfo ? "bg-slate-900/5 border-slate-900 text-slate-900" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                    )}>
                      <input 
                        type="checkbox" 
                        checked={copyImportantInfo} 
                        onChange={() => setCopyImportantInfo(!copyImportantInfo)}
                        className="rounded accent-slate-900"
                      />
                      <span className="text-xs font-medium">Important Info / Terms</span>
                    </label>

                    <label className={cn(
                      "flex items-center gap-2.5 p-3 border rounded-lg cursor-pointer select-none transition-colors",
                      copyHighlights ? "bg-slate-900/5 border-slate-900 text-slate-900" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                    )}>
                      <input 
                        type="checkbox" 
                        checked={copyHighlights} 
                        onChange={() => setCopyHighlights(!copyHighlights)}
                        className="rounded accent-slate-900"
                      />
                      <span className="text-xs font-medium">Highlights</span>
                    </label>

                    <label className={cn(
                      "flex items-center gap-2.5 p-3 border rounded-lg cursor-pointer select-none transition-colors",
                      copyItinerary ? "bg-slate-900/5 border-slate-900 text-slate-900" : "bg-white border-slate-200 text-slate-600 hover:bg-slate-50"
                    )}>
                      <input 
                        type="checkbox" 
                        checked={copyItinerary} 
                        onChange={() => setCopyItinerary(!copyItinerary)}
                        className="rounded accent-slate-900"
                      />
                      <span className="text-xs font-medium">Itinerary</span>
                    </label>
                  </div>
                </div>

                <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
                  <button
                    type="button"
                    onClick={() => setShowCopyModal(false)}
                    className="h-9 px-4 rounded-lg border border-slate-200 bg-white font-medium text-xs text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button
                    type="button"
                    disabled={!selectedCopySourceTourId}
                    onClick={handleFastCopyContent}
                    className="h-9 px-5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium text-xs transition-colors flex items-center justify-center gap-1.5 disabled:opacity-50 cursor-pointer"
                  >
                    <Copy className="h-3.5 w-3.5" />
                    Copy selected items
                  </button>
                </div>
              </div>
            </motion.div>
          </div>
        )}

        {/* Reusable Platform Media Gallery Modal */}
        <MediaGalleryModal
          isOpen={isGalleryOpen}
          onClose={() => setIsGalleryOpen(false)}
          galleryUrls={galleryUrls}
          loadingGallery={loadingGallery}
          gallerySearch={gallerySearch}
          setGallerySearch={setGallerySearch}
          galleryFilterTab={galleryFilterTab}
          setGalleryFilterTab={setGalleryFilterTab}
          gallerySelected={gallerySelected}
          setGallerySelected={setGallerySelected}
          isMultiSelect={isMultiSelect}
          onConfirmSelection={handleConfirmPickImages}
        />
      </AnimatePresence>

      {/* Floating Image Converter Success Status Dashboard */}
      <AnimatePresence>
        {optToast && (
          <motion.div
            initial={{ opacity: 0, y: 50, scale: 0.95 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, scale: 0.95, y: 20 }}
            className="fixed bottom-6 right-6 z-[9999] bg-white border border-slate-200 p-4 rounded-xl shadow-lg max-w-sm w-full font-sans overflow-hidden flex flex-col gap-3"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="h-8 w-8 rounded-lg bg-emerald-50 border border-emerald-200/70 flex items-center justify-center text-emerald-600">
                  <CheckCircle2 className="h-4 w-4" />
                </div>
                <div>
                  <h4 className="text-xs font-semibold text-slate-900 tracking-tight">WebP Converter Active</h4>
                  <p className="text-[11px] text-emerald-600 font-medium">Successfully optimized</p>
                </div>
              </div>
              <button 
                onClick={() => setOptToast(null)}
                aria-label="Dismiss notification"
                className="text-slate-400 hover:text-slate-600 transition-colors p-0.5 cursor-pointer"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            
            <div className="bg-gray-50 rounded-lg p-2.5 flex flex-col gap-1.5 text-xs font-mono">
              <div className="flex justify-between items-center text-gray-500 text-[10px]">
                <span>Original file</span>
                <span className="truncate max-w-[120px] font-semibold" title={optToast.originalName}>{optToast.originalName}</span>
              </div>
              <div className="flex justify-between items-center text-gray-500 text-[10px]">
                <span>Format converted</span>
                <span className="font-extrabold text-primary bg-orange-50 px-1.5 py-0.5 rounded text-[9px] uppercase">webp</span>
              </div>
              <div className="h-px bg-gray-100" />
              <div className="flex justify-between items-center">
                <span className="text-gray-600 font-bold">Size saved</span>
                <span className="text-primary font-black">-{optToast.percentSaved}%</span>
              </div>
              <div className="flex justify-between items-center text-[10px]">
                <span className="text-gray-400">File footprint</span>
                <span className="text-gray-700 font-bold">
                  {optToast.originalSizeKb > 1024 ? `${(optToast.originalSizeKb/1024).toFixed(1)} MB` : `${optToast.originalSizeKb} KB`} → <span className="text-primary font-black">{optToast.optimizedSizeKb > 1024 ? `${(optToast.optimizedSizeKb/1024).toFixed(1)} MB` : `${optToast.optimizedSizeKb} KB`}</span>
                </span>
              </div>
            </div>
            
            <div className="flex items-center gap-1.5 text-[9px] font-semibold text-gray-400 select-none">
              <Check className="h-3 w-3 text-orange-500" />
              <span>Reduced raw footprint for lightning-fast loads!</span>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}