import React, { useState, useEffect } from 'react';
import { db } from '../../lib/firebase';
import { collection, doc, setDoc, updateDoc, deleteDoc, getDocs, query, where, serverTimestamp } from '../../lib/firebase';
import { UserProfile, StaffPermissions, DEFAULT_STAFF_PERMISSIONS } from '../../types';
import { 
  Users, UserPlus, Shield, UserCheck, Truck, Building2, Search, Filter, 
  Edit3, Trash2, CheckCircle2, XCircle, AlertCircle, RefreshCw, Mail, Phone,
  Globe, Percent, Key, Save, X, Eye, BadgeCheck, MoreVertical, Sliders, CheckSquare,
  ShieldCheck, Lock, Unlock, Zap, HelpCircle
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { getActiveTenantId } from '../../lib/firebase';

interface UserManagerProps {
  users?: UserProfile[];
  setUsers?: any;
  currentUserProfile?: UserProfile | null;
  onDeleteUser?: (u: UserProfile) => void;
  setActiveMenu?: (m: any) => void;
  roleFilter?: string;
  allTours?: any[];
  resetForm?: () => void;
  setFormData?: (f: any) => void;
  formData?: any;
  initialOpenCreate?: boolean;
  onHandledOpenCreate?: () => void;
}

export default function UserManager({ users = [], setUsers, currentUserProfile, initialOpenCreate = false, onHandledOpenCreate }: UserManagerProps) {
  const [loading, setLoading] = useState(false);
  const [searchQuery, setSearchQuery] = useState('');
  const [roleFilter, setRoleFilter] = useState<'all' | 'admin' | 'staff' | 'supplier' | 'agent' | 'customer'>('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'pending' | 'suspended'>('all');
  
  // Modal states
  const [isCreateModalOpen, setIsCreateModalOpen] = useState(initialOpenCreate);

  useEffect(() => {
    if (initialOpenCreate) {
      handleOpenCreateModal();
      if (onHandledOpenCreate) onHandledOpenCreate();
    }
  }, [initialOpenCreate]);
  const [editingUser, setEditingUser] = useState<UserProfile | null>(null);
  const [deleteConfirmUser, setDeleteConfirmUser] = useState<UserProfile | null>(null);
  const [actionMessage, setActionMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Dedicated Permissions Matrix Modal
  const [isPermissionsModalOpen, setIsPermissionsModalOpen] = useState(false);
  const [permissionTargetUser, setPermissionTargetUser] = useState<UserProfile | null>(null);
  const [userPermissionsState, setUserPermissionsState] = useState<StaffPermissions>(DEFAULT_STAFF_PERMISSIONS);

  // Form State for Add / Edit
  const [formData, setFormData] = useState({
    displayName: '',
    email: '',
    phoneNumber: '',
    role: 'staff' as 'superadmin' | 'admin' | 'staff' | 'supplier' | 'agent' | 'customer',
    status: 'active' as 'active' | 'pending' | 'suspended',
    permissions: DEFAULT_STAFF_PERMISSIONS as StaffPermissions,
    companyName: '',
    publicEmail: '',
    taxId: '',
    website: '',
    commissionRate: 15, // For suppliers
    discountRate: 10,  // For agents
    bio: '',
    country: 'Indonesia',
    initialPassword: ''
  });

  const activeTenantId = getActiveTenantId();

  useEffect(() => {
    fetchUsers();
  }, [activeTenantId]);

  const fetchUsers = async () => {
    setLoading(true);
    try {
      let q;
      if (activeTenantId) {
        q = query(collection(db, 'users'), where('tenantId', '==', activeTenantId));
      } else {
        q = query(collection(db, 'users'));
      }
      const snap = await getDocs(q);
      const list = snap.docs.map(docSnap => ({
        uid: docSnap.id,
        ...docSnap.data()
      })) as UserProfile[];
      setUsers(list);
    } catch (err) {
      console.error("Error fetching users:", err);
    } finally {
      setLoading(false);
    }
  };

  const showNotification = (type: 'success' | 'error', text: string) => {
    setActionMessage({ type, text });
    setTimeout(() => setActionMessage(null), 4000);
  };

  const handleOpenCreateModal = () => {
    setFormData({
      displayName: '',
      email: '',
      phoneNumber: '',
      role: 'staff',
      status: 'active',
      permissions: { ...DEFAULT_STAFF_PERMISSIONS },
      companyName: '',
      publicEmail: '',
      taxId: '',
      website: '',
      commissionRate: 15,
      discountRate: 10,
      bio: '',
      country: 'Indonesia',
      initialPassword: 'TempPassword123!'
    });
    setEditingUser(null);
    setIsCreateModalOpen(true);
  };

  const handleOpenEditModal = (user: UserProfile) => {
    setEditingUser(user);
    setFormData({
      displayName: user.displayName || '',
      email: user.email || '',
      phoneNumber: user.phoneNumber || '',
      role: user.role || 'staff',
      status: user.status || 'active',
      permissions: { ...DEFAULT_STAFF_PERMISSIONS, ...(user.permissions || {}) },
      companyName: user.companyName || '',
      publicEmail: user.publicEmail || user.email || '',
      taxId: user.taxId || '',
      website: user.website || '',
      commissionRate: user.commissionRate ?? 15,
      discountRate: user.discountRate ?? 10,
      bio: user.bio || '',
      country: user.country || 'Indonesia',
      initialPassword: ''
    });
    setIsCreateModalOpen(true);
  };

  const handleOpenPermissionsModal = (user: UserProfile) => {
    setPermissionTargetUser(user);
    const existing = { ...DEFAULT_STAFF_PERMISSIONS, ...(user.permissions || {}) };
    setUserPermissionsState(existing);
    setIsPermissionsModalOpen(true);
  };

  const handleSavePermissions = async () => {
    if (!permissionTargetUser) return;
    setLoading(true);
    try {
      const userRef = doc(db, 'users', permissionTargetUser.uid);
      await updateDoc(userRef, {
        permissions: userPermissionsState,
        updatedAt: serverTimestamp()
      });

      setUsers((prev: UserProfile[]) => prev.map(u => 
        u.uid === permissionTargetUser.uid 
          ? { ...u, permissions: userPermissionsState }
          : u
      ));

      showNotification('success', `Permissions updated for ${permissionTargetUser.displayName || permissionTargetUser.email}.`);
      setIsPermissionsModalOpen(false);
      setPermissionTargetUser(null);
    } catch (err: any) {
      console.error("Save permissions error:", err);
      showNotification('error', err.message || 'Failed to update user permissions.');
    } finally {
      setLoading(false);
    }
  };

  const applyPermissionPreset = (preset: 'operations' | 'coordinator' | 'support' | 'full') => {
    switch (preset) {
      case 'operations':
        setUserPermissionsState({
          bookings: true,
          canCreateBookings: true,
          canEditBookings: true,
          canAssignGuides: true,
          canDeleteBookings: false,
          tours: true,
          canEditTours: false,
          carRental: true,
          inquiries: true,
          tickets: true,
          guides: true,
          reviews: true,
          analytics: false,
          coupons: false,
          marketing: false,
          websiteBuilder: false,
          finance: false,
          settings: false,
          userManagement: false
        });
        break;
      case 'coordinator':
        setUserPermissionsState({
          bookings: true,
          canCreateBookings: true,
          canEditBookings: true,
          canAssignGuides: true,
          canDeleteBookings: false,
          tours: true,
          canEditTours: true,
          carRental: true,
          inquiries: false,
          tickets: false,
          guides: true,
          reviews: true,
          analytics: false,
          coupons: false,
          marketing: false,
          websiteBuilder: false,
          finance: false,
          settings: false,
          userManagement: false
        });
        break;
      case 'support':
        setUserPermissionsState({
          bookings: true,
          canCreateBookings: false,
          canEditBookings: false,
          canAssignGuides: false,
          canDeleteBookings: false,
          tours: true,
          canEditTours: false,
          carRental: false,
          inquiries: true,
          tickets: true,
          guides: false,
          reviews: true,
          analytics: false,
          coupons: false,
          marketing: false,
          websiteBuilder: false,
          finance: false,
          settings: false,
          userManagement: false
        });
        break;
      case 'full':
        setUserPermissionsState({
          bookings: true,
          canCreateBookings: true,
          canEditBookings: true,
          canAssignGuides: true,
          canDeleteBookings: true,
          tours: true,
          canEditTours: true,
          carRental: true,
          inquiries: true,
          tickets: true,
          guides: true,
          reviews: true,
          analytics: true,
          coupons: true,
          marketing: true,
          websiteBuilder: true,
          finance: true,
          settings: false,
          userManagement: false
        });
        break;
    }
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.displayName || !formData.email) {
      showNotification('error', 'Name and Email are required fields.');
      return;
    }

    setLoading(true);
    try {
      if (editingUser) {
        // Update existing user document
        const userRef = doc(db, 'users', editingUser.uid);
        const updates: Partial<UserProfile> & { updatedAt: any } = {
          displayName: formData.displayName,
          email: formData.email,
          phoneNumber: formData.phoneNumber,
          role: formData.role,
          status: formData.status,
          ...(formData.role === 'staff' && { permissions: formData.permissions }),
          companyName: formData.companyName,
          publicEmail: formData.publicEmail,
          taxId: formData.taxId,
          website: formData.website,
          commissionRate: Number(formData.commissionRate),
          discountRate: Number(formData.discountRate),
          bio: formData.bio,
          country: formData.country,
          updatedAt: serverTimestamp()
        };

        await updateDoc(userRef, updates);

        setUsers((prev: UserProfile[]) => prev.map(u => u.uid === editingUser.uid ? { ...u, ...updates } : u));
        showNotification('success', `User ${formData.displayName} updated successfully.`);
      } else {
        // Check if a user with this email already exists in Firestore (e.g. signed up previously as customer)
        const emailLower = formData.email.trim().toLowerCase();
        let targetUid = 'usr_' + Date.now() + '_' + Math.random().toString(36).substring(2, 7);
        let existingUserFound = false;

        try {
          const q = query(collection(db, 'users'), where('email', '==', formData.email.trim()));
          const existingSnap = await getDocs(q);
          if (!existingSnap.empty) {
            targetUid = existingSnap.docs[0].id;
            existingUserFound = true;
          }
        } catch (searchErr) {
          console.warn("Could not check existing email before user create:", searchErr);
        }

        const newUser: UserProfile & { tenantId?: string; createdAt?: any; updatedAt: any } = {
          uid: targetUid,
          displayName: formData.displayName,
          email: formData.email.trim(),
          photoURL: `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(formData.displayName)}`,
          phoneNumber: formData.phoneNumber,
          role: formData.role,
          status: formData.status,
          ...(formData.role === 'staff' && { permissions: formData.permissions }),
          companyName: formData.companyName,
          publicEmail: formData.publicEmail,
          taxId: formData.taxId,
          website: formData.website,
          commissionRate: Number(formData.commissionRate),
          discountRate: Number(formData.discountRate),
          bio: formData.bio,
          country: formData.country,
          tenantId: activeTenantId || undefined,
          updatedAt: serverTimestamp(),
          ...(!existingUserFound && { createdAt: serverTimestamp() })
        };

        await setDoc(doc(db, 'users', targetUid), newUser, { merge: true });
        setUsers((prev: UserProfile[]) => {
          const filtered = prev.filter(u => u.uid !== targetUid && u.email?.toLowerCase() !== emailLower);
          return [newUser as UserProfile, ...filtered];
        });
        showNotification('success', `User ${formData.displayName} (${formData.role.toUpperCase()}) saved successfully.`);
      }

      setIsCreateModalOpen(false);
      setEditingUser(null);
    } catch (err: any) {
      console.error("Save user error:", err);
      showNotification('error', err.message || 'Failed to save user record.');
    } finally {
      setLoading(false);
    }
  };

  const handleToggleStatus = async (user: UserProfile) => {
    const nextStatus = user.status === 'active' ? 'suspended' : 'active';
    try {
      await updateDoc(doc(db, 'users', user.uid), { status: nextStatus, updatedAt: serverTimestamp() });
      setUsers(prev => prev.map(u => u.uid === user.uid ? { ...u, status: nextStatus } : u));
      showNotification('success', `${user.displayName}'s status updated to ${nextStatus.toUpperCase()}.`);
    } catch (err: any) {
      showNotification('error', 'Failed to update user status.');
    }
  };

  const handleDeleteUser = async () => {
    if (!deleteConfirmUser) return;
    setLoading(true);
    try {
      await deleteDoc(doc(db, 'users', deleteConfirmUser.uid));
      setUsers(prev => prev.filter(u => u.uid !== deleteConfirmUser.uid));
      showNotification('success', `User ${deleteConfirmUser.displayName} deleted successfully.`);
      setDeleteConfirmUser(null);
    } catch (err: any) {
      showNotification('error', 'Failed to delete user record.');
    } finally {
      setLoading(false);
    }
  };

  // Filter users list
  const filteredUsers = users.filter(u => {
    const matchesRole = roleFilter === 'all' || u.role === roleFilter;
    const matchesStatus = statusFilter === 'all' || u.status === statusFilter;
    const q = searchQuery.toLowerCase();
    const matchesSearch = !q || 
      u.displayName?.toLowerCase().includes(q) ||
      u.email?.toLowerCase().includes(q) ||
      u.companyName?.toLowerCase().includes(q) ||
      u.phoneNumber?.toLowerCase().includes(q);
    return matchesRole && matchesStatus && matchesSearch;
  });

  // Role metrics
  const counts = {
    all: users.length,
    admin: users.filter(u => u.role === 'admin').length,
    staff: users.filter(u => u.role === 'staff').length,
    supplier: users.filter(u => u.role === 'supplier').length,
    agent: users.filter(u => u.role === 'agent').length,
    customer: users.filter(u => u.role === 'customer').length
  };

  const getRoleBadge = (role: string) => {
    switch (role) {
      case 'admin':
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-rose-50 text-rose-700 border border-rose-200/70"><Shield className="w-3 h-3" /> Admin</span>;
      case 'staff':
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200"><UserCheck className="w-3 h-3" /> Staff</span>;
      case 'supplier':
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-amber-50 text-amber-800 border border-amber-200/70"><Truck className="w-3 h-3" /> Supplier</span>;
      case 'agent':
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-emerald-50 text-emerald-800 border border-emerald-200/70"><Building2 className="w-3 h-3" /> Agent</span>;
      default:
        return <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-50 text-slate-600 border border-slate-200/80"><Users className="w-3 h-3" /> Customer</span>;
    }
  };

  return (
    <div className="space-y-6">
      {/* Header Bar */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">User management</h2>
          <p className="text-xs text-slate-500 mt-0.5">
            Manage team members, partners, and customers, and configure role permissions and commission rates.
          </p>
        </div>
        <div className="flex items-center gap-2.5">
          <button
            onClick={fetchUsers}
            aria-label="Refresh users"
            className="h-9 w-9 bg-white text-slate-600 hover:text-slate-900 hover:bg-slate-50 rounded-lg transition-colors border border-slate-200 flex items-center justify-center cursor-pointer"
            title="Refresh users"
          >
            <RefreshCw className={cn("w-4 h-4", loading && "animate-spin")} />
          </button>
          <button
            onClick={handleOpenCreateModal}
            className="inline-flex items-center gap-2 h-9 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium text-xs transition-colors cursor-pointer"
          >
            <UserPlus className="w-3.5 h-3.5" /> Add user
          </button>
        </div>
      </div>

      {/* Action Message Alert */}
      {actionMessage && (
        <div className={cn(
          "px-4 py-3 rounded-xl border text-xs font-medium flex items-center gap-2.5",
          actionMessage.type === 'success' ? "bg-emerald-50 text-emerald-800 border-emerald-200" : "bg-rose-50 text-rose-800 border-rose-200"
        )}>
          {actionMessage.type === 'success' ? <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" /> : <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />}
          <span>{actionMessage.text}</span>
        </div>
      )}

      {/* Role Counter Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden divide-y sm:divide-y-0 divide-x divide-slate-200/80">
        {[
          { key: 'all', label: 'All users', count: counts.all, icon: Users },
          { key: 'admin', label: 'Admins', count: counts.admin, icon: Shield },
          { key: 'staff', label: 'Staff', count: counts.staff, icon: UserCheck },
          { key: 'supplier', label: 'Suppliers', count: counts.supplier, icon: Truck },
          { key: 'agent', label: 'Agents', count: counts.agent, icon: Building2 },
          { key: 'customer', label: 'Customers', count: counts.customer, icon: Users },
        ].map((item) => {
          const IconComp = item.icon;
          const isSelected = roleFilter === item.key;
          return (
            <button
              key={item.key}
              onClick={() => setRoleFilter(item.key as any)}
              className={cn(
                "p-4 text-left transition-colors flex flex-col justify-between cursor-pointer",
                isSelected ? "bg-slate-900 text-white" : "bg-white hover:bg-slate-50 text-slate-900"
              )}
            >
              <div className="flex items-center justify-between w-full">
                <span className={cn("text-[11px] font-medium", isSelected ? "text-slate-300" : "text-slate-500")}>{item.label}</span>
                <IconComp className={cn("w-3.5 h-3.5", isSelected ? "text-slate-400" : "text-slate-400")} />
              </div>
              <p className="text-xl font-semibold mt-1.5 tabular-nums">{item.count}</p>
            </button>
          );
        })}
      </div>

      {/* Search and Filters Bar */}
      <div className="bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row items-center justify-between gap-3">
        <div className="relative w-full md:w-96">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by name, email, company, or phone..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="w-full h-9 pl-9 pr-8 text-xs bg-white border border-slate-200 rounded-lg focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 outline-none transition-all"
          />
          {searchQuery && (
            <button
              onClick={() => setSearchQuery('')}
              aria-label="Clear search"
              className="absolute right-2.5 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>

        <div className="flex items-center gap-2 w-full md:w-auto justify-end">
          <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-lg border border-slate-200/80">
            {(['all', 'active', 'pending', 'suspended'] as const).map(s => (
              <button
                key={s}
                onClick={() => setStatusFilter(s)}
                className={cn(
                  "px-2.5 py-1 text-xs font-medium capitalize rounded-md transition-colors cursor-pointer",
                  statusFilter === s ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600 hover:text-slate-900"
                )}
              >
                {s}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* User Table */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80 text-[11px] font-medium text-slate-500">
                <th className="py-3 px-5">User profile</th>
                <th className="py-3 px-4">Role</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Role details</th>
                <th className="py-3 px-4">Contact</th>
                <th className="py-3 px-5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-xs">
              {filteredUsers.length === 0 ? (
                <tr>
                  <td colSpan={6} className="text-center py-14 text-slate-400">
                    <Users className="w-8 h-8 mx-auto mb-2 opacity-40" />
                    <p className="text-sm font-medium text-slate-700">No users match your criteria</p>
                    <p className="text-xs text-slate-500 mt-0.5">Try clearing filters or search terms.</p>
                  </td>
                </tr>
              ) : (
                filteredUsers.map((user) => (
                  <tr key={user.uid} className="hover:bg-slate-50/60 transition-colors">
                    {/* User Identity */}
                    <td className="py-3.5 px-5">
                      <div className="flex items-center gap-3">
                        <img
                          src={user.photoURL || `https://api.dicebear.com/7.x/avataaars/svg?seed=${encodeURIComponent(user.displayName || user.email)}`}
                          alt={user.displayName}
                          className="w-9 h-9 rounded-full border border-slate-200 object-cover bg-slate-100 shrink-0"
                          referrerPolicy="no-referrer"
                        />
                        <div className="min-w-0">
                          <p className="font-medium text-slate-900 truncate flex items-center gap-1.5">
                            {user.displayName || 'Unnamed user'}
                            {currentUserProfile?.uid === user.uid && (
                              <span className="text-[10px] bg-slate-100 text-slate-700 border border-slate-200 px-1.5 py-0.5 rounded font-medium">You</span>
                            )}
                          </p>
                          <p className="text-[11px] text-slate-500 truncate">{user.email}</p>
                        </div>
                      </div>
                    </td>

                    {/* Role */}
                    <td className="py-3.5 px-4">
                      {getRoleBadge(user.role)}
                    </td>

                    {/* Status */}
                    <td className="py-3.5 px-4">
                      <button
                        onClick={() => handleToggleStatus(user)}
                        title="Click to toggle status"
                        className={cn(
                          "inline-flex items-center gap-1 px-2 py-0.5 rounded-md text-[11px] font-medium capitalize cursor-pointer transition-colors border",
                          user.status === 'active' ? "bg-emerald-50 text-emerald-700 border-emerald-200/70" :
                          user.status === 'pending' ? "bg-amber-50 text-amber-700 border-amber-200/70" :
                          "bg-rose-50 text-rose-700 border-rose-200/70"
                        )}
                      >
                        {user.status === 'active' ? <CheckCircle2 className="w-3 h-3 text-emerald-600" /> : <XCircle className="w-3 h-3 text-rose-600" />}
                        {user.status || 'active'}
                      </button>
                    </td>

                    {/* Role Specific details */}
                    <td className="py-3.5 px-4 text-slate-600">
                      {user.role === 'supplier' && (
                        <div className="space-y-0.5">
                          <p className="font-medium text-slate-900 text-xs">{user.companyName || 'No company set'}</p>
                          <p className="text-[11px] text-amber-700 font-medium flex items-center gap-1 tabular-nums">
                            <Percent className="w-3 h-3" /> Commission: {user.commissionRate ?? 15}%
                          </p>
                        </div>
                      )}
                      {user.role === 'agent' && (
                        <div className="space-y-0.5">
                          <p className="font-medium text-slate-900 text-xs">{user.companyName || 'Agency account'}</p>
                          <p className="text-[11px] text-emerald-700 font-medium flex items-center gap-1 tabular-nums">
                            <Percent className="w-3 h-3" /> Discount rate: {user.discountRate ?? 10}%
                          </p>
                        </div>
                      )}
                      {user.role === 'staff' && (
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="text-[11px] font-medium text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md">
                              Operations staff
                            </span>
                            <button
                              type="button"
                              onClick={() => handleOpenPermissionsModal(user)}
                              className="text-[11px] font-medium text-slate-600 hover:text-slate-900 hover:underline flex items-center gap-1 cursor-pointer"
                            >
                              <Sliders className="w-3 h-3" />
                              Permissions
                            </button>
                          </div>
                          <p className="text-[11px] text-slate-500">
                            {[
                              user.permissions?.bookings !== false && 'Bookings',
                              user.permissions?.tours !== false && 'Tours',
                              user.permissions?.carRental !== false && 'Cars',
                              user.permissions?.inquiries !== false && 'Inquiries',
                              user.permissions?.tickets !== false && 'Tickets',
                              user.permissions?.guides !== false && 'Guides'
                            ].filter(Boolean).slice(0, 4).join(', ')}
                          </p>
                        </div>
                      )}
                      {user.role === 'admin' && (
                        <span className="text-[11px] font-medium text-rose-700 bg-rose-50 px-2 py-0.5 rounded-md">Full admin privileges</span>
                      )}
                      {user.role === 'customer' && (
                        <span className="text-[11px] text-slate-500">Customer account</span>
                      )}
                    </td>

                    {/* Contact info */}
                    <td className="py-3.5 px-4 text-xs text-slate-600">
                      <div>{user.phoneNumber || 'No phone'}</div>
                      <div className="text-slate-400 text-[11px]">{user.country || 'Indonesia'}</div>
                    </td>

                    {/* Actions */}
                    <td className="py-3.5 px-5 text-right">
                      <div className="flex items-center justify-end gap-1">
                        <button
                          type="button"
                          aria-label="Configure user permissions"
                          onClick={() => handleOpenPermissionsModal(user)}
                          className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                          title="Configure permissions"
                        >
                          <ShieldCheck className="w-4 h-4" />
                        </button>
                        <button
                          type="button"
                          aria-label="Edit user"
                          onClick={() => handleOpenEditModal(user)}
                          className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-lg transition-colors cursor-pointer"
                          title="Edit user"
                        >
                          <Edit3 className="w-4 h-4" />
                        </button>
                        {currentUserProfile?.uid !== user.uid && (
                          <button
                            type="button"
                            aria-label="Delete user"
                            onClick={() => setDeleteConfirmUser(user)}
                            className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                            title="Delete user"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create / Edit User Modal */}
      {isCreateModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl border border-slate-200 max-w-2xl w-full p-6 space-y-5 shadow-xl relative my-8">
            <button
              aria-label="Close modal"
              onClick={() => setIsCreateModalOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="pr-8">
              <h3 className="text-base font-semibold text-slate-900">
                {editingUser ? `Edit user: ${editingUser.displayName}` : 'Add system user'}
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">Assign role permissions and business settings.</p>
            </div>

            <form onSubmit={handleSaveUser} className="space-y-4">
              {/* Basic Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700">Full name *</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. Wayan Sutrisna"
                    value={formData.displayName}
                    onChange={(e) => setFormData({ ...formData, displayName: e.target.value })}
                    className="w-full h-9 px-3 text-xs bg-white border border-slate-200 rounded-lg focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700">Email address *</label>
                  <input
                    type="email"
                    required
                    placeholder="e.g. wayan@balitours.com"
                    value={formData.email}
                    onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                    className="w-full h-9 px-3 text-xs bg-white border border-slate-200 rounded-lg focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 outline-none"
                  />
                </div>
              </div>

              {/* Role & Status Pickers */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700">User role *</label>
                  <select
                    value={formData.role}
                    onChange={(e) => setFormData({ ...formData, role: e.target.value as any })}
                    className="w-full h-9 px-3 text-xs bg-white border border-slate-200 rounded-lg focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 outline-none"
                  >
                    <option value="admin">Administrator (Full control)</option>
                    <option value="staff">Staff (Booking & customer ops)</option>
                    <option value="supplier">Supplier (Product owner / provider)</option>
                    <option value="agent">Agent (Travel partner / B2B)</option>
                    <option value="customer">Customer (Standard user)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700">Account status *</label>
                  <select
                    value={formData.status}
                    onChange={(e) => setFormData({ ...formData, status: e.target.value as any })}
                    className="w-full h-9 px-3 text-xs bg-white border border-slate-200 rounded-lg focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 outline-none"
                  >
                    <option value="active">Active (Can log in)</option>
                    <option value="pending">Pending approval</option>
                    <option value="suspended">Suspended (Blocked)</option>
                  </select>
                </div>
              </div>

              {/* Role Specific Fields */}
              {formData.role === 'staff' && (
                <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-xl space-y-3">
                  <div>
                    <h4 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                      <ShieldCheck className="w-4 h-4 text-slate-600" /> Staff module permissions
                    </h4>
                    <p className="text-[11px] text-slate-500 mt-0.5">
                      Choose which modules and operational tasks this staff member can access.
                    </p>
                  </div>

                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                    {[
                      { key: 'bookings', label: 'View bookings' },
                      { key: 'canEditBookings', label: 'Edit bookings' },
                      { key: 'canAssignGuides', label: 'Assign guides & drivers' },
                      { key: 'tours', label: 'View tours & prices' },
                      { key: 'carRental', label: 'Car rental bookings' },
                      { key: 'inquiries', label: 'Customer inquiries' },
                      { key: 'tickets', label: 'Support tickets' },
                      { key: 'guides', label: 'Guide roster' },
                      { key: 'reviews', label: 'Customer reviews' },
                      { key: 'canEditTours', label: 'Edit tour details' },
                      { key: 'analytics', label: 'Analytics reports' },
                      { key: 'settings', label: 'System settings' },
                    ].map(({ key, label }) => {
                      const isChecked = (formData.permissions as any)?.[key] ?? false;
                      return (
                        <label
                          key={key}
                          className={cn(
                            "flex items-center gap-2 p-2.5 rounded-lg border text-xs font-medium cursor-pointer transition-colors",
                            isChecked 
                              ? "bg-white border-slate-300 text-slate-900" 
                              : "bg-slate-50/70 border-slate-200/80 text-slate-500"
                          )}
                        >
                          <input
                            type="checkbox"
                            checked={isChecked}
                            onChange={(e) => {
                              setFormData({
                                ...formData,
                                permissions: {
                                  ...formData.permissions,
                                  [key]: e.target.checked
                                }
                              });
                            }}
                            className="rounded border-slate-300 text-slate-900 focus:ring-slate-900 w-3.5 h-3.5"
                          />
                          <span className="text-[11px] leading-tight select-none">{label}</span>
                        </label>
                      );
                    })}
                  </div>
                </div>
              )}

              {formData.role === 'supplier' && (
                <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-xl space-y-3">
                  <h4 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                    <Truck className="w-4 h-4 text-slate-600" /> Supplier settings
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-700">Company / operator name</label>
                      <input
                        type="text"
                        placeholder="e.g. Bali Rafting Adventure PT"
                        value={formData.companyName}
                        onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                        className="w-full h-9 px-3 text-xs bg-white border border-slate-200 rounded-lg outline-none focus:border-slate-400"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-700">Platform commission rate (%)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        placeholder="15"
                        value={formData.commissionRate}
                        onChange={(e) => setFormData({ ...formData, commissionRate: Number(e.target.value) })}
                        className="w-full h-9 px-3 text-xs tabular-nums bg-white border border-slate-200 rounded-lg outline-none focus:border-slate-400"
                      />
                    </div>
                  </div>
                </div>
              )}

              {formData.role === 'agent' && (
                <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-xl space-y-3">
                  <h4 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                    <Building2 className="w-4 h-4 text-slate-600" /> Agent B2B settings
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-700">Agency / partner name</label>
                      <input
                        type="text"
                        placeholder="e.g. Global Travel Hub Ltd"
                        value={formData.companyName}
                        onChange={(e) => setFormData({ ...formData, companyName: e.target.value })}
                        className="w-full h-9 px-3 text-xs bg-white border border-slate-200 rounded-lg outline-none focus:border-slate-400"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-700">Agent discount rate (%)</label>
                      <input
                        type="number"
                        min="0"
                        max="100"
                        placeholder="10"
                        value={formData.discountRate}
                        onChange={(e) => setFormData({ ...formData, discountRate: Number(e.target.value) })}
                        className="w-full h-9 px-3 text-xs tabular-nums bg-white border border-slate-200 rounded-lg outline-none focus:border-slate-400"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* Additional Contact Details */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700">Phone / WhatsApp number</label>
                  <input
                    type="text"
                    placeholder="+62 812 3456 7890"
                    value={formData.phoneNumber}
                    onChange={(e) => setFormData({ ...formData, phoneNumber: e.target.value })}
                    className="w-full h-9 px-3 text-xs bg-white border border-slate-200 rounded-lg focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 outline-none"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700">Country</label>
                  <input
                    type="text"
                    placeholder="Indonesia"
                    value={formData.country}
                    onChange={(e) => setFormData({ ...formData, country: e.target.value })}
                    className="w-full h-9 px-3 text-xs bg-white border border-slate-200 rounded-lg focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 outline-none"
                  />
                </div>
              </div>

              {/* Actions */}
              <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-200/80">
                <button
                  type="button"
                  onClick={() => setIsCreateModalOpen(false)}
                  className="h-9 px-4 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={loading}
                  className="inline-flex items-center gap-1.5 h-9 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium text-xs transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <Save className="w-3.5 h-3.5" />
                  {editingUser ? 'Update user' : 'Create user'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Dedicated Granular Permissions Adjustment Modal */}
      {isPermissionsModalOpen && permissionTargetUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl border border-slate-200 max-w-3xl w-full p-6 space-y-5 shadow-xl relative my-8 max-h-[90vh] overflow-y-auto">
            <button
              aria-label="Close permissions modal"
              onClick={() => setIsPermissionsModalOpen(false)}
              className="absolute top-5 right-5 text-slate-400 hover:text-slate-700 p-1.5 rounded-lg hover:bg-slate-100 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-start gap-3 pr-8">
              <div className="h-10 w-10 bg-slate-100 text-slate-700 rounded-lg flex items-center justify-center shrink-0">
                <ShieldCheck className="w-5 h-5" />
              </div>
              <div>
                <h3 className="text-base font-semibold text-slate-900">
                  User permissions & access control
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Adjust allowed modules for <strong>{permissionTargetUser.displayName || permissionTargetUser.email}</strong> ({permissionTargetUser.role}).
                </p>
              </div>
            </div>

            {/* Quick Presets */}
            <div className="space-y-2">
              <span className="text-xs font-medium text-slate-700 block">
                Quick role presets
              </span>
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                <button
                  type="button"
                  onClick={() => applyPermissionPreset('operations')}
                  className="p-2.5 text-left rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <p className="text-xs font-semibold text-slate-900">Staff default</p>
                  <p className="text-[11px] text-slate-500 leading-snug mt-0.5">Bookings, tours, cars, inquiries, support</p>
                </button>

                <button
                  type="button"
                  onClick={() => applyPermissionPreset('coordinator')}
                  className="p-2.5 text-left rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <p className="text-xs font-semibold text-slate-900">Tour coordinator</p>
                  <p className="text-[11px] text-slate-500 leading-snug mt-0.5">Bookings, guides, tour pricing & edits</p>
                </button>

                <button
                  type="button"
                  onClick={() => applyPermissionPreset('support')}
                  className="p-2.5 text-left rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <p className="text-xs font-semibold text-slate-900">Helpdesk / support</p>
                  <p className="text-[11px] text-slate-500 leading-snug mt-0.5">Tickets, inquiries & booking reviews</p>
                </button>

                <button
                  type="button"
                  onClick={() => applyPermissionPreset('full')}
                  className="p-2.5 text-left rounded-lg border border-slate-200 bg-white hover:bg-slate-50 transition-colors cursor-pointer"
                >
                  <p className="text-xs font-semibold text-slate-900">Operations lead</p>
                  <p className="text-[11px] text-slate-500 leading-snug mt-0.5">Full operations without admin settings</p>
                </button>
              </div>
            </div>

            {/* Granular Matrix */}
            <div className="space-y-5">
              <div>
                <h4 className="text-xs font-semibold text-slate-900 mb-2">
                  Operations & bookings
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    { key: 'bookings', label: 'Access bookings dashboard', desc: 'View customer bookings list and itinerary status' },
                    { key: 'canCreateBookings', label: 'Create new bookings', desc: 'Book on behalf of guests or walk-in customers' },
                    { key: 'canEditBookings', label: 'Modify bookings & dates', desc: 'Edit booking details, prices, and dates' },
                    { key: 'canAssignGuides', label: 'Assign guides & drivers', desc: 'Dispatch drivers and guides to reservations' },
                    { key: 'canDeleteBookings', label: 'Cancel / void bookings', desc: 'Cancel reservations and mark void' },
                  ].map(({ key, label, desc }) => {
                    const isChecked = (userPermissionsState as any)[key] ?? false;
                    return (
                      <label
                        key={key}
                        className={cn(
                          "flex items-start gap-2.5 p-3 rounded-lg border transition-colors cursor-pointer",
                          isChecked 
                            ? "bg-white border-slate-300 text-slate-900" 
                            : "bg-slate-50/70 border-slate-200/80 text-slate-500"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => setUserPermissionsState({ ...userPermissionsState, [key]: e.target.checked })}
                          className="mt-0.5 rounded border-slate-300 text-slate-900 focus:ring-slate-900 w-3.5 h-3.5"
                        />
                        <div>
                          <p className="text-xs font-medium text-slate-900">{label}</p>
                          <p className="text-[11px] text-slate-500 leading-snug mt-0.5">{desc}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-900 mb-2">
                  Catalog, support & customer communications
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    { key: 'tours', label: 'Tours & pricing directory', desc: 'Check tour prices, packages, and seasonal rates' },
                    { key: 'canEditTours', label: 'Edit & create tours', desc: 'Add or modify tours and pricing tiers' },
                    { key: 'carRental', label: 'Car rental management', desc: 'View and coordinate vehicle rentals' },
                    { key: 'inquiries', label: 'Customer inquiries & quotes', desc: 'Read, reply to, and quote traveler inquiries' },
                    { key: 'tickets', label: 'Support & dispute tickets', desc: 'Resolve customer help requests and live issues' },
                    { key: 'guides', label: 'Guides & drivers roster', desc: 'View guide contact info and license status' },
                    { key: 'reviews', label: 'Customer reviews moderation', desc: 'View and reply to guest ratings' },
                  ].map(({ key, label, desc }) => {
                    const isChecked = (userPermissionsState as any)[key] ?? false;
                    return (
                      <label
                        key={key}
                        className={cn(
                          "flex items-start gap-2.5 p-3 rounded-lg border transition-colors cursor-pointer",
                          isChecked 
                            ? "bg-white border-slate-300 text-slate-900" 
                            : "bg-slate-50/70 border-slate-200/80 text-slate-500"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => setUserPermissionsState({ ...userPermissionsState, [key]: e.target.checked })}
                          className="mt-0.5 rounded border-slate-300 text-slate-900 focus:ring-slate-900 w-3.5 h-3.5"
                        />
                        <div>
                          <p className="text-xs font-medium text-slate-900">{label}</p>
                          <p className="text-[11px] text-slate-500 leading-snug mt-0.5">{desc}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              <div>
                <h4 className="text-xs font-semibold text-slate-900 mb-2">
                  Administrative & system access
                </h4>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {[
                    { key: 'analytics', label: 'Business analytics & revenue reports', desc: 'Financial turnover, channel performance, and booking stats' },
                    { key: 'coupons', label: 'Promotions & promo codes', desc: 'Create and manage discount codes' },
                    { key: 'marketing', label: 'Marketing campaigns & SEO', desc: 'Email broadcasts, meta tags, and blog publishing' },
                    { key: 'websiteBuilder', label: 'Visual website builder', desc: 'Edit homepage sections, banners, and layout' },
                    { key: 'finance', label: 'Supplier payouts & invoicing', desc: 'Approve vendor payouts and view company bank ledger' },
                    { key: 'settings', label: 'Global platform settings', desc: 'Payment gateways, domain setup, tenant configuration' },
                    { key: 'userManagement', label: 'User & role administration', desc: 'Create users and adjust security permissions' },
                  ].map(({ key, label, desc }) => {
                    const isChecked = (userPermissionsState as any)[key] ?? false;
                    return (
                      <label
                        key={key}
                        className={cn(
                          "flex items-start gap-2.5 p-3 rounded-lg border transition-colors cursor-pointer",
                          isChecked 
                            ? "bg-white border-slate-300 text-slate-900" 
                            : "bg-slate-50/70 border-slate-200/80 text-slate-500"
                        )}
                      >
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={(e) => setUserPermissionsState({ ...userPermissionsState, [key]: e.target.checked })}
                          className="mt-0.5 rounded border-slate-300 text-slate-900 focus:ring-slate-900 w-3.5 h-3.5"
                        />
                        <div>
                          <p className="text-xs font-medium text-slate-900">{label}</p>
                          <p className="text-[11px] text-slate-500 leading-snug mt-0.5">{desc}</p>
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* Actions */}
            <div className="flex items-center justify-end gap-2.5 pt-4 border-t border-slate-200/80">
              <button
                type="button"
                onClick={() => setIsPermissionsModalOpen(false)}
                className="h-9 px-4 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleSavePermissions}
                disabled={loading}
                className="inline-flex items-center gap-1.5 h-9 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium text-xs transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Save className="w-3.5 h-3.5" />
                Save permissions
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation Modal */}
      {deleteConfirmUser && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 space-y-5 shadow-xl relative text-center">
            <div className="w-10 h-10 rounded-full bg-rose-50 text-rose-600 border border-rose-200/70 flex items-center justify-center mx-auto">
              <Trash2 className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-slate-900">Delete user account?</h3>
              <p className="text-xs text-slate-500 mt-1.5 leading-relaxed">
                Are you sure you want to delete <strong>{deleteConfirmUser.displayName}</strong> ({deleteConfirmUser.email})? This action cannot be undone.
              </p>
            </div>
            <div className="flex items-center justify-center gap-2.5 pt-1">
              <button
                onClick={() => setDeleteConfirmUser(null)}
                className="h-9 px-4 text-xs font-medium text-slate-700 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={handleDeleteUser}
                disabled={loading}
                className="h-9 px-4 bg-rose-600 text-white rounded-lg font-medium text-xs hover:bg-rose-700 transition-colors cursor-pointer"
              >
                Confirm delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
