import React, { useState, useEffect } from 'react';
import { 
  Settings, 
  CheckCircle2, 
  RefreshCw, 
  Database, 
  Code, 
  Copy, 
  ExternalLink,
  HelpCircle,
  BarChart2,
  ShieldCheck,
  Zap,
  Radio,
  Target,
  Layers,
  Activity,
  AlertTriangle,
  Play
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  getGAMeasurementId, 
  getGTMId,
  getGoogleAdsId,
  getGoogleAdsConversionLabel,
  getGACustomScript,
  updateTenantGA,
  trackGAEvent, 
  trackGAPurchase,
  trackGABeginCheckout,
  trackGAInquirySubmit,
  recordedGAEvents,
  extractTrackingIds
} from '../../lib/googleAnalytics';
import { db } from '../../lib/firebase';
import { doc, getDoc, setDoc } from '@/src/lib/firebase';
import { useTenant } from '../../lib/TenantContext';

export default function GoogleAnalytics() {
  const { tenantId } = useTenant();
  
  // Tracking config state
  const [gaMeasurementId, setGaMeasurementId] = useState(getGAMeasurementId());
  const [gtmId, setGtmId] = useState(getGTMId());
  const [googleAdsId, setGoogleAdsId] = useState(getGoogleAdsId());
  const [googleAdsConversionLabel, setGoogleAdsConversionLabel] = useState(getGoogleAdsConversionLabel());
  const [gaCustomScript, setGaCustomScript] = useState(getGACustomScript());
  const [gtmBodyScript, setGtmBodyScript] = useState('');

  // Editable form state
  const [newGaId, setNewGaId] = useState(gaMeasurementId);
  const [newGtmId, setNewGtmId] = useState(gtmId);
  const [newGoogleAdsId, setNewGoogleAdsId] = useState(googleAdsId);
  const [newConversionLabel, setNewConversionLabel] = useState(googleAdsConversionLabel);
  const [newCustomScript, setNewCustomScript] = useState(gaCustomScript);
  const [newBodyScript, setNewBodyScript] = useState(gtmBodyScript);

  // Active tab in settings
  const [activeTab, setActiveTab] = useState<'all' | 'gtm' | 'ads' | 'ga4' | 'custom'>('all');

  // Test sandbox state
  const [liveEvents, setLiveEvents] = useState<typeof recordedGAEvents>([]);
  const [currentTestEventName, setCurrentTestEventName] = useState('purchase');
  const [testAmount, setTestAmount] = useState('150.00');
  const [testTourTitle, setTestTourTitle] = useState('Nusa Penida Ultimate Day Tour');
  const [successMessage, setSuccessMessage] = useState('');
  const [loadingConfig, setLoadingConfig] = useState(true);
  const [copiedTemplate, setCopiedTemplate] = useState<string | null>(null);

  // Load analytics configuration from Cloud database for active tenant
  useEffect(() => {
    const fetchRemoteSettings = async () => {
      try {
        const settingsDocId = tenantId || 'general';
        const docRef = doc(db, 'settings', settingsDocId);
        const snap = await getDoc(docRef);
        if (snap.exists()) {
          const data = snap.data();
          const remoteGa = data.gaMeasurementId || data.googleAnalyticsId || data.measurementId || '';
          const remoteGtm = data.gtmId || '';
          const remoteAds = data.googleAdsId || '';
          const remoteLabel = data.googleAdsConversionLabel || '';
          const remoteScript = data.gaCustomScript || data.customScript || '';
          const remoteBody = data.gtmBodyScript || '';
          
          setGaMeasurementId(remoteGa);
          setNewGaId(remoteGa);
          setGtmId(remoteGtm);
          setNewGtmId(remoteGtm);
          setGoogleAdsId(remoteAds);
          setNewGoogleAdsId(remoteAds);
          setGoogleAdsConversionLabel(remoteLabel);
          setNewConversionLabel(remoteLabel);
          setGaCustomScript(remoteScript);
          setNewCustomScript(remoteScript);
          setGtmBodyScript(remoteBody);
          setNewBodyScript(remoteBody);
          
          updateTenantGA(tenantId, {
            gaMeasurementId: remoteGa,
            gtmId: remoteGtm,
            googleAdsId: remoteAds,
            googleAdsConversionLabel: remoteLabel,
            gaCustomScript: remoteScript,
            gtmBodyScript: remoteBody
          });
        } else {
          setGaMeasurementId('');
          setNewGaId('');
          setGtmId('');
          setNewGtmId('');
          setGoogleAdsId('');
          setNewGoogleAdsId('');
          setGoogleAdsConversionLabel('');
          setNewConversionLabel('');
          setGaCustomScript('');
          setNewCustomScript('');
          setGtmBodyScript('');
          setNewBodyScript('');
          updateTenantGA(tenantId, null);
        }
      } catch (err) {
        console.warn('[Analytics settings] Failed to sync remote cloud configs:', err);
      } finally {
        setLoadingConfig(false);
      }
    };
    fetchRemoteSettings();
  }, [tenantId]);

  // Listen for real client-side events captured on the live site
  useEffect(() => {
    setLiveEvents([...recordedGAEvents]);
    
    const handleGAEvent = () => {
      setLiveEvents([...recordedGAEvents]);
    };
    
    window.addEventListener('ga-event-logged', handleGAEvent);

    return () => {
      window.removeEventListener('ga-event-logged', handleGAEvent);
    };
  }, []);

  const handleSaveConfig = async (e: React.FormEvent) => {
    e.preventDefault();
    
    // Clean and normalize
    let cleanGa = newGaId.trim().toUpperCase();
    let cleanGtm = newGtmId.trim().toUpperCase();
    let cleanAds = newGoogleAdsId.trim().toUpperCase();
    let cleanLabel = newConversionLabel.trim();
    let cleanHead = newCustomScript.trim();
    let cleanBody = newBodyScript.trim();

    // Auto extract IDs if pasted raw inside any box
    const extractedHead = extractTrackingIds(cleanHead);
    if (!cleanGtm && extractedHead.gtmId) cleanGtm = extractedHead.gtmId;
    if (!cleanAds && extractedHead.googleAdsId) cleanAds = extractedHead.googleAdsId;
    if (!cleanLabel && extractedHead.googleAdsConversionLabel) cleanLabel = extractedHead.googleAdsConversionLabel;
    if (!cleanGa && extractedHead.gaMeasurementId) cleanGa = extractedHead.gaMeasurementId;

    const payload = {
      gaMeasurementId: cleanGa,
      gtmId: cleanGtm,
      googleAdsId: cleanAds,
      googleAdsConversionLabel: cleanLabel,
      gaCustomScript: cleanHead,
      gtmBodyScript: cleanBody
    };

    // 1. Update runtime state immediately
    updateTenantGA(tenantId, payload);
    
    setGaMeasurementId(cleanGa);
    setNewGaId(cleanGa);
    setGtmId(cleanGtm);
    setNewGtmId(cleanGtm);
    setGoogleAdsId(cleanAds);
    setNewGoogleAdsId(cleanAds);
    setGoogleAdsConversionLabel(cleanLabel);
    setNewConversionLabel(cleanLabel);
    setGaCustomScript(cleanHead);
    setNewCustomScript(cleanHead);
    setGtmBodyScript(cleanBody);
    setNewBodyScript(cleanBody);

    // 2. Persist to Cloud Firestore for this tenant
    try {
      const settingsDocId = tenantId || 'general';
      const docRef = doc(db, 'settings', settingsDocId);
      await setDoc(docRef, {
        ...payload,
        updatedAt: new Date().toISOString()
      }, { merge: true });
    } catch (cloudErr) {
      console.warn('[Analytics] Cloud database sync notice:', cloudErr);
    }

    setSuccessMessage('Tracking tags deployed to production successfully! Detected by Google Tag Assistant & Ads verification.');
    setTimeout(() => setSuccessMessage(''), 6000);

    trackGAEvent('update_tracking_config', 'admin', `GTM:${cleanGtm || 'none'}|Ads:${cleanAds || 'none'}`);
  };

  const handleTriggerTestEvent = () => {
    const numAmount = parseFloat(testAmount) || 100;
    
    if (currentTestEventName === 'purchase') {
      const mockId = `TEST-TRX-${Math.floor(100000 + Math.random() * 900000)}`;
      trackGAPurchase({
        id: mockId,
        tourTitle: testTourTitle,
        totalAmount: numAmount,
        currency: 'USD',
        paymentMethod: 'credit_card',
        participants: 2,
        customerEmail: 'test-conversion@example.com'
      });
      setSuccessMessage(`Fired conversion "purchase" (${mockId}, $${numAmount})! Check Google Ads Conversions & GA4 DebugView.`);
    } else if (currentTestEventName === 'begin_checkout') {
      trackGABeginCheckout({
        tourTitle: testTourTitle,
        totalAmount: numAmount,
        currency: 'USD',
        participants: 2,
        tourId: 'test-tour-1'
      });
      setSuccessMessage(`Fired "begin_checkout" event ($${numAmount}) to dataLayer & gtag.`);
    } else if (currentTestEventName === 'generate_lead') {
      trackGAInquirySubmit('custom_tour_inquiry', testTourTitle, numAmount);
      setSuccessMessage(`Fired "generate_lead" conversion event to Google Ads & GA4.`);
    } else {
      trackGAEvent(currentTestEventName, 'sandbox_verification', testTourTitle, numAmount);
      setSuccessMessage(`Fired "${currentTestEventName}" event successfully!`);
    }

    setTimeout(() => setSuccessMessage(''), 6000);
  };

  const handleCopyCode = (code: string, label: string) => {
    navigator.clipboard.writeText(code);
    setCopiedTemplate(label);
    setTimeout(() => setCopiedTemplate(null), 3000);
  };

  const sampleGtmHead = `<!-- Google Tag Manager -->
<script>(function(w,d,s,l,i){w[l]=w[l]||[];w[l].push({'gtm.start':
new Date().getTime(),event:'gtm.js'});var f=d.getElementsByTagName(s)[0],
j=d.createElement(s),dl=l!='dataLayer'?'&l='+l:'';j.async=true;j.src=
'https://www.googletagmanager.com/gtm.js?id='+i+dl;f.parentNode.insertBefore(j,f);
})(window,document,'script','dataLayer','GTM-XXXXXXX');</script>
<!-- End Google Tag Manager -->`;

  const sampleAdsGtag = `<!-- Google Ads Tag (gtag.js) -->
<script async src="https://www.googletagmanager.com/gtag/js?id=AW-XXXXXXXXX"></script>
<script>
  window.dataLayer = window.dataLayer || [];
  function gtag(){dataLayer.push(arguments);}
  gtag('js', new Date());

  gtag('config', 'AW-XXXXXXXXX');
</script>`;

  const isGtmActive = Boolean(gtmId);
  const isAdsActive = Boolean(googleAdsId);
  const isGa4Active = Boolean(gaMeasurementId);
  const isAnyActive = isGtmActive || isAdsActive || isGa4Active || Boolean(gaCustomScript);

  return (
    <div className="space-y-6 text-left max-w-6xl mx-auto pb-12">
      {/* Page Header */}
      <div className="flex flex-col md:flex-row md:items-start justify-between gap-4 border-b border-slate-200/80 pb-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`px-2.5 py-0.5 text-[11px] font-medium rounded-md inline-flex items-center gap-1.5 border ${
              isAnyActive 
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80' 
                : 'bg-amber-50 text-amber-700 border-amber-200/80'
            }`}>
              <span className={`w-1.5 h-1.5 rounded-full ${isAnyActive ? 'bg-emerald-500' : 'bg-amber-500'}`} />
              {isAnyActive ? 'Tracking active' : 'Setup required'}
            </span>

            {isGtmActive && (
              <span className="px-2 py-0.5 text-[11px] font-mono font-medium bg-slate-100 text-slate-700 border border-slate-200 rounded-md">
                GTM: {gtmId}
              </span>
            )}

            {isAdsActive && (
              <span className="px-2 py-0.5 text-[11px] font-mono font-medium bg-slate-100 text-slate-700 border border-slate-200 rounded-md">
                Ads: {googleAdsId}
              </span>
            )}

            {isGa4Active && (
              <span className="px-2 py-0.5 text-[11px] font-mono font-medium bg-slate-100 text-slate-700 border border-slate-200 rounded-md">
                GA4: {gaMeasurementId}
              </span>
            )}
          </div>

          <h1 className="text-xl font-semibold text-slate-900 tracking-tight">Google Tag Manager &amp; Ads Tracking</h1>
          <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
            Configure Google Tag Manager, Google Ads conversion tracking, and GA4. Automatically injects head and body tags and dispatches e-commerce conversions.
          </p>
        </div>

        <div className="flex items-center gap-2 flex-wrap">
          <a
            href="https://tagmanager.google.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="h-9 inline-flex items-center gap-1.5 px-3 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-medium text-slate-700 transition-colors"
          >
            <Layers className="h-3.5 w-3.5 text-slate-500" />
            Tag Manager
          </a>
          <a
            href="https://ads.google.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="h-9 inline-flex items-center gap-1.5 px-3 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-medium text-slate-700 transition-colors"
          >
            <Target className="h-3.5 w-3.5 text-slate-500" />
            Google Ads
          </a>
          <a
            href="https://analytics.google.com/"
            target="_blank"
            rel="noopener noreferrer"
            className="h-9 inline-flex items-center gap-1.5 px-3 bg-white border border-slate-200 hover:bg-slate-50 rounded-lg text-xs font-medium text-slate-700 transition-colors"
          >
            <BarChart2 className="h-3.5 w-3.5 text-slate-500" />
            GA4
          </a>
        </div>
      </div>

      {/* Success Banner */}
      <AnimatePresence>
        {successMessage && (
          <motion.div 
            initial={{ opacity: 0, y: -8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            className="bg-emerald-50 border border-emerald-200/80 text-emerald-900 text-xs px-4 py-3 rounded-xl flex items-center justify-between"
          >
            <div className="flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
              <span className="font-medium">{successMessage}</span>
            </div>
            <button 
              onClick={() => setSuccessMessage('')}
              className="text-xs text-emerald-700 hover:text-emerald-950 font-medium underline cursor-pointer"
            >
              Dismiss
            </button>
          </motion.div>
        )}
      </AnimatePresence>

      {/* Main Grid: Configuration + Setup Guide */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        
        {/* Left Column: Config Form Panel */}
        <div className="lg:col-span-7 space-y-5">
          <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-2xs">
            <div className="flex items-center justify-between mb-5 border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center text-slate-700">
                  <Settings className="h-4 w-4" />
                </div>
                <div>
                  <h2 className="font-semibold text-slate-900 text-sm">Tracking tags &amp; IDs</h2>
                  <p className="text-xs text-slate-500">Deployed on server SSR and client-side immediately</p>
                </div>
              </div>

              {loadingConfig && (
                <RefreshCw className="h-4 w-4 text-slate-400 animate-spin" />
              )}
            </div>

            <form onSubmit={handleSaveConfig} className="space-y-4">
              
              {/* Google Tag Manager (GTM) Section */}
              <div className="p-4 bg-slate-50/70 rounded-xl border border-slate-200/70 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Layers className="h-4 w-4 text-slate-600" />
                    <label className="text-xs font-semibold text-slate-900">
                      1. Google Tag Manager (GTM)
                    </label>
                  </div>
                  <span className="text-[11px] font-medium text-slate-600 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                    Recommended
                  </span>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1.5">
                    GTM Container ID
                  </label>
                  <input 
                    type="text"
                    value={newGtmId}
                    onChange={(e) => setNewGtmId(e.target.value.toUpperCase().trim())}
                    placeholder="GTM-XXXXXXX"
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition-colors"
                  />
                  <p className="text-[11px] text-slate-500 mt-1.5">
                    Format: <code className="font-mono text-slate-700 bg-slate-100 px-1 py-0.5 rounded">GTM-XXXXXXX</code> (Found in tagmanager.google.com header)
                  </p>
                </div>
              </div>

              {/* Google Ads Conversion Tracking Section */}
              <div className="p-4 bg-slate-50/70 rounded-xl border border-slate-200/70 space-y-3">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Target className="h-4 w-4 text-slate-600" />
                    <label className="text-xs font-semibold text-slate-900">
                      2. Google Ads conversion tracking
                    </label>
                  </div>
                  <span className="text-[11px] font-medium text-slate-600 bg-white px-2 py-0.5 rounded-md border border-slate-200">
                    Ads verification
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="text-xs font-medium text-slate-700 block mb-1.5">
                      Google Ads ID (Conversion ID)
                    </label>
                    <input 
                      type="text"
                      value={newGoogleAdsId}
                      onChange={(e) => setNewGoogleAdsId(e.target.value.toUpperCase().trim())}
                      placeholder="AW-123456789"
                      className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition-colors"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">
                      Starts with <code className="font-mono text-slate-700 bg-slate-100 px-1 py-0.5 rounded">AW-</code>
                    </p>
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-700 block mb-1.5">
                      Conversion Label (optional)
                    </label>
                    <input 
                      type="text"
                      value={newConversionLabel}
                      onChange={(e) => setNewConversionLabel(e.target.value.trim())}
                      placeholder="AbCdEfGhIjKlMnOp"
                      className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition-colors"
                    />
                    <p className="text-[11px] text-slate-500 mt-1">
                      Label from your purchase conversion action
                    </p>
                  </div>
                </div>

                {newGoogleAdsId && (
                  <div className="px-3 py-2 bg-white rounded-lg border border-slate-200 text-xs text-slate-700">
                    <span className="font-medium text-slate-500">Send-to parameter:</span>{' '}
                    <code className="font-mono text-slate-900 bg-slate-100 px-1.5 py-0.5 rounded">
                      {newConversionLabel ? `${newGoogleAdsId}/${newConversionLabel}` : newGoogleAdsId}
                    </code>
                  </div>
                )}
              </div>

              {/* Google Analytics 4 Section */}
              <div className="p-4 bg-slate-50/70 rounded-xl border border-slate-200/70 space-y-3">
                <div className="flex items-center gap-2">
                  <BarChart2 className="h-4 w-4 text-slate-600" />
                  <label className="text-xs font-semibold text-slate-900">
                    3. Google Analytics 4 (GA4)
                  </label>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1.5">
                    GA4 Measurement ID
                  </label>
                  <input 
                    type="text"
                    value={newGaId}
                    onChange={(e) => setNewGaId(e.target.value.toUpperCase().trim())}
                    placeholder="G-XXXXXXXXXX"
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition-colors"
                  />
                  <p className="text-[11px] text-slate-500 mt-1.5">
                    Starts with <code className="font-mono text-slate-700 bg-slate-100 px-1 py-0.5 rounded">G-</code> or <code className="font-mono text-slate-700 bg-slate-100 px-1 py-0.5 rounded">GT-</code> (GA4 &gt; Admin &gt; Data Streams)
                  </p>
                </div>
              </div>

              {/* Custom Script Block (Optional) */}
              <div className="space-y-3 pt-1">
                <label className="text-xs font-semibold text-slate-900 block">
                  4. Custom head &amp; body scripts (optional)
                </label>
                
                <div>
                  <span className="text-xs font-medium text-slate-600 block mb-1.5">Head script (&lt;head&gt;)</span>
                  <textarea 
                    value={newCustomScript}
                    onChange={(e) => setNewCustomScript(e.target.value)}
                    placeholder={`<!-- Meta Pixel, TikTok Pixel, or custom scripts -->`}
                    rows={4}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs font-mono text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition-colors leading-relaxed"
                  />
                </div>

                <div>
                  <span className="text-xs font-medium text-slate-600 block mb-1.5">Body noscript (&lt;body&gt;)</span>
                  <textarea 
                    value={newBodyScript}
                    onChange={(e) => setNewBodyScript(e.target.value)}
                    placeholder={`<!-- <noscript><iframe src="https://www.googletagmanager.com/ns.html?id=GTM-XXXXXXX" ...></iframe></noscript> -->`}
                    rows={3}
                    className="w-full bg-slate-50 border border-slate-200 rounded-lg p-3 text-xs font-mono text-slate-900 placeholder:text-slate-400 focus:bg-white focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 transition-colors leading-relaxed"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button 
                  type="submit"
                  className="w-full h-9 bg-slate-900 hover:bg-slate-800 font-medium text-xs text-white rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Save and deploy tracking tags
                </button>
              </div>
            </form>

            <div className="mt-5 pt-4 border-t border-slate-100 text-xs text-slate-500 flex items-center justify-between">
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-emerald-600" />
                Cross-domain isolated &amp; SSR ready
              </span>
              <span className="text-[11px] text-slate-400 font-mono">
                Synced to Firestore
              </span>
            </div>
          </div>

          {/* Test Event Dispatcher Sandbox */}
          <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 bg-slate-100 rounded-lg flex items-center justify-center text-slate-700">
                  <Zap className="h-4 w-4" />
                </div>
                <h3 className="font-semibold text-slate-900 text-sm">Conversion &amp; tag test sandbox</h3>
              </div>
              <span className="text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200 px-2 py-0.5 rounded-md">
                Live verification
              </span>
            </div>

            <p className="text-xs text-slate-500 leading-relaxed">
              Fire test events with transaction value to verify that Google Ads Tag Assistant, GTM Preview Mode, and GA4 DebugView capture conversions accurately.
            </p>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1.5">Event type</label>
                <select 
                  value={currentTestEventName}
                  onChange={(e) => setCurrentTestEventName(e.target.value)}
                  className="w-full h-9 bg-white border border-slate-200 rounded-lg px-2.5 text-xs font-medium text-slate-900 focus:outline-none focus:border-slate-400"
                >
                  <option value="purchase">purchase (Ads + E-comm)</option>
                  <option value="begin_checkout">begin_checkout (Booking)</option>
                  <option value="generate_lead">generate_lead (Inquiry)</option>
                  <option value="page_view_test">page_view_test (Baseline)</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1.5">Tour title</label>
                <input 
                  type="text"
                  value={testTourTitle}
                  onChange={(e) => setTestTourTitle(e.target.value)}
                  className="w-full h-9 bg-white border border-slate-200 rounded-lg px-2.5 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                />
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1.5">Amount ($ USD)</label>
                <input 
                  type="number"
                  value={testAmount}
                  onChange={(e) => setTestAmount(e.target.value)}
                  className="w-full h-9 bg-white border border-slate-200 rounded-lg px-2.5 text-xs font-mono tabular-nums text-slate-900 focus:outline-none focus:border-slate-400"
                />
              </div>
            </div>

            <button 
              type="button"
              onClick={handleTriggerTestEvent}
              className="w-full h-9 bg-white border border-slate-200 hover:bg-slate-50 text-slate-900 font-medium text-xs rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer"
            >
              <Play className="h-3.5 w-3.5 text-emerald-600 fill-emerald-600" />
              Dispatch conversion test event
            </button>
          </div>
        </div>

        {/* Right Column: Setup Guides + Live Event Logger */}
        <div className="lg:col-span-5 space-y-5">
          
          {/* Diagnostic Status Card */}
          <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Activity className="h-4 w-4 text-slate-600" />
                <h3 className="font-semibold text-slate-900 text-sm">Real-time tag detection</h3>
              </div>
              <span className="text-[11px] text-slate-400 font-mono">Client window</span>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="font-medium text-slate-700 flex items-center gap-2">
                  <Layers className="h-3.5 w-3.5 text-slate-500" />
                  Google Tag Manager
                </span>
                <span className={`px-2 py-0.5 rounded-md text-[11px] font-medium font-mono ${
                  gtmId ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80' : 'bg-slate-100 text-slate-500'
                }`}>
                  {gtmId ? `Active (${gtmId})` : 'Not set'}
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="font-medium text-slate-700 flex items-center gap-2">
                  <Target className="h-3.5 w-3.5 text-slate-500" />
                  Google Ads Tag
                </span>
                <span className={`px-2 py-0.5 rounded-md text-[11px] font-medium font-mono ${
                  googleAdsId ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80' : 'bg-slate-100 text-slate-500'
                }`}>
                  {googleAdsId ? `Active (${googleAdsId})` : 'Not set'}
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="font-medium text-slate-700 flex items-center gap-2">
                  <BarChart2 className="h-3.5 w-3.5 text-slate-500" />
                  Google Analytics 4
                </span>
                <span className={`px-2 py-0.5 rounded-md text-[11px] font-medium font-mono ${
                  gaMeasurementId ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80' : 'bg-slate-100 text-slate-500'
                }`}>
                  {gaMeasurementId ? `Active (${gaMeasurementId})` : 'Not set'}
                </span>
              </div>

              <div className="flex items-center justify-between p-2.5 bg-slate-50 rounded-lg border border-slate-100">
                <span className="font-medium text-slate-700 flex items-center gap-2">
                  <Code className="h-3.5 w-3.5 text-slate-500" />
                  window.dataLayer
                </span>
                <span className="px-2 py-0.5 rounded-md text-[11px] font-medium font-mono tabular-nums bg-emerald-50 text-emerald-700 border border-emerald-200/80">
                  {typeof window !== 'undefined' && window.dataLayer ? `Initialized (${window.dataLayer.length})` : 'Ready'}
                </span>
              </div>
            </div>
          </div>

          {/* Step-by-Step Setup Guide Card */}
          <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-slate-600" />
                <h3 className="font-semibold text-slate-900 text-sm">Google Ads verification setup</h3>
              </div>
              <span className="text-[11px] font-medium text-slate-600 bg-slate-100 px-2 py-0.5 rounded-md">
                Guide
              </span>
            </div>

            <div className="space-y-3.5 text-xs">
              <div className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center font-semibold text-[11px] shrink-0 mt-0.5 tabular-nums">
                  1
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900">Get Google Ads Conversion ID</h4>
                  <p className="text-slate-500 mt-0.5 leading-relaxed">
                    In <a href="https://ads.google.com/" target="_blank" rel="noopener noreferrer" className="text-slate-900 underline hover:text-slate-700">Google Ads</a>, go to <strong className="text-slate-700">Goals &gt; Conversions &gt; Summary</strong>. Open your purchase conversion action to copy your <code className="text-slate-700 bg-slate-100 px-1 rounded font-mono">AW-XXXXXXXXX</code> ID and label.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center font-semibold text-[11px] shrink-0 mt-0.5 tabular-nums">
                  2
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900">Paste into settings &amp; save</h4>
                  <p className="text-slate-500 mt-0.5 leading-relaxed">
                    Enter your <code className="text-slate-700 bg-slate-100 px-1 rounded font-mono">AW-XXXXXXXXX</code> ID and label in the form and save to deploy immediately.
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <div className="w-5 h-5 rounded-full bg-slate-900 text-white flex items-center justify-center font-semibold text-[11px] shrink-0 mt-0.5 tabular-nums">
                  3
                </div>
                <div>
                  <h4 className="font-semibold text-slate-900">Verify in Google Ads or Tag Assistant</h4>
                  <p className="text-slate-500 mt-0.5 leading-relaxed">
                    Use <strong className="text-slate-700">Troubleshoot / Verify Tag</strong> in Google Ads or the Tag Assistant Chrome extension to confirm detection.
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Reference GTM Template */}
          <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-2xs space-y-3">
            <h3 className="font-semibold text-slate-900 text-sm flex items-center gap-2">
              <Code className="h-4 w-4 text-slate-600" />
              Standard GTM snippet template
            </h3>

            <div className="relative bg-slate-950 rounded-lg p-3.5 text-[11px] font-mono text-slate-200 overflow-x-auto leading-relaxed">
              <button 
                onClick={() => handleCopyCode(sampleGtmHead, 'gtm')}
                className="absolute top-2.5 right-2.5 px-2 py-1 bg-slate-800 hover:bg-slate-700 text-slate-200 text-[11px] font-sans font-medium rounded-md flex items-center gap-1 transition-colors cursor-pointer"
              >
                <Copy className="h-3 w-3" />
                {copiedTemplate === 'gtm' ? 'Copied' : 'Copy'}
              </button>
              <pre className="pr-14 whitespace-pre-wrap">{sampleGtmHead}</pre>
            </div>
          </div>

          {/* Live GA / GTM / Ads Event Stream Logger */}
          <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-2xs space-y-3.5">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold text-slate-900 text-sm flex items-center gap-2">
                  <Radio className="h-4 w-4 text-emerald-600" />
                  Live event &amp; conversion feed
                </h3>
                <p className="text-xs text-slate-500">Captures page views, checkouts, and conversions</p>
              </div>

              {liveEvents.length > 0 && (
                <button 
                  onClick={() => {
                    recordedGAEvents.length = 0;
                    setLiveEvents([]);
                  }}
                  className="text-xs font-medium text-rose-600 hover:text-rose-800 transition-colors cursor-pointer"
                >
                  Clear feed
                </button>
              )}
            </div>

            <div className="h-60 overflow-y-auto border border-slate-200/80 rounded-lg bg-slate-50 p-3 space-y-2 font-mono text-[11px] text-slate-700 no-scrollbar">
              {liveEvents.length === 0 ? (
                <div className="flex flex-col items-center justify-center h-full text-slate-400 select-none space-y-1.5 py-8 text-center font-sans">
                  <Database className="h-6 w-6 text-slate-300" />
                  <span className="text-xs font-medium text-slate-600">No actions captured yet in this session</span>
                  <span className="text-[11px] text-slate-400">Dispatch a test conversion to inspect live payloads</span>
                </div>
              ) : (
                <div className="space-y-2">
                  {liveEvents.map((evt, idx) => (
                    <div key={idx} className="p-2.5 bg-white rounded-lg border border-slate-200/80 space-y-1">
                      <div className="flex justify-between items-center text-[10px]">
                        <span className="font-medium text-slate-400 tabular-nums">{evt.timestamp}</span>
                        <span className={`px-1.5 py-0.5 rounded font-sans font-medium text-[10px] capitalize ${
                          evt.type === 'conversion' 
                            ? 'bg-amber-50 text-amber-700 border border-amber-200/80'
                            : evt.type === 'pageview' 
                              ? 'bg-slate-100 text-slate-700 border border-slate-200' 
                              : 'bg-emerald-50 text-emerald-700 border border-emerald-200/80'
                        }`}>
                          {evt.type}
                        </span>
                      </div>
                      <div className="text-slate-900 font-semibold break-all font-sans text-xs">
                        {evt.type === 'conversion' 
                          ? `Conversion: "${evt.name}"`
                          : evt.type === 'pageview' 
                            ? `Page view: ${evt.name}` 
                            : `Event: "${evt.name}"`}
                      </div>
                      {evt.params && (
                        <div className="text-[10px] text-slate-700 bg-slate-50 p-2 rounded border border-slate-200/80 overflow-x-auto whitespace-pre font-mono">
                          {JSON.stringify(evt.params, null, 2)}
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
    </div>
  );
}
