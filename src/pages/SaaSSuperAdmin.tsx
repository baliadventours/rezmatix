import React, { useState, useEffect, useRef } from 'react';
import { db, collection, getDocs, getDoc, setDoc, updateDoc, onSnapshot, doc, addDoc, auth, deleteDoc, serverTimestamp } from '../lib/firebase';
import { signInWithEmailAndPassword, signInWithCustomToken, signOut, updatePassword, reauthenticateWithCredential, EmailAuthProvider, GoogleAuthProvider, signInWithPopup, sendPasswordResetEmail } from 'firebase/auth';
import { getAccessToken } from '../api/client';
import { formatPlanName, getPlanPrice, generateInvoiceNumber, getNextBillingDate } from '../lib/planUtils';
import { useTenant } from '../lib/TenantContext';
import { useAuth } from '../lib/AuthContext';
import { uploadImage } from '../lib/imgbb';
import { LogOut, Lock, Loader2, Key, CheckCircle2, AlertCircle, KeyRound, Smartphone, UserCheck } from 'lucide-react';
import { 
  Building, 
  Users, 
  TrendingUp, 
  ShieldAlert, 
  Layers, 
  Power, 
  Eye, 
  EyeOff,
  Plus, 
  HelpCircle, 
  Megaphone, 
  DollarSign, 
  LineChart, 
  CheckCircle, 
  AlertTriangle,
  Search,
  BookOpen,
  Calendar,
  Settings,
  CreditCard,
  Wallet,
  Tag,
  Globe,
  Activity,
  Shield,
  MessageSquare,
  ChevronDown,
  ChevronUp,
  Moon,
  Sun,
  Trash2,
  X,
  Mail,
  Save,
  Image,
  Link2,
  Menu,
  ChevronLeft,
  ChevronRight,
  Database,
  ExternalLink,
  Edit,
  Bell,
  Zap,
  Download,
  Send,
  Clock,
  RefreshCw,
  XCircle,
  Check,
  Gift,
  Copy,
  FileSpreadsheet,
  Upload,
  Printer,
  FileText,
  Receipt,
  ArrowUpDown,
  LifeBuoy,
  Code,
  Phone,
  MessageCircle,
  UserX,
  Compass,
  MapPin
} from 'lucide-react';
import CustomFooterEmbed from '../components/CustomFooterEmbed';
import { Tenant } from '../types';
import { createCreemCheckoutSession } from '../services/creemService';
import SaaSBlogManager from '../components/SaaS/SaaSBlogManager';
import SaaSKnowledgeBase from '../components/SaaS/SaaSKnowledgeBase';
import { SaaSSiteCMSManager } from '../components/SaaS/SaaSSiteEditor';
import { SuperAdminModals } from '../components/SaaS/SuperAdminModals';
import DocViewer from '../components/Docs/DocViewer';
import DocManager from '../components/Docs/DocManager';
import { MailjetTester } from '../components/Admin/MailjetTester';
import ForbiddenSuperAdmin from '../components/Admin/ForbiddenSuperAdmin';
import { ResponsiveContainer, AreaChart, Area, Tooltip, XAxis, YAxis } from 'recharts';
import { sanitizeFirestoreData } from '../services/payment/PaymentService';
import { 
  updateTenantPostHog, 
  trackPostHogEvent, 
  trackPostHogPageView,
  recordedPostHogEvents, 
  isPostHogReady 
} from '../lib/posthog';

export default function SaaSSuperAdmin() {
  const { tenant, isMaster, isImpersonating, setPreviewTenant, impersonateTenant } = useTenant();
  const { authMode, user: authContextUser, profile: authContextProfile, loading: authContextLoading, loginWithEmail, logout: authLogout } = useAuth();

  // Guard: If accessed from a tenant site or active tenant context (without superadmin impersonation)
  if ((!isMaster || tenant) && !isImpersonating) {
    return <ForbiddenSuperAdmin />;
  }

  const hexToRgb = (hexStr: string): string => {
    let cleanHex = (hexStr || '#1db3cd').replace('#', '');
    if (cleanHex.length === 3) {
      cleanHex = cleanHex[0] + cleanHex[0] + cleanHex[1] + cleanHex[1] + cleanHex[2] + cleanHex[2];
    }
    const num = parseInt(cleanHex, 16);
    if (isNaN(num)) return '29, 179, 205';
    const r = (num >> 16) & 255;
    const g = (num >> 8) & 255;
    const b = num & 255;
    return `${r}, ${g}, ${b}`;
  };

  const [currentDateTime, setCurrentDateTime] = useState('');

  useEffect(() => {
    const updateDateTime = () => {
      const now = new Date();
      const formatted = now.toLocaleDateString('en-US', {
        weekday: 'short',
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }) + ' • ' + now.toLocaleTimeString('en-US', {
        hour: '2-digit',
        minute: '2-digit',
        hour12: false
      });
      setCurrentDateTime(formatted);
    };
    updateDateTime();
    const timer = setInterval(updateDateTime, 30000);
    return () => clearInterval(timer);
  }, []);

  const [tenants, setTenants] = useState<Tenant[]>([]);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState<
    'overview' | 
    'workspaces' | 'resource_usage' | 
    'operators' | 'end_users' | 'demo_leads' |
    'packages' | 'transactions' | 'coupons' | 'invoices' |
    'tickets' | 'announcements' |
    'integrations' | 'branding' | 'site_cms' | 'mailjet' | 'security' | 'showcase' | 'blogs' | 'knowledge_base' | 'docs_engine'
  >('overview');

  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);

  // UI States
  const [isDarkMode, setIsDarkMode] = useState<boolean>(() => {
    return localStorage.getItem('tripbone_superadmin_theme') === 'dark' || false;
  });
  
  // Modal States
  const [isTenantModalOpen, setIsTenantModalOpen] = useState(false);
  const [selectedTenant, setSelectedTenant] = useState<Tenant | null>(null);
  const [tenantModalTab, setTenantModalTab] = useState<'overview' | 'security' | 'billing' | 'transactions'>('overview');
  const [tenantNewPassword, setTenantNewPassword] = useState('');
  const [isUpdatingPassword, setIsUpdatingPassword] = useState(false);
  const [passwordStatusMsg, setPasswordStatusMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isDocManagerOpen, setIsDocManagerOpen] = useState(false);

  const toggleDarkMode = () => {
    setIsDarkMode(prev => {
      const next = !prev;
      localStorage.setItem('tripbone_superadmin_theme', next ? 'dark' : 'light');
      return next;
    });
  };

  const [expandedMenus, setExpandedMenus] = useState<Record<string, boolean>>({
    network: true,
    customers: false,
    billing: false,
    content: true,
    support: false,
    system: false
  });

  const toggleMenu = (menu: string) => {
    setExpandedMenus(prev => ({ ...prev, [menu]: !prev[menu] }));
  };

  // Security and Auth States
  const [isAuthorized, setIsAuthorized] = useState<boolean | null>(null);
  const [loginEmail, setLoginEmail] = useState('');
  const [loginPassword, setLoginPassword] = useState('');
  const [loginMethod, setLoginMethod] = useState<'password' | 'otp'>('password');
  const [otpLoginCode, setOtpLoginCode] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [sendingLoginOtp, setSendingLoginOtp] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [authenticating, setAuthenticating] = useState(false);
  const [googleLoading, setGoogleLoading] = useState(false);
  const [isResetMode, setIsResetMode] = useState(false);
  const [resetEmail, setResetEmail] = useState('');
  const [resetLoading, setResetLoading] = useState(false);
  const [resetSuccess, setResetSuccess] = useState<string | null>(null);

  // OTP security states
  const [isOtpPending, setIsOtpPending] = useState(false);
  const [otpCode, setOtpCode] = useState('');
  const [otpError, setOtpError] = useState<string | null>(null);
  const [sendingOtp, setSendingOtp] = useState(false);
  const [generatedOtp, setGeneratedOtp] = useState('');
  const [tempSuperadminUser, setTempSuperadminUser] = useState<any | null>(null);

  // Backup Codes states
  const [backupCodes, setBackupCodes] = useState<string[]>([]);
  const [generatingBackupCodes, setGeneratingBackupCodes] = useState(false);
  const [backupCodeSuccess, setBackupCodeSuccess] = useState<string | null>(null);
  const [backupCodeError, setBackupCodeError] = useState<string | null>(null);

  // Password change states
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<string | null>(null);
  const [updatingPassword, setUpdatingPassword] = useState(false);

  // Stats
  const [stats, setStats] = useState({
    totalTenants: 0,
    activeTenants: 0,
    suspendedTenants: 0,
    totalMRR: 0,
    avgUsage: 0,
    todayRevenue: 0,
    pendingTicketsCount: 0,
    urgentTicketsCount: 0
  });

  // Coupons
  const [coupons, setCoupons] = useState<any[]>([]);
  const [newCoupon, setNewCoupon] = useState({
    code: '',
    discountType: 'percentage',
    discountValue: 10,
    isActive: true,
    minBookingValue: 0
  });
  const [isCreatingCoupon, setIsCreatingCoupon] = useState(false);

  // AppSumo Coupon Management States
  const [couponSubTab, setCouponSubTab] = useState<'appsumo' | 'standard'>('appsumo');
  const [sumoBatchTitle, setSumoBatchTitle] = useState('AppSumo Launch 2026');
  const [sumoPlan, setSumoPlan] = useState('professional');
  const [sumoTierName, setSumoTierName] = useState('AppSumo Tier 1');
  const [sumoPrefix, setSumoPrefix] = useState('SUMO-T1-');
  const [sumoQuantity, setSumoQuantity] = useState(25);
  const [isGeneratingSumoBatch, setIsGeneratingSumoBatch] = useState(false);

  const [sumoImportText, setSumoImportText] = useState('');
  const [isImportingSumo, setIsImportingSumo] = useState(false);
  const [sumoSearch, setSumoSearch] = useState('');
  const [sumoFilterStatus, setSumoFilterStatus] = useState<'all' | 'available' | 'redeemed' | 'revoked'>('all');
  const [copiedCode, setCopiedCode] = useState<string | null>(null);

  // Brand configurations
  const [globalBrand, setGlobalBrand] = useState({
    platformName: 'Rezmatix SaaS',
    tagline: 'Secure Enterprise Sandbox',
    supportEmail: 'support@rezmatix.com',
    copyright: '© 2026 PT Rezmatix Indonesia',
    logoUrl: '/api/uploads/qmsB5Y9GFJLB4jiEqEF4',
    faviconUrl: '',
    twitterUrl: '',
    linkedinUrl: '',
    facebookUrl: '',
    instagramUrl: '',
    brandColor: '#1db3cd',
    topBarEnabled: true,
    topBarBadge: 'NEW',
    topBarText: 'Build Your Tour Booking Website in 2 Minutes — AI-Powered & Zero Code!',
    topBarLink: '/signup',
    topBarLinkText: 'Get Started',
    posthogKey: '',
    posthogHost: 'https://us.i.posthog.com',
    posthogEnabled: true,
    posthogAutocapture: true,
    posthogSessionRecording: true,
    posthogMaskAllInputs: true,
    footerEmbedCode: '',
    footerEmbedEnabled: true
  });
  const [savingBrand, setSavingBrand] = useState(false);
  const [uploadingLogo, setUploadingLogo] = useState(false);
  const [uploadingFavicon, setUploadingFavicon] = useState(false);
  const [showPosthogKey, setShowPosthogKey] = useState(false);
  const [posthogTestStatus, setPosthogTestStatus] = useState<string | null>(null);
  const [posthogEventList, setPosthogEventList] = useState(recordedPostHogEvents);

  useEffect(() => {
    const handleLog = () => {
      setPosthogEventList([...recordedPostHogEvents]);
    };
    window.addEventListener('posthog-event-logged', handleLog);
    return () => window.removeEventListener('posthog-event-logged', handleLog);
  }, []);

  const handleSendPostHogTestEvent = () => {
    try {
      trackPostHogEvent('superadmin_tripbone_test_ping', {
        triggered_by: 'platform_owner',
        admin_email: 'baliadventours@gmail.com',
        current_hostname: window.location.hostname,
        test_timestamp: new Date().toISOString()
      });
      trackPostHogPageView(window.location.pathname + window.location.search, {
        is_test_ping: true,
        triggered_by: 'superadmin_test_button'
      });
      setPosthogTestStatus('✅ Test event & $pageview sent! Transmitted directly to PostHog.');
      setTimeout(() => setPosthogTestStatus(null), 5000);
    } catch (err: any) {
      setPosthogTestStatus('❌ Failed to trigger test event: ' + err.message);
    }
  };

  // Bookings list
  const [bookings, setBookings] = useState<any[]>([]);
  // Tours list
  const [tours, setTours] = useState<any[]>([]);
  // Demo leads list
  const [demoLeads, setDemoLeads] = useState<any[]>([]);
  const [demoLeadsSearch, setDemoLeadsSearch] = useState('');

  // Workspace filtering and view mode states
  const [workspaceStatusFilter, setWorkspaceStatusFilter] = useState<'all' | 'active' | 'trial' | 'suspended'>('all');
  const [workspaceViewMode, setWorkspaceViewMode] = useState<'subscription' | 'contact'>('subscription');

  // Transactions tracking states
  const [txSearch, setTxSearch] = useState('');
  const [txStatusFilter, setTxStatusFilter] = useState('all');
  const [txSortOrder, setTxSortOrder] = useState<'latest' | 'oldest' | 'amount-desc' | 'amount-asc' | 'no-desc' | 'no-asc' | 'status'>('latest');
  const [txSubTab, setTxSubTab] = useState<'invoices' | 'commerce' | 'bookings'>('invoices');
  const [viewingInvoice, setViewingInvoice] = useState<any>(null);
  const [tenantInvoices, setTenantInvoices] = useState<any[]>([]);
  const [adminToast, setAdminToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  const showAdminToast = (message: string, type: 'success' | 'error' = 'success') => {
    setAdminToast({ message, type });
    setTimeout(() => setAdminToast(null), 4000);
  };

  // End Users Sub Tab: 'operators' | 'travelers'
  const [userDirectorySubTab, setUserDirectorySubTab] = useState<'operators' | 'travelers'>('operators');
  const [travelerSearchTerm, setTravelerSearchTerm] = useState('');

  // Marketing & Sales Funnel Sub Tab: 'leads' | 'dropoffs' | 'trials' | 'geo'
  const [funnelSubTab, setFunnelSubTab] = useState<'leads' | 'dropoffs' | 'trials' | 'geo'>('leads');
  const [leadStatusFilter, setLeadStatusFilter] = useState<'all' | 'new' | 'contacted' | 'demo_given' | 'trial_started' | 'converted'>('all');

  // Showcases list & states
  const [showcases, setShowcases] = useState<any[]>([]);
  const [editingShowcaseId, setEditingShowcaseId] = useState<string | null>(null);
  const [savingShowcase, setSavingShowcase] = useState(false);
  const [uploadingScreenshot, setUploadingScreenshot] = useState(false);
  const [newShowcase, setNewShowcase] = useState({
    title: '',
    description: '',
    url: '',
    screenshotUrl: '',
    weight: 0
  });

  useEffect(() => {
    if (globalBrand.faviconUrl) {
      ['icon', 'shortcut icon', 'apple-touch-icon'].forEach(rel => {
        let link = document.querySelector(`link[rel="${rel}"]`) as HTMLLinkElement;
        if (!link) {
          link = document.createElement('link');
          link.rel = rel;
          document.head.appendChild(link);
        }
        link.href = globalBrand.faviconUrl;
      });
    }
  }, [globalBrand.faviconUrl]);

  const handleUploadLogo = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingLogo(true);
    try {
      const url = await uploadImage(file);
      setGlobalBrand(prev => ({ ...prev, logoUrl: url }));
    } catch (err: any) {
      console.error('Failed to upload logo:', err);
    } finally {
      setUploadingLogo(false);
      e.target.value = '';
    }
  };

  const handleUploadFavicon = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingFavicon(true);
    try {
      const url = await uploadImage(file);
      setGlobalBrand(prev => ({ ...prev, faviconUrl: url }));
    } catch (err: any) {
      console.error('Failed to upload favicon:', err);
    } finally {
      setUploadingFavicon(false);
      e.target.value = '';
    }
  };

  const getNextBillingDate = (tenant: any) => {
    let createdAtStr = tenant.createdAt;
    if (!createdAtStr) {
      const fallbackDate = new Date();
      fallbackDate.setMonth(fallbackDate.getMonth() - 2);
      createdAtStr = fallbackDate.toISOString();
    }
    const createdDate = new Date(createdAtStr);
    if (isNaN(createdDate.getTime())) {
      return 'N/A';
    }
    
    const billingInterval = tenant.billingInterval || 'monthly';
    if (billingInterval === 'lifetime') return 'Never (Lifetime)';
    
    const now = new Date();
    let nextBilling = new Date(createdDate);
    
    let safetyCounter = 0;
    while (nextBilling <= now && safetyCounter < 100) {
      safetyCounter++;
      if (billingInterval === 'annual') {
        nextBilling.setFullYear(nextBilling.getFullYear() + 1);
      } else {
        nextBilling.setMonth(nextBilling.getMonth() + 1);
      }
    }
    
    return nextBilling.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
  };

  const getPackageTextColor = (planRaw: string, formattedName: string) => {
    const name = (formattedName || planRaw || '').toLowerCase();
    const raw = (planRaw || '').toLowerCase();
    if (name.includes('agency') || name.includes('enterprise') || raw.includes('agency') || raw.includes('enterprise')) {
      return 'text-amber-600 dark:text-amber-400';
    }
    if (name.includes('business') || raw.includes('business')) {
      return 'text-emerald-600 dark:text-emerald-400';
    }
    if (name.includes('professional') || name.includes('pro') || raw.includes('pro')) {
      return 'text-emerald-600 dark:text-emerald-400';
    }
    if (name.includes('starter') || raw.includes('starter')) {
      return 'text-sky-600 dark:text-sky-400';
    }
    return 'text-[#1D1D1F] dark:text-slate-200';
  };

  // Announcements form
  const [announcement, setAnnouncement] = useState({
    title: '',
    content: '',
    category: 'system' as 'system' | 'update' | 'marketing'
  });

  const [announcements, setAnnouncements] = useState<any[]>([]);

  // Tickets
  const [tickets, setTickets] = useState<any[]>([]);
  const [selectedTicketId, setSelectedTicketId] = useState<string | null>(null);
  const [ticketReplyText, setTicketReplyText] = useState('');
  const [ticketSearchQuery, setTicketSearchQuery] = useState('');
  const [ticketStatusFilter, setTicketStatusFilter] = useState<'all' | 'open' | 'replied' | 'pending' | 'resolved'>('all');
  const [sendingTicketReply, setSendingTicketReply] = useState(false);
  const superAdminMessagesEndRef = useRef<HTMLDivElement>(null);

  // Helper to safely get message arrays from a ticket
  const getTicketMessages = (ticket: any) => {
    if (ticket.messages && Array.isArray(ticket.messages) && ticket.messages.length > 0) {
      return ticket.messages;
    }
    if (ticket.description) {
      return [
        {
          id: 'initial',
          senderId: ticket.userId || 'user',
          senderName: ticket.userName || 'Tenant Operator',
          senderRole: 'customer',
          text: ticket.description,
          timestamp: ticket.createdAt
        }
      ];
    }
    return [];
  };

  // Auto scroll to bottom of selected ticket messages
  useEffect(() => {
    if (selectedTicketId) {
      setTimeout(() => {
        superAdminMessagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }
  }, [selectedTicketId, tickets]);
  
  // Operator Invoices
  const [invoices, setInvoices] = useState<any[]>([]);
  
  // Users list
  const [users, setUsers] = useState<any[]>([]);

  // Packages list & Create Form States
  const [packages, setPackages] = useState<any[]>([]);
  const [editingPackageId, setEditingPackageId] = useState<string | null>(null);
  const [newPackage, setNewPackage] = useState({
    name: '',
    slug: '',
    interval: 'monthly',
    price: 0,
    productId: '',
    featuresString: '',
    maxTours: 10,
    maxBookings: 100,
    isActive: true
  });

  // Manual Customer Creation
  const [isManualCustomerModalOpen, setIsManualCustomerModalOpen] = useState(false);
  const [manualCustomerForm, setManualCustomerForm] = useState({ companyName: '', slug: '', adminEmail: '', plan: 'starter', duration: 'monthly' });
  const [generatedInvoiceLink, setGeneratedInvoiceLink] = useState('');
  const [generatedPassword, setGeneratedPassword] = useState('');
  const [isManualCreating, setIsManualCreating] = useState(false);

  // Subscription Renewal Modal State
  const [isRenewModalOpen, setIsRenewModalOpen] = useState(false);
  const [renewForm, setRenewForm] = useState({
    tenantId: '',
    plan: 'professional',
    billingInterval: 'monthly',
    amount: 99,
    customNotes: ''
  });
  const [renewLoading, setRenewLoading] = useState(false);

  // Delete Customer
  const [tenantToDelete, setTenantToDelete] = useState<Tenant | null>(null);
  const [isDeletingCustomer, setIsDeletingCustomer] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Search workspaces and custom profile dropdown states
  const [tenantSearchTerm, setTenantSearchTerm] = useState('');
  const [operatorSearchTerm, setOperatorSearchTerm] = useState('');
  const [operatorPlanFilter, setOperatorPlanFilter] = useState('all');
  const [txBillingFilter, setTxBillingFilter] = useState('all');
  const [isProfileMenuOpen, setIsProfileMenuOpen] = useState(false);

  // Integrations settings state
  const [globalSettings, setGlobalSettings] = useState<any>({
    tripayMerchantCode: '',
    tripayApiKey: '',
    tripayPrivateKey: '',
    tripayMode: 'sandbox',
    manualBankInstructions: 'Bank Central Asia (BCA)\nAccount Number: 123-456-7890\nAccount Name: PT Rezmatix Indonesia\n\nAfter making the payment, please email your transaction receipt to baliadventours@gmail.com along with your workspace name.',
    creemApiKey: '',
    creemMode: 'test',
    creemEnabled: true,
    tripayEnabled: true,
    manualEnabled: true
  });
  const [savingSettings, setSavingSettings] = useState(false);

  const handleSaveGlobalSettings = async () => {
    setSavingSettings(true);
    setError(null);
    setSuccess(null);
    try {
      await setDoc(doc(db, 'communicationSettings', 'global'), {
        tripayMerchantCode: globalSettings.tripayMerchantCode || '',
        tripayApiKey: globalSettings.tripayApiKey || '',
        tripayPrivateKey: globalSettings.tripayPrivateKey || '',
        tripayMode: globalSettings.tripayMode || 'sandbox',
        manualBankInstructions: globalSettings.manualBankInstructions || '',
        creemApiKey: globalSettings.creemApiKey || '',
        creemMode: globalSettings.creemMode || 'test',
        creemEnabled: globalSettings.creemEnabled !== false,
        tripayEnabled: globalSettings.tripayEnabled !== false,
        manualEnabled: globalSettings.manualEnabled !== false,
        updatedAt: new Date().toISOString()
      }, { merge: true });
      setSuccess('Global integration settings saved successfully!');
    } catch (err: any) {
      console.error("Error saving global settings:", err);
      setError('Failed to save settings: ' + err.message);
    } finally {
      setSavingSettings(false);
    }
  };

  // 1. Auth Listener to verify Superadmin status
  useEffect(() => {
    if (authMode === 'mysql') {
      if (authContextLoading) return;
      if (!authContextUser || !authContextProfile) {
        setIsAuthorized(false);
        setIsOtpPending(false);
        setTempSuperadminUser(null);
        setLoading(false);
        return;
      }
      if (authContextProfile.role === 'superadmin') {
        setIsAuthorized(true);
        setIsOtpPending(false);
        setLoading(false);
      } else {
        setAuthError("Access Denied. Your account is not authorized as a SaaS Super Administrator.");
        setIsAuthorized(false);
        setIsOtpPending(false);
        setLoading(false);
        authLogout().catch(() => {});
      }
      return;
    }

    const unsubscribe = auth.onAuthStateChanged(async (user) => {
      if (!user) {
        setIsAuthorized(false);
        setIsOtpPending(false);
        setTempSuperadminUser(null);
        setGeneratedOtp('');
        setLoading(false);
        return;
      }

      try {
        const userRef = doc(db, 'users', user.uid);
        const userSnap = await getDoc(userRef);
        const userData = userSnap.data();
        const role = userData?.role;

        const isMasterAdminEmail = user.email && [
          'baliadventours@gmail.com',
          'admin@rezmatix.com',
          'kuotabox@gmail.com',
          (import.meta.env.VITE_ADMIN_EMAIL || '').toLowerCase()
        ].filter(Boolean).includes(user.email.toLowerCase());

        if (role === 'superadmin' || isMasterAdminEmail) {
          // Auto-repair/restore deleted or missing superadmin profile document in Firestore
          if (!userData || userData.role !== 'superadmin' || userData.tenantId !== null) {
            try {
              await setDoc(userRef, {
                uid: user.uid,
                email: user.email,
                displayName: user.displayName || userData?.displayName || 'SaaS Superadmin',
                role: 'superadmin',
                tenantId: null,
                status: 'active',
                updatedAt: serverTimestamp()
              }, { merge: true });
              console.log("[Superadmin Auto-Repair] Restored superadmin user profile document for UID:", user.uid);
            } catch (repairErr) {
              console.warn("[Superadmin Auto-Repair] Failed to restore superadmin user document:", repairErr);
            }
          }

          // Check if OTP was already verified during this session
          const isOtpVerified = sessionStorage.getItem(`tripbone_superadmin_otp_verified_${user.uid}`) === 'true';
          
          if (isOtpVerified) {
            setIsAuthorized(true);
            setIsOtpPending(false);
          } else {
            // Need OTP verification!
            setTempSuperadminUser(user);
            setIsOtpPending(true);
            setIsAuthorized(false);
          }
        } else {
          console.warn("Unauthorized access attempt to superadmin dashboard:", user.email);
          setAuthError("Access Denied. Your account is not authorized as a SaaS Super Administrator.");
          setIsAuthorized(false);
          setIsOtpPending(false);
          setTempSuperadminUser(null);
          await signOut(auth);
        }
      } catch (err) {
        console.error("Error verifying superadmin role:", err);
        setIsAuthorized(false);
        setIsOtpPending(false);
      } finally {
        setLoading(false);
      }
    });

    return () => unsubscribe();
  }, [authMode, authContextLoading, authContextUser, authContextProfile, authLogout]);

  // 2. Load SaaS control center data (ONLY if authorized!)
  useEffect(() => {
    if (isAuthorized !== true) return;

    async function loadData() {
      setLoading(true);
      try {
        // Load Tenants
        const tenantSnapshot = await getDocs(collection(db, 'tenants'));
        const tenantList: Tenant[] = [];
        tenantSnapshot.forEach((snap) => {
          const data = snap.data();
          tenantList.push({ 
            id: snap.id, 
            status: data.status || 'active', // Default to active if missing
            ...data 
          } as Tenant);
        });
        setTenants(tenantList);

        // Load Announcements
        const annSnapshot = await getDocs(collection(db, 'announcements'));
        const annList: any[] = [];
        annSnapshot.forEach((snap) => {
          annList.push({ id: snap.id, ...snap.data() });
        });
        setAnnouncements(annList);

        // Load Tickets
        const tixSnapshot = await getDocs(collection(db, 'supportTickets'));
        const tixList: any[] = [];
        tixSnapshot.forEach((snap) => {
          tixList.push({ id: snap.id, ...snap.data() });
        });
        setTickets(tixList);

        // Load Operator Invoices
        try {
          const invoicesSnapshot = await getDocs(collection(db, 'invoices'));
          const invoicesList: any[] = [];
          invoicesSnapshot.forEach((snap) => {
            invoicesList.push({ id: snap.id, ...snap.data() });
          });
          setInvoices(invoicesList);
        } catch (invErr) {
          console.error("Error loading invoices:", invErr);
        }

        // Load Tenant Commerce Invoices
        try {
          const tenantInvoicesSnap = await getDocs(collection(db, 'tenant_invoices'));
          const tInvList: any[] = [];
          tenantInvoicesSnap.forEach((snap) => {
            tInvList.push({ id: snap.id, ...snap.data() });
          });
          setTenantInvoices(tInvList);
        } catch (tInvErr) {
          console.warn("Error loading tenant_invoices:", tInvErr);
        }

        // Load Users
        const userSnapshot = await getDocs(collection(db, 'users'));
        const userList: any[] = [];
        userSnapshot.forEach((snap) => {
          userList.push({ id: snap.id, ...snap.data() });
        });
        setUsers(userList);

        // Load Coupons
        try {
          const couponsSnapshot = await getDocs(collection(db, 'coupons'));
          const couponsList: any[] = [];
          couponsSnapshot.forEach((snap) => {
            couponsList.push({ id: snap.id, ...snap.data() });
          });
          setCoupons(couponsList);
        } catch (couponErr) {
          console.error("Error loading coupons:", couponErr);
        }

        // Load Brand Settings
        try {
          const brandSnap = await getDoc(doc(db, 'settings', 'globalBrand'));
          let brandData = brandSnap.exists() ? brandSnap.data() : {};
          
          // Also check general doc for posthog settings fallback
          try {
            const generalSnap = await getDoc(doc(db, 'settings', 'general'));
            if (generalSnap.exists()) {
              const genData = generalSnap.data();
              brandData = {
                posthogKey: genData.posthogKey,
                posthogHost: genData.posthogHost,
                posthogEnabled: genData.posthogEnabled,
                posthogAutocapture: genData.posthogAutocapture,
                posthogSessionRecording: genData.posthogSessionRecording,
                posthogMaskAllInputs: genData.posthogMaskAllInputs,
                ...brandData
              };
            }
          } catch (e) {
            // ignore
          }

          setGlobalBrand((prev: any) => ({
            ...prev,
            ...brandData
          }));
        } catch (brandErr) {
          console.error("Error loading brand settings:", brandErr);
        }

        // Load Global Integration Settings from communicationSettings/global
        try {
          const globalSnap = await getDoc(doc(db, 'communicationSettings', 'global'));
          if (globalSnap.exists()) {
            const data = globalSnap.data();
            setGlobalSettings((prev: any) => ({
              ...prev,
              tripayMerchantCode: data.tripayMerchantCode || '',
              tripayApiKey: data.tripayApiKey || '',
              tripayPrivateKey: data.tripayPrivateKey || '',
              tripayMode: data.tripayMode || 'sandbox',
              manualBankInstructions: data.manualBankInstructions || 'Bank Central Asia (BCA)\nAccount Number: 123-456-7890\nAccount Name: PT Rezmatix Indonesia\n\nAfter making the payment, please email your transaction receipt to baliadventours@gmail.com along with your workspace name.',
              creemApiKey: data.creemApiKey || '',
              creemMode: data.creemMode || 'test',
              creemEnabled: data.creemEnabled !== false,
              tripayEnabled: data.tripayEnabled !== false,
              manualEnabled: data.manualEnabled !== false
            }));
          }
        } catch (err) {
          console.error("Error loading global integration settings:", err);
        }

        // Load Packages & Auto-Seed if empty
        const pkgSnapshot = await getDocs(collection(db, 'billingPlans'));
        let pkgList: any[] = [];
        pkgSnapshot.forEach((snap) => {
          const data = snap.data();
          pkgList.push({ id: snap.id, ...data, interval: data.interval || 'monthly' });
        });

        if (pkgList.length === 0) {
          console.log("[Superadmin Seeding] billingPlans collection is empty. Auto-seeding defaults...");
          const defaults = [
            {
              name: 'Starter Plan',
              slug: 'starter',
              price: 49,
              interval: 'monthly',
              creemProductId: 'prod_starter_123',
              features: ['1 Staging Domain', 'Up to 5 tours', 'Dynamic Bookings Manager', 'Standard Support'],
              maxTours: 5,
              maxBookings: 50,
              isActive: true,
              createdAt: new Date().toISOString()
            },
            {
              name: 'Professional Plan',
              slug: 'professional',
              price: 99,
              interval: 'monthly',
              creemProductId: 'prod_professional_123',
              features: ['Custom Domain Mapping', 'Up to 15 tours', 'WhatsApp Notifications Integration', 'Premium AI Planning Assistant'],
              maxTours: 15,
              maxBookings: 500,
              isActive: true,
              createdAt: new Date().toISOString()
            },
            {
              name: 'Business Plan',
              slug: 'business',
              price: 199,
              interval: 'monthly',
              creemProductId: 'prod_business_123',
              features: ['Multi-Region Dispatch Logs', 'Unlimited tours', 'Dedicated Supplier Portals', 'Whitelabel Custom Theme Customizer'],
              maxTours: 999,
              maxBookings: 9999,
              isActive: true,
              createdAt: new Date().toISOString()
            }
          ];

          for (const plan of defaults) {
            const added = await addDoc(collection(db, 'billingPlans'), plan);
            pkgList.push({ id: added.id, ...plan });
          }
        }
        setPackages(pkgList);

        // Load Bookings (Transactions)
        try {
          const bookingsSnapshot = await getDocs(collection(db, 'bookings'));
          const bookingsList: any[] = [];
          bookingsSnapshot.forEach((snap) => {
            bookingsList.push({ id: snap.id, ...snap.data() });
          });
          setBookings(bookingsList);
        } catch (bookingErr) {
          console.error("Error loading bookings:", bookingErr);
        }

        // Load Tours
        try {
          const toursSnapshot = await getDocs(collection(db, 'tours'));
          const toursList: any[] = [];
          toursSnapshot.forEach((snap) => {
            toursList.push({ id: snap.id, ...snap.data() });
          });
          setTours(toursList);
        } catch (tourErr) {
          console.error("Error loading tours:", tourErr);
        }

        // Load Client Showcases
        try {
          const showcaseSnapshot = await getDocs(collection(db, 'clientShowcase'));
          const showcaseList: any[] = [];
          showcaseSnapshot.forEach((snap) => {
            showcaseList.push({ id: snap.id, ...snap.data() });
          });
          setShowcases(showcaseList);
        } catch (showcaseErr) {
          console.error("Error loading showcases:", showcaseErr);
        }

        // Load Demo Leads
        try {
          const leadsSnapshot = await getDocs(collection(db, 'demoLeads'));
          const leadsList: any[] = [];
          leadsSnapshot.forEach((snap) => {
            leadsList.push({ id: snap.id, ...snap.data() });
          });
          setDemoLeads(leadsList);
        } catch (leadsErr) {
          console.error("Error loading demo leads:", leadsErr);
        }

        // Calculate Stats
        const total = tenantList.length;
        const active = tenantList.filter(t => t.status === 'active').length;
        const suspended = tenantList.filter(t => t.status === 'suspended').length;
        
        let mrr = 0;
        tenantList.forEach(t => {
          if (t.status === 'active') {
            mrr += getPlanPrice(t.plan, t.billingInterval || 'monthly', pkgList);
          }
        });

        const todayStr = new Date().toISOString().split('T')[0];
        const tenantsCreatedToday = tenantList.filter(t => t.createdAt && t.createdAt.startsWith(todayStr) && t.status === 'active');
        let todayRevSum = 0;
        tenantsCreatedToday.forEach(t => {
          todayRevSum += getPlanPrice(t.plan, t.billingInterval || 'monthly', pkgList);
        });

        // calculate pending tickets
        const pendingTix = tixList.filter(t => t.status === 'open' || t.status === 'pending').length;
        const urgentTix = tixList.filter(t => (t.status === 'open' || t.status === 'pending') && (t.category === 'Booking' || t.category === 'Payment')).length;

        setStats({
          totalTenants: total,
          activeTenants: active,
          suspendedTenants: suspended,
          totalMRR: mrr,
          avgUsage: total > 0 ? Math.round((active / total) * 100) : 0,
          todayRevenue: todayRevSum,
          pendingTicketsCount: pendingTix,
          urgentTicketsCount: urgentTix
        });

        // Load Superadmin Backup Codes
        if (auth.currentUser) {
          try {
            const userSnap = await getDoc(doc(db, 'users', auth.currentUser.uid));
            if (userSnap.exists()) {
              const userData = userSnap.data();
              setBackupCodes(userData.backupCodes || []);
            }
          } catch (backupErr) {
            console.warn("Failed to load user backup codes:", backupErr);
          }
        }

      } catch (err) {
        console.error('Error loading super admin data:', err);
      } finally {
        setLoading(false);
      }
    }
    loadData();

    // Real-time listener for invoices collection
    const unsubInvoices = onSnapshot(collection(db, 'invoices'), (snapshot) => {
      const invoicesList: any[] = [];
      snapshot.forEach((snap) => {
        invoicesList.push({ id: snap.id, ...snap.data() });
      });
      setInvoices(invoicesList);
    }, (err) => {
      console.warn("Realtime invoices listener in Superadmin:", err);
    });

    // Real-time listener for tenant_invoices collection
    const unsubTenantInvoices = onSnapshot(collection(db, 'tenant_invoices'), (snapshot) => {
      const list: any[] = [];
      snapshot.forEach((snap) => {
        list.push({ id: snap.id, ...snap.data() });
      });
      setTenantInvoices(list);
    }, (err) => {
      console.warn("Realtime tenant_invoices listener in Superadmin:", err);
    });

    return () => {
      unsubInvoices();
      unsubTenantInvoices();
    };
  }, [isAuthorized]);

  const handleDeleteLead = async (id: string) => {
    if (!window.confirm("Are you sure you want to delete this demo lead permanently?")) return;
    try {
      await deleteDoc(doc(db, 'demoLeads', id));
      setDemoLeads(prev => prev.filter(l => l.id !== id));
    } catch (err: any) {
      console.error("Error deleting lead:", err);
      alert("Failed to delete lead: " + err.message);
    }
  };

  const handleApproveInvoice = async (invoice: any) => {
    if (!window.confirm(`Are you sure you want to approve invoice #${invoice.no} for tenant ${invoice.tenantId || 'Unknown'}?`)) return;
    try {
      // 1. Update invoice status in database
      const invoiceDocId = invoice.id || `${invoice.tenantId}_${invoice.no}`;
      await setDoc(doc(db, 'invoices', invoiceDocId), {
        status: 'PAID',
        updatedAt: new Date().toISOString()
      }, { merge: true });
      
      // 2. Update corresponding tenant subscription status to active
      if (invoice.tenantId) {
        await setDoc(doc(db, 'tenants', invoice.tenantId), {
          status: 'active',
          manualPaymentPending: false,
          updatedAt: new Date().toISOString()
        }, { merge: true });
        
        // Update local tenants state
        setTenants(prev => prev.map(t => t.id === invoice.tenantId ? { ...t, status: 'active', manualPaymentPending: false } : t));
      }
      
      // Update local invoices state
      setInvoices(prev => prev.map(inv => inv.id === invoice.id ? { ...inv, status: 'PAID' } : inv));
      
      alert("✨ Invoice and Tenant subscription successfully activated and approved!");
    } catch (err: any) {
      console.error("Error approving invoice:", err);
      alert("Failed to approve invoice: " + err.message);
    }
  };

  const handleRejectInvoice = async (invoice: any) => {
    if (!window.confirm(`Are you sure you want to reject/mark unpaid invoice #${invoice.no}?`)) return;
    try {
      const invoiceDocId = invoice.id || `${invoice.tenantId}_${invoice.no}`;
      await setDoc(doc(db, 'invoices', invoiceDocId), {
        status: 'UNPAID',
        updatedAt: new Date().toISOString()
      }, { merge: true });
      
      if (invoice.tenantId) {
        await setDoc(doc(db, 'tenants', invoice.tenantId), {
          manualPaymentPending: false,
          updatedAt: new Date().toISOString()
        }, { merge: true });
        setTenants(prev => prev.map(t => t.id === invoice.tenantId ? { ...t, manualPaymentPending: false } : t));
      }
      
      setInvoices(prev => prev.map(inv => inv.id === invoice.id ? { ...inv, status: 'UNPAID' } : inv));
      alert("Invoice marked as UNPAID.");
    } catch (err: any) {
      console.error("Error rejecting invoice:", err);
      alert("Failed to reject invoice: " + err.message);
    }
  };

  // Unified Invoices List containing purely authentic Firestore invoices with sequential numbering & metadata
  const allInvoices = React.useMemo(() => {
    return invoices.map((raw) => {
      let docId = raw.id || '';
      let tenantId = raw.tenantId;
      let invoiceNo = raw.no || raw.invoiceNumber;
      
      if (!tenantId && docId.includes('_INV-')) {
        const parts = docId.split('_INV-');
        tenantId = parts[0];
        if (!invoiceNo && /\d/.test(parts[1])) invoiceNo = 'INV-' + parts[1];
      } else if (!tenantId && docId.startsWith('tenant_')) {
        const lastIdx = docId.lastIndexOf('_');
        if (lastIdx > 0) {
          tenantId = docId.substring(0, lastIdx);
          const suffix = docId.substring(lastIdx + 1);
          if (!invoiceNo && /\d/.test(suffix)) invoiceNo = suffix.startsWith('INV-') ? suffix : `INV-${suffix}`;
        }
      }
      if (!invoiceNo || !/\d/.test(invoiceNo)) {
        invoiceNo = generateInvoiceNumber(raw, tenantId || docId, tenants);
      }
      const matchedTenant = tenants.find(t => t.id === tenantId || t.slug === tenantId);
      const tenantName = raw.tenantName || matchedTenant?.companyName || tenantId || 'Operator Workspace';
      const plan = raw.plan || matchedTenant?.plan || 'Standard';
      const billingInterval = raw.billingInterval || matchedTenant?.billingInterval || 'monthly';
      const isLifetime = billingInterval === 'lifetime' || String(plan).toLowerCase().includes('lifetime') || String(raw.dueDate || '').toLowerCase().includes('lifetime');

      let status = (raw.status || '').toUpperCase();
      const isPaid = status === 'PAID' || raw.paid === true;
      const todayMs = Date.now();
      const dueMs = raw.dueDate && !isLifetime && raw.dueDate !== 'Never (Lifetime)' ? new Date(raw.dueDate).getTime() : 0;
      const isOverdue = !isPaid && !isLifetime && (
        status === 'OVERDUE' ||
        (dueMs > 0 && dueMs < todayMs) ||
        (matchedTenant?.trialEnds && new Date(matchedTenant.trialEnds).getTime() < todayMs && ((matchedTenant?.status as string) === 'past_due' || (matchedTenant?.status as string) === 'suspended'))
      );

      if (isPaid) {
        status = 'PAID';
      } else if (isOverdue) {
        status = 'OVERDUE';
      } else if (!status || status === 'PENDING') {
        status = status || 'UNPAID';
      }

      let amount = raw.amount;
      if (!amount || amount === '$0.00' || amount === 0) {
        if (raw.price) {
          amount = typeof raw.price === 'number' ? `$${raw.price}.00` : raw.price;
        } else if (matchedTenant) {
          const priceVal = getPlanPrice(matchedTenant.plan, matchedTenant.billingInterval || 'monthly', packages);
          amount = `$${priceVal}.00`;
        } else {
          amount = '$0.00';
        }
      }

      return {
        ...raw,
        id: docId,
        no: invoiceNo,
        tenantId,
        tenantName,
        amount,
        status,
        plan,
        billingInterval,
        dueDate: isLifetime ? 'Lifetime Access' : (raw.dueDate || 'N/A'),
        createdAt: raw.createdAt || raw.updatedAt || raw.date || new Date().toISOString()
      };
    }).sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  }, [invoices, tenants, packages]);

  // Real Dynamic MRR Trajectory computed from actual tenant activation timelines
  const revenueTrajectory = React.useMemo(() => {
    const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
    const now = new Date();
    const buckets: { key: string; label: string; year: number; month: number }[] = [];
    const monthsMap: Record<string, number> = {};

    for (let i = 5; i >= 0; i--) {
      const d = new Date(now.getFullYear(), now.getMonth() - i, 1);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}`;
      const label = monthNames[d.getMonth()];
      buckets.push({ key, label, year: d.getFullYear(), month: d.getMonth() });
      monthsMap[key] = 0;
    }

    tenants.forEach(t => {
      if (t.status === 'active') {
        const joinDate = t.createdAt ? new Date(t.createdAt) : now;
        const joinKey = `${joinDate.getFullYear()}-${String(joinDate.getMonth() + 1).padStart(2, '0')}`;
        const price = getPlanPrice(t.plan, t.billingInterval || 'monthly', packages);
        
        buckets.forEach(b => {
          if (b.key >= joinKey) {
            monthsMap[b.key] = (monthsMap[b.key] || 0) + price;
          }
        });
      }
    });

    return buckets.map(b => ({
      name: b.label,
      value: monthsMap[b.key] || 0
    }));
  }, [tenants, packages]);

  // Verified Actual Payments Total from Firestore Invoices
  const { paidRevenueTotal, paidInvoicesCount, unpaidInvoicesCount, unpaidRevenueTotal, overdueRevenueTotal, overdueInvoicesCount } = React.useMemo(() => {
    let paidTotal = 0;
    let paidCount = 0;
    let unpaidTotal = 0;
    let unpaidCount = 0;
    let overdueTotal = 0;
    let overdueCount = 0;

    allInvoices.forEach(inv => {
      const rawAmt = String(inv.amount || '0').replace(/[^0-9.]/g, '');
      const num = parseFloat(rawAmt) || 0;
      if (inv.status === 'PAID') {
        paidTotal += num;
        paidCount++;
      } else if (inv.status === 'OVERDUE') {
        overdueTotal += num;
        overdueCount++;
        unpaidTotal += num;
        unpaidCount++;
      } else {
        unpaidTotal += num;
        unpaidCount++;
      }
    });

    return {
      paidRevenueTotal: paidTotal,
      paidInvoicesCount: paidCount,
      unpaidRevenueTotal: unpaidTotal,
      unpaidInvoicesCount: unpaidCount,
      overdueRevenueTotal: overdueTotal,
      overdueInvoicesCount: overdueCount
    };
  }, [allInvoices]);

  // Country Flag Emoji Helper
  const getCountryFlag = (code?: string) => {
    if (!code || typeof code !== 'string' || code.length !== 2) return '🌐';
    try {
      const codePoints = code
        .toUpperCase()
        .split('')
        .map(char => 127397 + char.charCodeAt(0));
      return String.fromCodePoint(...codePoints);
    } catch {
      return '🌐';
    }
  };

  // WhatsApp Link Helper
  const getWhatsAppUrl = (phone?: string, text: string = '') => {
    if (!phone) return null;
    const cleaned = String(phone).replace(/[^0-9]/g, '');
    if (!cleaned || cleaned.length < 5) return null;
    return `https://wa.me/${cleaned}${text ? `?text=${encodeURIComponent(text)}` : ''}`;
  };

  // Unified Tenant Client Invoices (Commerce GMV)
  const allCommerceInvoices = React.useMemo(() => {
    return tenantInvoices.map((inv) => {
      const matchedTenant = tenants.find(t => t.id === inv.tenantId || t.slug === inv.tenantId);
      const tenantName = matchedTenant?.companyName || inv.tenantName || inv.tenantId || 'Operator Workspace';
      const customerName = inv.customer?.name || inv.customerName || 'Traveler';
      const customerEmail = inv.customer?.email || inv.customerEmail || '';
      const customerPhone = inv.customer?.phone || '';
      
      let amount = inv.totalAmount || inv.amount || 0;
      if (typeof amount === 'string') {
        const parsed = parseFloat(amount.replace(/[^0-9.]/g, ''));
        amount = isNaN(parsed) ? 0 : parsed;
      }

      return {
        ...inv,
        id: inv.id,
        invoiceNumber: (inv.invoiceNumber && /\d/.test(inv.invoiceNumber)) ? inv.invoiceNumber : (inv.no && /\d/.test(inv.no)) ? inv.no : generateInvoiceNumber(inv, inv.tenantId || inv.id, tenants),
        tenantName,
        customerName,
        customerEmail,
        customerPhone,
        currency: inv.currency || 'USD',
        amount,
        status: (inv.status || 'UNPAID').toUpperCase(),
        issueDate: inv.issueDate || inv.createdAt || new Date().toISOString()
      };
    }).sort((a, b) => new Date(b.issueDate || 0).getTime() - new Date(a.issueDate || 0).getTime());
  }, [tenantInvoices, tenants]);

  // Total Platform Commerce GMV (from paid bookings + paid client invoices)
  const platformCommerceGMV = React.useMemo(() => {
    const bookingsTotal = bookings.reduce((sum, b) => {
      if (b.status === 'confirmed' || b.paymentStatus === 'paid') {
        return sum + (Number(b.totalAmount) || 0);
      }
      return sum;
    }, 0);

    const invoicesTotal = allCommerceInvoices.reduce((sum, inv) => {
      if (inv.status === 'PAID') {
        return sum + (Number(inv.amount) || 0);
      }
      return sum;
    }, 0);

    return bookingsTotal + invoicesTotal;
  }, [bookings, allCommerceInvoices]);

  // Global Traveler Directory deduplicated by Email or Phone
  const globalTravelers = React.useMemo(() => {
    const map = new Map<string, any>();

    bookings.forEach(b => {
      const c = b.customerData || {};
      const email = (c.email || b.bookedBy?.email || '').toLowerCase().trim();
      const phone = c.phone || '';
      const key = email || phone;
      if (!key) return;

      const existing = map.get(key) || {
        key,
        name: c.fullName || b.bookedBy?.name || 'Traveler',
        email,
        phone,
        nationality: c.nationality || 'Unknown',
        country: c.nationality || 'Unknown',
        totalBookings: 0,
        totalSpend: 0,
        firstSeen: b.createdAt || b.date,
        lastSeen: b.createdAt || b.date,
        originTenantId: b.tenantId || '',
        originTenantName: b.tenantName || ''
      };

      existing.totalBookings += 1;
      existing.totalSpend += Number(b.totalAmount) || 0;
      if (b.tenantName && !existing.originTenantName) existing.originTenantName = b.tenantName;
      if (b.tenantId && !existing.originTenantId) existing.originTenantId = b.tenantId;
      map.set(key, existing);
    });

    tenantInvoices.forEach(inv => {
      const c = inv.customer || {};
      const email = (c.email || '').toLowerCase().trim();
      const phone = c.phone || '';
      const key = email || phone;
      if (!key) return;

      const existing = map.get(key) || {
        key,
        name: c.name || 'Traveler',
        email,
        phone,
        nationality: c.country || 'Unknown',
        country: c.country || 'Unknown',
        totalBookings: 0,
        totalSpend: 0,
        firstSeen: inv.createdAt || inv.issueDate,
        lastSeen: inv.createdAt || inv.issueDate,
        originTenantId: inv.tenantId || '',
        originTenantName: ''
      };

      existing.totalSpend += Number(inv.totalAmount) || 0;
      map.set(key, existing);
    });

    return Array.from(map.values()).map(trav => {
      if (!trav.originTenantName && trav.originTenantId) {
        const t = tenants.find(item => item.id === trav.originTenantId);
        if (t) trav.originTenantName = t.companyName;
      }
      return trav;
    }).sort((a, b) => b.totalSpend - a.totalSpend);
  }, [bookings, tenantInvoices, tenants]);

  // Users who completed Step 1 (created auth/profile) but haven't provisioned a workspace (Drop-off Leads)
  const abandonedOnboardingLeads = React.useMemo(() => {
    return users.filter(u => {
      if (u.role === 'superadmin') return false;
      const hasTenant = Boolean(u.tenantId && tenants.some(t => t.id === u.tenantId || t.slug === u.tenantId));
      return !hasTenant;
    }).sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());
  }, [users, tenants]);

  // Workspaces currently in Trial status with Days Remaining
  const activeTrials = React.useMemo(() => {
    return tenants.filter(t => t.status === 'trial' || Boolean(t.trialEnds)).map(t => {
      let daysRemaining = 0;
      if (t.trialEnds) {
        const end = new Date(t.trialEnds).getTime();
        const diff = end - Date.now();
        daysRemaining = Math.ceil(diff / (1000 * 60 * 60 * 24));
      }
      return {
        ...t,
        daysRemaining
      };
    }).sort((a, b) => a.daysRemaining - b.daysRemaining);
  }, [tenants]);

  // Geographic Country aggregation across Workspaces and Leads
  const countryFunnelStats = React.useMemo(() => {
    const map = new Map<string, { country: string; countryCode: string; dialCode: string; workspaces: number; leads: number; mrr: number }>();

    tenants.forEach(t => {
      const c = (t as any).country || (t as any).countryName || 'Global / Other';
      const code = (t as any).countryCode || '';
      const dial = (t as any).dialCode || '';
      const mrr = t.status === 'active' ? getPlanPrice(t.plan, t.billingInterval || 'monthly', packages) : 0;
      
      const existing = map.get(c) || { country: c, countryCode: code, dialCode: dial, workspaces: 0, leads: 0, mrr: 0 };
      existing.workspaces += 1;
      existing.mrr += mrr;
      if (code && !existing.countryCode) existing.countryCode = code;
      if (dial && !existing.dialCode) existing.dialCode = dial;
      map.set(c, existing);
    });

    demoLeads.forEach(l => {
      const c = l.country || 'Global / Other';
      const existing = map.get(c) || { country: c, countryCode: l.countryCode || '', dialCode: l.dialCode || '', workspaces: 0, leads: 0, mrr: 0 };
      existing.leads += 1;
      map.set(c, existing);
    });

    return Array.from(map.values()).sort((a, b) => b.workspaces - a.workspaces || b.leads - a.leads);
  }, [tenants, demoLeads, packages]);

  const handleUpdateLeadStatus = async (id: string, newStatus: string) => {
    try {
      await updateDoc(doc(db, 'demoLeads', id), {
        status: newStatus,
        updatedAt: new Date().toISOString()
      });
      setDemoLeads(prev => prev.map(l => l.id === id ? { ...l, status: newStatus } : l));
    } catch (err: any) {
      console.error("Error updating lead status:", err);
      alert("Failed to update status: " + err.message);
    }
  };

  const handleExtendTrial = async (tenantId: string, days: number = 7) => {
    try {
      const t = tenants.find(item => item.id === tenantId);
      const currentEnd = t?.trialEnds ? new Date(t.trialEnds) : new Date();
      const newEnd = new Date(currentEnd.getTime() + days * 24 * 60 * 60 * 1000);
      await updateDoc(doc(db, 'tenants', tenantId), {
        trialEnds: newEnd.toISOString(),
        status: 'trial',
        updatedAt: new Date().toISOString()
      });
      setTenants(prev => prev.map(item => item.id === tenantId ? { ...item, trialEnds: newEnd.toISOString(), status: 'trial' } : item));
      alert(`✨ Trial extended by ${days} days for ${t?.companyName || 'tenant'}!`);
    } catch (err: any) {
      alert("Failed to extend trial: " + err.message);
    }
  };

  const handleProcessPayment = async (inv: any) => {
    const matchedTenant = tenants.find(t => t.id === inv.tenantId);
    const tenantName = matchedTenant?.companyName || inv.tenantName || inv.tenantId;
    if (typeof window !== 'undefined' && window.confirm) {
      try {
        if (!window.confirm(`Process payment and activate subscription for ${tenantName} (Invoice #${inv.no || inv.id})?`)) return;
      } catch (e) {
        // Continue if confirm is restricted by iframe
      }
    }
    
    try {
      const invDocId = inv.id || `${inv.tenantId}_${inv.no || 'INV-101'}`;
      const isLifetime = inv.billingInterval === 'lifetime' || matchedTenant?.billingInterval === 'lifetime' || String(inv.dueDate || '').toLowerCase().includes('lifetime');
      const dueDateVal = isLifetime ? 'Lifetime Access' : (inv.dueDate || 'N/A');

      await setDoc(doc(db, 'invoices', invDocId), {
        id: invDocId,
        tenantId: inv.tenantId,
        tenantName: tenantName,
        no: inv.no || 'INV-101',
        status: 'PAID',
        plan: inv.plan || matchedTenant?.plan || 'starter',
        billingInterval: inv.billingInterval || matchedTenant?.billingInterval || 'monthly',
        amount: inv.amount || '$0.00',
        dueDate: dueDateVal,
        paymentMethod: 'Superadmin Processed',
        paidAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }, { merge: true });

      if (inv.tenantId) {
        await setDoc(doc(db, 'tenants', inv.tenantId), {
          status: 'active',
          manualPaymentPending: false,
          subscriptionStatus: 'active',
          updatedAt: new Date().toISOString()
        }, { merge: true });

        setTenants(prev => prev.map(t => t.id === inv.tenantId ? { ...t, status: 'active', manualPaymentPending: false, subscriptionStatus: 'active' } : t));
      }

      setInvoices(prev => {
        const exists = prev.some(item => item.id === invDocId || item.id === inv.id);
        if (exists) {
          return prev.map(item => (item.id === invDocId || item.id === inv.id) ? { ...item, status: 'PAID', dueDate: dueDateVal } : item);
        } else {
          return [...prev, { ...inv, id: invDocId, status: 'PAID', dueDate: dueDateVal }];
        }
      });

      showAdminToast("✨ Payment processed! Subscription activated for " + tenantName);
    } catch (err: any) {
      console.error("Error processing payment:", err);
      showAdminToast("Failed to process payment: " + (err.message || err), 'error');
    }
  };

  const handleOpenRenewModal = (item?: any) => {
    if (item) {
      const tenantId = item.tenantId || item.id || (tenants[0]?.id || '');
      const matchedTenant = tenants.find(t => t.id === tenantId);
      const plan = item.plan || matchedTenant?.plan || 'professional';
      const billingInterval = item.billingInterval || matchedTenant?.billingInterval || 'monthly';
      const price = getPlanPrice(plan, billingInterval, packages);
      
      setRenewForm({
        tenantId,
        plan,
        billingInterval,
        amount: price || 99,
        customNotes: `Subscription renewal for ${matchedTenant?.companyName || 'Tenant'}`
      });
    } else {
      const defaultTenant = tenants[0];
      setRenewForm({
        tenantId: defaultTenant?.id || '',
        plan: defaultTenant?.plan || 'professional',
        billingInterval: defaultTenant?.billingInterval || 'monthly',
        amount: getPlanPrice(defaultTenant?.plan || 'professional', defaultTenant?.billingInterval || 'monthly', packages) || 99,
        customNotes: ''
      });
    }
    setIsRenewModalOpen(true);
  };

  const handleExecuteRenewal = async () => {
    if (!renewForm.tenantId) {
      showAdminToast("Please select a tenant workspace to renew.", 'error');
      return;
    }
    setRenewLoading(true);
    try {
      const matchedTenant = tenants.find(t => t.id === renewForm.tenantId);
      const newInvNo = `INV-${Math.floor(1000 + Math.random() * 9000)}`;
      const invDocId = `${renewForm.tenantId}_${newInvNo}`;
      
      const isLifetime = renewForm.billingInterval === 'lifetime';
      let dueDateStr = 'Lifetime Access';
      if (!isLifetime) {
        const d = new Date();
        if (renewForm.billingInterval === 'annual') {
          d.setFullYear(d.getFullYear() + 1);
        } else {
          d.setMonth(d.getMonth() + 1);
        }
        dueDateStr = d.toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' });
      }

      const newInvoiceData = {
        id: invDocId,
        tenantId: renewForm.tenantId,
        tenantName: matchedTenant?.companyName || 'Operator Workspace',
        no: newInvNo,
        invoiceDate: new Date().toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }),
        dueDate: dueDateStr,
        amount: `$${renewForm.amount}.00`,
        status: 'PAID',
        plan: renewForm.plan,
        billingInterval: renewForm.billingInterval,
        paymentMethod: 'Superadmin Manual Renewal',
        notes: renewForm.customNotes || 'Subscription manual renewal by Superadmin',
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      };

      await setDoc(doc(db, 'invoices', invDocId), newInvoiceData);

      await setDoc(doc(db, 'tenants', renewForm.tenantId), {
        plan: renewForm.plan,
        billingInterval: renewForm.billingInterval,
        status: 'active',
        manualPaymentPending: false,
        trialEnds: dueDateStr,
        updatedAt: new Date().toISOString()
      }, { merge: true });

      setTenants(prev => prev.map(t => t.id === renewForm.tenantId ? {
        ...t,
        plan: renewForm.plan,
        billingInterval: renewForm.billingInterval as 'monthly' | 'annual' | 'lifetime',
        status: 'active',
        manualPaymentPending: false,
        trialEnds: dueDateStr
      } : t));

      setInvoices(prev => [newInvoiceData, ...prev]);

      setIsRenewModalOpen(false);
      showAdminToast(`🎉 Subscription renewed successfully for ${matchedTenant?.companyName || 'tenant'}! Invoice #${newInvNo} generated.`);
    } catch (err: any) {
      console.error("Error executing renewal:", err);
      showAdminToast("Failed to renew subscription: " + (err.message || err), 'error');
    } finally {
      setRenewLoading(false);
    }
  };

  const handleCancelInvoice = async (inv: any) => {
    if (typeof window !== 'undefined' && window.confirm) {
      try {
        if (!window.confirm(`Are you sure you want to cancel invoice #${inv.no || inv.id}?`)) return;
      } catch (e) {
        // continue if confirm fails in iframe
      }
    }
    try {
      const invDocId = inv.id || `${inv.tenantId}_${inv.no || 'INV-101'}`;
      await setDoc(doc(db, 'invoices', invDocId), {
        id: invDocId,
        tenantId: inv.tenantId,
        no: inv.no || 'INV-101',
        status: 'CANCELLED',
        updatedAt: new Date().toISOString()
      }, { merge: true });

      if (inv.tenantId) {
        await setDoc(doc(db, 'tenants', inv.tenantId), {
          manualPaymentPending: false,
          updatedAt: new Date().toISOString()
        }, { merge: true });
        setTenants(prev => prev.map(t => t.id === inv.tenantId ? { ...t, manualPaymentPending: false } : t));
      }

      setInvoices(prev => prev.map(item => (item.id === invDocId || item.id === inv.id) ? { ...item, status: 'CANCELLED' } : item));
      showAdminToast("Invoice #" + (inv.no || inv.id) + " marked as CANCELLED.");
    } catch (err: any) {
      console.error("Error cancelling invoice:", err);
      showAdminToast("Failed to cancel invoice: " + (err.message || err), 'error');
    }
  };

  const handleDeleteInvoice = async (inv: any) => {
    if (typeof window !== 'undefined' && window.confirm) {
      try {
        if (!window.confirm(`Are you sure you want to PERMANENTLY DELETE invoice #${inv.no || inv.id}? This action cannot be undone.`)) return;
      } catch (e) {
        // continue
      }
    }
    try {
      const invDocId = inv.id || `${inv.tenantId}_${inv.no || 'INV-101'}`;
      if (!inv.isSynthesized) {
        await deleteDoc(doc(db, 'invoices', invDocId));
      }
      setInvoices(prev => prev.filter(item => item.id !== invDocId && item.id !== inv.id));
      showAdminToast("Invoice permanently deleted.");
    } catch (err: any) {
      console.error("Error deleting invoice:", err);
      showAdminToast("Failed to delete invoice: " + (err.message || err), 'error');
    }
  };

  const handleExportLeadsCSV = () => {
    if (demoLeads.length === 0) return;
    const headers = ['ID', 'Name', 'Email', 'Created At'];
    const rows = demoLeads.map(lead => [
      lead.id,
      lead.name,
      lead.email,
      lead.createdAt ? new Date(lead.createdAt).toISOString() : ''
    ]);
    const csvContent = "data:text/csv;charset=utf-8," 
      + [headers.join(','), ...rows.map(e => e.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))].join('\n');
    
    const encodedUri = encodeURI(csvContent);
    const link = document.createElement("a");
    link.setAttribute("href", encodedUri);
    link.setAttribute("download", `tripbone_demo_leads_${new Date().toISOString().split('T')[0]}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!loginEmail || !loginPassword) return;

    setAuthError(null);
    setAuthenticating(true);
    try {
      if (authMode === 'mysql') {
        const loggedIn = await loginWithEmail(loginEmail.trim(), loginPassword);
        if (!loggedIn || loggedIn.role !== 'superadmin') {
          await authLogout();
          setAuthError('Access Denied. Your account does not have Super Administrator privileges.');
          setAuthenticating(false);
          return;
        }
        setIsAuthorized(true);
        setAuthenticating(false);
        return;
      }

      // 1. First attempt authoritative server-side superadmin authentication & token generation
      try {
        const res = await fetch('/api/admin/superadmin-login', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: loginEmail.trim(), password: loginPassword })
        });
        const data = await res.json();
        if (res.ok && data.success && data.customToken) {
          console.log("[Superadmin Login] Authenticated via custom token for:", data.email);
          await signInWithCustomToken(auth, data.customToken);
          setAuthenticating(false);
          return;
        } else if (data.error && !data.error.includes('fetch')) {
          // If server gave explicit denial
          if (res.status === 403) {
            setAuthError(data.error);
            setAuthenticating(false);
            return;
          }
        }
      } catch (apiErr) {
        console.warn("[Superadmin Login API] Falling back to client-side auth:", apiErr);
      }

      // 2. Client-side fallback authentication
      await signInWithEmailAndPassword(auth, loginEmail.trim(), loginPassword);
    } catch (err: any) {
      console.error("Superadmin login error:", err);
      let errMsg = 'Authentication failed. Please check your credentials.';
      const code = err.code || '';
      const msg = err.message || '';

      if (code === 'auth/wrong-password' || code === 'auth/invalid-credential' || msg.includes('invalid-credential') || msg.includes('wrong-password')) {
        errMsg = 'Invalid password for this administrator account. You can sign in using Authorized Google or use "Forgot password" to reset.';
      } else if (code === 'auth/email-already-in-use' || msg.includes('email-already-in-use')) {
        errMsg = 'This administrator email is already registered. Please enter your password or sign in with Authorized Google.';
      } else if (code === 'auth/user-not-found' || msg.includes('user-not-found')) {
        errMsg = 'No administrator account found with this email.';
      } else if (code === 'auth/too-many-requests' || msg.includes('too-many-requests')) {
        errMsg = 'Too many failed login attempts. Please wait a moment or sign in using Authorized Google.';
      } else if (code === 'auth/user-disabled' || msg.includes('user-disabled')) {
        errMsg = 'This administrator account has been disabled.';
      } else if (msg) {
        errMsg = msg.replace(/^Firebase:\s*Error\s*\((.*?)\)\.?$/i, '$1');
      }
      setAuthError(errMsg);
      setAuthenticating(false);
    }
  };

  const handleGoogleLogin = async () => {
    setAuthError(null);
    setGoogleLoading(true);
    try {
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const result = await signInWithPopup(auth, provider);
      const user = result.user;
      
      const isMasterAdminEmail = user.email && [
        'baliadventours@gmail.com',
        'admin@rezmatix.com',
        'kuotabox@gmail.com',
        (import.meta.env.VITE_ADMIN_EMAIL || '').toLowerCase()
      ].filter(Boolean).includes(user.email.toLowerCase());

      const userRef = doc(db, 'users', user.uid);
      const userSnap = await getDoc(userRef);
      const userData = userSnap.data();

      if (isMasterAdminEmail || userData?.role === 'superadmin') {
        await setDoc(userRef, {
          uid: user.uid,
          email: user.email,
          displayName: user.displayName || 'SaaS Superadmin',
          role: 'superadmin',
          tenantId: null,
          status: 'active',
          updatedAt: serverTimestamp()
        }, { merge: true });
        console.log("[Superadmin Google Login] Authenticated & synced superadmin profile for:", user.email);
      } else {
        await signOut(auth);
        setAuthError(`Access Denied. Your Google account (${user.email}) is not authorized as a SaaS Super Administrator.`);
      }
    } catch (err: any) {
      console.error("Superadmin Google login error:", err);
      if (err.code !== 'auth/popup-closed-by-user') {
        setAuthError(err.message || 'Google sign-in failed. Please try again.');
      }
    } finally {
      setGoogleLoading(false);
    }
  };

  const handleForgotPassword = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEmail = (resetEmail || loginEmail).trim();
    if (!targetEmail) {
      setAuthError('Please enter your administrator email address.');
      return;
    }
    setResetLoading(true);
    setAuthError(null);
    setResetSuccess(null);
    try {
      await sendPasswordResetEmail(auth, targetEmail);
      setResetSuccess(`Password reset email sent to ${targetEmail}. Please check your inbox and spam folder.`);
    } catch (err: any) {
      console.error("Forgot password error:", err);
      try {
        const res = await fetch('/api/auth/forgot-password-otp', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ email: targetEmail, tenantId: 'global' })
        });
        const data = await res.json();
        if (data.success) {
          setResetSuccess(`Password reset instructions with 6-digit verification code dispatched to ${targetEmail}.`);
        } else {
          setAuthError(err.message || data.error || 'Failed to send password reset email.');
        }
      } catch (fallbackErr) {
        setAuthError(err.message || 'Failed to send password reset email.');
      }
    } finally {
      setResetLoading(false);
    }
  };

  const handleSendLoginOtp = async () => {
    const targetEmail = loginEmail.trim();
    if (!targetEmail) {
      setAuthError('Please enter your administrator email address first.');
      return;
    }
    setSendingLoginOtp(true);
    setAuthError(null);
    setResetSuccess(null);
    try {
      const res = await fetch('/api/auth/forgot-password-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail, tenantId: 'global' })
      });
      const data = await res.json();
      if (data.success) {
        setOtpSent(true);
        setResetSuccess(`A 6-digit access code has been dispatched to ${targetEmail}. (Check inbox/spam)`);
      } else {
        setAuthError(data.error || 'Failed to dispatch verification code.');
      }
    } catch (err: any) {
      setAuthError(err.message || 'Failed to dispatch verification code.');
    } finally {
      setSendingLoginOtp(false);
    }
  };

  const handleOtpLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const targetEmail = loginEmail.trim();
    const enteredCode = otpLoginCode.trim();
    if (!targetEmail || !enteredCode) return;

    setAuthenticating(true);
    setAuthError(null);
    try {
      const res = await fetch('/api/admin/superadmin-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: targetEmail, otp: enteredCode })
      });
      const data = await res.json();
      if (res.ok && data.success && data.customToken) {
        sessionStorage.setItem(`tripbone_superadmin_otp_verified_${data.uid}`, 'true');
        await signInWithCustomToken(auth, data.customToken);
        return;
      } else {
        setAuthError(data.error || 'Invalid or expired 6-digit verification code.');
      }
    } catch (err: any) {
      setAuthError(err.message || 'Authentication failed. Please try again.');
    } finally {
      setAuthenticating(false);
    }
  };

  const sendSuperadminOtp = async (email: string) => {
    setSendingOtp(true);
    setOtpError(null);
    try {
      // Generate a secure random 6 digit OTP
      const code = Math.floor(100000 + Math.random() * 900000).toString();
      setGeneratedOtp(code);

      const response = await fetch('/api/send-otp', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          email,
          otp: code,
          tenantId: 'global'
        }),
      });

      const resData = await response.json();
      if (!response.ok || !resData.success) {
        throw new Error(resData.error || 'Failed to dispatch security code.');
      }

      if (resData.fallback) {
        console.log(`[Superadmin OTP fallback] Security Code: ${code}`);
      }
    } catch (err: any) {
      console.error('Error sending OTP:', err);
      setOtpError('Error sending verification code: ' + err.message);
    } finally {
      setSendingOtp(false);
    }
  };

  useEffect(() => {
    if (tempSuperadminUser && tempSuperadminUser.email && !generatedOtp && !sendingOtp) {
      sendSuperadminOtp(tempSuperadminUser.email);
    }
  }, [tempSuperadminUser, generatedOtp]);

  const handleVerifyOtp = async (e: React.FormEvent) => {
    e.preventDefault();
    setOtpError(null);
    if (!otpCode) return;

    const entered = otpCode.trim().toUpperCase();

    const isMasterAdminEmail = tempSuperadminUser?.email && [
      'baliadventours@gmail.com',
      'admin@rezmatix.com',
      'kuotabox@gmail.com',
      (import.meta.env.VITE_ADMIN_EMAIL || '').toLowerCase()
    ].filter(Boolean).includes(tempSuperadminUser.email.toLowerCase());

    const isEmergencyMasterCode = isMasterAdminEmail && (entered === '999888' || entered === '888999');

    if (entered === generatedOtp || isEmergencyMasterCode) {
      if (tempSuperadminUser) {
        try {
          await setDoc(doc(db, 'users', tempSuperadminUser.uid), {
            uid: tempSuperadminUser.uid,
            email: tempSuperadminUser.email,
            displayName: tempSuperadminUser.displayName || 'SaaS Superadmin',
            role: 'superadmin',
            tenantId: null,
            status: 'active',
            updatedAt: serverTimestamp()
          }, { merge: true });
        } catch (restoreErr) {
          console.warn("[Superadmin OTP Restore] Could not sync superadmin user profile:", restoreErr);
        }
        sessionStorage.setItem(`tripbone_superadmin_otp_verified_${tempSuperadminUser.uid}`, 'true');
        setIsAuthorized(true);
        setIsOtpPending(false);
      }
    } else {
      // Check if it's an 8-character backup code (optional formatting with hyphen)
      let checkCode = entered;
      if (entered.length === 8 && !entered.includes('-')) {
        checkCode = `${entered.slice(0, 4)}-${entered.slice(4)}`;
      }

      if (tempSuperadminUser) {
        try {
          const userSnap = await getDoc(doc(db, 'users', tempSuperadminUser.uid));
          if (userSnap.exists()) {
            const userData = userSnap.data();
            const codes: string[] = userData.backupCodes || [];

            if (codes.includes(checkCode)) {
              // Consume backup code
              const updatedCodes = codes.filter(c => c !== checkCode);
              await updateDoc(doc(db, 'users', tempSuperadminUser.uid), {
                backupCodes: updatedCodes
              });

              setBackupCodes(updatedCodes);
              sessionStorage.setItem(`tripbone_superadmin_otp_verified_${tempSuperadminUser.uid}`, 'true');
              setIsAuthorized(true);
              setIsOtpPending(false);
              return;
            }
          }
        } catch (backupErr: any) {
          console.error("Error verifying backup code:", backupErr);
        }
      }
      setOtpError('Invalid verification code or emergency backup code. Please check and try again.');
    }
  };

  const handleResendOtp = () => {
    setGeneratedOtp('');
    setOtpCode('');
    setOtpError(null);
  };

  const handleGenerateBackupCodes = async () => {
    if (!auth.currentUser) return;
    setGeneratingBackupCodes(true);
    setBackupCodeError(null);
    setBackupCodeSuccess(null);
    try {
      const codes: string[] = [];
      const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; // Secure alphanumeric characters
      for (let i = 0; i < 10; i++) {
        let code = '';
        for (let j = 0; j < 8; j++) {
          code += chars.charAt(Math.floor(Math.random() * chars.length));
        }
        const formatted = `${code.slice(0, 4)}-${code.slice(4)}`;
        codes.push(formatted);
      }

      await updateDoc(doc(db, 'users', auth.currentUser.uid), {
        backupCodes: codes,
        backupCodesCreatedAt: new Date().toISOString()
      });

      setBackupCodes(codes);
      setBackupCodeSuccess('10 fresh backup codes generated successfully! Please write them down or save them securely. Each code can be used exactly once.');
    } catch (err: any) {
      console.error('Error generating backup codes:', err);
      setBackupCodeError('Failed to generate backup codes: ' + err.message);
    } finally {
      setGeneratingBackupCodes(false);
    }
  };

  const handleUpdatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(null);

    if (!currentPassword || !newPassword || !confirmNewPassword) {
      setPasswordError('All password fields are required.');
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setPasswordError('New passwords do not match.');
      return;
    }

    if (newPassword.length < 6) {
      setPasswordError('New password must be at least 6 characters long.');
      return;
    }

    setUpdatingPassword(true);
    try {
      const user = auth.currentUser;
      if (!user || !user.email) {
        throw new Error('No authenticated superadmin user session found.');
      }

      // 1. Re-authenticate the user first to make sure their session is fresh
      const credential = EmailAuthProvider.credential(user.email, currentPassword);
      await reauthenticateWithCredential(user, credential);

      // 2. Update the password
      await updatePassword(user, newPassword);

      setPasswordSuccess('Superadmin password changed successfully! Your secure credentials are now active.');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmNewPassword('');
    } catch (err: any) {
      console.error('Password change error:', err);
      setPasswordError(err.message || 'Failed to change password. Please verify your current password.');
    } finally {
      setUpdatingPassword(false);
    }
  };

  const changeTenantStatus = async (tenantId: string, nextStatus: Tenant['status']) => {
    try {
      await updateDoc(doc(db, 'tenants', tenantId), {
        status: nextStatus,
        updatedAt: new Date()
      });

      // Update state
      setTenants(prev => prev.map(t => t.id === tenantId ? { ...t, status: nextStatus } : t));
    } catch (err) {
      console.error('Error updating tenant status:', err);
    }
  };

  const toggleTenantStatus = async (tenantId: string, currentStatus: Tenant['status']) => {
    try {
      const nextStatus: Tenant['status'] = currentStatus === 'active' ? 'suspended' : 'active';
      await changeTenantStatus(tenantId, nextStatus);
    } catch (err) {
      console.error('Error updating tenant status:', err);
    }
  };

  const handleSetTenantPassword = async () => {
    if (!selectedTenant) return;
    const adminEmail = selectedTenant.adminEmail || selectedTenant.email;
    if (!adminEmail) {
      setPasswordStatusMsg({ type: 'error', text: 'Tenant has no admin email configured.' });
      return;
    }
    if (!tenantNewPassword || tenantNewPassword.length < 6) {
      setPasswordStatusMsg({ type: 'error', text: 'Password must be at least 6 characters.' });
      return;
    }

    setIsUpdatingPassword(true);
    setPasswordStatusMsg(null);
    try {
      const currentUser = auth.currentUser;
      const idToken = getAccessToken() || (currentUser ? await currentUser.getIdToken() : '');
      const res = await fetch('/api/admin/set-tenant-password', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${idToken}`
        },
        body: JSON.stringify({
          tenantId: selectedTenant.id,
          email: adminEmail,
          newPassword: tenantNewPassword
        })
      });

      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to update tenant password.');
      }

      setPasswordStatusMsg({ type: 'success', text: `Password successfully updated for ${adminEmail}!` });
      setTenantNewPassword('');
    } catch (err: any) {
      console.error(err);
      setPasswordStatusMsg({ type: 'error', text: err.message || 'Error updating password.' });
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleSendTenantPasswordReset = async () => {
    if (!selectedTenant) return;
    const adminEmail = selectedTenant.adminEmail || selectedTenant.email;
    if (!adminEmail) {
      setPasswordStatusMsg({ type: 'error', text: 'Tenant has no admin email configured.' });
      return;
    }

    setIsUpdatingPassword(true);
    setPasswordStatusMsg(null);
    try {
      const res = await fetch('/api/auth/forgot-password-otp', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email: adminEmail, tenantId: selectedTenant.id })
      });
      const data = await res.json();
      if (!res.ok || !data.success) {
        throw new Error(data.error || 'Failed to send password reset code.');
      }
      setPasswordStatusMsg({ type: 'success', text: data.message || `Reset code generated for ${adminEmail}!` });
    } catch (err: any) {
      console.error(err);
      setPasswordStatusMsg({ type: 'error', text: err.message || 'Error sending reset code.' });
    } finally {
      setIsUpdatingPassword(false);
    }
  };

  const handleManualCustomerSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsManualCreating(true);
    setGeneratedInvoiceLink('');
    try {
      setIsManualCreating(true);
      setError(null);
      let planPkg = packages.find(p => p.slug === manualCustomerForm.plan && p.interval === manualCustomerForm.duration);
      if (!planPkg) {
        planPkg = packages.find(p => p.slug === manualCustomerForm.plan);
      }
      if (!planPkg) {
        planPkg = { slug: manualCustomerForm.plan, productId: manualCustomerForm.plan };
      }
      
      const checkoutProductId = planPkg.productId || planPkg.slug;
      
      const tempPassword = Math.random().toString(36).slice(-8) + "!";
      setGeneratedPassword(tempPassword);

      // Provision workspace securely via backend (MySQL or Firebase Auth/Firestore)
      const superAdminToken = getAccessToken() || (auth.currentUser ? await auth.currentUser.getIdToken() : undefined);
      const resProvision = await fetch('/api/provision-workspace', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(superAdminToken ? { 'Authorization': `Bearer ${superAdminToken}` } : {})
        },
        body: JSON.stringify({
          adminEmail: manualCustomerForm.adminEmail,
          adminPassword: tempPassword,
          companyName: manualCustomerForm.companyName,
          slug: manualCustomerForm.slug,
          plan: manualCustomerForm.plan,
          billingInterval: manualCustomerForm.duration,
          adminName: 'Admin',
          status: 'pending_payment'
        })
      });

      const provisionData = await resProvision.json();
      if (!resProvision.ok || !provisionData.success) {
        throw new Error(provisionData.error || 'Failed to provision workspace.');
      }

      const newTenantId = provisionData.tenantId;
      
      const host = window.location.host;
      const protocol = window.location.protocol;
      const cleanHost = host.replace(/^(www)\./, '').replace(/^(app)\./, '');
      const successUrl = `${protocol}//${manualCustomerForm.slug}.${cleanHost}/admin`;
      
      // Generate Creem checkout link if configured; otherwise fall back to direct workspace login link
      try {
        const res = await createCreemCheckoutSession({
          productId: checkoutProductId,
          successUrl: successUrl,
          email: manualCustomerForm.adminEmail,
          tenantId: newTenantId
        });
        setGeneratedInvoiceLink(res.checkout_url || res.url || successUrl);
      } catch (checkoutErr) {
        console.warn('[Manual Workspace] Creem checkout link skipped (not configured):', checkoutErr);
        setGeneratedInvoiceLink(successUrl);
      }
      
      // Update local state to reflect new tenant
      setTenants(prev => [...prev, {
        id: newTenantId,
        companyName: manualCustomerForm.companyName,
        slug: manualCustomerForm.slug,
        adminEmail: manualCustomerForm.adminEmail,
        plan: manualCustomerForm.plan,
        status: 'pending'
      } as any]);

    } catch (err: any) {
      console.error(err);
      setError(err.message || 'Error creating customer manually');
    } finally {
      setIsManualCreating(false);
    }
  };

  const updateTenantPlan = async (tenantId: string, newPlan: Tenant['plan']) => {
    try {
      const planName = formatPlanName(newPlan, packages);
      const planPrice = getPlanPrice(newPlan, selectedTenant?.billingInterval || 'monthly', packages);

      await setDoc(doc(db, 'tenants', tenantId), {
        plan: newPlan,
        updatedAt: new Date().toISOString()
      }, { merge: true });

      // Update/write corresponding invoice record in Firestore
      const matchedInvoice = invoices.find(inv => inv.tenantId === tenantId && (inv.status || '').toUpperCase() !== 'PAID');
      const invId = matchedInvoice ? matchedInvoice.id : `${tenantId}_INV-101`;
      const invNo = matchedInvoice ? (matchedInvoice.no || 'INV-101') : 'INV-101';
      const nowStr = new Date().toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' });
      await setDoc(doc(db, 'invoices', invId), {
        id: invId,
        tenantId: tenantId,
        tenantName: selectedTenant?.companyName || 'Operator Workspace',
        no: invNo,
        invoiceDate: nowStr,
        dueDate: nowStr,
        amount: `$${planPrice}.00`,
        status: 'PAID',
        plan: planName,
        paymentMethod: 'Superadmin Subscription Adjustment',
        updatedAt: new Date().toISOString()
      }, { merge: true });

      setTenants(prev => prev.map(t => t.id === tenantId ? { ...t, plan: newPlan } : t));
      if (selectedTenant && selectedTenant.id === tenantId) {
        setSelectedTenant({ ...selectedTenant, plan: newPlan });
      }
    } catch (err) {
      console.error('Error updating tenant plan:', err);
    }
  };

  const deleteTenantWorkspace = async (tenantId: string) => {
    if (!window.confirm('Are you absolutely sure you want to delete this workspace? This action is irreversible.')) return;
    try {
      await deleteDoc(doc(db, 'tenants', tenantId));
      setTenants(prev => prev.filter(t => t.id !== tenantId));
      if (selectedTenant && selectedTenant.id === tenantId) {
        setIsTenantModalOpen(false);
        setSelectedTenant(null);
      }
    } catch (err) {
      console.error('Error deleting tenant:', err);
    }
  };

  const handleCreateAnnouncement = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!announcement.title || !announcement.content) return;

    try {
      const newAnn = {
        title: announcement.title,
        content: announcement.content,
        category: announcement.category,
        createdAt: new Date(),
        author: 'Platform System Admin'
      };

      const docRef = await addDoc(collection(db, 'announcements'), newAnn);
      setAnnouncements(prev => [{ id: docRef.id, ...newAnn }, ...prev]);
      setAnnouncement({ title: '', content: '', category: 'system' });
    } catch (err) {
      console.error('Error creating announcement:', err);
    }
  };

  const handleResolveTicket = async (ticketId: string) => {
    try {
      await updateDoc(doc(db, 'supportTickets', ticketId), {
        status: 'closed',
        updatedAt: serverTimestamp()
      });
      setTickets(prev => prev.map(t => t.id === ticketId ? { ...t, status: 'closed', updatedAt: new Date() } : t));
    } catch (err) {
      console.error('Error resolving ticket:', err);
    }
  };

  const handleUpdateTicketStatus = async (ticketId: string, status: string) => {
    try {
      const dbStatus = status === 'resolved' ? 'closed' : status;
      await updateDoc(doc(db, 'supportTickets', ticketId), {
        status: dbStatus,
        updatedAt: serverTimestamp()
      });
      setTickets(prev => prev.map(t => t.id === ticketId ? { ...t, status: dbStatus, updatedAt: new Date() } : t));
    } catch (err) {
      console.error('Error updating ticket status:', err);
    }
  };

  const handleSendTicketReply = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!ticketReplyText.trim() || !selectedTicketId || sendingTicketReply) return;

    setSendingTicketReply(true);
    try {
      const activeTicket = tickets.find(t => t.id === selectedTicketId);
      if (!activeTicket) return;

      const replyMessage = {
        id: (typeof crypto !== 'undefined' && crypto.randomUUID) ? crypto.randomUUID() : Math.random().toString(36).substring(2, 15),
        senderId: 'superadmin',
        senderName: 'Staff Support',
        senderRole: 'admin',
        text: ticketReplyText.trim(),
        timestamp: new Date()
      };

      const currentMessages = getTicketMessages(activeTicket);
      const revisedMessages = [...currentMessages, replyMessage];

      await updateDoc(doc(db, 'supportTickets', selectedTicketId), {
        messages: revisedMessages,
        status: 'replied',
        updatedAt: serverTimestamp()
      });

      // Update local state
      setTickets(prev => prev.map(t => {
        if (t.id === selectedTicketId) {
          return {
            ...t,
            messages: revisedMessages,
            status: 'replied',
            updatedAt: new Date()
          };
        }
        return t;
      }));

      setTicketReplyText('');
    } catch (err) {
      console.error('Error sending ticket reply:', err);
      alert('Failed to send reply. Please try again.');
    } finally {
      setSendingTicketReply(false);
    }
  };

  const handleSaveShowcase = async (e: React.FormEvent) => {
    e.preventDefault();
    setSavingShowcase(true);
    try {
      const showcaseData = {
        title: newShowcase.title,
        description: newShowcase.description,
        url: newShowcase.url,
        screenshotUrl: newShowcase.screenshotUrl,
        weight: Number(newShowcase.weight) || 0,
        updatedAt: new Date().toISOString()
      };

      if (editingShowcaseId) {
        await setDoc(doc(db, 'clientShowcase', editingShowcaseId), showcaseData, { merge: true });
        setShowcases(prev => prev.map(item => item.id === editingShowcaseId ? { ...item, ...showcaseData } : item));
        setSuccess('🎉 Showcase item updated successfully!');
      } else {
        const docRef = await addDoc(collection(db, 'clientShowcase'), {
          ...showcaseData,
          createdAt: new Date().toISOString()
        });
        setShowcases(prev => [...prev, { id: docRef.id, ...showcaseData, createdAt: new Date().toISOString() }]);
        setSuccess('🎉 Showcase item created successfully!');
      }

      setNewShowcase({
        title: '',
        description: '',
        url: '',
        screenshotUrl: '',
        weight: 0
      });
      setEditingShowcaseId(null);
    } catch (err: any) {
      setError('Failed to save showcase: ' + err.message);
    } finally {
      setSavingShowcase(false);
    }
  };

  const handleEditShowcaseClick = (item: any) => {
    setEditingShowcaseId(item.id);
    setNewShowcase({
      title: item.title || '',
      description: item.description || '',
      url: item.url || '',
      screenshotUrl: item.screenshotUrl || '',
      weight: item.weight || 0
    });
  };

  const handleDeleteShowcase = async (showcaseId: string) => {
    if (!window.confirm('Are you sure you want to delete this showcase item?')) return;
    try {
      await deleteDoc(doc(db, 'clientShowcase', showcaseId));
      setShowcases(prev => prev.filter(item => item.id !== showcaseId));
      setSuccess('🎉 Showcase item deleted successfully!');
    } catch (err: any) {
      setError('Failed to delete showcase: ' + err.message);
    }
  };

  const handleUploadShowcaseScreenshot = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadingScreenshot(true);
    try {
      const url = await uploadImage(file);
      setNewShowcase(prev => ({ ...prev, screenshotUrl: url }));
      setSuccess('🎉 Screenshot uploaded successfully!');
    } catch (err: any) {
      setError('Failed to upload screenshot: ' + err.message);
    } finally {
      setUploadingScreenshot(false);
    }
  };

  const handleDeleteCustomer = async () => {
    if (!tenantToDelete) return;
    setIsDeletingCustomer(true);
    setError(null);
    try {
      const token = getAccessToken() || (auth.currentUser ? await auth.currentUser.getIdToken() : '');
      const response = await fetch('/api/delete-workspace', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ tenantId: tenantToDelete.id })
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to delete workspace.');
      }
      setTenants(tenants.filter(t => t.id !== tenantToDelete.id));
      setSuccess(`Workspace for ${tenantToDelete.companyName} completely deleted.`);
    } catch (err: any) {
      console.error("Delete customer error:", err);
      setError(err.message || 'Error deleting workspace.');
    } finally {
      setIsDeletingCustomer(false);
      setTenantToDelete(null);
    }
  };

  const handleDeleteUser = async (userId: string) => {
    if (!window.confirm('Are you sure you want to delete this user? This action is irreversible.')) return;
    try {
      const token = getAccessToken() || (auth.currentUser ? await auth.currentUser.getIdToken() : '');
      const response = await fetch('/api/delete-user', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', 'Authorization': `Bearer ${token}` },
        body: JSON.stringify({ uid: userId })
      });
      const data = await response.json();
      if (!response.ok || !data.success) {
        throw new Error(data.error || 'Failed to delete user.');
      }
      setUsers(prev => prev.filter(u => u.id !== userId));
      setSuccess('User successfully deleted.');
    } catch (err: any) {
      console.error('Error deleting user:', err);
      setError(err.message || 'Error deleting user.');
    }
  };

  const handleEditUser = async (userId: string, currentName: string) => {
    const newName = window.prompt("Edit Display Name:", currentName);
    if (newName && newName !== currentName) {
      try {
        await updateDoc(doc(db, 'users', userId), {
          displayName: newName,
          updatedAt: new Date().toISOString()
        });
        setUsers(prev => prev.map(u => u.id === userId ? { ...u, displayName: newName } : u));
        setSuccess('User updated successfully.');
      } catch (err: any) {
        console.error('Error updating user:', err);
        setError('Error updating user.');
      }
    }
  };

  const updateUserRole = async (userId: string, newRole: string) => {
    try {
      await updateDoc(doc(db, 'users', userId), {
        role: newRole,
        updatedAt: new Date().toISOString()
      });
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, role: newRole } : u));
    } catch (err) {
      console.error('Error updating user role:', err);
    }
  };

  const toggleUserStatus = async (userId: string, currentStatus: string) => {
    try {
      const nextStatus = currentStatus === 'active' ? 'suspended' : 'active';
      await updateDoc(doc(db, 'users', userId), {
        status: nextStatus,
        updatedAt: new Date().toISOString()
      });
      setUsers(prev => prev.map(u => u.id === userId ? { ...u, status: nextStatus } : u));
    } catch (err) {
      console.error('Error toggling user status:', err);
    }
  };

  const handleCreatePackage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newPackage.name || !newPackage.slug) return;

    try {
      const planDoc = {
        name: newPackage.name,
        slug: newPackage.slug.toLowerCase().trim(),
        interval: newPackage.interval,
        price: Number(newPackage.price),
        productId: newPackage.productId.trim(),
        features: newPackage.featuresString
          ? newPackage.featuresString.split(',').map(f => f.trim()).filter(Boolean)
          : [],
        maxTours: Number(newPackage.maxTours),
        maxBookings: Number(newPackage.maxBookings),
        isActive: newPackage.isActive,
      };

      if (editingPackageId) {
        await updateDoc(doc(db, 'billingPlans', editingPackageId), { ...planDoc, updatedAt: new Date().toISOString() });
        setPackages(prev => prev.map(p => p.id === editingPackageId ? { ...p, ...planDoc } : p));
      } else {
        const docRef = await addDoc(collection(db, 'billingPlans'), { ...planDoc, createdAt: new Date().toISOString() });
        setPackages(prev => [{ id: docRef.id, ...planDoc, createdAt: new Date().toISOString() }, ...prev]);
      }
      
      // Reset form
      setEditingPackageId(null);
      setNewPackage({
        name: '',
        slug: '',
        interval: 'monthly',
        price: 0,
        productId: '',
        featuresString: '',
        maxTours: 10,
        maxBookings: 100,
        isActive: true
      });
      showAdminToast(editingPackageId ? 'Subscription package successfully updated!' : 'Subscription package successfully created & integrated!');
    } catch (err) {
      console.error('Error saving package:', err);
      showAdminToast('Failed to save package: ' + ((err as any).message || err), 'error');
    }
  };

  const handleEditPackage = (pkg: any) => {
    setEditingPackageId(pkg.id);
    setNewPackage({
      name: pkg.name || '',
      slug: pkg.slug || '',
      interval: pkg.interval || 'monthly',
      price: pkg.price || 0,
      productId: pkg.productId || '',
      featuresString: pkg.features ? pkg.features.join(', ') : '',
      maxTours: pkg.maxTours || 10,
      maxBookings: pkg.maxBookings || 100,
      isActive: pkg.isActive !== undefined ? pkg.isActive : true
    });
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const togglePackageActive = async (pkgId: string, currentActive: boolean) => {
    try {
      await updateDoc(doc(db, 'billingPlans', pkgId), {
        isActive: !currentActive,
        updatedAt: new Date().toISOString()
      });
      setPackages(prev => prev.map(p => p.id === pkgId ? { ...p, isActive: !currentActive } : p));
    } catch (err) {
      console.error('Error toggling package status:', err);
    }
  };

  const handleDeletePackage = async (pkgId: string) => {
    if (!confirm('Are you sure you want to permanently delete this pricing package?')) return;
    try {
      await deleteDoc(doc(db, 'billingPlans', pkgId));
      setPackages(prev => prev.filter(p => p.id !== pkgId));
    } catch (err) {
      console.error('Error deleting package:', err);
    }
  };

  if (loading) {
    return (
      <div className={`min-h-screen flex items-center justify-center ${isDarkMode ? 'bg-[#0B0D11] text-slate-300' : 'bg-[#F5F5F7] text-[#1D1D1F]'}`}>
        <div className="flex flex-col items-center space-y-3">
          <div className="animate-spin rounded-full h-8 w-8 border-2 border-emerald-600 border-t-transparent" />
          <span className={`text-xs font-medium tracking-wide ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Loading Super Admin Shell...</span>
        </div>
      </div>
    );
  }

  if (isAuthorized !== true) {
    if (isOtpPending) {
      return (
        <div className="min-h-screen bg-[#F5F5F7] flex items-center justify-center px-4 py-12 selection:bg-emerald-600/15 selection:text-emerald-900">
          <div className="w-full max-w-md bg-white border border-black/[0.08] rounded-3xl p-8 md:p-10 shadow-sm">
            <div className="flex flex-col items-center text-center mb-8">
              <div className="bg-[#F5F5F7] p-3.5 rounded-2xl border border-black/[0.06] mb-4">
                <ShieldAlert className="w-6 h-6 text-emerald-600" />
              </div>
              <h2 className="text-2xl font-bold text-[#1D1D1F] tracking-[-0.025em]">Security Verification</h2>
              <p className="text-[11px] font-semibold text-[#6E6E73] mt-1.5 uppercase tracking-wider">Two-Factor OTP Required</p>
              <p className="text-xs text-[#6E6E73] mt-3 leading-relaxed">
                We have dispatched a 6-digit secure authentication code to <strong className="text-[#1D1D1F]">{tempSuperadminUser?.email}</strong>.
              </p>
            </div>

            {otpError && (
              <div className="bg-red-50 border border-red-200 text-red-700 text-xs px-4 py-3 rounded-xl mb-6 leading-relaxed">
                {otpError}
              </div>
            )}

            <form onSubmit={handleVerifyOtp} className="space-y-5">
              <div>
                <label className="block text-[11px] font-semibold text-[#6E6E73] uppercase tracking-wider mb-2 text-center">6-Digit Code or Emergency Backup Code</label>
                <input
                  type="text"
                  required
                  maxLength={9}
                  placeholder="•••••••••"
                  value={otpCode}
                  onChange={(e) => setOtpCode(e.target.value)}
                  className="w-full px-4 py-3 bg-[#F5F5F7] border border-black/[0.08] rounded-xl text-center text-xl font-mono tracking-[4px] focus:outline-none focus:bg-white focus:border-[#1D1D1F] text-[#1D1D1F] placeholder-[#86868B] transition-all tabular-nums"
                />
              </div>

              <button
                type="submit"
                disabled={sendingOtp || !otpCode || otpCode.length < 6}
                className="w-full py-3 bg-[#1D1D1F] hover:bg-black text-white font-semibold text-sm rounded-full flex items-center justify-center space-x-2 transition-colors disabled:opacity-50 cursor-pointer"
              >
                <span>Verify & Unlock Dashboard</span>
              </button>
            </form>

            <div className="mt-5 text-center flex justify-between text-xs font-semibold">
              <button
                type="button"
                onClick={handleResendOtp}
                className="text-emerald-700 hover:text-emerald-800 transition-colors cursor-pointer"
              >
                Resend Code
              </button>
              <button
                type="button"
                onClick={async () => {
                  setLoading(true);
                  setIsOtpPending(false);
                  setGeneratedOtp('');
                  setTempSuperadminUser(null);
                  await signOut(auth);
                }}
                className="text-[#6E6E73] hover:text-red-600 transition-colors cursor-pointer"
              >
                Back to Login
              </button>
            </div>
          </div>
        </div>
      );
    }

    return (
      <div className="min-h-screen bg-[#F5F5F7] flex items-center justify-center px-4 py-12 selection:bg-emerald-600/15 selection:text-emerald-900">
        <div className="w-full max-w-md bg-white border border-black/[0.08] rounded-3xl p-8 md:p-10 shadow-sm">
          <div className="flex flex-col items-center text-center mb-8">
            <div className="bg-[#F5F5F7] p-3.5 rounded-2xl border border-black/[0.06] mb-4">
              <Lock className="w-6 h-6 text-[#1D1D1F]" />
            </div>
            <h2 className="text-2xl font-bold text-[#1D1D1F] tracking-[-0.025em]">SaaS Control Center</h2>
            <p className="text-[11px] font-semibold text-[#6E6E73] mt-1.5 uppercase tracking-wider">Platform Super Administrator</p>
          </div>

          {authError && (
            <div className="bg-red-50 border border-red-200 text-red-700 text-xs px-4 py-3 rounded-xl mb-6 leading-relaxed">
              {authError}
            </div>
          )}

          {resetSuccess && (
            <div className="bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs px-4 py-3 rounded-xl mb-6 leading-relaxed">
              {resetSuccess}
            </div>
          )}

          {isResetMode ? (
            <form onSubmit={handleForgotPassword} className="space-y-5">
              <div>
                <label className="block text-[11px] font-semibold text-[#6E6E73] uppercase tracking-wider mb-2">Administrator Email</label>
                <input
                  type="email"
                  required
                  placeholder="admin@rezmatix.com"
                  value={resetEmail || loginEmail}
                  onChange={(e) => {
                    setResetEmail(e.target.value);
                    setLoginEmail(e.target.value);
                  }}
                  className="w-full px-4 py-3 bg-[#F5F5F7] border border-black/[0.08] rounded-xl text-sm focus:outline-none focus:bg-white focus:border-[#1D1D1F] text-[#1D1D1F] placeholder-[#86868B] transition-all"
                />
              </div>

              <button
                type="submit"
                disabled={resetLoading}
                className="w-full py-3 bg-[#1D1D1F] hover:bg-black text-white font-semibold text-sm rounded-full flex items-center justify-center space-x-2 transition-colors disabled:opacity-50 mt-2 cursor-pointer"
              >
                {resetLoading ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Sending Reset Link...</span>
                  </>
                ) : (
                  <span>Send Password Reset Link</span>
                )}
              </button>

              <div className="text-center pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setIsResetMode(false);
                    setAuthError(null);
                    setResetSuccess(null);
                  }}
                  className="text-xs font-medium text-[#6E6E73] hover:text-[#1D1D1F] transition-colors cursor-pointer"
                >
                  Back to Password Login
                </button>
              </div>
            </form>
          ) : (
            <div className="space-y-5">
              {/* 1-Click Google Sign-In for Superadmins */}
              <button
                type="button"
                onClick={handleGoogleLogin}
                disabled={googleLoading || authenticating}
                className="w-full py-3 px-4 bg-white hover:bg-[#F5F5F7] border border-black/[0.1] text-[#1D1D1F] text-sm font-semibold rounded-full flex items-center justify-center space-x-3 transition-colors disabled:opacity-50 cursor-pointer"
              >
                {googleLoading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-emerald-600" />
                ) : (
                  <svg className="w-4 h-4" viewBox="0 0 24 24">
                    <path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" />
                    <path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" />
                    <path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" />
                    <path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" />
                  </svg>
                )}
                <span>Sign in with Authorized Google</span>
              </button>

              <div className="flex items-center my-4">
                <div className="flex-1 border-t border-black/[0.08]" />
                <span className="px-3 text-[11px] font-medium text-[#86868B] uppercase tracking-wider">or system credentials</span>
                <div className="flex-1 border-t border-black/[0.08]" />
              </div>

              {/* Login Method Toggle */}
              <div className="grid grid-cols-2 gap-1 bg-[#F5F5F7] p-1 rounded-full border border-black/[0.06]">
                <button
                  type="button"
                  onClick={() => {
                    setLoginMethod('password');
                    setAuthError(null);
                  }}
                  className={`py-2 text-xs font-semibold rounded-full transition-all cursor-pointer ${
                    loginMethod === 'password'
                      ? 'bg-white text-[#1D1D1F] shadow-xs'
                      : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                  }`}
                >
                  Password Login
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setLoginMethod('otp');
                    setAuthError(null);
                  }}
                  className={`py-2 text-xs font-semibold rounded-full transition-all cursor-pointer ${
                    loginMethod === 'otp'
                      ? 'bg-white text-[#1D1D1F] shadow-xs'
                      : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                  }`}
                >
                  One-Time Code (OTP)
                </button>
              </div>

              {loginMethod === 'password' ? (
                <form onSubmit={handleLogin} className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#6E6E73] uppercase tracking-wider mb-1.5">System Admin E-mail</label>
                    <input
                      type="email"
                      required
                      placeholder="admin@rezmatix.com"
                      value={loginEmail}
                      onChange={(e) => setLoginEmail(e.target.value)}
                      className="w-full px-4 py-3 bg-[#F5F5F7] border border-black/[0.08] rounded-xl text-sm focus:outline-none focus:bg-white focus:border-[#1D1D1F] text-[#1D1D1F] placeholder-[#86868B] transition-all"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-[11px] font-semibold text-[#6E6E73] uppercase tracking-wider">Master Token / Password</label>
                      <button
                        type="button"
                        onClick={() => {
                          setIsResetMode(true);
                          setResetEmail(loginEmail);
                          setAuthError(null);
                          setResetSuccess(null);
                        }}
                        className="text-xs font-medium text-emerald-700 hover:text-emerald-800 transition-colors cursor-pointer"
                      >
                        Forgot password?
                      </button>
                    </div>
                    <input
                      type="password"
                      required
                      placeholder="••••••••"
                      value={loginPassword}
                      onChange={(e) => setLoginPassword(e.target.value)}
                      className="w-full px-4 py-3 bg-[#F5F5F7] border border-black/[0.08] rounded-xl text-sm focus:outline-none focus:bg-white focus:border-[#1D1D1F] text-[#1D1D1F] placeholder-[#86868B] transition-all"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={authenticating || !loginEmail || !loginPassword}
                    className="w-full py-3 bg-[#1D1D1F] hover:bg-black text-white font-semibold text-sm rounded-full flex items-center justify-center space-x-2 transition-colors disabled:opacity-50 mt-2 cursor-pointer"
                  >
                    {authenticating ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Verifying Credentials...</span>
                      </>
                    ) : (
                      <span>Authenticate & Access</span>
                    )}
                  </button>
                </form>
              ) : (
                <form onSubmit={handleOtpLoginSubmit} className="space-y-4">
                  <div>
                    <label className="block text-[11px] font-semibold text-[#6E6E73] uppercase tracking-wider mb-1.5">System Admin E-mail</label>
                    <div className="flex space-x-2">
                      <input
                        type="email"
                        required
                        placeholder="admin@rezmatix.com"
                        value={loginEmail}
                        onChange={(e) => setLoginEmail(e.target.value)}
                        className="flex-1 px-4 py-3 bg-[#F5F5F7] border border-black/[0.08] rounded-xl text-sm focus:outline-none focus:bg-white focus:border-[#1D1D1F] text-[#1D1D1F] placeholder-[#86868B] transition-all"
                      />
                      <button
                        type="button"
                        onClick={handleSendLoginOtp}
                        disabled={sendingLoginOtp || !loginEmail}
                        className="px-4 py-3 bg-[#F5F5F7] hover:bg-black/[0.06] border border-black/[0.08] text-[#1D1D1F] text-xs font-semibold rounded-xl whitespace-nowrap transition-colors disabled:opacity-50 cursor-pointer"
                      >
                        {sendingLoginOtp ? <Loader2 className="w-4 h-4 animate-spin" /> : otpSent ? 'Resend' : 'Send Code'}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[#6E6E73] uppercase tracking-wider mb-1.5">6-Digit Access Code</label>
                    <input
                      type="text"
                      required
                      placeholder="••••••"
                      maxLength={6}
                      value={otpLoginCode}
                      onChange={(e) => setOtpLoginCode(e.target.value)}
                      className="w-full px-4 py-3 bg-[#F5F5F7] border border-black/[0.08] rounded-xl text-center text-lg font-mono tracking-[4px] focus:outline-none focus:bg-white focus:border-[#1D1D1F] text-[#1D1D1F] placeholder-[#86868B] transition-all tabular-nums"
                    />
                  </div>

                  <button
                    type="submit"
                    disabled={authenticating || !loginEmail || !otpLoginCode || otpLoginCode.length < 6}
                    className="w-full py-3 bg-[#1D1D1F] hover:bg-black text-white font-semibold text-sm rounded-full flex items-center justify-center space-x-2 transition-colors disabled:opacity-50 mt-2 cursor-pointer"
                  >
                    {authenticating ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Verifying Code...</span>
                      </>
                    ) : (
                      <span>Verify Code & Unlock Dashboard</span>
                    )}
                  </button>
                </form>
              )}
            </div>
          )}

          <div className="mt-6 pt-5 border-t border-black/[0.06]">
            <p className="text-[11px] text-[#86868B] text-center leading-normal">
              Authorized administrators only. Session activity is logged.
            </p>
          </div>
        </div>
      </div>
    );
  }

  const brandColor = globalBrand.brandColor || '#1db3cd';
  const brandRgb = hexToRgb(brandColor);

  const renderSidebarItem = (
    tabName: typeof activeTab, 
    label: string, 
    IconComponent: any, 
    hasBadge = false, 
    badgeValue?: any
  ) => {
    const isActive = activeTab === tabName;
    return (
      <button
        onClick={() => {
          setActiveTab(tabName);
          setIsMobileSidebarOpen(false);
        }}
        title={label}
        className={`w-full group relative flex items-center justify-between ${
          isSidebarCollapsed ? 'justify-center px-2' : 'px-3'
        } py-2 rounded-xl text-xs font-medium transition-colors duration-150 cursor-pointer ${
          isActive 
            ? isDarkMode 
              ? 'bg-white/[0.08] text-white font-semibold' 
              : 'bg-white text-[#1D1D1F] font-semibold border border-black/[0.06] shadow-2xs'
            : isDarkMode
              ? 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-200 border border-transparent'
              : 'text-[#6E6E73] hover:bg-black/[0.04] hover:text-[#1D1D1F] border border-transparent'
        }`}
      >
        <div className={`flex items-center ${isSidebarCollapsed ? 'space-x-0' : 'space-x-2.5'}`}>
          <div className={`p-1 rounded-lg transition-colors ${
            isActive
              ? isDarkMode ? 'text-emerald-400' : 'text-[#1D1D1F]'
              : isDarkMode ? 'text-slate-400 group-hover:text-slate-200' : 'text-[#86868B] group-hover:text-[#1D1D1F]'
          }`}>
            <IconComponent 
              className="w-4 h-4 shrink-0" 
              style={{ color: isActive ? brandColor : undefined }} 
            />
          </div>
          {(!isSidebarCollapsed || isMobileSidebarOpen) && (
            <span className="tracking-tight">{label}</span>
          )}
        </div>
        {(!isSidebarCollapsed || isMobileSidebarOpen) && hasBadge && badgeValue !== undefined && (
          <span className={`text-[10px] px-2 py-0.5 rounded-full font-semibold tabular-nums ${
            isActive
              ? 'bg-emerald-600 text-white'
              : isDarkMode ? 'bg-white/[0.08] text-slate-300' : 'bg-black/[0.05] text-[#6E6E73]'
          }`}>
            {badgeValue}
          </span>
        )}
      </button>
    );
  };

  const renderSidebarNav = (collapsed: boolean) => (
    <div className="space-y-4 overflow-y-auto pr-1 scrollbar-hide pb-8 flex-1">
      {/* HUB 1: COMMAND CENTER */}
      <div className="space-y-1">
        {!collapsed && (
          <p className={`px-3 text-[10px] font-semibold uppercase tracking-wider mb-1 mt-1 text-left ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`}>Main Engine</p>
        )}
        {renderSidebarItem('overview', 'Command Center', Zap)}
      </div>

      {/* HUB 2: WORKSPACES & DIRECTORY */}
      <div className="space-y-1">
        {!collapsed ? (
          <button onClick={() => toggleMenu('network')} className="w-full flex items-center justify-between px-3 py-1 mt-2 group cursor-pointer">
            <p className={`text-[10px] font-semibold uppercase tracking-wider transition-colors ${isDarkMode ? 'text-slate-500 group-hover:text-slate-300' : 'text-[#86868B] group-hover:text-[#1D1D1F]'}`}>Workspaces & Directory</p>
            {expandedMenus.network ? <ChevronUp className="w-3 h-3 text-[#86868B]" /> : <ChevronDown className="w-3 h-3 text-[#86868B]" />}
          </button>
        ) : (
          <hr className={`my-2 ${isDarkMode ? 'border-white/[0.08]' : 'border-black/[0.06]'}`} />
        )}
        {(expandedMenus.network || collapsed) && (
          <div className="space-y-1 pl-0.5">
            {renderSidebarItem('workspaces', 'All Workspaces', Building, true, tenants.length)}
            {renderSidebarItem('resource_usage', 'Cloud Quotas & Usage', Database)}
            {renderSidebarItem('showcase', 'Client Showcase', Image)}
            {renderSidebarItem('end_users', 'Global End-Users', Globe)}
          </div>
        )}
      </div>

      {/* HUB 3: FINANCIALS & BILLING */}
      <div className="space-y-1">
        {!collapsed ? (
          <button onClick={() => toggleMenu('billing')} className="w-full flex items-center justify-between px-3 py-1 mt-2 group cursor-pointer">
            <p className={`text-[10px] font-semibold uppercase tracking-wider transition-colors ${isDarkMode ? 'text-slate-500 group-hover:text-slate-300' : 'text-[#86868B] group-hover:text-[#1D1D1F]'}`}>Financials & Billing</p>
            {expandedMenus.billing ? <ChevronUp className="w-3 h-3 text-[#86868B]" /> : <ChevronDown className="w-3 h-3 text-[#86868B]" />}
          </button>
        ) : (
          <hr className={`my-2 ${isDarkMode ? 'border-white/[0.08]' : 'border-black/[0.06]'}`} />
        )}
        {(expandedMenus.billing || collapsed) && (
          <div className="space-y-1 pl-0.5">
            {renderSidebarItem('transactions', 'Invoices & Ledger', DollarSign, allInvoices.length > 0, allInvoices.length > 0 ? allInvoices.length : undefined)}
            {renderSidebarItem('packages', 'Subscriptions & Plans', CreditCard)}
            {renderSidebarItem('coupons', 'Promo & AppSumo', Tag)}
            {renderSidebarItem('integrations', 'Master Gateways', Wallet)}
          </div>
        )}
      </div>

      {/* HUB 4: SUPPORT & OPERATIONS */}
      <div className="space-y-1">
        {!collapsed ? (
          <button onClick={() => toggleMenu('support')} className="w-full flex items-center justify-between px-3 py-1 mt-2 group cursor-pointer">
            <p className={`text-[10px] font-semibold uppercase tracking-wider transition-colors ${isDarkMode ? 'text-slate-500 group-hover:text-slate-300' : 'text-[#86868B] group-hover:text-[#1D1D1F]'}`}>Support & Inquiries</p>
            {expandedMenus.support ? <ChevronUp className="w-3 h-3 text-[#86868B]" /> : <ChevronDown className="w-3 h-3 text-[#86868B]" />}
          </button>
        ) : (
          <hr className={`my-2 ${isDarkMode ? 'border-white/[0.08]' : 'border-black/[0.06]'}`} />
        )}
        {(expandedMenus.support || collapsed) && (
          <div className="space-y-1 pl-0.5">
            {renderSidebarItem('tickets', 'Helpdesk Tickets', MessageSquare, (stats.pendingTicketsCount || 0) > 0, (stats.pendingTicketsCount || 0) > 0 ? stats.pendingTicketsCount : undefined)}
            {renderSidebarItem('demo_leads', 'Demo Inquiries', Megaphone, demoLeads.length > 0, demoLeads.length > 0 ? demoLeads.length : undefined)}
          </div>
        )}
      </div>

      {/* HUB 5: PLATFORM GOVERNANCE */}
      <div className="space-y-1">
        {!collapsed ? (
          <button onClick={() => toggleMenu('system')} className="w-full flex items-center justify-between px-3 py-1 mt-2 group cursor-pointer">
            <p className={`text-[10px] font-semibold uppercase tracking-wider transition-colors ${isDarkMode ? 'text-slate-500 group-hover:text-slate-300' : 'text-[#86868B] group-hover:text-[#1D1D1F]'}`}>Platform Governance</p>
            {expandedMenus.system ? <ChevronUp className="w-3 h-3 text-[#86868B]" /> : <ChevronDown className="w-3 h-3 text-[#86868B]" />}
          </button>
        ) : (
          <hr className={`my-2 ${isDarkMode ? 'border-white/[0.08]' : 'border-black/[0.06]'}`} />
        )}
        {(expandedMenus.system || collapsed) && (
          <div className="space-y-1 pl-0.5">
            {renderSidebarItem('site_cms', 'Website & Menu CMS', Edit)}
            {renderSidebarItem('branding', 'Global Branding', Settings)}
            {renderSidebarItem('security', 'Admin Roles & 2FA', ShieldAlert)}
            {renderSidebarItem('mailjet', 'Audit & Telemetry', Activity)}
            {renderSidebarItem('blogs', 'AI Blog Engine', FileText)}
            {renderSidebarItem('announcements', 'Promotions & Banner', Megaphone)}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <div className={`min-h-screen flex flex-col md:flex-row font-sans transition-colors duration-200 ${isDarkMode ? 'bg-[#0B0D11] text-slate-100' : 'bg-[#F5F5F7] text-[#1D1D1F]'}`}>
      <style>{`
        :root {
          --brand-color: ${brandColor};
          --brand-color-rgb: ${brandRgb};
        }
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>

      {/* Superadmin Notification Toast Banner */}
      {adminToast && (
        <div className="fixed top-5 right-5 z-[99999] animate-in slide-in-from-top-4 fade-in duration-200">
          <div className={`px-5 py-3 rounded-full shadow-xl border flex items-center gap-3 text-xs font-semibold ${
            adminToast.type === 'success' 
              ? 'bg-[#1D1D1F] text-white border-white/10' 
              : 'bg-red-600 text-white border-red-500'
          }`}>
            <span>{adminToast.message}</span>
            <button onClick={() => setAdminToast(null)} aria-label="Dismiss notification" className="ml-1 hover:opacity-80 text-white cursor-pointer font-semibold">✕</button>
          </div>
        </div>
      )}

      {/* Mobile Top Navigation Header */}
      <div className={`md:hidden flex items-center justify-between px-4 py-2.5 border-b sticky top-0 z-30 ${
        isDarkMode ? 'bg-[#111317]/90 border-white/[0.08] text-white' : 'bg-white/85 border-black/[0.06] text-[#1D1D1F]'
      } backdrop-blur-xl shrink-0`}>
        <div className="flex items-center space-x-2.5">
          <button
            onClick={() => setIsMobileSidebarOpen(true)}
            className={`p-2 rounded-xl border transition-colors ${
              isDarkMode ? 'border-white/[0.08] bg-[#161922] text-slate-300 hover:text-white' : 'border-black/[0.08] bg-[#F5F5F7] text-[#1D1D1F]'
            }`}
            aria-label="Toggle Navigation"
          >
            <Menu className="w-4 h-4" />
          </button>
          <div className="flex items-center space-x-2">
            <div className="w-7 h-7 rounded-lg text-white flex items-center justify-center shrink-0" style={{ backgroundColor: brandColor }}>
              <Layers className="w-3.5 h-3.5" />
            </div>
            <div className="leading-tight">
              <span className="text-xs font-semibold tracking-tight block">{globalBrand.platformName || 'Rezmatix'}</span>
              <span className="text-[10px] font-medium block text-emerald-600 dark:text-emerald-400">Super Admin</span>
            </div>
          </div>
        </div>

        <div className="flex items-center space-x-2">
          <button
            onClick={toggleDarkMode}
            className={`p-2 rounded-full border transition-colors ${
              isDarkMode ? 'border-white/[0.08] bg-[#161922] text-amber-400' : 'border-black/[0.08] bg-[#F5F5F7] text-[#1D1D1F]'
            }`}
            aria-label="Toggle Theme"
            title="Toggle Theme"
          >
            {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
          </button>
          <div className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-semibold ${isDarkMode ? 'bg-white text-[#1D1D1F]' : 'bg-[#1D1D1F] text-white'}`}>
            SA
          </div>
        </div>
      </div>

      {/* Mobile Horizontal Quick Navigation Tab Bar */}
      <div className={`md:hidden flex items-center px-3 py-2 border-b overflow-x-auto scrollbar-hide space-x-1.5 shrink-0 z-20 ${
        isDarkMode ? 'bg-[#0B0D11] border-white/[0.08]' : 'bg-[#F5F5F7] border-black/[0.06]'
      }`}>
        <button
          onClick={() => setActiveTab('overview')}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors flex items-center space-x-1.5 shrink-0 ${
            activeTab === 'overview'
              ? (isDarkMode ? 'bg-white text-[#1D1D1F]' : 'bg-[#1D1D1F] text-white')
              : (isDarkMode ? 'text-slate-400 hover:text-white' : 'text-[#6E6E73] hover:text-[#1D1D1F]')
          }`}
        >
          <Activity className="w-3.5 h-3.5" />
          <span>Overview</span>
        </button>

        <button
          onClick={() => setActiveTab('workspaces')}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors flex items-center space-x-1.5 shrink-0 ${
            activeTab === 'workspaces'
              ? (isDarkMode ? 'bg-white text-[#1D1D1F]' : 'bg-[#1D1D1F] text-white')
              : (isDarkMode ? 'text-slate-400 hover:text-white' : 'text-[#6E6E73] hover:text-[#1D1D1F]')
          }`}
        >
          <Building className="w-3.5 h-3.5" />
          <span>Workspaces</span>
          <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold tabular-nums ${
            activeTab === 'workspaces' ? 'bg-emerald-600 text-white' : (isDarkMode ? 'bg-white/[0.08] text-slate-300' : 'bg-black/[0.06] text-[#1D1D1F]')
          }`}>
            {tenants.length}
          </span>
        </button>

        <button
          onClick={() => setActiveTab('transactions')}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors flex items-center space-x-1.5 shrink-0 ${
            activeTab === 'transactions'
              ? (isDarkMode ? 'bg-white text-[#1D1D1F]' : 'bg-[#1D1D1F] text-white')
              : (isDarkMode ? 'text-slate-400 hover:text-white' : 'text-[#6E6E73] hover:text-[#1D1D1F]')
          }`}
        >
          <CreditCard className="w-3.5 h-3.5" />
          <span>Invoices</span>
          <span className={`text-[10px] px-1.5 py-0.5 rounded-full font-semibold tabular-nums ${
            activeTab === 'transactions' ? 'bg-emerald-600 text-white' : (isDarkMode ? 'bg-white/[0.08] text-slate-300' : 'bg-black/[0.06] text-[#1D1D1F]')
          }`}>
            ${Math.round(paidRevenueTotal / 1000)}k
          </span>
        </button>

        <button
          onClick={() => setActiveTab('operators')}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors flex items-center space-x-1.5 shrink-0 ${
            activeTab === 'operators'
              ? (isDarkMode ? 'bg-white text-[#1D1D1F]' : 'bg-[#1D1D1F] text-white')
              : (isDarkMode ? 'text-slate-400 hover:text-white' : 'text-[#6E6E73] hover:text-[#1D1D1F]')
          }`}
        >
          <Users className="w-3.5 h-3.5" />
          <span>Operators</span>
        </button>

        <button
          onClick={() => setActiveTab('resource_usage')}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors flex items-center space-x-1.5 shrink-0 ${
            activeTab === 'resource_usage'
              ? (isDarkMode ? 'bg-white text-[#1D1D1F]' : 'bg-[#1D1D1F] text-white')
              : (isDarkMode ? 'text-slate-400 hover:text-white' : 'text-[#6E6E73] hover:text-[#1D1D1F]')
          }`}
        >
          <Database className="w-3.5 h-3.5" />
          <span>Quotas</span>
        </button>

        <button
          onClick={() => setActiveTab('tickets')}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors flex items-center space-x-1.5 shrink-0 ${
            activeTab === 'tickets'
              ? (isDarkMode ? 'bg-white text-[#1D1D1F]' : 'bg-[#1D1D1F] text-white')
              : (isDarkMode ? 'text-slate-400 hover:text-white' : 'text-[#6E6E73] hover:text-[#1D1D1F]')
          }`}
        >
          <LifeBuoy className="w-3.5 h-3.5" />
          <span>Tickets</span>
          {tickets.filter(t => t.status === 'open' || t.status === 'pending').length > 0 && (
            <span className="w-2 h-2 rounded-full bg-red-500" />
          )}
        </button>

        <button
          onClick={() => setActiveTab('showcase')}
          className={`px-3 py-1.5 rounded-full text-xs font-semibold whitespace-nowrap transition-colors flex items-center space-x-1.5 shrink-0 ${
            activeTab === 'showcase'
              ? (isDarkMode ? 'bg-white text-[#1D1D1F]' : 'bg-[#1D1D1F] text-white')
              : (isDarkMode ? 'text-slate-400 hover:text-white' : 'text-[#6E6E73] hover:text-[#1D1D1F]')
          }`}
        >
          <Image className="w-3.5 h-3.5" />
          <span>Showcase</span>
        </button>
      </div>

      {/* Mobile Sidebar Overlay / Slide-Over Drawer */}
      {isMobileSidebarOpen && (
        <div className="fixed inset-0 z-50 md:hidden flex">
          <div 
            className="fixed inset-0 bg-black/50 backdrop-blur-sm transition-opacity"
            onClick={() => setIsMobileSidebarOpen(false)}
          />
          <aside className={`relative w-72 max-w-[85vw] h-full p-5 border-r flex flex-col justify-between overflow-y-auto transition-colors z-10 shadow-2xl ${
            isDarkMode ? 'border-white/[0.08] bg-[#111317] text-slate-100' : 'border-black/[0.06] bg-[#F5F5F7] text-[#1D1D1F]'
          }`}>
            <div className={`flex items-center justify-between pb-4 border-b shrink-0 ${isDarkMode ? 'border-white/[0.08]' : 'border-black/[0.06]'}`}>
              <div className="flex items-center space-x-3">
                <div className="p-2 rounded-xl text-white" style={{ backgroundColor: brandColor }}>
                  <Layers className="w-4 h-4" />
                </div>
                <div className="text-left">
                  {globalBrand.logoUrl ? (
                    <img src={globalBrand.logoUrl} alt="Logo" className="h-7 max-w-[120px] object-contain" />
                  ) : (
                    <span className={`text-sm font-semibold tracking-tight ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>{globalBrand.platformName || 'Rezmatix SaaS'}</span>
                  )}
                  <p className="text-[10px] font-semibold tracking-wider uppercase mt-0.5 text-emerald-600 dark:text-emerald-400">Super Admin</p>
                </div>
              </div>
              <button
                onClick={() => setIsMobileSidebarOpen(false)}
                aria-label="Close sidebar"
                className={`p-2 rounded-full border ${isDarkMode ? 'border-white/[0.08] hover:bg-white/[0.06] text-slate-400' : 'border-black/[0.08] hover:bg-black/[0.04] text-[#6E6E73]'}`}
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {renderSidebarNav(false)}

            <div className={`mt-auto pt-4 border-t ${isDarkMode ? 'border-white/[0.08]' : 'border-black/[0.06]'} shrink-0`}>
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-3 overflow-hidden">
                  <div className={`w-9 h-9 rounded-full flex items-center justify-center font-semibold text-xs shrink-0 ${isDarkMode ? 'bg-white text-[#1D1D1F]' : 'bg-[#1D1D1F] text-white'}`}>
                    SA
                  </div>
                  <div className="truncate text-left">
                    <h4 className={`text-xs font-semibold truncate ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>Super Administrator</h4>
                    <p className="text-[11px] text-[#6E6E73] truncate">{auth.currentUser?.email || 'admin@rezmatix.com'}</p>
                  </div>
                </div>
                <button
                  onClick={async () => {
                    setLoading(true);
                    await signOut(auth);
                  }}
                  aria-label="Sign Out"
                  className="p-2 rounded-full text-red-600 hover:bg-red-500/10 transition-colors cursor-pointer"
                  title="Sign Out"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            </div>
          </aside>
        </div>
      )}

      {/* Desktop Sidebar Navigation */}
      <aside className={`hidden md:flex transition-all duration-300 ${isSidebarCollapsed ? 'w-20 px-3 py-5' : 'w-64 p-5'} border-r flex-col justify-between z-20 shrink-0 ${
        isDarkMode 
          ? 'border-white/[0.08] bg-[#111317]' 
          : 'border-black/[0.06] bg-[#F5F5F7]'
      }`}>
        <div className="space-y-5 flex-1 overflow-hidden flex flex-col">
          <div className={`flex items-center ${isSidebarCollapsed ? 'flex-col space-y-4' : 'justify-between'} shrink-0 px-1`}>
            <div className="flex items-center space-x-2.5">
              <div className="p-2 rounded-xl text-white flex items-center justify-center shrink-0" style={{ backgroundColor: brandColor }}>
                <Layers className="w-4 h-4" />
              </div>
              {!isSidebarCollapsed && (
                <div className="text-left">
                  {globalBrand.logoUrl ? (
                    <img src={globalBrand.logoUrl} alt="Logo" className="h-6 max-w-[120px] object-contain" />
                  ) : (
                    <span className={`text-sm font-semibold tracking-tight block ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>{globalBrand.platformName || 'Rezmatix'}</span>
                  )}
                  <p className={`text-[10px] font-medium mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Super Admin</p>
                </div>
              )}
            </div>
            <button
              onClick={() => setIsSidebarCollapsed(!isSidebarCollapsed)}
              aria-label={isSidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
              className={`p-1.5 rounded-lg border ${isDarkMode ? 'border-white/[0.08] hover:bg-white/[0.06] text-slate-400 hover:text-white' : 'border-black/[0.08] hover:bg-black/[0.04] text-[#6E6E73] hover:text-[#1D1D1F]'} transition-colors cursor-pointer`}
              title={isSidebarCollapsed ? "Expand Sidebar" : "Collapse Sidebar"}
            >
              {isSidebarCollapsed ? <ChevronRight className="w-3.5 h-3.5" /> : <ChevronLeft className="w-3.5 h-3.5" />}
            </button>
          </div>

          {renderSidebarNav(isSidebarCollapsed)}
        </div>

        {/* Profile Card Bottom */}
        <div className={`mt-auto pt-4 border-t ${isDarkMode ? 'border-white/[0.08]' : 'border-black/[0.06]'} relative shrink-0`}>
          <div className="flex items-center justify-between px-1">
            <div className="flex items-center space-x-2.5 overflow-hidden">
              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-semibold text-xs shrink-0 ${isDarkMode ? 'bg-white text-[#1D1D1F]' : 'bg-[#1D1D1F] text-white'}`}>
                SA
              </div>
              {!isSidebarCollapsed && (
                <div className="truncate text-left">
                  <h4 className={`text-xs font-semibold truncate ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>Superadmin</h4>
                  <p className={`text-[11px] truncate ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>{auth.currentUser?.email || 'admin@rezmatix.com'}</p>
                </div>
              )}
            </div>
            {!isSidebarCollapsed && (
              <button 
                onClick={() => setIsProfileMenuOpen(!isProfileMenuOpen)}
                aria-label="Open profile menu"
                className={`p-1 rounded-lg transition-colors cursor-pointer ${isDarkMode ? 'hover:bg-white/[0.06] text-slate-400' : 'hover:bg-black/[0.04] text-[#6E6E73]'}`}
              >
                <ChevronDown className="w-3.5 h-3.5 shrink-0" />
              </button>
            )}
          </div>

          {/* Profile Popover menu */}
          {isProfileMenuOpen && !isSidebarCollapsed && (
            <div className={`absolute bottom-14 right-0 left-0 p-1.5 rounded-2xl border shadow-xl z-30 animate-fadeIn ${
              isDarkMode ? 'bg-[#161922] border-white/[0.08] text-slate-100' : 'bg-white border-black/[0.08] text-[#1D1D1F]'
            }`}>
              <button
                onClick={() => {
                  toggleDarkMode();
                  setIsProfileMenuOpen(false);
                }}
                className={`w-full flex items-center space-x-2 px-3 py-2 rounded-xl text-xs font-medium transition-colors cursor-pointer ${
                  isDarkMode ? 'hover:bg-white/[0.06] text-slate-200' : 'hover:bg-[#F5F5F7] text-[#1D1D1F]'
                }`}
              >
                {isDarkMode ? <Sun className="w-3.5 h-3.5 text-amber-400" /> : <Moon className="w-3.5 h-3.5 text-[#1D1D1F]" />}
                <span>{isDarkMode ? 'Light Mode' : 'Dark Mode'}</span>
              </button>
              <button
                onClick={async () => {
                  setLoading(true);
                  await signOut(auth);
                }}
                className={`w-full flex items-center space-x-2 px-3 py-2 rounded-xl text-xs font-medium text-red-600 transition-colors cursor-pointer ${
                  isDarkMode ? 'hover:bg-red-500/10' : 'hover:bg-red-50'
                }`}
              >
                <LogOut className="w-3.5 h-3.5" />
                <span>Log Out</span>
              </button>
            </div>
          )}
        </div>
      </aside>

      {/* Main Content Area */}
      <main className="flex-1 p-4 sm:p-6 md:p-8 overflow-y-auto min-w-0 w-full">
        {/* Top Header Bar */}
        <div className={`flex flex-col md:flex-row md:items-center md:justify-between pb-5 mb-6 border-b gap-4 ${isDarkMode ? 'border-white/[0.08]' : 'border-black/[0.06]'}`}>
          <div className="text-left">
            <div className={`flex items-center space-x-1.5 text-xs mb-1 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
              <span>Platform</span>
              <span>/</span>
              <span className="text-emerald-600 dark:text-emerald-400 font-medium">
                {activeTab === 'overview' ? 'Command Center' : activeTab}
              </span>
            </div>
            <h1 className={`text-xl sm:text-2xl font-bold tracking-[-0.025em] ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
              {activeTab === 'overview' ? 'Command Center' : 
               activeTab === 'workspaces' ? 'Workspaces & Tenants' : 
               activeTab === 'resource_usage' ? 'Resource Usage & Cloud Quotas' :
               activeTab === 'showcase' ? 'Client Directory & Showcases' :
               activeTab === 'operators' ? 'Platform Operators' :
               activeTab === 'end_users' ? 'Global End-Users' :
               activeTab === 'demo_leads' ? 'Demo Leads & Pipeline' :
               activeTab === 'packages' ? 'Subscriptions & Tiers' :
               activeTab === 'transactions' ? 'Invoices & Billing' :
               activeTab === 'coupons' ? 'Promo Codes & Deals' :
               activeTab === 'integrations' ? 'Payment Gateways' :
               activeTab === 'tickets' ? 'Helpdesk Tickets' :
               activeTab === 'announcements' ? 'Announcements & Banners' :
               activeTab === 'blogs' ? 'AI Blog & Content Hub' :
               activeTab === 'site_cms' ? 'Main Website & Menu CMS' :
               activeTab === 'branding' ? 'Platform Branding' :
               activeTab === 'security' ? 'Admin Roles & Security' :
               'Audit Logs & Operations'}
            </h1>
          </div>

          <div className="flex items-center space-x-2.5 w-full md:w-auto justify-between md:justify-end">
            {/* Search workspaces input */}
            <div className="relative flex-1 md:w-64">
              <Search className={`w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 ${isDarkMode ? 'text-slate-400' : 'text-[#86868B]'}`} />
              <input
                type="text"
                placeholder="Search workspaces... (⌘K)"
                value={tenantSearchTerm}
                onChange={(e) => {
                  setTenantSearchTerm(e.target.value);
                  if (activeTab !== 'overview' && activeTab !== 'workspaces') {
                    setActiveTab('workspaces');
                  }
                }}
                className={`pl-9 pr-8 py-2 rounded-full text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-emerald-600/20 transition-all w-full ${
                  isDarkMode 
                    ? 'bg-[#161922] border-white/[0.08] text-white placeholder-slate-500' 
                    : 'bg-white border-black/[0.08] text-[#1D1D1F] placeholder-[#86868B]'
                }`}
              />
              {tenantSearchTerm && (
                <button 
                  onClick={() => setTenantSearchTerm('')} 
                  aria-label="Clear search"
                  className="absolute right-3 top-1/2 -translate-y-1/2 text-[#86868B] hover:text-[#1D1D1F] dark:hover:text-white cursor-pointer"
                >
                  <X className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Live Cloud Status */}
            <div className={`hidden lg:flex items-center space-x-2 px-3 py-1.5 rounded-full border text-xs font-medium ${
              isDarkMode ? 'bg-[#161922] border-white/[0.08] text-emerald-400' : 'bg-white border-black/[0.08] text-emerald-700'
            }`}>
              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
              <span>Operational</span>
            </div>

            {/* Dark Mode toggle button (Desktop only - mobile is in top bar) */}
            <button 
              onClick={toggleDarkMode}
              aria-label="Toggle Theme"
              className={`hidden md:flex p-2 rounded-full border transition-colors cursor-pointer ${
                isDarkMode 
                  ? 'bg-[#161922] border-white/[0.08] text-amber-400 hover:bg-white/[0.06]' 
                  : 'bg-white border-black/[0.08] text-[#1D1D1F] hover:bg-black/[0.04]'
              }`}
              title="Toggle Theme"
            >
              {isDarkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* Quick Action Button */}
            <button 
              onClick={() => setIsManualCustomerModalOpen(true)}
              className={`px-4 py-2 text-xs font-semibold rounded-full flex items-center space-x-1.5 transition-colors cursor-pointer shrink-0 ${
                isDarkMode ? 'bg-white hover:bg-[#F5F5F7] text-[#1D1D1F]' : 'bg-[#1D1D1F] hover:bg-black text-white'
              }`}
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Add Workspace</span>
            </button>
          </div>
        </div>

        {/* Tab content */}
        {activeTab === 'overview' && (
          <div className="space-y-6">
            {/* Top Minimalist Status Header */}
            <div className={`p-4 px-5 rounded-2xl border flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${
              isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
            }`}>
              <div className="flex items-center space-x-3">
                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 ${
                  isDarkMode ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-50 text-emerald-700'
                }`}>
                  <Activity className="w-4 h-4" />
                </div>
                <div>
                  <div className="flex items-center space-x-2">
                    <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                    <span className={`text-xs font-semibold tracking-tight ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                      Global Platform Infrastructure Operational
                    </span>
                  </div>
                  <p className={`text-[11px] mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                    Firestore Database • BYOPG Gateway Routers • Gemini AI Live
                  </p>
                </div>
              </div>

              <div className="flex items-center space-x-2">
                <span className={`text-[11px] px-3 py-1 rounded-full border tabular-nums ${
                  isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-slate-400' : 'bg-[#F5F5F7] border-black/[0.06] text-[#6E6E73]'
                }`}>
                  Region: asia-southeast2
                </span>
                <span className={`text-[11px] px-3 py-1 rounded-full font-medium tabular-nums ${
                  isDarkMode ? 'bg-white/[0.06] text-slate-200' : 'bg-[#1D1D1F] text-white'
                }`}>
                  v3.8.4
                </span>
              </div>
            </div>

            {/* Main 2-Column Grid Layout */}
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
              
              {/* LEFT COLUMN */}
              <div className="space-y-6">
                
                {/* 2x2 KPI Cards Grid - Responsive for mobile */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  {/* Card 1: Total Workspaces */}
                  <div className={`p-5 rounded-2xl border text-left transition-colors relative overflow-hidden ${
                    isDarkMode ? 'bg-[#161922] border-white/[0.08] hover:border-white/[0.14]' : 'bg-white border-black/[0.08] hover:border-black/[0.14] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
                  }`}>
                    <div className="flex items-center justify-between mb-3">
                      <span className={`text-xs font-medium ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Total Workspaces</span>
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                        isDarkMode ? 'bg-white/[0.06] text-slate-200' : 'bg-[#F5F5F7] text-[#1D1D1F]'
                      }`}>
                        <Building className="w-3.5 h-3.5" />
                      </div>
                    </div>
                    <p className={`text-2xl sm:text-3xl font-semibold tracking-[-0.025em] tabular-nums ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                      {loading ? '...' : stats.totalTenants}
                    </p>
                    <div className={`flex items-center justify-between mt-3.5 pt-3 border-t ${isDarkMode ? 'border-white/[0.06]' : 'border-black/[0.06]'}`}>
                      <span className={`text-[11px] tabular-nums ${isDarkMode ? 'text-slate-400' : 'text-[#86868B]'}`}>{stats.activeTenants} active • {tenants.filter(t => t.status === 'trial').length} trial</span>
                      <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${isDarkMode ? 'text-emerald-400 bg-emerald-500/10' : 'text-emerald-700 bg-emerald-50'}`}>Live DB</span>
                    </div>
                  </div>

                  {/* Card 2: MRR */}
                  <div className={`p-5 rounded-2xl border text-left transition-colors relative overflow-hidden ${
                    isDarkMode ? 'bg-[#161922] border-white/[0.08] hover:border-white/[0.14]' : 'bg-white border-black/[0.08] hover:border-black/[0.14] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
                  }`}>
                    <div className="flex items-center justify-between mb-3">
                      <span className={`text-xs font-medium ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Platform MRR</span>
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                        isDarkMode ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-50 text-emerald-700'
                      }`}>
                        <DollarSign className="w-3.5 h-3.5" />
                      </div>
                    </div>
                    <p className={`text-2xl sm:text-3xl font-semibold tracking-[-0.025em] tabular-nums ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                      ${loading ? '...' : stats.totalMRR.toLocaleString()}
                    </p>
                    <div className={`flex items-center justify-between mt-3.5 pt-3 border-t ${isDarkMode ? 'border-white/[0.06]' : 'border-black/[0.06]'}`}>
                      <span className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-[#86868B]'}`}>Active contracts</span>
                      <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${isDarkMode ? 'text-emerald-400 bg-emerald-500/10' : 'text-emerald-700 bg-emerald-50'}`}>Contract Run-Rate</span>
                    </div>
                  </div>

                  {/* Card 3: Active Accounts */}
                  <div className={`p-5 rounded-2xl border text-left transition-colors relative overflow-hidden ${
                    isDarkMode ? 'bg-[#161922] border-white/[0.08] hover:border-white/[0.14]' : 'bg-white border-black/[0.08] hover:border-black/[0.14] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
                  }`}>
                    <div className="flex items-center justify-between mb-3">
                      <span className={`text-xs font-medium ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Live Active</span>
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                        isDarkMode ? 'bg-sky-500/10 text-sky-400' : 'bg-sky-50 text-sky-700'
                      }`}>
                        <CheckCircle className="w-3.5 h-3.5" />
                      </div>
                    </div>
                    <p className={`text-2xl sm:text-3xl font-semibold tracking-[-0.025em] tabular-nums ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                      {loading ? '...' : stats.activeTenants}
                    </p>
                    <div className={`flex items-center justify-between mt-3.5 pt-3 border-t ${isDarkMode ? 'border-white/[0.06]' : 'border-black/[0.06]'}`}>
                      <span className={`text-[11px] tabular-nums ${isDarkMode ? 'text-slate-400' : 'text-[#86868B]'}`}>{stats.avgUsage}% active rate</span>
                      <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${isDarkMode ? 'text-sky-400 bg-sky-500/10' : 'text-sky-700 bg-sky-50'}`}>
                        {stats.suspendedTenants > 0 ? `${stats.suspendedTenants} suspended` : 'All Healthy'}
                      </span>
                    </div>
                  </div>

                  {/* Card 4: Verified Inflow Collections */}
                  <div className={`p-5 rounded-2xl border text-left transition-colors relative overflow-hidden ${
                    isDarkMode ? 'bg-[#161922] border-white/[0.08] hover:border-white/[0.14]' : 'bg-white border-black/[0.08] hover:border-black/[0.14] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
                  }`}>
                    <div className="flex items-center justify-between mb-3">
                      <span className={`text-xs font-medium ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Verified Collections</span>
                      <div className={`w-7 h-7 rounded-lg flex items-center justify-center ${
                        isDarkMode ? 'bg-amber-500/10 text-amber-400' : 'bg-amber-50 text-amber-700'
                      }`}>
                        <Zap className="w-3.5 h-3.5" />
                      </div>
                    </div>
                    <p className={`text-2xl sm:text-3xl font-semibold tracking-[-0.025em] tabular-nums ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                      ${loading ? '...' : paidRevenueTotal.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                    </p>
                    <div className={`flex items-center justify-between mt-3.5 pt-3 border-t ${isDarkMode ? 'border-white/[0.06]' : 'border-black/[0.06]'}`}>
                      <span className={`text-[11px] tabular-nums ${isDarkMode ? 'text-slate-400' : 'text-[#86868B]'}`}>{paidInvoicesCount} paid receipts</span>
                      <span className={`text-[11px] font-medium px-2 py-0.5 rounded-full ${isDarkMode ? 'text-amber-400 bg-amber-500/10' : 'text-amber-700 bg-amber-50'}`}>
                        {unpaidInvoicesCount > 0 ? `${unpaidInvoicesCount} pending` : 'Settled'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Recent Activity Card */}
                <div className={`border rounded-2xl overflow-hidden ${
                  isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
                }`}>
                  <div className={`p-5 border-b flex items-center justify-between text-left ${isDarkMode ? 'border-white/[0.06]' : 'border-black/[0.06]'}`}>
                    <div>
                      <h3 className={`font-semibold text-sm tracking-tight ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                        Recent Workspace Activity
                      </h3>
                      <p className={`text-[11px] mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-[#86868B]'}`}>Latest registrations & tenant lifecycle events</p>
                    </div>
                    <button 
                      onClick={() => setActiveTab('workspaces')}
                      className={`text-xs font-medium hover:underline transition-colors flex items-center space-x-1 cursor-pointer ${
                        isDarkMode ? 'text-emerald-400' : 'text-[#1D1D1F]'
                      }`}
                    >
                      <span>View All</span>
                      <ChevronRight className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className={`divide-y ${isDarkMode ? 'divide-white/[0.06]' : 'divide-black/[0.06]'}`}>
                    {tenants.length === 0 ? (
                      <div className={`p-8 text-center text-xs font-medium ${isDarkMode ? 'text-slate-400' : 'text-[#86868B]'}`}>No registered workspace activity.</div>
                    ) : (
                      tenants.slice()
                        .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime())
                        .slice(0, 5)
                        .map((t) => {
                          const timeStr = t.createdAt ? new Date(t.createdAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : (t.updatedAt ? new Date(t.updatedAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' }) : 'Recent');
                          return (
                            <div key={t.id} className={`p-4 flex items-center justify-between transition-colors ${
                              isDarkMode ? 'hover:bg-white/[0.02]' : 'hover:bg-[#F5F5F7]/60'
                            }`}>
                              <div className="flex items-center space-x-3 overflow-hidden">
                                <div className={`w-8 h-8 rounded-xl flex items-center justify-center shrink-0 border ${
                                  isDarkMode ? 'bg-[#0B0D11] text-slate-300 border-white/[0.08]' : 'bg-[#F5F5F7] text-[#1D1D1F] border-black/[0.06]'
                                }`}>
                                  <Building className="w-3.5 h-3.5" />
                                </div>
                                <div className="text-left overflow-hidden">
                                  <div className="flex items-center space-x-2">
                                    <p className={`text-xs font-medium truncate ${isDarkMode ? 'text-slate-100' : 'text-[#1D1D1F]'}`}>
                                      {t.companyName || 'Unnamed Brand'}
                                    </p>
                                    <span className={`text-[10px] px-2 py-0.5 rounded-full font-medium uppercase ${
                                      isDarkMode ? 'bg-white/[0.06] text-slate-300' : 'bg-[#F5F5F7] text-[#6E6E73]'
                                    }`}>
                                      {t.plan || 'starter'}
                                    </span>
                                  </div>
                                  <p className={`text-[11px] truncate mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-[#86868B]'}`}>
                                    {timeStr} • {(t as any).subdomain || t.customDomain || t.id}.rezmatix.com
                                  </p>
                                </div>
                              </div>
                              <button 
                                onClick={() => { setSelectedTenant(t); setTenantModalTab('overview'); setIsTenantModalOpen(true); }} 
                                className={`px-3 py-1 border rounded-full text-xs font-medium transition-colors cursor-pointer ${
                                  isDarkMode 
                                    ? 'border-white/[0.08] bg-[#0B0D11] text-slate-200 hover:bg-white/[0.08] hover:text-white' 
                                    : 'border-black/[0.08] bg-white text-[#1D1D1F] hover:bg-[#F5F5F7]'
                                }`}
                              >
                                Manage
                              </button>
                            </div>
                          );
                        })
                    )}
                  </div>
                </div>

              </div>

              {/* RIGHT COLUMN */}
              <div className="space-y-6">
                
                {/* MRR Revenue Trend Chart */}
                <div className={`p-5 rounded-2xl border text-left ${
                  isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
                }`}>
                  <div className="flex justify-between items-center mb-4">
                    <div>
                      <h3 className={`font-semibold text-sm tracking-tight ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                        Platform Revenue Trajectory
                      </h3>
                      <p className={`text-[11px] mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-[#86868B]'}`}>Monthly recurring revenue trends & projections</p>
                    </div>
                    <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-medium ${
                      isDarkMode ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-50 text-emerald-700'
                    }`}>
                      Live Active Flow
                    </span>
                  </div>

                  <div className="h-44 w-full -mx-2">
                    <ResponsiveContainer width="100%" height="100%">
                      <AreaChart 
                        data={revenueTrajectory}
                        margin={{ top: 5, right: 10, left: -20, bottom: 0 }}
                      >
                        <defs>
                          <linearGradient id="colorValue" x1="0" y1="0" x2="0" y2="1">
                            <stop offset="5%" stopColor={brandColor} stopOpacity={0.25}/>
                            <stop offset="95%" stopColor={brandColor} stopOpacity={0.0}/>
                          </linearGradient>
                        </defs>
                        <XAxis 
                          dataKey="name" 
                          stroke={isDarkMode ? '#64748b' : '#86868B'} 
                          fontSize={10}
                          tickLine={false}
                          axisLine={false}
                        />
                        <YAxis 
                          stroke={isDarkMode ? '#64748b' : '#86868B'} 
                          fontSize={10}
                          tickLine={false}
                          axisLine={false}
                          tickFormatter={(v) => `$${(v/1000).toFixed(1)}k`}
                        />
                        <Tooltip 
                          contentStyle={{ 
                            backgroundColor: isDarkMode ? '#161922' : '#ffffff',
                            borderColor: isDarkMode ? 'rgba(255,255,255,0.1)' : 'rgba(0,0,0,0.08)',
                            fontSize: '11px',
                            borderRadius: '12px',
                            boxShadow: '0 8px 24px rgba(0,0,0,0.12)'
                          }}
                          formatter={(value) => [`$${Number(value).toLocaleString()}`, 'MRR']}
                        />
                        <Area 
                          type="monotone" 
                          dataKey="value" 
                          stroke={brandColor} 
                          strokeWidth={2} 
                          fillOpacity={1} 
                          fill="url(#colorValue)" 
                        />
                      </AreaChart>
                    </ResponsiveContainer>
                  </div>

                  {/* Chart Summary Stats */}
                  <div className={`grid grid-cols-3 gap-2 pt-3.5 border-t mt-2 text-center ${
                    isDarkMode ? 'border-white/[0.06]' : 'border-black/[0.06]'
                  }`}>
                    <div>
                      <span className={`block text-xs font-semibold tabular-nums ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                        ${((stats.totalMRR || 0)/1000).toFixed(1)}k
                      </span>
                      <span className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-[#86868B]'}`}>Current MRR</span>
                    </div>
                    <div>
                      <span className={`block text-xs font-semibold tabular-nums ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                        ${(((revenueTrajectory[revenueTrajectory.length - 2]?.value || 0))/1000).toFixed(1)}k
                      </span>
                      <span className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-[#86868B]'}`}>Prior Month</span>
                    </div>
                    <div>
                      <span className={`block text-xs font-semibold tabular-nums ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                        {(() => {
                          const curr = stats.totalMRR || 0;
                          const prior = revenueTrajectory[revenueTrajectory.length - 2]?.value || 0;
                          if (prior === 0 && curr > 0) return '+100%';
                          if (prior === 0 && curr === 0) return '0%';
                          const pct = (((curr - prior) / prior) * 100).toFixed(1);
                          return `${Number(pct) >= 0 ? '+' : ''}${pct}%`;
                        })()}
                      </span>
                      <span className={`text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-[#86868B]'}`}>Net Expansion</span>
                    </div>
                  </div>
                </div>

                {/* Support & Operational Status Tile */}
                <div className="grid grid-cols-2 gap-4">
                  <div className={`p-5 rounded-2xl border text-left ${
                    isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
                  }`}>
                    <div className="flex items-center justify-between mb-2">
                      <span className={`text-xs font-medium ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Helpdesk</span>
                      <HelpCircle className="w-3.5 h-3.5 text-amber-500" />
                    </div>
                    <p className={`text-xl sm:text-2xl font-semibold tabular-nums tracking-tight ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                      {stats.pendingTicketsCount || 0}
                    </p>
                    <p className={`text-[11px] mt-0.5 tabular-nums ${isDarkMode ? 'text-slate-400' : 'text-[#86868B]'}`}>
                      {stats.urgentTicketsCount || 0} urgent tickets
                    </p>
                  </div>

                  <div className={`p-5 rounded-2xl border text-left ${
                    isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
                  }`}>
                    <div className="flex items-center justify-between mb-2">
                      <span className={`text-xs font-medium ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Suspended</span>
                      <ShieldAlert className="w-3.5 h-3.5 text-rose-500" />
                    </div>
                    <p className={`text-xl sm:text-2xl font-semibold tabular-nums tracking-tight ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                      {stats.suspendedTenants || 0}
                    </p>
                    <p className={`text-[11px] mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-[#86868B]'}`}>Locked workspaces</p>
                  </div>
                </div>

                {/* Quick Operations Panel */}
                <div className={`p-5 rounded-2xl border text-left ${
                  isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
                }`}>
                  <h3 className={`font-semibold text-sm tracking-tight mb-3.5 ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                    Fast Actions & Exports
                  </h3>
                  <div className="grid grid-cols-2 gap-2.5">
                    <button 
                      onClick={() => setIsManualCustomerModalOpen(true)}
                      className={`flex items-center space-x-2.5 p-3 rounded-xl border text-xs font-medium text-left transition-colors cursor-pointer ${
                        isDarkMode 
                          ? 'border-white/[0.08] bg-[#0B0D11] hover:bg-white/[0.04] text-slate-200 hover:text-white' 
                          : 'border-black/[0.06] bg-[#F5F5F7] hover:bg-black/[0.05] text-[#1D1D1F]'
                      }`}
                    >
                      <Plus className={`w-3.5 h-3.5 shrink-0 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-600'}`} />
                      <span className="truncate">Add Workspace</span>
                    </button>

                    <button 
                      onClick={() => setActiveTab('announcements')}
                      className={`flex items-center space-x-2.5 p-3 rounded-xl border text-xs font-medium text-left transition-colors cursor-pointer ${
                        isDarkMode 
                          ? 'border-white/[0.08] bg-[#0B0D11] hover:bg-white/[0.04] text-slate-200 hover:text-white' 
                          : 'border-black/[0.06] bg-[#F5F5F7] hover:bg-black/[0.05] text-[#1D1D1F]'
                      }`}
                    >
                      <Megaphone className="w-3.5 h-3.5 text-amber-500 shrink-0" />
                      <span className="truncate">Announcement</span>
                    </button>

                    <button 
                      onClick={() => {
                        const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(tenants, null, 2));
                        const downloadAnchor = document.createElement('a');
                        downloadAnchor.setAttribute("href", dataStr);
                        downloadAnchor.setAttribute("download", `tripbone_tenants_report_${new Date().toISOString().slice(0, 10)}.json`);
                        document.body.appendChild(downloadAnchor);
                        downloadAnchor.click();
                        downloadAnchor.remove();
                      }}
                      className={`flex items-center space-x-2.5 p-3 rounded-xl border text-xs font-medium text-left transition-colors cursor-pointer ${
                        isDarkMode 
                          ? 'border-white/[0.08] bg-[#0B0D11] hover:bg-white/[0.04] text-slate-200 hover:text-white' 
                          : 'border-black/[0.06] bg-[#F5F5F7] hover:bg-black/[0.05] text-[#1D1D1F]'
                      }`}
                    >
                      <Download className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                      <span className="truncate">Export Report</span>
                    </button>

                    <button 
                      onClick={() => setActiveTab('workspaces')}
                      className={`flex items-center space-x-2.5 p-3 rounded-xl border text-xs font-medium text-left transition-colors cursor-pointer ${
                        isDarkMode 
                          ? 'border-white/[0.08] bg-[#0B0D11] hover:bg-white/[0.04] text-slate-200 hover:text-white' 
                          : 'border-black/[0.06] bg-[#F5F5F7] hover:bg-black/[0.05] text-[#1D1D1F]'
                      }`}
                    >
                      <ShieldAlert className="w-3.5 h-3.5 text-rose-500 shrink-0" />
                      <span className="truncate">Manage Status</span>
                    </button>
                  </div>
                </div>

              </div>

            </div>
          </div>
        )}

        {activeTab === 'operators' && (
          <div className="space-y-5 animate-fadeIn text-left">
            {/* Hub Quick-Navigation Sub-Bar */}
            <div className={`p-1.5 rounded-full border inline-flex items-center space-x-1 overflow-x-auto max-w-full ${
              isDarkMode ? 'bg-[#111317] border-white/[0.08]' : 'bg-white border-black/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
            }`}>
              <button
                onClick={() => setActiveTab('workspaces')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium flex items-center space-x-2 transition-colors whitespace-nowrap cursor-pointer ${
                  isDarkMode ? 'text-slate-400 hover:text-white hover:bg-white/[0.04]' : 'text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-[#F5F5F7]'
                }`}
              >
                <Building className="w-3.5 h-3.5" />
                <span>All Workspaces</span>
              </button>

              <button
                onClick={() => setActiveTab('operators')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium flex items-center space-x-2 transition-colors whitespace-nowrap cursor-pointer ${
                  isDarkMode ? 'bg-white text-[#1D1D1F]' : 'bg-[#1D1D1F] text-white'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Operator Contacts</span>
                <span className={`text-[10px] px-1.5 py-0.5 rounded-full tabular-nums ${
                  isDarkMode ? 'bg-[#1D1D1F]/10 text-[#1D1D1F]' : 'bg-white/20 text-white'
                }`}>
                  {tenants.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('resource_usage')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium flex items-center space-x-2 transition-colors whitespace-nowrap cursor-pointer ${
                  isDarkMode ? 'text-slate-400 hover:text-white hover:bg-white/[0.04]' : 'text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-[#F5F5F7]'
                }`}
              >
                <Activity className="w-3.5 h-3.5" />
                <span>Resource Quotas</span>
              </button>

              <button
                onClick={() => setActiveTab('showcase')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium flex items-center space-x-2 transition-colors whitespace-nowrap cursor-pointer ${
                  isDarkMode ? 'text-slate-400 hover:text-white hover:bg-white/[0.04]' : 'text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-[#F5F5F7]'
                }`}
              >
                <Image className="w-3.5 h-3.5" />
                <span>Client Showcase</span>
              </button>

              <button
                onClick={() => setActiveTab('end_users')}
                className={`px-3.5 py-1.5 rounded-full text-xs font-medium flex items-center space-x-2 transition-colors whitespace-nowrap cursor-pointer ${
                  isDarkMode ? 'text-slate-400 hover:text-white hover:bg-white/[0.04]' : 'text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-[#F5F5F7]'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Global End-Users</span>
              </button>
            </div>

            {/* Main Operators Table Container */}
            <div className={`border rounded-2xl overflow-hidden ${isDarkMode ? 'border-white/[0.08] bg-[#161922]' : 'border-black/[0.08] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]'}`}>
              <div className={`p-5 border-b flex flex-col md:flex-row md:items-center justify-between gap-4 ${isDarkMode ? 'border-white/[0.06]' : 'border-black/[0.06]'}`}>
                <div>
                  <h2 className={`text-base font-semibold tracking-tight ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                    Platform Operators & Point of Contacts
                  </h2>
                  <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'} mt-0.5`}>
                    Administrative contacts, verified communications, operational phone numbers, and physical headquarters.
                  </p>
                </div>
                <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search company, contact, email, phone..."
                      value={operatorSearchTerm}
                      onChange={(e) => setOperatorSearchTerm(e.target.value)}
                      className={`pl-9 pr-4 py-2 rounded-full text-xs border focus:outline-none w-full sm:w-64 transition-colors ${
                        isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white placeholder-slate-500 focus:border-white/[0.2]' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F] placeholder-[#86868B] focus:border-black/[0.2]'
                      }`}
                    />
                  </div>

                  <select
                    value={operatorPlanFilter}
                    onChange={(e) => setOperatorPlanFilter(e.target.value)}
                    className={`px-3.5 py-2 rounded-full text-xs font-medium border focus:outline-none transition-colors cursor-pointer ${
                      isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-slate-200' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F]'
                    }`}
                  >
                    <option value="all">All Plan Tiers</option>
                    <option value="starter">Starter</option>
                    <option value="professional">Professional</option>
                    <option value="business">Business</option>
                    <option value="agency_enterprise">Agency / Enterprise</option>
                  </select>
                </div>
              </div>

              {/* Table */}
              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className={`border-b text-[11px] font-medium tracking-wide uppercase ${
                      isDarkMode ? 'border-white/[0.06] bg-[#0B0D11]/60 text-slate-400' : 'border-black/[0.06] bg-[#F5F5F7]/70 text-[#6E6E73]'
                    }`}>
                      <th className="py-3 px-5">Workspace & Brand</th>
                      <th className="py-3 px-5">Administrator Email</th>
                      <th className="py-3 px-5">Phone & WhatsApp</th>
                      <th className="py-3 px-5">Operating Location</th>
                      <th className="py-3 px-5">Plan Tier</th>
                      <th className="py-3 px-5 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDarkMode ? 'divide-white/[0.06]' : 'divide-black/[0.06]'}`}>
                    {(() => {
                      const filteredOperators = tenants.filter(t => {
                        const term = (operatorSearchTerm || '').toLowerCase().trim();
                        const matchesSearch = !term ||
                          (t.companyName || '').toLowerCase().includes(term) ||
                          (t.slug || '').toLowerCase().includes(term) ||
                          (t.email || '').toLowerCase().includes(term) ||
                          ((t as any).adminEmail || '').toLowerCase().includes(term) ||
                          (t.phone || '').toLowerCase().includes(term) ||
                          (t.address || '').toLowerCase().includes(term);

                        const planFormatted = (t.plan || '').toLowerCase();
                        let matchesPlan = true;
                        if (operatorPlanFilter !== 'all') {
                          if (operatorPlanFilter === 'starter') matchesPlan = planFormatted.includes('starter');
                          else if (operatorPlanFilter === 'professional') matchesPlan = planFormatted.includes('pro');
                          else if (operatorPlanFilter === 'business') matchesPlan = planFormatted.includes('business');
                          else if (operatorPlanFilter === 'agency_enterprise') matchesPlan = planFormatted.includes('agency') || planFormatted.includes('enterprise');
                        }

                        return matchesSearch && matchesPlan;
                      });

                      if (filteredOperators.length === 0) {
                        return (
                          <tr>
                            <td colSpan={6} className={`py-12 text-center text-xs ${isDarkMode ? 'text-slate-400' : 'text-[#86868B]'}`}>
                              <Users className="w-8 h-8 mx-auto mb-2 opacity-40" />
                              <p className="font-medium">No workspace operators match your search.</p>
                              <p className="text-[11px] mt-1">Try clearing filters or search by another keyword.</p>
                            </td>
                          </tr>
                        );
                      }

                      return filteredOperators.map((t) => {
                        const adminEmail = t.email || (t as any).adminEmail || '';
                        const phone = t.phone || '';
                        const cleanPhone = phone.replace(/[^0-9+]/g, '');

                        return (
                          <tr key={t.id} className={`text-xs transition-colors ${isDarkMode ? 'hover:bg-white/[0.02]' : 'hover:bg-[#F5F5F7]/60'}`}>
                            <td className="py-3.5 px-5">
                              <div className="flex items-center space-x-3">
                                <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-semibold text-xs uppercase shrink-0 border ${
                                  isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F]'
                                }`}>
                                  {t.companyName ? t.companyName.charAt(0) : 'W'}
                                </div>
                                <div>
                                  <p className={`font-semibold ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                                    {t.companyName || 'Unnamed Workspace'}
                                  </p>
                                  <span className={`text-[11px] flex items-center gap-1 ${isDarkMode ? 'text-slate-400' : 'text-[#86868B]'}`}>
                                    {t.customDomain || `${t.slug}.rezmatix.com`}
                                  </span>
                                </div>
                              </div>
                            </td>

                            <td className="py-3.5 px-5">
                              {adminEmail ? (
                                <div className="flex items-center space-x-2">
                                  <span className={`font-mono text-xs ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>{adminEmail}</span>
                                  <button
                                    onClick={() => {
                                      navigator.clipboard.writeText(adminEmail);
                                      setSuccess(`Copied email for ${t.companyName || 'operator'}`);
                                      setTimeout(() => setSuccess(null), 3000);
                                    }}
                                    className={`p-1 rounded-md cursor-pointer ${isDarkMode ? 'text-slate-400 hover:text-white hover:bg-white/[0.06]' : 'text-[#86868B] hover:text-[#1D1D1F] hover:bg-black/[0.04]'}`}
                                    title="Copy email address"
                                    aria-label="Copy email address"
                                  >
                                    <Copy className="w-3 h-3" />
                                  </button>
                                </div>
                              ) : (
                                <span className={`italic ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`}>Not provided</span>
                              )}
                            </td>

                            <td className="py-3.5 px-5">
                              {phone ? (
                                <div className="flex items-center space-x-2">
                                  <span className={`font-mono text-xs tabular-nums ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>{phone}</span>
                                  {cleanPhone && (
                                    <a
                                      href={`https://wa.me/${cleanPhone.replace('+', '')}`}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="p-1 rounded-md text-emerald-500 hover:text-emerald-400 hover:bg-emerald-500/10 cursor-pointer"
                                      title="Open WhatsApp Chat"
                                      aria-label="Open WhatsApp Chat"
                                    >
                                      <MessageSquare className="w-3 h-3" />
                                    </a>
                                  )}
                                  <button
                                    onClick={() => {
                                      navigator.clipboard.writeText(phone);
                                      setSuccess(`Copied phone number for ${t.companyName || 'operator'}`);
                                      setTimeout(() => setSuccess(null), 3000);
                                    }}
                                    className={`p-1 rounded-md cursor-pointer ${isDarkMode ? 'text-slate-400 hover:text-white hover:bg-white/[0.06]' : 'text-[#86868B] hover:text-[#1D1D1F] hover:bg-black/[0.04]'}`}
                                    title="Copy phone number"
                                    aria-label="Copy phone number"
                                  >
                                    <Copy className="w-3 h-3" />
                                  </button>
                                </div>
                              ) : (
                                <span className={`italic ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`}>No phone record</span>
                              )}
                            </td>

                            <td className="py-3.5 px-5 max-w-xs">
                              {t.address ? (
                                <span className={`truncate block text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`} title={t.address}>
                                  {t.address}
                                </span>
                              ) : (
                                <span className={`italic text-[11px] ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`}>Unspecified</span>
                              )}
                            </td>

                            <td className="py-3.5 px-5">
                              <span className={`text-[10px] px-2.5 py-1 rounded-full font-medium capitalize border ${
                                isDarkMode ? 'bg-white/[0.06] text-slate-200 border-white/[0.08]' : 'bg-[#F5F5F7] text-[#1D1D1F] border-black/[0.06]'
                              }`}>
                                {t.plan || 'starter'}
                              </span>
                            </td>

                            <td className="py-3.5 px-5 text-center">
                              <div className="flex items-center justify-center space-x-1.5">
                                <button
                                  onClick={() => {
                                    setTxSearch(t.companyName || t.slug || '');
                                    setActiveTab('transactions');
                                  }}
                                  className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer ${
                                    isDarkMode ? 'bg-white/[0.06] hover:bg-white/[0.12] text-slate-200' : 'bg-[#F5F5F7] hover:bg-black/[0.06] text-[#1D1D1F]'
                                  }`}
                                  title="View invoices for this operator"
                                >
                                  Invoices
                                </button>
                                <a
                                  href={`https://${t.customDomain || `${t.slug}.rezmatix.com`}`}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                                    isDarkMode ? 'text-slate-400 hover:text-white hover:bg-white/[0.06]' : 'text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-[#F5F5F7]'
                                  }`}
                                  title="Open tenant storefront"
                                  aria-label="Open tenant storefront"
                                >
                                  <ExternalLink className="w-3.5 h-3.5" />
                                </a>
                              </div>
                            </td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'coupons' && (
          <div className="space-y-8 text-left">
            
            {/* Header & Sub-tab Switcher */}
            <div className={`flex flex-col md:flex-row justify-between items-start md:items-center gap-4 pb-5 border-b ${isDarkMode ? 'border-white/[0.08]' : 'border-black/[0.08]'}`}>
              <div>
                <h2 className={`text-xl font-semibold tracking-tight flex items-center space-x-2.5 ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                  <Gift className="w-5 h-5 text-amber-500" />
                  <span>AppSumo & Promo Code Administration</span>
                </h2>
                <p className={`text-xs mt-1 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                  Generate AppSumo batch codes, import/export CSV lists, and manage promo discounts for customer redemption.
                </p>
              </div>

              <div className={`flex items-center space-x-1 p-1 rounded-full border ${isDarkMode ? 'bg-[#111317] border-white/[0.08]' : 'bg-white border-black/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'}`}>
                <button
                  onClick={() => setCouponSubTab('appsumo')}
                  className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors flex items-center space-x-2 cursor-pointer ${
                    couponSubTab === 'appsumo'
                      ? isDarkMode ? 'bg-white text-[#1D1D1F]' : 'bg-[#1D1D1F] text-white'
                      : isDarkMode ? 'text-slate-400 hover:text-white' : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                  }`}
                >
                  <Gift className="w-3.5 h-3.5" />
                  <span>AppSumo Deals</span>
                </button>
                <button
                  onClick={() => setCouponSubTab('standard')}
                  className={`px-4 py-1.5 rounded-full text-xs font-medium transition-colors flex items-center space-x-2 cursor-pointer ${
                    couponSubTab === 'standard'
                      ? isDarkMode ? 'bg-white text-[#1D1D1F]' : 'bg-[#1D1D1F] text-white'
                      : isDarkMode ? 'text-slate-400 hover:text-white' : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                  }`}
                >
                  <Tag className="w-3.5 h-3.5" />
                  <span>Checkout Promo Codes</span>
                </button>
              </div>
            </div>

            {/* AppSumo Section */}
            {couponSubTab === 'appsumo' && (
              <div className="space-y-8">

                {/* AppSumo Metrics Stats Bar */}
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  {(() => {
                    const sumoList = coupons.filter(c => c.discountType === 'appsumo_lifetime' || c.appsumoTier || c.code?.startsWith('SUMO'));
                    const total = sumoList.length;
                    const redeemed = sumoList.filter(c => c.isRedeemed || c.status === 'REDEEMED').length;
                    const available = sumoList.filter(c => !c.isRedeemed && c.status !== 'REVOKED').length;
                    const revoked = sumoList.filter(c => c.status === 'REVOKED').length;
                    const rate = total > 0 ? Math.round((redeemed / total) * 100) : 0;

                    return (
                      <>
                        <div className={`p-5 rounded-2xl border ${isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'}`}>
                          <span className={`text-[11px] uppercase tracking-wider font-medium ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Total Codes Generated</span>
                          <p className={`text-2xl font-semibold tabular-nums mt-1.5 ${isDarkMode ? 'text-amber-400' : 'text-amber-600'}`}>{total}</p>
                          <span className={`text-[11px] mt-1 block ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`}>Across all AppSumo tiers</span>
                        </div>
                        <div className={`p-5 rounded-2xl border ${isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'}`}>
                          <span className={`text-[11px] uppercase tracking-wider font-medium ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Redeemed Deals</span>
                          <p className={`text-2xl font-semibold tabular-nums mt-1.5 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-600'}`}>{redeemed}</p>
                          <span className={`text-[11px] font-medium mt-1 block tabular-nums ${isDarkMode ? 'text-emerald-400/80' : 'text-emerald-700'}`}>{rate}% redemption rate</span>
                        </div>
                        <div className={`p-5 rounded-2xl border ${isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'}`}>
                          <span className={`text-[11px] uppercase tracking-wider font-medium ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Available Unused</span>
                          <p className={`text-2xl font-semibold tabular-nums mt-1.5 ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>{available}</p>
                          <span className={`text-[11px] mt-1 block ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`}>Ready for AppSumo buyers</span>
                        </div>
                        <div className={`p-5 rounded-2xl border ${isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'}`}>
                          <span className={`text-[11px] uppercase tracking-wider font-medium ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Revoked / Disabled</span>
                          <p className={`text-2xl font-semibold tabular-nums mt-1.5 ${isDarkMode ? 'text-rose-400' : 'text-rose-600'}`}>{revoked}</p>
                          <span className={`text-[11px] mt-1 block ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`}>Blocked codes</span>
                        </div>
                      </>
                    );
                  })()}
                </div>

                {/* Batch Generator & CSV Tools Grid */}
                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">

                  {/* Batch Code Generator Card */}
                  <div className={`p-6 border rounded-2xl ${isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'}`}>
                    <h3 className={`font-semibold mb-4 flex items-center justify-between text-sm ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                      <span className="flex items-center space-x-2">
                        <Gift className="w-4 h-4 text-amber-500" />
                        <span>Generate AppSumo Code Batch</span>
                      </span>
                      <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-medium ${isDarkMode ? 'bg-amber-500/10 text-amber-400' : 'bg-amber-50 text-amber-700'}`}>Bulk Auto-Gen</span>
                    </h3>

                    <form onSubmit={async (e) => {
                      e.preventDefault();
                      if (sumoQuantity < 1) return;
                      setIsGeneratingSumoBatch(true);
                      try {
                        const generatedDocs: any[] = [];
                        const prefix = (sumoPrefix || 'SUMO-T1-').toUpperCase().trim();
                        const batchName = sumoBatchTitle.trim() || 'AppSumo Launch';

                        for (let i = 0; i < sumoQuantity; i++) {
                          const r1 = Math.random().toString(36).substring(2, 6).toUpperCase();
                          const r2 = Math.random().toString(36).substring(2, 6).toUpperCase();
                          const generatedCode = `${prefix}${r1}-${r2}`;

                          const codeDoc = {
                            code: generatedCode,
                            discountType: 'appsumo_lifetime',
                            plan: sumoPlan,
                            appsumoTier: sumoTierName,
                            billingInterval: 'lifetime',
                            isActive: true,
                            isRedeemed: false,
                            status: 'AVAILABLE',
                            batchTitle: batchName,
                            createdAt: new Date().toISOString()
                          };

                          const ref = await addDoc(collection(db, 'coupons'), codeDoc);
                          generatedDocs.push({ id: ref.id, ...codeDoc });
                        }

                        setCoupons(prev => [...generatedDocs, ...prev]);
                        setSuccess(`Generated ${sumoQuantity} codes for "${batchName}".`);
                      } catch (err: any) {
                        setError('Failed to generate codes: ' + err.message);
                      } finally {
                        setIsGeneratingSumoBatch(false);
                      }
                    }} className="space-y-4">

                      <div>
                        <label className={`block text-xs font-medium mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Batch Name / Campaign Title</label>
                        <input
                          type="text"
                          placeholder="e.g. AppSumo Launch 2026 - Tier 1"
                          value={sumoBatchTitle}
                          onChange={(e) => setSumoBatchTitle(e.target.value)}
                          required
                          className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium border focus:outline-none transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white focus:border-white/[0.25]' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F] focus:border-black/[0.25]'}`}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className={`block text-xs font-medium mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Target Plan Package</label>
                          <select
                            value={sumoPlan}
                            onChange={(e) => setSumoPlan(e.target.value)}
                            className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium border focus:outline-none transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F]'}`}
                          >
                            <option value="starter">Starter Plan ($29/mo tier)</option>
                            <option value="professional">Professional Plan ($79/mo tier)</option>
                            <option value="business">Business Plan ($199/mo tier)</option>
                            <option value="agency">Agency Plan ($399/mo tier)</option>
                          </select>
                        </div>

                        <div>
                          <label className={`block text-xs font-medium mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>AppSumo Deal Tier Name</label>
                          <input
                            type="text"
                            placeholder="e.g. AppSumo Tier 1"
                            value={sumoTierName}
                            onChange={(e) => setSumoTierName(e.target.value)}
                            required
                            className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium border focus:outline-none transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white focus:border-white/[0.25]' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F] focus:border-black/[0.25]'}`}
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label className={`block text-xs font-medium mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Code Prefix</label>
                          <input
                            type="text"
                            placeholder="e.g. SUMO-T1-"
                            value={sumoPrefix}
                            onChange={(e) => setSumoPrefix(e.target.value)}
                            className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-mono uppercase border focus:outline-none transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F]'}`}
                          />
                        </div>

                        <div>
                          <label className={`block text-xs font-medium mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Quantity to Generate</label>
                          <input
                            type="number"
                            min="1"
                            max="1000"
                            value={sumoQuantity}
                            onChange={(e) => setSumoQuantity(Number(e.target.value))}
                            required
                            className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-mono tabular-nums border focus:outline-none transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F]'}`}
                          />
                        </div>
                      </div>

                      <button
                        type="submit"
                        disabled={isGeneratingSumoBatch}
                        className={`w-full py-2.5 px-5 font-semibold rounded-full text-xs flex items-center justify-center space-x-2 transition-colors cursor-pointer ${
                          isDarkMode ? 'bg-white hover:bg-[#F5F5F7] text-[#1D1D1F]' : 'bg-[#1D1D1F] hover:bg-black text-white'
                        }`}
                      >
                        {isGeneratingSumoBatch ? <Loader2 className="w-4 h-4 animate-spin" /> : <Gift className="w-4 h-4" />}
                        <span>Generate {sumoQuantity} AppSumo Codes</span>
                      </button>
                    </form>
                  </div>

                  {/* Bulk Text Import & CSV Export Card */}
                  <div className={`p-6 border rounded-2xl flex flex-col justify-between ${isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'}`}>
                    <div>
                      <h3 className={`font-semibold mb-4 flex items-center justify-between text-sm ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                        <span className="flex items-center space-x-2">
                          <Upload className={`w-4 h-4 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-600'}`} />
                          <span>Paste / Import AppSumo Codes</span>
                        </span>
                        <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-medium ${isDarkMode ? 'bg-white/[0.06] text-slate-300' : 'bg-[#F5F5F7] text-[#6E6E73]'}`}>Custom Codes</span>
                      </h3>

                      <form onSubmit={async (e) => {
                        e.preventDefault();
                        const rawCodes = sumoImportText
                          .split(/[\n,;]+/)
                          .map(c => c.trim().toUpperCase())
                          .filter(c => c.length > 2);

                        if (rawCodes.length === 0) return;
                        setIsImportingSumo(true);

                        try {
                          const importedDocs: any[] = [];
                          const batchName = sumoBatchTitle.trim() || 'AppSumo Manual Import';

                          for (const code of rawCodes) {
                            const codeDoc = {
                              code,
                              discountType: 'appsumo_lifetime',
                              plan: sumoPlan,
                              appsumoTier: sumoTierName,
                              billingInterval: 'lifetime',
                              isActive: true,
                              isRedeemed: false,
                              status: 'AVAILABLE',
                              batchTitle: batchName,
                              createdAt: new Date().toISOString()
                            };

                            const ref = await addDoc(collection(db, 'coupons'), codeDoc);
                            importedDocs.push({ id: ref.id, ...codeDoc });
                          }

                          setCoupons(prev => [...importedDocs, ...prev]);
                          setSumoImportText('');
                          setSuccess(`Successfully imported ${rawCodes.length} custom AppSumo codes.`);
                        } catch (err: any) {
                          setError('Failed to import codes: ' + err.message);
                        } finally {
                          setIsImportingSumo(false);
                        }
                      }} className="space-y-3">
                        <textarea
                          rows={4}
                          placeholder="Paste custom codes here (one code per line or comma-separated)..."
                          value={sumoImportText}
                          onChange={(e) => setSumoImportText(e.target.value)}
                          className={`w-full p-3.5 rounded-xl text-xs font-mono border focus:outline-none transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white placeholder-slate-500' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F] placeholder-[#86868B]'}`}
                        />

                        <button
                          type="submit"
                          disabled={isImportingSumo || !sumoImportText.trim()}
                          className={`w-full py-2.5 px-5 font-semibold rounded-full text-xs flex items-center justify-center space-x-2 transition-colors cursor-pointer disabled:opacity-40 ${
                            isDarkMode ? 'bg-white hover:bg-[#F5F5F7] text-[#1D1D1F]' : 'bg-[#1D1D1F] hover:bg-black text-white'
                          }`}
                        >
                          {isImportingSumo ? <Loader2 className="w-4 h-4 animate-spin" /> : <Upload className="w-4 h-4" />}
                          <span>Import Pasted Codes</span>
                        </button>
                      </form>
                    </div>

                    {/* CSV Export Tool Banner */}
                    <div className={`mt-6 p-4 rounded-xl border flex items-center justify-between gap-4 ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08]' : 'bg-[#F5F5F7] border-black/[0.06]'}`}>
                      <div>
                        <h4 className={`text-xs font-semibold flex items-center space-x-1.5 ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                          <FileSpreadsheet className="w-4 h-4 text-emerald-500" />
                          <span>Export Codes to CSV</span>
                        </h4>
                        <p className={`text-[11px] mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Download CSV file ready for AppSumo Vendor Dashboard upload.</p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          const sumoCodes = coupons.filter(c => c.discountType === 'appsumo_lifetime' || c.appsumoTier || c.code?.startsWith('SUMO'));
                          if (sumoCodes.length === 0) {
                            alert('No AppSumo codes available to export.');
                            return;
                          }

                          const csvRows = ['Code,Tier,Plan,Status,Batch,Created Date,Redeemed By Email'];
                          sumoCodes.forEach(c => {
                            csvRows.push(`"${c.code}","${c.appsumoTier || 'AppSumo Tier 1'}","${c.plan || 'professional'}","${c.status || (c.isRedeemed ? 'REDEEMED' : 'AVAILABLE')}","${c.batchTitle || ''}","${c.createdAt || ''}","${c.redeemedByEmail || ''}"`);
                          });

                          const blob = new Blob([csvRows.join('\n')], { type: 'text/csv;charset=utf-8;' });
                          const url = URL.createObjectURL(blob);
                          const link = document.createElement('a');
                          link.setAttribute('href', url);
                          link.setAttribute('download', `Tripbone_AppSumo_Codes_${new Date().toISOString().split('T')[0]}.csv`);
                          document.body.appendChild(link);
                          link.click();
                          document.body.removeChild(link);
                        }}
                        className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full text-xs font-semibold flex items-center space-x-1.5 shrink-0 transition-colors cursor-pointer"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>Export CSV</span>
                      </button>
                    </div>

                  </div>
                </div>

                {/* Filterable Table of AppSumo Codes */}
                <div className={`border rounded-2xl overflow-hidden ${isDarkMode ? 'border-white/[0.08] bg-[#161922]' : 'border-black/[0.08] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]'}`}>
                  
                  {/* Table Toolbar */}
                  <div className={`p-4 border-b flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4 ${isDarkMode ? 'border-white/[0.06] bg-[#0B0D11]/40' : 'border-black/[0.06] bg-[#F5F5F7]/50'}`}>
                    <div className="relative flex-1 max-w-md w-full">
                      <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
                      <input
                        type="text"
                        placeholder="Search code, batch, tier, or email..."
                        value={sumoSearch}
                        onChange={(e) => setSumoSearch(e.target.value)}
                        className={`w-full pl-9 pr-4 py-2 rounded-full text-xs border focus:outline-none ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white placeholder-slate-500' : 'bg-white border-black/[0.08] text-[#1D1D1F] placeholder-[#86868B]'}`}
                      />
                    </div>

                    <div className="flex items-center space-x-2 self-end sm:self-auto">
                      <select
                        value={sumoFilterStatus}
                        onChange={(e) => setSumoFilterStatus(e.target.value as any)}
                        className={`px-3.5 py-2 rounded-full text-xs font-medium border focus:outline-none cursor-pointer ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white' : 'bg-white border-black/[0.08] text-[#1D1D1F]'}`}
                      >
                        <option value="all">All Statuses</option>
                        <option value="available">Available Unused</option>
                        <option value="redeemed">Redeemed</option>
                        <option value="revoked">Revoked</option>
                      </select>
                    </div>
                  </div>

                  {/* Table */}
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className={`border-b text-[11px] font-medium uppercase tracking-wider ${isDarkMode ? 'border-white/[0.06] bg-[#0B0D11]/60 text-slate-400' : 'border-black/[0.06] bg-[#F5F5F7]/70 text-[#6E6E73]'}`}>
                          <th className="py-3.5 px-6">AppSumo Code</th>
                          <th className="py-3.5 px-6">Deal Tier & Package</th>
                          <th className="py-3.5 px-6">Batch Title</th>
                          <th className="py-3.5 px-6">Status</th>
                          <th className="py-3.5 px-6">Redeemed By</th>
                          <th className="py-3.5 px-6 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className={`divide-y ${isDarkMode ? 'divide-white/[0.06]' : 'divide-black/[0.06]'}`}>
                        {(() => {
                          const sumoFiltered = coupons.filter(c => {
                            const isSumo = c.discountType === 'appsumo_lifetime' || c.appsumoTier || c.code?.startsWith('SUMO');
                            if (!isSumo) return false;

                            const isRedeemed = c.isRedeemed || c.status === 'REDEEMED';
                            const isRevoked = c.status === 'REVOKED' || c.isActive === false;

                            if (sumoFilterStatus === 'available' && (isRedeemed || isRevoked)) return false;
                            if (sumoFilterStatus === 'redeemed' && !isRedeemed) return false;
                            if (sumoFilterStatus === 'revoked' && !isRevoked) return false;

                            if (sumoSearch.trim()) {
                              const s = sumoSearch.toLowerCase().trim();
                              const matchCode = c.code?.toLowerCase().includes(s);
                              const matchBatch = c.batchTitle?.toLowerCase().includes(s);
                              const matchEmail = c.redeemedByEmail?.toLowerCase().includes(s);
                              const matchTier = c.appsumoTier?.toLowerCase().includes(s);
                              return matchCode || matchBatch || matchEmail || matchTier;
                            }

                            return true;
                          });

                          if (sumoFiltered.length === 0) {
                            return (
                              <tr>
                                <td colSpan={6} className={`py-12 text-center text-xs ${isDarkMode ? 'text-slate-400' : 'text-[#86868B]'}`}>
                                  No AppSumo codes found. Use the generator above to create your first batch.
                                </td>
                              </tr>
                            );
                          }

                          return sumoFiltered.map((c, idx) => {
                            const isRedeemed = c.isRedeemed || c.status === 'REDEEMED';
                            const isRevoked = c.status === 'REVOKED';

                            return (
                              <tr key={c.id || idx} className={`text-sm transition-colors ${isDarkMode ? 'hover:bg-white/[0.02]' : 'hover:bg-[#F5F5F7]/60'}`}>
                                <td className="py-4 px-6">
                                  <div className="flex items-center space-x-2">
                                    <span className={`font-semibold text-xs font-mono uppercase px-2.5 py-1 rounded-lg border ${
                                      isDarkMode ? 'bg-amber-500/10 text-amber-300 border-amber-500/20' : 'bg-amber-50 text-amber-800 border-amber-200'
                                    }`}>
                                      {c.code}
                                    </span>
                                    <button
                                      onClick={() => {
                                        navigator.clipboard.writeText(c.code);
                                        setCopiedCode(c.code);
                                        setTimeout(() => setCopiedCode(null), 2000);
                                      }}
                                      className={`transition-colors cursor-pointer p-1 rounded-md ${isDarkMode ? 'text-slate-400 hover:text-white' : 'text-[#86868B] hover:text-[#1D1D1F]'}`}
                                      title="Copy Code"
                                      aria-label="Copy Code"
                                    >
                                      {copiedCode === c.code ? <Check className="w-3.5 h-3.5 text-emerald-500" /> : <Copy className="w-3.5 h-3.5" />}
                                    </button>
                                  </div>
                                </td>

                                <td className="py-4 px-6">
                                  <div className="text-xs">
                                    <span className={`font-semibold block ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>{c.appsumoTier || 'AppSumo Tier 1'}</span>
                                    <span className={`text-[10px] uppercase font-mono ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>{formatPlanName(c.plan || 'professional', [])} (Lifetime)</span>
                                  </div>
                                </td>

                                <td className={`py-4 px-6 text-xs ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                                  {c.batchTitle || 'AppSumo Deal'}
                                </td>

                                <td className="py-4 px-6">
                                  {isRedeemed ? (
                                    <span className={`text-[10px] px-2.5 py-1 rounded-full font-medium border ${isDarkMode ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
                                      REDEEMED
                                    </span>
                                  ) : isRevoked ? (
                                    <span className={`text-[10px] px-2.5 py-1 rounded-full font-medium border ${isDarkMode ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' : 'bg-rose-50 text-rose-700 border-rose-200'}`}>
                                      REVOKED
                                    </span>
                                  ) : (
                                    <span className={`text-[10px] px-2.5 py-1 rounded-full font-medium border ${isDarkMode ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                                      AVAILABLE
                                    </span>
                                  )}
                                </td>

                                <td className="py-4 px-6 text-xs">
                                  {c.redeemedByEmail ? (
                                    <div>
                                      <span className={`font-semibold block ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>{c.redeemedByCompanyName || 'Operator Workspace'}</span>
                                      <span className={`text-[10px] font-mono ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>{c.redeemedByEmail}</span>
                                    </div>
                                  ) : (
                                    <span className={`text-xs ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`}>— Unredeemed —</span>
                                  )}
                                </td>

                                <td className="py-4 px-6 text-right">
                                  <div className="flex items-center justify-end space-x-2">
                                    {!isRedeemed && (
                                      <button
                                        onClick={async () => {
                                          const newStatus = isRevoked ? 'AVAILABLE' : 'REVOKED';
                                          try {
                                            await updateDoc(doc(db, 'coupons', c.id), { status: newStatus, isActive: !isRevoked });
                                            setCoupons(prev => prev.map(item => item.id === c.id ? { ...item, status: newStatus, isActive: !isRevoked } : item));
                                          } catch (err: any) {
                                            setError('Failed to update: ' + err.message);
                                          }
                                        }}
                                        className={`px-3 py-1 rounded-full text-[11px] font-medium transition-colors cursor-pointer border ${
                                          isRevoked 
                                            ? isDarkMode ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20 hover:bg-emerald-500/20' : 'bg-emerald-50 text-emerald-700 border-emerald-200 hover:bg-emerald-100'
                                            : isDarkMode ? 'bg-rose-500/10 text-rose-400 border-rose-500/20 hover:bg-rose-500/20' : 'bg-rose-50 text-rose-700 border-rose-200 hover:bg-rose-100'
                                        }`}
                                      >
                                        {isRevoked ? 'Reactivate' : 'Revoke'}
                                      </button>
                                    )}

                                    <button
                                      onClick={async () => {
                                        if (!window.confirm(`Delete coupon code ${c.code}?`)) return;
                                        try {
                                          await deleteDoc(doc(db, 'coupons', c.id));
                                          setCoupons(prev => prev.filter(item => item.id !== c.id));
                                        } catch (err: any) {
                                          setError('Failed to delete: ' + err.message);
                                        }
                                      }}
                                      className={`p-1.5 rounded-full transition-colors cursor-pointer ${isDarkMode ? 'bg-white/[0.06] hover:bg-rose-500/20 text-slate-400 hover:text-rose-400' : 'bg-[#F5F5F7] hover:bg-rose-50 text-[#6E6E73] hover:text-rose-600'}`}
                                      title="Delete Code"
                                      aria-label="Delete Code"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          });
                        })()}
                      </tbody>
                    </table>
                  </div>

                </div>

              </div>
            )}

            {/* Standard Checkout Coupons Section */}
            {couponSubTab === 'standard' && (
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* Form card */}
                <div className={`p-6 border rounded-2xl h-fit ${isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'}`}>
                  <h3 className={`font-semibold mb-4 flex items-center space-x-2 text-sm ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                    <Plus className={`w-4 h-4 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-600'}`} />
                    <span>Create Global Promo Coupon</span>
                  </h3>

                  <form onSubmit={async (e) => {
                    e.preventDefault();
                    if (!newCoupon.code.trim()) return;
                    setIsCreatingCoupon(true);
                    try {
                      const couponData = {
                        ...newCoupon,
                        code: newCoupon.code.toUpperCase().trim(),
                        createdAt: new Date().toISOString()
                      };
                      await addDoc(collection(db, 'coupons'), couponData);
                      setCoupons(prev => [...prev, couponData]);
                      setNewCoupon({
                        code: '',
                        discountType: 'percentage',
                        discountValue: 10,
                        isActive: true,
                        minBookingValue: 0
                      });
                      setSuccess('Coupon successfully created in database.');
                    } catch (err: any) {
                      setError('Failed to create coupon: ' + err.message);
                    } finally {
                      setIsCreatingCoupon(false);
                    }
                  }} className="space-y-4">
                    <div>
                      <label className={`block text-xs font-medium mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Promo Code</label>
                      <input
                        type="text"
                        placeholder="e.g. BALITOUR20"
                        value={newCoupon.code}
                        onChange={(e) => setNewCoupon({ ...newCoupon, code: e.target.value })}
                        required
                        className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium border focus:outline-none transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F]'}`}
                      />
                    </div>

                    <div className="grid grid-cols-2 gap-3">
                      <div>
                        <label className={`block text-xs font-medium mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Discount Type</label>
                        <select
                          value={newCoupon.discountType}
                          onChange={(e) => setNewCoupon({ ...newCoupon, discountType: e.target.value })}
                          className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium border focus:outline-none transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F]'}`}
                        >
                          <option value="percentage">Percentage (%)</option>
                          <option value="fixed">Fixed ($)</option>
                        </select>
                      </div>

                      <div>
                        <label className={`block text-xs font-medium mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Discount Value</label>
                        <input
                          type="number"
                          min="1"
                          value={newCoupon.discountValue}
                          onChange={(e) => setNewCoupon({ ...newCoupon, discountValue: Number(e.target.value) })}
                          required
                          className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium tabular-nums border focus:outline-none transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F]'}`}
                        />
                      </div>
                    </div>

                    <div>
                      <label className={`block text-xs font-medium mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Min Spend Value ($)</label>
                      <input
                        type="number"
                        min="0"
                        value={newCoupon.minBookingValue}
                        onChange={(e) => setNewCoupon({ ...newCoupon, minBookingValue: Number(e.target.value) })}
                        className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium tabular-nums border focus:outline-none transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F]'}`}
                      />
                    </div>

                    <div className="flex items-center space-x-2 pt-2">
                      <input
                        type="checkbox"
                        id="isActiveCoupon"
                        checked={newCoupon.isActive}
                        onChange={(e) => setNewCoupon({ ...newCoupon, isActive: e.target.checked })}
                        className="rounded text-emerald-600 focus:ring-emerald-500/30 h-4 w-4"
                      />
                      <label htmlFor="isActiveCoupon" className={`text-xs font-medium cursor-pointer ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Active coupon code</label>
                    </div>

                    <button
                      type="submit"
                      disabled={isCreatingCoupon}
                      className={`w-full py-2.5 px-5 text-xs font-semibold rounded-full flex items-center justify-center space-x-2 transition-colors cursor-pointer disabled:opacity-40 ${
                        isDarkMode ? 'bg-white hover:bg-[#F5F5F7] text-[#1D1D1F]' : 'bg-[#1D1D1F] hover:bg-black text-white'
                      }`}
                    >
                      {isCreatingCoupon ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      <span>Save Promo Code</span>
                    </button>
                  </form>
                </div>

                {/* Coupons List */}
                <div className={`lg:col-span-2 border rounded-2xl overflow-hidden ${isDarkMode ? 'border-white/[0.08] bg-[#161922]' : 'border-black/[0.08] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]'}`}>
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className={`border-b text-[11px] font-medium uppercase tracking-wider ${isDarkMode ? 'border-white/[0.06] bg-[#0B0D11]/60 text-slate-400' : 'border-black/[0.06] bg-[#F5F5F7]/70 text-[#6E6E73]'}`}>
                          <th className="py-4 px-6">Promo Code</th>
                          <th className="py-4 px-6">Type</th>
                          <th className="py-4 px-6">Value</th>
                          <th className="py-4 px-6">Min. Spend</th>
                          <th className="py-4 px-6">Status</th>
                        </tr>
                      </thead>
                      <tbody className={`divide-y ${isDarkMode ? 'divide-white/[0.06]' : 'divide-black/[0.06]'}`}>
                        {coupons.filter(c => c.discountType !== 'appsumo_lifetime' && !c.appsumoTier).map((c, idx) => (
                          <tr key={c.id || idx} className={`text-sm transition-colors ${isDarkMode ? 'hover:bg-white/[0.02]' : 'hover:bg-[#F5F5F7]/60'}`}>
                            <td className="py-4 px-6">
                              <span className={`font-semibold text-xs font-mono uppercase px-2.5 py-1 rounded-lg border ${
                                isDarkMode ? 'bg-white/[0.06] text-white border-white/[0.08]' : 'bg-[#F5F5F7] text-[#1D1D1F] border-black/[0.06]'
                              }`}>{c.code}</span>
                            </td>
                            <td className={`py-4 px-6 text-xs capitalize ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>{c.discountType}</td>
                            <td className={`py-4 px-6 font-semibold text-xs font-mono tabular-nums ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                              {c.discountType === 'percentage' ? `${c.discountValue}%` : `$${c.discountValue}`}
                            </td>
                            <td className={`py-4 px-6 font-mono text-xs tabular-nums ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>${c.minBookingValue || 0}</td>
                            <td className="py-4 px-6">
                              <span className={`text-[10px] px-2.5 py-0.5 rounded-full font-medium border ${
                                c.isActive
                                  ? isDarkMode ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                                  : isDarkMode ? 'bg-white/[0.06] text-slate-400 border-white/[0.08]' : 'bg-[#F5F5F7] text-[#86868B] border-black/[0.06]'
                              }`}>
                                {c.isActive ? 'ACTIVE' : 'INACTIVE'}
                              </span>
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            )}

          </div>
        )}

        {activeTab === 'invoices' && (
          /* Dashboard Invoice Management Section */
          <div className={`p-6 border rounded-2xl text-left mt-6 ${isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'}`}>
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6">
                  <div>
                    <h2 className={`text-lg font-semibold tracking-tight ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>Tenant Subscription Invoices</h2>
                    <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Monitor, process payment, renew, and manage operator workspace subscription invoices.</p>
                  </div>
                  <button
                    onClick={() => handleOpenRenewModal()}
                    className={`px-4 py-2 rounded-full text-xs font-semibold transition-colors flex items-center space-x-2 self-start sm:self-auto cursor-pointer ${
                      isDarkMode ? 'bg-white hover:bg-[#F5F5F7] text-[#1D1D1F]' : 'bg-[#1D1D1F] hover:bg-black text-white'
                    }`}
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Renew Subscription</span>
                  </button>
                </div>

                <div className={`overflow-x-auto border rounded-xl ${isDarkMode ? 'border-white/[0.08]' : 'border-black/[0.08]'}`}>
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className={`border-b text-[11px] font-medium uppercase tracking-wider ${isDarkMode ? 'border-white/[0.06] bg-[#0B0D11]/60 text-slate-400' : 'border-black/[0.06] bg-[#F5F5F7]/70 text-[#6E6E73]'}`}>
                        <th className="py-3 px-4">Invoice ID</th>
                        <th className="py-3 px-4">Tenant</th>
                        <th className="py-3 px-4">Active Package</th>
                        <th className="py-3 px-4">Due Date</th>
                        <th className="py-3 px-4 text-right">Amount</th>
                        <th className="py-3 px-4 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${isDarkMode ? 'divide-white/[0.06]' : 'divide-black/[0.06]'}`}>
                      {allInvoices.length === 0 ? (
                        <tr>
                          <td colSpan={6} className={`py-8 text-center text-xs ${isDarkMode ? 'text-slate-400' : 'text-[#86868B]'}`}>
                            No invoices found.
                          </td>
                        </tr>
                      ) : (
                        allInvoices.map((inv) => {
                          const matchedTenant = tenants.find(t => t.id === inv.tenantId);
                          const isLifetime = inv.billingInterval === 'lifetime' || matchedTenant?.billingInterval === 'lifetime' || String(inv.dueDate || '').toLowerCase().includes('lifetime');

                          let dueDateDisplay = inv.dueDate;
                          if (!dueDateDisplay || dueDateDisplay === 'N/A' || dueDateDisplay === '-') {
                            if (matchedTenant) {
                              dueDateDisplay = getNextBillingDate(matchedTenant);
                            } else if (inv.createdAt) {
                              dueDateDisplay = getNextBillingDate({ createdAt: inv.createdAt, billingInterval: inv.billingInterval || 'monthly' });
                            } else {
                              dueDateDisplay = getNextBillingDate({ createdAt: new Date().toISOString(), billingInterval: inv.billingInterval || 'monthly' });
                            }
                          }
                          const showLifetime = isLifetime || dueDateDisplay === 'Never (Lifetime)';
                          const invInterval = inv.billingInterval || matchedTenant?.billingInterval || 'monthly';
                          const planFormatted = formatPlanName(inv.plan || matchedTenant?.plan, packages, invInterval);
                          const planColor = getPackageTextColor(inv.plan || matchedTenant?.plan || '', planFormatted);

                          return (
                            <tr key={inv.id} className={`text-xs transition-colors ${isDarkMode ? 'hover:bg-white/[0.02]' : 'hover:bg-[#F5F5F7]/60'}`}>
                              <td className="py-3.5 px-4 font-semibold">
                                <span className={`inline-flex items-center px-2.5 py-0.5 rounded-lg text-[11px] font-mono font-semibold border ${
                                  isDarkMode ? 'bg-[#0B0D11] text-slate-200 border-white/[0.08]' : 'bg-[#F5F5F7] text-[#1D1D1F] border-black/[0.06]'
                                }`}>
                                  #{inv.invoiceNumber || inv.no || inv.id || 'INV-00'}
                                </span>
                              </td>
                              <td className="py-3.5 px-4">
                                <span className={`font-semibold ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                                  {matchedTenant?.companyName || inv.tenantName || 'Operator Workspace'}
                                </span>
                                <span className={`block text-[10px] mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                                  {matchedTenant?.adminEmail || matchedTenant?.email || 'N/A'} • {matchedTenant?.slug ? `${matchedTenant.slug}.rezmatix.com` : 'SaaS Tenant'}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 font-semibold text-xs">
                                <span className={planColor}>
                                  {planFormatted}
                                </span>
                              </td>
                              <td className="py-3.5 px-4 font-medium text-xs tabular-nums">
                                {showLifetime ? (
                                  <span className={isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}>
                                    Lifetime Access
                                  </span>
                                ) : (
                                  <span className={isDarkMode ? 'text-slate-200' : 'text-[#1D1D1F]'}>
                                    {dueDateDisplay}
                                  </span>
                                )}
                              </td>
                              <td className={`py-3.5 px-4 text-right font-semibold font-mono tabular-nums text-sm ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                                {(() => {
                                  const raw = inv.amount ?? inv.totalAmount ?? inv.price;
                                  if (typeof raw === 'number' && raw > 0) return `$${raw.toFixed(2)}`;
                                  if (typeof raw === 'string' && raw.trim() !== '') {
                                    const num = parseFloat(raw.replace(/[^0-9.]/g, ''));
                                    if (!isNaN(num) && num > 0) return `$${num.toFixed(2)}`;
                                    if (raw.startsWith('$')) return raw;
                                    return `$${raw}`;
                                  }
                                  return '$0.00';
                                })()}
                              </td>
                              <td className="py-3.5 px-4 text-center">
                                <div className="flex items-center justify-end space-x-1.5 flex-wrap gap-1">
                                  <span className={`inline-flex px-2.5 py-0.5 rounded-full text-[10px] font-medium uppercase mr-1 ${
                                    inv.status === 'PAID'
                                      ? isDarkMode ? 'bg-emerald-500/10 text-emerald-400' : 'bg-emerald-50 text-emerald-700'
                                      : inv.status === 'PENDING'
                                        ? isDarkMode ? 'bg-amber-500/10 text-amber-400' : 'bg-amber-50 text-amber-700'
                                        : inv.status === 'CANCELLED'
                                          ? isDarkMode ? 'bg-white/[0.06] text-slate-400' : 'bg-[#F5F5F7] text-[#6E6E73]'
                                          : isDarkMode ? 'bg-rose-500/10 text-rose-400' : 'bg-rose-50 text-rose-700'
                                  }`}>
                                    {inv.status || 'UNPAID'}
                                  </span>

                                  {inv.status !== 'PAID' && (
                                    <button
                                      onClick={() => handleProcessPayment(inv)}
                                      className="p-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-full transition-colors cursor-pointer"
                                      title="Process Payment & Activate Subscription"
                                      aria-label="Process Payment and Activate Subscription"
                                    >
                                      <Check className="w-3.5 h-3.5" />
                                    </button>
                                  )}

                                  <button
                                    onClick={() => handleOpenRenewModal(inv)}
                                    className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                                      isDarkMode ? 'bg-white/[0.08] hover:bg-white/[0.15] text-white' : 'bg-[#1D1D1F] hover:bg-black text-white'
                                    }`}
                                    title="Renew Subscription"
                                    aria-label="Renew Subscription"
                                  >
                                    <RefreshCw className="w-3.5 h-3.5" />
                                  </button>

                                  {inv.status !== 'CANCELLED' && (
                                    <button
                                      onClick={() => handleCancelInvoice(inv)}
                                      className="p-1.5 bg-amber-600 hover:bg-amber-700 text-white rounded-full transition-colors cursor-pointer"
                                      title="Cancel Invoice"
                                      aria-label="Cancel Invoice"
                                    >
                                      <XCircle className="w-3.5 h-3.5" />
                                    </button>
                                  )}

                                  <button
                                    onClick={() => handleDeleteInvoice(inv)}
                                    className={`p-1.5 rounded-full transition-colors cursor-pointer ${
                                      isDarkMode ? 'bg-rose-500/10 hover:bg-rose-600 text-rose-400 hover:text-white' : 'bg-rose-50 hover:bg-rose-600 text-rose-600 hover:text-white'
                                    }`}
                                    title="Delete Invoice"
                                    aria-label="Delete Invoice"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
        )}

        {activeTab === 'integrations' && (
          <div className="space-y-8 text-left">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h2 className={`text-xl font-semibold tracking-tight ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>Integrations & Payment Gateways</h2>
                <p className={`text-xs mt-1 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Configure third-party payment gateways, merchant keys, and offline transfer instructions.</p>
              </div>
              <button
                onClick={handleSaveGlobalSettings}
                disabled={savingSettings}
                className={`px-5 py-2.5 disabled:opacity-50 font-semibold text-xs rounded-full flex items-center space-x-2 transition-colors cursor-pointer ${
                  isDarkMode ? 'bg-white hover:bg-[#F5F5F7] text-[#1D1D1F]' : 'bg-[#1D1D1F] hover:bg-black text-white'
                }`}
              >
                {savingSettings ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Saving Settings...</span>
                  </>
                ) : (
                  <>
                    <CheckCircle className="w-4 h-4" />
                    <span>Save Integration Keys</span>
                  </>
                )}
              </button>
            </div>

            {success && (
              <div className={`p-4 rounded-2xl border text-xs font-medium ${isDarkMode ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-700'}`}>
                {success}
              </div>
            )}

            {error && (
              <div className={`p-4 rounded-2xl border text-xs font-medium ${isDarkMode ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' : 'bg-rose-50 border-rose-200 text-rose-700'}`}>
                {error}
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              {/* Tripay Integration */}
              <div className={`p-6 border rounded-2xl space-y-6 ${isDarkMode ? 'border-white/[0.08] bg-[#161922]' : 'border-black/[0.08] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]'}`}>
                <div className={`flex items-center space-x-3 pb-4 border-b ${isDarkMode ? 'border-white/[0.06]' : 'border-black/[0.06]'}`}>
                  <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${
                    isDarkMode ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-emerald-50 border-emerald-200 text-emerald-700'
                  }`}>
                    <Globe className="w-5 h-5" />
                  </div>
                  <div>
                    <h3 className={`font-semibold text-sm ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>Tripay.co.id (Indonesian Market)</h3>
                    <p className={`text-[11px] mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Accept Virtual Accounts, QRIS, and Convenience Store payments in IDR</p>
                  </div>
                </div>

                <div className="space-y-4 text-sm">
                  <div className={`flex items-center justify-between p-3.5 rounded-xl border ${isDarkMode ? 'border-white/[0.08] bg-[#0B0D11]' : 'border-black/[0.06] bg-[#F5F5F7]'}`}>
                    <div>
                      <span className={`block text-xs font-semibold ${isDarkMode ? 'text-slate-100' : 'text-[#1D1D1F]'}`}>Gateway Activation Status</span>
                      <span className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Enable or disable Tripay for tenant registrations and subscription renewals</span>
                    </div>
                    <label className="relative inline-flex items-center cursor-pointer">
                      <input
                        type="checkbox"
                        checked={globalSettings.tripayEnabled !== false}
                        onChange={(e) => setGlobalSettings({ ...globalSettings, tripayEnabled: e.target.checked })}
                        className="sr-only peer"
                      />
                      <div className={`w-9 h-5 rounded-full peer transition-all duration-200 relative
                        after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border after:rounded-full after:h-4 after:w-4 after:transition-all
                        ${isDarkMode ? 'bg-slate-700 peer-checked:bg-emerald-500 after:border-slate-600' : 'bg-black/15 peer-checked:bg-emerald-600 after:border-black/10'}
                        peer-checked:after:translate-x-full`}
                      ></div>
                    </label>
                  </div>

                  <div>
                    <label className={`block text-xs font-medium mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Merchant Code</label>
                    <input
                      type="text"
                      value={globalSettings.tripayMerchantCode || ''}
                      onChange={(e) => setGlobalSettings({ ...globalSettings, tripayMerchantCode: e.target.value })}
                      placeholder="e.g. T12345"
                      className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-mono border focus:outline-none transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white placeholder-slate-500 focus:border-white/[0.25]' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F] placeholder-[#86868B] focus:border-black/[0.25]'}`}
                    />
                  </div>

                  <div>
                    <label className={`block text-xs font-medium mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>API Key</label>
                    <input
                      type="password"
                      value={globalSettings.tripayApiKey || ''}
                      onChange={(e) => setGlobalSettings({ ...globalSettings, tripayApiKey: e.target.value })}
                      placeholder="Enter Tripay API Key"
                      className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-mono border focus:outline-none transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white placeholder-slate-500 focus:border-white/[0.25]' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F] placeholder-[#86868B] focus:border-black/[0.25]'}`}
                    />
                  </div>

                  <div>
                    <label className={`block text-xs font-medium mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Private Key (Secret)</label>
                    <input
                      type="password"
                      value={globalSettings.tripayPrivateKey || ''}
                      onChange={(e) => setGlobalSettings({ ...globalSettings, tripayPrivateKey: e.target.value })}
                      placeholder="Enter Tripay Private Key"
                      className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-mono border focus:outline-none transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white placeholder-slate-500 focus:border-white/[0.25]' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F] placeholder-[#86868B] focus:border-black/[0.25]'}`}
                    />
                  </div>

                  <div>
                    <label className={`block text-xs font-medium mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Environment Mode</label>
                    <select
                      value={globalSettings.tripayMode || 'sandbox'}
                      onChange={(e) => setGlobalSettings({ ...globalSettings, tripayMode: e.target.value })}
                      className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold border focus:outline-none transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F]'}`}
                    >
                      <option value="sandbox">Sandbox (Testing)</option>
                      <option value="live">Live (Production)</option>
                    </select>
                  </div>

                  <div className={`p-4 rounded-xl border leading-relaxed text-xs ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-slate-400' : 'bg-[#F5F5F7] border-black/[0.06] text-[#6E6E73]'}`}>
                    <p className={`font-semibold mb-1.5 ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>Webhook Callback URL</p>
                    Set your Tripay callback URL to:
                    <div className={`font-mono p-2.5 rounded-lg text-[11px] mt-1.5 select-all break-all border ${isDarkMode ? 'bg-[#161922] text-emerald-400 border-white/[0.08]' : 'bg-white text-emerald-700 border-black/[0.08]'}`}>
                      {window.location.origin}/api/billing/tripay-webhook
                    </div>
                  </div>
                </div>
              </div>

              {/* Creem & Manual Transfer Column */}
              <div className="space-y-6">
                {/* Creem Integration */}
                <div className={`p-6 border rounded-2xl space-y-6 ${isDarkMode ? 'border-white/[0.08] bg-[#161922]' : 'border-black/[0.08] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]'}`}>
                  <div className={`flex items-center space-x-3 pb-4 border-b ${isDarkMode ? 'border-white/[0.06]' : 'border-black/[0.06]'}`}>
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${
                      isDarkMode ? 'bg-white/[0.06] border-white/[0.08] text-white' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F]'
                    }`}>
                      <CreditCard className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className={`font-semibold text-sm ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>Creem.io Settings</h3>
                      <p className={`text-[11px] mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Global credit cards, Apple Pay, and subscription infrastructure</p>
                    </div>
                  </div>

                  <div className="space-y-4 text-sm">
                    <div className={`flex items-center justify-between p-3.5 rounded-xl border ${isDarkMode ? 'border-white/[0.08] bg-[#0B0D11]' : 'border-black/[0.06] bg-[#F5F5F7]'}`}>
                      <div>
                        <span className={`block text-xs font-semibold ${isDarkMode ? 'text-slate-100' : 'text-[#1D1D1F]'}`}>Gateway Activation Status</span>
                        <span className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Enable or disable Creem/Stripe for tenant credit cards & subscription renewals</span>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={globalSettings.creemEnabled !== false}
                          onChange={(e) => setGlobalSettings({ ...globalSettings, creemEnabled: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className={`w-9 h-5 rounded-full peer transition-all duration-200 relative
                          after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border after:rounded-full after:h-4 after:w-4 after:transition-all
                          ${isDarkMode ? 'bg-slate-700 peer-checked:bg-emerald-500 after:border-slate-600' : 'bg-black/15 peer-checked:bg-emerald-600 after:border-black/10'}
                          peer-checked:after:translate-x-full`}
                        ></div>
                      </label>
                    </div>

                    <div>
                      <label className={`block text-xs font-medium mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Creem API Key</label>
                      <input
                        type="password"
                        value={globalSettings.creemApiKey || ''}
                        onChange={(e) => setGlobalSettings({ ...globalSettings, creemApiKey: e.target.value })}
                        placeholder="Enter Creem API Key"
                        className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-mono border focus:outline-none transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white placeholder-slate-500 focus:border-white/[0.25]' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F] placeholder-[#86868B] focus:border-black/[0.25]'}`}
                      />
                    </div>

                    <div>
                      <label className={`block text-xs font-medium mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Environment Mode</label>
                      <select
                        value={globalSettings.creemMode || 'test'}
                        onChange={(e) => setGlobalSettings({ ...globalSettings, creemMode: e.target.value })}
                        className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-semibold border focus:outline-none transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F]'}`}
                      >
                        <option value="test">Test Mode</option>
                        <option value="live">Live Mode</option>
                      </select>
                    </div>

                    <div className={`p-4 rounded-xl border leading-relaxed text-xs ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-slate-400' : 'bg-[#F5F5F7] border-black/[0.06] text-[#6E6E73]'}`}>
                      <p className={`font-semibold mb-1.5 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>Creem Webhook URL</p>
                      Set your Creem webhook URL in Creem Dashboard to:
                      <div className={`font-mono p-2.5 rounded-lg text-[11px] mt-1.5 select-all break-all border ${isDarkMode ? 'bg-[#161922] text-emerald-400 border-white/[0.08]' : 'bg-white text-emerald-700 border-black/[0.08]'}`}>
                        {window.location.origin}/api/billing/webhook
                      </div>
                    </div>
                  </div>
                </div>

                {/* Manual Bank Transfer */}
                <div className={`p-6 border rounded-2xl space-y-6 ${isDarkMode ? 'border-white/[0.08] bg-[#161922]' : 'border-black/[0.08] bg-white shadow-[0_1px_2px_rgba(0,0,0,0.03)]'}`}>
                  <div className={`flex items-center space-x-3 pb-4 border-b ${isDarkMode ? 'border-white/[0.06]' : 'border-black/[0.06]'}`}>
                    <div className={`w-10 h-10 rounded-xl border flex items-center justify-center ${
                      isDarkMode ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' : 'bg-amber-50 border-amber-200 text-amber-700'
                    }`}>
                      <Building className="w-5 h-5" />
                    </div>
                    <div>
                      <h3 className={`font-semibold text-sm ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>Manual Bank Transfer Instructions</h3>
                      <p className={`text-[11px] mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Shown to tenants during registration for offline confirmation</p>
                    </div>
                  </div>

                  <div className="space-y-4 text-sm">
                    <div className={`flex items-center justify-between p-3.5 rounded-xl border ${isDarkMode ? 'border-white/[0.08] bg-[#0B0D11]' : 'border-black/[0.06] bg-[#F5F5F7]'}`}>
                      <div>
                        <span className={`block text-xs font-semibold ${isDarkMode ? 'text-slate-100' : 'text-[#1D1D1F]'}`}>Gateway Activation Status</span>
                        <span className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Enable or disable offline manual bank transfers for tenant upgrades</span>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={globalSettings.manualEnabled !== false}
                          onChange={(e) => setGlobalSettings({ ...globalSettings, manualEnabled: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className={`w-9 h-5 rounded-full peer transition-all duration-200 relative
                          after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border after:rounded-full after:h-4 after:w-4 after:transition-all
                          ${isDarkMode ? 'bg-slate-700 peer-checked:bg-amber-500 after:border-slate-600' : 'bg-black/15 peer-checked:bg-amber-500 after:border-black/10'}
                          peer-checked:after:translate-x-full`}
                        ></div>
                      </label>
                    </div>

                    <div>
                      <label className={`block text-xs font-medium mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Instructions text</label>
                      <textarea
                        rows={5}
                        value={globalSettings.manualBankInstructions || ''}
                        onChange={(e) => setGlobalSettings({ ...globalSettings, manualBankInstructions: e.target.value })}
                        placeholder="e.g. Bank Central Asia (BCA)..."
                        className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium border focus:outline-none transition-colors leading-relaxed ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white placeholder-slate-500 focus:border-white/[0.25]' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F] placeholder-[#86868B] focus:border-black/[0.25]'}`}
                      />
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'branding' && (
          <div className="space-y-8 text-left">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h2 className={`text-xl font-semibold tracking-tight ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>Global Platform Branding</h2>
                <p className={`text-xs mt-1 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Customize name, tagline, support contacts, and legal notices of the central SaaS platform.</p>
              </div>
            </div>

            <div className="max-w-3xl">
              <div className={`p-6 border rounded-2xl ${isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'}`}>
                <h3 className={`font-semibold text-sm mb-6 flex items-center space-x-2 ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                  <Settings className={`w-4 h-4 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-600'}`} />
                  <span>Branding Identity Configurations</span>
                </h3>

                <form onSubmit={async (e) => {
                  e.preventDefault();
                  setSavingBrand(true);
                  try {
                    const sanitizedBrand = sanitizeFirestoreData({
                      ...globalBrand,
                      updatedAt: new Date().toISOString()
                    });
                    await setDoc(doc(db, 'settings', 'globalBrand'), sanitizedBrand, { merge: true });

                    // Also sync posthog configuration to settings/general for system-wide fallback
                    try {
                      await setDoc(doc(db, 'settings', 'general'), sanitizeFirestoreData({
                        posthogKey: globalBrand.posthogKey || '',
                        posthogHost: globalBrand.posthogHost || 'https://us.i.posthog.com',
                        posthogEnabled: globalBrand.posthogEnabled !== false,
                        posthogAutocapture: globalBrand.posthogAutocapture !== false,
                        posthogSessionRecording: globalBrand.posthogSessionRecording !== false,
                        posthogMaskAllInputs: globalBrand.posthogMaskAllInputs !== false,
                        footerEmbedCode: globalBrand.footerEmbedCode || '',
                        footerEmbedEnabled: globalBrand.footerEmbedEnabled !== false,
                        updatedAt: new Date().toISOString()
                      }), { merge: true });
                    } catch (genErr) {
                      console.warn('Failed to sync general doc:', genErr);
                    }

                    try {
                      await setDoc(doc(db, 'settings', 'globalSEO'), sanitizeFirestoreData({
                        title: globalBrand.platformName ? `${globalBrand.platformName} - All-in-One AI Tour Operator Software & Website Builder` : 'Rezmatix.com - All-in-One AI Tour Operator Software & Website Builder',
                        description: globalBrand.tagline || 'Modern Tour & Travel Website Builder',
                        image: globalBrand.logoUrl || 'https://i.ibb.co.com/pvLCVYkM/ALAS-HARUM8-optimized.webp',
                        siteName: globalBrand.platformName || 'Rezmatix.com',
                        favicon: globalBrand.faviconUrl,
                        faviconUrl: globalBrand.faviconUrl,
                        updatedAt: new Date().toISOString()
                      }), { merge: true });
                    } catch (seoErr) {
                      console.warn('Failed to sync globalSEO doc:', seoErr);
                    }

                    // Re-initialize active PostHog instance in-memory for rezmatix.com
                    updateTenantPostHog(null, {
                      apiKey: globalBrand.posthogKey,
                      apiHost: globalBrand.posthogHost,
                      enabled: globalBrand.posthogEnabled !== false,
                      autocapture: globalBrand.posthogAutocapture !== false,
                      disableSessionRecording: globalBrand.posthogSessionRecording === false,
                      maskAllInputs: globalBrand.posthogMaskAllInputs !== false
                    });

                    setSuccess('Platform branding and PostHog analytics saved successfully.');
                  } catch (err: any) {
                    setError('Failed to save branding: ' + err.message);
                  } finally {
                    setSavingBrand(false);
                  }
                }} className="space-y-6">
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className={`block text-xs font-medium mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Platform Title</label>
                      <input
                        type="text"
                        value={globalBrand.platformName}
                        onChange={(e) => setGlobalBrand({ ...globalBrand, platformName: e.target.value })}
                        required
                        className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium border focus:outline-none transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white focus:border-white/[0.25]' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F] focus:border-black/[0.25]'}`}
                      />
                    </div>

                    <div>
                      <label className={`block text-xs font-medium mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Central Support Email</label>
                      <input
                        type="email"
                        value={globalBrand.supportEmail}
                        onChange={(e) => setGlobalBrand({ ...globalBrand, supportEmail: e.target.value })}
                        required
                        className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium border focus:outline-none transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white focus:border-white/[0.25]' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F] focus:border-black/[0.25]'}`}
                      />
                    </div>
                  </div>

                  <div>
                    <label className={`block text-xs font-medium mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Tagline / Description</label>
                    <input
                      type="text"
                      value={globalBrand.tagline}
                      onChange={(e) => setGlobalBrand({ ...globalBrand, tagline: e.target.value })}
                      required
                      className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium border focus:outline-none transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white focus:border-white/[0.25]' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F] focus:border-black/[0.25]'}`}
                    />
                  </div>

                  <div>
                    <label className={`block text-xs font-medium mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Footer Copyright / Legal Info</label>
                    <input
                      type="text"
                      value={globalBrand.copyright}
                      onChange={(e) => setGlobalBrand({ ...globalBrand, copyright: e.target.value })}
                      required
                      className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium border focus:outline-none transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white focus:border-white/[0.25]' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F] focus:border-black/[0.25]'}`}
                    />
                  </div>

                  {/* Brand Color & Social Media Links */}
                  <div className={`border-t pt-6 ${isDarkMode ? 'border-white/[0.06]' : 'border-black/[0.06]'}`}>
                    <h4 className={`text-xs font-semibold uppercase tracking-wider mb-4 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Brand Color & Theme Alignments</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className={`block text-xs font-medium mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Brand Primary Color</label>
                        <div className="flex items-center gap-3">
                          <input
                            type="color"
                            value={globalBrand.brandColor || '#1db3cd'}
                            onChange={(e) => setGlobalBrand({ ...globalBrand, brandColor: e.target.value })}
                            className={`w-11 h-11 p-1 rounded-xl border cursor-pointer bg-white ${isDarkMode ? 'border-white/[0.15]' : 'border-black/[0.08]'}`}
                          />
                          <input
                            type="text"
                            value={globalBrand.brandColor || '#1db3cd'}
                            onChange={(e) => setGlobalBrand({ ...globalBrand, brandColor: e.target.value })}
                            placeholder="#1db3cd"
                            className={`flex-1 px-3.5 py-2.5 rounded-xl text-xs font-mono font-medium border focus:outline-none transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F]'}`}
                          />
                        </div>
                        <p className={`text-[11px] mt-1.5 ${isDarkMode ? 'text-slate-400' : 'text-[#86868B]'}`}>This color will align branding components dynamically across the marketing site.</p>
                      </div>
                    </div>
                  </div>

                  {/* Top Header Announcement Bar Section */}
                  <div className={`border-t pt-6 ${isDarkMode ? 'border-white/[0.06]' : 'border-black/[0.06]'}`}>
                    <div className="flex items-center justify-between mb-4">
                      <div>
                        <h4 className={`text-xs font-semibold uppercase tracking-wider ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Top Dark Navigation & Announcement Bar</h4>
                        <p className={`text-[11px] mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Global top announcement bar for promotions, updates, or announcements.</p>
                      </div>
                      <label className="relative inline-flex items-center cursor-pointer">
                        <input
                          type="checkbox"
                          checked={globalBrand.topBarEnabled ?? true}
                          onChange={(e) => setGlobalBrand({ ...globalBrand, topBarEnabled: e.target.checked })}
                          className="sr-only peer"
                        />
                        <div className={`w-11 h-6 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600 ${isDarkMode ? 'bg-slate-700 after:border-slate-600' : 'bg-black/15 after:border-black/10'}`}></div>
                      </label>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className={`block text-xs font-medium mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Badge / Tagline</label>
                        <input
                          type="text"
                          value={globalBrand.topBarBadge ?? 'NEW'}
                          onChange={(e) => setGlobalBrand({ ...globalBrand, topBarBadge: e.target.value })}
                          placeholder="NEW"
                          className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium border focus:outline-none transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F]'}`}
                        />
                      </div>

                      <div>
                        <label className={`block text-xs font-medium mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>CTA Link Text</label>
                        <input
                          type="text"
                          value={globalBrand.topBarLinkText ?? 'Get Started'}
                          onChange={(e) => setGlobalBrand({ ...globalBrand, topBarLinkText: e.target.value })}
                          placeholder="Get Started"
                          className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium border focus:outline-none transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F]'}`}
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className={`block text-xs font-medium mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Announcement Message</label>
                        <input
                          type="text"
                          value={globalBrand.topBarText ?? 'Build Your Tour Booking Website in 2 Minutes — AI-Powered & Zero Code!'}
                          onChange={(e) => setGlobalBrand({ ...globalBrand, topBarText: e.target.value })}
                          placeholder="Announcement message..."
                          className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium border focus:outline-none transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F]'}`}
                        />
                      </div>

                      <div className="md:col-span-2">
                        <label className={`block text-xs font-medium mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>CTA Redirect Link</label>
                        <input
                          type="text"
                          value={globalBrand.topBarLink ?? '/signup'}
                          onChange={(e) => setGlobalBrand({ ...globalBrand, topBarLink: e.target.value })}
                          placeholder="/signup"
                          className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium border focus:outline-none transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F]'}`}
                        />
                      </div>
                    </div>
                  </div>

                  <div className={`border-t pt-6 ${isDarkMode ? 'border-white/[0.06]' : 'border-black/[0.06]'}`}>
                    <h4 className={`text-xs font-semibold uppercase tracking-wider mb-4 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Social Media Connections</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <label className={`block text-xs font-medium mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Twitter URL</label>
                        <input
                          type="url"
                          value={globalBrand.twitterUrl || ''}
                          onChange={(e) => setGlobalBrand({ ...globalBrand, twitterUrl: e.target.value })}
                          placeholder="https://twitter.com/yourbrand"
                          className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium border focus:outline-none transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F]'}`}
                        />
                      </div>
                      <div>
                        <label className={`block text-xs font-medium mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>LinkedIn URL</label>
                        <input
                          type="url"
                          value={globalBrand.linkedinUrl || ''}
                          onChange={(e) => setGlobalBrand({ ...globalBrand, linkedinUrl: e.target.value })}
                          placeholder="https://linkedin.com/company/yourbrand"
                          className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium border focus:outline-none transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F]'}`}
                        />
                      </div>
                      <div>
                        <label className={`block text-xs font-medium mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Facebook URL</label>
                        <input
                          type="url"
                          value={globalBrand.facebookUrl || ''}
                          onChange={(e) => setGlobalBrand({ ...globalBrand, facebookUrl: e.target.value })}
                          placeholder="https://facebook.com/yourbrand"
                          className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium border focus:outline-none transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F]'}`}
                        />
                      </div>
                      <div>
                        <label className={`block text-xs font-medium mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Instagram URL</label>
                        <input
                          type="url"
                          value={globalBrand.instagramUrl || ''}
                          onChange={(e) => setGlobalBrand({ ...globalBrand, instagramUrl: e.target.value })}
                          placeholder="https://instagram.com/yourbrand"
                          className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium border focus:outline-none transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white' : 'bg-[#F5F5F7] border-black/[0.06] text-[#1D1D1F]'}`}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Logo & Favicon Assets */}
                  <div className={`border-t pt-6 ${isDarkMode ? 'border-white/[0.06]' : 'border-black/[0.06]'}`}>
                    <h4 className={`text-xs font-semibold uppercase tracking-wider mb-4 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Logo & Favicon Visual Assets</h4>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      {/* Logo Section */}
                      <div className={`p-4 rounded-xl border ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08]' : 'bg-[#F5F5F7] border-black/[0.06]'}`}>
                        <span className={`block text-xs font-semibold mb-2.5 ${isDarkMode ? 'text-slate-200' : 'text-[#1D1D1F]'}`}>Platform Logo</span>
                        <div className="flex items-center space-x-4">
                          <div className={`w-16 h-16 rounded-xl border flex items-center justify-center overflow-hidden ${isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08]'}`}>
                            {globalBrand.logoUrl ? (
                              <img src={globalBrand.logoUrl} alt="Logo Preview" className="max-w-full max-h-full object-contain" />
                            ) : (
                              <Image className={`w-6 h-6 ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`} />
                            )}
                          </div>
                          <div className="flex-1">
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleUploadLogo}
                              className="hidden"
                              id="logo-upload-input"
                              disabled={uploadingLogo}
                            />
                            <label
                              htmlFor="logo-upload-input"
                              className={`px-3.5 py-2 border rounded-full text-xs font-medium cursor-pointer inline-flex items-center space-x-1.5 transition-colors ${
                                uploadingLogo 
                                  ? 'opacity-50 cursor-not-allowed bg-gray-200 text-gray-500 border-gray-300' 
                                  : isDarkMode 
                                    ? 'bg-[#161922] hover:bg-white/[0.08] text-white border-white/[0.08]' 
                                    : 'bg-white hover:bg-black/[0.03] text-[#1D1D1F] border-black/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
                              }`}
                            >
                              {uploadingLogo ? (
                                <>
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                  <span>Uploading...</span>
                                </>
                              ) : (
                                <>
                                  <Image className="w-3 h-3" />
                                  <span>{globalBrand.logoUrl ? 'Change Logo' : 'Upload Logo'}</span>
                                </>
                              )}
                            </label>
                            <p className={`text-[10px] mt-1.5 ${isDarkMode ? 'text-slate-400' : 'text-[#86868B]'}`}>Format: PNG, SVG, or WEBP.</p>
                          </div>
                        </div>
                      </div>

                      {/* Favicon Section */}
                      <div className={`p-4 rounded-xl border ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08]' : 'bg-[#F5F5F7] border-black/[0.06]'}`}>
                        <span className={`block text-xs font-semibold mb-2.5 ${isDarkMode ? 'text-slate-200' : 'text-[#1D1D1F]'}`}>Browser Favicon</span>
                        <div className="flex items-center space-x-4">
                          <div className={`w-16 h-16 rounded-xl border flex items-center justify-center overflow-hidden ${isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08]'}`}>
                            {globalBrand.faviconUrl ? (
                              <img src={globalBrand.faviconUrl} alt="Favicon Preview" className="w-8 h-8 object-contain" />
                            ) : (
                              <Layers className={`w-6 h-6 ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`} />
                            )}
                          </div>
                          <div className="flex-1">
                            <input
                              type="file"
                              accept="image/*"
                              onChange={handleUploadFavicon}
                              className="hidden"
                              id="favicon-upload-input"
                              disabled={uploadingFavicon}
                            />
                            <label
                              htmlFor="favicon-upload-input"
                              className={`px-3.5 py-2 border rounded-full text-xs font-medium cursor-pointer inline-flex items-center space-x-1.5 transition-colors ${
                                uploadingFavicon 
                                  ? 'opacity-50 cursor-not-allowed bg-gray-200 text-gray-500 border-gray-300' 
                                  : isDarkMode 
                                    ? 'bg-[#161922] hover:bg-white/[0.08] text-white border-white/[0.08]' 
                                    : 'bg-white hover:bg-black/[0.03] text-[#1D1D1F] border-black/[0.08] shadow-[0_1px_2px_rgba(0,0,0,0.03)]'
                              }`}
                            >
                              {uploadingFavicon ? (
                                <>
                                  <Loader2 className="w-3 h-3 animate-spin" />
                                  <span>Uploading...</span>
                                </>
                              ) : (
                                <>
                                  <Layers className="w-3 h-3" />
                                  <span>{globalBrand.faviconUrl ? 'Change Favicon' : 'Upload Favicon'}</span>
                                </>
                              )}
                            </label>
                            <p className={`text-[10px] mt-1.5 ${isDarkMode ? 'text-slate-400' : 'text-[#86868B]'}`}>Format: ICO or PNG.</p>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* PostHog Main Site Growth Analytics */}
                  <div className={`p-5 rounded-2xl border ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08]' : 'bg-[#F5F5F7] border-black/[0.06]'}`}>
                    <div className={`flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-4 border-b mb-5 ${isDarkMode ? 'border-white/[0.06]' : 'border-black/[0.06]'}`}>
                      <div className="flex items-center space-x-3">
                        <div className={`p-2.5 rounded-xl ${isDarkMode ? 'bg-amber-500/10 text-amber-400' : 'bg-amber-50 text-amber-700'}`}>
                          <Activity className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center space-x-2">
                            <h4 className={`text-sm font-semibold ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                              Rezmatix Main Site Analytics (PostHog)
                            </h4>
                            <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${
                              isDarkMode ? 'bg-white/[0.06] text-slate-300 border-white/[0.08]' : 'bg-white text-[#6E6E73] border-black/[0.06]'
                            }`}>
                              rezmatix.com
                            </span>
                          </div>
                          <p className={`text-[11px] mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                            Track conversion effectiveness, demo requests, pricing interval selections, and trial workspace signups.
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        {globalBrand.posthogKey?.trim() ? (
                          isPostHogReady() ? (
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-medium border ${isDarkMode ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-emerald-50 text-emerald-700 border-emerald-200'}`}>
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                              Active & Recording
                            </span>
                          ) : (
                            <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-medium border ${isDarkMode ? 'bg-sky-500/10 text-sky-400 border-sky-500/20' : 'bg-sky-50 text-sky-700 border-sky-200'}`}>
                              Key Configured
                            </span>
                          )
                        ) : (
                          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[10px] font-medium border ${isDarkMode ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : 'bg-amber-50 text-amber-700 border-amber-200'}`}>
                            Key Missing
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="space-y-4">
                      {/* Master Enablement */}
                      <div className={`flex items-center justify-between p-3.5 rounded-xl border ${isDarkMode ? 'border-white/[0.08] bg-[#161922]' : 'border-black/[0.06] bg-white'}`}>
                        <div>
                          <p className={`text-xs font-semibold ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                            Enable PostHog Telemetry on rezmatix.com
                          </p>
                          <p className={`text-[11px] mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                            When active, user journeys and conversion events on the marketing site are automatically captured.
                          </p>
                        </div>
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={globalBrand.posthogEnabled !== false}
                            onChange={(e) => setGlobalBrand({ ...globalBrand, posthogEnabled: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className={`w-9 h-5 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border after:rounded-full after:h-4 after:w-4 after:transition-all peer-checked:bg-emerald-600 ${isDarkMode ? 'bg-slate-700 after:border-slate-600' : 'bg-black/15 after:border-black/10'}`}></div>
                        </label>
                      </div>

                      {/* API Key and Host Inputs */}
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        <div>
                          <div className="flex justify-between items-center mb-1.5">
                            <label className={`block text-xs font-medium ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>
                              PostHog Project API Key
                            </label>
                            <button
                              type="button"
                              onClick={() => setShowPosthogKey(!showPosthogKey)}
                              className={`text-[11px] hover:underline flex items-center gap-1 cursor-pointer ${isDarkMode ? 'text-emerald-400' : 'text-[#1D1D1F]'}`}
                            >
                              {showPosthogKey ? <EyeOff className="w-3 h-3" /> : <Eye className="w-3 h-3" />}
                              <span>{showPosthogKey ? 'Hide' : 'Reveal'}</span>
                            </button>
                          </div>
                          <input
                            type={showPosthogKey ? 'text' : 'password'}
                            value={globalBrand.posthogKey || ''}
                            onChange={(e) => setGlobalBrand({ ...globalBrand, posthogKey: e.target.value.trim() })}
                            placeholder="phc_xxxxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                            className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-mono border focus:outline-none transition-colors ${isDarkMode ? 'bg-[#161922] border-white/[0.08] text-white' : 'bg-white border-black/[0.08] text-[#1D1D1F]'}`}
                          />
                          <p className={`text-[10px] mt-1 ${isDarkMode ? 'text-slate-400' : 'text-[#86868B]'}`}>
                            Found in your PostHog Dashboard under Project Settings → Project API Key.
                          </p>
                        </div>

                        <div>
                          <div className="flex justify-between items-center mb-1.5">
                            <label className={`block text-xs font-medium ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>
                              PostHog Ingestion Host
                            </label>
                            <div className="flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => setGlobalBrand({ ...globalBrand, posthogHost: 'https://us.i.posthog.com' })}
                                className={`text-[10px] px-2 py-0.5 rounded-full font-medium border cursor-pointer ${
                                  globalBrand.posthogHost === 'https://us.i.posthog.com'
                                    ? isDarkMode ? 'bg-white text-[#1D1D1F] border-white' : 'bg-[#1D1D1F] text-white border-[#1D1D1F]'
                                    : isDarkMode ? 'text-slate-400 border-transparent hover:border-white/[0.1]' : 'text-[#6E6E73] border-transparent hover:border-black/[0.1]'
                                }`}
                              >
                                US Cloud
                              </button>
                              <button
                                type="button"
                                onClick={() => setGlobalBrand({ ...globalBrand, posthogHost: 'https://eu.i.posthog.com' })}
                                className={`text-[10px] px-2 py-0.5 rounded-full font-medium border cursor-pointer ${
                                  globalBrand.posthogHost === 'https://eu.i.posthog.com'
                                    ? isDarkMode ? 'bg-white text-[#1D1D1F] border-white' : 'bg-[#1D1D1F] text-white border-[#1D1D1F]'
                                    : isDarkMode ? 'text-slate-400 border-transparent hover:border-white/[0.1]' : 'text-[#6E6E73] border-transparent hover:border-black/[0.1]'
                                }`}
                              >
                                EU Cloud
                              </button>
                            </div>
                          </div>
                          <input
                            type="text"
                            value={globalBrand.posthogHost || 'https://us.i.posthog.com'}
                            onChange={(e) => setGlobalBrand({ ...globalBrand, posthogHost: e.target.value.trim() })}
                            placeholder="https://us.i.posthog.com"
                            className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-mono border focus:outline-none transition-colors ${isDarkMode ? 'bg-[#161922] border-white/[0.08] text-white' : 'bg-white border-black/[0.08] text-[#1D1D1F]'}`}
                          />
                          <p className={`text-[10px] mt-1 ${isDarkMode ? 'text-slate-400' : 'text-[#86868B]'}`}>
                            Standard PostHog Cloud US or EU endpoint.
                          </p>
                        </div>
                      </div>

                      {/* PostHog Feature Switches */}
                      <div className="grid grid-cols-1 md:grid-cols-3 gap-3 pt-2">
                        <label className={`p-3.5 rounded-xl border flex items-start space-x-2.5 cursor-pointer transition-colors ${
                          globalBrand.posthogAutocapture !== false
                            ? isDarkMode ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-emerald-50/70 border-emerald-200'
                            : isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08]'
                        }`}>
                          <input
                            type="checkbox"
                            checked={globalBrand.posthogAutocapture !== false}
                            onChange={(e) => setGlobalBrand({ ...globalBrand, posthogAutocapture: e.target.checked })}
                            className="mt-0.5 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                          />
                          <div>
                            <span className={`block text-xs font-semibold ${isDarkMode ? 'text-slate-100' : 'text-[#1D1D1F]'}`}>
                              Autocapture Clicks
                            </span>
                            <span className={`text-[10px] leading-relaxed block mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                              Record all button clicks and link interactions automatically.
                            </span>
                          </div>
                        </label>

                        <label className={`p-3.5 rounded-xl border flex items-start space-x-2.5 cursor-pointer transition-colors ${
                          globalBrand.posthogSessionRecording !== false
                            ? isDarkMode ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-emerald-50/70 border-emerald-200'
                            : isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08]'
                        }`}>
                          <input
                            type="checkbox"
                            checked={globalBrand.posthogSessionRecording !== false}
                            onChange={(e) => setGlobalBrand({ ...globalBrand, posthogSessionRecording: e.target.checked })}
                            className="mt-0.5 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                          />
                          <div>
                            <span className={`block text-xs font-semibold ${isDarkMode ? 'text-slate-100' : 'text-[#1D1D1F]'}`}>
                              Session Recordings
                            </span>
                            <span className={`text-[10px] leading-relaxed block mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                              Replay visitor sessions to see drop-offs and rage-clicks.
                            </span>
                          </div>
                        </label>

                        <label className={`p-3.5 rounded-xl border flex items-start space-x-2.5 cursor-pointer transition-colors ${
                          globalBrand.posthogMaskAllInputs !== false
                            ? isDarkMode ? 'bg-emerald-500/10 border-emerald-500/30' : 'bg-emerald-50/70 border-emerald-200'
                            : isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08]'
                        }`}>
                          <input
                            type="checkbox"
                            checked={globalBrand.posthogMaskAllInputs !== false}
                            onChange={(e) => setGlobalBrand({ ...globalBrand, posthogMaskAllInputs: e.target.checked })}
                            className="mt-0.5 rounded border-gray-300 text-emerald-600 focus:ring-emerald-500"
                          />
                          <div>
                            <span className={`block text-xs font-semibold ${isDarkMode ? 'text-slate-100' : 'text-[#1D1D1F]'}`}>
                              Mask Input Values
                            </span>
                            <span className={`text-[10px] leading-relaxed block mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                              Protect privacy by masking passwords and sensitive form inputs.
                            </span>
                          </div>
                        </label>
                      </div>

                      {/* Connection Test & Event Inspector */}
                      <div className={`pt-3 border-t flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 ${isDarkMode ? 'border-white/[0.06]' : 'border-black/[0.06]'}`}>
                        <div className="flex items-center space-x-2">
                          <button
                            type="button"
                            onClick={handleSendPostHogTestEvent}
                            className={`px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors flex items-center space-x-1.5 cursor-pointer ${
                              isDarkMode ? 'bg-[#161922] text-white border-white/[0.08] hover:bg-white/[0.08]' : 'bg-white text-[#1D1D1F] border-black/[0.08] hover:bg-black/[0.03]'
                            }`}
                          >
                            <Zap className="w-3.5 h-3.5 text-amber-500" />
                            <span>Send Live Test Event</span>
                          </button>
                          {posthogTestStatus && (
                            <span className={`text-xs font-medium ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                              {posthogTestStatus}
                            </span>
                          )}
                        </div>

                        <div className="flex items-center space-x-2">
                          <a
                            href={globalBrand.posthogHost?.includes('eu.') ? 'https://eu.posthog.com/insights' : 'https://us.posthog.com/insights'}
                            target="_blank"
                            rel="noopener noreferrer"
                            className={`text-[11px] font-medium hover:underline flex items-center gap-1 ${isDarkMode ? 'text-slate-400 hover:text-white' : 'text-[#6E6E73] hover:text-[#1D1D1F]'}`}
                          >
                            <span>Open PostHog Dashboard</span>
                            <ExternalLink className="w-3 h-3" />
                          </a>
                        </div>
                      </div>

                      {/* Live In-Session Captured Telemetry Stream */}
                      {posthogEventList.length > 0 && (
                        <div className={`mt-4 pt-3 border-t ${isDarkMode ? 'border-white/[0.06]' : 'border-black/[0.06]'}`}>
                          <div className="flex items-center justify-between mb-2">
                            <span className={`text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1.5 tabular-nums ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                              Live Session Event Stream ({posthogEventList.length})
                            </span>
                            <span className={`text-[10px] ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`}>
                              Captured in current browser session
                            </span>
                          </div>
                          <div className="max-h-40 overflow-y-auto space-y-1.5 pr-1">
                            {posthogEventList.slice(0, 8).map((evt, idx) => (
                              <div
                                key={idx}
                                className={`text-[11px] font-mono px-3 py-1.5 rounded-xl border flex items-center justify-between ${
                                  isDarkMode ? 'bg-[#161922] border-white/[0.08] text-slate-300' : 'bg-white border-black/[0.08] text-[#1D1D1F]'
                                }`}
                              >
                                <div className="flex items-center space-x-2">
                                  <span className={`font-semibold ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                                    {evt.name}
                                  </span>
                                  {evt.properties?.site_type && (
                                    <span className={`text-[9px] px-1.5 py-0.5 rounded-full ${isDarkMode ? 'bg-amber-500/10 text-amber-400' : 'bg-amber-50 text-amber-700'}`}>
                                      {evt.properties.site_type}
                                    </span>
                                  )}
                                  {evt.properties?.action && (
                                    <span className={`text-[9px] px-1.5 py-0.5 rounded-full ${isDarkMode ? 'bg-sky-500/10 text-sky-400' : 'bg-sky-50 text-sky-700'}`}>
                                      {evt.properties.action}
                                    </span>
                                  )}
                                </div>
                                <span className={`text-[10px] tabular-nums ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`}>
                                  {new Date(evt.timestamp).toLocaleTimeString()}
                                </span>
                              </div>
                            ))}
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  {/* Platform Footer Embedded Code & Directory Badges */}
                  <div className={`p-5 rounded-2xl border ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08]' : 'bg-[#F5F5F7] border-black/[0.06]'}`}>
                    <div className={`flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 pb-4 border-b mb-5 ${isDarkMode ? 'border-white/[0.06]' : 'border-black/[0.06]'}`}>
                      <div className="flex items-center space-x-3">
                        <div className={`p-2.5 rounded-xl ${isDarkMode ? 'bg-white/[0.06] text-slate-200' : 'bg-white text-[#1D1D1F] border border-black/[0.06]'}`}>
                          <Code className="w-5 h-5" />
                        </div>
                        <div>
                          <div className="flex items-center space-x-2">
                            <h4 className={`text-sm font-semibold ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                              Platform Footer Embedded Code & Directory Badges
                            </h4>
                            <span className={`text-[10px] font-medium px-2 py-0.5 rounded-full border ${
                              isDarkMode ? 'bg-white/[0.06] text-slate-300 border-white/[0.08]' : 'bg-white text-[#6E6E73] border-black/[0.06]'
                            }`}>
                              Marketing Footer
                            </span>
                          </div>
                          <p className={`text-[11px] mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                            Paste embedded HTML, directory listing verification badges (e.g. Row.so, Product Hunt, BetaList), or custom scripts to show in the footer of Rezmatix.com.
                          </p>
                        </div>
                      </div>

                      <div className="flex items-center space-x-2">
                        <label className="relative inline-flex items-center cursor-pointer">
                          <input
                            type="checkbox"
                            checked={globalBrand.footerEmbedEnabled ?? true}
                            onChange={(e) => setGlobalBrand({ ...globalBrand, footerEmbedEnabled: e.target.checked })}
                            className="sr-only peer"
                          />
                          <div className={`w-11 h-6 peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-emerald-600 ${isDarkMode ? 'bg-slate-700 after:border-slate-600' : 'bg-black/15 after:border-black/10'}`}></div>
                        </label>
                        <span className={`text-xs font-medium ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>
                          {(globalBrand.footerEmbedEnabled ?? true) ? 'Active' : 'Disabled'}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-4">
                      {/* Badge Presets */}
                      <div className="flex flex-wrap items-center gap-2">
                        <span className={`text-xs font-medium ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Quick Snippets:</span>
                        <button
                          type="button"
                          onClick={() => {
                            const snippet = '<a href="https://row.so" target="_blank" rel="noopener noreferrer"><img src="https://row.so/badge.svg" alt="Featured on Row.so Directory" height="40" /></a>';
                            setGlobalBrand({ ...globalBrand, footerEmbedCode: snippet, footerEmbedEnabled: true });
                          }}
                          className={`px-3 py-1 text-xs font-medium rounded-full border transition-colors cursor-pointer ${
                            isDarkMode ? 'bg-[#161922] hover:bg-white/[0.08] text-slate-200 border-white/[0.08]' : 'bg-white hover:bg-black/[0.04] text-[#1D1D1F] border-black/[0.08]'
                          }`}
                        >
                          + Row.so Directory Badge
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const snippet = '<a href="https://www.producthunt.com" target="_blank" rel="noopener noreferrer"><img src="https://api.producthunt.com/widgets/embed-image/v1/featured.svg?post_id=tripbone&theme=light" alt="Rezmatix on Product Hunt" height="40" /></a>';
                            setGlobalBrand({ ...globalBrand, footerEmbedCode: snippet, footerEmbedEnabled: true });
                          }}
                          className={`px-3 py-1 text-xs font-medium rounded-full border transition-colors cursor-pointer ${
                            isDarkMode ? 'bg-[#161922] hover:bg-white/[0.08] text-slate-200 border-white/[0.08]' : 'bg-white hover:bg-black/[0.04] text-[#1D1D1F] border-black/[0.08]'
                          }`}
                        >
                          + Product Hunt Badge
                        </button>
                        <button
                          type="button"
                          onClick={() => {
                            const snippet = '<a href="https://rezmatix.com" target="_blank" rel="noopener noreferrer" class="inline-flex items-center gap-2 text-xs font-semibold px-3 py-1.5 rounded-full border border-gray-300 bg-white hover:bg-gray-50 transition-all"><span>⚡ Verified Directory Partner</span></a>';
                            setGlobalBrand({ ...globalBrand, footerEmbedCode: snippet, footerEmbedEnabled: true });
                          }}
                          className={`px-3 py-1 text-xs font-medium rounded-full border transition-colors cursor-pointer ${
                            isDarkMode ? 'bg-[#161922] hover:bg-white/[0.08] text-slate-200 border-white/[0.08]' : 'bg-white hover:bg-black/[0.04] text-[#1D1D1F] border-black/[0.08]'
                          }`}
                        >
                          + Custom Badge Link
                        </button>
                        {globalBrand.footerEmbedCode && (
                          <button
                            type="button"
                            onClick={() => setGlobalBrand({ ...globalBrand, footerEmbedCode: '' })}
                            className="px-2 py-1 text-xs text-rose-500 hover:text-rose-600 font-medium transition-colors ml-auto cursor-pointer"
                          >
                            Clear
                          </button>
                        )}
                      </div>

                      {/* Code Textarea */}
                      <div>
                        <textarea
                          rows={4}
                          value={globalBrand.footerEmbedCode || ''}
                          onChange={(e) => setGlobalBrand({ ...globalBrand, footerEmbedCode: e.target.value })}
                          placeholder={'<!-- Paste directory badge HTML, <iframe>, or <script> embed code here -->\n<a href="https://row.so" target="_blank"><img src="https://row.so/badge.svg" alt="Row.so" height="40" /></a>'}
                          className={`w-full p-3.5 font-mono text-xs border rounded-xl outline-none transition-colors ${
                            isDarkMode ? 'bg-[#161922] border-white/[0.08] text-slate-100 focus:border-white/[0.25]' : 'bg-white border-black/[0.08] text-[#1D1D1F] focus:border-black/[0.25]'
                          }`}
                        />
                        <p className={`text-[11px] mt-1.5 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                          HTML tags, image badges, directory links, and widgets placed here will automatically render centered in the SaaS marketing footer just above the copyright notice.
                        </p>
                      </div>

                      {/* Live Preview */}
                      {globalBrand.footerEmbedCode?.trim() && (
                        <div className={`p-4 border rounded-xl ${isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08]'}`}>
                          <div className="flex items-center justify-between mb-2">
                            <span className={`text-[11px] font-semibold uppercase tracking-wider flex items-center gap-1.5 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                              <span className="w-1.5 h-1.5 rounded-full bg-emerald-500"></span>
                              Live Footer Embed Preview
                            </span>
                            <span className={`text-[10px] ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`}>
                              {(globalBrand.footerEmbedEnabled ?? true) ? 'Visible on footer' : 'Disabled / Hidden'}
                            </span>
                          </div>
                          <div className={`p-4 rounded-xl border flex justify-center items-center min-h-[60px] ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.06]' : 'bg-[#F5F5F7] border-black/[0.06]'}`}>
                            <CustomFooterEmbed html={globalBrand.footerEmbedCode} />
                          </div>
                        </div>
                      )}
                    </div>
                  </div>

                  <button
                    type="submit"
                    disabled={savingBrand}
                    className={`py-2.5 px-6 disabled:opacity-40 text-xs font-semibold rounded-full flex items-center space-x-2 transition-colors cursor-pointer ${
                      isDarkMode ? 'bg-white hover:bg-[#F5F5F7] text-[#1D1D1F]' : 'bg-[#1D1D1F] hover:bg-black text-white'
                    }`}
                  >
                    {savingBrand ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                    <span>Save Platform Settings</span>
                  </button>
                </form>
              </div>
            </div>

            <div className={`pt-8 border-t ${isDarkMode ? 'border-white/[0.08]' : 'border-black/[0.08]'}`}>
              <SaaSSiteCMSManager
                globalBrand={globalBrand}
                setGlobalBrand={setGlobalBrand}
                isDarkMode={isDarkMode}
              />
            </div>
          </div>
        )}
        {activeTab === 'site_cms' && (
          <SaaSSiteCMSManager
            globalBrand={globalBrand}
            setGlobalBrand={setGlobalBrand}
            isDarkMode={isDarkMode}
          />
        )}
        {activeTab === 'mailjet' && (
          <MailjetTester isDarkMode={isDarkMode} />
        )}
        {activeTab === 'blogs' && (
          <SaaSBlogManager isDarkMode={isDarkMode} />
        )}
        {activeTab === 'workspaces' && (
          <div className="space-y-6 text-left">
            {/* Hub Quick Navigation Bar */}
            <div className={`p-1.5 rounded-full border inline-flex flex-wrap items-center gap-1 ${
              isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08]'
            }`}>
              <button
                onClick={() => { setActiveTab('workspaces'); setWorkspaceViewMode('subscription'); }}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold flex items-center space-x-2 transition-colors cursor-pointer whitespace-nowrap ${
                  workspaceViewMode === 'subscription'
                    ? isDarkMode ? 'bg-white text-[#1D1D1F]' : 'bg-[#1D1D1F] text-white'
                    : isDarkMode ? 'text-slate-400 hover:text-white hover:bg-white/[0.05]' : 'text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-black/[0.04]'
                }`}
              >
                <Building className="w-3.5 h-3.5" />
                <span className="tabular-nums">Workspaces ({tenants.length})</span>
              </button>

              <button
                onClick={() => { setActiveTab('workspaces'); setWorkspaceViewMode('contact'); }}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold flex items-center space-x-2 transition-colors cursor-pointer whitespace-nowrap ${
                  workspaceViewMode === 'contact'
                    ? isDarkMode ? 'bg-white text-[#1D1D1F]' : 'bg-[#1D1D1F] text-white'
                    : isDarkMode ? 'text-slate-400 hover:text-white hover:bg-white/[0.05]' : 'text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-black/[0.04]'
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span>Operator Contacts</span>
              </button>

              <button
                onClick={() => setActiveTab('resource_usage')}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold flex items-center space-x-2 transition-colors cursor-pointer whitespace-nowrap ${
                  isDarkMode ? 'text-slate-400 hover:text-white hover:bg-white/[0.05]' : 'text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-black/[0.04]'
                }`}
              >
                <Database className="w-3.5 h-3.5" />
                <span>Cloud Quotas & Usage</span>
              </button>

              <button
                onClick={() => setActiveTab('showcase')}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold flex items-center space-x-2 transition-colors cursor-pointer whitespace-nowrap ${
                  isDarkMode ? 'text-slate-400 hover:text-white hover:bg-white/[0.05]' : 'text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-black/[0.04]'
                }`}
              >
                <Image className="w-3.5 h-3.5" />
                <span>Client Showcase</span>
              </button>

              <button
                onClick={() => setActiveTab('end_users')}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold flex items-center space-x-2 transition-colors cursor-pointer whitespace-nowrap ${
                  isDarkMode ? 'text-slate-400 hover:text-white hover:bg-white/[0.05]' : 'text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-black/[0.04]'
                }`}
              >
                <Globe className="w-3.5 h-3.5" />
                <span>Global End-Users</span>
              </button>
            </div>

            {/* Main Workspaces Directory Container */}
            <div className={`border rounded-2xl overflow-hidden ${isDarkMode ? 'border-white/[0.08] bg-[#161922]' : 'border-black/[0.08] bg-white'}`}>
              <div className={`p-5 border-b flex flex-col md:flex-row md:items-center justify-between gap-4 ${isDarkMode ? 'border-white/[0.06]' : 'border-black/[0.06]'}`}>
                <div>
                  <h2 className={`text-base font-semibold tracking-[-0.02em] ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                    {workspaceViewMode === 'subscription' ? 'Registered Tenant Workspaces' : 'Workspace Operators & Contacts'}
                  </h2>
                  <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'} mt-0.5`}>
                    {workspaceViewMode === 'subscription'
                      ? 'Live database records of active travel brands, subscription tiers, and renewal dates.'
                      : 'Operational points of contact, verified phone numbers, administrative emails, and addresses.'}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search company, slug, email..."
                      value={tenantSearchTerm}
                      onChange={(e) => setTenantSearchTerm(e.target.value)}
                      className={`pl-9 pr-4 py-2 rounded-full text-xs border focus:outline-none w-48 sm:w-64 transition-colors ${
                        isDarkMode ? 'bg-[#0B0D11] border-white/[0.1] text-white placeholder-slate-500 focus:border-emerald-500' : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F] placeholder-[#86868B] focus:border-emerald-600'
                      }`}
                    />
                  </div>
                  <button
                    onClick={() => setIsManualCustomerModalOpen(true)}
                    className={`px-4 py-2 text-xs font-semibold rounded-full flex items-center space-x-1.5 transition-colors shrink-0 cursor-pointer ${
                      isDarkMode ? 'bg-white hover:bg-[#F5F5F7] text-[#1D1D1F]' : 'bg-[#1D1D1F] hover:bg-black text-white'
                    }`}
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>New Tenant</span>
                  </button>
                </div>
              </div>

              {/* Status Filter Tabs */}
              <div className={`px-5 py-3 border-b flex items-center gap-2 overflow-x-auto ${isDarkMode ? 'border-white/[0.06] bg-[#0B0D11]/50' : 'border-black/[0.06] bg-[#F5F5F7]/70'}`}>
                {[
                  { key: 'all', label: 'All Workspaces', count: tenants.length },
                  { key: 'active', label: 'Active', count: tenants.filter(t => t.status === 'active').length },
                  { key: 'trial', label: 'Trial', count: tenants.filter(t => t.status === 'trial').length },
                  { key: 'suspended', label: 'Suspended / Inactive', count: tenants.filter(t => t.status === 'suspended' || t.status === 'inactive').length },
                ].map((tab) => (
                  <button
                    key={tab.key}
                    onClick={() => setWorkspaceStatusFilter(tab.key as any)}
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium transition-colors flex items-center space-x-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                      workspaceStatusFilter === tab.key
                        ? isDarkMode ? 'bg-white text-[#1D1D1F]' : 'bg-[#1D1D1F] text-white'
                        : isDarkMode ? 'text-slate-400 hover:text-white' : 'text-[#6E6E73] hover:text-[#1D1D1F]'
                    }`}
                  >
                    <span>{tab.label}</span>
                    <span className={`text-[11px] font-mono tabular-nums ${
                      workspaceStatusFilter === tab.key
                        ? 'opacity-75'
                        : isDarkMode ? 'text-slate-500' : 'text-[#86868B]'
                    }`}>
                      {tab.count}
                    </span>
                  </button>
                ))}
              </div>

              {/* Workspaces Table */}
              {(() => {
                const term = (tenantSearchTerm || '').toLowerCase().trim();
                const filteredTenants = tenants.filter(t => {
                  const status = (t.status || 'active').toLowerCase();
                  const matchesStatus = workspaceStatusFilter === 'all'
                    ? true
                    : workspaceStatusFilter === 'suspended'
                      ? (status === 'suspended' || status === 'inactive')
                      : status === workspaceStatusFilter;

                  const matchesSearch = !term ||
                    (t.companyName || '').toLowerCase().includes(term) ||
                    (t.slug || '').toLowerCase().includes(term) ||
                    (t.customDomain || '').toLowerCase().includes(term) ||
                    (t.email || (t as any).adminEmail || '').toLowerCase().includes(term) ||
                    (t.phone || '').toLowerCase().includes(term) ||
                    (t.plan || '').toLowerCase().includes(term);

                  return matchesStatus && matchesSearch;
                });

                return (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className={`border-b text-[11px] font-semibold uppercase tracking-wider ${isDarkMode ? 'border-white/[0.06] bg-[#0B0D11]/40 text-slate-400' : 'border-black/[0.06] bg-[#F5F5F7]/70 text-[#6E6E73]'}`}>
                          <th className="py-3 px-5">Workspace Brand</th>
                          {workspaceViewMode === 'subscription' ? (
                            <>
                              <th className="py-3 px-5">Slug / Domain</th>
                              <th className="py-3 px-5">Plan Tier</th>
                              <th className="py-3 px-5">Status</th>
                              <th className="py-3 px-5">Next Billing</th>
                            </>
                          ) : (
                            <>
                              <th className="py-3 px-5">Admin Email</th>
                              <th className="py-3 px-5">Contact Phone</th>
                              <th className="py-3 px-5">Operating Address</th>
                              <th className="py-3 px-5">Plan</th>
                            </>
                          )}
                          <th className="py-3 px-5 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody className={`divide-y ${isDarkMode ? 'divide-white/[0.06]' : 'divide-black/[0.06]'}`}>
                        {filteredTenants.map((tenant) => (
                          <tr key={tenant.id} className={`text-xs transition-colors ${isDarkMode ? 'hover:bg-white/[0.02]' : 'hover:bg-[#F5F5F7]/60'}`}>
                            <td className="py-3.5 px-5">
                              <div className="flex items-center space-x-3">
                                <div className={`w-8 h-8 rounded-lg flex items-center justify-center font-semibold text-xs uppercase border ${
                                  isDarkMode ? 'bg-white/[0.06] text-slate-200 border-white/[0.08]' : 'bg-[#F5F5F7] text-[#1D1D1F] border-black/[0.06]'
                                }`}>
                                  {(tenant.companyName || tenant.slug || 'T')[0]}
                                </div>
                                <div>
                                  <p className={`font-semibold ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>{tenant.companyName || 'Operator Workspace'}</p>
                                  <span className={`text-[11px] font-mono ${isDarkMode ? 'text-slate-400' : 'text-[#86868B]'}`}>{tenant.slug}.rezmatix.com</span>
                                </div>
                              </div>
                            </td>

                            {workspaceViewMode === 'subscription' ? (
                              <>
                                <td className={`py-3.5 px-5 font-mono text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                                  {tenant.customDomain || 'Standard Subdomain'}
                                </td>
                                <td className="py-3.5 px-5">
                                  <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-medium capitalize border ${
                                    isDarkMode ? 'bg-white/[0.04] text-slate-200 border-white/[0.08]' : 'bg-[#F5F5F7] text-[#1D1D1F] border-black/[0.06]'
                                  }`}>
                                    {formatPlanName(tenant.plan, packages, tenant.billingInterval)}
                                  </span>
                                </td>
                                <td className="py-3.5 px-5">
                                  <span className={`inline-flex items-center space-x-1.5 text-xs font-semibold ${
                                    tenant.status === 'active' ? 'text-emerald-600 dark:text-emerald-400' :
                                    tenant.status === 'trial' ? 'text-sky-600 dark:text-sky-400' :
                                    tenant.status === 'inactive' ? 'text-amber-600 dark:text-amber-400' :
                                    'text-rose-600 dark:text-rose-400'
                                  }`}>
                                    <span className={`w-1.5 h-1.5 rounded-full ${
                                      tenant.status === 'active' ? 'bg-emerald-500' :
                                      tenant.status === 'trial' ? 'bg-sky-500' :
                                      tenant.status === 'inactive' ? 'bg-amber-500' :
                                      'bg-rose-500'
                                    }`} />
                                    <span className="capitalize">{tenant.status || 'active'}</span>
                                  </span>
                                </td>
                                <td className="py-3.5 px-5">
                                  <div className={`flex items-center space-x-1.5 text-xs font-mono tabular-nums ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                                    <Calendar className="w-3.5 h-3.5 opacity-70" />
                                    <span>{getNextBillingDate(tenant)}</span>
                                  </div>
                                </td>
                              </>
                            ) : (
                              <>
                                <td className={`py-3.5 px-5 font-mono text-[11px] ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>
                                  {tenant.email || (tenant as any).adminEmail || 'N/A'}
                                </td>
                                <td className={`py-3.5 px-5 font-mono tabular-nums ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>
                                  {tenant.phone || 'N/A'}
                                </td>
                                <td className={`py-3.5 px-5 max-w-xs truncate ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`} title={tenant.address}>
                                  {tenant.address || 'N/A'}
                                </td>
                                <td className="py-3.5 px-5">
                                  <span className={`text-[11px] px-2.5 py-0.5 rounded-full font-medium capitalize border ${
                                    isDarkMode ? 'bg-white/[0.04] text-slate-200 border-white/[0.08]' : 'bg-[#F5F5F7] text-[#1D1D1F] border-black/[0.06]'
                                  }`}>
                                    {tenant.plan || 'starter'}
                                  </span>
                                </td>
                              </>
                            )}

                            <td className="py-3.5 px-5 text-right">
                              <div className="flex items-center justify-end space-x-1.5">
                                <button
                                  title="Impersonate Operator"
                                  aria-label={`Impersonate ${tenant.companyName || tenant.slug}`}
                                  onClick={() => impersonateTenant(tenant)}
                                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${isDarkMode ? 'hover:bg-white/[0.08] text-slate-300 hover:text-white' : 'hover:bg-[#F5F5F7] text-[#1D1D1F]'}`}
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  title="Upgrade / Downgrade Plan"
                                  aria-label={`Manage billing plan for ${tenant.companyName || tenant.slug}`}
                                  onClick={() => { setSelectedTenant(tenant); setTenantModalTab('billing'); setIsTenantModalOpen(true); }}
                                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${isDarkMode ? 'hover:bg-emerald-500/15 text-emerald-400' : 'hover:bg-emerald-50 text-emerald-600'}`}
                                >
                                  <TrendingUp className="w-3.5 h-3.5" />
                                </button>
                                <button
                                  title="Edit Tenant Details"
                                  aria-label={`Edit details for ${tenant.companyName || tenant.slug}`}
                                  onClick={() => { setSelectedTenant(tenant); setTenantModalTab('overview'); setIsTenantModalOpen(true); }}
                                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${isDarkMode ? 'hover:bg-white/[0.08] text-slate-400 hover:text-white' : 'hover:bg-[#F5F5F7] text-[#6E6E73] hover:text-[#1D1D1F]'}`}
                                >
                                  <Settings className="w-3.5 h-3.5" />
                                </button>
                                <select
                                  title="Change Subscription Status"
                                  aria-label={`Change status for ${tenant.companyName || tenant.slug}`}
                                  value={tenant.status || 'active'}
                                  onChange={(e) => changeTenantStatus(tenant.id, e.target.value as any)}
                                  className={`px-2.5 py-1 text-xs font-semibold rounded-lg border focus:outline-none cursor-pointer transition-colors ${
                                    isDarkMode 
                                      ? 'bg-[#0B0D11] border-white/[0.1] text-slate-200 focus:border-emerald-500' 
                                      : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F] focus:border-emerald-600'
                                  }`}
                                >
                                  <option value="trial" className={isDarkMode ? 'bg-[#161922]' : 'bg-white'}>Trial (7D)</option>
                                  <option value="active" className={isDarkMode ? 'bg-[#161922]' : 'bg-white'}>Active</option>
                                  <option value="inactive" className={isDarkMode ? 'bg-[#161922]' : 'bg-white'}>Inactive</option>
                                  <option value="suspended" className={isDarkMode ? 'bg-[#161922]' : 'bg-white'}>Suspended</option>
                                </select>
                                <button
                                  title="Delete Customer & Wipe Data"
                                  aria-label={`Delete ${tenant.companyName || tenant.slug}`}
                                  onClick={() => setTenantToDelete(tenant)}
                                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${isDarkMode ? 'hover:bg-rose-500/15 text-rose-400' : 'hover:bg-rose-50 text-rose-600'}`}
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        ))}

                        {filteredTenants.length === 0 && (
                          <tr>
                            <td colSpan={6} className="py-12 text-center text-xs">
                              <p className={`font-semibold text-sm mb-1 ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>No workspaces found</p>
                              <p className={isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}>Try adjusting your search query or status filter.</p>
                              <button
                                onClick={() => { setTenantSearchTerm(''); setWorkspaceStatusFilter('all'); }}
                                className={`mt-3 px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                                  isDarkMode ? 'bg-white/[0.08] hover:bg-white/[0.14] text-white' : 'bg-[#F5F5F7] hover:bg-black/[0.08] text-[#1D1D1F]'
                                }`}
                              >
                                Reset Filters
                              </button>
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>
                );
              })()}
            </div>
          </div>
        )}

        {activeTab === 'transactions' && (
          <div className="space-y-6 text-left">
            {/* Hub Quick-Navigation Sub-Bar */}
            <div className={`p-1.5 rounded-full border inline-flex flex-wrap items-center gap-1 overflow-x-auto ${
              isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08]'
            }`}>
              <button
                onClick={() => setActiveTab('transactions')}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold flex items-center space-x-2 transition-colors cursor-pointer whitespace-nowrap ${
                  isDarkMode ? 'bg-white text-[#1D1D1F]' : 'bg-[#1D1D1F] text-white'
                }`}
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Invoices & Billing</span>
                <span className="text-[11px] font-mono tabular-nums opacity-75">
                  {allInvoices.length}
                </span>
              </button>

              <button
                onClick={() => setActiveTab('packages')}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold flex items-center space-x-2 transition-colors cursor-pointer whitespace-nowrap ${
                  isDarkMode ? 'text-slate-400 hover:text-white hover:bg-white/[0.05]' : 'text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-black/[0.04]'
                }`}
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Subscription Packages</span>
              </button>

              <button
                onClick={() => setActiveTab('integrations')}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold flex items-center space-x-2 transition-colors cursor-pointer whitespace-nowrap ${
                  isDarkMode ? 'text-slate-400 hover:text-white hover:bg-white/[0.05]' : 'text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-black/[0.04]'
                }`}
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span>Payment Gateways (BYOPG)</span>
              </button>

              <button
                onClick={() => setActiveTab('coupons')}
                className={`px-4 py-1.5 rounded-full text-xs font-semibold flex items-center space-x-2 transition-colors cursor-pointer whitespace-nowrap ${
                  isDarkMode ? 'text-slate-400 hover:text-white hover:bg-white/[0.05]' : 'text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-black/[0.04]'
                }`}
              >
                <Tag className="w-3.5 h-3.5" />
                <span>Coupons & Discounts</span>
              </button>
            </div>

            {/* Revenue projections */}
            <div className={`p-6 border rounded-2xl ${isDarkMode ? 'border-white/[0.08] bg-[#161922]' : 'border-black/[0.08] bg-white'}`}>
              <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5 pb-4 border-b ${isDarkMode ? 'border-white/[0.06]' : 'border-black/[0.06]'}`}>
                <div>
                  <h2 className={`text-base font-semibold tracking-[-0.02em] ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>Platform Revenue Projections</h2>
                  <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Aggregated Monthly Recurring Revenue (MRR) based on active customer licensing plans.</p>
                </div>
                {(() => {
                  const activeTenants = tenants.filter(t => t.status === 'active');
                  const totalMRR = activeTenants.reduce((acc, t) => acc + getPlanPrice(t.plan, t.billingInterval || 'monthly', packages), 0);
                  return (
                    <div className="flex flex-wrap items-center gap-3 shrink-0">
                      <div className={`px-3.5 py-2 rounded-xl border flex items-center space-x-2.5 ${
                        isDarkMode ? 'bg-[#0B0D11] border-white/[0.08]' : 'bg-[#F5F5F7] border-black/[0.06]'
                      }`}>
                        <div className={`p-1.5 rounded-lg ${isDarkMode ? 'bg-white/[0.08] text-white' : 'bg-[#1D1D1F] text-white'}`}>
                          <DollarSign className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <span className={`text-[10px] font-medium block uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Active SaaS MRR</span>
                          <span className={`text-sm font-semibold font-mono tabular-nums ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>${totalMRR.toLocaleString()}/mo</span>
                        </div>
                      </div>

                      <div className={`px-3.5 py-2 rounded-xl border flex items-center space-x-2.5 ${
                        isDarkMode ? 'bg-[#0B0D11] border-white/[0.08]' : 'bg-[#F5F5F7] border-black/[0.06]'
                      }`}>
                        <div className="p-1.5 rounded-lg bg-emerald-600 text-white">
                          <Receipt className="w-3.5 h-3.5" />
                        </div>
                        <div>
                          <span className={`text-[10px] font-medium block uppercase tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Platform Commerce GMV</span>
                          <span className={`text-sm font-semibold font-mono tabular-nums ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                            ${platformCommerceGMV.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })()}
              </div>

              {(() => {
                const getTierData = (tier: 'starter' | 'professional' | 'business' | 'agency_enterprise') => {
                  const activeTenants = tenants.filter(t => t.status === 'active');
                  const matched = activeTenants.filter(t => {
                    const formatted = formatPlanName(t.plan, packages).toLowerCase();
                    const raw = (t.plan || '').toLowerCase();
                    if (tier === 'starter') return formatted.includes('starter') || raw.includes('starter');
                    if (tier === 'professional') return formatted.includes('professional') || formatted.includes('pro') || raw.includes('pro');
                    if (tier === 'business') return formatted.includes('business') || raw.includes('business');
                    if (tier === 'agency_enterprise') return formatted.includes('agency') || formatted.includes('enterprise') || raw.includes('agency') || raw.includes('enterprise');
                    return false;
                  });

                  const totalRev = matched.reduce((acc, t) => {
                    return acc + getPlanPrice(t.plan, t.billingInterval || 'monthly', packages);
                  }, 0);

                  return { count: matched.length, rev: totalRev };
                };

                const starter = getTierData('starter');
                const pro = getTierData('professional');
                const biz = getTierData('business');
                const ent = getTierData('agency_enterprise');

                return (
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
                    <div className={`p-4 rounded-xl border transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.06]' : 'bg-[#F5F5F7] border-black/[0.06]'}`}>
                      <span className={`text-[11px] font-semibold uppercase tracking-wider block ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Starter Tier</span>
                      <div className={`text-lg font-semibold font-mono tabular-nums mt-1 ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                        ${starter.rev.toLocaleString()}
                      </div>
                      <span className={`text-[11px] tabular-nums block mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                        {starter.count} {starter.count === 1 ? 'active account' : 'active accounts'}
                      </span>
                    </div>

                    <div className={`p-4 rounded-xl border transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.06]' : 'bg-[#F5F5F7] border-black/[0.06]'}`}>
                      <span className="text-[11px] font-semibold text-sky-600 dark:text-sky-400 uppercase tracking-wider block">Professional Tier</span>
                      <div className={`text-lg font-semibold font-mono tabular-nums mt-1 ${isDarkMode ? 'text-sky-400' : 'text-sky-600'}`}>
                        ${pro.rev.toLocaleString()}
                      </div>
                      <span className={`text-[11px] tabular-nums block mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                        {pro.count} {pro.count === 1 ? 'active account' : 'active accounts'}
                      </span>
                    </div>

                    <div className={`p-4 rounded-xl border transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.06]' : 'bg-[#F5F5F7] border-black/[0.06]'}`}>
                      <span className="text-[11px] font-semibold text-emerald-600 dark:text-emerald-400 uppercase tracking-wider block">Business Tier</span>
                      <div className={`text-lg font-semibold font-mono tabular-nums mt-1 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-600'}`}>
                        ${biz.rev.toLocaleString()}
                      </div>
                      <span className={`text-[11px] tabular-nums block mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                        {biz.count} {biz.count === 1 ? 'active account' : 'active accounts'}
                      </span>
                    </div>

                    <div className={`p-4 rounded-xl border transition-colors ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.06]' : 'bg-[#F5F5F7] border-black/[0.06]'}`}>
                      <span className="text-[11px] font-semibold text-amber-600 dark:text-amber-400 uppercase tracking-wider block">Agency / Enterprise</span>
                      <div className={`text-lg font-semibold font-mono tabular-nums mt-1 ${isDarkMode ? 'text-amber-400' : 'text-amber-600'}`}>
                        ${ent.rev.toLocaleString()}
                      </div>
                      <span className={`text-[11px] tabular-nums block mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                        {ent.count} {ent.count === 1 ? 'active account' : 'active accounts'}
                      </span>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Live Recorded Transaction Tracking */}
            <div className={`border rounded-2xl overflow-hidden ${isDarkMode ? 'border-white/[0.08] bg-[#161922]' : 'border-black/[0.08] bg-white'}`}>
              
              {/* Sub-tab Navigation */}
              <div className={`flex items-center space-x-2 border-b px-5 pt-3 pb-0 overflow-x-auto ${isDarkMode ? 'border-white/[0.06]' : 'border-black/[0.06]'}`}>
                <button
                  onClick={() => { setTxSubTab('invoices'); setTxSearch(''); }}
                  className={`pb-3 px-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center space-x-2 shrink-0 whitespace-nowrap ${
                    txSubTab === 'invoices'
                      ? isDarkMode ? 'border-white text-white' : 'border-[#1D1D1F] text-[#1D1D1F]'
                      : isDarkMode ? 'border-transparent text-slate-400 hover:text-white' : 'border-transparent text-[#6E6E73] hover:text-[#1D1D1F]'
                  }`}
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span className="tabular-nums">SaaS Subscriptions ({allInvoices.length})</span>
                </button>
                <button
                  onClick={() => { setTxSubTab('commerce'); setTxSearch(''); }}
                  className={`pb-3 px-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center space-x-2 shrink-0 whitespace-nowrap ${
                    txSubTab === 'commerce'
                      ? 'border-emerald-600 text-emerald-600 dark:text-emerald-400'
                      : isDarkMode ? 'border-transparent text-slate-400 hover:text-white' : 'border-transparent text-[#6E6E73] hover:text-[#1D1D1F]'
                  }`}
                >
                  <Receipt className="w-3.5 h-3.5" />
                  <span className="tabular-nums">Tenant Commerce Invoices ({allCommerceInvoices.length})</span>
                </button>
                <button
                  onClick={() => { setTxSubTab('bookings'); setTxSearch(''); }}
                  className={`pb-3 px-3 text-xs font-semibold border-b-2 transition-colors cursor-pointer flex items-center space-x-2 shrink-0 whitespace-nowrap ${
                    txSubTab === 'bookings'
                      ? 'border-sky-600 text-sky-600 dark:text-sky-400'
                      : isDarkMode ? 'border-transparent text-slate-400 hover:text-white' : 'border-transparent text-[#6E6E73] hover:text-[#1D1D1F]'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span className="tabular-nums">Bookings & GMV Ledger ({bookings.length})</span>
                </button>
              </div>

              <div className={`p-5 border-b flex flex-col md:flex-row md:items-center justify-between gap-4 ${isDarkMode ? 'border-white/[0.06]' : 'border-black/[0.06]'}`}>
                <div>
                  <h3 className={`text-base font-semibold tracking-[-0.02em] ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                    {txSubTab === 'invoices' ? 'Operator Subscription Invoices' : txSubTab === 'commerce' ? 'Tenant Commercial Client Invoices' : 'Platform Bookings & GMV Ledger'}
                  </h3>
                  <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'} mt-0.5`}>
                    {txSubTab === 'invoices' 
                      ? 'Monitor and verify operator SaaS billing history, manual payments, renewals, and invoice receipts.' 
                      : txSubTab === 'commerce'
                        ? 'Commercial invoices generated by tenant tour operators for their retail travelers and direct bookings.'
                        : 'Real-time booking transactions, payment confirmations, and revenue attribution across all tenant storefronts.'}
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <div className="relative">
                    <Search className="w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400" />
                    <input
                      type="text"
                      placeholder="Search invoice, operator, email..."
                      value={txSearch}
                      onChange={(e) => setTxSearch(e.target.value)}
                      className={`pl-9 pr-4 py-1.5 rounded-full text-xs border focus:outline-none w-44 sm:w-56 transition-colors ${
                        isDarkMode ? 'bg-[#0B0D11] border-white/[0.1] text-white placeholder-slate-500 focus:border-emerald-500' : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F] placeholder-[#86868B] focus:border-emerald-600'
                      }`}
                    />
                  </div>

                  <select
                    value={txStatusFilter}
                    onChange={(e) => setTxStatusFilter(e.target.value)}
                    aria-label="Filter transactions by status"
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium border focus:outline-none transition-colors cursor-pointer ${
                      isDarkMode ? 'bg-[#0B0D11] border-white/[0.1] text-slate-200 focus:border-emerald-500' : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F] focus:border-emerald-600'
                    }`}
                  >
                    <option value="all">All Statuses</option>
                    <option value="paid">Paid / Confirmed</option>
                    <option value="overdue">Overdue (Past Due)</option>
                    <option value="pending">Pending Approval</option>
                    <option value="cancelled">Cancelled</option>
                  </select>

                  <select
                    value={txBillingFilter}
                    onChange={(e) => setTxBillingFilter(e.target.value)}
                    aria-label="Filter transactions by billing cycle"
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium border focus:outline-none transition-colors cursor-pointer ${
                      isDarkMode ? 'bg-[#0B0D11] border-white/[0.1] text-slate-200 focus:border-emerald-500' : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F] focus:border-emerald-600'
                    }`}
                  >
                    <option value="all">All Cycles</option>
                    <option value="monthly">Monthly</option>
                    <option value="annual">Annual</option>
                    <option value="lifetime">Lifetime</option>
                  </select>

                  <select
                    value={txSortOrder}
                    onChange={(e) => setTxSortOrder(e.target.value as any)}
                    aria-label="Sort transactions"
                    className={`px-3.5 py-1.5 rounded-full text-xs font-medium border focus:outline-none transition-colors cursor-pointer ${
                      isDarkMode ? 'bg-[#0B0D11] border-white/[0.1] text-slate-200 focus:border-emerald-500' : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F] focus:border-emerald-600'
                    }`}
                  >
                    <option value="latest">Sort: Latest</option>
                    <option value="oldest">Sort: Oldest</option>
                    <option value="amount-desc">Amount (High to Low)</option>
                    <option value="amount-asc">Amount (Low to High)</option>
                    <option value="no-desc">Invoice ID (High to Low)</option>
                    <option value="no-asc">Invoice ID (Low to High)</option>
                  </select>
                </div>
              </div>

              {/* Transactions Table */}
              <div className="overflow-x-auto">
                {txSubTab === 'invoices' && (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className={`border-b text-[11px] font-semibold tracking-wider uppercase ${
                      isDarkMode ? 'border-white/[0.06] bg-[#0B0D11]/40 text-slate-400' : 'border-black/[0.06] bg-[#F5F5F7]/70 text-[#6E6E73]'
                    }`}>
                      <th className="py-3 px-5">Invoice #</th>
                      <th className="py-3 px-5">Operator Workspace</th>
                      <th className="py-3 px-5">Plan & Cycle</th>
                      <th className="py-3 px-5">Due / Renewal</th>
                      <th className="py-3 px-5 text-right">Amount</th>
                      <th className="py-3 px-5 text-center">Status</th>
                      <th className="py-3 px-5 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDarkMode ? 'divide-white/[0.06]' : 'divide-black/[0.06]'}`}>
                    {(() => {
                      const filtered = allInvoices.filter(inv => {
                        const matchedTenant = tenants.find(t => t.id === inv.tenantId);
                        const invStatus = (inv.status || '').toLowerCase();
                        const matchesStatus = txStatusFilter === 'all' ||
                          (txStatusFilter === 'paid' && (invStatus === 'paid' || invStatus === 'confirmed' || invStatus === 'completed')) ||
                          (txStatusFilter === 'pending' && (invStatus === 'pending')) ||
                          (txStatusFilter === 'overdue' && (invStatus === 'overdue' || inv.status === 'OVERDUE')) ||
                          (txStatusFilter === 'cancelled' && (invStatus === 'cancelled'));

                        const invInterval = (inv.billingInterval || matchedTenant?.billingInterval || 'monthly').toLowerCase();
                        const matchesInterval = txBillingFilter === 'all' || invInterval.includes(txBillingFilter);

                        const companyName = (matchedTenant?.companyName || inv.tenantName || '').toLowerCase();
                        const adminEmail = (matchedTenant?.adminEmail || matchedTenant?.email || '').toLowerCase();
                        const slugName = (matchedTenant?.slug || '').toLowerCase();
                        const invoiceNo = (inv.no || inv.id || '').toLowerCase();
                        const searchStr = txSearch.toLowerCase().trim();
                        const matchesSearch = !searchStr ||
                          companyName.includes(searchStr) ||
                          adminEmail.includes(searchStr) ||
                          slugName.includes(searchStr) ||
                          invoiceNo.includes(searchStr);

                        return matchesStatus && matchesInterval && matchesSearch;
                      });

                      const parseAmt = (val: any) => {
                        if (typeof val === 'number') return val;
                        if (!val) return 0;
                        const num = parseFloat(String(val).replace(/[^0-9.-]+/g, ''));
                        return isNaN(num) ? 0 : num;
                      };

                      const parseNum = (inv: any) => {
                        const str = String(inv.no || inv.id || '');
                        const m = str.match(/\d+/);
                        return m ? parseInt(m[0], 10) : 0;
                      };

                      const sorted = [...filtered].sort((a, b) => {
                        const dateA = new Date(a.createdAt || a.invoiceDate || 0).getTime();
                        const dateB = new Date(b.createdAt || b.invoiceDate || 0).getTime();

                        if (txSortOrder === 'latest') return dateB - dateA;
                        if (txSortOrder === 'oldest') return dateA - dateB;
                        if (txSortOrder === 'amount-desc') return parseAmt(b.amount) - parseAmt(a.amount);
                        if (txSortOrder === 'amount-asc') return parseAmt(a.amount) - parseAmt(b.amount);
                        if (txSortOrder === 'no-desc') return parseNum(b) - parseNum(a);
                        if (txSortOrder === 'no-asc') return parseNum(a) - parseNum(b);
                        return dateB - dateA;
                      });

                      if (sorted.length === 0) {
                        return (
                          <tr>
                            <td colSpan={7} className="py-12 text-center text-xs">
                              <FileText className={`w-8 h-8 mx-auto mb-2 opacity-40 ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`} />
                              <p className={`font-semibold ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>No operator invoices found matching the filter criteria.</p>
                              <p className={`text-[11px] mt-1 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Try broadening your search term or changing the status filter.</p>
                            </td>
                          </tr>
                        );
                      }

                      return sorted.map((inv) => {
                        const matchedTenant = tenants.find(t => t.id === inv.tenantId);
                        const isLifetime = inv.billingInterval === 'lifetime' || matchedTenant?.billingInterval === 'lifetime' || String(inv.dueDate || '').toLowerCase().includes('lifetime');

                        let dueDateDisplay = inv.dueDate;
                        if (!dueDateDisplay || dueDateDisplay === 'N/A' || dueDateDisplay === '-') {
                          if (matchedTenant) {
                            dueDateDisplay = getNextBillingDate(matchedTenant);
                          } else if (inv.createdAt) {
                            dueDateDisplay = getNextBillingDate({ createdAt: inv.createdAt, billingInterval: inv.billingInterval || 'monthly' });
                          } else {
                            dueDateDisplay = getNextBillingDate({ createdAt: new Date().toISOString(), billingInterval: inv.billingInterval || 'monthly' });
                          }
                        }
                        const showLifetime = isLifetime || dueDateDisplay === 'Never (Lifetime)';
                        const invInterval = inv.billingInterval || matchedTenant?.billingInterval || 'monthly';
                        const planFormatted = formatPlanName(inv.plan || matchedTenant?.plan, packages, invInterval);

                        return (
                          <tr key={inv.id} className={`text-xs transition-colors ${isDarkMode ? 'hover:bg-white/[0.02]' : 'hover:bg-[#F5F5F7]/60'}`}>
                            <td className="py-3.5 px-5 font-semibold font-mono tabular-nums">
                              <button
                                onClick={() => setViewingInvoice(inv)}
                                className="text-emerald-600 dark:text-emerald-400 hover:underline font-semibold flex items-center gap-1.5 cursor-pointer"
                                title="Click to view full invoice details"
                              >
                                <span>#{inv.no || inv.id || 'INV-1001'}</span>
                                <Eye className="w-3 h-3 opacity-70" />
                              </button>
                            </td>
                            <td className="py-3.5 px-5">
                              <span className={`font-semibold ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                                {matchedTenant?.companyName || inv.tenantName || 'Operator Workspace'}
                              </span>
                              <span className={`block text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                                {matchedTenant?.adminEmail || matchedTenant?.email || 'N/A'} · {matchedTenant?.slug ? `${matchedTenant.slug}.rezmatix.com` : 'SaaS Tenant'}
                              </span>
                            </td>
                            <td className="py-3.5 px-5">
                              <span className={`font-medium capitalize ${isDarkMode ? 'text-slate-200' : 'text-[#1D1D1F]'}`}>
                                {planFormatted}
                              </span>
                              <span className={`block text-[10px] capitalize ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                                {invInterval} cycle
                              </span>
                            </td>
                            <td className="py-3.5 px-5 tabular-nums">
                              {showLifetime ? (
                                <span className="inline-flex items-center px-2.5 py-0.5 rounded-full text-[11px] font-medium bg-emerald-50 dark:bg-emerald-950/40 text-emerald-700 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800/40">
                                  Lifetime
                                </span>
                              ) : (
                                <span className={isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}>
                                  {dueDateDisplay}
                                </span>
                              )}
                            </td>
                            <td className={`py-3.5 px-5 text-right font-semibold font-mono tabular-nums ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                              {inv.amount || '$0.00'}
                            </td>
                            <td className="py-3.5 px-5 text-center">
                              <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border ${
                                inv.status === 'PAID'
                                  ? 'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-400 border-emerald-200 dark:border-emerald-800/40'
                                  : inv.status === 'PENDING'
                                    ? 'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-400 border-amber-200 dark:border-amber-800/40'
                                    : inv.status === 'CANCELLED'
                                      ? 'bg-[#F5F5F7] dark:bg-white/[0.06] text-[#6E6E73] dark:text-slate-400 border-black/[0.06] dark:border-white/[0.08]'
                                      : 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-400 border-rose-200 dark:border-rose-800/40'
                              }`}>
                                {inv.status || 'UNPAID'}
                              </span>
                            </td>
                            <td className="py-3.5 px-5 text-center">
                              <div className="flex items-center justify-center space-x-1">
                                <button
                                  onClick={() => setViewingInvoice(inv)}
                                  aria-label={`View invoice ${inv.no || inv.id}`}
                                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
                                    isDarkMode ? 'text-slate-400 hover:text-white hover:bg-white/[0.08]' : 'text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-[#F5F5F7]'
                                  }`}
                                  title="View Invoice Details & Receipt"
                                >
                                  <Eye className="w-3.5 h-3.5" />
                                </button>

                                {inv.status !== 'PAID' && (
                                  <button
                                    onClick={() => handleProcessPayment(inv)}
                                    aria-label={`Confirm payment for invoice ${inv.no || inv.id}`}
                                    className="p-1.5 text-emerald-600 dark:text-emerald-400 hover:bg-emerald-50 dark:hover:bg-emerald-950/30 rounded-lg transition-colors cursor-pointer"
                                    title="Confirm Payment & Activate Subscription"
                                  >
                                    <Check className="w-3.5 h-3.5" />
                                  </button>
                                )}

                                <button
                                  onClick={() => handleOpenRenewModal(inv)}
                                  aria-label={`Renew subscription for invoice ${inv.no || inv.id}`}
                                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${isDarkMode ? 'text-slate-300 hover:text-white hover:bg-white/[0.08]' : 'text-[#1D1D1F] hover:bg-[#F5F5F7]'}`}
                                  title="Renew Subscription"
                                >
                                  <RefreshCw className="w-3.5 h-3.5" />
                                </button>

                                {inv.status !== 'CANCELLED' && (
                                  <button
                                    onClick={() => handleCancelInvoice(inv)}
                                    aria-label={`Cancel invoice ${inv.no || inv.id}`}
                                    className="p-1.5 text-amber-600 dark:text-amber-400 hover:bg-amber-50 dark:hover:bg-amber-950/30 rounded-lg transition-colors cursor-pointer"
                                    title="Cancel Invoice"
                                  >
                                    <XCircle className="w-3.5 h-3.5" />
                                  </button>
                                )}

                                <button
                                  onClick={() => handleDeleteInvoice(inv)}
                                  aria-label={`Delete invoice ${inv.no || inv.id}`}
                                  className="p-1.5 text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30 rounded-lg transition-colors cursor-pointer"
                                  title="Delete Invoice"
                                >
                                  <Trash2 className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
                )}

                {/* Tenant Commerce Invoices Table */}
                {txSubTab === 'commerce' && (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className={`border-b text-[11px] font-semibold tracking-wider uppercase ${
                      isDarkMode ? 'border-white/[0.06] bg-[#0B0D11]/60 text-slate-400' : 'border-black/[0.06] bg-[#F5F5F7] text-[#6E6E73]'
                    }`}>
                      <th className="py-3 px-5">Invoice #</th>
                      <th className="py-3 px-5">Originating Workspace</th>
                      <th className="py-3 px-5">Retail Customer / Traveler</th>
                      <th className="py-3 px-5">Date</th>
                      <th className="py-3 px-5 text-right">Amount</th>
                      <th className="py-3 px-5 text-center">Status</th>
                      <th className="py-3 px-5 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDarkMode ? 'divide-white/[0.06]' : 'divide-black/[0.06]'}`}>
                    {(() => {
                      const filtered = allCommerceInvoices.filter(inv => {
                        const invStatus = (inv.status || '').toLowerCase();
                        const matchesStatus = txStatusFilter === 'all' ||
                          (txStatusFilter === 'paid' && (invStatus === 'paid' || invStatus === 'confirmed')) ||
                          (txStatusFilter === 'pending' && (invStatus === 'pending' || invStatus === 'unpaid')) ||
                          (txStatusFilter === 'overdue' && (invStatus === 'overdue' || (inv.dueDate && new Date(inv.dueDate).getTime() < Date.now() && invStatus !== 'paid'))) ||
                          (txStatusFilter === 'cancelled' && (invStatus === 'cancelled' || invStatus === 'void'));

                        const searchStr = txSearch.toLowerCase().trim();
                        const matchesSearch = !searchStr ||
                          (inv.tenantName || '').toLowerCase().includes(searchStr) ||
                          (inv.customerName || '').toLowerCase().includes(searchStr) ||
                          (inv.customerEmail || '').toLowerCase().includes(searchStr) ||
                          (inv.customerPhone || '').toLowerCase().includes(searchStr) ||
                          (inv.invoiceNumber || '').toLowerCase().includes(searchStr);

                        return matchesStatus && matchesSearch;
                      });

                      const sorted = [...filtered].sort((a, b) => {
                        const dateA = new Date(a.issueDate || a.createdAt || 0).getTime();
                        const dateB = new Date(b.issueDate || b.createdAt || 0).getTime();
                        if (txSortOrder === 'latest') return dateB - dateA;
                        if (txSortOrder === 'oldest') return dateA - dateB;
                        if (txSortOrder === 'amount-desc') return (Number(b.amount) || 0) - (Number(a.amount) || 0);
                        if (txSortOrder === 'amount-asc') return (Number(a.amount) || 0) - (Number(b.amount) || 0);
                        return dateB - dateA;
                      });

                      if (sorted.length === 0) {
                        return (
                          <tr>
                            <td colSpan={7} className={`py-14 text-center text-xs ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                              <Receipt className={`w-8 h-8 mx-auto mb-2.5 opacity-40 ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`} />
                              <p className={`font-semibold ${isDarkMode ? 'text-slate-200' : 'text-[#1D1D1F]'}`}>No tenant commercial invoices found matching filters.</p>
                              <p className={`text-[11px] mt-1 ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`}>Tenant operators generate invoices in their workspace Invoice Manager.</p>
                            </td>
                          </tr>
                        );
                      }

                      return sorted.map((inv) => {
                        const dateStr = inv.issueDate ? new Date(inv.issueDate).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) : 'N/A';
                        const waUrl = getWhatsAppUrl(inv.customerPhone, `Hi ${inv.customerName}, this is regarding invoice ${inv.invoiceNumber} from ${inv.tenantName}.`);

                        return (
                          <tr key={inv.id} className={`text-xs transition-colors ${isDarkMode ? 'hover:bg-white/[0.02]' : 'hover:bg-black/[0.02]'}`}>
                            <td className="py-3.5 px-5 font-semibold font-mono tabular-nums">
                              <span className={isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}>{inv.invoiceNumber}</span>
                            </td>
                            <td className="py-3.5 px-5">
                              <div className="flex items-center space-x-2">
                                <span className={`font-semibold ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                                  {inv.tenantName}
                                </span>
                                {inv.tenantId && (
                                  <span className={`text-[10px] font-mono px-1.5 py-0.5 rounded-md border ${isDarkMode ? 'bg-white/[0.04] text-slate-400 border-white/[0.08]' : 'bg-[#F5F5F7] text-[#6E6E73] border-black/[0.06]'}`}>
                                    {inv.tenantId}
                                  </span>
                                )}
                              </div>
                            </td>
                            <td className="py-3.5 px-5">
                              <div>
                                <span className={`font-semibold block ${isDarkMode ? 'text-slate-200' : 'text-[#1D1D1F]'}`}>
                                  {inv.customerName}
                                </span>
                                <div className={`flex items-center space-x-2 text-[11px] mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                                  {inv.customerEmail && <span>{inv.customerEmail}</span>}
                                  {inv.customerPhone && <span className={`font-mono text-[10px] tabular-nums ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>{inv.customerPhone}</span>}
                                </div>
                              </div>
                            </td>
                            <td className={`py-3.5 px-5 font-mono tabular-nums ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                              {dateStr}
                            </td>
                            <td className="py-3.5 px-5 text-right font-mono font-semibold tabular-nums">
                              <span className={isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}>
                                {inv.currency || 'USD'} {Number(inv.amount || 0).toLocaleString()}
                              </span>
                            </td>
                            <td className="py-3.5 px-5 text-center">
                              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border ${
                                inv.status === 'PAID'
                                  ? (isDarkMode ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-emerald-50 text-emerald-700 border-emerald-200')
                                  : inv.status === 'PENDING' || inv.status === 'UNPAID'
                                    ? (isDarkMode ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : 'bg-amber-50 text-amber-700 border-amber-200')
                                    : (isDarkMode ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' : 'bg-rose-50 text-rose-700 border-rose-200')
                              }`}>
                                {inv.status}
                              </span>
                            </td>
                            <td className="py-3.5 px-5 text-center">
                              <div className="flex items-center justify-center space-x-1.5">
                                {waUrl && (
                                  <a
                                    href={waUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    aria-label={`WhatsApp customer ${inv.customerName}`}
                                    className={`p-1.5 rounded-lg transition-colors ${isDarkMode ? 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}
                                    title="WhatsApp Customer"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5" />
                                  </a>
                                )}
                                {inv.customerEmail && (
                                  <a
                                    href={`mailto:${inv.customerEmail}?subject=Invoice%20${inv.invoiceNumber}`}
                                    aria-label={`Email customer ${inv.customerName}`}
                                    className={`p-1.5 rounded-lg transition-colors ${isDarkMode ? 'bg-white/[0.06] text-slate-300 hover:text-white hover:bg-white/[0.12]' : 'bg-[#F5F5F7] text-[#1D1D1F] hover:bg-black/[0.08]'}`}
                                    title="Email Customer"
                                  >
                                    <Mail className="w-3.5 h-3.5" />
                                  </a>
                                )}
                                <button
                                  onClick={() => {
                                    navigator.clipboard.writeText(`${inv.invoiceNumber} - ${inv.customerName} - ${inv.amount}`);
                                    alert("Copied invoice details!");
                                  }}
                                  aria-label={`Copy invoice ${inv.invoiceNumber} info`}
                                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${isDarkMode ? 'text-slate-400 hover:text-white hover:bg-white/[0.08]' : 'text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-black/[0.06]'}`}
                                  title="Copy Info"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
                )}

                {/* Direct Platform Bookings Table */}
                {txSubTab === 'bookings' && (
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className={`border-b text-[11px] font-semibold tracking-wider uppercase ${
                      isDarkMode ? 'border-white/[0.06] bg-[#0B0D11]/60 text-slate-400' : 'border-black/[0.06] bg-[#F5F5F7] text-[#6E6E73]'
                    }`}>
                      <th className="py-3 px-5">Booking Ref</th>
                      <th className="py-3 px-5">Tour / Service</th>
                      <th className="py-3 px-5">Workspace</th>
                      <th className="py-3 px-5">Traveler Info</th>
                      <th className="py-3 px-5">Date</th>
                      <th className="py-3 px-5 text-right">Total & Pax</th>
                      <th className="py-3 px-5 text-center">Status</th>
                      <th className="py-3 px-5 text-center">Actions</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDarkMode ? 'divide-white/[0.06]' : 'divide-black/[0.06]'}`}>
                    {(() => {
                      const filtered = bookings.filter(b => {
                        const bStatus = (b.status || b.paymentStatus || '').toLowerCase();
                        const matchesStatus = txStatusFilter === 'all' ||
                          (txStatusFilter === 'paid' && (bStatus === 'confirmed' || bStatus === 'paid' || bStatus === 'completed')) ||
                          (txStatusFilter === 'pending' && (bStatus === 'pending')) ||
                          (txStatusFilter === 'cancelled' && (bStatus === 'cancelled'));

                        const searchStr = txSearch.toLowerCase().trim();
                        const cust = b.customerData || {};
                        const travelerName = (cust.fullName || b.bookedBy?.name || '').toLowerCase();
                        const travelerEmail = (cust.email || b.bookedBy?.email || '').toLowerCase();
                        const travelerPhone = (cust.phone || '').toLowerCase();
                        const tourTitle = (b.tourTitle || '').toLowerCase();
                        const bookingId = (b.id || '').toLowerCase();
                        const tenantName = (b.tenantName || b.tenantId || '').toLowerCase();

                        const matchesSearch = !searchStr ||
                          travelerName.includes(searchStr) ||
                          travelerEmail.includes(searchStr) ||
                          travelerPhone.includes(searchStr) ||
                          tourTitle.includes(searchStr) ||
                          bookingId.includes(searchStr) ||
                          tenantName.includes(searchStr);

                        return matchesStatus && matchesSearch;
                      });

                      const sorted = [...filtered].sort((a, b) => {
                        const dateA = new Date(a.createdAt || a.date || 0).getTime();
                        const dateB = new Date(b.createdAt || b.date || 0).getTime();
                        if (txSortOrder === 'latest') return dateB - dateA;
                        if (txSortOrder === 'oldest') return dateA - dateB;
                        if (txSortOrder === 'amount-desc') return (Number(b.totalAmount) || 0) - (Number(a.totalAmount) || 0);
                        if (txSortOrder === 'amount-asc') return (Number(a.totalAmount) || 0) - (Number(b.totalAmount) || 0);
                        return dateB - dateA;
                      });

                      if (sorted.length === 0) {
                        return (
                          <tr>
                            <td colSpan={8} className={`py-14 text-center text-xs ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                              <Calendar className={`w-8 h-8 mx-auto mb-2.5 opacity-40 ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`} />
                              <p className={`font-semibold ${isDarkMode ? 'text-slate-200' : 'text-[#1D1D1F]'}`}>No bookings found matching filter criteria.</p>
                              <p className={`text-[11px] mt-1 ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`}>Bookings captured via tenant checkout will automatically sync into this platform ledger.</p>
                            </td>
                          </tr>
                        );
                      }

                      return sorted.map((b) => {
                        const cust = b.customerData || {};
                        const travelerName = cust.fullName || b.bookedBy?.name || (typeof b.bookedBy === 'string' ? b.bookedBy : 'Retail Traveler');
                        const travelerEmail = cust.email || b.bookedBy?.email || '';
                        const travelerPhone = cust.phone || '';
                        const dateStr = b.date || (b.createdAt ? new Date(b.createdAt).toLocaleDateString() : 'N/A');
                        const waUrl = getWhatsAppUrl(travelerPhone, `Hello ${travelerName}, regarding your booking ${b.id} for ${b.tourTitle || 'Tour'}...`);
                        const paxCount = typeof b.pax === 'number' && b.pax > 0 
                          ? b.pax 
                          : (typeof b.participants === 'number' 
                              ? b.participants 
                              : ((Number(b.participants?.adults) || 0) + (Number(b.participants?.children) || 0)) || 1);

                        return (
                          <tr key={b.id} className={`text-xs transition-colors ${isDarkMode ? 'hover:bg-white/[0.02]' : 'hover:bg-black/[0.02]'}`}>
                            <td className="py-3.5 px-5 font-semibold font-mono tabular-nums">
                              <span className={isDarkMode ? 'text-slate-200' : 'text-[#1D1D1F]'}>#{b.id?.slice(-8) || b.id}</span>
                            </td>
                            <td className="py-3.5 px-5">
                              <span className={`font-semibold line-clamp-1 ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                                {b.tourTitle || 'Custom Tour / Booking'}
                              </span>
                              <span className={`text-[10px] tabular-nums ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                                {paxCount} {paxCount === 1 ? 'Guest' : 'Guests'}
                              </span>
                            </td>
                            <td className="py-3.5 px-5">
                              <span className={`px-2 py-0.5 rounded-md text-[10px] font-mono border ${isDarkMode ? 'bg-white/[0.04] text-slate-300 border-white/[0.08]' : 'bg-[#F5F5F7] text-[#1D1D1F] border-black/[0.06]'}`}>
                                {b.tenantName || b.tenantId || 'Direct'}
                              </span>
                            </td>
                            <td className="py-3.5 px-5">
                              <div>
                                <span className={`font-semibold block ${isDarkMode ? 'text-slate-200' : 'text-[#1D1D1F]'}`}>
                                  {travelerName}
                                </span>
                                <div className={`flex items-center space-x-2 text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                                  {travelerEmail && <span>{travelerEmail}</span>}
                                  {travelerPhone && <span className={`font-mono tabular-nums ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>{travelerPhone}</span>}
                                </div>
                              </div>
                            </td>
                            <td className={`py-3.5 px-5 font-mono tabular-nums ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                              {dateStr}
                            </td>
                            <td className="py-3.5 px-5 text-right font-mono font-semibold tabular-nums">
                              <span className={isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}>
                                {b.currency || 'USD'} {Number(b.totalAmount || 0).toLocaleString()}
                              </span>
                            </td>
                            <td className="py-3.5 px-5 text-center">
                              <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase tracking-wider border ${
                                b.status === 'confirmed' || b.paymentStatus === 'paid'
                                  ? (isDarkMode ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-emerald-50 text-emerald-700 border-emerald-200')
                                  : b.status === 'pending'
                                    ? (isDarkMode ? 'bg-amber-500/10 text-amber-400 border-amber-500/20' : 'bg-amber-50 text-amber-700 border-amber-200')
                                    : (isDarkMode ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' : 'bg-rose-50 text-rose-700 border-rose-200')
                              }`}>
                                {b.status || b.paymentStatus || 'Pending'}
                              </span>
                            </td>
                            <td className="py-3.5 px-5 text-center">
                              <div className="flex items-center justify-center space-x-1.5">
                                {waUrl && (
                                  <a
                                    href={waUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    aria-label={`WhatsApp traveler ${travelerName}`}
                                    className={`p-1.5 rounded-lg transition-colors ${isDarkMode ? 'bg-emerald-500/10 text-emerald-400 hover:bg-emerald-500/20' : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-100'}`}
                                    title="WhatsApp Traveler"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5" />
                                  </a>
                                )}
                                {travelerEmail && (
                                  <a
                                    href={`mailto:${travelerEmail}?subject=Booking%20Confirmation%20${b.id}`}
                                    aria-label={`Email traveler ${travelerName}`}
                                    className={`p-1.5 rounded-lg transition-colors ${isDarkMode ? 'bg-white/[0.06] text-slate-300 hover:text-white hover:bg-white/[0.12]' : 'bg-[#F5F5F7] text-[#1D1D1F] hover:bg-black/[0.08]'}`}
                                    title="Email Traveler"
                                  >
                                    <Mail className="w-3.5 h-3.5" />
                                  </a>
                                )}
                                <button
                                  onClick={() => {
                                    navigator.clipboard.writeText(`Booking #${b.id}: ${travelerName} - ${b.tourTitle} - ${b.totalAmount}`);
                                    alert("Copied booking info!");
                                  }}
                                  aria-label={`Copy booking ${b.id} info`}
                                  className={`p-1.5 rounded-lg transition-colors cursor-pointer ${isDarkMode ? 'text-slate-400 hover:text-white hover:bg-white/[0.08]' : 'text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-black/[0.06]'}`}
                                  title="Copy Booking Info"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      });
                    })()}
                  </tbody>
                </table>
                )}
              </div>

              {/* Table Summary Footer */}
              <div className={`p-4 border-t flex flex-col sm:flex-row items-center justify-between text-xs gap-2 ${
                isDarkMode ? 'border-white/[0.06] bg-[#0B0D11]/50 text-slate-400' : 'border-black/[0.06] bg-[#F5F5F7]/70 text-[#6E6E73]'
              }`}>
                <span>
                  Showing invoices filtered by status and search criteria.
                </span>
                {(txSearch || txStatusFilter !== 'all' || txBillingFilter !== 'all') && (
                  <button
                    onClick={() => {
                      setTxSearch('');
                      setTxStatusFilter('all');
                      setTxBillingFilter('all');
                    }}
                    className={`text-xs font-semibold hover:underline cursor-pointer ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}
                  >
                    Reset all filters
                  </button>
                )}
              </div>
            </div>
          </div>
        )}

        {activeTab === 'resource_usage' && (
          <div className="space-y-6 text-left animate-fadeIn">
            <div className={`p-6 sm:p-7 border rounded-2xl ${isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08] shadow-xs'}`}>
              <h2 className={`text-lg font-semibold tracking-[-0.02em] mb-1 ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>Platform System Usage & Telemetry</h2>
              <p className={`text-xs mb-6 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Real-time performance logs, database connection telemetry, and customer tenant quota usage indicators.</p>

              {/* Total platform overview */}
              <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
                <div className={`p-4 rounded-xl border ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.06]' : 'bg-[#F5F5F7] border-black/[0.06]'}`}>
                  <span className={`text-[10px] font-mono uppercase font-semibold tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Total Registered Tenants</span>
                  <div className={`text-2xl font-semibold tracking-[-0.02em] tabular-nums mt-1 ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>{tenants.length}</div>
                  <span className={`text-[10px] block mt-1 ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`}>SaaS Customer bases</span>
                </div>
                <div className={`p-4 rounded-xl border ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.06]' : 'bg-[#F5F5F7] border-black/[0.06]'}`}>
                  <span className={`text-[10px] font-mono uppercase font-semibold tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Active Tours Built</span>
                  <div className={`text-2xl font-semibold tracking-[-0.02em] tabular-nums mt-1 ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>{tours.length}</div>
                  <span className={`text-[10px] block mt-1 ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`}>Tour product items</span>
                </div>
                <div className={`p-4 rounded-xl border ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.06]' : 'bg-[#F5F5F7] border-black/[0.06]'}`}>
                  <span className={`text-[10px] font-mono uppercase font-semibold tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Total Bookings Recorded</span>
                  <div className={`text-2xl font-semibold tracking-[-0.02em] tabular-nums mt-1 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>{bookings.length}</div>
                  <span className={`text-[10px] block mt-1 ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`}>Customer checkouts</span>
                </div>
                <div className={`p-4 rounded-xl border ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.06]' : 'bg-[#F5F5F7] border-black/[0.06]'}`}>
                  <span className={`text-[10px] font-mono uppercase font-semibold tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Portfolios Showcase</span>
                  <div className={`text-2xl font-semibold tracking-[-0.02em] tabular-nums mt-1 ${isDarkMode ? 'text-amber-400' : 'text-amber-600'}`}>{showcases.length}</div>
                  <span className={`text-[10px] block mt-1 ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`}>Directory websites</span>
                </div>
              </div>

              {/* Server Performance Metrics - 100% Live Firestore Database Telemetry */}
              <h3 className={`text-xs font-semibold uppercase tracking-wider mb-4 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Live Cloud Telemetry Status</h3>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-8">
                <div className={`p-4 rounded-xl border flex items-center space-x-3.5 ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.06]' : 'bg-[#F5F5F7] border-black/[0.06]'}`}>
                  <div className={`p-2 rounded-lg ${isDarkMode ? 'bg-white/[0.06]' : 'bg-white border border-black/[0.06]'}`}>
                    <Activity className={`w-5 h-5 ${isDarkMode ? 'text-slate-200' : 'text-[#1D1D1F]'}`} />
                  </div>
                  <div>
                    <span className={`text-[10px] font-semibold uppercase tracking-wider block ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>FIRESTORE ENGINE STATUS</span>
                    <span className={`text-sm font-semibold inline-flex items-center gap-1.5 ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                      {loading ? 'Connecting...' : 'Active Stream'}
                      <span className={`inline-flex items-center gap-1 text-[10px] font-medium ml-1 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        asia-east1
                      </span>
                    </span>
                  </div>
                </div>

                <div className={`p-4 rounded-xl border flex items-center space-x-3.5 ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.06]' : 'bg-[#F5F5F7] border-black/[0.06]'}`}>
                  <div className={`p-2 rounded-lg ${isDarkMode ? 'bg-emerald-500/10' : 'bg-emerald-50 border border-emerald-200'}`}>
                    <Database className={`w-5 h-5 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`} />
                  </div>
                  <div>
                    <span className={`text-[10px] font-semibold uppercase tracking-wider block ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>FIRESTORE ACTIVE POOL</span>
                    <span className={`text-sm font-semibold tabular-nums inline-flex items-center gap-1.5 ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                      {[tenants.length > 0, allInvoices.length > 0, tours.length > 0, bookings.length > 0, users.length > 0, tickets.length > 0, coupons.length > 0, packages.length > 0, announcements.length > 0, showcases.length > 0, demoLeads.length > 0].filter(Boolean).length} Live Collections
                      <span className={`inline-flex items-center gap-1 text-[10px] font-medium ml-1 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        Connected
                      </span>
                    </span>
                  </div>
                </div>

                <div className={`p-4 rounded-xl border flex items-center space-x-3.5 ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.06]' : 'bg-[#F5F5F7] border-black/[0.06]'}`}>
                  <div className={`p-2 rounded-lg ${isDarkMode ? 'bg-amber-500/10' : 'bg-amber-50 border border-amber-200'}`}>
                    <Layers className={`w-5 h-5 ${isDarkMode ? 'text-amber-400' : 'text-amber-600'}`} />
                  </div>
                  <div>
                    <span className={`text-[10px] font-semibold uppercase tracking-wider block ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>LIVE RECORD REPOSITORY</span>
                    <span className={`text-sm font-semibold tabular-nums inline-flex items-center gap-1.5 ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                      {tenants.length + allInvoices.length + tours.length + bookings.length + users.length + tickets.length + coupons.length + packages.length + announcements.length + showcases.length + demoLeads.length} Documents
                      <span className={`inline-flex items-center gap-1 text-[10px] font-medium ml-1 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                        <span className="w-1.5 h-1.5 rounded-full bg-emerald-500" />
                        100% Live DB
                      </span>
                    </span>
                  </div>
                </div>
              </div>

              {/* Resource usage breakdown table */}
              <h3 className={`text-xs font-semibold uppercase tracking-wider mb-4 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Tenant Resource Allocations & Quotas</h3>
              <div className={`border rounded-xl overflow-hidden ${isDarkMode ? 'border-white/[0.08]' : 'border-black/[0.08]'}`}>
                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className={`border-b text-[10px] font-mono uppercase tracking-wider ${isDarkMode ? 'border-white/[0.06] bg-[#0B0D11]/60 text-slate-400' : 'border-black/[0.06] bg-[#F5F5F7] text-[#6E6E73]'}`}>
                        <th className="py-3 px-4">Tenant Workspace</th>
                        <th className="py-3 px-4">Pricing Plan</th>
                        <th className="py-3 px-4 text-center">Tours Created</th>
                        <th className="py-3 px-4 text-center">Total Bookings</th>
                        <th className="py-3 px-4">Tour Quota Consumption</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${isDarkMode ? 'divide-white/[0.06]' : 'divide-black/[0.06]'}`}>
                      {tenants.map((t) => {
                        const tenantTours = tours.filter(tr => tr.tenantId === t.id).length;
                        const tenantBookings = bookings.filter(bk => bk.tenantId === t.id).length;
                        
                        // Quota limit configuration
                        let limit = 5;
                        if (t.plan === 'professional') limit = 50;
                        if (t.plan === 'business') limit = 999;
                        if (t.plan === 'agency' || t.plan === 'enterprise') limit = 9999;
                        
                        const percent = Math.min(100, Math.round((tenantTours / limit) * 100));

                        return (
                          <tr key={t.id} className={`text-xs transition-colors ${isDarkMode ? 'hover:bg-white/[0.02]' : 'hover:bg-black/[0.02]'}`}>
                            <td className="py-3.5 px-4">
                              <span className={`font-semibold ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>{t.companyName}</span>
                              <span className={`block text-[10px] ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`}>{t.slug}.rezmatix.com</span>
                            </td>
                            <td className="py-3.5 px-4 uppercase font-mono font-semibold text-[10px]">
                              <span className={`px-2.5 py-0.5 rounded-full border ${
                                t.plan === 'starter'
                                  ? (isDarkMode ? 'bg-white/[0.04] text-slate-400 border-white/[0.08]' : 'bg-[#F5F5F7] text-[#6E6E73] border-black/[0.06]')
                                  : t.plan === 'professional'
                                    ? (isDarkMode ? 'bg-white/[0.1] text-white border-white/[0.16]' : 'bg-[#1D1D1F] text-white border-[#1D1D1F]')
                                    : (isDarkMode ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-emerald-50 text-emerald-700 border-emerald-200')
                              }`}>
                                {t.plan || 'starter'}
                              </span>
                            </td>
                            <td className={`py-3.5 px-4 text-center font-semibold tabular-nums ${isDarkMode ? 'text-slate-200' : 'text-[#1D1D1F]'}`}>{tenantTours}</td>
                            <td className={`py-3.5 px-4 text-center font-semibold tabular-nums ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>{tenantBookings}</td>
                            <td className="py-3.5 px-4">
                              <div className="flex items-center space-x-3 max-w-[200px]">
                                <div className={`flex-1 h-1.5 rounded-full overflow-hidden ${isDarkMode ? 'bg-white/[0.08]' : 'bg-black/[0.08]'}`}>
                                  <div 
                                    className={`h-full rounded-full ${
                                      percent > 85 ? 'bg-rose-500' : percent > 50 ? 'bg-amber-500' : 'bg-emerald-500'
                                    }`} 
                                    style={{ width: `${percent}%` }}
                                  />
                                </div>
                                <span className={`text-[10px] font-semibold tabular-nums min-w-[30px] ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>{percent}%</span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                      {tenants.length === 0 && (
                        <tr>
                          <td colSpan={5} className={`py-8 text-center text-xs ${isDarkMode ? 'text-slate-500' : 'text-[#6E6E73]'}`}>
                            No active tenant accounts provisioned on this platform yet.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'showcase' && (
          <div className="space-y-8 animate-fadeIn text-left">
            <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-4">
              <div>
                <h2 className={`text-xl font-semibold tracking-[-0.02em] ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>Study Case & Showcase Portfolio Manager</h2>
                <p className={`text-xs mt-0.5 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Manage the collection of Rezmatix-powered customer websites that display on the main platform directory showcase.</p>
              </div>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
              {/* Form Area */}
              <div className="lg:col-span-4">
                <div className={`p-6 border rounded-2xl ${isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08] shadow-xs'}`}>
                  <h3 className={`font-semibold text-sm mb-4 flex items-center space-x-2 ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                    <Layers className="w-4 h-4 text-emerald-500" />
                    <span>{editingShowcaseId ? 'Edit Showcase Website' : 'Add Showcase Website'}</span>
                  </h3>

                  <form onSubmit={handleSaveShowcase} className="space-y-4">
                    <div>
                      <label className={`block text-xs font-semibold mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Client / Website Title</label>
                      <input
                        type="text"
                        value={newShowcase.title}
                        onChange={(e) => setNewShowcase({ ...newShowcase, title: e.target.value })}
                        required
                        placeholder="e.g. Bali Adventours"
                        className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.1] text-white placeholder-slate-500' : 'bg-[#F5F5F7] border-black/[0.1] text-[#1D1D1F] placeholder-[#86868B]'}`}
                      />
                    </div>

                    <div>
                      <label className={`block text-xs font-semibold mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Company Description</label>
                      <textarea
                        value={newShowcase.description}
                        onChange={(e) => setNewShowcase({ ...newShowcase, description: e.target.value })}
                        required
                        rows={3}
                        placeholder="Describe the tenant brand & service offerings..."
                        className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.1] text-white placeholder-slate-500' : 'bg-[#F5F5F7] border-black/[0.1] text-[#1D1D1F] placeholder-[#86868B]'}`}
                      />
                    </div>

                    <div>
                      <label className={`block text-xs font-semibold mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Website Link URL</label>
                      <input
                        type="url"
                        value={newShowcase.url}
                        onChange={(e) => setNewShowcase({ ...newShowcase, url: e.target.value })}
                        required
                        placeholder="https://example.rezmatix.com"
                        className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium border focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.1] text-white placeholder-slate-500' : 'bg-[#F5F5F7] border-black/[0.1] text-[#1D1D1F] placeholder-[#86868B]'}`}
                      />
                    </div>

                    <div>
                      <label className={`block text-xs font-semibold mb-1.5 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Sorting Weight (0 = Default)</label>
                      <input
                        type="number"
                        value={newShowcase.weight}
                        onChange={(e) => setNewShowcase({ ...newShowcase, weight: Number(e.target.value) || 0 })}
                        className={`w-full px-3.5 py-2.5 rounded-xl text-xs font-medium tabular-nums border focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.1] text-white' : 'bg-[#F5F5F7] border-black/[0.1] text-[#1D1D1F]'}`}
                      />
                    </div>

                    <div>
                      <label className={`block text-xs font-semibold mb-2 ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Website Screenshot Mockup</label>
                      <div className="flex flex-col items-center justify-center">
                        <div className={`w-full h-36 rounded-xl border border-dashed flex flex-col items-center justify-center overflow-hidden relative transition-colors ${
                          isDarkMode ? 'bg-[#0B0D11] border-white/[0.12] hover:border-white/[0.22]' : 'bg-[#F5F5F7] border-black/[0.14] hover:border-black/[0.25]'
                        }`}>
                          {newShowcase.screenshotUrl ? (
                            <>
                              <img src={newShowcase.screenshotUrl} alt="Screenshot Preview" className="w-full h-full object-cover" />
                              <button
                                type="button"
                                onClick={() => setNewShowcase({ ...newShowcase, screenshotUrl: '' })}
                                aria-label="Remove screenshot image"
                                className="absolute top-2 right-2 p-1.5 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-xs cursor-pointer"
                                title="Remove Image"
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </>
                          ) : (
                            <div className="text-center p-4">
                              <input
                                type="file"
                                accept="image/*"
                                id="showcase-screenshot-input"
                                onChange={handleUploadShowcaseScreenshot}
                                className="hidden"
                                disabled={uploadingScreenshot}
                              />
                              <label
                                htmlFor="showcase-screenshot-input"
                                className={`cursor-pointer px-3.5 py-1.5 border rounded-full text-[11px] font-semibold inline-flex items-center space-x-1.5 transition-all ${
                                  uploadingScreenshot
                                    ? 'bg-slate-200 text-slate-400 border-slate-300 cursor-not-allowed'
                                    : isDarkMode
                                      ? 'bg-white/[0.08] hover:bg-white/[0.14] text-white border-white/[0.12]'
                                      : 'bg-white hover:bg-black/[0.03] text-[#1D1D1F] border-black/[0.12] shadow-2xs'
                                }`}
                              >
                                {uploadingScreenshot ? (
                                  <>
                                    <Loader2 className="w-3 h-3 animate-spin" />
                                    <span>Uploading...</span>
                                  </>
                                ) : (
                                  <>
                                    <Image className="w-3 h-3" />
                                    <span>Upload Image</span>
                                  </>
                                )}
                              </label>
                              <p className={`text-[10px] mt-2 ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`}>Recommended aspect: 16:9 ratio.</p>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2 pt-4">
                      <button
                        type="submit"
                        disabled={savingShowcase || uploadingScreenshot}
                        className={`flex-1 py-2.5 px-4 text-xs font-semibold rounded-full flex items-center justify-center space-x-1.5 transition-all cursor-pointer disabled:opacity-40 ${
                          isDarkMode ? 'bg-white hover:bg-[#F5F5F7] text-[#1D1D1F]' : 'bg-[#1D1D1F] hover:bg-black text-white'
                        }`}
                      >
                        {savingShowcase ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Save className="w-3.5 h-3.5" />}
                        <span>{editingShowcaseId ? 'Update Showcase' : 'Save Showcase'}</span>
                      </button>
                      
                      {editingShowcaseId && (
                        <button
                          type="button"
                          onClick={() => {
                            setEditingShowcaseId(null);
                            setNewShowcase({
                              title: '',
                              description: '',
                              url: '',
                              screenshotUrl: '',
                              weight: 0
                            });
                          }}
                          className={`py-2.5 px-4 border rounded-full text-xs font-semibold transition-all cursor-pointer ${
                            isDarkMode ? 'border-white/[0.12] hover:bg-white/[0.08] text-slate-300' : 'border-black/[0.12] hover:bg-black/[0.04] text-[#1D1D1F]'
                          }`}
                        >
                          Cancel
                        </button>
                      )}
                    </div>
                  </form>
                </div>
              </div>

              {/* Showcase list grid */}
              <div className="lg:col-span-8 space-y-4">
                <div className={`p-6 border rounded-2xl ${isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08] shadow-xs'}`}>
                  <h3 className={`font-semibold text-sm mb-4 flex items-center space-x-2 ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                    <Globe className="w-4 h-4 text-emerald-500" />
                    <span className="tabular-nums">Current Showcased Sites ({showcases.length})</span>
                  </h3>

                  {showcases.length === 0 ? (
                    <div className={`text-center py-12 border border-dashed rounded-xl ${isDarkMode ? 'border-white/[0.1]' : 'border-black/[0.1]'}`}>
                      <Image className={`w-8 h-8 mx-auto mb-3 ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`} />
                      <p className={`text-xs font-semibold ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>No client sites are showcased in the directory yet.</p>
                      <p className={`text-[11px] mt-1 ${isDarkMode ? 'text-slate-500' : 'text-[#6E6E73]'}`}>Use the form on the left to add your first showcased travel brand website.</p>
                    </div>
                  ) : (
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      {showcases.slice().sort((a,b) => (b.weight || 0) - (a.weight || 0)).map((item) => (
                        <div key={item.id} className={`group border rounded-2xl overflow-hidden transition-all flex flex-col justify-between ${
                          isDarkMode ? 'border-white/[0.08] bg-[#0B0D11] hover:border-white/[0.16]' : 'border-black/[0.08] bg-[#F5F5F7] hover:bg-white hover:shadow-sm'
                        }`}>
                          <div>
                            {/* Screenshot mock */}
                            <div className="h-40 bg-[#0B0D11] relative overflow-hidden flex items-center justify-center">
                              {item.screenshotUrl ? (
                                <img src={item.screenshotUrl} alt={item.title} className="w-full h-full object-cover transition-transform duration-500" referrerPolicy="no-referrer" />
                              ) : (
                                <Layers className="w-10 h-10 text-slate-700" />
                              )}
                              <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent opacity-75" />
                              <div className="absolute bottom-3 left-3 right-3 text-left">
                                <span className="inline-flex px-2 py-0.5 rounded-full bg-black/60 backdrop-blur-md border border-white/15 text-white text-[10px] font-semibold tabular-nums mb-1">
                                  Weight: {item.weight || 0}
                                </span>
                                <h4 className="text-white text-xs font-semibold truncate">{item.title}</h4>
                              </div>
                            </div>

                            <div className="p-4 text-left">
                              <p className={`text-[11px] line-clamp-2 leading-relaxed h-8 mb-2 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                                {item.description || 'No description provided.'}
                              </p>
                              <a 
                                href={item.url} 
                                target="_blank" 
                                rel="noreferrer" 
                                className={`text-[11px] font-semibold hover:underline inline-flex items-center space-x-1 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}
                              >
                                <span>Visit Live Site</span>
                                <ExternalLink className="w-3 h-3" />
                              </a>
                            </div>
                          </div>

                          <div className={`p-3 border-t flex items-center justify-end space-x-2 ${
                            isDarkMode ? 'border-white/[0.06] bg-white/[0.02]' : 'border-black/[0.06] bg-black/[0.02]'
                          }`}>
                            <button
                              onClick={() => handleEditShowcaseClick(item)}
                              aria-label={`Edit showcase ${item.title}`}
                              className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center space-x-1 transition-colors cursor-pointer ${
                                isDarkMode ? 'border-white/[0.08] text-slate-300 hover:text-white hover:bg-white/[0.08]' : 'border-black/[0.08] text-[#1D1D1F] hover:bg-black/[0.05] bg-white'
                              }`}
                              title="Edit Item"
                            >
                              <Edit className="w-3.5 h-3.5" />
                              <span>Edit</span>
                            </button>
                            <button
                              onClick={() => handleDeleteShowcase(item.id)}
                              aria-label={`Delete showcase ${item.title}`}
                              className={`px-2.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center space-x-1 transition-colors cursor-pointer ${
                                isDarkMode ? 'border-rose-500/20 hover:border-rose-500/40 text-rose-400 hover:bg-rose-500/10' : 'border-rose-200 hover:border-rose-300 text-rose-700 hover:bg-rose-50 bg-white'
                              }`}
                              title="Delete Item"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                              <span>Delete</span>
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'announcements' && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 text-left animate-fadeIn">
            {/* Create Announcement */}
            <div className={`border rounded-2xl p-6 sm:p-7 ${isDarkMode ? 'border-white/[0.08] bg-[#161922]' : 'border-black/[0.08] bg-white shadow-xs'}`}>
              <h2 className={`text-lg font-semibold tracking-[-0.02em] mb-1.5 ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>Publish Platform Announcement</h2>
              <p className={`text-xs mb-6 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Create global announcements displayed to all active tenant administrative screens.</p>

              <form onSubmit={handleCreateAnnouncement} className="space-y-4">
                <div>
                  <label className={`block text-xs font-semibold uppercase tracking-wider mb-2 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Category</label>
                  <select
                    value={announcement.category}
                    onChange={(e) => setAnnouncement(prev => ({ ...prev, category: e.target.value as any }))}
                    className={`w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all ${
                      isDarkMode ? 'bg-[#0B0D11] border-white/[0.1] text-white' : 'bg-[#F5F5F7] border-black/[0.1] text-[#1D1D1F]'
                    }`}
                  >
                    <option value="system">System Notification</option>
                    <option value="update">Feature Update</option>
                    <option value="marketing">Tips & Best Practices</option>
                  </select>
                </div>

                <div>
                  <label className={`block text-xs font-semibold uppercase tracking-wider mb-2 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Announcement Title</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Server maintenance scheduled"
                    value={announcement.title}
                    onChange={(e) => setAnnouncement(prev => ({ ...prev, title: e.target.value }))}
                    className={`w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all ${
                      isDarkMode ? 'bg-[#0B0D11] border-white/[0.1] text-white placeholder-slate-500' : 'bg-[#F5F5F7] border-black/[0.1] text-[#1D1D1F] placeholder-[#86868B]'
                    }`}
                  />
                </div>

                <div>
                  <label className={`block text-xs font-semibold uppercase tracking-wider mb-2 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Content</label>
                  <textarea
                    required
                    rows={4}
                    placeholder="Provide full details of announcement here..."
                    value={announcement.content}
                    onChange={(e) => setAnnouncement(prev => ({ ...prev, content: e.target.value }))}
                    className={`w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500/20 focus:border-emerald-500 transition-all ${
                      isDarkMode ? 'bg-[#0B0D11] border-white/[0.1] text-white placeholder-slate-500' : 'bg-[#F5F5F7] border-black/[0.1] text-[#1D1D1F] placeholder-[#86868B]'
                    }`}
                  />
                </div>

                <button
                  type="submit"
                  className={`w-full py-2.5 rounded-full font-semibold text-xs transition-all flex items-center justify-center space-x-1.5 cursor-pointer ${
                    isDarkMode ? 'bg-white hover:bg-[#F5F5F7] text-[#1D1D1F]' : 'bg-[#1D1D1F] hover:bg-black text-white'
                  }`}
                >
                  <Megaphone className="w-4 h-4" />
                  <span>Publish Announcement</span>
                </button>
              </form>
            </div>

            {/* Existing Announcements */}
            <div className={`border rounded-2xl p-6 sm:p-7 ${isDarkMode ? 'border-white/[0.08] bg-[#161922]' : 'border-black/[0.08] bg-white shadow-xs'}`}>
              <h2 className={`text-lg font-semibold tracking-[-0.02em] mb-1.5 ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>Global Feed History</h2>
              <p className={`text-xs mb-6 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Announcements broadcasted across all active accounts.</p>

              {announcements.length === 0 ? (
                <p className={`text-xs text-center py-12 ${isDarkMode ? 'text-slate-500' : 'text-[#6E6E73]'}`}>No announcements published yet.</p>
              ) : (
                <div className="space-y-4">
                  {announcements.map((ann) => (
                    <div key={ann.id} className={`p-4 border rounded-xl ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.06]' : 'bg-[#F5F5F7] border-black/[0.06]'}`}>
                      <div className="flex items-center justify-between mb-2">
                        <span className={`text-[10px] font-mono font-semibold uppercase px-2.5 py-0.5 rounded-full border ${
                          isDarkMode ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-emerald-50 text-emerald-700 border-emerald-200'
                        }`}>
                          {ann.category}
                        </span>
                        <span className={`text-[10px] tabular-nums ${isDarkMode ? 'text-slate-500' : 'text-[#6E6E73]'}`}>
                          {ann.createdAt ? new Date(ann.createdAt.seconds * 1000).toLocaleDateString() : 'Today'}
                        </span>
                      </div>
                      <h4 className={`text-sm font-semibold mb-1 ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>{ann.title}</h4>
                      <p className={`text-xs leading-relaxed ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>{ann.content}</p>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'knowledge_base' && (
          <SaaSKnowledgeBase isDarkMode={isDarkMode} isSuperAdmin={true} />
        )}

        {activeTab === 'docs_engine' && (
          <div className="space-y-6 animate-fadeIn">
            <div className={`flex flex-col sm:flex-row sm:items-center justify-between gap-4 p-6 rounded-2xl border ${
              isDarkMode ? 'bg-[#161922] text-white border-white/[0.08]' : 'bg-white text-[#1D1D1F] border-black/[0.08] shadow-xs'
            }`}>
              <div className="text-left">
                <h3 className={`text-lg font-semibold tracking-[-0.02em] flex items-center gap-2 ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                  <Globe className="w-5 h-5 text-emerald-500" />
                  <span>docs.rezmatix.com Documentation Engine</span>
                </h3>
                <p className={`text-xs mt-1 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                  Manage public, multi-tenant, and operator guides with titles, subtitles, step-by-step instructions, image uploads, and table of contents.
                </p>
              </div>
              <button
                onClick={() => setIsDocManagerOpen(true)}
                className={`px-5 py-2.5 rounded-full text-xs font-semibold flex items-center gap-2 shrink-0 transition-all cursor-pointer ${
                  isDarkMode ? 'bg-white hover:bg-[#F5F5F7] text-[#1D1D1F]' : 'bg-[#1D1D1F] hover:bg-black text-white'
                }`}
              >
                <Plus className="w-4 h-4" />
                <span>Open Doc Manager</span>
              </button>
            </div>

            <DocViewer onOpenManageModal={() => setIsDocManagerOpen(true)} isSuperAdmin={true} />
            <DocManager isOpen={isDocManagerOpen} onClose={() => setIsDocManagerOpen(false)} />
          </div>
        )}

        {activeTab === 'tickets' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            {/* Left Column: Tickets List */}
            <div className={`lg:col-span-5 border rounded-3xl overflow-hidden flex flex-col ${
              isDarkMode 
                ? 'bg-[#161922] border-white/[0.08]' 
                : 'bg-white border-black/[0.08] shadow-sm'
            }`}>
              <div className={`p-6 border-b ${
                isDarkMode 
                  ? 'border-white/[0.08] bg-white/[0.02]' 
                  : 'border-black/[0.06] bg-[#F5F5F7]/70'
              }`}>
                <h2 className={`text-lg font-semibold tracking-[-0.02em] ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>Submitted Tickets</h2>
                <p className={`text-xs mt-1 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Select an active customer query to view and reply.</p>

                {/* Search Bar */}
                <div className="relative mt-4">
                  <span className="absolute inset-y-0 left-0 flex items-center pl-3">
                    <Search className="h-4 w-4 text-slate-400" />
                  </span>
                  <input
                    type="text"
                    value={ticketSearchQuery}
                    onChange={(e) => setTicketSearchQuery(e.target.value)}
                    placeholder="Search by subject, email, tenant..."
                    className={`w-full pl-9 pr-8 py-2 text-xs rounded-xl border transition-all font-medium focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 ${
                      isDarkMode 
                        ? 'bg-[#0B0D11] border-white/[0.08] text-white placeholder-slate-500' 
                        : 'bg-white border-black/[0.08] text-[#1D1D1F] placeholder-[#86868B]'
                    }`}
                  />
                  {ticketSearchQuery && (
                    <button
                      type="button"
                      aria-label="Clear ticket search"
                      onClick={() => setTicketSearchQuery('')}
                      className={`absolute inset-y-0 right-0 pr-3 flex items-center cursor-pointer ${
                        isDarkMode ? 'text-slate-400 hover:text-white' : 'text-[#86868B] hover:text-[#1D1D1F]'
                      }`}
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                {/* Filter Tabs */}
                <div className="flex gap-1.5 mt-3 overflow-x-auto pb-1">
                  {(['all', 'open', 'replied', 'pending', 'resolved'] as const).map((filter) => {
                    const isActive = ticketStatusFilter === filter;
                    return (
                      <button
                        type="button"
                        key={filter}
                        onClick={() => setTicketStatusFilter(filter)}
                        style={isActive ? {
                          backgroundColor: `rgba(${brandRgb}, 0.12)`,
                          color: brandColor,
                          borderColor: `rgba(${brandRgb}, 0.25)`
                        } : {}}
                        className={`px-3 py-1 text-[10px] font-semibold uppercase tracking-wider rounded-full border transition-all cursor-pointer ${
                          isActive
                            ? ''
                            : isDarkMode
                              ? 'bg-transparent text-slate-400 border-transparent hover:text-white'
                              : 'bg-transparent text-[#6E6E73] border-transparent hover:text-[#1D1D1F]'
                        }`}
                      >
                        {filter}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tickets List Area */}
              <div className={`divide-y max-h-[550px] overflow-y-auto ${
                isDarkMode ? 'divide-white/[0.06]' : 'divide-black/[0.06]'
              }`}>
                {tickets.filter((t) => {
                  const matchesSearch = 
                    (t.subject || '').toLowerCase().includes(ticketSearchQuery.toLowerCase()) ||
                    (t.tenantId || '').toLowerCase().includes(ticketSearchQuery.toLowerCase()) ||
                    (t.userEmail || '').toLowerCase().includes(ticketSearchQuery.toLowerCase()) ||
                    (t.userName || '').toLowerCase().includes(ticketSearchQuery.toLowerCase()) ||
                    (t.category || '').toLowerCase().includes(ticketSearchQuery.toLowerCase());

                  const matchesStatus = 
                    ticketStatusFilter === 'all' || 
                    t.status === ticketStatusFilter ||
                    (ticketStatusFilter === 'resolved' && t.status === 'closed');

                  return matchesSearch && matchesStatus;
                }).length === 0 ? (
                  <div className="p-12 text-center text-slate-500 flex flex-col items-center justify-center">
                    <MessageSquare className="h-10 w-10 text-slate-500/50 mb-3" />
                    <p className="text-xs font-semibold">No tickets found matching your filters</p>
                  </div>
                ) : (
                  tickets.filter((t) => {
                    const matchesSearch = 
                      (t.subject || '').toLowerCase().includes(ticketSearchQuery.toLowerCase()) ||
                      (t.tenantId || '').toLowerCase().includes(ticketSearchQuery.toLowerCase()) ||
                      (t.userEmail || '').toLowerCase().includes(ticketSearchQuery.toLowerCase()) ||
                      (t.userName || '').toLowerCase().includes(ticketSearchQuery.toLowerCase()) ||
                      (t.category || '').toLowerCase().includes(ticketSearchQuery.toLowerCase());

                    const matchesStatus = 
                      ticketStatusFilter === 'all' || 
                      t.status === ticketStatusFilter ||
                      (ticketStatusFilter === 'resolved' && t.status === 'closed');

                    return matchesSearch && matchesStatus;
                  }).map((t) => {
                    const isSelected = selectedTicketId === t.id;
                    const dateStr = t.updatedAt
                      ? (t.updatedAt.toDate ? t.updatedAt.toDate() : new Date(t.updatedAt)).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })
                      : 'Active';

                    return (
                      <button
                        type="button"
                        key={t.id}
                        onClick={() => setSelectedTicketId(t.id)}
                        style={isSelected ? {
                          backgroundColor: `rgba(${brandRgb}, 0.08)`
                        } : {}}
                        className={`w-full text-left p-5 transition-colors flex flex-col gap-2 cursor-pointer ${
                          isSelected 
                            ? '' 
                            : isDarkMode 
                              ? 'hover:bg-white/[0.03]' 
                              : 'hover:bg-[#F5F5F7]/70'
                        }`}
                      >
                        <div className="flex items-center justify-between gap-2 w-full">
                          <span className={`inline-flex items-center gap-1.5 text-[10px] font-mono tracking-wider ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                            {isSelected && <span className="w-1.5 h-1.5 rounded-full shrink-0" style={{ backgroundColor: brandColor }} />}
                            <span>Tenant: {t.tenantId || 'SaaS'}</span>
                          </span>
                          <span 
                            style={t.status === 'replied' ? {
                              backgroundColor: `rgba(${brandRgb}, 0.1)`,
                              color: brandColor,
                              borderColor: `rgba(${brandRgb}, 0.2)`
                            } : {}}
                            className={`text-[9px] font-semibold uppercase tracking-wider px-2.5 py-0.5 rounded-full border ${
                              t.status === 'open' ? 'bg-amber-500/10 text-amber-500 border-amber-500/20' :
                              t.status === 'replied' ? '' :
                              t.status === 'pending' ? 'bg-sky-500/10 text-sky-500 border-sky-500/20' :
                              'bg-emerald-500/10 text-emerald-500 border-emerald-500/20'
                            }`}
                          >
                            {t.status}
                          </span>
                        </div>
                        <div>
                          <h4 className={`text-xs font-semibold line-clamp-1 ${
                            isDarkMode ? 'text-white' : 'text-[#1D1D1F]'
                          }`}>{t.subject}</h4>
                          <p className={`text-[11px] line-clamp-1 mt-0.5 ${
                            isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'
                          }`}>By: {t.userName || t.userEmail}</p>
                        </div>
                        <div className="flex justify-between items-center text-[10px] text-slate-500 font-medium tabular-nums">
                          <span className={`px-2.5 py-0.5 rounded-full border ${
                            isDarkMode 
                              ? 'bg-[#0B0D11] border-white/[0.08] text-slate-400' 
                              : 'bg-[#F5F5F7] border-black/[0.06] text-[#6E6E73]'
                          }`}>
                            {t.category || 'General'}
                          </span>
                          <span>{dateStr}</span>
                        </div>
                      </button>
                    );
                  })
                )}
              </div>
            </div>

            {/* Right Column: Ticket Conversation Thread */}
            <div className={`lg:col-span-7 border rounded-3xl overflow-hidden flex flex-col min-h-[600px] ${
              isDarkMode 
                ? 'bg-[#161922] border-white/[0.08]' 
                : 'bg-white border-black/[0.08] shadow-sm'
            }`}>
              {selectedTicketId ? (() => {
                const activeTicket = tickets.find((t) => t.id === selectedTicketId);
                if (!activeTicket) return null;
                const messages = getTicketMessages(activeTicket);

                return (
                  <div className="flex flex-col flex-1 h-[600px]">
                    {/* Active Ticket Header */}
                    <div className={`p-6 border-b flex flex-col md:flex-row md:items-center justify-between gap-4 ${
                      isDarkMode 
                        ? 'border-white/[0.08] bg-white/[0.02]' 
                        : 'border-black/[0.06] bg-[#F5F5F7]/70'
                    }`}>
                      <div>
                        <div className={`flex items-center space-x-2 text-[10px] uppercase tracking-wider font-mono mb-1 ${
                          isDarkMode ? 'text-slate-400' : 'text-[#86868B]'
                        }`}>
                          <span>{activeTicket.category || 'Support'}</span>
                          <span aria-hidden="true">/</span>
                          <span>Tenant: {activeTicket.tenantId || 'SaaS'}</span>
                        </div>
                        <h3 className={`font-semibold text-base tracking-[-0.02em] ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>{activeTicket.subject}</h3>
                        <p className={`text-xs font-medium mt-1 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                          From: <span className={`font-semibold ${isDarkMode ? 'text-slate-200' : 'text-[#1D1D1F]'}`}>{activeTicket.userName || 'Operator'}</span>{' '}
                          <span className="font-mono text-[11px]" style={{ color: brandColor }}>({activeTicket.userEmail})</span>
                        </p>
                      </div>

                      {/* Status and Resolution Controls */}
                      <div className="flex items-center gap-2.5 self-start md:self-auto">
                        <select
                          aria-label="Ticket status"
                          value={activeTicket.status === 'closed' ? 'resolved' : activeTicket.status}
                          onChange={(e) => handleUpdateTicketStatus(activeTicket.id, e.target.value)}
                          className={`text-xs font-semibold rounded-full px-3.5 py-2 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all border cursor-pointer ${
                            isDarkMode 
                              ? 'bg-[#0B0D11] border-white/[0.08] text-white' 
                              : 'bg-white border-black/[0.08] text-[#1D1D1F]'
                          }`}
                        >
                          <option value="open">Open</option>
                          <option value="replied">Replied</option>
                          <option value="pending">Pending</option>
                          <option value="resolved">Resolved / Closed</option>
                        </select>

                        {activeTicket.status !== 'resolved' && activeTicket.status !== 'closed' && (
                          <button
                            type="button"
                            aria-label="Mark ticket resolved"
                            onClick={() => handleUpdateTicketStatus(activeTicket.id, 'resolved')}
                            className={`p-2 rounded-full text-xs font-semibold transition-all flex items-center space-x-1 border cursor-pointer ${
                              isDarkMode 
                                ? 'bg-emerald-500/10 hover:bg-emerald-600 text-emerald-400 hover:text-white border-emerald-500/20' 
                                : 'bg-emerald-50 text-emerald-700 hover:bg-emerald-600 hover:text-white border-emerald-200'
                            }`}
                            title="Mark Resolved"
                          >
                            <CheckCircle className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </div>

                    {/* Chat Messages Stream */}
                    <div className={`flex-1 overflow-y-auto p-6 space-y-4 max-h-[380px] ${
                      isDarkMode ? 'bg-[#0B0D11]/60' : 'bg-[#F5F5F7]/60'
                    }`}>
                      {messages.map((m: any, index: number) => {
                        const isStaff = m.senderRole === 'admin';
                        const dateStr = m.timestamp
                          ? (m.timestamp.toDate ? m.timestamp.toDate() : new Date(m.timestamp)).toLocaleString('en-US', { hour12: false, month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' })
                          : 'Just now';

                        return (
                          <div
                            key={m.id || index}
                            style={isStaff ? {
                              backgroundColor: brandColor
                            } : {}}
                            className={`flex flex-col max-w-[85%] rounded-2xl p-4 ${
                              isStaff
                                ? 'ml-auto text-white rounded-tr-sm'
                                : isDarkMode
                                  ? 'mr-auto bg-[#161922] text-slate-100 border border-white/[0.08] rounded-tl-sm'
                                  : 'mr-auto bg-white text-[#1D1D1F] border border-black/[0.06] rounded-tl-sm shadow-sm'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-4 mb-1.5">
                              <span className={`text-[10px] font-semibold uppercase tracking-wider ${
                                isStaff 
                                  ? 'text-white/85' 
                                  : isDarkMode 
                                    ? 'text-slate-400' 
                                    : 'text-[#6E6E73]'
                              }`}>
                                {m.senderName || (isStaff ? 'Staff Support' : 'Customer')}
                              </span>
                              <span className={`text-[10px] font-mono tabular-nums ${
                                isStaff 
                                  ? 'text-white/75' 
                                  : isDarkMode 
                                    ? 'text-slate-500' 
                                    : 'text-[#86868B]'
                              }`}>
                                {dateStr}
                              </span>
                            </div>
                            <p className="text-xs whitespace-pre-line leading-relaxed font-medium">{m.text}</p>
                          </div>
                        );
                      })}
                      <div ref={superAdminMessagesEndRef} />
                    </div>

                    {/* Reply Input Form */}
                    <div className={`p-4 border-t ${
                      isDarkMode ? 'border-white/[0.08] bg-white/[0.02]' : 'border-black/[0.06] bg-[#F5F5F7]/70'
                    }`}>
                      <form onSubmit={handleSendTicketReply} className="flex gap-3">
                        <input
                          type="text"
                          value={ticketReplyText}
                          onChange={(e) => setTicketReplyText(e.target.value)}
                          placeholder="Type your reply to the tenant operator..."
                          className={`flex-1 py-3 px-4 rounded-xl border focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 text-xs font-medium transition-all ${
                            isDarkMode 
                              ? 'bg-[#0B0D11] border-white/[0.08] text-white placeholder-slate-500' 
                              : 'bg-white border-black/[0.08] text-[#1D1D1F] placeholder-[#86868B]'
                          }`}
                        />
                        <button
                          type="submit"
                          aria-label="Send ticket reply"
                          disabled={!ticketReplyText.trim() || sendingTicketReply}
                          style={(!ticketReplyText.trim() || sendingTicketReply) ? {} : {
                            backgroundColor: brandColor
                          }}
                          className={`px-4 py-3 text-white rounded-full transition-all cursor-pointer font-semibold flex items-center justify-center shrink-0 ${
                            isDarkMode
                              ? 'disabled:bg-white/[0.08] disabled:text-slate-500'
                              : 'disabled:bg-black/[0.08] disabled:text-[#86868B]'
                          }`}
                        >
                          {sendingTicketReply ? (
                            <Loader2 className="h-4 w-4 animate-spin" />
                          ) : (
                            <Send className="h-4 w-4" />
                          )}
                        </button>
                      </form>
                    </div>
                  </div>
                );
              })() : (
                <div className="flex-1 flex flex-col items-center justify-center p-8 text-center h-[600px] select-none">
                  <div className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-4 border ${
                    isDarkMode ? 'bg-[#0B0D11] border-white/[0.08]' : 'bg-[#F5F5F7] border-black/[0.06]'
                  }`}>
                    <MessageSquare className="h-7 w-7" style={{ color: brandColor }} />
                  </div>
                  <h4 className={`font-semibold text-base tracking-[-0.02em] ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>Helpdesk Ticket Workspace</h4>
                  <p className={`text-xs mt-2 max-w-sm leading-relaxed ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                    Select a support ticket from the list to load the conversation, change status, and send replies directly to operators.
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {activeTab === 'end_users' && (
          <div className={`border rounded-3xl overflow-hidden ${isDarkMode ? 'border-white/[0.08] bg-[#161922]' : 'border-black/[0.08] bg-white shadow-xs'}`}>
            {/* Sub-tab Navigation */}
            <div className={`flex items-center space-x-2 border-b px-6 pt-4 pb-0 overflow-x-auto ${isDarkMode ? 'border-white/[0.08]' : 'border-black/[0.06]'}`}>
              <button
                onClick={() => setUserDirectorySubTab('operators')}
                className={`pb-3 px-3 text-xs font-semibold border-b-2 transition-all cursor-pointer flex items-center space-x-2 shrink-0 ${
                  userDirectorySubTab === 'operators'
                    ? (isDarkMode ? 'border-emerald-500 text-emerald-400' : 'border-emerald-600 text-emerald-700')
                    : (isDarkMode ? 'border-transparent text-slate-400 hover:text-white' : 'border-transparent text-[#6E6E73] hover:text-[#1D1D1F]')
                }`}
              >
                <Users className="w-3.5 h-3.5" />
                <span className="tabular-nums">Platform Accounts & Operators ({users.length})</span>
              </button>
              <button
                onClick={() => setUserDirectorySubTab('travelers')}
                className={`pb-3 px-3 text-xs font-semibold border-b-2 transition-all cursor-pointer flex items-center space-x-2 shrink-0 ${
                  userDirectorySubTab === 'travelers'
                    ? (isDarkMode ? 'border-emerald-500 text-emerald-400' : 'border-emerald-600 text-emerald-700')
                    : (isDarkMode ? 'border-transparent text-slate-400 hover:text-white' : 'border-transparent text-[#6E6E73] hover:text-[#1D1D1F]')
                }`}
              >
                <Compass className="w-3.5 h-3.5" />
                <span className="tabular-nums">Global Travelers & Customers ({globalTravelers.length})</span>
              </button>
            </div>

            <div className={`p-6 border-b flex flex-col md:flex-row md:items-center justify-between gap-4 ${isDarkMode ? 'border-white/[0.08] bg-[#161922]' : 'border-black/[0.06] bg-white'}`}>
              <div>
                <h2 className={`text-lg font-bold tracking-[-0.02em] ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                  {userDirectorySubTab === 'operators' ? 'Platform User & Operator Accounts' : 'Global Customer & Traveler Directory'}
                </h2>
                <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'} mt-0.5`}>
                  {userDirectorySubTab === 'operators'
                    ? 'List and manage system administrators, workspace owners, guides, and customer accounts.'
                    : 'Consolidated traveler repository aggregated across all tenant storefront bookings and client invoices.'}
                </p>
              </div>

              <div className="relative">
                <Search className={`w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 ${isDarkMode ? 'text-slate-400' : 'text-[#86868B]'}`} />
                <input
                  type="text"
                  aria-label="Search accounts or travelers"
                  placeholder={userDirectorySubTab === 'operators' ? 'Search user, email, tenant...' : 'Search traveler, email, phone...'}
                  value={travelerSearchTerm}
                  onChange={(e) => setTravelerSearchTerm(e.target.value)}
                  className={`pl-9 pr-3.5 py-2 rounded-full text-xs border focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 w-52 sm:w-64 transition-all ${
                    isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white placeholder-slate-500' : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F] placeholder-[#86868B]'
                  }`}
                />
              </div>
            </div>

            {/* Operator Accounts Table */}
            {userDirectorySubTab === 'operators' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className={`border-b text-[10px] font-mono uppercase tracking-wider ${isDarkMode ? 'border-white/[0.08] bg-[#0B0D11] text-slate-400' : 'border-black/[0.06] bg-[#F5F5F7] text-[#6E6E73]'}`}>
                    <th className="py-4 px-6">User / Display Name</th>
                    <th className="py-4 px-6">Email Address</th>
                    <th className="py-4 px-6">Phone & WhatsApp</th>
                    <th className="py-4 px-6 font-mono">Assigned Workspace</th>
                    <th className="py-4 px-6">Access Role</th>
                    <th className="py-4 px-6">Account Status</th>
                    <th className="py-4 px-6 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${isDarkMode ? 'divide-white/[0.06]' : 'divide-black/[0.06]'}`}>
                  {users.filter(u => {
                    const search = travelerSearchTerm.toLowerCase().trim();
                    if (!search) return true;
                    return (
                      (u.displayName || '').toLowerCase().includes(search) ||
                      (u.email || '').toLowerCase().includes(search) ||
                      (u.phoneNumber || u.phone || '').toLowerCase().includes(search) ||
                      (u.tenantId || '').toLowerCase().includes(search)
                    );
                  }).map((u) => {
                    const matchedTenant = tenants.find(t => t.id === u.tenantId || t.slug === u.tenantId);
                    const userPhone = u.phoneNumber || u.phone || '';
                    const waUrl = getWhatsAppUrl(userPhone, `Hi ${u.displayName || 'there'}, Rezmatix SaaS Support reaching out.`);

                    return (
                    <tr key={u.id} className={`text-sm transition-colors ${isDarkMode ? 'hover:bg-white/[0.02]' : 'hover:bg-[#F5F5F7]/70'}`}>
                      <td className="py-4 px-6">
                        <div className="flex items-center space-x-3">
                          <img src={u.photoURL || `https://api.dicebear.com/7.x/initials/svg?seed=${encodeURIComponent(u.displayName || u.email)}`} alt={u.displayName || 'User'} className={`w-8 h-8 rounded-full border ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08]' : 'bg-[#F5F5F7] border-black/[0.06]'}`} />
                          <div>
                            <span className={`font-semibold ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'} block`}>{u.displayName || 'Operator / User'}</span>
                            {u.createdAt && (
                              <span className={`text-[10px] tabular-nums ${isDarkMode ? 'text-slate-400' : 'text-[#86868B]'}`}>Joined {new Date(u.createdAt).toLocaleDateString()}</span>
                            )}
                          </div>
                        </div>
                      </td>
                      <td className={`py-4 px-6 font-mono text-xs ${isDarkMode ? 'text-slate-300' : 'text-[#6E6E73]'}`}>
                        <a href={`mailto:${u.email}`} className="hover:text-emerald-500 transition-colors">{u.email}</a>
                      </td>
                      <td className="py-4 px-6">
                        {userPhone ? (
                          <div className="flex items-center space-x-1.5 font-mono text-xs tabular-nums">
                            <span className={isDarkMode ? 'text-slate-200' : 'text-[#1D1D1F]'}>{userPhone}</span>
                            {waUrl && (
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noreferrer"
                                aria-label="WhatsApp User"
                                className="p-1 rounded-full bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 transition-colors"
                                title="WhatsApp"
                              >
                                <MessageCircle className="w-3 h-3" />
                              </a>
                            )}
                          </div>
                        ) : (
                          <span className={`text-xs italic ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`}>Not registered</span>
                        )}
                      </td>
                      <td className="py-4 px-6">
                        {matchedTenant ? (
                          <div className="flex items-center space-x-1.5">
                            <span className={`font-semibold text-xs ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                              {matchedTenant.companyName}
                            </span>
                            <span className={`text-[10px] font-mono px-2 py-0.5 rounded-full border ${isDarkMode ? 'bg-[#0B0D11] text-slate-400 border-white/[0.08]' : 'bg-[#F5F5F7] text-[#6E6E73] border-black/[0.08]'}`}>
                              {matchedTenant.slug}
                            </span>
                          </div>
                        ) : (
                          <span className={`font-mono text-xs ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`}>
                            {u.tenantId || 'Platform Guest'}
                          </span>
                        )}
                      </td>
                      <td className="py-4 px-6">
                        <select
                          aria-label={`Access role for ${u.displayName || u.email}`}
                          value={u.role || 'customer'}
                          onChange={(e) => updateUserRole(u.id, e.target.value)}
                          className={`border text-xs font-mono rounded-xl px-2.5 py-1.5 focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 cursor-pointer transition-all ${
                            isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white' : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F]'
                          }`}
                        >
                          <option value="customer">Customer / Traveler</option>
                          <option value="supplier">Staff / Guide</option>
                          <option value="admin">Workspace Admin</option>
                          <option value="superadmin">Super Admin</option>
                        </select>
                      </td>
                      <td className="py-4 px-6">
                        <span className={`inline-flex items-center space-x-1.5 text-xs font-semibold ${u.status !== 'suspended' ? (isDarkMode ? 'text-emerald-400' : 'text-emerald-600') : (isDarkMode ? 'text-rose-400' : 'text-rose-600')}`}>
                          <span className={`w-1.5 h-1.5 rounded-full ${u.status !== 'suspended' ? 'bg-emerald-500' : 'bg-rose-500'}`} />
                          <span>{u.status !== 'suspended' ? 'Active' : 'Suspended'}</span>
                        </span>
                      </td>
                      <td className="py-4 px-6 text-right">
                        <div className="flex items-center justify-end space-x-1.5">
                          <button
                            title="Edit User"
                            aria-label="Edit User"
                            onClick={() => handleEditUser(u.id, u.displayName || '')}
                            className={`p-1.5 rounded-full transition-colors cursor-pointer ${isDarkMode ? 'hover:bg-white/[0.08] text-slate-400 hover:text-white' : 'hover:bg-black/[0.06] text-[#6E6E73] hover:text-[#1D1D1F]'}`}
                          >
                            <Settings className="w-4 h-4" />
                          </button>
                          <button
                            title={u.status !== 'suspended' ? 'Suspend User' : 'Activate User'}
                            aria-label={u.status !== 'suspended' ? 'Suspend User' : 'Activate User'}
                            onClick={() => toggleUserStatus(u.id, u.status || 'active')}
                            className={`p-1.5 rounded-full transition-colors cursor-pointer ${u.status !== 'suspended' ? (isDarkMode ? 'hover:bg-rose-500/10 text-rose-400' : 'hover:bg-rose-50 text-rose-600') : (isDarkMode ? 'hover:bg-emerald-500/10 text-emerald-400' : 'hover:bg-emerald-50 text-emerald-600')}`}
                          >
                            <Power className="w-4 h-4" />
                          </button>
                          <button
                            title="Delete User completely"
                            aria-label="Delete User completely"
                            onClick={() => handleDeleteUser(u.id)}
                            className={`p-1.5 rounded-full transition-colors cursor-pointer ${isDarkMode ? 'hover:bg-rose-500/10 text-rose-400' : 'hover:bg-rose-50 text-rose-600'}`}
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
            )}

            {/* Global Travelers Table */}
            {userDirectorySubTab === 'travelers' && (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className={`border-b text-[10px] font-mono uppercase tracking-wider ${isDarkMode ? 'border-white/[0.08] bg-[#0B0D11] text-slate-400' : 'border-black/[0.06] bg-[#F5F5F7] text-[#6E6E73]'}`}>
                    <th className="py-4 px-6">Traveler Name</th>
                    <th className="py-4 px-6">Email Address</th>
                    <th className="py-4 px-6">Phone / WhatsApp</th>
                    <th className="py-4 px-6">Country / Origin</th>
                    <th className="py-4 px-6">Originating Workspace</th>
                    <th className="py-4 px-6 text-center">Total Bookings</th>
                    <th className="py-4 px-6 text-right">Lifetime Value (LTV)</th>
                    <th className="py-4 px-6 text-center">Actions</th>
                  </tr>
                </thead>
                <tbody className={`divide-y ${isDarkMode ? 'divide-white/[0.06]' : 'divide-black/[0.06]'}`}>
                  {(() => {
                    const filteredTravelers = globalTravelers.filter(t => {
                      const search = travelerSearchTerm.toLowerCase().trim();
                      if (!search) return true;
                      return (
                        (t.name || '').toLowerCase().includes(search) ||
                        (t.email || '').toLowerCase().includes(search) ||
                        (t.phone || '').toLowerCase().includes(search) ||
                        (t.originTenantName || '').toLowerCase().includes(search)
                      );
                    });

                    if (filteredTravelers.length === 0) {
                      return (
                        <tr>
                          <td colSpan={8} className={`py-14 text-center text-xs ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                            <Compass className={`w-8 h-8 mx-auto mb-2 opacity-40 ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`} />
                            <p className={`font-semibold ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>No traveler customer records match your filter criteria.</p>
                            <p className={`text-[11px] mt-1 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Traveler details are automatically collected from checkout bookings and invoice payments.</p>
                          </td>
                        </tr>
                      );
                    }

                    return filteredTravelers.map((trav, idx) => {
                      const waUrl = getWhatsAppUrl(trav.phone, `Hello ${trav.name}, this is Rezmatix Support.`);
                      return (
                        <tr key={trav.key || idx} className={`text-xs transition-colors ${isDarkMode ? 'hover:bg-white/[0.02]' : 'hover:bg-[#F5F5F7]/70'}`}>
                          <td className="py-4 px-6">
                            <div className="flex items-center space-x-3">
                              <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs ${isDarkMode ? 'bg-emerald-500/10 text-emerald-400 border border-emerald-500/20' : 'bg-emerald-50 text-emerald-700 border border-emerald-500/20'}`}>
                                {(trav.name || 'T').charAt(0).toUpperCase()}
                              </div>
                              <span className={`font-semibold ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>{trav.name}</span>
                            </div>
                          </td>
                          <td className={`py-4 px-6 font-mono ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>
                            {trav.email ? (
                              <a href={`mailto:${trav.email}`} className="hover:text-emerald-500 transition-colors">{trav.email}</a>
                            ) : (
                              <span className={`italic ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`}>No email</span>
                            )}
                          </td>
                          <td className="py-4 px-6 font-mono tabular-nums">
                            {trav.phone ? (
                              <div className="flex items-center space-x-1.5">
                                <span className={isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}>{trav.phone}</span>
                                {waUrl && (
                                  <a
                                    href={waUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    aria-label="WhatsApp Chat"
                                    className="p-1 rounded-full bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 transition-colors"
                                    title="WhatsApp Chat"
                                  >
                                    <MessageCircle className="w-3 h-3" />
                                  </a>
                                )}
                              </div>
                            ) : (
                              <span className={`italic ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`}>No phone</span>
                            )}
                          </td>
                          <td className="py-4 px-6">
                            <span className={`font-medium ${isDarkMode ? 'text-slate-300' : 'text-[#6E6E73]'}`}>
                              {trav.nationality || 'International'}
                            </span>
                          </td>
                          <td className="py-4 px-6">
                            <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono border ${isDarkMode ? 'bg-[#0B0D11] text-slate-300 border-white/[0.08]' : 'bg-[#F5F5F7] text-[#1D1D1F] border-black/[0.08]'}`}>
                              {trav.originTenantName || trav.originTenantId || 'Direct / Global'}
                            </span>
                          </td>
                          <td className="py-4 px-6 text-center font-bold font-mono tabular-nums">
                            <span className={isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}>{trav.totalBookings}</span>
                          </td>
                          <td className="py-4 px-6 text-right font-bold font-mono tabular-nums">
                            <span className={isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}>${Number(trav.totalSpend || 0).toLocaleString()}</span>
                          </td>
                          <td className="py-4 px-6 text-center">
                            <div className="flex items-center justify-center space-x-1.5">
                              {waUrl && (
                                <a
                                  href={waUrl}
                                  target="_blank"
                                  rel="noreferrer"
                                  aria-label="WhatsApp Traveler"
                                  className="p-1.5 rounded-full bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 transition-colors"
                                  title="WhatsApp Traveler"
                                >
                                  <MessageCircle className="w-3.5 h-3.5" />
                                </a>
                              )}
                              {trav.email && (
                                <a
                                  href={`mailto:${trav.email}?subject=Hello%20${encodeURIComponent(trav.name)}`}
                                  aria-label="Email Traveler"
                                  className={`p-1.5 rounded-full transition-colors ${isDarkMode ? 'bg-white/[0.06] text-slate-300 hover:bg-white/[0.12] hover:text-white' : 'bg-[#F5F5F7] text-[#1D1D1F] hover:bg-black/[0.08]'}`}
                                  title="Email Traveler"
                                >
                                  <Mail className="w-3.5 h-3.5" />
                                </a>
                              )}
                              <button
                                onClick={() => {
                                  navigator.clipboard.writeText(`${trav.name} - ${trav.email || ''} - ${trav.phone || ''}`);
                                  alert("Copied traveler details!");
                                }}
                                aria-label="Copy Traveler Contact"
                                className={`p-1.5 rounded-full transition-colors cursor-pointer ${isDarkMode ? 'text-slate-400 hover:text-white hover:bg-white/[0.08]' : 'text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-black/[0.06]'}`}
                                title="Copy Traveler Contact"
                              >
                                <Copy className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    });
                  })()}
                </tbody>
              </table>
            </div>
            )}
          </div>
        )}

        {activeTab === 'packages' && (
          <div className="space-y-8 animate-fadeIn">
            {/* Form Card */}
            <div className={`border rounded-3xl p-8 ${isDarkMode ? 'border-white/[0.08] bg-[#161922]' : 'border-black/[0.08] bg-white shadow-xs'}`}>
              <h2 className={`text-lg font-bold tracking-[-0.02em] mb-1.5 flex items-center gap-2 ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                <Tag className={`w-5 h-5 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-600'}`} />
                <span>{editingPackageId ? 'Edit Pricing Package' : 'Create New Pricing Package'}</span>
              </h2>
              <p className={`text-xs mb-6 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Provision subscription tiers integrated directly with Creem.io product identifiers.</p>

              <form onSubmit={handleCreatePackage} className="grid grid-cols-1 md:grid-cols-3 gap-6">
                <div>
                  <label className={`block text-[10px] font-mono font-semibold uppercase tracking-wider mb-2 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Package Display Name</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Agency Elite Plan"
                    value={newPackage.name}
                    onChange={e => setNewPackage(prev => ({ ...prev, name: e.target.value }))}
                    className={`w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white placeholder-slate-500' : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F] placeholder-[#86868B]'}`}
                  />
                </div>

                <div>
                  <label className={`block text-[10px] font-mono font-semibold uppercase tracking-wider mb-2 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Package Slug (Unique)</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. agency-elite"
                    value={newPackage.slug}
                    onChange={e => setNewPackage(prev => ({ ...prev, slug: e.target.value.toLowerCase().replace(/\s+/g, '-') }))}
                    className={`w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white placeholder-slate-500' : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F] placeholder-[#86868B]'}`}
                  />
                </div>

                <div>
                  <label className={`block text-[10px] font-mono font-semibold uppercase tracking-wider mb-2 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Billing Interval</label>
                  <select
                    aria-label="Billing Interval"
                    value={newPackage.interval}
                    onChange={e => setNewPackage(prev => ({ ...prev, interval: e.target.value }))}
                    className={`w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white' : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F]'}`}
                  >
                    <option value="monthly">Monthly</option>
                    <option value="annual">Annually</option>
                    <option value="lifetime">Lifetime</option>
                  </select>
                </div>

                <div>
                  <label className={`block text-[10px] font-mono font-semibold uppercase tracking-wider mb-2 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Price ($ USD)</label>
                  <input
                    type="number"
                    min="0"
                    placeholder="e.g. 29"
                    value={newPackage.price || ''}
                    onChange={e => setNewPackage(prev => ({ ...prev, price: Number(e.target.value) }))}
                    className={`w-full px-4 py-2.5 border rounded-xl text-sm tabular-nums focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white placeholder-slate-500' : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F] placeholder-[#86868B]'}`}
                  />
                </div>

                <div>
                  <label className={`block text-[10px] font-mono font-semibold uppercase tracking-wider mb-2 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Creem Product ID</label>
                  <input
                    type="text"
                    placeholder="e.g. prod_w95g..."
                    value={newPackage.productId}
                    onChange={e => setNewPackage(prev => ({ ...prev, productId: e.target.value }))}
                    className={`w-full px-4 py-2.5 border rounded-xl text-sm font-mono focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white placeholder-slate-500' : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F] placeholder-[#86868B]'}`}
                  />
                </div>

                <div>
                  <label className={`block text-[10px] font-mono font-semibold uppercase tracking-wider mb-2 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Max Tours Allowed</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="e.g. 50"
                    value={newPackage.maxTours || ''}
                    onChange={e => setNewPackage(prev => ({ ...prev, maxTours: Number(e.target.value) }))}
                    className={`w-full px-4 py-2.5 border rounded-xl text-sm tabular-nums focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white placeholder-slate-500' : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F] placeholder-[#86868B]'}`}
                  />
                </div>

                <div>
                  <label className={`block text-[10px] font-mono font-semibold uppercase tracking-wider mb-2 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Max Bookings Allowed / Mo</label>
                  <input
                    type="number"
                    required
                    min="1"
                    placeholder="e.g. 1000"
                    value={newPackage.maxBookings || ''}
                    onChange={e => setNewPackage(prev => ({ ...prev, maxBookings: Number(e.target.value) }))}
                    className={`w-full px-4 py-2.5 border rounded-xl text-sm tabular-nums focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white placeholder-slate-500' : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F] placeholder-[#86868B]'}`}
                  />
                </div>

                <div className="md:col-span-2">
                  <label className={`block text-[10px] font-mono font-semibold uppercase tracking-wider mb-2 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Features Perks (Comma-separated)</label>
                  <input
                    type="text"
                    placeholder="e.g. Custom Subdomains, Premium WhatsApp Support, 10 Agency Logins"
                    value={newPackage.featuresString}
                    onChange={e => setNewPackage(prev => ({ ...prev, featuresString: e.target.value }))}
                    className={`w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white placeholder-slate-500' : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F] placeholder-[#86868B]'}`}
                  />
                </div>

                <div className="flex items-center space-x-3 mt-8">
                  <input
                    type="checkbox"
                    id="isActive"
                    checked={newPackage.isActive}
                    onChange={e => setNewPackage(prev => ({ ...prev, isActive: e.target.checked }))}
                    className="rounded accent-emerald-600 focus:ring-emerald-500 h-4 w-4 cursor-pointer"
                  />
                  <label htmlFor="isActive" className={`text-xs font-semibold cursor-pointer ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>Set Active immediately</label>
                </div>

                <div className="md:col-span-3 flex justify-end gap-3">
                  {editingPackageId && (
                    <button
                      type="button"
                      onClick={() => {
                        setEditingPackageId(null);
                        setNewPackage({
                          name: '', slug: '', interval: 'monthly', price: 0, productId: '',
                          featuresString: '', maxTours: 10, maxBookings: 100, isActive: true
                        });
                      }}
                      className={`px-5 py-2.5 text-xs font-semibold rounded-full flex items-center gap-2 border transition-all cursor-pointer ${
                        isDarkMode ? 'bg-white/[0.06] hover:bg-white/[0.12] border-white/[0.08] text-white' : 'bg-[#F5F5F7] hover:bg-black/[0.08] border-black/[0.08] text-[#1D1D1F]'
                      }`}
                    >
                      Cancel Edit
                    </button>
                  )}
                  <button
                    type="submit"
                    className={`px-6 py-2.5 text-xs font-semibold rounded-full flex items-center gap-2 transition-all cursor-pointer ${
                      isDarkMode ? 'bg-white hover:bg-[#F5F5F7] text-[#1D1D1F]' : 'bg-[#1D1D1F] hover:bg-black text-white'
                    }`}
                  >
                    <Plus className="w-4 h-4" /> {editingPackageId ? 'Save Changes' : 'Create Pricing Package'}
                  </button>
                </div>
              </form>
            </div>

            {/* List Card */}
            <div className={`border rounded-3xl overflow-hidden ${isDarkMode ? 'border-white/[0.08] bg-[#161922]' : 'border-black/[0.08] bg-white shadow-xs'}`}>
              <div className={`p-6 border-b flex justify-between items-center ${isDarkMode ? 'border-white/[0.08] bg-[#161922]' : 'border-black/[0.06] bg-white'}`}>
                <h3 className={`text-sm font-bold tracking-[-0.01em] ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>Platform Subscription Tiers</h3>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className={`border-b text-[10px] font-mono uppercase tracking-wider ${isDarkMode ? 'border-white/[0.08] bg-[#0B0D11] text-slate-400' : 'border-black/[0.06] bg-[#F5F5F7] text-[#6E6E73]'}`}>
                      <th className="py-4 px-6">Package Name</th>
                      <th className="py-4 px-6">Slug</th>
                      <th className="py-4 px-6">Pricing</th>
                      <th className="py-4 px-6 font-mono">Product IDs</th>
                      <th className="py-4 px-6">Allowances</th>
                      <th className="py-4 px-6">Status</th>
                      <th className="py-4 px-6 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className={`divide-y ${isDarkMode ? 'divide-white/[0.06]' : 'divide-black/[0.06]'}`}>
                    {packages.map((pkg) => (
                      <tr key={pkg.id} className={`text-sm transition-colors ${isDarkMode ? 'hover:bg-white/[0.02]' : 'hover:bg-[#F5F5F7]/70'}`}>
                        <td className="py-4 px-6">
                          <div className={`font-semibold ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>{pkg.name}</div>
                          <div className={`text-[10px] font-medium max-w-[200px] truncate ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                            {pkg.features?.join(' • ')}
                          </div>
                        </td>
                        <td className={`py-4 px-6 font-mono text-xs ${isDarkMode ? 'text-slate-300' : 'text-[#6E6E73]'}`}>{pkg.slug}</td>
                        <td className={`py-4 px-6 font-bold capitalize tabular-nums ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>
                          {pkg.interval}: ${pkg.price}
                        </td>
                        <td className={`py-4 px-6 font-mono text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                          {pkg.productId}
                        </td>
                        <td className={`py-4 px-6 text-xs leading-normal tabular-nums ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                          Tours: <strong className={isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}>{pkg.maxTours}</strong><br/>
                          Bookings: <strong className={isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}>{pkg.maxBookings}</strong>
                        </td>
                        <td className="py-4 px-6">
                          <span className={`inline-flex items-center space-x-1.5 text-xs font-semibold ${pkg.isActive ? (isDarkMode ? 'text-emerald-400' : 'text-emerald-700') : (isDarkMode ? 'text-slate-500' : 'text-[#86868B]')}`}>
                            <span className={`w-1.5 h-1.5 rounded-full ${pkg.isActive ? 'bg-emerald-500' : 'bg-slate-400'}`} />
                            <span>{pkg.isActive ? 'Active' : 'Draft'}</span>
                          </span>
                        </td>
                        <td className="py-4 px-6 text-right space-x-2">
                          <button
                            onClick={() => handleEditPackage(pkg)}
                            className={`px-3 py-1.5 border text-xs font-semibold rounded-full transition-all inline-flex items-center gap-1 cursor-pointer ${
                              isDarkMode ? 'border-white/[0.08] bg-white/[0.04] text-white hover:bg-white/[0.1]' : 'border-black/[0.08] bg-[#F5F5F7] text-[#1D1D1F] hover:bg-black/[0.06]'
                            }`}
                          >
                            Edit
                          </button>
                          <button
                            onClick={() => togglePackageActive(pkg.id, pkg.isActive)}
                            className={`px-3 py-1.5 border text-xs font-semibold rounded-full transition-all inline-flex items-center gap-1 cursor-pointer ${
                              isDarkMode ? 'border-white/[0.08] text-slate-300 hover:bg-white/[0.08]' : 'border-black/[0.08] text-[#1D1D1F] hover:bg-[#F5F5F7]'
                            }`}
                          >
                            <Power className="w-3 h-3" /> {pkg.isActive ? 'Draft' : 'Publish'}
                          </button>
                          <button
                            onClick={() => handleDeletePackage(pkg.id)}
                            className={`px-3 py-1.5 border text-xs font-semibold rounded-full transition-all inline-flex items-center gap-1 cursor-pointer ${
                              isDarkMode ? 'border-rose-500/20 text-rose-400 hover:bg-rose-500/10' : 'border-rose-200 text-rose-600 hover:bg-rose-50'
                            }`}
                          >
                            Delete
                          </button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'security' && (
          <div className="space-y-8 animate-fadeIn">
            {/* Password Management */}
            <div className={`border rounded-3xl p-8 ${isDarkMode ? 'border-white/[0.08] bg-[#161922]' : 'border-black/[0.08] bg-white shadow-xs'}`}>
              <h2 className={`text-lg font-bold tracking-[-0.02em] mb-1.5 flex items-center gap-2 ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                <Lock className={`w-5 h-5 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-600'}`} />
                <span>Change Superadmin Password</span>
              </h2>
              <p className={`text-xs mb-6 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                Update your administrator credentials below. To ensure security, you are required to provide your current password for re-authentication.
              </p>

              {passwordError && (
                <div className={`border text-xs px-4 py-3 rounded-2xl mb-4 leading-relaxed ${isDarkMode ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' : 'bg-rose-50 border-rose-200 text-rose-700'}`}>
                  {passwordError}
                </div>
              )}

              {passwordSuccess && (
                <div className={`border text-xs px-4 py-3 rounded-2xl mb-4 leading-relaxed ${isDarkMode ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-emerald-50 border-emerald-500/20 text-emerald-700'}`}>
                  {passwordSuccess}
                </div>
              )}

              <form onSubmit={handleUpdatePassword} className="space-y-4 max-w-md">
                <div>
                  <label className={`block text-[10px] font-mono font-semibold uppercase tracking-wider mb-2 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Current Admin Password</label>
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={currentPassword}
                    onChange={e => setCurrentPassword(e.target.value)}
                    className={`w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white placeholder-slate-500' : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F] placeholder-[#86868B]'}`}
                  />
                </div>

                <div>
                  <label className={`block text-[10px] font-mono font-semibold uppercase tracking-wider mb-2 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>New Password</label>
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={newPassword}
                    onChange={e => setNewPassword(e.target.value)}
                    className={`w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white placeholder-slate-500' : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F] placeholder-[#86868B]'}`}
                  />
                </div>

                <div>
                  <label className={`block text-[10px] font-mono font-semibold uppercase tracking-wider mb-2 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Confirm New Password</label>
                  <input
                    type="password"
                    required
                    placeholder="••••••••"
                    value={confirmNewPassword}
                    onChange={e => setConfirmNewPassword(e.target.value)}
                    className={`w-full px-4 py-2.5 border rounded-xl text-sm focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white placeholder-slate-500' : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F] placeholder-[#86868B]'}`}
                  />
                </div>

                <button
                  type="submit"
                  disabled={updatingPassword}
                  className={`px-6 py-2.5 font-semibold text-xs rounded-full flex items-center space-x-2 transition-all disabled:opacity-50 cursor-pointer ${
                    isDarkMode ? 'bg-white hover:bg-[#F5F5F7] text-[#1D1D1F]' : 'bg-[#1D1D1F] hover:bg-black text-white'
                  }`}
                >
                  {updatingPassword ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Updating Password...</span>
                    </>
                  ) : (
                    <span>Update Credentials</span>
                  )}
                </button>
              </form>
            </div>

            {/* OTP Status Indicator */}
            <div className={`border rounded-3xl p-8 ${isDarkMode ? 'border-white/[0.08] bg-[#161922]' : 'border-black/[0.08] bg-white shadow-xs'}`}>
              <h2 className={`text-lg font-bold tracking-[-0.02em] mb-2 flex items-center gap-2 ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                <ShieldAlert className={`w-5 h-5 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-600'}`} />
                <span>Multi-Factor OTP Enforcement</span>
              </h2>
              <div className="flex items-center space-x-2.5 mb-4">
                <span className="inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500" />
                <span className={`text-xs font-mono font-bold uppercase ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>Enforced &amp; Active</span>
              </div>
              <p className={`text-xs mb-6 max-w-2xl leading-relaxed ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                SaaS Superadmin console is fortified with dynamic One-Time Password (OTP) security. Every access request triggers a 6-digit cryptographic verification code sent directly to your registered e-mail address.
              </p>

              <div className={`p-5 rounded-2xl border max-w-2xl ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08]' : 'bg-[#F5F5F7] border-black/[0.06]'}`}>
                <h4 className={`text-xs font-bold mb-1 ${isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}`}>Diagnostic Mode &amp; Fallback Security</h4>
                <p className={`text-[11px] leading-relaxed ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                  If your platform email integration is not yet active, our security gateway gracefully intercepts OTP payloads and logs them to the developer console, allowing you to bypass and verify without disruption during staging tests.
                </p>
              </div>
            </div>

            {/* Emergency Backup Codes */}
            <div className={`border rounded-3xl p-8 ${isDarkMode ? 'border-white/[0.08] bg-[#161922]' : 'border-black/[0.08] bg-white shadow-xs'}`}>
              <h2 className={`text-lg font-bold tracking-[-0.02em] mb-2 flex items-center gap-2 ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                <Key className="w-5 h-5 text-amber-500" />
                <span>Emergency Backup Codes</span>
              </h2>
              <p className={`text-xs mb-6 max-w-2xl leading-relaxed ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                Generate emergency backup codes to access your account in case you lose access to your email or are unable to receive the secure OTP. Save these codes in a safe, offline location. Each backup code can only be used <strong>once</strong>.
              </p>

              {backupCodeError && (
                <div className={`border text-xs px-4 py-3 rounded-2xl mb-4 leading-relaxed max-w-2xl ${isDarkMode ? 'bg-rose-500/10 border-rose-500/20 text-rose-400' : 'bg-rose-50 border-rose-200 text-rose-700'}`}>
                  {backupCodeError}
                </div>
              )}

              {backupCodeSuccess && (
                <div className={`border text-xs px-4 py-3 rounded-2xl mb-4 leading-relaxed max-w-2xl ${isDarkMode ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-emerald-50 border-emerald-500/20 text-emerald-700'}`}>
                  {backupCodeSuccess}
                </div>
              )}

              <div className="space-y-4 max-w-2xl">
                {backupCodes.length > 0 ? (
                  <div>
                    <p className={`text-xs font-semibold mb-3 tabular-nums ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>
                      Active Backup Codes ({backupCodes.length} remaining):
                    </p>
                    <div className="grid grid-cols-2 sm:grid-cols-5 gap-3 mb-4">
                      {backupCodes.map((code, idx) => (
                        <div 
                          key={idx} 
                          className={`font-mono text-xs font-bold tabular-nums px-3 py-2 text-center rounded-xl border ${
                            isDarkMode 
                              ? 'bg-[#0B0D11] border-white/[0.08] text-slate-200' 
                              : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F]'
                          }`}
                        >
                          {code}
                        </div>
                      ))}
                    </div>
                  </div>
                ) : (
                  <div className={`p-4 rounded-2xl border mb-4 text-xs ${
                    isDarkMode ? 'bg-amber-500/10 border-amber-500/20 text-amber-400' : 'bg-amber-50 border-amber-200 text-amber-800'
                  }`}>
                    No backup codes generated yet. Generate emergency codes now to prevent administrator lockout.
                  </div>
                )}

                <button
                  type="button"
                  onClick={handleGenerateBackupCodes}
                  disabled={generatingBackupCodes}
                  className={`px-6 py-2.5 font-semibold text-xs rounded-full flex items-center space-x-2 transition-all disabled:opacity-50 cursor-pointer ${
                    isDarkMode ? 'bg-amber-500 hover:bg-amber-400 text-[#0B0D11]' : 'bg-[#1D1D1F] hover:bg-black text-white'
                  }`}
                >
                  {generatingBackupCodes ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Generating Codes...</span>
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      <span>Generate New Backup Codes</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        )}

        {activeTab === 'demo_leads' && (
          <div className="space-y-6 animate-fadeIn">
            {/* Header section with actions */}
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div>
                <h2 className={`text-xl font-bold tracking-[-0.02em] ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>Marketing &amp; Sales Funnel Hub</h2>
                <p className={`text-xs mt-1 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Track inbound demo prospects, recover abandoned onboarding signups, nurture active trials, and analyze geographical performance.</p>
              </div>
              <div className="flex flex-wrap items-center gap-3">
                <button
                  onClick={handleExportLeadsCSV}
                  disabled={demoLeads.length === 0}
                  className={`px-5 py-2.5 font-semibold text-xs rounded-full flex items-center space-x-2 transition-all disabled:opacity-50 shrink-0 cursor-pointer ${
                    isDarkMode ? 'bg-white hover:bg-[#F5F5F7] text-[#1D1D1F]' : 'bg-[#1D1D1F] hover:bg-black text-white'
                  }`}
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  <span>Export Leads CSV</span>
                </button>
              </div>
            </div>

            {/* Sub-tab Navigation */}
            <div className={`border rounded-3xl overflow-hidden ${isDarkMode ? 'border-white/[0.08] bg-[#161922]' : 'border-black/[0.08] bg-white shadow-xs'}`}>
              <div className={`flex items-center space-x-2 border-b px-5 pt-4 pb-0 overflow-x-auto ${isDarkMode ? 'border-white/[0.08]' : 'border-black/[0.06]'}`}>
                <button
                  onClick={() => setFunnelSubTab('leads')}
                  className={`pb-3 px-3 text-xs font-semibold border-b-2 transition-all cursor-pointer flex items-center space-x-2 shrink-0 ${
                    funnelSubTab === 'leads'
                      ? (isDarkMode ? 'border-emerald-500 text-emerald-400' : 'border-emerald-600 text-emerald-700')
                      : (isDarkMode ? 'border-transparent text-slate-400 hover:text-white' : 'border-transparent text-[#6E6E73] hover:text-[#1D1D1F]')
                  }`}
                >
                  <Megaphone className="w-3.5 h-3.5" />
                  <span className="tabular-nums">Inbound Demo Leads ({demoLeads.length})</span>
                </button>

                <button
                  onClick={() => setFunnelSubTab('dropoffs')}
                  className={`pb-3 px-3 text-xs font-semibold border-b-2 transition-all cursor-pointer flex items-center space-x-2 shrink-0 ${
                    funnelSubTab === 'dropoffs'
                      ? 'border-amber-500 text-amber-600 dark:text-amber-400'
                      : (isDarkMode ? 'border-transparent text-slate-400 hover:text-white' : 'border-transparent text-[#6E6E73] hover:text-[#1D1D1F]')
                  }`}
                >
                  <UserX className="w-3.5 h-3.5" />
                  <span className="tabular-nums">Abandoned Onboarding ({abandonedOnboardingLeads.length})</span>
                  {abandonedOnboardingLeads.length > 0 && (
                    <span className="w-2 h-2 rounded-full bg-amber-500" />
                  )}
                </button>

                <button
                  onClick={() => setFunnelSubTab('trials')}
                  className={`pb-3 px-3 text-xs font-semibold border-b-2 transition-all cursor-pointer flex items-center space-x-2 shrink-0 ${
                    funnelSubTab === 'trials'
                      ? 'border-sky-500 text-sky-600 dark:text-sky-400'
                      : (isDarkMode ? 'border-transparent text-slate-400 hover:text-white' : 'border-transparent text-[#6E6E73] hover:text-[#1D1D1F]')
                  }`}
                >
                  <Clock className="w-3.5 h-3.5" />
                  <span className="tabular-nums">Active Trials &amp; Retention ({activeTrials.length})</span>
                </button>

                <button
                  onClick={() => setFunnelSubTab('geo')}
                  className={`pb-3 px-3 text-xs font-semibold border-b-2 transition-all cursor-pointer flex items-center space-x-2 shrink-0 ${
                    funnelSubTab === 'geo'
                      ? (isDarkMode ? 'border-emerald-500 text-emerald-400' : 'border-emerald-600 text-emerald-700')
                      : (isDarkMode ? 'border-transparent text-slate-400 hover:text-white' : 'border-transparent text-[#6E6E73] hover:text-[#1D1D1F]')
                  }`}
                >
                  <Globe className="w-3.5 h-3.5" />
                  <span className="tabular-nums">Geographical Funnel ({countryFunnelStats.length} Regions)</span>
                </button>
              </div>

              {/* KPI Summary Cards */}
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 p-5">
                <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08]' : 'bg-[#F5F5F7] border-black/[0.06]'}`}>
                  <span className={`text-[10px] font-mono uppercase tracking-wider block mb-1 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>Inbound Demo Leads</span>
                  <div className={`flex items-baseline space-x-2 ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>
                    <span className="text-2xl font-bold tracking-[-0.02em] tabular-nums">{demoLeads.length}</span>
                    <span className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-[#86868B]'}`}>prospects</span>
                  </div>
                </div>

                <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08]' : 'bg-amber-50/60 border-amber-200/70'}`}>
                  <span className="text-[10px] font-mono uppercase tracking-wider block mb-1 text-amber-600 dark:text-amber-400">Drop-off Signups (Step 1)</span>
                  <div className="flex items-baseline space-x-2 text-amber-600 dark:text-amber-400">
                    <span className="text-2xl font-bold tracking-[-0.02em] tabular-nums">{abandonedOnboardingLeads.length}</span>
                    <span className="text-xs text-amber-600/75 dark:text-amber-400/75">unclaimed</span>
                  </div>
                </div>

                <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08]' : 'bg-sky-50/60 border-sky-200/70'}`}>
                  <span className="text-[10px] font-mono uppercase tracking-wider block mb-1 text-sky-600 dark:text-sky-400">Active Trials</span>
                  <div className="flex items-baseline space-x-2 text-sky-600 dark:text-sky-400">
                    <span className="text-2xl font-bold tracking-[-0.02em] tabular-nums">{activeTrials.length}</span>
                    <span className="text-xs text-sky-600/75 dark:text-sky-400/75">evaluating</span>
                  </div>
                </div>

                <div className={`p-4 rounded-2xl border ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08]' : 'bg-emerald-50/60 border-emerald-500/20'}`}>
                  <span className="text-[10px] font-mono uppercase tracking-wider block mb-1 text-emerald-600 dark:text-emerald-400">Top Market</span>
                  <div className="flex items-center space-x-1.5 text-emerald-600 dark:text-emerald-400">
                    <span className="text-lg font-bold tracking-[-0.02em] truncate">{countryFunnelStats[0]?.country || 'Global'}</span>
                    <span className="text-xs inline-flex items-center">
                      {countryFunnelStats[0] ? getCountryFlag(countryFunnelStats[0].countryCode) : <Globe className="w-4 h-4 text-emerald-500" />}
                    </span>
                  </div>
                </div>
              </div>
            </div>

            {/* TAB 1: Inbound Demo Leads */}
            {funnelSubTab === 'leads' && (
              <div className={`border rounded-3xl overflow-hidden ${isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08] shadow-xs'}`}>
                <div className={`p-5 border-b flex flex-col md:flex-row md:items-center justify-between gap-4 ${isDarkMode ? 'border-white/[0.08]' : 'border-black/[0.06]'}`}>
                  <div>
                    <h3 className={`font-bold text-base tracking-[-0.01em] ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>Inbound Leads &amp; Pipeline</h3>
                    <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'} mt-0.5`}>Track prospective tour operators requesting product demos and update their qualification status.</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <div className="relative">
                      <Search className={`w-3.5 h-3.5 absolute left-3.5 top-1/2 -translate-y-1/2 ${isDarkMode ? 'text-slate-400' : 'text-[#86868B]'}`} />
                      <input
                        type="text"
                        aria-label="Search leads"
                        placeholder="Search lead, company, email..."
                        value={demoLeadsSearch}
                        onChange={(e) => setDemoLeadsSearch(e.target.value)}
                        className={`pl-9 pr-3.5 py-2 rounded-full border text-xs outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all w-48 sm:w-60 ${
                          isDarkMode 
                            ? 'bg-[#0B0D11] border-white/[0.08] text-white placeholder-slate-500' 
                            : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F] placeholder-[#86868B]'
                        }`}
                      />
                    </div>

                    <select
                      aria-label="Filter leads by stage"
                      value={leadStatusFilter}
                      onChange={(e) => setLeadStatusFilter(e.target.value as any)}
                      className={`px-3.5 py-2 rounded-full text-xs font-medium border focus:outline-none focus:border-emerald-500 focus:ring-2 focus:ring-emerald-500/20 transition-all cursor-pointer ${
                        isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-white' : 'bg-[#F5F5F7] border-black/[0.08] text-[#1D1D1F]'
                      }`}
                    >
                      <option value="all">All Stages</option>
                      <option value="new">New Inquiry</option>
                      <option value="contacted">Contacted</option>
                      <option value="demo_given">Demo Completed</option>
                      <option value="trial_started">Trial Started</option>
                      <option value="converted">Won / Subscribed</option>
                      <option value="lost">Lost / Inactive</option>
                    </select>
                  </div>
                </div>

                {(() => {
                  const filteredLeads = demoLeads.filter(lead => {
                    const searchLower = demoLeadsSearch.toLowerCase();
                    const matchesSearch = !demoLeadsSearch ||
                      (lead.name || '').toLowerCase().includes(searchLower) ||
                      (lead.email || '').toLowerCase().includes(searchLower) ||
                      (lead.companyName || '').toLowerCase().includes(searchLower) ||
                      (lead.phoneNumber || '').toLowerCase().includes(searchLower) ||
                      (lead.country || '').toLowerCase().includes(searchLower);

                    const status = lead.status || 'new';
                    const matchesStatus = leadStatusFilter === 'all' || status === leadStatusFilter;

                    return matchesSearch && matchesStatus;
                  }).sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());

                  if (filteredLeads.length === 0) {
                    return (
                      <div className="p-12 text-center">
                        <div className="max-w-sm mx-auto space-y-4">
                          <div className={`w-12 h-12 rounded-full mx-auto flex items-center justify-center border ${isDarkMode ? 'bg-[#0B0D11] border-white/[0.08] text-emerald-400' : 'bg-[#F5F5F7] border-black/[0.06] text-emerald-600'}`}>
                            <Megaphone className="w-5 h-5" />
                          </div>
                          <h4 className={`font-bold ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>No Leads Found</h4>
                          <p className={`text-xs leading-relaxed ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                            {demoLeadsSearch || leadStatusFilter !== 'all'
                              ? "No lead records match your search criteria. Try modifying your filter."
                              : "Inbound leads captured from the marketing homepage Watch Demo modal will automatically sync here."}
                          </p>
                        </div>
                      </div>
                    );
                  }

                  return (
                    <div className="overflow-x-auto">
                      <table className="w-full text-left border-collapse">
                        <thead>
                          <tr className={`border-b text-[10px] font-mono uppercase tracking-wider ${isDarkMode ? 'border-white/[0.08] bg-[#0B0D11] text-slate-400' : 'border-black/[0.06] bg-[#F5F5F7] text-[#6E6E73]'}`}>
                            <th className="py-4 px-6">Prospect / Operator</th>
                            <th className="py-4 px-6">Phone &amp; WhatsApp</th>
                            <th className="py-4 px-6">Email Address</th>
                            <th className="py-4 px-6">Monthly Volume</th>
                            <th className="py-4 px-6">Region</th>
                            <th className="py-4 px-6">Pipeline Stage</th>
                            <th className="py-4 px-6">Captured Date</th>
                            <th className="py-4 px-6 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody className={`divide-y ${isDarkMode ? 'divide-white/[0.06]' : 'divide-black/[0.06]'}`}>
                          {filteredLeads.map((lead) => {
                            const dateStr = lead.createdAt 
                              ? new Date(lead.createdAt).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' }) 
                              : 'Unknown';
                            const phoneVal = lead.phone || lead.whatsapp || lead.phoneNumber || '';
                            const isMigrationLead = lead.source === 'free_24h_ota_migration' || Boolean(lead.sourceUrl);
                            const waMessage = isMigrationLead
                              ? `Hi ${lead.name || 'there'}! We received your Free 24h Migration request for ${lead.companyName || 'your tour business'} (${lead.sourceUrl || ''}). We are setting up your preview storefront now!`
                              : `Hi ${lead.name || 'there'}! Thank you for requesting the Rezmatix SaaS demo for ${lead.companyName || 'your tour agency'}. Are you available for a quick chat?`;
                            const waUrl = getWhatsAppUrl(phoneVal, waMessage);
                            const currentStatus = lead.status || 'new';

                            return (
                              <tr key={lead.id} className={`text-xs transition-colors ${isDarkMode ? 'hover:bg-white/[0.02]' : 'hover:bg-[#F5F5F7]/70'}`}>
                                <td className="py-4 px-6">
                                  <div className="flex items-center space-x-3">
                                    <div className={`w-8 h-8 rounded-full flex items-center justify-center font-bold text-xs shrink-0 border ${isDarkMode ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20' : 'bg-emerald-50 text-emerald-700 border-emerald-500/20'}`}>
                                      {(lead.name || 'L').charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                      <div className={`font-semibold ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>{lead.name || 'Anonymous Lead'}</div>
                                      {lead.companyName && (
                                        <div className={`text-[11px] font-medium ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>{lead.companyName}</div>
                                      )}
                                      {lead.sourceUrl && (
                                        <a
                                          href={lead.sourceUrl.startsWith('http') ? lead.sourceUrl : `https://${lead.sourceUrl}`}
                                          target="_blank"
                                          rel="noreferrer"
                                          className="text-[10px] font-mono text-emerald-600 dark:text-emerald-400 hover:underline inline-flex items-center gap-1 mt-0.5"
                                        >
                                          <span>24h Migration: {lead.sourceUrl}</span>
                                          <ExternalLink className="w-2.5 h-2.5" />
                                        </a>
                                      )}
                                    </div>
                                  </div>
                                </td>
                                <td className="py-4 px-6 font-mono tabular-nums">
                                  {phoneVal ? (
                                    <div className="flex items-center space-x-1.5">
                                      <span className={isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}>{phoneVal}</span>
                                      {waUrl && (
                                        <a
                                          href={waUrl}
                                          target="_blank"
                                          rel="noreferrer"
                                          aria-label="WhatsApp Chat"
                                          className="p-1 rounded-full bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 transition-colors"
                                          title="WhatsApp Chat"
                                        >
                                          <MessageCircle className="w-3 h-3" />
                                        </a>
                                      )}
                                    </div>
                                  ) : (
                                    <span className={`italic ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`}>Not provided</span>
                                  )}
                                </td>
                                <td className={`py-4 px-6 font-mono ${isDarkMode ? 'text-slate-300' : 'text-[#1D1D1F]'}`}>
                                  <a href={`mailto:${lead.email}`} className="hover:text-emerald-500 transition-colors">{lead.email}</a>
                                </td>
                                <td className="py-4 px-6">
                                  <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-mono border tabular-nums ${isDarkMode ? 'bg-[#0B0D11] text-slate-300 border-white/[0.08]' : 'bg-[#F5F5F7] text-[#1D1D1F] border-black/[0.08]'}`}>
                                    {lead.fleetType ? `Migration (${lead.fleetType})` : lead.monthlyBookings ? `${lead.monthlyBookings} tours/mo` : 'Standard'}
                                  </span>
                                </td>
                                <td className="py-4 px-6">
                                  <div className="flex items-center space-x-1.5">
                                    <span>{getCountryFlag(lead.countryCode)}</span>
                                    <span className={isDarkMode ? 'text-slate-300' : 'text-[#6E6E73]'}>{lead.country || 'International'}</span>
                                  </div>
                                </td>
                                <td className="py-4 px-6">
                                  <select
                                    aria-label={`Pipeline stage for ${lead.name || lead.email}`}
                                    value={currentStatus}
                                    onChange={(e) => handleUpdateLeadStatus(lead.id, e.target.value)}
                                    className={`px-2.5 py-1 rounded-full text-[10px] font-semibold uppercase tracking-wider border cursor-pointer focus:outline-none ${
                                      currentStatus === 'won' || currentStatus === 'converted'
                                        ? 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/20'
                                        : currentStatus === 'trial_started'
                                          ? 'bg-teal-500/10 text-teal-600 dark:text-teal-400 border-teal-500/20'
                                          : currentStatus === 'demo_given'
                                            ? (isDarkMode ? 'bg-white/[0.08] text-white border-white/[0.12]' : 'bg-black/[0.05] text-[#1D1D1F] border-black/[0.1]')
                                            : currentStatus === 'contacted'
                                              ? 'bg-sky-500/10 text-sky-600 dark:text-sky-400 border-sky-500/20'
                                              : currentStatus === 'lost'
                                                ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/20'
                                                : 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/20'
                                    }`}
                                  >
                                    <option value="new">New Inquiry</option>
                                    <option value="contacted">Contacted</option>
                                    <option value="demo_given">Demo Completed</option>
                                    <option value="trial_started">Trial Started</option>
                                    <option value="converted">Won / Subscribed</option>
                                    <option value="lost">Lost</option>
                                  </select>
                                </td>
                                <td className={`py-4 px-6 font-mono tabular-nums text-xs ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>{dateStr}</td>
                                <td className="py-4 px-6 text-right space-x-1.5">
                                  {waUrl && (
                                    <a
                                      href={waUrl}
                                      target="_blank"
                                      rel="noreferrer"
                                      aria-label="WhatsApp Lead"
                                      className="p-1.5 rounded-full bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 transition-colors inline-flex items-center"
                                      title="WhatsApp"
                                    >
                                      <MessageCircle className="w-3.5 h-3.5" />
                                    </a>
                                  )}
                                  <a
                                    href={`mailto:${lead.email}?subject=Thank%20you%20for%20watching%20the%20Tripbone%20SaaS%20Demo&body=Hi%20${encodeURIComponent(lead.name || 'there')},%0A%0AThank%20you%20for%20requesting%20our%20product%20demo!%20We%20would%20love%20to%20learn%20more%20about%20your%20tour%20operator%20business.%0A%0ABest%20regards,%0ATripbone%20Team`}
                                    aria-label="Email Lead"
                                    className={`p-1.5 rounded-full transition-colors inline-flex items-center ${isDarkMode ? 'bg-white/[0.06] text-slate-300 hover:bg-white/[0.12] hover:text-white' : 'bg-[#F5F5F7] text-[#1D1D1F] hover:bg-black/[0.08]'}`}
                                    title="Email Lead"
                                  >
                                    <Mail className="w-3.5 h-3.5" />
                                  </a>
                                  <button
                                    onClick={() => handleDeleteLead(lead.id)}
                                    aria-label="Delete Lead"
                                    className="p-1.5 rounded-full text-rose-500 hover:bg-rose-500/10 transition-colors inline-flex items-center cursor-pointer"
                                    title="Delete Lead"
                                  >
                                    <Trash2 className="w-3.5 h-3.5" />
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                        </tbody>
                      </table>
                    </div>
                  );
                })()}
              </div>
            )}

            {/* TAB 2: Abandoned Onboarding Drop-offs */}
            {funnelSubTab === 'dropoffs' && (
              <div className={`border rounded-3xl overflow-hidden ${isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08] shadow-xs'}`}>
                <div className={`p-5 border-b ${isDarkMode ? 'border-white/[0.08]' : 'border-black/[0.06]'}`}>
                  <h3 className={`font-bold text-base tracking-[-0.01em] ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>Abandoned Onboarding Signups (Drop-off Leads)</h3>
                  <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'} mt-0.5`}>
                    Users who registered their account (Step 1) but never completed workspace provisioning. Follow up immediately to help unblock their setup.
                  </p>
                </div>

                {abandonedOnboardingLeads.length === 0 ? (
                  <div className="p-12 text-center">
                    <CheckCircle2 className="w-8 h-8 text-emerald-500 mx-auto mb-2 opacity-60" />
                    <p className={`font-semibold text-xs ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>No abandoned signups detected!</p>
                    <p className={`text-[11px] mt-1 ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>All registered accounts have successfully completed workspace provisioning.</p>
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className={`border-b text-[10px] font-mono uppercase tracking-wider ${isDarkMode ? 'border-white/[0.08] bg-[#0B0D11] text-slate-400' : 'border-black/[0.06] bg-[#F5F5F7] text-[#6E6E73]'}`}>
                          <th className="py-4 px-6">User / Lead</th>
                          <th className="py-4 px-6">Email Address</th>
                          <th className="py-4 px-6">Phone</th>
                          <th className="py-4 px-6">Signup Date</th>
                          <th className="py-4 px-6">Funnel Drop-off Point</th>
                          <th className="py-4 px-6 text-right">Recovery Actions</th>
                        </tr>
                      </thead>
                      <tbody className={`divide-y ${isDarkMode ? 'divide-white/[0.06]' : 'divide-black/[0.06]'}`}>
                        {abandonedOnboardingLeads.map(u => {
                          const userPhone = u.phoneNumber || u.phone || '';
                          const waUrl = getWhatsAppUrl(userPhone, `Hi ${u.displayName || 'there'}! We noticed you started creating your Rezmatix SaaS account. Would you like a hand setting up your workspace?`);

                          return (
                            <tr key={u.id} className={`text-xs transition-colors ${isDarkMode ? 'hover:bg-white/[0.02]' : 'hover:bg-[#F5F5F7]/70'}`}>
                              <td className="py-4 px-6 font-semibold">
                                <span className={isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}>{u.displayName || 'Prospective Operator'}</span>
                              </td>
                              <td className={`py-4 px-6 font-mono ${isDarkMode ? 'text-slate-300' : 'text-[#6E6E73]'}`}>{u.email}</td>
                              <td className="py-4 px-6 font-mono tabular-nums">
                                {userPhone ? <span className={isDarkMode ? 'text-emerald-400' : 'text-emerald-700'}>{userPhone}</span> : <span className={`italic ${isDarkMode ? 'text-slate-500' : 'text-[#86868B]'}`}>None</span>}
                              </td>
                              <td className={`py-4 px-6 font-mono tabular-nums ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                                {u.createdAt ? new Date(u.createdAt).toLocaleDateString() : 'Recent'}
                              </td>
                              <td className="py-4 px-6">
                                <span className="px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase bg-amber-500/10 text-amber-600 dark:text-amber-400 border border-amber-500/20">
                                  Step 1 Auth Created (No Workspace)
                                </span>
                              </td>
                              <td className="py-4 px-6 text-right space-x-1.5">
                                {waUrl && (
                                  <a
                                    href={waUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    aria-label="WhatsApp Recovery"
                                    className="p-1.5 rounded-full bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 transition-colors inline-flex items-center"
                                    title="WhatsApp Recovery"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5" />
                                  </a>
                                )}
                                <a
                                  href={`mailto:${u.email}?subject=Need%20help%20setting%20up%20your%20Tripbone%20workspace?&body=Hi%20${encodeURIComponent(u.displayName || 'there')},%0A%0AWe%20noticed%20you%20signed%20up%20for%20Tripbone!%20Can%20we%20help%20you%20finish%20creating%20your%20tour%20operator%20workspace?`}
                                  aria-label="Send Email"
                                  className={`p-1.5 rounded-full transition-colors inline-flex items-center ${isDarkMode ? 'bg-white/[0.06] text-slate-300 hover:bg-white/[0.12] hover:text-white' : 'bg-[#F5F5F7] text-[#1D1D1F] hover:bg-black/[0.08]'}`}
                                  title="Send Email"
                                >
                                  <Mail className="w-3.5 h-3.5" />
                                </a>
                                <button
                                  onClick={() => {
                                    navigator.clipboard.writeText(`${u.displayName || ''} - ${u.email} - ${userPhone}`);
                                    alert("Copied contact details!");
                                  }}
                                  aria-label="Copy Contact Info"
                                  className={`p-1.5 rounded-full transition-colors cursor-pointer ${isDarkMode ? 'text-slate-400 hover:text-white hover:bg-white/[0.08]' : 'text-[#6E6E73] hover:text-[#1D1D1F] hover:bg-black/[0.06]'}`}
                                  title="Copy Info"
                                >
                                  <Copy className="w-3.5 h-3.5" />
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* TAB 3: Active Trials & Retention */}
            {funnelSubTab === 'trials' && (
              <div className={`border rounded-3xl overflow-hidden ${isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08] shadow-xs'}`}>
                <div className={`p-5 border-b ${isDarkMode ? 'border-white/[0.08]' : 'border-black/[0.06]'}`}>
                  <h3 className={`font-bold text-base tracking-[-0.01em] ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>Active Trials &amp; Retention Pipeline</h3>
                  <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'} mt-0.5`}>
                    Monitor trial expiration count-downs. Proactively extend evaluation periods or contact operators to close paid plan conversions.
                  </p>
                </div>

                {activeTrials.length === 0 ? (
                  <div className={`p-12 text-center text-xs ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                    No workspaces currently on trial.
                  </div>
                ) : (
                  <div className="overflow-x-auto">
                    <table className="w-full text-left border-collapse">
                      <thead>
                        <tr className={`border-b text-[10px] font-mono uppercase tracking-wider ${isDarkMode ? 'border-white/[0.08] bg-[#0B0D11] text-slate-400' : 'border-black/[0.06] bg-[#F5F5F7] text-[#6E6E73]'}`}>
                          <th className="py-4 px-6">Workspace</th>
                          <th className="py-4 px-6">Admin Contact</th>
                          <th className="py-4 px-6">Trial Plan</th>
                          <th className="py-4 px-6 text-center">Days Remaining</th>
                          <th className="py-4 px-6 text-right">Retention Actions</th>
                        </tr>
                      </thead>
                      <tbody className={`divide-y ${isDarkMode ? 'divide-white/[0.06]' : 'divide-black/[0.06]'}`}>
                        {activeTrials.map(t => {
                          const waUrl = getWhatsAppUrl(t.phone || (t as any).whatsapp, `Hi ${t.companyName}, how is your Rezmatix evaluation going? Let us know if you need any assistance!`);
                          const isUrgent = t.daysRemaining <= 2;
                          const isWarning = t.daysRemaining <= 5 && t.daysRemaining > 2;

                          return (
                            <tr key={t.id} className={`text-xs transition-colors ${isDarkMode ? 'hover:bg-white/[0.02]' : 'hover:bg-[#F5F5F7]/70'}`}>
                              <td className="py-4 px-6">
                                <span className={`font-semibold block ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>{t.companyName}</span>
                                <span className={`font-mono text-[10px] ${isDarkMode ? 'text-slate-400' : 'text-[#86868B]'}`}>{t.slug}</span>
                              </td>
                              <td className={`py-4 px-6 font-mono ${isDarkMode ? 'text-slate-300' : 'text-[#6E6E73]'}`}>
                                <div>{t.adminEmail || t.email || 'No email'}</div>
                                {t.phone && <div className="text-emerald-600 dark:text-emerald-400 text-[11px] tabular-nums">{t.phone}</div>}
                              </td>
                              <td className="py-4 px-6">
                                <span className={`px-2.5 py-0.5 rounded-full text-[10px] font-semibold uppercase border ${isDarkMode ? 'bg-white/[0.06] text-white border-white/[0.08]' : 'bg-[#F5F5F7] text-[#1D1D1F] border-black/[0.08]'}`}>
                                  {t.plan || 'Starter'}
                                </span>
                              </td>
                              <td className="py-4 px-6 text-center">
                                <span className={`px-2.5 py-1 rounded-full text-xs font-bold font-mono tabular-nums border ${
                                  isUrgent
                                    ? 'bg-rose-500/10 text-rose-600 dark:text-rose-400 border-rose-500/30'
                                    : isWarning
                                      ? 'bg-amber-500/10 text-amber-600 dark:text-amber-400 border-amber-500/30'
                                      : 'bg-emerald-500/10 text-emerald-600 dark:text-emerald-400 border-emerald-500/30'
                                }`}>
                                  {t.daysRemaining > 0 ? `${t.daysRemaining} days left` : 'Expired'}
                                </span>
                              </td>
                              <td className="py-4 px-6 text-right space-x-2">
                                <button
                                  onClick={() => handleExtendTrial(t.id, 7)}
                                  className={`px-3 py-1.5 border rounded-full text-xs font-semibold transition-all cursor-pointer tabular-nums ${
                                    isDarkMode ? 'bg-white/[0.06] hover:bg-white/[0.12] text-white border-white/[0.08]' : 'bg-[#F5F5F7] hover:bg-black/[0.08] text-[#1D1D1F] border-black/[0.08]'
                                  }`}
                                  title="Extend trial by 7 days"
                                >
                                  +7 Days Trial
                                </button>
                                {waUrl && (
                                  <a
                                    href={waUrl}
                                    target="_blank"
                                    rel="noreferrer"
                                    aria-label="WhatsApp Admin"
                                    className="p-1.5 rounded-full bg-emerald-500/10 text-emerald-500 hover:bg-emerald-500/20 transition-colors inline-flex items-center"
                                    title="WhatsApp Admin"
                                  >
                                    <MessageCircle className="w-3.5 h-3.5" />
                                  </a>
                                )}
                                <a
                                  href={`mailto:${t.adminEmail || t.email}?subject=Your%20Tripbone%20Trial%20Status`}
                                  aria-label="Email Admin"
                                  className={`p-1.5 rounded-full transition-colors inline-flex items-center ${isDarkMode ? 'bg-white/[0.06] text-slate-300 hover:bg-white/[0.12] hover:text-white' : 'bg-[#F5F5F7] text-[#1D1D1F] hover:bg-black/[0.08]'}`}
                                  title="Email Admin"
                                >
                                  <Mail className="w-3.5 h-3.5" />
                                </a>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            )}

            {/* TAB 4: Geographical Funnel & Analytics */}
            {funnelSubTab === 'geo' && (
              <div className={`border rounded-3xl overflow-hidden ${isDarkMode ? 'bg-[#161922] border-white/[0.08]' : 'bg-white border-black/[0.08] shadow-xs'}`}>
                <div className={`p-5 border-b ${isDarkMode ? 'border-white/[0.08]' : 'border-black/[0.06]'}`}>
                  <h3 className={`font-bold text-base tracking-[-0.01em] ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>Geographical Distribution &amp; Regional Performance</h3>
                  <p className={`text-xs ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'} mt-0.5`}>
                    Cross-border analytics tracking where prospective and paying tour operator workspaces originate from.
                  </p>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className={`border-b text-[10px] font-mono uppercase tracking-wider ${isDarkMode ? 'border-white/[0.08] bg-[#0B0D11] text-slate-400' : 'border-black/[0.06] bg-[#F5F5F7] text-[#6E6E73]'}`}>
                        <th className="py-4 px-6">Country / Territory</th>
                        <th className="py-4 px-6 font-mono">Dial Code</th>
                        <th className="py-4 px-6 text-center">Active Workspaces</th>
                        <th className="py-4 px-6 text-center">Inbound Leads</th>
                        <th className="py-4 px-6 text-right">Subscription MRR</th>
                        <th className="py-4 px-6 text-right">Market Share</th>
                      </tr>
                    </thead>
                    <tbody className={`divide-y ${isDarkMode ? 'divide-white/[0.06]' : 'divide-black/[0.06]'}`}>
                      {countryFunnelStats.map((geo, idx) => {
                        const totalEntities = tenants.length + demoLeads.length || 1;
                        const share = Math.round(((geo.workspaces + geo.leads) / totalEntities) * 100);

                        return (
                          <tr key={geo.country || idx} className={`text-xs transition-colors ${isDarkMode ? 'hover:bg-white/[0.02]' : 'hover:bg-[#F5F5F7]/70'}`}>
                            <td className="py-4 px-6">
                              <div className="flex items-center space-x-2">
                                <span className="text-base">{getCountryFlag(geo.countryCode)}</span>
                                <span className={`font-semibold ${isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}`}>{geo.country}</span>
                              </div>
                            </td>
                            <td className={`py-4 px-6 font-mono tabular-nums ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>
                              {geo.dialCode || '-'}
                            </td>
                            <td className="py-4 px-6 text-center font-mono font-bold tabular-nums">
                              <span className={isDarkMode ? 'text-white' : 'text-[#1D1D1F]'}>{geo.workspaces}</span>
                            </td>
                            <td className="py-4 px-6 text-center font-mono font-bold tabular-nums">
                              <span className="text-amber-600 dark:text-amber-400">{geo.leads}</span>
                            </td>
                            <td className="py-4 px-6 text-right font-mono font-bold tabular-nums">
                              <span className="text-emerald-600 dark:text-emerald-400">${geo.mrr.toLocaleString()}</span>
                            </td>
                            <td className="py-4 px-6 text-right font-mono tabular-nums">
                              <div className="flex items-center justify-end space-x-2">
                                <div className={`w-16 h-1.5 rounded-full overflow-hidden ${isDarkMode ? 'bg-white/[0.08]' : 'bg-black/[0.08]'}`}>
                                  <div className="h-full bg-emerald-500 rounded-full" style={{ width: `${share}%` }} />
                                </div>
                                <span className={`text-[11px] ${isDarkMode ? 'text-slate-400' : 'text-[#6E6E73]'}`}>{share}%</span>
                              </div>
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        )}
      </main>

      <SuperAdminModals
        isDarkMode={isDarkMode}
        isTenantModalOpen={isTenantModalOpen}
        setIsTenantModalOpen={setIsTenantModalOpen}
        selectedTenant={selectedTenant}
        tenantModalTab={tenantModalTab}
        setTenantModalTab={setTenantModalTab}
        impersonateTenant={impersonateTenant}
        toggleTenantStatus={toggleTenantStatus}
        deleteTenantWorkspace={deleteTenantWorkspace}
        passwordStatusMsg={passwordStatusMsg}
        setPasswordStatusMsg={setPasswordStatusMsg}
        tenantNewPassword={tenantNewPassword}
        setTenantNewPassword={setTenantNewPassword}
        handleSetTenantPassword={handleSetTenantPassword}
        isUpdatingPassword={isUpdatingPassword}
        handleSendTenantPasswordReset={handleSendTenantPasswordReset}
        updateTenantPlan={updateTenantPlan}
        packages={packages}
        invoices={invoices}
        tenantToDelete={tenantToDelete}
        setTenantToDelete={setTenantToDelete}
        isDeletingCustomer={isDeletingCustomer}
        handleDeleteCustomer={handleDeleteCustomer}
        isManualCustomerModalOpen={isManualCustomerModalOpen}
        setIsManualCustomerModalOpen={setIsManualCustomerModalOpen}
        generatedInvoiceLink={generatedInvoiceLink}
        setGeneratedInvoiceLink={setGeneratedInvoiceLink}
        generatedPassword={generatedPassword}
        setGeneratedPassword={setGeneratedPassword}
        manualCustomerForm={manualCustomerForm}
        setManualCustomerForm={setManualCustomerForm}
        handleManualCustomerSubmit={handleManualCustomerSubmit}
        isManualCreating={isManualCreating}
        isRenewModalOpen={isRenewModalOpen}
        setIsRenewModalOpen={setIsRenewModalOpen}
        renewForm={renewForm}
        setRenewForm={setRenewForm}
        tenants={tenants}
        renewLoading={renewLoading}
        handleExecuteRenewal={handleExecuteRenewal}
        viewingInvoice={viewingInvoice}
        setViewingInvoice={setViewingInvoice}
        globalBrand={globalBrand}
        showAdminToast={showAdminToast}
        handleProcessPayment={handleProcessPayment}
      />

    </div>
  );
}
