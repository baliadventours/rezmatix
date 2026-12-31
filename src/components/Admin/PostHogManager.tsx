import React, { useState, useEffect } from 'react';
import { 
  Activity, 
  CheckCircle2, 
  RefreshCw, 
  ExternalLink, 
  Zap, 
  ShieldCheck, 
  Eye, 
  Play, 
  Copy, 
  Video, 
  Layers, 
  Settings, 
  Sliders, 
  Check, 
  AlertTriangle,
  Globe,
  Radio,
  RadioTower,
  Cpu
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { db } from '../../lib/firebase';
import { doc, getDoc, setDoc } from '@/src/lib/firebase';
import { useTenant } from '../../lib/TenantContext';
import { 
  getPostHogConfig, 
  updateTenantPostHog, 
  isPostHogReady, 
  recordedPostHogEvents, 
  trackPostHogEvent,
  trackPostHogPageView,
  trackPostHogTourView,
  trackPostHogBeginCheckout,
  trackPostHogPurchase,
  RecordedPostHogEvent
} from '../../lib/posthog';

export default function PostHogManager() {
  const { tenantId } = useTenant();

  const [apiKey, setApiKey] = useState('');
  const [apiHost, setApiHost] = useState('https://us.i.posthog.com');
  const [enabled, setEnabled] = useState(true);
  const [autocapture, setAutocapture] = useState(true);
  const [sessionRecording, setSessionRecording] = useState(true);
  const [maskInputs, setMaskInputs] = useState(true);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [copiedText, setCopiedText] = useState<string | null>(null);

  // Live event stream
  const [events, setEvents] = useState<RecordedPostHogEvent[]>([]);
  const [testEventType, setTestEventType] = useState<'pageview' | 'tour' | 'checkout' | 'purchase'>('pageview');

  // Load existing settings
  useEffect(() => {
    const loadSettings = async () => {
      try {
        const docId = tenantId || 'general';
        const snap = await getDoc(doc(db, 'settings', docId));
        if (snap.exists()) {
          const data = snap.data();
          const key = data.posthogKey || (import.meta.env.VITE_POSTHOG_KEY as string) || '';
          const host = data.posthogHost || (import.meta.env.VITE_POSTHOG_HOST as string) || 'https://us.i.posthog.com';
          setApiKey(key);
          setApiHost(host);
          setEnabled(typeof data.posthogEnabled === 'boolean' ? data.posthogEnabled : true);
          setAutocapture(typeof data.posthogAutocapture === 'boolean' ? data.posthogAutocapture : true);
          setSessionRecording(typeof data.posthogSessionRecording === 'boolean' ? data.posthogSessionRecording : true);
          setMaskInputs(typeof data.posthogMaskInputs === 'boolean' ? data.posthogMaskInputs : true);

          // Update active memory config
          updateTenantPostHog(tenantId, {
            apiKey: key,
            apiHost: host,
            enabled: data.posthogEnabled !== false,
            autocapture: data.posthogAutocapture !== false,
            disableSessionRecording: data.posthogSessionRecording === false,
            maskAllInputs: data.posthogMaskInputs !== false
          });
        } else {
          // Fallback to env
          const envKey = (import.meta.env.VITE_POSTHOG_KEY as string) || '';
          const envHost = (import.meta.env.VITE_POSTHOG_HOST as string) || 'https://us.i.posthog.com';
          setApiKey(envKey);
          setApiHost(envHost);
        }
      } catch (err) {
        console.warn('PostHogManager: error fetching settings:', err);
      } finally {
        setLoading(false);
      }
    };

    loadSettings();
    setEvents([...recordedPostHogEvents]);

    const handleLogged = () => {
      setEvents([...recordedPostHogEvents]);
    };

    window.addEventListener('posthog-event-logged', handleLogged);
    return () => {
      window.removeEventListener('posthog-event-logged', handleLogged);
    };
  }, [tenantId]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSaveSuccess(false);

    try {
      const docId = tenantId || 'general';
      const docRef = doc(db, 'settings', docId);

      await setDoc(docRef, {
        posthogKey: apiKey.trim(),
        posthogHost: apiHost.trim(),
        posthogEnabled: enabled,
        posthogAutocapture: autocapture,
        posthogSessionRecording: sessionRecording,
        posthogMaskInputs: maskInputs,
        updatedAt: new Date().toISOString()
      }, { merge: true });

      // Live reload SDK
      await updateTenantPostHog(tenantId, {
        apiKey: apiKey.trim(),
        apiHost: apiHost.trim(),
        enabled,
        autocapture,
        disableSessionRecording: !sessionRecording,
        maskAllInputs: maskInputs
      });

      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 3500);
    } catch (err) {
      console.error('Failed to save PostHog configuration:', err);
      alert('Failed to save PostHog configuration. Please check your network connection.');
    } finally {
      setSaving(false);
    }
  };

  const handleCopy = (text: string, id: string) => {
    navigator.clipboard.writeText(text);
    setCopiedText(id);
    setTimeout(() => setCopiedText(null), 2000);
  };

  const fireTestEvent = () => {
    if (testEventType === 'pageview') {
      trackPostHogPageView('/tours/nusa-penida-ultimate', {
        test_event: true,
        source: 'admin_debugger'
      });
    } else if (testEventType === 'tour') {
      trackPostHogTourView({
        id: 'tour_test_123',
        title: 'Nusa Penida Ultimate Day Tour',
        price: 850000,
        category: 'Island Adventure',
        location: 'Nusa Penida, Bali'
      });
    } else if (testEventType === 'checkout') {
      trackPostHogBeginCheckout({
        tourId: 'tour_test_123',
        tourTitle: 'Nusa Penida Ultimate Day Tour',
        totalPrice: 1700000,
        currency: 'IDR',
        paxCount: 2,
        step: 1
      });
    } else if (testEventType === 'purchase') {
      trackPostHogPurchase({
        bookingId: `BK-${Date.now().toString().slice(-6)}`,
        totalAmount: 1700000,
        currency: 'IDR',
        tourTitle: 'Nusa Penida Ultimate Day Tour',
        customerEmail: 'guest@example.com',
        paymentMethod: 'Stripe'
      });
    }
  };

  const isConfigured = !!apiKey.trim();
  const isHostEU = apiHost.includes('eu.i.posthog.com') || apiHost.includes('eu.posthog.com');
  const posthogDashboardUrl = isHostEU 
    ? 'https://eu.posthog.com' 
    : 'https://us.posthog.com';

  return (
    <div className="space-y-6">
      {/* Top Banner & Status Card */}
      <div className="bg-white rounded-xl p-6 border border-slate-200/80 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="h-10 w-10 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-base font-semibold text-slate-900 tracking-tight">
                  PostHog product analytics & session replay
                </h2>
                <span className={`text-[11px] font-medium px-2 py-0.5 rounded-md border inline-flex items-center gap-1.5 ${
                  isConfigured && enabled
                    ? 'bg-emerald-50 text-emerald-700 border-emerald-200/70'
                    : isConfigured && !enabled
                    ? 'bg-amber-50 text-amber-700 border-amber-200/70'
                    : 'bg-slate-100 text-slate-600 border-slate-200'
                }`}>
                  <span className={`h-1.5 w-1.5 rounded-full ${
                    isConfigured && enabled ? 'bg-emerald-500' : 'bg-slate-400'
                  }`} />
                  {isConfigured && enabled ? 'Connected' : isConfigured ? 'Paused' : 'Not configured'}
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1 leading-relaxed max-w-2xl">
                Capture storefront interactions, conversion bottlenecks, and session replays to inspect how travelers navigate your tours and checkout.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start lg:self-center">
            <a
              href={posthogDashboardUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 h-9 px-3.5 rounded-lg text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 transition-colors cursor-pointer"
            >
              <span>Open PostHog</span>
              <ExternalLink className="w-3.5 h-3.5 text-slate-400" />
            </a>
          </div>
        </div>

        {/* Feature Highlights Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 mt-5 pt-5 border-t border-slate-200/80">
          <div className="p-3.5 rounded-lg bg-slate-50/70 border border-slate-200/80 flex items-start gap-3">
            <div className="p-2 rounded-lg bg-white border border-slate-200/80 text-slate-700 shrink-0">
              <Video className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-semibold text-slate-900">Session replay & heatmaps</h4>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-normal">
                Review guest session recordings across desktop and mobile devices.
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50/70 border border-slate-200/80 flex items-start gap-3">
            <div className="p-2 rounded-lg bg-white border border-slate-200/80 text-slate-700 shrink-0">
              <Zap className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-semibold text-slate-900">Autocapture events</h4>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-normal">
                Zero-code capture of button clicks, tour card taps, and scroll depth.
              </p>
            </div>
          </div>

          <div className="p-3.5 rounded-lg bg-slate-50/70 border border-slate-200/80 flex items-start gap-3">
            <div className="p-2 rounded-lg bg-white border border-slate-200/80 text-slate-700 shrink-0">
              <ShieldCheck className="w-4 h-4" />
            </div>
            <div>
              <h4 className="text-xs font-semibold text-slate-900">Privacy & PII safe</h4>
              <p className="text-[11px] text-slate-500 mt-0.5 leading-normal">
                Automatic masking of passwords, payment fields, and sensitive guest inputs.
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Main Settings & Test Sandbox Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left 7 Cols: Configuration Form */}
        <div className="lg:col-span-7 bg-white rounded-xl p-6 border border-slate-200/80 shadow-2xs space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200/80 pb-4">
            <div className="flex items-center gap-2">
              <Settings className="w-4 h-4 text-slate-500" />
              <h3 className="text-sm font-semibold text-slate-900">Credentials & ingestion region</h3>
            </div>
            <span className="text-[11px] text-slate-500">Scoped per tenant</span>
          </div>

          <form onSubmit={handleSave} className="space-y-5">
            {/* Project API Key */}
            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <label className="text-xs font-medium text-slate-700">
                  Project API key <span className="text-rose-500">*</span>
                </label>
                <a
                  href={`${posthogDashboardUrl}/project/settings`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[11px] text-slate-600 hover:text-slate-900 font-medium inline-flex items-center gap-1"
                >
                  <span>Where to find this</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              </div>
              <input
                type="text"
                placeholder="phc_xxxxxxxxxxxxxxxxxxxxxxxxxxxx"
                value={apiKey}
                onChange={(e) => setApiKey(e.target.value)}
                className="w-full h-9 px-3 text-xs font-mono rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 bg-white"
              />
              <p className="text-[11px] text-slate-500">
                Found in PostHog under <strong>Project Settings &gt; Project API Key</strong> (starts with <code className="font-mono text-slate-700">phc_</code>).
              </p>
            </div>

            {/* Ingestion Host */}
            <div className="space-y-2">
              <label className="text-xs font-medium text-slate-700">
                Ingestion region / API host
              </label>
              
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => setApiHost('https://us.i.posthog.com')}
                  className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                    apiHost === 'https://us.i.posthog.com'
                      ? 'border-slate-900 bg-slate-50 text-slate-900'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="text-xs font-semibold">US Cloud</span>
                    {apiHost === 'https://us.i.posthog.com' && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-slate-900" />
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 font-mono">us.i.posthog.com</p>
                </button>

                <button
                  type="button"
                  onClick={() => setApiHost('https://eu.i.posthog.com')}
                  className={`p-3 rounded-lg border text-left transition-colors cursor-pointer ${
                    apiHost === 'https://eu.i.posthog.com'
                      ? 'border-slate-900 bg-slate-50 text-slate-900'
                      : 'border-slate-200 hover:bg-slate-50 text-slate-600'
                  }`}
                >
                  <div className="flex items-center justify-between mb-0.5">
                    <span className="text-xs font-semibold">EU Cloud (GDPR)</span>
                    {apiHost === 'https://eu.i.posthog.com' && (
                      <CheckCircle2 className="w-3.5 h-3.5 text-slate-900" />
                    )}
                  </div>
                  <p className="text-[11px] text-slate-500 font-mono">eu.i.posthog.com</p>
                </button>
              </div>

              {/* Custom Host input */}
              <div className="pt-1">
                <input
                  type="text"
                  placeholder="https://us.i.posthog.com (or self-hosted domain)"
                  value={apiHost}
                  onChange={(e) => setApiHost(e.target.value)}
                  className="w-full h-9 px-3 text-xs font-mono rounded-lg border border-slate-200 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 bg-white"
                />
              </div>
            </div>

            {/* Feature Toggles */}
            <div className="space-y-3 pt-4 border-t border-slate-200/80">
              <label className="text-xs font-semibold text-slate-900 block">
                Capture preferences
              </label>

              <div className="space-y-2">
                <label className="flex items-center justify-between p-3 rounded-lg border border-slate-200/80 hover:bg-slate-50/60 cursor-pointer transition-colors">
                  <div>
                    <span className="text-xs font-medium text-slate-900 block">Enable PostHog tracking</span>
                    <span className="text-[11px] text-slate-500">Stream events, pageviews, and custom funnel analytics.</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={enabled}
                    onChange={(e) => setEnabled(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between p-3 rounded-lg border border-slate-200/80 hover:bg-slate-50/60 cursor-pointer transition-colors">
                  <div>
                    <span className="text-xs font-medium text-slate-900 block">Session replay</span>
                    <span className="text-[11px] text-slate-500">Record visitor cursor movements, taps, and screen sessions.</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={sessionRecording}
                    onChange={(e) => setSessionRecording(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between p-3 rounded-lg border border-slate-200/80 hover:bg-slate-50/60 cursor-pointer transition-colors">
                  <div>
                    <span className="text-xs font-medium text-slate-900 block">Autocapture interactions</span>
                    <span className="text-[11px] text-slate-500">Automatically record button clicks, dropdowns, and form submits.</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={autocapture}
                    onChange={(e) => setAutocapture(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900 cursor-pointer"
                  />
                </label>

                <label className="flex items-center justify-between p-3 rounded-lg border border-slate-200/80 hover:bg-slate-50/60 cursor-pointer transition-colors">
                  <div>
                    <span className="text-xs font-medium text-slate-900 block">Strict input masking (PII protection)</span>
                    <span className="text-[11px] text-slate-500">Obfuscate payment details, passwords, and phone numbers in replays.</span>
                  </div>
                  <input
                    type="checkbox"
                    checked={maskInputs}
                    onChange={(e) => setMaskInputs(e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900 cursor-pointer"
                  />
                </label>
              </div>
            </div>

            {/* Action Bar */}
            <div className="pt-4 flex items-center justify-between gap-3 border-t border-slate-200/80">
              <div className="text-xs">
                {saveSuccess && (
                  <span className="text-emerald-700 font-medium flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    Settings saved and SDK reloaded.
                  </span>
                )}
              </div>

              <button
                type="submit"
                disabled={saving}
                className="h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors cursor-pointer disabled:opacity-50 inline-flex items-center gap-1.5"
              >
                {saving ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Saving...</span>
                  </>
                ) : (
                  <>
                    <Check className="w-3.5 h-3.5" />
                    <span>Save settings</span>
                  </>
                )}
              </button>
            </div>
          </form>
        </div>

        {/* Right 5 Cols: Live Event Sandbox & Recent Activity */}
        <div className="lg:col-span-5 space-y-5">
          {/* Test Event Sandbox */}
          <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
              <div className="flex items-center gap-2">
                <Play className="w-4 h-4 text-slate-600" />
                <h3 className="text-sm font-semibold text-slate-900">Event sandbox</h3>
              </div>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-md bg-slate-100 text-slate-600">
                Verifier
              </span>
            </div>

            <p className="text-xs text-slate-500">
              Send a sample event payload to verify PostHog ingestion:
            </p>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => setTestEventType('pageview')}
                className={`p-2.5 rounded-lg border text-xs font-medium text-left transition-colors cursor-pointer ${
                  testEventType === 'pageview'
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                Pageview
              </button>

              <button
                type="button"
                onClick={() => setTestEventType('tour')}
                className={`p-2.5 rounded-lg border text-xs font-medium text-left transition-colors cursor-pointer ${
                  testEventType === 'tour'
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                View tour
              </button>

              <button
                type="button"
                onClick={() => setTestEventType('checkout')}
                className={`p-2.5 rounded-lg border text-xs font-medium text-left transition-colors cursor-pointer ${
                  testEventType === 'checkout'
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                Begin checkout
              </button>

              <button
                type="button"
                onClick={() => setTestEventType('purchase')}
                className={`p-2.5 rounded-lg border text-xs font-medium text-left transition-colors cursor-pointer ${
                  testEventType === 'purchase'
                    ? 'bg-slate-900 border-slate-900 text-white'
                    : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-50'
                }`}
              >
                Complete booking
              </button>
            </div>

            <button
              type="button"
              onClick={fireTestEvent}
              className="w-full h-9 px-4 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium transition-colors cursor-pointer flex items-center justify-center gap-1.5"
            >
              <Zap className="w-3.5 h-3.5" />
              <span>Send test event</span>
            </button>
          </div>

          {/* Real-time Event Inspector */}
          <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-2xs space-y-3">
            <div className="flex items-center justify-between border-b border-slate-200/80 pb-3">
              <div className="flex items-center gap-2">
                <RadioTower className="w-4 h-4 text-slate-600" />
                <h3 className="text-sm font-semibold text-slate-900">Session event log</h3>
              </div>
              <span className="text-[11px] text-slate-500 font-mono tabular-nums">
                {events.length} captured
              </span>
            </div>

            {events.length === 0 ? (
              <div className="text-center py-8 space-y-2">
                <Activity className="w-7 h-7 text-slate-300 mx-auto" />
                <p className="text-xs text-slate-500">
                  No events logged in this session yet. Navigate the site or send a test event above.
                </p>
              </div>
            ) : (
              <div className="max-h-[320px] overflow-y-auto space-y-2 pr-1">
                {events.slice(0, 15).map((ev, idx) => (
                  <div
                    key={`ev-${idx}`}
                    className="p-2.5 rounded-lg border border-slate-200/80 bg-slate-50/70 text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="font-semibold text-slate-900 font-mono text-[11px] truncate">
                        {ev.name}
                      </span>
                      <span className="text-[10px] text-slate-500 shrink-0 tabular-nums">
                        {ev.timestamp}
                      </span>
                    </div>
                    {ev.properties && Object.keys(ev.properties).length > 0 && (
                      <div className="text-[10px] text-slate-600 font-mono bg-white p-1.5 rounded border border-slate-200/80 max-h-20 overflow-x-auto truncate">
                        {JSON.stringify(ev.properties)}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
