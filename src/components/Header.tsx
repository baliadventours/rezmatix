import { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { auth, db, query, collection, where, orderBy, limit, onSnapshot, doc, getDoc, setDoc } from '../lib/firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { serverTimestamp } from '@/src/lib/firebase';
import { User, Shield, Leaf, Search, Instagram, Facebook, Twitter, Phone, Mail, HelpCircle, ArrowLeft, MoreHorizontal, Bell, CheckCircle2, Music2, Calendar, UserCircle, Settings, LogOut, ChevronDown, Globe, BookOpen, LayoutGrid, Zap, MessageCircle } from 'lucide-react';
import { UserProfile } from '../types';
import { useSettings } from '../lib/SettingsContext';
import { useTenant } from '../lib/TenantContext';
import { useAuth } from '../lib/AuthContext';
import { v1Api } from '../api';
import CurrencySwitcher from './CurrencySwitcher';
import TopAnnouncementBar from './TopAnnouncementBar';
import { cn, getSafeImageUrl } from '../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export default function Header() {
  const { settings, builderSettings } = useSettings();
  const { tenantId, tenant } = useTenant();
  const { authMode, user: authContextUser, profile: authContextProfile, logout } = useAuth();
  const siteName = settings?.siteName || tenant?.companyName || 'Tripbone';
  const logoURL = settings?.logoURL || tenant?.logo;
  const [user, setUser] = useState<any>(null);
  const [showSearch, setShowSearch] = useState(false);
  const [searchKeyword, setSearchKeyword] = useState('');
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [showUserMenu, setShowUserMenu] = useState(false);
  const notificationRef = useRef<HTMLDivElement>(null);
  const searchRef = useRef<HTMLDivElement>(null);
  const userMenuRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();
  const location = useLocation();

  const getMenuLinks = (blockId: string) => {
    const block = builderSettings?.blocks?.find(b => b.id === blockId);
    if (block?.menuId) {
      const menu = builderSettings.menus?.find(m => m.id === block.menuId);
      if (menu && menu.links && menu.links.length > 0) {
        return menu.links;
      }
    }
    // Also check location matching if menuId not explicitly assigned on block
    if (builderSettings?.menus && builderSettings.menus.length > 0) {
      const locTarget = blockId === 'mainNav' ? 'main-nav' : (blockId === 'topNav' ? 'top-nav' : null);
      if (locTarget) {
        const found = builderSettings.menus.find(m => m.location === locTarget);
        if (found && found.links && found.links.length > 0) {
          return found.links;
        }
      }
    }
    return null;
  };

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
      if (searchRef.current && !searchRef.current.contains(event.target as Node)) {
        setShowSearch(false);
      }
      if (userMenuRef.current && !userMenuRef.current.contains(event.target as Node)) {
        setShowUserMenu(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleSearch = (e: React.FormEvent) => {
    e.preventDefault();
    if (!searchKeyword.trim()) return;
    const params = new URLSearchParams();
    params.append('search', searchKeyword.trim());
    navigate(`/tours?${params.toString()}`);
    setShowSearch(false);
    setSearchKeyword('');
  };

  useEffect(() => {
    if (authMode === 'mysql') {
      setUser(authContextUser);
      setProfile(authContextProfile);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (authUser) => {
      setUser(authUser);
      if (authUser) {
        const docRef = doc(db, 'users', authUser.uid);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          setProfile(docSnap.data() as UserProfile);
        } else if (
          window.location.pathname !== '/login' &&
          window.location.pathname !== '/signup' &&
          window.location.pathname !== '/register'
        ) {
          // Fallback user registration if not currently on Auth page
          const newProfile: Partial<UserProfile> & { tenantId?: string | null } = {
            uid: authUser.uid,
            email: authUser.email || '',
            displayName: authUser.displayName || '',
            photoURL: authUser.photoURL || '',
            role: 'customer',
            tenantId: tenantId || tenant?.id || null,
            createdAt: serverTimestamp(),
          };
          await setDoc(docRef, newProfile, { merge: true });
          setProfile(newProfile as UserProfile);
        }
      } else {
        setProfile(null);
      }
    });
    return unsubscribe;
  }, [tenantId, tenant?.id, authMode, authContextUser, authContextProfile]);

  const [notifications, setNotifications] = useState<any[]>([]);

  useEffect(() => {
    if (!user) {
      setNotifications([]);
      return;
    }

    if (authMode === 'mysql') {
      v1Api.bookings
        .list()
        .then((rows) => {
          const bookingNotifications = (rows || []).slice(0, 5).map((data: any) => ({
            id: data.id,
            type: 'booking',
            title: `Booking ${(data.status || 'pending').charAt(0).toUpperCase() + (data.status || 'pending').slice(1)}`,
            message: `Your booking for ${data.tourTitle} is now ${data.status}.`,
            time: { seconds: data.createdAt ? Math.floor(new Date(data.createdAt).getTime() / 1000) : Date.now() / 1000 },
          }));
          setNotifications([
            {
              id: 'welcome',
              type: 'info',
              title: 'Welcome back!',
              message: 'Ready for your next adventure?',
              time: { seconds: Date.now() / 1000 },
            },
            ...bookingNotifications,
          ]);
        })
        .catch(() => {
          setNotifications([]);
        });
      return;
    }

    // Listen for recent bookings to show as notifications
    const q = query(
      collection(db, 'bookings'),
      where('userId', '==', user.uid),
      orderBy('createdAt', 'desc'),
      limit(5)
    );

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const bookingNotifications = snapshot.docs.map(doc => {
        const data = doc.data();
        return {
          id: doc.id,
          type: 'booking',
          title: `Booking ${data.status.charAt(0).toUpperCase() + data.status.slice(1)}`,
          message: `Your booking for ${data.tourTitle} is now ${data.status}.`,
          time: data.createdAt,
          tourId: data.tourId
        };
      });
      
      // Merge with a welcome notification if it's a new session
      const welcome = {
        id: 'welcome',
        type: 'info',
        title: 'Welcome back!',
        message: 'Ready for your next adventure?',
        time: { seconds: Date.now() / 1000 },
      };

      setNotifications([welcome, ...bookingNotifications]);
    });

    return unsubscribe;
  }, [user]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  const isTourDetail = location.pathname.startsWith('/tour/');
  const isCheckout = location.pathname.startsWith('/checkout');
  const isHome = location.pathname === '/';
  const activeMobilePreset = settings?.mobilePreset || builderSettings?.mobilePreset || 'joytime-special';
  const isJoyTime = activeMobilePreset === 'joytime-special' || activeMobilePreset === 'default';
  const hideMobileHeaderOnHome = isHome && isJoyTime;

  // Theme Logic & Preset Resolution
  const topNavBlock = builderSettings?.blocks?.find(b => b.id === 'topNav');
  const mainNavBlock = builderSettings?.blocks?.find(b => b.id === 'mainNav');

  const topNavStyle = (topNavBlock?.design && topNavBlock.design !== 'default') 
    ? topNavBlock.design 
    : (settings?.sectionStyles?.topNav || topNavBlock?.design || 'default');

  const mainNavStyle = (mainNavBlock?.design && mainNavBlock.design !== 'default') 
    ? mainNavBlock.design 
    : (settings?.sectionStyles?.mainNav || mainNavBlock?.design || 'default');

  const renderTopNav = () => {
    if (builderSettings) {
      const topNavBlock = builderSettings.blocks?.find(b => b.id === 'topNav');
      if (topNavBlock && topNavBlock.active === false) {
        return null;
      }
    }
    const topNavLinks = getMenuLinks('topNav');

    switch (topNavStyle) {
      case 'airbnb-classic':
      case 'airbnb-fluid':
        return (
          <div className="bg-white border-b border-gray-100 py-2 hidden md:block">
            <div className="container mx-auto px-4 lg:px-8 flex items-center justify-between text-[11px] font-bold text-gray-500">
              <div className="flex items-center gap-4">
                 <span>Welcome to {siteName}</span>
                 <span className="h-3 w-px bg-gray-200" />
                 <a href={`https://wa.me/${settings?.whatsappNumber?.replace(/\D/g, '')}`} className="hover:text-gray-900 transition-colors">WhatsApp Assistance</a>
              </div>
              <div className="flex items-center gap-5">
                 <CurrencySwitcher variant="minimal" />
                 {topNavLinks ? (
                   topNavLinks.map((link, idx) => (
                     <Link key={idx} to={link.url} className="hover:text-gray-900 transition-colors">{link.label}</Link>
                   ))
                 ) : (
                   <>
                     <Link to="/about" className="hover:text-gray-900 transition-colors">Our Story</Link>
                     <Link to="/contact" className="hover:text-gray-900 transition-colors">Help Center</Link>
                   </>
                 )}
              </div>
            </div>
          </div>
        );

      case 'modern-dark':
      case 'modern-glass':
        return (
          <div className={cn(
            "py-2 hidden md:block backdrop-blur-md border-b border-white/10",
            topNavStyle === 'modern-dark' ? "bg-slate-950 text-slate-300" : "bg-slate-900/95 text-slate-200"
          )}>
            <div className="container mx-auto px-4 lg:px-8 flex items-center justify-between text-xs font-medium">
              <div className="flex items-center gap-5">
                 <span className="text-slate-300">{siteName} · Private &amp; Small-Group Tours</span>
                 {settings?.supportPhone && (
                   <a href={`tel:${settings.supportPhone}`} className="text-slate-400 hover:text-white transition-colors tabular-nums">{settings.supportPhone}</a>
                 )}
              </div>
              <div className="flex items-center gap-6">
                 <CurrencySwitcher variant="minimal" />
                 {topNavLinks ? (
                   topNavLinks.map((link, idx) => (
                     <Link key={idx} to={link.url} className="text-slate-200 hover:text-white transition-colors">{link.label}</Link>
                   ))
                 ) : (
                   <Link to="/planner" className="text-slate-200 hover:text-white transition-colors">Trip Planner</Link>
                 )}
              </div>
            </div>
          </div>
        );

      case 'minimal-grid':
      case 'minimal-type':
        return (
          <div className="bg-white py-2.5 border-b border-slate-100 hidden md:block">
            <div className="container mx-auto px-4 lg:px-8 flex items-center justify-between text-xs text-slate-500">
               <div className="flex items-center gap-5 tabular-nums">
                 <span>{settings?.supportPhone}</span>
                 <span>{settings?.supportEmail}</span>
               </div>
               <div className="flex items-center gap-5">
                 <CurrencySwitcher variant="minimal" />
                 {topNavLinks && topNavLinks.map((link, idx) => (
                   <Link key={idx} to={link.url} className="text-slate-700 hover:text-slate-950 transition-colors">{link.label}</Link>
                 ))}
               </div>
            </div>
          </div>
        );

      case 'premium-serif':
      case 'premium-full':
        return (
          <div className={cn(
            "py-2.5 border-b hidden md:block",
            topNavStyle === 'premium-full' ? "bg-stone-950 border-white/10 text-stone-300" : "bg-[#faf8f5] border-stone-200/70 text-stone-600"
          )}>
            <div className="container mx-auto px-4 lg:px-8 flex items-center justify-between text-xs">
               <div className="flex items-center gap-5 font-serif italic">
                  <span>Private Concierge &amp; Bespoke Journeys</span>
               </div>
               <div className="flex items-center gap-6 font-sans text-xs font-medium">
                  {topNavLinks ? (
                    topNavLinks.map((link, idx) => (
                      <Link key={idx} to={link.url} className="hover:text-primary transition-colors">{link.label}</Link>
                    ))
                  ) : (
                    <>
                      <Link to="/contact" className="hover:text-primary transition-colors">Inquire</Link>
                      <Link to="/login" className="hover:text-primary transition-colors">Sign In</Link>
                    </>
                  )}
                  <CurrencySwitcher variant="minimal" />
               </div>
            </div>
          </div>
        );

      case 'saas-clean':
      case 'saas-dash':
        return (
          <div className="bg-slate-50 py-2 border-b border-slate-200/70 hidden md:block">
            <div className="container mx-auto px-4 lg:px-8 flex items-center justify-between text-xs text-slate-600">
               <div className="flex items-center gap-4">
                  <span className="font-medium text-slate-900">{siteName}</span>
                  <span className="text-slate-300">·</span>
                  <span className="text-slate-500">Direct Booking &amp; Instant Confirmation</span>
               </div>
               <div className="flex items-center gap-6">
                  {topNavLinks ? (
                    topNavLinks.map((link, idx) => (
                      <Link key={idx} to={link.url} className="hover:text-slate-900 transition-colors">{link.label}</Link>
                    ))
                  ) : (
                    <>
                      <Link to="/blog" className="hover:text-slate-900 transition-colors">Travel Guides</Link>
                      <Link to="/contact" className="hover:text-slate-900 transition-colors">Guest Support</Link>
                    </>
                  )}
                  <CurrencySwitcher variant="minimal" />
               </div>
            </div>
          </div>
        );

      case 'emerald-safari':
        return (
          <div className="bg-emerald-950 text-emerald-100 py-2 border-b border-emerald-900 hidden md:block">
            <div className="container mx-auto px-4 lg:px-8 flex items-center justify-between text-xs font-medium">
               <div className="flex items-center gap-4 tabular-nums">
                  <span className="flex items-center gap-1.5 text-emerald-300">
                    <Phone className="h-3.5 w-3.5" /> 24/7 Guest Line
                  </span>
                  <span>{settings?.supportPhone || '+62 812 3456 7890'}</span>
               </div>
               <div className="flex items-center gap-6">
                  <a href={`https://wa.me/${settings?.whatsappNumber?.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" className="flex items-center gap-1.5 text-emerald-200 hover:text-white transition-colors">
                    <MessageCircle className="h-3.5 w-3.5" /> WhatsApp Concierge
                  </a>
                  <span className="h-3 w-px bg-emerald-800" />
                  <CurrencySwitcher variant="minimal" />
               </div>
            </div>
          </div>
        );

      case 'tokyo-neon':
        return (
          <div className="bg-zinc-950 text-zinc-300 py-2 border-b border-zinc-800 hidden md:block">
            <div className="container mx-auto px-4 lg:px-8 flex items-center justify-between text-xs font-medium">
               <div className="flex items-center gap-3">
                  <span className="text-white">Direct Online Booking</span>
                  <span className="text-zinc-600">·</span>
                  <span className="text-zinc-400">Instant Tour Confirmation</span>
               </div>
               <div className="flex items-center gap-6">
                  <CurrencySwitcher variant="minimal" />
                  <Link to="/contact" className="text-zinc-200 hover:text-white transition-colors">Concierge Support</Link>
               </div>
            </div>
          </div>
        );

      case 'sunset-ibiza':
        return (
          <div className="bg-rose-700 text-white py-2 hidden md:block">
            <div className="container mx-auto px-4 lg:px-8 flex items-center justify-between text-xs font-medium">
               <div className="flex items-center gap-2">
                  <span className="text-rose-200">Seasonal Offer</span>
                  <span aria-hidden="true">·</span>
                  <span>Use code <strong className="font-semibold">BALI15</strong> for 15% off private day tours</span>
               </div>
               <div className="flex items-center gap-6">
                  <Link to="/tours" className="hover:underline underline-offset-4">View Tours</Link>
                  <CurrencySwitcher variant="minimal" />
               </div>
            </div>
          </div>
        );

      case 'nordic-clean':
        return (
          <div className="bg-stone-100 text-stone-700 py-2 border-b border-stone-200/80 hidden md:block">
            <div className="container mx-auto px-4 lg:px-8 flex items-center justify-between text-xs font-medium">
               <div className="flex items-center gap-4">
                  <span className="font-semibold text-stone-900">{siteName}</span>
                  <span className="text-stone-300">·</span>
                  <span className="text-stone-500">Operating Daily 07:00 – 22:00 WITA</span>
               </div>
               <div className="flex items-center gap-6 tabular-nums">
                  <a href={`tel:${settings?.supportPhone}`} className="hover:text-stone-950 font-medium">{settings?.supportPhone || '+62 812 3456 7890'}</a>
                  <CurrencySwitcher variant="minimal" />
               </div>
            </div>
          </div>
        );

      case 'royal-gold':
        return (
          <div className="bg-stone-950 text-stone-300 py-2 border-b border-stone-800 hidden md:block">
            <div className="container mx-auto px-4 lg:px-8 flex items-center justify-between text-xs font-medium">
               <div className="flex items-center gap-2 text-amber-300">
                  <Shield className="h-3.5 w-3.5" />
                  <span>Private Concierge &amp; Chauffeur Services</span>
               </div>
               <div className="flex items-center gap-6">
                  <a href={`https://wa.me/${settings?.whatsappNumber?.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" className="hover:text-white transition-colors">Direct Desk</a>
                  <CurrencySwitcher variant="minimal" />
               </div>
            </div>
          </div>
        );

      default:
        return (
          <div className="bg-slate-950 py-2 hidden md:block border-b border-white/5">
            <div className="container mx-auto px-4 lg:px-8 flex items-center justify-between text-xs">
              <div className="flex items-center gap-5">
                {(settings?.instagramUrl || settings?.facebookUrl || settings?.twitterUrl || settings?.tiktokUrl) && (
                  <div className="flex items-center gap-3.5 border-r border-white/10 pr-5">
                    {settings?.instagramUrl && (
                      <a href={settings.instagramUrl} target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-white transition-colors" aria-label="Instagram">
                        <Instagram className="h-3.5 w-3.5" />
                      </a>
                    )}
                    {settings?.facebookUrl && (
                      <a href={settings.facebookUrl} target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-white transition-colors" aria-label="Facebook">
                        <Facebook className="h-3.5 w-3.5" />
                      </a>
                    )}
                    {settings?.twitterUrl && (
                      <a href={settings.twitterUrl} target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-white transition-colors" aria-label="Twitter">
                        <Twitter className="h-3.5 w-3.5" />
                      </a>
                    )}
                    {settings?.tiktokUrl && (
                      <a href={settings.tiktokUrl} target="_blank" rel="noopener noreferrer" className="text-slate-400 hover:text-white transition-colors" aria-label="TikTok">
                        <Music2 className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                )}
                <div className="hidden md:flex items-center gap-5 tabular-nums">
                  <a href={`tel:${settings?.supportPhone}`} className="flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors">
                    <Phone className="h-3 w-3 text-slate-400" /> {settings?.supportPhone || '+62 812 3456 7890'}
                  </a>
                  <a href={`mailto:${settings?.supportEmail}`} className="flex items-center gap-1.5 text-slate-300 hover:text-white transition-colors">
                    <Mail className="h-3 w-3 text-slate-400" /> {settings?.supportEmail || 'support@tripbone.com'}
                  </a>
                </div>
              </div>
              <div className="flex items-center gap-5">
                <CurrencySwitcher variant="minimal" />
                {topNavLinks ? (
                  topNavLinks.map((link, idx) => (
                    <Link key={idx} to={link.url} className="text-slate-300 hover:text-white font-medium transition-colors">
                      {link.label}
                    </Link>
                  ))
                ) : (
                  <Link to="/contact" className="flex items-center gap-1.5 text-slate-300 hover:text-white font-medium transition-colors">
                    <HelpCircle className="h-3.5 w-3.5" /> Support
                  </Link>
                )}
                {user ? (
                   <button onClick={handleLogout} className="text-slate-300 hover:text-white font-medium transition-colors">
                     Log out
                   </button>
                ) : (
                  <Link to="/login" className="text-slate-300 hover:text-white font-medium transition-colors flex items-center gap-1.5">
                    <User className="h-3.5 w-3.5" /> Sign in
                  </Link>
                )}
              </div>
            </div>
          </div>
        );
    }
  };

  const renderMainNav = () => {
    if (builderSettings) {
      const mainNavBlock = builderSettings.blocks?.find(b => b.id === 'mainNav');
      if (mainNavBlock && mainNavBlock.active === false) {
        return null;
      }
    }
    const customLinks = getMenuLinks('mainNav');

    const headerClass = cn(
      "container mx-auto h-20 items-center justify-between px-4 lg:px-8",
      (isTourDetail || isCheckout) ? "hidden md:flex" : "flex"
    );

    switch (mainNavStyle) {
      case 'airbnb-classic':
      case 'airbnb-fluid':
        return (
          <div className={cn(headerClass, "h-24 md:h-28")}>
             <Link to="/" className="flex items-center group">
                {logoURL ? (
                  <img src={getSafeImageUrl(logoURL)} className="h-10 md:h-12 w-auto object-contain transition-transform group-hover:scale-105" alt={siteName} referrerPolicy="no-referrer" />
                ) : (
                  <img src="/logo.png" className="h-10 md:h-12 w-auto object-contain transition-transform group-hover:scale-105" alt={siteName} onError={(e) => { e.currentTarget.style.display = 'none'; }} referrerPolicy="no-referrer" />
                )}
             </Link>
             
             <div className="hidden md:flex items-center bg-white border border-gray-200 rounded-full py-2 px-6 shadow-sm hover:shadow-md transition-all cursor-pointer group">
                <span className="text-[14px] font-bold text-gray-900 px-4 border-r border-gray-200">Where next?</span>
                <span className="text-[14px] font-bold text-gray-900 px-4 border-r border-gray-200">Dates</span>
                <span className="text-[14px] font-medium text-gray-400 px-4">Group size</span>
                <div className="p-2 bg-primary rounded-full text-white ml-2 group-hover:scale-110 transition-transform">
                   <Search className="h-3 w-3" />
                </div>
             </div>
  
             <div className="flex items-center gap-4">
                {customLinks ? (
                  customLinks.map((link, idx) => (
                    <Link key={idx} to={link.url} className="hidden lg:block text-sm font-bold text-gray-900 hover:bg-gray-50 px-4 py-2 rounded-full transition-colors">{link.label}</Link>
                  ))
                ) : (
                  <Link to="/tours" className="hidden lg:block text-sm font-bold text-gray-900 hover:bg-gray-50 px-4 py-2 rounded-full transition-colors">Experiences</Link>
                )}
                <button className="hidden lg:block text-gray-900 hover:bg-gray-50 p-3 rounded-full transition-colors" aria-label="Language and currency selection"><Globe className="h-4 w-4" /></button>
                {renderActionArea(true)}
             </div>
          </div>
        );

      case 'modern-dark':
      case 'modern-glass':
        const isGlass = mainNavStyle === 'modern-glass';
        return (
          <div className={cn(
             "container mx-auto px-4 lg:px-8 flex items-center justify-between transition-all", 
             isGlass ? "bg-slate-950/75 backdrop-blur-xl border border-white/10 rounded-2xl mt-3 mx-4 w-auto h-16 shadow-lg text-white" : "bg-slate-950 text-white border-b border-slate-800/80 h-20 w-full"
          )}>
             <Link to="/" className="flex items-center gap-3 group">
                {logoURL ? (
                  <img src={getSafeImageUrl(logoURL)} alt={siteName} className="h-9 md:h-11 w-auto object-contain" referrerPolicy="no-referrer" />
                ) : (
                  <span className="text-lg font-semibold tracking-tight text-white">{siteName}</span>
                )}
             </Link>
  
             <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-300">
                {customLinks ? (
                  customLinks.map((link, idx) => (
                    <Link key={idx} to={link.url} className="hover:text-white transition-colors">{link.label}</Link>
                  ))
                ) : (
                  <>
                    <Link to="/" className="hover:text-white transition-colors">Home</Link>
                    <Link to="/tours" className="text-white font-semibold">Tours</Link>
                    <Link to="/planner" className="hover:text-white transition-colors">Trip Planner</Link>
                    <Link to="/blog" className="hover:text-white transition-colors">Journal</Link>
                  </>
                )}
             </nav>
  
             <div className="flex items-center gap-3">
                {renderActionArea(false)}
             </div>
          </div>
        );

      case 'minimal-grid':
      case 'minimal-type':
        return (
          <div className={cn(headerClass, "border-b border-slate-200/70 h-20 bg-white")}>
             <Link to="/" className="flex items-center gap-2 group">
               {logoURL ? (
                 <img src={getSafeImageUrl(logoURL)} alt={siteName} className="h-9 md:h-11 w-auto object-contain" referrerPolicy="no-referrer" />
               ) : (
                 <span className="text-xl font-semibold text-slate-950 tracking-tight">{siteName}</span>
               )}
             </Link>
            
            <nav className="hidden lg:flex items-center gap-9 text-sm font-medium text-slate-500">
               {customLinks ? (
                 customLinks.map((link, idx) => (
                   <Link key={idx} to={link.url} className="hover:text-slate-950 transition-colors">{link.label}</Link>
                 ))
               ) : (
                 <>
                   <Link to="/" className="hover:text-slate-950 transition-colors">Home</Link>
                   <Link to="/tours" className="text-slate-950 font-semibold">Experiences</Link>
                   <Link to="/planner" className="hover:text-slate-950 transition-colors">Trip Planner</Link>
                   <Link to="/contact" className="hover:text-slate-950 transition-colors">Inquire</Link>
                 </>
               )}
            </nav>
  
             <div className="flex items-center gap-4">
                {renderActionArea()}
             </div>
          </div>
        );

      case 'premium-serif':
      case 'premium-full':
        const isDark = mainNavStyle === 'premium-full';
        return (
          <div className={cn(headerClass, "h-24 border-b", isDark ? "text-white border-white/10" : "border-stone-200/70 bg-[#faf8f5]")}>
            <div className="flex items-center gap-8">
               {customLinks ? (
                 <nav className={cn("hidden lg:flex items-center gap-8 text-sm font-medium", isDark ? "text-stone-300" : "text-stone-600")}>
                    {customLinks.slice(0, Math.ceil(customLinks.length / 2)).map((link, idx) => (
                      <Link key={idx} to={link.url} className="hover:text-primary transition-colors">{link.label}</Link>
                    ))}
                 </nav>
               ) : (
                 <nav className={cn("hidden lg:flex items-center gap-8 text-sm font-medium", isDark ? "text-stone-300" : "text-stone-600")}>
                    <Link to="/tours" className="hover:text-primary transition-colors">Collections</Link>
                    <Link to="/about" className="hover:text-primary transition-colors">Our Story</Link>
                 </nav>
               )}
            </div>
  
            <Link to="/" className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center group">
               {logoURL ? (
                 <img src={getSafeImageUrl(logoURL)} alt={siteName} className="h-9 md:h-11 w-auto object-contain" referrerPolicy="no-referrer" />
               ) : (
                 <div className="text-center">
                   <span className={cn("block font-serif text-3xl leading-none", isDark ? "text-white" : "text-stone-900")}>{siteName}</span>
                 </div>
               )}
            </Link>
  
            <div className="flex items-center gap-8">
               {customLinks ? (
                 <nav className={cn("hidden lg:flex items-center gap-8 text-sm font-medium", isDark ? "text-stone-300" : "text-stone-600")}>
                    {customLinks.slice(Math.ceil(customLinks.length / 2)).map((link, idx) => (
                      <Link key={idx} to={link.url} className="hover:text-primary transition-colors">{link.label}</Link>
                    ))}
                 </nav>
               ) : (
                 <nav className={cn("hidden lg:flex items-center gap-8 text-sm font-medium", isDark ? "text-stone-300" : "text-stone-600")}>
                    <Link to="/blog" className="hover:text-primary transition-colors">Journal</Link>
                    <Link to="/contact" className="hover:text-primary transition-colors">Concierge</Link>
                 </nav>
               )}
               {renderActionArea()}
            </div>
          </div>
        );

      case 'saas-clean':
      case 'saas-dash':
        return (
          <div className={cn(headerClass, "h-18 bg-white border-b border-slate-200/70")}>
            <div className="flex items-center gap-10">
               <Link to="/" className="flex items-center gap-2.5 group">
                  {logoURL ? (
                    <img src={getSafeImageUrl(logoURL)} alt={siteName} className="h-9 md:h-10 w-auto object-contain" referrerPolicy="no-referrer" />
                  ) : (
                    <span className="font-semibold text-lg tracking-tight text-slate-900">{siteName}</span>
                  )}
               </Link>
               <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-600">
                  {customLinks ? (
                    customLinks.map((link, idx) => (
                      <Link key={idx} to={link.url} className="hover:text-slate-950 transition-colors">{link.label}</Link>
                    ))
                  ) : (
                    <>
                      <Link to="/tours" className="hover:text-slate-950 transition-colors">Tours</Link>
                      <Link to="/planner" className="hover:text-slate-950 transition-colors">Trip Planner</Link>
                      <Link to="/about" className="hover:text-slate-950 transition-colors">About</Link>
                    </>
                  )}
               </nav>
            </div>
  
            <div className="flex items-center gap-3">
               {user ? (
                 <Link 
                   to={profile?.role === 'admin' || profile?.role === 'staff' ? '/admin' : profile?.role === 'supplier' ? '/supplier' : profile?.role === 'agent' ? '/agent' : profile?.role === 'superadmin' ? '/superadmin' : '/customer/dashboard'} 
                   className="px-4 py-2 bg-slate-900 text-white rounded-lg text-xs font-semibold hover:bg-slate-800 transition-colors"
                 >
                   Account
                 </Link>
               ) : (
                 <>
                   <Link to="/login" className="hidden sm:block text-sm font-medium text-slate-600 hover:text-slate-950 px-3 py-2">Sign in</Link>
                   <Link to="/signup" className="px-4 py-2 bg-primary text-white rounded-lg text-xs font-semibold hover:opacity-95 transition-opacity">Create account</Link>
                 </>
               )}
            </div>
          </div>
        );

      case 'centered-logo':
        return (
          <div className={cn(headerClass, "h-20 md:h-24 border-b border-slate-100 bg-white")}>
             <nav className="hidden lg:flex items-center gap-7 text-sm font-medium text-slate-600">
                <Link to="/tours" className="hover:text-slate-950 transition-colors">All Tours</Link>
                <Link to="/planner" className="hover:text-slate-950 transition-colors">Trip Planner</Link>
             </nav>

             <Link to="/" className="flex items-center justify-center group">
                {logoURL ? (
                  <img src={getSafeImageUrl(logoURL)} alt={siteName} className="h-9 md:h-11 w-auto object-contain" referrerPolicy="no-referrer" />
                ) : (
                  <span className="text-xl md:text-2xl font-semibold text-slate-950 tracking-tight">{siteName}</span>
                )}
             </Link>

             <div className="flex items-center gap-4">
                <CurrencySwitcher variant="minimal" />
                {renderActionArea()}
             </div>
          </div>
        );

      case 'floating-dock':
        return (
          <div className="container mx-auto px-4 py-3 fixed top-2 left-0 right-0 z-50 pointer-events-none">
             <div className="max-w-5xl mx-auto bg-white/92 backdrop-blur-xl border border-slate-200/80 rounded-2xl px-5 py-2.5 shadow-sm flex items-center justify-between pointer-events-auto">
                <Link to="/" className="flex items-center gap-2 group">
                   {logoURL ? (
                     <img src={getSafeImageUrl(logoURL)} alt={siteName} className="h-8 md:h-9 w-auto object-contain" referrerPolicy="no-referrer" />
                   ) : (
                     <span className="font-semibold text-base text-slate-950 tracking-tight">{siteName}</span>
                   )}
                </Link>

                <nav className="hidden md:flex items-center gap-6 text-sm font-medium text-slate-600">
                   {customLinks ? (
                     customLinks.map((link, idx) => (
                       <Link key={idx} to={link.url} className="hover:text-slate-950 transition-colors">{link.label}</Link>
                     ))
                   ) : (
                     <>
                       <Link to="/tours" className="hover:text-slate-950 transition-colors">Tours</Link>
                       <Link to="/planner" className="hover:text-slate-950 transition-colors">Trip Planner</Link>
                       <Link to="/contact" className="hover:text-slate-950 transition-colors">Contact</Link>
                     </>
                   )}
                </nav>

                <div className="flex items-center gap-3">
                   <CurrencySwitcher variant="minimal" />
                   {renderActionArea(false)}
                </div>
             </div>
          </div>
        );

      case 'split-action':
        return (
          <div className={cn(headerClass, "h-20 bg-slate-950 text-white px-6 md:px-10 border-b border-white/10")}>
             <Link to="/" className="flex items-center gap-3 group">
                {logoURL ? (
                  <img src={getSafeImageUrl(logoURL)} alt={siteName} className="h-9 md:h-10 w-auto object-contain" referrerPolicy="no-referrer" />
                ) : (
                  <span className="font-semibold text-lg tracking-tight text-white">{siteName}</span>
                )}
             </Link>

             <nav className="hidden lg:flex items-center gap-8 text-sm font-medium text-slate-300">
                <Link to="/tours" className="hover:text-white transition-colors">Tours</Link>
                <Link to="/planner" className="hover:text-white transition-colors">Trip Planner</Link>
                <Link to="/blog" className="hover:text-white transition-colors">Stories</Link>
             </nav>

             <div className="flex items-center gap-3">
                <Link to="/contact" className="hidden sm:inline-flex px-4 py-2 rounded-lg text-xs font-medium text-slate-200 border border-white/15 hover:bg-white/10 transition-colors">
                   Contact
                </Link>
                <Link to="/tours" className="px-4 py-2 rounded-lg text-xs font-semibold bg-primary text-white hover:opacity-95 transition-opacity">
                   Explore Tours
                </Link>
             </div>
          </div>
        );

      case 'lux-editorial':
        return (
          <div className={cn(headerClass, "h-20 bg-[#FAF8F5] border-b border-stone-200/80 px-6 lg:px-10")}>
             <Link to="/" className="flex items-center group">
                {logoURL ? (
                  <img src={getSafeImageUrl(logoURL)} alt={siteName} className="h-9 md:h-11 w-auto object-contain" referrerPolicy="no-referrer" />
                ) : (
                  <span className="font-serif text-2xl text-stone-900 tracking-tight">{siteName}</span>
                )}
             </Link>

             <nav className="hidden lg:flex items-center gap-9 text-sm font-medium text-stone-600">
                <Link to="/tours" className="hover:text-stone-950 transition-colors">Collections</Link>
                <Link to="/about" className="hover:text-stone-950 transition-colors">Our Philosophy</Link>
                <Link to="/contact" className="hover:text-stone-950 transition-colors">Concierge</Link>
             </nav>

             <div className="flex items-center gap-4">
                <a href={`https://wa.me/${settings?.whatsappNumber?.replace(/\D/g, '')}`} target="_blank" rel="noreferrer" className="hidden sm:inline-flex items-center gap-2 text-xs font-semibold text-stone-900 border border-stone-300 px-3.5 py-2 rounded-lg hover:bg-stone-900 hover:text-white transition-colors">
                   <Phone className="w-3.5 h-3.5" /> Concierge
                </a>
                <CurrencySwitcher variant="minimal" />
             </div>
          </div>
        );

      case 'brutalist-bold':
        return (
          <div className={cn(headerClass, "h-20 bg-white border-b-2 border-slate-950 px-6 lg:px-10")}>
             <Link to="/" className="flex items-center group">
                {logoURL ? (
                  <img src={getSafeImageUrl(logoURL)} alt={siteName} className="h-9 md:h-11 w-auto object-contain" referrerPolicy="no-referrer" />
                ) : (
                  <span className="font-bold text-xl uppercase tracking-tight text-slate-950">{siteName}</span>
                )}
             </Link>

             <nav className="hidden lg:flex items-center gap-8 text-xs font-semibold uppercase tracking-wider text-slate-700">
                <Link to="/tours" className="hover:text-slate-950 transition-colors">Tours</Link>
                <Link to="/planner" className="hover:text-slate-950 transition-colors">Trip Planner</Link>
                <Link to="/contact" className="hover:text-slate-950 transition-colors">Contact</Link>
             </nav>

             <div className="flex items-center gap-4">
                <Link to="/tours" className="px-5 py-2.5 bg-slate-950 text-white font-semibold text-xs uppercase tracking-wider rounded-md hover:bg-slate-800 transition-colors">
                   Book Tour
                </Link>
             </div>
          </div>
        );

      default:
        return (
          <div className={cn(headerClass, "h-18 border-b border-slate-100")}>
            <Link to="/" className="flex items-center gap-2.5 group">
              {logoURL ? (
                <img 
                  src={getSafeImageUrl(logoURL)} 
                  alt={siteName} 
                  className="h-9 md:h-10 w-auto object-contain" 
                  loading="eager"
                  width="240"
                  height="80"
                  referrerPolicy="no-referrer"
                />
              ) : (
                <span className="text-xl font-bold text-slate-950 tracking-tight">
                  {siteName || 'Tripbone'}
                </span>
              )}
            </Link>
  
            {/* Desktop Menu */}
            <nav className="hidden md:flex items-center gap-7">
              {customLinks ? (
                customLinks.map((link, idx) => (
                  <Link key={idx} to={link.url} className="text-sm font-medium text-slate-700 hover:text-slate-950 transition-colors">{link.label}</Link>
                ))
              ) : (
                <>
                  <Link to="/" className="text-sm font-medium text-slate-700 hover:text-slate-950 transition-colors">Home</Link>
                  <Link to="/tours" className="text-sm font-medium text-slate-700 hover:text-slate-950 transition-colors">Tours</Link>
                  {settings?.carRentalModule?.enabled !== false && (
                    <Link to="/rentals" className="text-sm font-medium text-slate-700 hover:text-slate-950 transition-colors">Rentals</Link>
                  )}
                  <Link to="/planner" className="text-sm font-medium text-slate-700 hover:text-slate-950 transition-colors">AI Planner</Link>
                  <Link to="/blog" className="text-sm font-medium text-slate-700 hover:text-slate-950 transition-colors">Blog</Link>
                  <Link to="/about" className="text-sm font-medium text-slate-700 hover:text-slate-950 transition-colors">About</Link>
                  <Link to="/contact" className="text-sm font-medium text-slate-700 hover:text-slate-950 transition-colors">Contact</Link>
                </>
              )}
            </nav>
  
            {/* Action Area */}
            {renderActionArea()}
          </div>
        );
    }
  };

  const renderActionArea = (pills = false) => (
    <div className="flex items-center gap-6">
      <div className="relative" ref={searchRef}>
        <button 
          onClick={() => setShowSearch(!showSearch)}
          aria-label="Toggle search bar"
          className={cn(
            "p-2 rounded-full transition-all",
            showSearch ? "bg-primary text-white" : "text-gray-900 hover:bg-gray-50",
            pills && "bg-white border border-gray-200 shadow-sm"
          )}
        >
          <Search className="h-4 w-4" />
        </button>

        <AnimatePresence>
          {showSearch && (
            <motion.div 
              initial={{ opacity: 0, y: 10, scale: 0.95 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 10, scale: 0.95 }}
              className="absolute right-0 mt-3 w-[280px] md:w-[400px] bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-[110] p-4"
            >
              <form onSubmit={handleSearch} className="flex items-center gap-2">
                <div className="flex-1 relative">
                   <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-gray-400" />
                   <input 
                     autoFocus
                     type="text"
                     placeholder="What do you want to do?"
                     value={searchKeyword}
                     onChange={(e) => setSearchKeyword(e.target.value)}
                     className="w-full bg-gray-50 border-none pl-9 pr-4 py-2.5 rounded-xl text-xs font-bold text-gray-900 placeholder:text-gray-300 focus:ring-2 focus:ring-primary/20 outline-none transition-all"
                   />
                </div>
                <button 
                  type="submit"
                  className="bg-primary text-white px-4 py-2.5 rounded-xl font-black text-[10px] uppercase tracking-widest hover:bg-orange-700 transition-all shadow-lg shadow-primary/10"
                >
                  Search
                </button>
              </form>
            </motion.div>
          )}
        </AnimatePresence>
      </div>
      
      {user && (
        <div className="relative" ref={notificationRef}>
          <button 
            onClick={() => setShowNotifications(!showNotifications)}
            aria-label="Toggle notifications"
            className={cn(
              "relative p-2 text-gray-900 hover:bg-gray-50 rounded-full transition-colors",
              pills && "bg-white border border-gray-200 shadow-sm"
            )}
          >
            <Bell className="h-4 w-4" />
            <span className="absolute top-2 right-2 w-1.5 h-1.5 bg-red-500 rounded-full border border-white"></span>
          </button>

          <AnimatePresence>
            {showNotifications && (
              <motion.div 
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                className="absolute right-0 mt-3 w-80 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-[100]"
              >
                <div className="p-4 border-b border-gray-100 flex items-center justify-between">
                  <h4 className="text-xs font-black text-gray-900 uppercase">Notifications</h4>
                  {notifications.length > 0 && (
                    <span className="text-[10px] font-black text-primary bg-orange-50 px-2 py-0.5 rounded-full">
                      {notifications.length} New
                    </span>
                  )}
                </div>
                <div className="max-h-[320px] overflow-y-auto">
                  {notifications.length === 0 ? (
                    <div className="p-10 text-center">
                      <Bell className="h-8 w-8 text-gray-100 mx-auto mb-2" />
                      <p className="text-[10px] font-bold text-gray-300 uppercase tracking-widest">No new notifications</p>
                    </div>
                  ) : (
                    notifications.map((notif) => (
                      <div 
                        key={notif.id}
                        className="p-4 hover:bg-gray-50 transition-colors border-b border-gray-50 last:border-0 flex gap-3 cursor-pointer"
                        onClick={() => {
                          if (notif.type === 'booking') navigate('/customer/bookings');
                          setShowNotifications(false);
                        }}
                      >
                        <div className={cn(
                          "h-8 w-8 rounded-full flex items-center justify-center shrink-0",
                          notif.type === 'booking' ? "bg-blue-50 text-blue-500" : "bg-orange-50 text-primary"
                        )}>
                          {notif.type === 'booking' ? <Calendar className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                        </div>
                        <div>
                          <p className="text-xs font-bold text-gray-900 leading-tight">{notif.title}</p>
                          <p className="text-[10px] text-gray-400 mt-1">{notif.message}</p>
                          <p className="text-[9px] text-gray-300 font-bold uppercase mt-2">
                            {notif.time?.seconds ? new Date(notif.time.seconds * 1000).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Just now'}
                          </p>
                        </div>
                      </div>
                    ))
                  )}
                </div>
                <Link to="/customer/dashboard" onClick={() => setShowNotifications(false)} className="block p-3 text-center text-[10px] font-black text-gray-400 hover:text-gray-900 bg-gray-50/50 transition-colors uppercase tracking-widest">
                  View all activities
                </Link>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      )}

      {(profile?.role === 'admin' || profile?.role === 'staff' || profile?.role === 'superadmin' || profile?.role === 'supplier' || profile?.role === 'agent') && (
        <Link 
          to={profile.role === 'supplier' ? '/supplier' : profile.role === 'agent' ? '/agent' : profile.role === 'superadmin' ? '/superadmin' : '/admin'} 
          className={cn("p-2 text-gray-900 hover:text-primary transition-colors", pills && "bg-white border border-gray-200 shadow-sm rounded-full")}
          title={profile.role === 'staff' ? 'Staff Operations Console' : 'Management Portal'}
        >
          <Shield className="h-4 w-4 text-primary" />
        </Link>
      )}

      {user ? (
        <div className="relative" ref={userMenuRef}>
          <button 
            onClick={() => setShowUserMenu(!showUserMenu)}
            className={cn("flex items-center gap-2 group/user focus:outline-none", pills && "bg-white border border-gray-200 shadow-sm rounded-full p-1.5 px-3")}
          >
            <div className="text-right hidden lg:block mr-1">
              <p className="text-xs font-black text-gray-900 leading-none mb-1 group-hover/user:text-primary transition-colors tracking-tight">
                {profile?.displayName?.split(' ')[0] || user?.displayName?.split(' ')[0] || 'User'}
              </p>
              <p className="text-[9px] text-gray-400 font-bold leading-none tracking-widest uppercase">
                {profile?.role || 'Customer'}
              </p>
            </div>
            <div className="relative">
              <img src={profile?.photoURL || user?.photoURL || `https://ui-avatars.com/api/?name=${profile?.displayName || user?.email}&background=0D9488&color=fff`} alt={user?.displayName} className="h-8 w-8 rounded-full border border-gray-100 object-cover" width="32" height="32" />
              <div className="absolute -bottom-1 -right-1 bg-white rounded-full p-0.5 border border-gray-100 hidden md:block">
                <ChevronDown className={cn("h-2.5 w-2.5 text-gray-400 transition-transform", showUserMenu && "rotate-180")} />
              </div>
            </div>
          </button>

          <AnimatePresence>
            {showUserMenu && (
              <motion.div 
                initial={{ opacity: 0, y: 10, scale: 0.95 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                exit={{ opacity: 0, y: 10, scale: 0.95 }}
                className="absolute right-0 mt-3 w-56 bg-white rounded-2xl shadow-xl border border-gray-100 overflow-hidden z-[120]"
              >
                <div className="p-4 border-b border-gray-50 bg-gray-50/50">
                  <p className="text-xs font-black text-gray-900 truncate">{profile?.displayName || user?.displayName || 'User'}</p>
                  <p className="text-[10px] text-gray-500 truncate mt-0.5 font-medium">{user?.email}</p>
                  {profile?.role && profile.role !== 'customer' && (
                    <span className="inline-block mt-1.5 px-2 py-0.5 bg-primary/10 text-primary text-[9px] font-black uppercase rounded-full tracking-wider">
                      {profile.role}
                    </span>
                  )}
                </div>
                
                <div className="p-2">
                  {(profile?.role === 'admin' || profile?.role === 'staff' || profile?.role === 'superadmin' || profile?.role === 'supplier' || profile?.role === 'agent') && (
                    <Link 
                      to={profile.role === 'supplier' ? '/supplier' : profile.role === 'agent' ? '/agent' : profile.role === 'superadmin' ? '/superadmin' : '/admin'} 
                      onClick={() => setShowUserMenu(false)}
                      className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold text-white bg-primary hover:bg-orange-600 transition-all mb-1 shadow-sm"
                    >
                      <Shield className="h-4 w-4" />
                      {profile.role === 'staff' ? 'Staff Operations Console' : profile.role === 'admin' ? 'Admin Panel' : 'Management Portal'}
                    </Link>
                  )}
                  <Link 
                    to="/customer/dashboard" 
                    onClick={() => setShowUserMenu(false)}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold text-gray-600 hover:bg-orange-50 hover:text-primary transition-all"
                  >
                    <Shield className="h-4 w-4" />
                    Customer Dashboard
                  </Link>
                  <Link 
                    to="/customer/profile" 
                    state={{ tab: 'personal' }}
                    onClick={() => setShowUserMenu(false)}
                    className="flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-bold text-gray-600 hover:bg-orange-50 hover:text-primary transition-all"
                  >
                    <UserCircle className="h-4 w-4" />
                    Profile
                  </Link>
                  <button 
                    onClick={() => {
                      setShowUserMenu(false);
                      handleLogout();
                    }}
                    className="w-full flex items-center gap-3 px-3 py-2.5 rounded-xl text-xs font-black text-red-500 hover:bg-red-50 transition-all text-left uppercase tracking-widest"
                  >
                    <LogOut className="h-4 w-4" />
                    Log Out
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>
      ) : (
        <Link to="/login" className="flex items-center gap-3 group/user">
          <div className="text-right hidden lg:block">
            <p className="text-xs font-black text-gray-900 leading-none mb-1 group-hover/user:text-primary transition-colors tracking-tight">Guest User</p>
            <p className="text-[9px] text-gray-400 font-bold leading-none tracking-widest">Sign In</p>
          </div>
          <div className="h-8 w-8 rounded-full border border-gray-100 bg-gray-50 flex items-center justify-center text-gray-400 group-hover/user:text-primary transition-colors">
            <User className="h-4 w-4" />
          </div>
        </Link>
      )}
    </div>
  );

  return (
    <header className={cn(
      "fixed top-0 z-50 w-full transition-all",
      (isCheckout || hideMobileHeaderOnHome) ? "hidden md:block shadow-none" : "shadow-sm md:shadow-none",
      (topNavStyle === 'default' || !topNavStyle) ? "bg-white" : "bg-transparent"
    )}>
      {/* Top Dark Announcement / Header Navigation Bar */}
      <TopAnnouncementBar />

      {/* Conditionally Render Top Nav */}
      {renderTopNav()}

      {/* Conditionally Render Main Nav */}
      <div className={cn(
         "w-full transition-all",
         (mainNavStyle === 'default' || !mainNavStyle) ? "bg-white" : "bg-transparent"
      )}>
        {renderMainNav()}
      </div>

      {/* Mobile-Only Specialized Header (Tour) */}
      {(isTourDetail && !isCheckout) && (
        <div className="md:hidden flex flex-col bg-white px-4 py-3 border-b border-gray-100">
          <div className="flex items-center justify-between">
            <button 
              onClick={() => navigate(-1)}
              className="p-2 -ml-2 text-gray-600 active:bg-gray-100 rounded-full transition-colors"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <h1 className="text-base font-bold text-gray-900 tracking-tight text-center flex-1 mx-2">
              {location.pathname.startsWith('/tour/') ? 'Tour Details' : (siteName || 'Tripbone')}
            </h1>
            <button className="p-2 -mr-2 text-gray-600 active:bg-gray-100 rounded-full transition-colors">
              <MoreHorizontal className="h-5 w-5" />
            </button>
          </div>
        </div>
      )}
    </header>
  );
}
