import React, { useState, useEffect, useRef } from 'react';
import { NavLink, Outlet, useNavigate, Link } from 'react-router-dom';
import { 
  LayoutDashboard, 
  Briefcase, 
  Heart, 
  User, 
  LogOut,
  Compass,
  LifeBuoy,
  Shield,
  ArrowRight
} from 'lucide-react';
import { auth, db } from '../../lib/firebase';
import { onAuthStateChanged, signOut } from 'firebase/auth';
import { doc, getDoc, getDocs, query, collection, where, setDoc, deleteDoc, serverTimestamp } from '@/src/lib/firebase';
import { UserProfile } from '../../types';
import { cn } from '../../lib/utils';
import { motion, AnimatePresence } from 'motion/react';
import MobileNav from '../../components/MobileNav';
import { useSettings } from '../../lib/SettingsContext';
import { useAuth } from '../../lib/AuthContext';

import Footer from '../../components/Footer';

export default function DashboardLayout() {
  const { settings } = useSettings();
  const { authMode, user: authContextUser, profile: authContextProfile, loading: authContextLoading, logout } = useAuth();
  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loading, setLoading] = useState(true);
  const [isSidebarOpen, setIsSidebarOpen] = useState(true);
  const [showNotifications, setShowNotifications] = useState(false);
  const notificationRef = useRef<HTMLDivElement>(null);
  const navigate = useNavigate();

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (notificationRef.current && !notificationRef.current.contains(event.target as Node)) {
        setShowNotifications(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    if (authMode === 'mysql') {
      if (authContextLoading) return;
      if (authContextUser && authContextProfile) {
        setUser(authContextUser);
        setProfile(authContextProfile);
      } else {
        navigate('/login', { state: { from: window.location } });
      }
      setLoading(false);
      return;
    }

    const unsubscribe = onAuthStateChanged(auth, async (authUser) => {
      if (authUser) {
        setUser(authUser);
        const docRef = doc(db, 'users', authUser.uid);
        let docSnap = await getDoc(docRef);
        let userProfileData = docSnap.exists() ? (docSnap.data() as UserProfile) : null;

        // Auto-merge staff profile if exists by email
        if ((!userProfileData || userProfileData.role === 'customer') && authUser.email) {
          try {
            const q = query(collection(db, 'users'), where('email', '==', authUser.email));
            const snap = await getDocs(q);
            const staffDoc = snap.docs.find(d => d.id !== authUser.uid && ['admin', 'staff', 'supplier', 'agent', 'superadmin'].includes(d.data()?.role));
            if (staffDoc) {
              const staffData = staffDoc.data();
              const merged = {
                ...staffData,
                uid: authUser.uid,
                email: authUser.email,
                updatedAt: serverTimestamp()
              };
              await setDoc(docRef, merged, { merge: true });
              userProfileData = merged as UserProfile;
              if (staffDoc.id.startsWith('usr_')) {
                try { await deleteDoc(doc(db, 'users', staffDoc.id)); } catch (_) {}
              }
            }
          } catch (e) {
            console.warn("Could not sync staff profile:", e);
          }
        }

        if (userProfileData) {
          setProfile(userProfileData);
        }
      } else {
        navigate('/login', { state: { from: window.location } });
      }
      setLoading(false);
    });
    return unsubscribe;
  }, [navigate, authMode, authContextLoading, authContextUser, authContextProfile]);

  const handleLogout = async () => {
    await logout();
    navigate('/');
  };

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#00A651]"></div>
      </div>
    );
  }

  const isStaffOrAdmin = profile && ['admin', 'staff', 'superadmin', 'supplier', 'agent'].includes(profile.role);
  const staffConsoleUrl = profile?.role === 'supplier' ? '/supplier' : profile?.role === 'agent' ? '/agent' : profile?.role === 'superadmin' ? '/superadmin' : '/admin';

  const menuItems = [
    { label: 'Dashboard', icon: LayoutDashboard, path: '/customer/dashboard' },
    { label: 'My Bookings', icon: Briefcase, path: '/customer/bookings' },
    { label: 'Wishlist', icon: Heart, path: '/customer/wishlist' },
    { label: 'My Plans', icon: Compass, path: '/customer/my-plans' },
    { label: 'Profile', icon: User, path: '/customer/profile' },
    { label: 'Tickets & Support', icon: LifeBuoy, path: '/customer/tickets' },
  ];

  return (
    <div className="min-h-screen bg-gray-50 flex pt-20 lg:pt-[116px]">
      {/* Sidebar */}
      <aside className="hidden lg:flex flex-col w-64 bg-white border-r border-slate-200/80 h-[calc(100vh-116px)] sticky top-[116px]">
        <div className="h-full flex flex-col p-6">
          {isStaffOrAdmin && (
            <div className="mb-5 p-4 bg-slate-950 rounded-2xl text-white border border-slate-800">
              <div className="flex items-center gap-2 mb-1 text-slate-400">
                <Shield className="h-3.5 w-3.5 text-primary" />
                <span className="text-[11px] font-semibold uppercase tracking-wider">{profile?.role} Access</span>
              </div>
              <p className="text-xs font-semibold text-white leading-snug mb-3">Switch to Operations Console</p>
              <Link 
                to={staffConsoleUrl}
                className="inline-flex items-center gap-1.5 px-3 py-2 bg-white text-slate-900 rounded-xl text-xs font-semibold hover:bg-slate-100 transition-colors w-full justify-center"
              >
                <span>Open Console</span>
                <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          )}

          <nav aria-label="Customer dashboard navigation" className="flex-1 space-y-1">
            {menuItems.map((item) => (
              <NavLink
                key={item.path}
                to={item.path}
                className={({ isActive }) => cn(
                  "flex items-center gap-3 px-3.5 py-2.5 rounded-xl text-sm font-medium transition-colors",
                  isActive 
                    ? "bg-primary/10 text-primary font-semibold" 
                    : "text-slate-600 hover:bg-slate-50 hover:text-slate-900"
                )}
              >
                <item.icon className="h-4 w-4 shrink-0" />
                {item.label}
              </NavLink>
            ))}
          </nav>

          <div className="pt-5 border-t border-slate-100">
            <button
              onClick={handleLogout}
              className="flex items-center gap-3 px-3.5 py-2.5 w-full rounded-xl text-sm font-medium text-rose-600 hover:bg-rose-50 transition-colors cursor-pointer"
            >
              <LogOut className="h-4 w-4" />
              Sign out
            </button>
          </div>
        </div>
      </aside>

      {/* Main Content */}
      <div className="flex-1 flex flex-col min-w-0 overflow-hidden">
        {/* Operations Switcher Banner for Mobile */}
        {isStaffOrAdmin && (
          <div className="lg:hidden bg-slate-950 px-4 py-2.5 text-white flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Shield className="h-4 w-4 text-primary shrink-0" />
              <span className="text-xs font-semibold truncate">Operations Team ({profile?.role})</span>
            </div>
            <Link 
              to={staffConsoleUrl}
              className="px-3 py-1 bg-white text-slate-900 rounded-lg text-[11px] font-semibold shrink-0 flex items-center gap-1"
            >
              Console <ArrowRight className="h-3 w-3" />
            </Link>
          </div>
        )}

        {/* Mobile Dashboard Sub-Header & Navigation */}
        <div className="lg:hidden bg-white border-b border-slate-200 flex flex-col w-full z-20">
          {/* User mini badge banner */}
          <div className="flex items-center justify-between px-4 py-3 bg-slate-50/70">
            <div className="flex items-center gap-2.5">
              <div className="w-9 h-9 rounded-xl bg-slate-900 text-white flex items-center justify-center font-bold text-sm">
                {profile?.displayName?.charAt(0) || user?.email?.charAt(0).toUpperCase() || 'U'}
              </div>
              <div className="leading-tight">
                <span className="text-[10px] font-semibold text-slate-400 uppercase tracking-wider block">Member Account</span>
                <span className="text-xs font-bold text-slate-900 truncate max-w-[160px] block">
                  {profile?.displayName?.split(' ')[0] || user?.email?.split('@')[0] || 'Explorer'}
                </span>
              </div>
            </div>
            
            <div className="flex items-center gap-2">
              <span className="bg-slate-100 text-slate-700 border border-slate-200 px-2.5 py-1 rounded-lg text-[11px] font-semibold capitalize">
                {profile?.role || 'Explorer'}
              </span>
              <button
                onClick={handleLogout}
                aria-label="Sign out"
                className="p-1.5 text-slate-400 hover:text-rose-600 rounded-lg transition-colors"
                title="Sign out"
              >
                <LogOut className="h-4 w-4" />
              </button>
            </div>
          </div>

          {/* Sliding Tabs */}
          <div className="flex items-center gap-1.5 overflow-x-auto scrollbar-none px-4 py-2.5 bg-white border-t border-slate-100">
            {menuItems.map((item) => {
              const Icon = item.icon;
              return (
                <NavLink
                  key={item.path}
                  to={item.path}
                  className={({ isActive }) => cn(
                    "flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors shrink-0 border whitespace-nowrap",
                    isActive 
                      ? "bg-primary text-white border-primary font-semibold" 
                      : "bg-slate-50 text-slate-600 border-slate-200/80 hover:bg-slate-100 hover:text-slate-900"
                  )}
                >
                  <Icon className="h-3.5 w-3.5" />
                  <span>{item.label}</span>
                </NavLink>
              );
            })}
          </div>
        </div>

        {/* Content */}
        <main className="flex-1 overflow-y-auto p-4 md:p-8 pb-32 md:pb-8">
          <Outlet context={{ user, profile }} />
          <div className="mt-20">
            <Footer />
          </div>
        </main>

        {/* Mobile Stick Menu */}
        <MobileNav />
      </div>
    </div>
  );
}

