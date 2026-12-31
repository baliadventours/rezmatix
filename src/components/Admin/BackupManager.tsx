import React, { useState, useEffect, FormEvent, ChangeEvent, useMemo, useRef } from "react";
import { motion, AnimatePresence } from "motion/react";
import { 
  db, auth, storage, handleFirestoreError, OperationType, getActiveTenantId 
} from "../../lib/firebase";
import { 
  collection, addDoc, updateDoc, deleteDoc, 
  doc, onSnapshot, serverTimestamp, query, orderBy,
  getDoc, setDoc, getDocs, collectionGroup, where 
} from "@/src/lib/firebase";
import { 
  Tour, TourPackage, PricingTier, AddOn, TransportOption, Coupon, PageContent, 
  ImportantInfoSection, UrgencyPoint, Booking, Review, UserProfile, Guide, 
  BlogPost, CommunicationSettings, SiteSettings, BookingLog, TourLabel, 
  Category, TourType, LocationMeta, Inquiry 
} from "../../types";
import RichTextEditor from "../RichTextEditor";
import { sendBookingEmail } from "../../lib/emailService";
import { sendWhatsAppNotification, getWhatsAppLink, generateBookingMessage, sendCustomWhatsApp } from "../../lib/whatsappService";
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
  Zap, Send, Mail, Search, Hotel, Bed, Home, Building
} from "lucide-react";
import { cn, formatPrice } from "../../lib/utils";
import { uploadImage } from "../../lib/imgbb";


import * as LucideIcons from "lucide-react";
const Icons = LucideIcons;

const COLLECTION_METADATA = [
  { id: 'tours', name: 'Tours', desc: 'Tour products, rates, and configurations', category: 'Pillars', icon: Compass },
  { id: 'bookings', name: 'Bookings', desc: 'Customer reservations, tickets, status', category: 'Pillars', icon: Briefcase },
  { id: 'users', name: 'Users & Roles', desc: 'Administrative and partner profiles', category: 'Pillars', icon: Users },
  { id: 'reviews', name: 'Reviews', desc: 'Customer ratings and feedback logs', category: 'Engagement', icon: Star },
  { id: 'blog', name: 'Blog Posts', desc: 'Editorial articles, SEO content', category: 'Marketing', icon: FileText },
  { id: 'settings', name: 'Platform Settings', desc: 'Branding, integrations, policies', category: 'Configuration', icon: Settings },
  { id: 'coupons', name: 'Coupons', desc: 'Discount vouchers and promotions', category: 'Marketing', icon: Tag },
  { id: 'inquiries', name: 'Inquiries & Leads', desc: 'Contact inquiries and RFQs', category: 'Engagement', icon: MessageSquare },
];

