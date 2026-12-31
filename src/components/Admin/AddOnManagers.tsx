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


const UrgencyPointManager = ({ items }: { items: UrgencyPoint[] }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [formData, setFormData] = useState<Partial<UrgencyPoint>>({ 
    title: '', 
    description: '',
    icon: 'ShieldCheck'
  });

  const icons = [
    { name: 'ShieldCheck', icon: ShieldCheck },
    { name: 'Calendar', icon: CalendarIcon },
    { name: 'Info', icon: Info },
    { name: 'CreditCard', icon: CreditCard },
    { name: 'Clock', icon: Clock },
    { name: 'MapPin', icon: MapPin },
    { name: 'CheckCircle', icon: CheckCircle },
    { name: 'MessageSquare', icon: MessageSquare }
  ];

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!formData.title?.trim()) return;
    try {
      await addDoc(collection(db, 'urgencyPoints'), {
        ...formData,
        tenantId: getActiveTenantId() || ''
      });
      setFormData({ title: '', description: '', icon: 'ShieldCheck' });
      setIsAdding(false);
      alert("Success: Urgency Point created!");
    } catch (error) {
      console.error("Error saving Urgency Point", error);
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm(`Delete this Urgency Point?`)) {
      await deleteDoc(doc(db, 'urgencyPoints', id));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">Trust & Urgency Highlights</h2>
          <p className="text-slate-500 text-xs mt-0.5">Reusable trust assurances displayed on tour detail pages.</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg font-medium text-xs flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="h-3.5 w-3.5" /> Add highlight
        </button>
      </div>

      {isAdding && (
        <form onSubmit={handleCreate} className="bg-white p-5 rounded-xl border border-slate-200/90 space-y-5 motion-safe:animate-in motion-safe:fade-in shadow-2xs">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">Title</label>
              <input 
                required 
                value={formData.title} 
                onChange={e => setFormData({ ...formData, title: e.target.value })} 
                className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-all" 
                placeholder="e.g. Free Cancellation"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">Description</label>
              <input 
                value={formData.description} 
                onChange={e => setFormData({ ...formData, description: e.target.value })} 
                className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-all" 
                placeholder="e.g. Cancel up to 24 hours before departure"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">Icon</label>
              <div className="flex flex-wrap gap-1.5">
                {icons.map(ic => (
                  <button 
                    key={ic.name}
                    type="button"
                    onClick={() => setFormData({ ...formData, icon: ic.name })}
                    aria-label={ic.name}
                    className={cn(
                      "h-9 w-9 rounded-lg border flex items-center justify-center transition-colors cursor-pointer",
                      formData.icon === ic.name
                        ? "bg-slate-900 text-white border-slate-900"
                        : "bg-white text-slate-500 border-slate-200 hover:border-slate-300 hover:text-slate-900"
                    )}
                  >
                    <ic.icon className="h-4 w-4" />
                  </button>
                ))}
              </div>
            </div>
          </div>
          <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
            <button type="button" onClick={() => setIsAdding(false)} className="px-4 py-2 rounded-lg font-medium text-slate-600 hover:bg-slate-100 text-xs transition-colors cursor-pointer">Cancel</button>
            <button type="submit" className="bg-slate-900 hover:bg-slate-800 text-white px-5 py-2 rounded-lg font-medium text-xs shadow-2xs transition-colors cursor-pointer">Save highlight</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map(item => {
          const IconComp = icons.find(ic => ic.name === item.icon)?.icon || ShieldCheck;
          return (
            <div key={item.id} className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs flex items-start justify-between gap-3 group hover:border-slate-300 transition-colors">
              <div className="flex gap-3 min-w-0">
                <div className="h-9 w-9 bg-slate-100 rounded-lg flex items-center justify-center text-slate-700 shrink-0">
                  <IconComp className="h-4 w-4" />
                </div>
                <div className="flex-1 min-w-0">
                  <h3 className="font-semibold text-slate-900 text-sm truncate">{item.title || (item as any).text || 'Untitled highlight'}</h3>
                  <p className="text-slate-500 text-xs leading-relaxed mt-0.5 line-clamp-2">{item.description || 'No description added.'}</p>
                </div>
              </div>
              <button 
                onClick={() => handleDelete(item.id)} 
                aria-label="Delete highlight"
                className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors opacity-0 group-hover:opacity-100 shrink-0 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
};

const AddOnManager = ({ items }: { items: AddOn[] }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [formData, setFormData] = useState<Partial<AddOn>>({ name: '', description: '', price: 0, unit: 'per person' });

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!formData.name?.trim()) return;
    try {
      await addDoc(collection(db, 'globalAddOns'), { ...formData, price: Number(formData.price) });
      setFormData({ name: '', description: '', price: 0, unit: 'per person' });
      setIsAdding(false);
      alert("Success: Add-on created!");
    } catch (error) {
      console.error("Error saving Add-on", error);
      alert("Error: Failed to save Add-on. Check permissions.");
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm(`Delete this Add-on?`)) {
      await deleteDoc(doc(db, 'globalAddOns', id));
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">Global Add-ons</h2>
          <p className="text-slate-500 text-xs mt-0.5">Define optional booking extras once and attach them to any tour.</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg font-medium text-xs flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="h-3.5 w-3.5" /> Add extra
        </button>
      </div>

      {isAdding && (
        <form onSubmit={handleCreate} className="bg-white p-5 rounded-xl border border-slate-200/90 space-y-4 motion-safe:animate-in motion-safe:fade-in shadow-2xs">
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div className="md:col-span-2 space-y-1.5">
              <label className="text-xs font-medium text-slate-700">Add-on name</label>
              <input 
                required
                placeholder="e.g. Private Airport Transfer"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-all"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">Price</label>
              <input 
                required
                type="number"
                value={formData.price}
                onChange={e => setFormData({ ...formData, price: Number(e.target.value) })}
                className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 tabular-nums focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-all"
              />
            </div>
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">Billing unit</label>
              <select 
                value={formData.unit}
                onChange={e => setFormData({ ...formData, unit: e.target.value as any })}
                className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
              >
                <option value="per person">Per person</option>
                <option value="per booking">Per booking</option>
              </select>
            </div>
          </div>
          
          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">Description</label>
            <textarea 
              placeholder="Brief overview of what this extra includes..."
              value={formData.description}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-all"
              rows={2}
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
             <button type="button" onClick={() => setIsAdding(false)} className="text-slate-600 hover:bg-slate-100 font-medium px-4 py-2 rounded-lg text-xs transition-colors cursor-pointer">Cancel</button>
             <button type="submit" className="bg-slate-900 hover:bg-slate-800 text-white px-5 py-2 rounded-lg font-medium text-xs shadow-2xs transition-colors cursor-pointer">Create add-on</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map(item => (
          <div key={item.id} className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col justify-between gap-3 group hover:border-slate-300 transition-colors">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-9 w-9 bg-slate-100 rounded-lg flex items-center justify-center text-slate-700 shrink-0">
                  <PlusCircle className="h-4 w-4" />
                </div>
                <div className="min-w-0">
                  <span className="font-semibold text-sm text-slate-900 block truncate">{item.name || (item as any).title || 'Untitled add-on'}</span>
                  <span className="text-xs font-semibold text-slate-600 tabular-nums">{formatPrice(item.price)} <span className="font-normal text-slate-400">/ {item.unit || 'per person'}</span></span>
                </div>
              </div>
              <button 
                onClick={() => handleDelete(item.id)}
                aria-label="Delete add-on"
                className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors opacity-0 group-hover:opacity-100 shrink-0 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            {item.description && (
              <p className="text-xs text-slate-500 border-t border-slate-100 pt-2.5 line-clamp-2">{item.description}</p>
            )}
          </div>
        ))}
      </div>
    </div>
  );
};

const TransportOptionManager = ({ items }: { items: TransportOption[] }) => {
  const [isAdding, setIsAdding] = useState(false);
  const [formData, setFormData] = useState<Partial<TransportOption>>({
    name: '',
    type: 'meet',
    carType: '',
    price: 0,
    priceType: 'per_person',
    description: '',
    maxCapacity: undefined
  });

  const handleCreate = async (e: FormEvent) => {
    e.preventDefault();
    if (!formData.name?.trim()) return;
    try {
      await addDoc(collection(db, 'globalTransports'), {
        ...formData,
        price: Number(formData.price),
        maxCapacity: formData.maxCapacity ? Number(formData.maxCapacity) : null
      });
      setFormData({
        name: '',
        type: 'meet',
        carType: '',
        price: 0,
        priceType: 'per_person',
        description: '',
        maxCapacity: undefined
      });
      setIsAdding(false);
      alert("Success: Transport Option created!");
    } catch (error) {
      console.error("Error saving Transport Option", error);
      alert("Error: Failed to save Transport Option.");
    }
  };

  const handleDelete = async (id: string) => {
    if (confirm(`Delete this Transport Option?`)) {
      try {
        await deleteDoc(doc(db, 'globalTransports', id));
      } catch (error) {
        console.error("Error deleting Transport Option", error);
      }
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">Transfer & Pickup Options</h2>
          <p className="text-slate-500 text-xs mt-0.5">Configure reusable meeting points, shared shuttles, and private transfers.</p>
        </div>
        <button 
          onClick={() => setIsAdding(true)}
          className="bg-slate-900 hover:bg-slate-800 text-white px-4 py-2 rounded-lg font-medium text-xs flex items-center gap-1.5 shadow-2xs transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="h-3.5 w-3.5" /> Add transfer option
        </button>
      </div>

      {isAdding && (
        <form onSubmit={handleCreate} className="bg-white p-5 rounded-xl border border-slate-200/90 space-y-5 motion-safe:animate-in motion-safe:fade-in shadow-2xs">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">Option name</label>
              <input 
                required
                placeholder="e.g. Shared Shuttle (Executive Van)"
                value={formData.name}
                onChange={e => setFormData({ ...formData, name: e.target.value })}
                className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-all"
              />
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium text-slate-700">Transfer type</label>
              <select 
                value={formData.type}
                onChange={e => {
                  const val = e.target.value as any;
                  setFormData({ 
                    ...formData, 
                    type: val,
                    price: val === 'meet' ? 0 : formData.price 
                  });
                }}
                className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
              >
                <option value="meet">Meet on location</option>
                <option value="shared">Shared transfer</option>
                <option value="private">Private transfer</option>
              </select>
            </div>
          </div>

          {formData.type !== 'meet' && (
            <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">Vehicle class</label>
                <input 
                  placeholder="e.g. SUV, Minibus"
                  value={formData.carType}
                  onChange={e => setFormData({ ...formData, carType: e.target.value })}
                  className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">Max capacity (pax)</label>
                <input 
                  type="number"
                  placeholder="e.g. 6"
                  value={formData.maxCapacity || ''}
                  onChange={e => setFormData({ ...formData, maxCapacity: e.target.value ? Number(e.target.value) : undefined })}
                  className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 tabular-nums focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">Rate</label>
                <input 
                  required
                  type="number"
                  value={formData.price}
                  onChange={e => setFormData({ ...formData, price: Number(e.target.value) })}
                  className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm text-slate-900 tabular-nums focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-all"
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-medium text-slate-700">Pricing basis</label>
                <select 
                  value={formData.priceType}
                  onChange={e => setFormData({ ...formData, priceType: e.target.value as any })}
                  className="w-full h-10 rounded-lg border border-slate-200 bg-white px-3 text-sm font-medium text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none"
                >
                  <option value="per_person">Per person</option>
                  <option value="per_car">Per vehicle</option>
                </select>
              </div>
            </div>
          )}

          <div className="space-y-1.5">
            <label className="text-xs font-medium text-slate-700">Description</label>
            <textarea 
              placeholder="e.g. Air-conditioned pickup from central city hotels."
              value={formData.description}
              onChange={e => setFormData({ ...formData, description: e.target.value })}
              className="w-full rounded-lg border border-slate-200 bg-white p-3 text-sm text-slate-900 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 focus:outline-none transition-all"
              rows={2}
            />
          </div>

          <div className="flex justify-end gap-2.5 pt-3 border-t border-slate-100">
             <button type="button" onClick={() => setIsAdding(false)} className="text-slate-600 hover:bg-slate-100 font-medium px-4 py-2 rounded-lg text-xs transition-colors cursor-pointer">Cancel</button>
             <button type="submit" className="bg-slate-900 hover:bg-slate-800 text-white px-5 py-2 rounded-lg font-medium text-xs shadow-2xs transition-colors cursor-pointer">Create option</button>
          </div>
        </form>
      )}

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map(item => (
          <div key={item.id} className="bg-white p-4 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col justify-between gap-3 group hover:border-slate-300 transition-colors">
            <div>
              <div className="flex items-start justify-between gap-3">
                <div className="flex items-center gap-3 min-w-0">
                  <div className="h-9 w-9 bg-slate-100 rounded-lg flex items-center justify-center text-slate-700 shrink-0">
                    <Car className="h-4 w-4" />
                  </div>
                  <div className="min-w-0">
                    <span className="font-semibold text-sm text-slate-900 block truncate">{item.name}</span>
                    <span className="text-[11px] font-medium text-slate-500 block">
                      {item.type === 'meet' ? 'Meet on location' : item.type === 'shared' ? 'Shared transfer' : 'Private transfer'}
                    </span>
                  </div>
                </div>
                <button 
                  onClick={() => handleDelete(item.id)}
                  aria-label="Delete transfer option"
                  className="p-1.5 rounded-md text-slate-400 hover:text-rose-600 hover:bg-rose-50 transition-colors opacity-0 group-hover:opacity-100 shrink-0 cursor-pointer"
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>

              {(item.carType || (item.maxCapacity !== undefined && item.maxCapacity !== null)) && (
                <div className="mt-3 text-xs text-slate-500 flex flex-wrap gap-x-4 gap-y-1">
                  {item.carType && (
                    <span>Vehicle: <span className="font-medium text-slate-800">{item.carType}</span></span>
                  )}
                  {item.maxCapacity !== undefined && item.maxCapacity !== null && (
                    <span>Capacity: <span className="font-medium text-slate-800 tabular-nums">{item.maxCapacity} pax</span></span>
                  )}
                </div>
              )}

              {item.description && (
                <p className="text-xs text-slate-500 border-t border-slate-100 pt-2.5 mt-3 line-clamp-2">{item.description}</p>
              )}
            </div>

            <div className="border-t border-slate-100 pt-2.5 flex items-center justify-between">
              <span className="text-[11px] font-medium text-slate-400">Rate</span>
              <span className="text-xs font-semibold text-slate-900 tabular-nums">
                {item.type === 'meet' ? 'Complimentary' : `${formatPrice(item.price)} / ${item.priceType === 'per_person' ? 'person' : 'vehicle'}`}
              </span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const COLLECTION_METADATA = [
  { id: 'tours', name: 'Tours', desc: 'Tour products, rates, and configurations', category: 'Pillars', icon: Compass },
  { id: 'bookings', name: 'Bookings', desc: 'Customer reservations, tickets, status', category: 'Pillars', icon: Briefcase },
  { id: 'users', name: 'Users & Roles', desc: 'Administrative and partner profiles', category: 'Pillars', icon: Users },
  { id: 'coupons', name: 'Coupons', desc: 'Discount vouchers and codes', category: 'Finance', icon: Tag },
  { id: 'inventory', name: 'Inventory Slots', desc: 'Schedules and pricing templates', category: 'Pillars', icon: CalendarIcon },
  { id: 'guides', name: 'Guides', desc: 'Tour guide logs and register', category: 'Pillars', icon: UserCheck },
  { id: 'reviews', name: 'Reviews', desc: 'Customer testimonials and feedback stars', category: 'Quality', icon: Star },
  { id: 'categories', name: 'Categories', desc: 'Tour categorization groups', category: 'Settings', icon: LayoutGrid },
  { id: 'locationMeta', name: 'Locations', desc: 'Tour regional descriptors', category: 'Settings', icon: MapPin },
  { id: 'tourTypes', name: 'Tour Types', desc: 'Activity tags and categories', category: 'Settings', icon: Layers },
  { id: 'tourLabels', name: 'Labels', desc: 'Badge highlights like "Best Seller"', category: 'Settings', icon: Tag },
  { id: 'urgencyPoints', name: 'Urgency Flashers', desc: 'Urgency counts and details', category: 'Settings', icon: Zap },
  { id: 'popups', name: 'Popups', desc: 'Notification modals and alerts', category: 'Quality', icon: Monitor },
  { id: 'pages', name: 'Pages', desc: 'Custom policy and info web pages', category: 'Content', icon: FileCode },
  { id: 'posts', name: 'Blog Posts', desc: 'Blog news and write-ups', category: 'Content', icon: BookOpen },
  { id: 'globalAddOns', name: 'Add-ons', desc: 'Optional booking supplements', category: 'Settings', icon: PlusCircle },
  { id: 'globalTransports', name: 'Transports', desc: 'Global transport options', category: 'Settings', icon: Car },
  { id: 'payouts', name: 'Payouts', desc: 'Finance splits and transaction receipts', category: 'Finance', icon: Wallet },
  { id: 'partnerSettings', name: 'Profiles & Partners', desc: 'Agent and supplier settings', category: 'Settings', icon: Users2 },
  { id: 'communicationSettings', name: 'Templates', desc: 'Automated email & WhatsApp script blocks', category: 'Settings', icon: MessageSquare },
  { id: 'generalSettings', name: 'Settings', desc: 'Currency configurations, headers, setups', category: 'Settings', icon: Settings }
];


export { UrgencyPointManager, AddOnManager, TransportOptionManager };
export default AddOnManager;
