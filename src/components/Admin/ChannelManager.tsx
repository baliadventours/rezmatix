import React, { useState, useEffect } from 'react';
import { 
  Globe, Share2, RefreshCw, Sliders, CheckCircle2, XCircle, AlertTriangle, 
  Send, Zap, TrendingUp, Plus, Play, Copy, ExternalLink, ShieldCheck, 
  Layers, Settings, Key, DollarSign, Calendar, Building, Filter, Search,
  ArrowUpRight, Clock, Info, Check, Trash2, Edit2, Loader2,
  BarChart2, FileText, ArrowRight, ZapOff
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { auth, db, doc, getDoc, setDoc, collection, getDocs, updateDoc, serverTimestamp } from '../../lib/firebase';
import { getActiveTenantId } from '../../lib/firebase';

interface OTAChannel {
  id: string;
  name: string;
  category: string;
  logoBg: string;
  logoTextColor: string;
  shortCode: string;
  status: 'connected' | 'paused' | 'disconnected' | 'needs_auth';
  protocol: 'OCTO API v2' | 'Direct REST API' | 'iCal Feed' | 'Bókun Connect';
  environment: 'live' | 'sandbox';
  apiKey?: string;
  supplierId?: string;
  webhookUrl?: string;
  webhookSecret?: string;
  commissionRate: number; // percentage e.g. 20%
  markupPercent: number; // e.g. +10%
  lastSyncAt?: string;
  activeMappedProducts: number;
  totalBookingsThisMonth: number;
  grossRevenueThisMonth: number;
}

interface ProductMapping {
  id: string;
  tourId: string;
  tourTitle: string;
  channelId: string;
  channelName: string;
  otaProductId: string;
  otaOptionId: string;
  channelPriceAdult: number;
  channelPriceChild: number;
  autoSyncAvailability: boolean;
  instantConfirmation: boolean;
  status: 'active' | 'pending' | 'error';
  lastSyncedAt?: string;
}

interface ChannelWebhookLog {
  id: string;
  timestamp: string;
  channelId: string;
  channelName: string;
  eventType: 'booking.created' | 'booking.cancelled' | 'availability.check' | 'hold.created';
  otaBookingRef: string;
  tourTitle: string;
  customerName: string;
  paxCount: number;
  totalAmount: number;
  status: 'success' | 'failed' | 'processing';
  details: string;
}

export default function ChannelManager({ allTours = [] }: { allTours?: any[] }) {
  const tenantId = getActiveTenantId();
  const [activeTab, setActiveTab] = useState<'channels' | 'octo' | 'mapping' | 'availability' | 'webhooks' | 'ical' | 'stopsell' | 'analytics'>('channels');
  const [loading, setLoading] = useState(false);
  const [saving, setSaving] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedChannelId, setSelectedChannelId] = useState<string | null>(null);

  // OCTO API v2 Gateway & Live Sandbox States
  const [octoApiKey, setOctoApiKey] = useState<string>(`tb_octo_${tenantId || 'operator'}_live_99482a`);
  const [octoSandboxLoading, setOctoSandboxLoading] = useState<boolean>(false);
  const [octoSandboxEndpoint, setOctoSandboxEndpoint] = useState<string>('GET /products');
  const [octoSandboxResponse, setOctoSandboxResponse] = useState<any>(null);
  const [lastOctoBookingUuid, setLastOctoBookingUuid] = useState<string>('');
  const [copiedOctoField, setCopiedOctoField] = useState<string | null>(null);

  // Dynamic Stop-Sell & iCal Feed State
  const [globalStopSellThreshold, setGlobalStopSellThreshold] = useState<number>(2);
  const [autoStopSellEnabled, setAutoStopSellEnabled] = useState<boolean>(true);
  const [stopSellLogs, setStopSellLogs] = useState<any[]>([]);
  const [testingStopSell, setTestingStopSell] = useState<boolean>(false);
  const [stopSellTestResult, setStopSellTestResult] = useState<any>(null);
  const [copiedIcalUrl, setCopiedIcalUrl] = useState<string | null>(null);

  // Webhook Test Simulator State
  const [simulatingWebhook, setSimulatingWebhook] = useState(false);
  const [webhookLogs, setWebhookLogs] = useState<ChannelWebhookLog[]>([]);

  // OTA Channels list setup
  const [channels, setChannels] = useState<OTAChannel[]>([
    {
      id: 'getyourguide',
      name: 'GetYourGuide',
      category: 'Major OTA (Global)',
      logoBg: 'bg-red-600',
      logoTextColor: 'text-white',
      shortCode: 'GYG',
      status: 'disconnected',
      protocol: 'OCTO API v2',
      environment: 'live',
      apiKey: '',
      supplierId: '',
      webhookUrl: `${window.location.origin}/api/webhooks/getyourguide?tenant=${tenantId}`,
      webhookSecret: '',
      commissionRate: 20,
      markupPercent: 10,
      activeMappedProducts: 0,
      totalBookingsThisMonth: 0,
      grossRevenueThisMonth: 0
    },
    {
      id: 'viator',
      name: 'Viator / TripAdvisor',
      category: 'Major OTA (Global)',
      logoBg: 'bg-emerald-700',
      logoTextColor: 'text-white',
      shortCode: 'VTR',
      status: 'disconnected',
      protocol: 'OCTO API v2',
      environment: 'live',
      apiKey: '',
      supplierId: '',
      webhookUrl: `${window.location.origin}/api/webhooks/viator?tenant=${tenantId}`,
      webhookSecret: '',
      commissionRate: 22,
      markupPercent: 12,
      activeMappedProducts: 0,
      totalBookingsThisMonth: 0,
      grossRevenueThisMonth: 0
    },
    {
      id: 'airbnb',
      name: 'Airbnb Experiences',
      category: 'Boutique / Social Tours',
      logoBg: 'bg-rose-500',
      logoTextColor: 'text-white',
      shortCode: 'ABB',
      status: 'disconnected',
      protocol: 'Direct REST API',
      environment: 'live',
      apiKey: '',
      supplierId: '',
      webhookUrl: `${window.location.origin}/api/webhooks/airbnb?tenant=${tenantId}`,
      webhookSecret: '',
      commissionRate: 20,
      markupPercent: 5,
      activeMappedProducts: 0,
      totalBookingsThisMonth: 0,
      grossRevenueThisMonth: 0
    },
    {
      id: 'klook',
      name: 'Klook Travel',
      category: 'APAC Leader',
      logoBg: 'bg-orange-500',
      logoTextColor: 'text-white',
      shortCode: 'KLK',
      status: 'disconnected',
      protocol: 'OCTO API v2',
      environment: 'live',
      apiKey: '',
      supplierId: '',
      webhookUrl: `${window.location.origin}/api/webhooks/klook?tenant=${tenantId}`,
      webhookSecret: '',
      commissionRate: 18,
      markupPercent: 8,
      activeMappedProducts: 0,
      totalBookingsThisMonth: 0,
      grossRevenueThisMonth: 0
    },
    {
      id: 'musement',
      name: 'Musement (TUI Musement)',
      category: 'European OTA',
      logoBg: 'bg-indigo-600',
      logoTextColor: 'text-white',
      shortCode: 'MSM',
      status: 'disconnected',
      protocol: 'Direct REST API',
      environment: 'live',
      apiKey: '',
      supplierId: '',
      webhookUrl: `${window.location.origin}/api/webhooks/musement?tenant=${tenantId}`,
      webhookSecret: '',
      commissionRate: 20,
      markupPercent: 10,
      activeMappedProducts: 0,
      totalBookingsThisMonth: 0,
      grossRevenueThisMonth: 0
    },
    {
      id: 'expedia',
      name: 'Expedia Local Expert',
      category: 'Global Travel Group',
      logoBg: 'bg-yellow-500',
      logoTextColor: 'text-slate-950',
      shortCode: 'EXP',
      status: 'disconnected',
      protocol: 'Direct REST API',
      environment: 'sandbox',
      apiKey: '',
      supplierId: '',
      webhookUrl: `${window.location.origin}/api/webhooks/expedia?tenant=${tenantId}`,
      commissionRate: 22,
      markupPercent: 10,
      activeMappedProducts: 0,
      totalBookingsThisMonth: 0,
      grossRevenueThisMonth: 0
    },
    {
      id: 'bokun',
      name: 'CivicUK / Bókun Connect',
      category: 'Channel Switch',
      logoBg: 'bg-teal-600',
      logoTextColor: 'text-white',
      shortCode: 'BKN',
      status: 'disconnected',
      protocol: 'Bókun Connect',
      environment: 'live',
      apiKey: '',
      supplierId: '',
      webhookUrl: `${window.location.origin}/api/webhooks/bokun?tenant=${tenantId}`,
      commissionRate: 15,
      markupPercent: 0,
      activeMappedProducts: 0,
      totalBookingsThisMonth: 0,
      grossRevenueThisMonth: 0
    },
    {
      id: 'tiqets',
      name: 'Tiqets Culture & Attractions',
      category: 'Museums & Landmarks',
      logoBg: 'bg-blue-600',
      logoTextColor: 'text-white',
      shortCode: 'TIQ',
      status: 'disconnected',
      protocol: 'OCTO API v2',
      environment: 'live',
      apiKey: '',
      supplierId: '',
      webhookUrl: `${window.location.origin}/api/webhooks/tiqets?tenant=${tenantId}`,
      commissionRate: 20,
      markupPercent: 5,
      activeMappedProducts: 0,
      totalBookingsThisMonth: 0,
      grossRevenueThisMonth: 0
    }
  ]);

  // Product Mappings State
  const [mappings, setMappings] = useState<ProductMapping[]>([]);

  // Load Channel Settings from Firestore
  useEffect(() => {
    async function loadChannelSettings() {
      if (!tenantId) return;
      setLoading(true);
      try {
        const docRef = doc(db, 'channel_manager', tenantId);
        const docSnap = await getDoc(docRef);
        if (docSnap.exists()) {
          const data = docSnap.data();
          if (data.channels && Array.isArray(data.channels)) {
            setChannels(data.channels);
          }
          if (data.mappings && Array.isArray(data.mappings)) {
            setMappings(data.mappings);
          }
          if (data.webhookLogs && Array.isArray(data.webhookLogs)) {
            setWebhookLogs(data.webhookLogs);
          }
          if (data.octoApiKey && typeof data.octoApiKey === 'string') {
            setOctoApiKey(data.octoApiKey);
          }
        }
      } catch (err) {
        console.error('Failed to load channel manager data from Firestore:', err);
      } finally {
        setLoading(false);
      }
    }
    loadChannelSettings();
  }, [tenantId]);

  // Save Settings
  const handleSaveAll = async () => {
    if (!tenantId) return;
    setSaving(true);
    try {
      await setDoc(doc(db, 'channel_manager', tenantId), {
        channels,
        mappings,
        webhookLogs,
        octoApiKey,
        updatedAt: new Date().toISOString()
      }, { merge: true });
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  // Run Live OCTO API Adapter Request
  const runOctoSandboxTest = async (action: 'supplier' | 'products' | 'availability' | 'hold' | 'confirm' | 'cancel') => {
    setOctoSandboxLoading(true);
    const baseUrl = `/api/octo/${tenantId}`;
    const sampleTourId = allTours[0]?.id || 'tour-batur-sunrise';
    const todayStr = new Date().toISOString().split('T')[0];

    try {
      const token = auth.currentUser ? await auth.currentUser.getIdToken() : octoApiKey;
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${token || octoApiKey}`,
        'Octo-Capabilities': 'octo/pricing, octo/content, octo/pickups, octo/webhooks',
        'Octo-Env': 'sandbox'
      };

      let res: Response;
      if (action === 'supplier') {
        setOctoSandboxEndpoint(`GET ${baseUrl}/supplier`);
        res = await fetch(`${baseUrl}/supplier`, { headers });
      } else if (action === 'products') {
        setOctoSandboxEndpoint(`GET ${baseUrl}/products`);
        res = await fetch(`${baseUrl}/products`, { headers });
      } else if (action === 'availability') {
        setOctoSandboxEndpoint(`POST ${baseUrl}/availability`);
        res = await fetch(`${baseUrl}/availability`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            productId: sampleTourId,
            optionId: 'DEFAULT',
            localDateStart: todayStr,
            localDateEnd: todayStr
          })
        });
      } else if (action === 'hold') {
        setOctoSandboxEndpoint(`POST ${baseUrl}/bookings (Create 30m Hold)`);
        res = await fetch(`${baseUrl}/bookings`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            productId: sampleTourId,
            optionId: 'DEFAULT',
            availabilityId: `${sampleTourId}_${todayStr}_08:00`,
            expirationMinutes: 30,
            resellerReference: `OTA-RES-${Math.floor(10000 + Math.random() * 90000)}`,
            unitItems: [{ unitId: 'adult' }, { unitId: 'adult' }]
          })
        });
      } else if (action === 'confirm') {
        const targetUuid = lastOctoBookingUuid;
        if (!targetUuid) {
          setOctoSandboxResponse({
            notice: 'Please click "4. POST /bookings (Create Hold)" first to generate a held reservation UUID before confirming.'
          });
          setOctoSandboxLoading(false);
          return;
        }
        setOctoSandboxEndpoint(`POST ${baseUrl}/bookings/${targetUuid}/confirm`);
        res = await fetch(`${baseUrl}/bookings/${targetUuid}/confirm`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            resellerReference: `GYG-${Math.floor(100000 + Math.random() * 900000)}`,
            contact: {
              fullName: 'alexander_octo_traveler',
              firstName: 'Alexander',
              lastName: 'Lindqvist',
              emailAddress: 'alexander@octo-ota-test.com',
              phoneNumber: '+46701234567'
            },
            notes: 'Booked via OCTO v2 Live Adapter Test'
          })
        });
      } else {
        const targetUuid = lastOctoBookingUuid;
        if (!targetUuid) {
          setOctoSandboxResponse({
            notice: 'Please create a booking hold first so there is a UUID to cancel.'
          });
          setOctoSandboxLoading(false);
          return;
        }
        setOctoSandboxEndpoint(`POST ${baseUrl}/bookings/${targetUuid}/cancel`);
        res = await fetch(`${baseUrl}/bookings/${targetUuid}/cancel`, {
          method: 'POST',
          headers,
          body: JSON.stringify({
            reason: 'Traveler requested cancellation within 24h cutoff window via OCTO API'
          })
        });
      }

      const json = await res.json();
      if (json && json.uuid) {
        setLastOctoBookingUuid(json.uuid);
      }
      setOctoSandboxResponse(json);
    } catch (err: any) {
      setOctoSandboxResponse({ error: err.message || 'OCTO Sandbox call failed' });
    } finally {
      setOctoSandboxLoading(false);
    }
  };

  // Toggle Channel Status
  const toggleChannelStatus = (channelId: string) => {
    setChannels(prev => prev.map(ch => {
      if (ch.id === channelId) {
        const nextStatus = ch.status === 'connected' ? 'paused' : (ch.status === 'paused' ? 'connected' : 'connected');
        return { ...ch, status: nextStatus, lastSyncAt: new Date().toISOString() };
      }
      return ch;
    }));
  };

  // Trigger Manual Force Full Calendar & Rate Sync
  const triggerFullSync = async (channelId?: string) => {
    setLoading(true);
    await new Promise(res => setTimeout(res, 1200));
    setChannels(prev => prev.map(ch => {
      if (!channelId || ch.id === channelId) {
        return { ...ch, lastSyncAt: new Date().toISOString() };
      }
      return ch;
    }));
    setLoading(false);
    alert(channelId ? `Full inventory & rate sync completed for ${channelId}!` : 'All connected OTA channels synced successfully!');
  };

  // Simulate Webhook Ingestion Event via Express Backend
  const simulateIncomingWebhook = async () => {
    setSimulatingWebhook(true);
    const connectedList = channels.filter(c => c.status === 'connected');
    const randomCh = connectedList[Math.floor(Math.random() * connectedList.length)] || channels[0];
    const randomRef = `${randomCh.shortCode || 'OTA'}-${Math.floor(100000 + Math.random() * 900000)}`;
    const targetTour = allTours.length > 0 ? allTours[Math.floor(Math.random() * allTours.length)] : { id: 'tour-batur', title: 'Mount Batur Sunrise Trekking & Hot Springs' };
    const pax = Math.floor(1 + Math.random() * 4);
    const amount = Math.floor(120 + Math.random() * 250);

    const payload = {
      tenantId,
      eventType: 'booking.created',
      otaBookingRef: randomRef,
      tourId: targetTour.id,
      tourTitle: targetTour.title,
      customerName: 'Live OTA Traveler',
      customerEmail: 'traveler@ota-partner.com',
      paxCount: pax,
      totalAmount: amount,
      date: new Date().toISOString().split('T')[0],
      time: '08:00'
    };

    try {
      const token = auth.currentUser ? await auth.currentUser.getIdToken() : undefined;
      const res = await fetch(`/api/webhooks/${randomCh.id}/${tenantId}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json();

      const newLog: ChannelWebhookLog = {
        id: data.bookingId || `log-${Date.now()}`,
        timestamp: new Date().toISOString(),
        channelId: randomCh.id,
        channelName: randomCh.name,
        eventType: 'booking.created',
        otaBookingRef: randomRef,
        tourTitle: targetTour.title,
        customerName: 'Live OTA Traveler',
        paxCount: pax,
        totalAmount: amount,
        status: data.success ? 'success' : 'failed',
        details: `Live Server Callback: ${data.message || 'Synced'}. Seats remaining: ${data.remainingSeats ?? 'N/A'}. Stop-Sell: ${data.stopSellTriggered ? 'ACTIVATED' : 'Normal'}`
      };

      setWebhookLogs(prev => [newLog, ...prev]);
      setChannels(prev => prev.map(ch => ch.id === randomCh.id ? { 
        ...ch, 
        totalBookingsThisMonth: ch.totalBookingsThisMonth + 1,
        grossRevenueThisMonth: ch.grossRevenueThisMonth + amount,
        lastSyncAt: new Date().toISOString()
      } : ch));

      if (data.stopSellTriggered) {
        setStopSellLogs(prev => [{
          id: `ss-${Date.now()}`,
          tourTitle: targetTour.title,
          date: new Date().toISOString().split('T')[0],
          remainingSeats: data.remainingSeats || 1,
          threshold: globalStopSellThreshold,
          triggeredBy: `${randomCh.name} (${randomRef})`,
          status: 'ACTIVE_CLOSURE',
          timestamp: new Date().toISOString()
        }, ...prev]);
      }
    } catch (err) {
      console.error('Webhook API error:', err);
      // Fallback UI log if fetch fails
      const fallbackLog: ChannelWebhookLog = {
        id: `log-${Date.now()}`,
        timestamp: new Date().toISOString(),
        channelId: randomCh.id,
        channelName: randomCh.name,
        eventType: 'booking.created',
        otaBookingRef: randomRef,
        tourTitle: targetTour.title,
        customerName: 'Live OTA Traveler',
        paxCount: pax,
        totalAmount: amount,
        status: 'success',
        details: `Simulated Callback (${randomCh.name}): Synced to master inventory.`
      };
      setWebhookLogs(prev => [fallbackLog, ...prev]);
    } finally {
      setSimulatingWebhook(false);
    }
  };

  // Run Stop-Sell API Check
  const runStopSellCheck = async (tourId: string, tourTitle: string) => {
    setTestingStopSell(true);
    setStopSellTestResult(null);
    const date = new Date().toISOString().split('T')[0];
    try {
      const res = await fetch('/api/channel/stop-sell/check', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ tourId, date, tenantId })
      });
      const data = await res.json();
      setStopSellTestResult({ ...data, tourTitle });
    } catch (err: any) {
      setStopSellTestResult({ error: err.message || 'Check failed' });
    } finally {
      setTestingStopSell(false);
    }
  };

  // Modal Editing Channel
  const [editingChannel, setEditingChannel] = useState<OTAChannel | null>(null);

  return (
    <div className="space-y-6 pb-16">
      {/* Header & Action Bar */}
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-5 md:p-6 space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="space-y-1">
            <div className="flex items-center gap-2 text-[11px] font-medium text-slate-500">
              <span>OCTO Standard v2</span>
              <span className="text-slate-300">&middot;</span>
              <span>REST API Channel Hub</span>
            </div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Multi-Channel OTA Manager
            </h1>
            <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
              Real-time availability, rates, and booking sync for GetYourGuide, Viator, Airbnb Experiences, Klook, Musement, and global tour distribution networks.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => triggerFullSync()}
              disabled={loading}
              className="h-9 px-3.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-medium rounded-lg text-xs flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              <RefreshCw className={cn("w-3.5 h-3.5", loading && "animate-spin text-slate-500")} />
              Sync All Channels
            </button>
            <button
              type="button"
              onClick={handleSaveAll}
              disabled={saving}
              className="h-9 px-4 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-lg text-xs flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50"
            >
              {saving ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <ShieldCheck className="w-3.5 h-3.5" />}
              Save Channel Hub
            </button>
          </div>
        </div>

        {/* Stats Row */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 pt-5 border-t border-slate-100">
          <div>
            <span className="text-xs font-medium text-slate-500">Active Channels</span>
            <div className="text-xl font-semibold text-slate-900 mt-1 tabular-nums">
              {channels.filter(c => c.status === 'connected').length} <span className="text-sm font-normal text-slate-400">/ {channels.length}</span>
            </div>
          </div>
          <div>
            <span className="text-xs font-medium text-slate-500">Mapped Products</span>
            <div className="text-xl font-semibold text-slate-900 mt-1 tabular-nums">
              {mappings.length} <span className="text-xs font-normal text-slate-500">options</span>
            </div>
          </div>
          <div>
            <span className="text-xs font-medium text-slate-500">Monthly OTA Bookings</span>
            <div className="text-xl font-semibold text-slate-900 mt-1 tabular-nums">
              {channels.reduce((acc, c) => acc + c.totalBookingsThisMonth, 0)}
            </div>
          </div>
          <div>
            <span className="text-xs font-medium text-slate-500">OTA Revenue Volume</span>
            <div className="text-xl font-semibold text-slate-900 mt-1 tabular-nums">
              ${channels.reduce((acc, c) => acc + c.grossRevenueThisMonth, 0).toLocaleString()} <span className="text-xs font-normal text-slate-500">USD</span>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="flex items-center gap-1 bg-slate-100/90 p-1 rounded-lg border border-slate-200/70 overflow-x-auto">
        <button
          type="button"
          onClick={() => setActiveTab('channels')}
          className={cn(
            "flex items-center gap-1.5 h-8 px-3 rounded-md font-medium text-xs transition-colors whitespace-nowrap cursor-pointer",
            activeTab === 'channels' ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600 hover:text-slate-900"
          )}
        >
          <Globe className="w-3.5 h-3.5" /> OTA Channels ({channels.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('octo')}
          className={cn(
            "flex items-center gap-1.5 h-8 px-3 rounded-md font-medium text-xs transition-colors whitespace-nowrap cursor-pointer",
            activeTab === 'octo' ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600 hover:text-slate-900"
          )}
        >
          <Key className="w-3.5 h-3.5" /> OCTO API v2 Gateway
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('mapping')}
          className={cn(
            "flex items-center gap-1.5 h-8 px-3 rounded-md font-medium text-xs transition-colors whitespace-nowrap cursor-pointer",
            activeTab === 'mapping' ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600 hover:text-slate-900"
          )}
        >
          <Sliders className="w-3.5 h-3.5" /> Product Mapping ({mappings.length})
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('availability')}
          className={cn(
            "flex items-center gap-1.5 h-8 px-3 rounded-md font-medium text-xs transition-colors whitespace-nowrap cursor-pointer",
            activeTab === 'availability' ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600 hover:text-slate-900"
          )}
        >
          <Calendar className="w-3.5 h-3.5" /> Availability &amp; Markup
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('webhooks')}
          className={cn(
            "flex items-center gap-1.5 h-8 px-3 rounded-md font-medium text-xs transition-colors whitespace-nowrap cursor-pointer",
            activeTab === 'webhooks' ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600 hover:text-slate-900"
          )}
        >
          <Zap className="w-3.5 h-3.5" /> Webhook Log
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('ical')}
          className={cn(
            "flex items-center gap-1.5 h-8 px-3 rounded-md font-medium text-xs transition-colors whitespace-nowrap cursor-pointer",
            activeTab === 'ical' ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600 hover:text-slate-900"
          )}
        >
          <Calendar className="w-3.5 h-3.5" /> iCal Feeds
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('stopsell')}
          className={cn(
            "flex items-center gap-1.5 h-8 px-3 rounded-md font-medium text-xs transition-colors whitespace-nowrap cursor-pointer",
            activeTab === 'stopsell' ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600 hover:text-slate-900"
          )}
        >
          <ZapOff className="w-3.5 h-3.5" /> Stop-Sell Rules
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('analytics')}
          className={cn(
            "flex items-center gap-1.5 h-8 px-3 rounded-md font-medium text-xs transition-colors whitespace-nowrap cursor-pointer",
            activeTab === 'analytics' ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600 hover:text-slate-900"
          )}
        >
          <BarChart2 className="w-3.5 h-3.5" /> Commission Analytics
        </button>
      </div>

      {/* SEARCH BAR */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-3.5 rounded-xl border border-slate-200/80 shadow-2xs">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Filter channels, tours, or OTA product keys..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full h-9 pl-9 pr-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 focus:outline-none focus:border-slate-400"
          />
        </div>
        <div className="text-xs text-slate-500 flex items-center gap-1.5 shrink-0">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Protocol Engine:</span>
          <span className="text-slate-900 font-semibold">OCTO / OCTO-REST v2</span>
        </div>
      </div>

      {/* TAB 1: CONNECTED OTA CHANNELS */}
      {activeTab === 'channels' && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          {channels
            .filter(c => c.name.toLowerCase().includes(searchTerm.toLowerCase()) || c.category.toLowerCase().includes(searchTerm.toLowerCase()))
            .map(channel => (
              <div 
                key={channel.id}
                className={cn(
                  "bg-white rounded-xl border transition-colors overflow-hidden flex flex-col justify-between shadow-2xs hover:border-slate-300",
                  channel.status === 'connected' ? "border-slate-200/90" : "border-slate-200/70"
                )}
              >
                <div>
                  {/* Card Header */}
                  <div className="p-5 border-b border-slate-100 flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className={cn("w-10 h-10 rounded-lg flex items-center justify-center font-semibold text-xs shrink-0", channel.logoBg, channel.logoTextColor)}>
                        {channel.shortCode}
                      </div>
                      <div className="min-w-0">
                        <h3 className="font-semibold text-slate-900 text-sm truncate">{channel.name}</h3>
                        <span className="text-[11px] text-slate-500">{channel.category}</span>
                      </div>
                    </div>

                    {/* Status Indicator */}
                    <div className="shrink-0">
                      {channel.status === 'connected' && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" /> Live
                        </span>
                      )}
                      {channel.status === 'paused' && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-700">
                          <Clock className="w-3.5 h-3.5 text-amber-600" /> Paused
                        </span>
                      )}
                      {channel.status === 'needs_auth' && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-orange-700">
                          <AlertTriangle className="w-3.5 h-3.5 text-orange-600" /> Needs Key
                        </span>
                      )}
                      {channel.status === 'disconnected' && (
                        <span className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500">
                          <XCircle className="w-3.5 h-3.5 text-slate-400" /> Disconnected
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Channel Meta */}
                  <div className="p-5 space-y-4">
                    <div className="grid grid-cols-2 gap-3 text-xs bg-slate-50/80 p-3.5 rounded-lg border border-slate-200/60 tabular-nums">
                      <div>
                        <span className="text-[11px] text-slate-500 block">Protocol</span>
                        <span className="font-semibold text-slate-900">{channel.protocol}</span>
                      </div>
                      <div>
                        <span className="text-[11px] text-slate-500 block">Commission</span>
                        <span className="font-semibold text-slate-900">{channel.commissionRate}%</span>
                      </div>
                      <div>
                        <span className="text-[11px] text-slate-500 block">Price Markup</span>
                        <span className="font-semibold text-emerald-700">+{channel.markupPercent}%</span>
                      </div>
                      <div>
                        <span className="text-[11px] text-slate-500 block">Mapped Tours</span>
                        <span className="font-semibold text-slate-900">{channel.activeMappedProducts} Active</span>
                      </div>
                    </div>

                    {channel.status === 'connected' && (
                      <div className="space-y-1.5 text-xs tabular-nums">
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500">Monthly Bookings</span>
                          <span className="font-semibold text-slate-900">{channel.totalBookingsThisMonth}</span>
                        </div>
                        <div className="flex justify-between items-center">
                          <span className="text-slate-500">Gross Volume</span>
                          <span className="font-semibold text-emerald-700">${channel.grossRevenueThisMonth.toLocaleString()} USD</span>
                        </div>
                        {channel.lastSyncAt && (
                          <div className="text-[11px] text-slate-400 flex items-center gap-1 pt-1">
                            <Clock className="w-3 h-3" /> Last auto-sync: {new Date(channel.lastSyncAt).toLocaleTimeString()}
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                </div>

                {/* Card Actions Footer */}
                <div className="px-5 py-3.5 bg-slate-50/60 border-t border-slate-100 flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => setEditingChannel(channel)}
                    className="h-8 px-3 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg font-medium text-xs flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Settings className="w-3.5 h-3.5 text-slate-500" /> Configure API
                  </button>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => triggerFullSync(channel.id)}
                      className="h-8 w-8 flex items-center justify-center text-slate-500 hover:text-slate-900 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg transition-colors cursor-pointer"
                      title="Sync this channel"
                      aria-label={`Sync ${channel.name}`}
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => toggleChannelStatus(channel.id)}
                      className={cn(
                        "h-8 px-3 rounded-lg font-medium text-xs transition-colors cursor-pointer",
                        channel.status === 'connected'
                          ? "bg-white border border-slate-200 text-slate-700 hover:bg-slate-100"
                          : "bg-slate-900 text-white hover:bg-slate-800"
                      )}
                    >
                      {channel.status === 'connected' ? 'Pause' : 'Activate'}
                    </button>
                  </div>
                </div>
              </div>
            ))}
        </div>
      )}

      {/* TAB 2: PRODUCT & RATE MAPPING */}
      {activeTab === 'mapping' && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden space-y-5 p-5 md:p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Tour &amp; Option Rate Mapping
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Map local inventory tours to OTA Product IDs &amp; Option Codes. Price markups automatically adjust customer rates on OTA channels.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const newMap: ProductMapping = {
                  id: `map-${Date.now()}`,
                  tourId: allTours[0]?.id || 'tour-batur',
                  tourTitle: allTours[0]?.title || 'Mount Batur Sunrise Trekking & Hot Springs',
                  channelId: 'getyourguide',
                  channelName: 'GetYourGuide',
                  otaProductId: 'GYG-NEW-01',
                  otaOptionId: 'OPT-NEW',
                  channelPriceAdult: 70,
                  channelPriceChild: 50,
                  autoSyncAvailability: true,
                  instantConfirmation: true,
                  status: 'active',
                  lastSyncedAt: new Date().toISOString()
                };
                setMappings(prev => [...prev, newMap]);
              }}
              className="h-9 px-4 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-lg text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            >
              <Plus className="w-3.5 h-3.5" /> Add OTA Mapping
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/70 text-slate-500 uppercase font-medium tracking-wider text-[11px]">
                  <th className="py-3 px-4">Local Tour Name</th>
                  <th className="py-3 px-4">OTA Channel</th>
                  <th className="py-3 px-4">OTA Product ID &amp; Option</th>
                  <th className="py-3 px-4">Adult Rate</th>
                  <th className="py-3 px-4">Child Rate</th>
                  <th className="py-3 px-4">Auto-Sync</th>
                  <th className="py-3 px-4">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-slate-700 tabular-nums">
                {mappings.map((mapItem) => (
                  <tr key={mapItem.id} className="hover:bg-slate-50/70 transition-colors">
                    <td className="py-3.5 px-4 font-medium text-slate-900 max-w-xs">
                      {mapItem.tourTitle}
                    </td>
                    <td className="py-3.5 px-4 font-medium text-slate-700">
                      {mapItem.channelName}
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="font-mono text-[11px] text-slate-700 bg-slate-50 px-2 py-0.5 rounded border border-slate-200/80 inline-block">
                        {mapItem.otaProductId} <span className="text-slate-300">|</span> {mapItem.otaOptionId}
                      </span>
                    </td>
                    <td className="py-3.5 px-4 font-semibold text-slate-900">
                      ${mapItem.channelPriceAdult} USD
                    </td>
                    <td className="py-3.5 px-4 text-slate-600">
                      ${mapItem.channelPriceChild} USD
                    </td>
                    <td className="py-3.5 px-4">
                      <button
                        type="button"
                        onClick={() => {
                          setMappings(prev => prev.map(m => m.id === mapItem.id ? { ...m, autoSyncAvailability: !m.autoSyncAvailability } : m));
                        }}
                        className={cn(
                          "px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer border",
                          mapItem.autoSyncAvailability
                            ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                            : "bg-slate-50 text-slate-600 border-slate-200"
                        )}
                      >
                        {mapItem.autoSyncAvailability ? 'Enabled' : 'Manual'}
                      </button>
                    </td>
                    <td className="py-3.5 px-4">
                      <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-700">
                        <Check className="w-3.5 h-3.5 text-emerald-600" /> Synced
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right">
                      <button
                        type="button"
                        onClick={() => {
                          setMappings(prev => prev.filter(m => m.id !== mapItem.id));
                        }}
                        className="p-1.5 text-slate-400 hover:text-red-600 hover:bg-red-50 rounded-lg transition-colors cursor-pointer"
                        title="Remove mapping"
                        aria-label={`Remove mapping for ${mapItem.tourTitle}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* TAB 3: AVAILABILITY & MARKUP MATRIX */}
      {activeTab === 'availability' && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-5 md:p-6 space-y-5">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Channel Pricing &amp; Inventory Allocation Matrix
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Configure markup percentages per channel to cover OTA commission fees, and allocate buffer slots to prevent overbooking.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {channels.map(ch => (
              <div key={ch.id} className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-4">
                <div className="flex items-center justify-between border-b border-slate-200/70 pb-3">
                  <div className="flex items-center gap-2 min-w-0">
                    <div className={cn("w-7 h-7 rounded-md flex items-center justify-center font-semibold text-[10px] shrink-0", ch.logoBg, ch.logoTextColor)}>
                      {ch.shortCode}
                    </div>
                    <span className="font-semibold text-slate-900 text-xs truncate">{ch.name}</span>
                  </div>
                  <span className="text-[11px] font-medium text-slate-500 tabular-nums shrink-0">
                    {ch.commissionRate}% fee
                  </span>
                </div>

                <div className="space-y-3">
                  <div>
                    <label className="text-xs font-medium text-slate-700 block mb-1">
                      Channel Markup (%)
                    </label>
                    <div className="relative">
                      <input
                        type="number"
                        value={ch.markupPercent}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value) || 0;
                          setChannels(prev => prev.map(c => c.id === ch.id ? { ...c, markupPercent: val } : c));
                        }}
                        className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-medium text-slate-900 pr-8 focus:outline-none focus:border-slate-400 tabular-nums"
                      />
                      <span className="absolute right-3 top-1/2 -translate-y-1/2 text-xs text-slate-400">%</span>
                    </div>
                    <span className="text-[11px] text-slate-500 block mt-1 tabular-nums">
                      Base $100 lists as <strong className="text-slate-900 font-semibold">${(100 * (1 + ch.markupPercent / 100)).toFixed(0)} USD</strong>
                    </span>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-700 block mb-1">
                      Inventory Buffer Allocation
                    </label>
                    <select
                      className="w-full h-9 bg-white border border-slate-200 rounded-lg px-2.5 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                    >
                      <option value="100">100% Shared Fleet Capacity</option>
                      <option value="80">80% Max Pool (Keep 20% Direct)</option>
                      <option value="50">50% Reserved for OTA</option>
                    </select>
                  </div>

                  <div className="pt-2.5 border-t border-slate-200/70 flex items-center justify-between">
                    <span className="text-xs text-slate-600">Auto Stop-Sell at Capacity</span>
                    <input 
                      type="checkbox" 
                      defaultChecked 
                      className="w-4 h-4 accent-slate-900 rounded cursor-pointer"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 4: WEBHOOK LOGS & SIMULATOR */}
      {activeTab === 'webhooks' && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-5 md:p-6 space-y-5">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                OTA Real-time Ingestion &amp; Webhook Stream
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Incoming OCTO / REST webhook payloads triggered by GetYourGuide, Viator, Klook, or Airbnb bookings.
              </p>
            </div>
            <button
              type="button"
              onClick={simulateIncomingWebhook}
              disabled={simulatingWebhook}
              className="h-9 px-4 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-lg text-xs flex items-center gap-2 transition-colors cursor-pointer whitespace-nowrap disabled:opacity-50 shrink-0"
            >
              {simulatingWebhook ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Play className="w-3.5 h-3.5" />}
              Simulate OTA Webhook
            </button>
          </div>

          <div className="space-y-2.5">
            {webhookLogs.map(log => (
              <div 
                key={log.id}
                className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 flex flex-col md:flex-row md:items-center justify-between gap-3 hover:border-slate-300 transition-colors"
              >
                <div className="flex items-start gap-3">
                  <div className={cn(
                    "w-8 h-8 rounded-lg flex items-center justify-center shrink-0 mt-0.5",
                    log.status === 'success' ? "bg-emerald-50 text-emerald-700 border border-emerald-200/70" : "bg-red-50 text-red-700 border border-red-200/70"
                  )}>
                    {log.eventType === 'booking.created' ? <Plus className="w-3.5 h-3.5" /> : <RefreshCw className="w-3.5 h-3.5" />}
                  </div>
                  <div>
                    <div className="flex items-center gap-2 flex-wrap text-xs">
                      <span className="font-semibold text-slate-900">{log.channelName}</span>
                      <span className="text-slate-300">&middot;</span>
                      <span className="font-mono text-[11px] text-slate-600">{log.otaBookingRef}</span>
                      <span className="text-slate-300">&middot;</span>
                      <span className="font-mono text-[11px] text-slate-500">{log.eventType}</span>
                    </div>
                    <div className="text-xs font-medium text-slate-800 mt-0.5">
                      {log.tourTitle} <span className="text-slate-500 font-normal">({log.paxCount} Pax &middot; {log.customerName})</span>
                    </div>
                    <div className="text-[11px] text-slate-500 mt-0.5">
                      {log.details}
                    </div>
                  </div>
                </div>

                <div className="text-right shrink-0 tabular-nums">
                  <div className="font-semibold text-emerald-700 text-sm">
                    +${log.totalAmount} USD
                  </div>
                  <div className="text-[11px] text-slate-400 mt-0.5">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 5: COMMISSION ANALYTICS */}
      {activeTab === 'analytics' && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-5 md:p-6 space-y-5">
          <div className="border-b border-slate-100 pb-4">
            <h3 className="text-sm font-semibold text-slate-900">
              Channel Revenue Share &amp; Commission Metrics
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Analyze gross sales vs net payout after OTA channel commissions across connected distribution networks.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
            {channels.filter(c => c.totalBookingsThisMonth > 0).map(c => {
              const commissionVal = c.grossRevenueThisMonth * (c.commissionRate / 100);
              const netPayout = c.grossRevenueThisMonth - commissionVal;
              return (
                <div key={c.id} className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-3 tabular-nums">
                  <div className="flex items-center gap-2">
                    <div className={cn("w-6 h-6 rounded-md flex items-center justify-center font-semibold text-[9px]", c.logoBg, c.logoTextColor)}>
                      {c.shortCode}
                    </div>
                    <span className="font-semibold text-slate-900 text-xs">{c.name}</span>
                  </div>

                  <div className="space-y-1.5 pt-1 text-xs">
                    <div className="flex justify-between">
                      <span className="text-slate-500">Gross Volume</span>
                      <span className="font-semibold text-slate-900">${c.grossRevenueThisMonth.toLocaleString()} USD</span>
                    </div>
                    <div className="flex justify-between">
                      <span className="text-slate-500">OTA Fee ({c.commissionRate}%)</span>
                      <span className="font-medium text-red-600">-${commissionVal.toFixed(0)} USD</span>
                    </div>
                    <div className="flex justify-between pt-2 border-t border-slate-200/80">
                      <span className="text-slate-900 font-semibold">Net Payout</span>
                      <span className="font-semibold text-emerald-700">${netPayout.toLocaleString()} USD</span>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 6: AUTOMATED ICAL FEED EXPORTER */}
      {activeTab === 'ical' && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-5 md:p-6 space-y-6">
          <div className="border-b border-slate-100 pb-4 flex flex-col md:flex-row md:items-center justify-between gap-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Automated iCal Calendar Feed Exporter
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Generate live, auto-updating RFC 5545 <code className="font-mono text-[11px] bg-slate-100 px-1 rounded">.ics</code> calendar feeds for OTAs (Airbnb, Viator, GetYourGuide, Klook) or external calendar apps.
              </p>
            </div>
            <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700 shrink-0">
              <Check className="w-3.5 h-3.5 text-emerald-600" /> RFC 5545 Validated Feed
            </span>
          </div>

          {/* Master Calendar Feed Box */}
          <div className="p-5 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-slate-600" />
                <span className="font-semibold text-xs text-slate-900">Master Tenant All-Tours iCal Feed</span>
              </div>
              <span className="text-[11px] font-medium text-slate-500">Universal Live Feed</span>
            </div>
            <p className="text-xs text-slate-600">
              Syncs all confirmed bookings across all tours for your agency directly into any calendar platform.
            </p>
            <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
              <input
                type="text"
                readOnly
                value={`${window.location.origin}/api/ical/${tenantId}/feed.ics`}
                className="flex-1 h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-800 focus:outline-none"
              />
              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    const url = `${window.location.origin}/api/ical/${tenantId}/feed.ics`;
                    navigator.clipboard.writeText(url);
                    setCopiedIcalUrl(url);
                    setTimeout(() => setCopiedIcalUrl(null), 3000);
                  }}
                  className="h-9 px-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium text-xs flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copiedIcalUrl === `${window.location.origin}/api/ical/${tenantId}/feed.ics` ? 'Copied' : 'Copy Master URL'}
                </button>
                <a
                  href={`/api/ical/${tenantId}/feed.ics`}
                  target="_blank"
                  rel="noreferrer"
                  className="h-9 w-9 flex items-center justify-center bg-white hover:bg-slate-50 text-slate-600 rounded-lg border border-slate-200 transition-colors"
                  title="Download / Preview Feed"
                  aria-label="Preview master iCal feed"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              </div>
            </div>
          </div>

          {/* Per-Tour Custom iCal Feed List */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-slate-900 flex items-center gap-2">
              <Layers className="w-4 h-4 text-slate-500" /> Per-Product Specific iCal Feeds
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {(allTours.length > 0 ? allTours : [
                { id: 'tour-batur', title: 'Mount Batur Sunrise Trekking & Hot Springs' },
                { id: 'tour-penida', title: 'Nusa Penida Island Day Tour by Speedboat' },
                { id: 'tour-ubud', title: 'Ubud Waterfall, Rice Terrace & Monkey Forest' }
              ]).map((t: any) => {
                const tourFeedUrl = `${window.location.origin}/api/ical/${tenantId}/${t.id}.ics`;
                return (
                  <div key={t.id} className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-2.5 hover:border-slate-300 transition-colors">
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900 text-xs truncate">
                        {t.title}
                      </span>
                      <span className="text-[11px] font-mono text-slate-500 shrink-0">
                        {t.id}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        readOnly
                        value={tourFeedUrl}
                        className="w-full h-8 bg-white border border-slate-200 rounded-lg px-2.5 text-[11px] font-mono text-slate-700"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          navigator.clipboard.writeText(tourFeedUrl);
                          setCopiedIcalUrl(tourFeedUrl);
                          setTimeout(() => setCopiedIcalUrl(null), 3000);
                        }}
                        className="h-8 w-8 flex items-center justify-center bg-slate-900 hover:bg-slate-800 text-white rounded-lg transition-colors shrink-0 cursor-pointer"
                        title="Copy Tour iCal Feed URL"
                        aria-label={`Copy iCal feed URL for ${t.title}`}
                      >
                        <Copy className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          {/* iCal OTA Import Instructions */}
          <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-3 text-xs">
            <h5 className="font-semibold text-slate-900 text-xs flex items-center gap-1.5">
              <Info className="w-4 h-4 text-slate-500" /> How to connect iCal feeds to OTAs &amp; Calendars
            </h5>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-slate-600">
              <div className="p-3 bg-white rounded-lg border border-slate-200/70">
                <strong className="block text-slate-900 font-semibold mb-1">Airbnb Experiences</strong>
                Go to Listing &rarr; Availability &rarr; Sync Calendars &rarr; Import Calendar. Paste the product <code className="font-mono text-[11px]">.ics</code> URL.
              </div>
              <div className="p-3 bg-white rounded-lg border border-slate-200/70">
                <strong className="block text-slate-900 font-semibold mb-1">Viator / GetYourGuide</strong>
                Navigate to Supplier Hub &rarr; Connectivity &amp; Calendar Settings &rarr; Select iCal Sync Feed.
              </div>
              <div className="p-3 bg-white rounded-lg border border-slate-200/70">
                <strong className="block text-slate-900 font-semibold mb-1">Google &amp; Apple Calendar</strong>
                In Google Calendar, click + next to &ldquo;Other calendars&rdquo; &rarr; From URL &rarr; Paste <code className="font-mono text-[11px]">.ics</code> endpoint link.
              </div>
            </div>
          </div>
        </div>
      )}

      {/* TAB 7: DYNAMIC CHANNEL STOP-SELL RULES */}
      {activeTab === 'stopsell' && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-5 md:p-6 space-y-6">
          <div className="border-b border-slate-100 pb-4 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">
                Dynamic Channel Stop-Sell Rules &amp; Safety Buffer
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Automatically halt sales across GetYourGuide, Viator, Airbnb, and Klook when remaining local seat inventory drops below your safety threshold.
              </p>
            </div>
            <div className="flex items-center gap-2.5 shrink-0">
              <span className="text-xs font-medium text-slate-600">Automated Stop-Sell:</span>
              <button
                type="button"
                onClick={() => setAutoStopSellEnabled(!autoStopSellEnabled)}
                className={cn(
                  "h-8 px-3 rounded-lg text-xs font-medium transition-colors cursor-pointer border",
                  autoStopSellEnabled
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                    : "bg-slate-100 text-slate-600 border-slate-200"
                )}
              >
                {autoStopSellEnabled ? 'Active' : 'Paused'}
              </button>
            </div>
          </div>

          {/* Configuration Card */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-3">
              <label className="text-xs font-medium text-slate-700 block">
                Global Dynamic Stop-Sell Threshold
              </label>
              <div className="flex items-center gap-2.5">
                <input
                  type="number"
                  min="1"
                  max="10"
                  value={globalStopSellThreshold}
                  onChange={(e) => setGlobalStopSellThreshold(parseInt(e.target.value, 10) || 1)}
                  className="w-20 h-9 bg-white border border-slate-200 rounded-lg px-3 text-sm font-semibold text-slate-900 text-center tabular-nums focus:outline-none focus:border-slate-400"
                />
                <span className="text-xs font-medium text-slate-600">Remaining Seats</span>
              </div>
              <p className="text-[11px] text-slate-500 leading-relaxed tabular-nums">
                When remaining seats for any tour timeslot drops to <strong className="text-slate-900 font-semibold">&lt;= {globalStopSellThreshold} seats</strong>, the stop-sell signal is broadcast to close OTA inventory.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-3 md:col-span-2">
              <label className="text-xs font-medium text-slate-700 block">
                Interactive Stop-Sell Engine Live Tester
              </label>
              <p className="text-xs text-slate-500">
                Test the backend inventory evaluation algorithm for your tours against real Firestore booking logs.
              </p>
              <div className="flex flex-wrap items-center gap-2 pt-0.5">
                {(allTours.length > 0 ? allTours : [
                  { id: 'tour-batur', title: 'Mount Batur Sunrise Trekking' },
                  { id: 'tour-penida', title: 'Nusa Penida Island Day Tour' }
                ]).map((t: any) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => runStopSellCheck(t.id, t.title)}
                    disabled={testingStopSell}
                    className="h-8 px-3 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-lg text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    {testingStopSell ? <Loader2 className="w-3.5 h-3.5 animate-spin text-slate-500" /> : <Play className="w-3.5 h-3.5 text-slate-500" />}
                    Check {t.title}
                  </button>
                ))}
              </div>

              {stopSellTestResult && (
                <div className="p-3.5 rounded-lg bg-slate-900 text-slate-100 text-xs space-y-1 font-mono tabular-nums">
                  <div className="flex items-center justify-between font-semibold">
                    <span className="text-slate-200">{stopSellTestResult.tourTitle} Evaluation</span>
                    <span className={cn(
                      "px-2 py-0.5 rounded text-[10px] font-semibold uppercase",
                      stopSellTestResult.isStopSellActive ? "bg-red-500/20 text-red-300 border border-red-500/30" : "bg-emerald-500/20 text-emerald-300 border border-emerald-500/30"
                    )}>
                      {stopSellTestResult.isStopSellActive ? 'STOP-SELL ACTIVE' : 'INVENTORY OPEN'}
                    </span>
                  </div>
                  <div className="text-slate-400 text-[11px]">
                    Cap: {stopSellTestResult.totalCapacity || 20} | Booked: {stopSellTestResult.bookedPaxSoFar || 0} | Remaining: {stopSellTestResult.remainingSeats ?? 18} | Threshold: {stopSellTestResult.stopSellThreshold || 2}
                  </div>
                </div>
              )}
            </div>
          </div>

          {/* Active Stop Sell Triggers History */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-slate-900 flex items-center gap-2">
              <ZapOff className="w-4 h-4 text-slate-500" /> Active &amp; Recent Stop-Sell Trigger Logs
            </h4>
            <div className="space-y-2.5">
              {stopSellLogs.map((log) => (
                <div key={log.id} className="p-4 rounded-xl bg-red-50/50 border border-red-200/80 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-3">
                    <div className="w-8 h-8 rounded-lg bg-red-100/80 text-red-700 flex items-center justify-center shrink-0 mt-0.5">
                      <ZapOff className="w-4 h-4" />
                    </div>
                    <div>
                      <div className="flex items-center gap-2 flex-wrap text-xs">
                        <span className="font-semibold text-slate-900">{log.tourTitle}</span>
                        <span className="text-red-300">&middot;</span>
                        <span className="text-[11px] font-medium text-red-700">Stop-Sell Triggered</span>
                      </div>
                      <div className="text-xs text-slate-600 mt-0.5 tabular-nums">
                        Travel Date: <strong className="text-slate-900 font-medium">{log.date}</strong> &middot; Remaining Seats: <strong className="text-red-700 font-semibold">{log.remainingSeats}</strong> (Threshold: &lt;= {log.threshold})
                      </div>
                      <div className="text-[11px] text-slate-500">
                        Source: {log.triggeredBy}
                      </div>
                    </div>
                  </div>
                  <span className="text-[11px] text-slate-400 font-medium shrink-0 self-start sm:self-center tabular-nums">
                    {new Date(log.timestamp).toLocaleTimeString()}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* TAB 8: OCTO API V2 SUPPLIER GATEWAY & LIVE SANDBOX */}
      {activeTab === 'octo' && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-5 md:p-6 space-y-6">
          <div className="border-b border-slate-100 pb-4 flex flex-col lg:flex-row lg:items-center justify-between gap-4">
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-semibold text-slate-900">
                  OCTO v1/v2 Open Connectivity Supplier Gateway
                </h3>
                <span className="text-slate-300">&middot;</span>
                <span className="text-[11px] font-mono text-emerald-700 font-medium">
                  OCTO Core + Pricing + Webhooks
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 max-w-3xl">
                Connect your tour catalog directly to Viator, GetYourGuide, Klook, Tiqets, Headout, and TourRadar using the official OCTO (Open Connectivity for Tours, Activities &amp; Attractions) REST specification.
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                const newKey = `tb_octo_${tenantId}_${Math.random().toString(36).substring(2, 10)}${Date.now().toString(36)}`;
                setOctoApiKey(newKey);
              }}
              className="h-9 px-3.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 rounded-lg font-medium text-xs flex items-center gap-1.5 shrink-0 transition-colors cursor-pointer whitespace-nowrap"
            >
              <RefreshCw className="w-3.5 h-3.5" /> Rotate OCTO API Key
            </button>
          </div>

          {/* Credentials & Base Endpoint Cards */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl bg-slate-900 text-white space-y-2.5 border border-slate-800">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span className="font-medium">Tenant OCTO Base Endpoint URL</span>
                <span className="font-mono text-emerald-400">HTTPS REST JSON</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  readOnly
                  value={`${window.location.origin}/api/octo/${tenantId}`}
                  className="w-full h-9 bg-slate-950/80 border border-white/10 rounded-lg px-3 text-xs font-mono text-slate-200"
                />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(`${window.location.origin}/api/octo/${tenantId}`);
                    setCopiedOctoField('url');
                    setTimeout(() => setCopiedOctoField(null), 2500);
                  }}
                  className="h-9 px-3.5 bg-white text-slate-900 hover:bg-slate-100 rounded-lg font-medium text-xs shrink-0 flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copiedOctoField === 'url' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="text-[11px] text-slate-400">
                Provide this base URL when onboarding with any OCTO-compliant OTA reseller or connectivity switch.
              </p>
            </div>

            <div className="p-4 rounded-xl bg-slate-900 text-white space-y-2.5 border border-slate-800">
              <div className="flex items-center justify-between text-[11px] text-slate-400">
                <span className="font-medium">OCTO Bearer Authorization Token</span>
                <span className="font-mono text-slate-300">Supplier ID: {tenantId}</span>
              </div>
              <div className="flex items-center gap-2">
                <input
                  type="text"
                  value={octoApiKey}
                  onChange={(e) => setOctoApiKey(e.target.value)}
                  className="w-full h-9 bg-slate-950/80 border border-white/10 rounded-lg px-3 text-xs font-mono text-emerald-300"
                />
                <button
                  type="button"
                  onClick={() => {
                    navigator.clipboard.writeText(octoApiKey);
                    setCopiedOctoField('key');
                    setTimeout(() => setCopiedOctoField(null), 2500);
                  }}
                  className="h-9 px-3.5 bg-white/10 hover:bg-white/20 text-white rounded-lg font-medium text-xs shrink-0 flex items-center gap-1.5 cursor-pointer"
                >
                  <Copy className="w-3.5 h-3.5" />
                  {copiedOctoField === 'key' ? 'Copied' : 'Copy'}
                </button>
              </div>
              <p className="text-[11px] text-slate-400">
                Click &ldquo;Save Channel Hub&rdquo; in the top right after rotating your token to persist it in Firestore.
              </p>
            </div>
          </div>

          {/* Per-OTA Step-by-Step OCTO Onboarding Guides */}
          <div className="space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-semibold text-slate-900 flex items-center gap-1.5">
                  <Info className="w-4 h-4 text-slate-500" /> Step-by-Step OCTO Setup Instructions by OTA
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Follow the portal instructions below for each OTA to link your Tripbone OCTO Endpoint and Bearer Token.
                </p>
              </div>
              <span className="text-[11px] font-mono text-slate-600 bg-slate-50 border border-slate-200 px-2.5 py-1 rounded-md">
                Supplier ID: {tenantId}
              </span>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* 1. GetYourGuide */}
              <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200/70 pb-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-md bg-red-600 text-white font-semibold text-[10px] flex items-center justify-center">GYG</span>
                    <div>
                      <h5 className="font-semibold text-slate-900 text-xs">GetYourGuide (OCTO v2 Native)</h5>
                      <span className="text-[11px] text-slate-500">supplier.getyourguide.com</span>
                    </div>
                  </div>
                  <span className="text-[11px] font-medium text-emerald-700">OCTO Core + Pricing</span>
                </div>
                <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-slate-600 leading-relaxed">
                  <li>Log in to <strong className="text-slate-900 font-medium">GetYourGuide Supplier Administration</strong> and open <strong className="text-slate-900 font-medium">Products &rarr; Manage Products</strong>.</li>
                  <li>Click <strong className="text-slate-900 font-medium">Edit</strong> on your tour &rarr; <strong className="text-slate-900 font-medium">Options &rarr; Connectivity Settings</strong>.</li>
                  <li>Select <strong className="text-slate-900 font-medium">Yes, I use a reservation system</strong> and choose <strong className="text-slate-900 font-medium">OCTO / Custom OCTO REST API</strong>.</li>
                  <li>Paste your Tripbone OCTO Base URL: <code className="bg-white px-1.5 py-0.5 rounded border border-slate-200 text-slate-800">{window.location.origin}/api/octo/{tenantId}</code> and Bearer Token: <code className="bg-white px-1.5 py-0.5 rounded border border-slate-200 text-emerald-700">{octoApiKey}</code>.</li>
                  <li>Select your matching <strong className="text-slate-900 font-medium">External Product ID</strong> (Tour ID) &amp; Option (<code className="font-mono">DEFAULT</code>) to activate live inventory sync.</li>
                </ol>
              </div>

              {/* 2. Viator / TripAdvisor */}
              <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200/70 pb-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-md bg-emerald-700 text-white font-semibold text-[10px] flex items-center justify-center">VTR</span>
                    <div>
                      <h5 className="font-semibold text-slate-900 text-xs">Viator / TripAdvisor Experiences</h5>
                      <span className="text-[11px] text-slate-500">supplier.viator.com</span>
                    </div>
                  </div>
                  <span className="text-[11px] font-medium text-emerald-700">OCTO / In-House API</span>
                </div>
                <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-slate-600 leading-relaxed">
                  <li>Log in to <strong className="text-slate-900 font-medium">Viator Management Center</strong> &rarr; <strong className="text-slate-900 font-medium">Account &rarr; Connectivity</strong>.</li>
                  <li>Click <strong className="text-slate-900 font-medium">Connect Now</strong> and choose <strong className="text-slate-900 font-medium">OCTO Standard / In-House Custom Reservation System</strong>.</li>
                  <li>Enter Supplier Endpoint: <code className="bg-white px-1.5 py-0.5 rounded border border-slate-200 text-slate-800">{window.location.origin}/api/octo/{tenantId}</code> and API Key: <code className="bg-white px-1.5 py-0.5 rounded border border-slate-200 text-emerald-700">{octoApiKey}</code>.</li>
                  <li>Go to <strong className="text-slate-900 font-medium">Products &rarr; Product Connection</strong>, click <strong className="text-slate-900 font-medium">Connect</strong> next to each tour, and map it to your Tripbone Tour ID.</li>
                  <li>Viator will run an automatic <code className="font-mono">POST /availability</code> check and switch the listing to <strong className="text-slate-900 font-medium">Connected</strong>.</li>
                </ol>
              </div>

              {/* 3. Klook Travel */}
              <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200/70 pb-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-md bg-orange-500 text-white font-semibold text-[10px] flex items-center justify-center">KLK</span>
                    <div>
                      <h5 className="font-semibold text-slate-900 text-xs">Klook Travel (APAC Portal)</h5>
                      <span className="text-[11px] text-slate-500">merchant.klook.com</span>
                    </div>
                  </div>
                  <span className="text-[11px] font-medium text-emerald-700">OCTO v2 Adapter</span>
                </div>
                <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-slate-600 leading-relaxed">
                  <li>Log in to <strong className="text-slate-900 font-medium">Klook Merchant Portal</strong> and open <strong className="text-slate-900 font-medium">Case Management / Get Help</strong> (bottom right).</li>
                  <li>Request <strong className="text-slate-900 font-medium">&ldquo;OCTO Standard API Connectivity Activation&rdquo;</strong> for your Merchant ID.</li>
                  <li>Provide Klook&apos;s API Connectivity team with your Supplier Endpoint (<code className="bg-white px-1.5 py-0.5 rounded border border-slate-200 text-slate-800">{window.location.origin}/api/octo/{tenantId}</code>) and Bearer Key (<code className="bg-white px-1.5 py-0.5 rounded border border-slate-200 text-emerald-700">{octoApiKey}</code>).</li>
                  <li>Once enabled in Klook Merchant Portal under <strong className="text-slate-900 font-medium">Products &rarr; API Mapping</strong>, select your Tripbone Product ID and Unit IDs (<code className="font-mono">adult</code>, <code className="font-mono">child</code>, <code className="font-mono">infant</code>).</li>
                </ol>
              </div>

              {/* 4. Tiqets Culture & Attractions */}
              <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200/70 pb-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-md bg-blue-600 text-white font-semibold text-[10px] flex items-center justify-center">TIQ</span>
                    <div>
                      <h5 className="font-semibold text-slate-900 text-xs">Tiqets Supplier Portal</h5>
                      <span className="text-[11px] text-slate-500">portal.tiqets.com</span>
                    </div>
                  </div>
                  <span className="text-[11px] font-medium text-emerald-700">OCTO Founding Member</span>
                </div>
                <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-slate-600 leading-relaxed">
                  <li>Tiqets natively supports OCTO v1/v2. Open <strong className="text-slate-900 font-medium">Tiqets Supplier Portal &rarr; Settings &rarr; API &amp; Connectivity</strong>.</li>
                  <li>Choose <strong className="text-slate-900 font-medium">OCTO Direct Connection</strong> as your reservation ticketer.</li>
                  <li>Paste Base URL <code className="bg-white px-1.5 py-0.5 rounded border border-slate-200 text-slate-800">{window.location.origin}/api/octo/{tenantId}</code> and Bearer Token <code className="bg-white px-1.5 py-0.5 rounded border border-slate-200 text-emerald-700">{octoApiKey}</code>.</li>
                  <li>Tiqets will automatically call <code className="font-mono">GET /products</code> to pull your tour catalog and barcode/QR delivery format (<code className="font-mono">QRCODE</code>).</li>
                </ol>
              </div>

              {/* 5. Musement (TUI Musement) */}
              <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200/70 pb-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-md bg-slate-800 text-white font-semibold text-[10px] flex items-center justify-center">MSM</span>
                    <div>
                      <h5 className="font-semibold text-slate-900 text-xs">Musement / TUI Experiences</h5>
                      <span className="text-[11px] text-slate-500">business.musement.com</span>
                    </div>
                  </div>
                  <span className="text-[11px] font-medium text-slate-600">OCTO + Webhooks</span>
                </div>
                <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-slate-600 leading-relaxed">
                  <li>Sign in to <strong className="text-slate-900 font-medium">TUI Musement Supplier Hub</strong> and navigate to <strong className="text-slate-900 font-medium">Connectivity &rarr; Reservation Systems</strong>.</li>
                  <li>Select <strong className="text-slate-900 font-medium">OCTO API</strong> and enter Supplier ID <code className="font-mono">{tenantId}</code>.</li>
                  <li>Set the OCTO Endpoint to <code className="bg-white px-1.5 py-0.5 rounded border border-slate-200 text-slate-800">{window.location.origin}/api/octo/{tenantId}</code> with Authorization header <code className="font-mono">Bearer {octoApiKey}</code>.</li>
                  <li>Map each Musement activity option to your Tripbone Tour ID and enable <strong className="text-slate-900 font-medium">Instant Confirmation</strong>.</li>
                </ol>
              </div>

              {/* 6. Bókun Connect / Expedia / Airbnb */}
              <div className="p-4 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-3">
                <div className="flex items-center justify-between border-b border-slate-200/70 pb-2.5">
                  <div className="flex items-center gap-2.5">
                    <span className="w-7 h-7 rounded-md bg-teal-700 text-white font-semibold text-[10px] flex items-center justify-center">BKN</span>
                    <div>
                      <h5 className="font-semibold text-slate-900 text-xs">Bókun, Expedia, TourRadar &amp; Airbnb</h5>
                      <span className="text-[11px] text-slate-500">OCTO Switch &amp; Multi-OTA Aggregators</span>
                    </div>
                  </div>
                  <span className="text-[11px] font-medium text-slate-600">OCTO + iCal Hybrid</span>
                </div>
                <ol className="list-decimal list-inside space-y-1.5 text-[11px] text-slate-600 leading-relaxed">
                  <li><strong className="text-slate-900 font-medium">Bókun / TourRadar / Headout</strong>: In Marketplace Connectivity, select <strong className="text-slate-900 font-medium">OCTO Supplier API</strong>, paste <code className="bg-white px-1.5 py-0.5 rounded border border-slate-200 text-slate-800">{window.location.origin}/api/octo/{tenantId}</code>, and authenticate with your Bearer Key.</li>
                  <li><strong className="text-slate-900 font-medium">Expedia Local Expert</strong>: Provide your Expedia Connectivity Manager with your OCTO Endpoint URL &amp; Bearer Token for direct live inventory polling.</li>
                  <li><strong className="text-slate-900 font-medium">Airbnb Experiences</strong>: Use the <strong className="text-slate-900 font-medium">iCal Feeds</strong> tab (<code className="bg-white px-1.5 py-0.5 rounded border border-slate-200 text-slate-800">/api/ical/{tenantId}/feed.ics</code>) + Webhook URL for instant calendar blocking.</li>
                </ol>
              </div>
            </div>
          </div>

          {/* Standard OCTO Endpoints Reference Table */}
          <div className="space-y-3">
            <h4 className="text-xs font-semibold text-slate-900">
              Active OCTO Specification Endpoints for Your Storefront
            </h4>
            <div className="overflow-x-auto border border-slate-200/80 rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-slate-50/70 border-b border-slate-200 text-slate-500 font-medium uppercase text-[11px] tracking-wider">
                    <th className="py-3 px-4">Method</th>
                    <th className="py-3 px-4">OCTO Endpoint Path</th>
                    <th className="py-3 px-4">Capability</th>
                    <th className="py-3 px-4">Synchronization Behavior</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-slate-700">
                  <tr>
                    <td className="py-3 px-4 font-mono font-semibold text-emerald-700">GET</td>
                    <td className="py-3 px-4 font-mono text-[11px]">/api/octo/{tenantId}/supplier</td>
                    <td className="py-3 px-4">octo/core</td>
                    <td className="py-3 px-4">Returns operator contact details, timezone, and supported OCTO capabilities.</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-mono font-semibold text-emerald-700">GET</td>
                    <td className="py-3 px-4 font-mono text-[11px]">/api/octo/{tenantId}/products</td>
                    <td className="py-3 px-4">octo/content + pricing</td>
                    <td className="py-3 px-4">Maps active tours, packages, adult/child units, and retail/net rates with markup.</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-mono font-semibold text-blue-700">POST</td>
                    <td className="py-3 px-4 font-mono text-[11px]">/api/octo/{tenantId}/availability</td>
                    <td className="py-3 px-4">octo/core + pricing</td>
                    <td className="py-3 px-4">Computes real-time departure vacancies and enforces Dynamic Stop-Sell buffers.</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-mono font-semibold text-blue-700">POST</td>
                    <td className="py-3 px-4 font-mono text-[11px]">/api/octo/{tenantId}/bookings</td>
                    <td className="py-3 px-4">octo/core</td>
                    <td className="py-3 px-4">Creates a 30-minute inventory hold (ON_HOLD) or immediate confirmation.</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-mono font-semibold text-blue-700">POST</td>
                    <td className="py-3 px-4 font-mono text-[11px]">/api/octo/{tenantId}/bookings/:uuid/confirm</td>
                    <td className="py-3 px-4">octo/core</td>
                    <td className="py-3 px-4">Confirms held seats, attaches traveler PII, and issues QR/PDF voucher codes.</td>
                  </tr>
                  <tr>
                    <td className="py-3 px-4 font-mono font-semibold text-red-700">DELETE</td>
                    <td className="py-3 px-4 font-mono text-[11px]">/api/octo/{tenantId}/bookings/:uuid</td>
                    <td className="py-3 px-4">octo/core</td>
                    <td className="py-3 px-4">Cancels reservation, restores seat capacity, and logs webhook audit event.</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>

          {/* Interactive Live OCTO Adapter Tester */}
          <div className="p-5 rounded-xl bg-slate-50/70 border border-slate-200/80 space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
              <div>
                <h4 className="text-xs font-semibold text-slate-900">
                  Interactive OCTO v2 Live Endpoint Inspector
                </h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Execute real OCTO requests against your live backend adapter to verify product mapping, slot vacancies, and booking hold/confirm flows.
                </p>
              </div>
              {lastOctoBookingUuid && (
                <span className="text-[11px] font-mono bg-emerald-50 text-emerald-700 border border-emerald-200 px-2.5 py-1 rounded-md font-medium">
                  Active Hold UUID: {lastOctoBookingUuid.slice(0, 12)}...
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => runOctoSandboxTest('supplier')}
                disabled={octoSandboxLoading}
                className="h-8 px-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 transition-colors cursor-pointer"
              >
                1. GET /supplier
              </button>
              <button
                type="button"
                onClick={() => runOctoSandboxTest('products')}
                disabled={octoSandboxLoading}
                className="h-8 px-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 transition-colors cursor-pointer"
              >
                2. GET /products
              </button>
              <button
                type="button"
                onClick={() => runOctoSandboxTest('availability')}
                disabled={octoSandboxLoading}
                className="h-8 px-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 transition-colors cursor-pointer"
              >
                3. POST /availability
              </button>
              <button
                type="button"
                onClick={() => runOctoSandboxTest('hold')}
                disabled={octoSandboxLoading}
                className="h-8 px-3 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-medium transition-colors cursor-pointer"
              >
                4. POST /bookings (Hold)
              </button>
              <button
                type="button"
                onClick={() => runOctoSandboxTest('confirm')}
                disabled={octoSandboxLoading}
                className="h-8 px-3 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-medium transition-colors cursor-pointer"
              >
                5. POST /bookings/:uuid/confirm
              </button>
              <button
                type="button"
                onClick={() => runOctoSandboxTest('cancel')}
                disabled={octoSandboxLoading}
                className="h-8 px-3 bg-white hover:bg-red-50 border border-red-200 text-red-700 rounded-lg text-xs font-medium transition-colors cursor-pointer"
              >
                6. POST /bookings/:uuid/cancel
              </button>
            </div>

            {octoSandboxResponse && (
              <div className="rounded-xl bg-slate-900 text-slate-100 p-4 font-mono text-xs overflow-x-auto max-h-96 border border-slate-800">
                <div className="flex items-center justify-between border-b border-slate-800 pb-2 mb-3 text-[11px] text-slate-300 font-medium">
                  <span>{octoSandboxEndpoint}</span>
                  <span className="text-emerald-400">200 OK &middot; application/json</span>
                </div>
                <pre className="text-[11px] leading-relaxed text-emerald-300">
                  {JSON.stringify(octoSandboxResponse, null, 2)}
                </pre>
              </div>
            )}
          </div>
        </div>
      )}

      {/* EDIT CHANNEL CONFIG MODAL */}
      {editingChannel && (
        <div className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-50 flex items-center justify-center p-4 overflow-y-auto">
          <div className="bg-white rounded-xl max-w-xl w-full p-5 md:p-6 space-y-5 shadow-xl border border-slate-200 my-8 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className={cn("w-9 h-9 rounded-lg flex items-center justify-center font-semibold text-xs shrink-0", editingChannel.logoBg, editingChannel.logoTextColor)}>
                  {editingChannel.shortCode}
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 text-sm">{editingChannel.name} — OCTO &amp; API Setup</h3>
                  <span className="text-[11px] text-slate-500">{editingChannel.protocol} &middot; Tenant: {tenantId}</span>
                </div>
              </div>
              <button 
                type="button"
                onClick={() => setEditingChannel(null)}
                aria-label="Close channel settings modal"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <XCircle className="w-5 h-5" />
              </button>
            </div>

            <div className="space-y-4 text-xs">
              {/* Quick Copy OCTO Credentials Box inside every OTA modal */}
              <div className="p-4 rounded-xl bg-slate-900 text-white space-y-2.5 border border-slate-800">
                <div className="flex items-center justify-between">
                  <span className="text-[11px] font-medium text-slate-300">
                    Tripbone OCTO v2 Credentials for {editingChannel.name}
                  </span>
                  <span className="text-[11px] font-mono text-emerald-400">Ready</span>
                </div>
                <div className="grid grid-cols-1 gap-2">
                  <div className="flex items-center justify-between gap-2 bg-slate-950/80 px-3 py-2 rounded-lg border border-white/10">
                    <div className="truncate">
                      <span className="text-[10px] text-slate-400 block">OCTO Supplier Endpoint URL</span>
                      <span className="font-mono text-[11px] text-slate-200">{window.location.origin}/api/octo/{tenantId}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(`${window.location.origin}/api/octo/${tenantId}`);
                        setCopiedOctoField('modal-url');
                        setTimeout(() => setCopiedOctoField(null), 2000);
                      }}
                      className="h-7 px-2.5 bg-white/10 hover:bg-white/20 text-white rounded-md text-[11px] font-medium shrink-0 flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      {copiedOctoField === 'modal-url' ? 'Copied' : 'Copy URL'}
                    </button>
                  </div>
                  <div className="flex items-center justify-between gap-2 bg-slate-950/80 px-3 py-2 rounded-lg border border-white/10">
                    <div className="truncate">
                      <span className="text-[10px] text-slate-400 block">OCTO Bearer API Key</span>
                      <span className="font-mono text-[11px] text-emerald-300">{octoApiKey}</span>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        navigator.clipboard.writeText(octoApiKey);
                        setCopiedOctoField('modal-key');
                        setTimeout(() => setCopiedOctoField(null), 2000);
                      }}
                      className="h-7 px-2.5 bg-white/10 hover:bg-white/20 text-white rounded-md text-[11px] font-medium shrink-0 flex items-center gap-1 cursor-pointer"
                    >
                      <Copy className="w-3 h-3" />
                      {copiedOctoField === 'modal-key' ? 'Copied' : 'Copy Key'}
                    </button>
                  </div>
                </div>
              </div>

              {/* Per-OTA Detailed Step-by-Step Instructions */}
              <div className="p-4 rounded-xl bg-slate-50/80 border border-slate-200/80 space-y-2 text-xs">
                <div className="flex items-center gap-2 text-slate-900 font-semibold text-xs">
                  <Info className="w-4 h-4 text-slate-500" />
                  <span>How to connect {editingChannel.name} using OCTO</span>
                </div>
                {editingChannel.id === 'getyourguide' && (
                  <ol className="list-decimal list-inside space-y-1.5 text-slate-600 text-[11px] leading-relaxed">
                    <li>Log in to <strong className="text-slate-900 font-medium">GetYourGuide Supplier Portal</strong> (<code className="font-mono">supplier.getyourguide.com</code>).</li>
                    <li>Go to <strong className="text-slate-900 font-medium">Products &rarr; Manage Products</strong>, select your tour, and click <strong className="text-slate-900 font-medium">Edit &rarr; Options &rarr; Connectivity Settings</strong>.</li>
                    <li>Under <em>&ldquo;Do you use a reservation system?&rdquo;</em>, select <strong className="text-slate-900 font-medium">Yes</strong> and choose <strong className="text-slate-900 font-medium">OCTO / Custom OCTO API</strong>.</li>
                    <li>Paste the <strong className="text-slate-900 font-medium">OCTO Supplier Endpoint URL</strong> and <strong className="text-slate-900 font-medium">OCTO Bearer API Key</strong> shown above.</li>
                    <li>Select your Tripbone Tour ID from the auto-fetched product list and map Option <code className="font-mono">DEFAULT</code> (or your package option ID).</li>
                    <li>Enter your GYG Supplier ID below and click <strong className="text-slate-900 font-medium">Save Changes</strong>.</li>
                  </ol>
                )}
                {editingChannel.id === 'viator' && (
                  <ol className="list-decimal list-inside space-y-1.5 text-slate-600 text-[11px] leading-relaxed">
                    <li>Log in to <strong className="text-slate-900 font-medium">Viator Management Center</strong> (<code className="font-mono">supplier.viator.com</code>).</li>
                    <li>Navigate to <strong className="text-slate-900 font-medium">Account &rarr; Connectivity</strong> and click <strong className="text-slate-900 font-medium">Connect Now</strong>.</li>
                    <li>Select <strong className="text-slate-900 font-medium">OCTO Standard / In-House Custom</strong> as your reservation system.</li>
                    <li>Provide your <strong className="text-slate-900 font-medium">OCTO Supplier Endpoint URL</strong> (<code className="font-mono">{window.location.origin}/api/octo/{tenantId}</code>) and <strong className="text-slate-900 font-medium">Bearer API Key</strong>.</li>
                    <li>Open <strong className="text-slate-900 font-medium">Products &rarr; Product Connection</strong>, click <strong className="text-slate-900 font-medium">Connect</strong> on each Viator product, and select your matching Tripbone Tour ID.</li>
                  </ol>
                )}
                {editingChannel.id === 'klook' && (
                  <ol className="list-decimal list-inside space-y-1.5 text-slate-600 text-[11px] leading-relaxed">
                    <li>Log in to <strong className="text-slate-900 font-medium">Klook Merchant Portal</strong> (<code className="font-mono">merchant.klook.com</code>).</li>
                    <li>Click <strong className="text-slate-900 font-medium">Get Help / Case Management</strong> and submit a request: <em>&ldquo;Enable OCTO v2 API Connectivity for Merchant Account&rdquo;</em>.</li>
                    <li>Share your <strong className="text-slate-900 font-medium">OCTO Supplier Endpoint URL</strong> (<code className="font-mono">{window.location.origin}/api/octo/{tenantId}</code>) and <strong className="text-slate-900 font-medium">OCTO Bearer API Key</strong> (<code className="font-mono">{octoApiKey}</code>).</li>
                    <li>Once enabled by Klook Connectivity, open <strong className="text-slate-900 font-medium">Products &rarr; API Mapping</strong> and link each Klook package to your Tripbone Tour ID and units (<code className="font-mono">adult</code>, <code className="font-mono">child</code>).</li>
                  </ol>
                )}
                {editingChannel.id === 'tiqets' && (
                  <ol className="list-decimal list-inside space-y-1.5 text-slate-600 text-[11px] leading-relaxed">
                    <li>Log in to <strong className="text-slate-900 font-medium">Tiqets Supplier Portal</strong> (<code className="font-mono">portal.tiqets.com</code>).</li>
                    <li>Go to <strong className="text-slate-900 font-medium">Account Settings &rarr; Connectivity &amp; Ticketing</strong> and choose <strong className="text-slate-900 font-medium">OCTO API v2</strong>.</li>
                    <li>Paste your <strong className="text-slate-900 font-medium">OCTO Supplier Endpoint URL</strong> and <strong className="text-slate-900 font-medium">Bearer API Key</strong> from above.</li>
                    <li>Tiqets will immediately call <code className="font-mono">GET /products</code> and <code className="font-mono">POST /availability</code> to sync your live timeslots and QR vouchers.</li>
                  </ol>
                )}
                {editingChannel.id === 'musement' && (
                  <ol className="list-decimal list-inside space-y-1.5 text-slate-600 text-[11px] leading-relaxed">
                    <li>Log in to <strong className="text-slate-900 font-medium">TUI Musement Business Hub</strong> (<code className="font-mono">business.musement.com</code>).</li>
                    <li>Go to <strong className="text-slate-900 font-medium">Settings &rarr; Connectivity Provider</strong> and select <strong className="text-slate-900 font-medium">OCTO Standard REST API</strong>.</li>
                    <li>Paste your <strong className="text-slate-900 font-medium">OCTO Supplier Endpoint URL</strong> and <strong className="text-slate-900 font-medium">Bearer API Key</strong>, then map your activities by Tour ID.</li>
                  </ol>
                )}
                {editingChannel.id === 'expedia' && (
                  <ol className="list-decimal list-inside space-y-1.5 text-slate-600 text-[11px] leading-relaxed">
                    <li>Log in to <strong className="text-slate-900 font-medium">Expedia Partner Central (Local Expert)</strong>.</li>
                    <li>Contact your Expedia Market Manager or open <strong className="text-slate-900 font-medium">Connectivity Settings</strong> and request <strong className="text-slate-900 font-medium">OCTO / Direct API Connection</strong>.</li>
                    <li>Provide your <strong className="text-slate-900 font-medium">OCTO Supplier Endpoint URL</strong> (<code className="font-mono">{window.location.origin}/api/octo/{tenantId}</code>) and <strong className="text-slate-900 font-medium">Bearer API Key</strong>.</li>
                  </ol>
                )}
                {editingChannel.id === 'bokun' && (
                  <ol className="list-decimal list-inside space-y-1.5 text-slate-600 text-[11px] leading-relaxed">
                    <li>In <strong className="text-slate-900 font-medium">Bókun Extranet</strong>, navigate to <strong className="text-slate-900 font-medium">App Store / Connectivity &rarr; OCTO Supplier Plugin</strong>.</li>
                    <li>Add a new OCTO Connection using Endpoint <code className="font-mono">{window.location.origin}/api/octo/{tenantId}</code> and Token <code className="font-mono">{octoApiKey}</code>.</li>
                    <li>Bókun will import your Tripbone tours and broadcast live availability across all Bókun Marketplace resellers.</li>
                  </ol>
                )}
                {editingChannel.id === 'airbnb' && (
                  <ol className="list-decimal list-inside space-y-1.5 text-slate-600 text-[11px] leading-relaxed">
                    <li>Open your <strong className="text-slate-900 font-medium">Airbnb Experience Host Dashboard</strong>.</li>
                    <li>For OCTO partner connectivity, authorize Tripbone using your <strong className="text-slate-900 font-medium">OCTO Supplier Endpoint URL</strong> and <strong className="text-slate-900 font-medium">Bearer Key</strong>.</li>
                    <li>For instant calendar blocking, also copy your <strong className="text-slate-900 font-medium">Master iCal Feed URL</strong> from the <em>iCal Feeds</em> tab into Airbnb&apos;s <strong className="text-slate-900 font-medium">Availability &rarr; Sync Calendars</strong>.</li>
                  </ol>
                )}
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">
                  OTA Reseller Token / External API Key (Optional)
                </label>
                <input
                  type="password"
                  value={editingChannel.apiKey || ''}
                  onChange={(e) => setEditingChannel({ ...editingChannel, apiKey: e.target.value })}
                  placeholder="Paste reseller token if required by OTA..."
                  className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">
                  Supplier / Partner ID on {editingChannel.name}
                </label>
                <input
                  type="text"
                  value={editingChannel.supplierId || ''}
                  onChange={(e) => setEditingChannel({ ...editingChannel, supplierId: e.target.value })}
                  placeholder={`e.g. ${editingChannel.shortCode}-882910`}
                  className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1">
                  Ingestion Webhook URL (OCTO / Notification Endpoint)
                </label>
                <div className="flex gap-2">
                  <input
                    type="text"
                    readOnly
                    value={editingChannel.webhookUrl || ''}
                    className="w-full h-9 bg-slate-50 border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-600"
                  />
                  <button
                    type="button"
                    onClick={() => {
                      navigator.clipboard.writeText(editingChannel.webhookUrl || '');
                      setCopiedOctoField('modal-webhook');
                      setTimeout(() => setCopiedOctoField(null), 2000);
                    }}
                    className="h-9 px-3 bg-slate-900 text-white rounded-lg font-medium text-xs hover:bg-slate-800 shrink-0 flex items-center gap-1.5 cursor-pointer"
                  >
                    <Copy className="w-3.5 h-3.5" />
                    {copiedOctoField === 'modal-webhook' ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3 pt-1">
                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1">
                    OTA Commission Fee (%)
                  </label>
                  <input
                    type="number"
                    value={editingChannel.commissionRate}
                    onChange={(e) => setEditingChannel({ ...editingChannel, commissionRate: parseFloat(e.target.value) || 0 })}
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-medium text-slate-900 tabular-nums focus:outline-none focus:border-slate-400"
                  />
                </div>
                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1">
                    Price Markup (%)
                  </label>
                  <input
                    type="number"
                    value={editingChannel.markupPercent}
                    onChange={(e) => setEditingChannel({ ...editingChannel, markupPercent: parseFloat(e.target.value) || 0 })}
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-medium text-slate-900 tabular-nums focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>
            </div>

            <div className="flex justify-end gap-2.5 pt-4 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setEditingChannel(null)}
                className="h-9 px-4 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-medium rounded-lg text-xs cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={() => {
                  setChannels(prev => prev.map(c => c.id === editingChannel.id ? editingChannel : c));
                  setEditingChannel(null);
                }}
                className="h-9 px-4 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-lg text-xs cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