const BackupManager = () => {
  const [isLoading, setIsLoading] = useState(false);
  const [restoreLoading, setRestoreLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Partial backup states
  const [backupMode, setBackupMode] = useState<'full' | 'selective'>('full');
  const [selectedCollections, setSelectedCollections] = useState<string[]>(
    COLLECTION_METADATA.map(c => c.id)
  );
  const [searchQuery, setSearchQuery] = useState('');
  const [activeTab, setActiveTab] = useState<string>('all');

  // Selective Restore states
  const [restoreFile, setRestoreFile] = useState<File | null>(null);
  const [parsedBackup, setParsedBackup] = useState<any | null>(null);
  const [restoreCollections, setRestoreCollections] = useState<string[]>([]);
  const [isDragging, setIsDragging] = useState(false);

  // Toggle collection selection for backup
  const toggleCollection = (id: string) => {
    if (selectedCollections.includes(id)) {
      setSelectedCollections(selectedCollections.filter(c => c !== id));
    } else {
      setSelectedCollections([...selectedCollections, id]);
    }
  };

  const selectAllCollections = () => {
    setSelectedCollections(COLLECTION_METADATA.map(c => c.id));
  };

  const clearAllCollections = () => {
    setSelectedCollections([]);
  };

  // Filter collections for dynamic UI
  const filteredCollections = useMemo(() => {
    return COLLECTION_METADATA.filter(c => {
      const matchesSearch = c.name.toLowerCase().includes(searchQuery.toLowerCase()) || 
                            c.id.toLowerCase().includes(searchQuery.toLowerCase()) ||
                            c.desc.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesTab = activeTab === 'all' || c.category.toLowerCase() === activeTab.toLowerCase();
      return matchesSearch && matchesTab;
    });
  }, [searchQuery, activeTab]);

  const handleBackup = async (format: 'json' | 'csv' = 'json') => {
    setIsLoading(true);
    setError(null);
    setSuccess(null);
    const user = auth.currentUser;
    if (!user) {
      setError('No authenticated user found. Please log in again.');
      setIsLoading(false);
      return;
    }

    if (format === 'json' && backupMode === 'selective' && selectedCollections.length === 0) {
      setError('Please select at least one collection to back up.');
      setIsLoading(false);
      return;
    }
    
    try {
      const token = await user.getIdToken();
      
      // Determine what to backup. CSV specializes in bookings. Partial backup requests specified collections.
      const colParam = format === 'csv' 
        ? 'bookings' 
        : (backupMode === 'full' ? '' : selectedCollections.join(','));

      const response = await fetch(`/api/admin/backup${colParam ? `?collections=${colParam}` : ''}`, {
        headers: {
          'Authorization': `Bearer ${token}`
        }
      });
      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || errorData.details || 'Backup failed');
      }
      const fullData = await response.json();
      
      let finalBlob: Blob;
      let filename: string;

      if (format === 'csv') {
        // For CSV, we'll specialize in Bookings as it's the most requested
        const bookings = fullData.data.bookings || [];
        if (bookings.length === 0) {
          setSuccess(null);
          setError('No bookings found in the database to export to CSV.');
          setIsLoading(false);
          return;
        }

        const headers = [
          'ID', 'Reference', 'Date', 'Tour', 'Customer Name', 'Customer Email', 'Phone', 
          'Status', 'Total Amount', 'Supplier Name', 'Payment Method'
        ];
        
        const rows = bookings.map((b: any) => [
          b.id,
          b.reference || b.id?.substring(0, 8).toUpperCase(),
          b.date,
          `"${(b.tourTitle || 'N/A').replace(/"/g, '""')}"`,
          `"${(b.customerData?.fullName || 'N/A').replace(/"/g, '""')}"`,
          b.customerData?.email || 'N/A',
          `'${b.customerData?.phone || ''}`, // Force string in Excel
          b.status,
          b.totalAmount,
          `"${(b.supplierName || 'System').replace(/"/g, '""')}"`,
          b.paymentMethod || 'manual'
        ]);

        const csvContent = [
          headers.join(','),
          ...rows.map((r: any) => r.join(','))
        ].join('\n');

        finalBlob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
        filename = `bookings-export-${new Date().toISOString().split('T')[0]}.csv`;
      } else {
        finalBlob = new Blob([JSON.stringify(fullData, null, 2)], { type: 'application/json' });
        const prefix = backupMode === 'selective' ? 'partial' : 'full';
        filename = `${prefix}-backup-${new Date().toISOString().split('T')[0]}.json`;
      }

      const url = window.URL.createObjectURL(finalBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      setSuccess(`${format.toUpperCase()} Backup downloaded successfully!`);
    } catch (err: any) {
      setError(err.message || 'Backup failed');
    } finally {
      setIsLoading(false);
    }
  };

  const processSelectedFile = async (file: File) => {
    if (!file.name.endsWith('.json')) {
      setError('Please upload a valid JSON backup file.');
      return;
    }

    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      if (!parsed.data) {
        throw new Error('Invalid backup file format. Missing "data" layer.');
      }

      setRestoreFile(file);
      setParsedBackup(parsed);

      const cols = Object.keys(parsed.data).filter(col => {
        return Array.isArray(parsed.data[col]) && parsed.data[col].length > 0;
      });

      setRestoreCollections(cols); // Select all found collections by default
      setSuccess(`Backup file "${file.name}" parsed successfully! Select collections below to restore.`);
      setError(null);
    } catch (err: any) {
      setError(`Failed to read the backup: ${err.message}`);
      setSuccess(null);
      setRestoreFile(null);
      setParsedBackup(null);
    }
  };

  const handleDragOver = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = () => {
    setIsDragging(false);
  };

  const handleDrop = async (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      await processSelectedFile(file);
    }
  };

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      await processSelectedFile(file);
    }
    e.target.value = '';
  };

  const executeRestore = async () => {
    if (!parsedBackup || !restoreFile) return;

    if (restoreCollections.length === 0) {
      setError('Please select at least one collection to restore.');
      return;
    }

    if (!window.confirm(`WARNING: This will overwrite or merge data in the selected collections (${restoreCollections.join(', ')}). Are you absolutely sure you want to proceed?`)) {
      return;
    }

    setRestoreLoading(true);
    setError(null);
    setSuccess(null);

    try {
      const user = auth.currentUser;
      if (!user) throw new Error('No authenticated user found. Please login again.');
      
      const filteredData: Record<string, any[]> = {};
      for (const col of restoreCollections) {
        if (parsedBackup.data[col]) {
          filteredData[col] = parsedBackup.data[col];
        }
      }

      const token = await user.getIdToken();
      const response = await fetch('/api/admin/restore', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${token}`
        },
        body: JSON.stringify({ data: filteredData })
      });

      const result = await response.json();
      
      if (!response.ok) {
        throw new Error(result.error || 'Restore failed');
      }

      const statsMsg = Object.entries(result.stats || {})
        .map(([col, cnt]) => `${COLLECTION_METADATA.find(c => c.id === col)?.name || col}: ${cnt} items`)
        .join(', ');
      
      setSuccess(`Restore completed successfully! Restored details: ${statsMsg}`);
      setRestoreFile(null);
      setParsedBackup(null);
    } catch (err: any) {
      setError(err.message || 'Restore failed');
    } finally {
      setRestoreLoading(false);
    }
  };

  const toggleRestoreCollection = (id: string) => {
    if (restoreCollections.includes(id)) {
      setRestoreCollections(restoreCollections.filter(c => c !== id));
    } else {
      setRestoreCollections([...restoreCollections, id]);
    }
  };

  const categories = ['all', 'Pillars', 'Settings', 'Finance', 'Content', 'Quality'];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">System Backup & Restore</h2>
          <p className="text-xs text-slate-500 mt-1">Export workspace data or restore individual collections with granular control.</p>
        </div>
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6 items-start">
        {/* Backup Selection & Operations */}
        <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-2xs space-y-5 xl:col-span-8">
          <div className="flex items-start gap-3.5 pb-5 border-b border-slate-100">
            <div className="h-9 w-9 bg-slate-100 text-slate-700 rounded-lg flex items-center justify-center shrink-0">
              <Compass className="h-4.5 w-4.5" />
            </div>
            <div className="flex-grow">
              <h4 className="font-semibold text-sm text-slate-900">System export options</h4>
              <p className="text-xs text-slate-500 mt-0.5">Export all site variables, tours, and metadata or configure a selective download.</p>
            </div>
          </div>

          <div className="flex flex-col md:flex-row md:items-center justify-between gap-3 border-b border-slate-100 pb-5">
            <div className="inline-flex items-center gap-1 bg-slate-100/80 p-1 rounded-lg border border-slate-200/70">
              <button
                onClick={() => setBackupMode('full')}
                className={cn(
                  "px-3.5 py-1.5 rounded-md font-medium text-xs transition-all cursor-pointer",
                  backupMode === 'full'
                    ? "bg-white text-slate-900 shadow-2xs border border-slate-200/80"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                Full backup
              </button>
              <button
                onClick={() => setBackupMode('selective')}
                className={cn(
                  "px-3.5 py-1.5 rounded-md font-medium text-xs transition-all cursor-pointer",
                  backupMode === 'selective'
                    ? "bg-white text-slate-900 shadow-2xs border border-slate-200/80"
                    : "text-slate-600 hover:text-slate-900"
                )}
              >
                Partial backup
              </button>
            </div>

            {backupMode === 'selective' && (
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={selectAllCollections}
                  className="h-8 px-3 rounded-lg bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium transition-colors cursor-pointer"
                >
                  Select all
                </button>
                <button
                  type="button"
                  onClick={clearAllCollections}
                  className="h-8 px-3 rounded-lg bg-white border border-slate-200 hover:bg-red-50 hover:text-red-600 hover:border-red-200 text-slate-600 text-xs font-medium transition-colors cursor-pointer"
                >
                  Clear selection
                </button>
              </div>
            )}
          </div>

          {backupMode === 'selective' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-grow">
                  <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
                  <input
                    type="text"
                    placeholder="Search database collections..."
                    value={searchQuery}
                    onChange={e => setSearchQuery(e.target.value)}
                    className="w-full h-9 pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 bg-white rounded-lg border border-slate-200 focus:border-slate-400 focus:outline-none transition-colors"
                  />
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto pb-1 max-w-full">
                  {categories.map(cat => (
                    <button
                      key={cat}
                      onClick={() => setActiveTab(cat)}
                      className={cn(
                        "whitespace-nowrap h-9 px-3 rounded-lg text-xs font-medium transition-colors capitalize border cursor-pointer",
                        activeTab === cat
                          ? "bg-slate-900 text-white border-slate-900"
                          : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                      )}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              </div>

              {filteredCollections.length === 0 ? (
                <div className="p-8 text-center bg-slate-50 rounded-xl border border-dashed border-slate-200 text-slate-500 font-medium text-xs">
                  No collections match your criteria.
                </div>
              ) : (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3 max-h-[400px] overflow-y-auto pr-1">
                  {filteredCollections.map(col => {
                    const IconComp = col.icon;
                    const isSelected = selectedCollections.includes(col.id);
                    return (
                      <div
                        key={col.id}
                        onClick={() => toggleCollection(col.id)}
                        className={cn(
                          "p-3.5 rounded-xl border transition-all cursor-pointer flex gap-3 items-start group relative",
                          isSelected
                            ? "bg-slate-50 border-slate-900 shadow-2xs"
                            : "bg-white border-slate-200/80 hover:border-slate-300"
                        )}
                      >
                        <div className={cn(
                          "h-9 w-9 rounded-lg flex items-center justify-center shrink-0 border",
                          isSelected
                            ? "bg-slate-900 text-white border-slate-900"
                            : "bg-slate-50 text-slate-500 border-slate-200/80 group-hover:bg-slate-100 group-hover:text-slate-700"
                        )}>
                          <IconComp className="h-4 w-4" />
                        </div>
                        <div className="flex-grow min-w-0 pr-6">
                          <span className="font-semibold text-slate-900 text-xs block">{col.name}</span>
                          <span className="text-[11px] font-mono text-slate-400 block mt-0.5">{col.id}</span>
                          <p className="text-xs text-slate-500 leading-relaxed mt-1 line-clamp-2">{col.desc}</p>
                        </div>
                        <div className={cn(
                          "absolute top-3.5 right-3.5 h-4.5 w-4.5 rounded-full border flex items-center justify-center transition-colors shrink-0",
                          isSelected ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 bg-white"
                        )}>
                          {isSelected && <Check className="h-3 w-3 stroke-[2.5]" />}
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              <div className="px-3.5 py-2.5 bg-slate-50 rounded-lg border border-slate-200/80 flex items-center gap-2.5">
                <ShieldCheck className="h-4 w-4 text-slate-600 shrink-0" />
                <span className="text-xs text-slate-600 font-medium tabular-nums">
                  {selectedCollections.length} of {COLLECTION_METADATA.length} collections selected for backup ({COLLECTION_METADATA.length - selectedCollections.length} omitted).
                </span>
              </div>
            </div>
          )}

          <div className="border-t border-slate-100 pt-5 flex flex-col sm:flex-row gap-4 items-start sm:items-center justify-between">
            <p className="text-xs text-slate-500 max-w-md leading-relaxed">
              {backupMode === 'full'
                ? "A full backup is recommended before performing bulk imports, running schema updates, or changing pricing rules."
                : `Exporting a partial backup with ${selectedCollections.length} selected collections.`}
            </p>
            <div className="flex items-center gap-2.5 w-full sm:w-auto">
              <button
                onClick={() => handleBackup('csv')}
                disabled={isLoading || restoreLoading}
                className="h-9 px-3.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg font-medium text-xs transition-colors disabled:opacity-50 flex items-center justify-center gap-2 flex-grow sm:flex-grow-0 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Working...
                  </>
                ) : (
                  <>
                    <FileText className="h-3.5 w-3.5 text-slate-500" /> Export bookings CSV
                  </>
                )}
              </button>
              <button
                onClick={() => handleBackup('json')}
                disabled={isLoading || restoreLoading}
                className="h-9 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium text-xs transition-colors disabled:opacity-50 flex items-center justify-center gap-2 flex-grow sm:flex-grow-0 cursor-pointer"
              >
                {isLoading ? (
                  <>
                    <Loader2 className="h-3.5 w-3.5 animate-spin" /> Working...
                  </>
                ) : (
                  <>
                    <Database className="h-3.5 w-3.5" /> Export JSON
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Restore Column */}
        <div className="space-y-6 xl:col-span-4">
          {/* Main Restore Upload View */}
          <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-2xs space-y-5 flex flex-col">
            <div className="flex items-start gap-3.5 pb-4 border-b border-slate-100">
              <div className="h-9 w-9 bg-slate-100 text-slate-700 rounded-lg flex items-center justify-center shrink-0">
                <Upload className="h-4.5 w-4.5" />
              </div>
              <div>
                <h4 className="font-semibold text-sm text-slate-900">Selective restore</h4>
                <p className="text-xs text-slate-500 mt-0.5">Upload a JSON backup file to preview and restore specific data blocks.</p>
              </div>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              Upload a previously exported JSON backup file. You can inspect the detected collections and choose which datasets to write back to your workspace.
            </p>

            {/* Draggable upload box */}
            {!parsedBackup ? (
              <div
                onDragOver={handleDragOver}
                onDragLeave={handleDragLeave}
                onDrop={handleDrop}
                className={cn(
                  "p-6 rounded-xl border border-dashed flex flex-col items-center justify-center gap-3 text-center transition-colors bg-slate-50/70 cursor-pointer hover:bg-slate-50 hover:border-slate-400 group relative min-h-[200px]",
                  isDragging ? "border-slate-900 bg-slate-100/70" : "border-slate-300"
                )}
              >
                <input
                  type="file"
                  accept=".json"
                  className="absolute inset-0 opacity-0 cursor-pointer"
                  onChange={handleFileChange}
                  disabled={isLoading || restoreLoading}
                />
                <div className="h-10 w-10 bg-white text-slate-600 rounded-lg border border-slate-200 flex items-center justify-center shadow-2xs">
                  <Upload className="h-4.5 w-4.5" />
                </div>
                <div>
                  <span className="font-semibold text-slate-900 text-xs block">Drag and drop backup file</span>
                  <span className="text-xs text-slate-500 mt-1 block">or <span className="text-slate-900 font-medium underline underline-offset-2">browse files</span> on your computer</span>
                </div>
                <span className="text-[11px] font-mono text-slate-400">Supported format: .json</span>
              </div>
            ) : (
              <div className="border border-slate-200 rounded-xl overflow-hidden">
                <div className="px-4 py-3 bg-slate-50 border-b border-slate-200/80 flex items-center justify-between">
                  <div className="min-w-0 pr-3">
                    <span className="font-semibold text-slate-900 text-xs block truncate">{restoreFile?.name}</span>
                    <span className="text-[11px] font-mono text-slate-500 block mt-0.5 tabular-nums">
                      Size: {(restoreFile?.size || 0) > 1024 * 1024 ? `${((restoreFile?.size || 0) / (1024 * 1024)).toFixed(2)} MB` : `${((restoreFile?.size || 0) / 1024).toFixed(1)} KB`}
                    </span>
                  </div>
                  <button
                    onClick={() => {
                      setRestoreFile(null);
                      setParsedBackup(null);
                      setError(null);
                    }}
                    aria-label="Clear selected backup file"
                    className="p-1.5 hover:bg-slate-200/70 text-slate-500 hover:text-slate-900 transition-colors rounded-lg shrink-0 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="p-4 space-y-4">
                  <div>
                    <span className="text-[11px] font-medium uppercase text-slate-500 tracking-wider">Preview backup contents</span>
                    <p className="text-xs text-slate-500 mt-0.5">Select the collections to restore into your database.</p>
                  </div>

                  <div className="space-y-2 max-h-[250px] overflow-y-auto pr-1">
                    {Object.keys(parsedBackup.data || {}).map(colId => {
                      const colItems = parsedBackup.data[colId];
                      if (!Array.isArray(colItems) || colItems.length === 0) return null;

                      const colMeta = COLLECTION_METADATA.find(c => c.id === colId);
                      const isSelected = restoreCollections.includes(colId);

                      return (
                        <div
                          key={colId}
                          onClick={() => toggleRestoreCollection(colId)}
                          className={cn(
                            "p-3 rounded-lg border transition-colors cursor-pointer flex items-center justify-between",
                            isSelected
                              ? "bg-slate-50 border-slate-900"
                              : "bg-white border-slate-200/80 hover:border-slate-300"
                          )}
                        >
                          <div className="flex items-center gap-3">
                            <div className={cn(
                              "h-8 w-8 rounded-md flex items-center justify-center shrink-0 border",
                              isSelected ? "bg-slate-900 text-white border-slate-900" : "bg-slate-50 text-slate-500 border-slate-200/80"
                            )}>
                              {colMeta ? <colMeta.icon className="h-4 w-4" /> : <Database className="h-4 w-4" />}
                            </div>
                            <div>
                              <span className="font-semibold text-xs text-slate-900 block">{colMeta?.name || colId}</span>
                              <span className="text-[11px] text-slate-500 font-mono block tabular-nums">{colItems.length} records</span>
                            </div>
                          </div>

                          <div className={cn(
                            "h-4.5 w-4.5 rounded-full border flex items-center justify-center transition-colors",
                            isSelected ? "border-slate-900 bg-slate-900 text-white" : "border-slate-300 bg-white"
                          )}>
                            {isSelected && <Check className="h-3 w-3 stroke-[2.5]" />}
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="pt-3 border-t border-slate-100 flex items-center justify-between gap-2">
                    <span className="text-xs font-mono text-slate-500 tabular-nums">
                      {restoreCollections.length} selected
                    </span>
                    <button
                      type="button"
                      onClick={executeRestore}
                      disabled={restoreLoading || restoreCollections.length === 0}
                      className="h-9 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium text-xs transition-colors disabled:opacity-50 flex items-center gap-2 cursor-pointer"
                    >
                      {restoreLoading ? (
                        <>
                          <Icons.Loader2 className="h-3.5 w-3.5 animate-spin" /> Restoring...
                        </>
                      ) : (
                        <>
                          <Icons.RefreshCw className="h-3.5 w-3.5" /> Commit restore
                        </>
                      )}
                    </button>
                  </div>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>

      {(error || success) && (
        <div className={cn(
          "px-4 py-3 rounded-xl border text-xs font-medium leading-relaxed",
          error ? "bg-red-50 border-red-200 text-red-700" : "bg-emerald-50 border-emerald-200 text-emerald-700"
        )}>
          {error || success}
        </div>
      )}
    </div>
  );
};


export { BackupManager };
export default BackupManager;
