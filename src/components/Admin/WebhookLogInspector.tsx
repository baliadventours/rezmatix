import React, { useState, useEffect } from 'react';
import { 
  Activity, 
  CheckCircle2, 
  XCircle, 
  AlertTriangle, 
  RefreshCw, 
  Search, 
  ShieldCheck, 
  Terminal, 
  Copy, 
  Check, 
  Play, 
  ExternalLink, 
  Radio, 
  Clock, 
  Layers,
  ChevronDown,
  ChevronUp,
  Filter,
  CreditCard,
  Globe2
} from 'lucide-react';
import { auth, getActiveTenantId } from '../../lib/firebase';

export interface WebhookLogItem {
  id: string;
  tenantId?: string;
  channelId?: string;
  channelName?: string;
  provider?: string;
  eventType?: string;
  otaBookingRef?: string;
  orderId?: string;
  bookingId?: string;
  tourTitle?: string;
  customerName?: string;
  paxCount?: number;
  totalAmount?: number;
  grossAmount?: number;
  status: 'success' | 'failed' | 'warning' | 'CONFIRMED' | 'CANCELLED' | string;
  idempotencyKey?: string;
  details?: string;
  payload?: any;
  headers?: any;
  durationMs?: number;
  timestamp: string;
  simulated?: boolean;
}

export default function WebhookLogInspector() {
  const activeTenantId = getActiveTenantId() || 'global';
  const [logs, setLogs] = useState<WebhookLogItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [searchTerm, setSearchTerm] = useState('');
  const [selectedChannel, setSelectedChannel] = useState<string>('all');
  const [selectedStatus, setSelectedStatus] = useState<string>('all');
  const [activeTab, setActiveTab] = useState<'all' | 'ota' | 'payments' | 'simulator'>('all');
  
  // Expanded row state for payload inspecting
  const [expandedLogId, setExpandedLogId] = useState<string | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Simulator Form State
  const [simChannel, setSimChannel] = useState('getyourguide');
  const [simEventType, setSimEventType] = useState('booking.created');
  const [simCustomerName, setSimCustomerName] = useState('Elena Rostova');
  const [simAmount, setSimAmount] = useState('145');
  const [simulating, setSimulating] = useState(false);
  const [simResult, setSimResult] = useState<any>(null);
  const [actionSuccess, setActionSuccess] = useState<string | null>(null);
  const [retryingId, setRetryingId] = useState<string | null>(null);

  const fetchLogs = async () => {
    setLoading(true);
    try {
      const queryParams = new URLSearchParams({
        tenantId: activeTenantId,
        limit: '60',
        status: selectedStatus,
        channel: selectedChannel !== 'all' ? selectedChannel : ''
      });
      const token = auth.currentUser ? await auth.currentUser.getIdToken() : undefined;
      const res = await fetch(`/api/webhooks/logs?${queryParams.toString()}`, {
        headers: token ? { 'Authorization': `Bearer ${token}` } : undefined
      });
      if (res.ok) {
        const data = await res.json();
        if (data.logs) {
          setLogs(data.logs);
        }
      }
    } catch (err) {
      console.warn('[WebhookLogInspector] Fetch error:', err);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchLogs();
    const timer = setInterval(fetchLogs, 15000); // Poll every 15s for real-time observability
    return () => clearInterval(timer);
  }, [activeTenantId, selectedStatus, selectedChannel]);

  const handleCopy = (text: string, key: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(key);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const handleRetryWebhook = async (logId: string) => {
    setRetryingId(logId);
    try {
      const token = auth.currentUser ? await auth.currentUser.getIdToken() : undefined;
      const res = await fetch('/api/webhooks/retry', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({ logId, tenantId: activeTenantId })
      });
      const data = await res.json();
      if (data.success) {
        setActionSuccess(`Webhook ${logId} re-executed successfully!`);
        setTimeout(() => setActionSuccess(null), 4000);
        await fetchLogs();
      }
    } catch (err: any) {
      alert(`Retry failed: ${err.message}`);
    } finally {
      setRetryingId(null);
    }
  };

  const handleSimulateWebhook = async (e: React.FormEvent) => {
    e.preventDefault();
    setSimulating(true);
    setSimResult(null);
    try {
      const token = auth.currentUser ? await auth.currentUser.getIdToken() : undefined;
      const res = await fetch('/api/webhooks/simulate', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          channel: simChannel,
          tenantId: activeTenantId,
          eventType: simEventType,
          customerName: simCustomerName,
          totalAmount: parseFloat(simAmount || '100')
        })
      });
      const data = await res.json();
      setSimResult(data);
      if (data.success) {
        setActionSuccess('Test webhook simulated & logged into engine!');
        setTimeout(() => setActionSuccess(null), 4000);
        await fetchLogs();
      }
    } catch (err: any) {
      setSimResult({ success: false, error: err.message });
    } finally {
      setSimulating(false);
    }
  };

  // Filter logs by Tab and Search
  const filteredLogs = logs.filter((log) => {
    if (activeTab === 'ota') {
      const isPayment = ['midtrans', 'stripe', 'xendit', 'paypal', 'tripay', 'adyen', 'razorpay'].includes((log.channelId || log.provider || '').toLowerCase());
      if (isPayment) return false;
    } else if (activeTab === 'payments') {
      const isPayment = ['midtrans', 'stripe', 'xendit', 'paypal', 'tripay', 'adyen', 'razorpay'].includes((log.channelId || log.provider || '').toLowerCase()) || log.eventType?.startsWith('payment');
      if (!isPayment) return false;
    }

    if (!searchTerm) return true;
    const term = searchTerm.toLowerCase();
    const str = `${log.channelName || ''} ${log.channelId || ''} ${log.provider || ''} ${log.otaBookingRef || ''} ${log.orderId || ''} ${log.customerName || ''} ${log.eventType || ''} ${log.details || ''}`.toLowerCase();
    return str.includes(term);
  });

  const totalSuccess = logs.filter(l => l.status === 'success' || l.status === 'CONFIRMED').length;
  const totalFailed = logs.filter(l => l.status === 'failed' || l.status === '500 ERR').length;

  return (
    <div className="space-y-6">
      {/* Top Header Card */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-6 shadow-2xs space-y-5">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div className="h-10 w-10 bg-slate-100 text-slate-700 rounded-lg border border-slate-200/80 flex items-center justify-center shrink-0">
              <Activity className="h-5 w-5" />
            </div>
            <div>
              <div className="flex items-center gap-2.5 flex-wrap">
                <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
                  Webhook & Ingestion Inspector
                </h2>
                <span className="text-[11px] font-medium bg-emerald-50 text-emerald-700 px-2 py-0.5 rounded-md border border-emerald-200/80">
                  Live guard active
                </span>
              </div>
              <p className="text-xs text-slate-500 mt-1">
                Cryptographic audit trail, idempotency deduplication, and OTA channel monitoring.
              </p>
            </div>
          </div>

          <button
            onClick={fetchLogs}
            disabled={loading}
            aria-label="Refresh webhook stream"
            className="h-9 px-3.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium text-xs rounded-lg transition-colors inline-flex items-center gap-2 cursor-pointer self-start md:self-auto shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Refresh stream</span>
          </button>
        </div>

        {/* Quick Metrics Strip */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-4 border-t border-slate-100">
          <div className="bg-slate-50/70 border border-slate-200/70 px-4 py-3 rounded-lg">
            <span className="text-[11px] font-medium text-slate-500 block">Total ingested</span>
            <span className="text-lg font-semibold text-slate-900 font-mono tabular-nums mt-0.5 block">{logs.length}</span>
          </div>
          <div className="bg-slate-50/70 border border-slate-200/70 px-4 py-3 rounded-lg">
            <span className="text-[11px] font-medium text-slate-500 block">Successful (200 OK)</span>
            <span className="text-lg font-semibold text-emerald-700 font-mono tabular-nums mt-0.5 block">{totalSuccess}</span>
          </div>
          <div className="bg-slate-50/70 border border-slate-200/70 px-4 py-3 rounded-lg">
            <span className="text-[11px] font-medium text-slate-500 block">Tenant scope</span>
            <span className="text-xs font-mono font-semibold text-slate-800 truncate block mt-1.5">{activeTenantId}</span>
          </div>
        </div>
      </div>

      {actionSuccess && (
        <div className="px-4 py-3 bg-emerald-50 text-emerald-800 border border-emerald-200 rounded-xl text-xs font-medium flex items-center gap-2.5">
          <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
          <span>{actionSuccess}</span>
        </div>
      )}

      {/* Tabs & Controls */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-center justify-between gap-3">
        {/* Navigation Tabs */}
        <div className="inline-flex bg-slate-100/80 border border-slate-200/70 p-1 rounded-lg gap-1 overflow-x-auto">
          <button
            onClick={() => setActiveTab('all')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'all'
                ? 'bg-white text-slate-900 shadow-2xs border border-slate-200/80'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Radio className="h-3.5 w-3.5" /> All ingestions
          </button>
          <button
            onClick={() => setActiveTab('ota')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'ota'
                ? 'bg-white text-slate-900 shadow-2xs border border-slate-200/80'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Globe2 className="h-3.5 w-3.5 text-slate-500" /> OTA channels
          </button>
          <button
            onClick={() => setActiveTab('payments')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'payments'
                ? 'bg-white text-slate-900 shadow-2xs border border-slate-200/80'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <CreditCard className="h-3.5 w-3.5 text-slate-500" /> Payment gateways
          </button>
          <button
            onClick={() => setActiveTab('simulator')}
            className={`px-3 py-1.5 rounded-md text-xs font-medium transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
              activeTab === 'simulator'
                ? 'bg-slate-900 text-white shadow-2xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Play className="h-3.5 w-3.5" /> Test simulator
          </button>
        </div>

        {/* Search Bar */}
        {activeTab !== 'simulator' && (
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search reference, customer, channel, or event..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="w-full h-9 bg-white border border-slate-200 rounded-lg pl-9 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:border-slate-400 transition-colors"
            />
          </div>
        )}
      </div>

      {/* TAB CONTENT: TEST SIMULATOR */}
      {activeTab === 'simulator' && (
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 bg-white rounded-xl border border-slate-200/80 p-6 shadow-2xs space-y-5">
            <div>
              <h3 className="text-sm font-semibold text-slate-900 flex items-center gap-2">
                <Play className="h-4 w-4 text-slate-600" />
                Simulate inbound webhook ping
              </h3>
              <p className="text-xs text-slate-500 mt-1">
                Trigger test payloads from GetYourGuide, Viator, Klook, Midtrans, Stripe, or Xendit to verify booking ingestion, idempotency locks, and stop-sell triggers.
              </p>
            </div>

            <form onSubmit={handleSimulateWebhook} className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700 block">Channel / provider</label>
                  <select
                    value={simChannel}
                    onChange={(e) => setSimChannel(e.target.value)}
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                  >
                    <option value="getyourguide">GetYourGuide (OTA)</option>
                    <option value="viator">Viator / TripAdvisor (OTA)</option>
                    <option value="klook">Klook Travel (OTA)</option>
                    <option value="airbnb">Airbnb Experiences (OTA)</option>
                    <option value="midtrans">Midtrans Payment (Settlement)</option>
                    <option value="stripe">Stripe Checkout (Payment Success)</option>
                    <option value="xendit">Xendit Gateway (Invoice Paid)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700 block">Event type</label>
                  <select
                    value={simEventType}
                    onChange={(e) => setSimEventType(e.target.value)}
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                  >
                    <option value="booking.created">booking.created (New Order)</option>
                    <option value="booking.cancelled">booking.cancelled (Release Seats)</option>
                    <option value="availability.check">availability.check (Quote Query)</option>
                    <option value="payment.success">payment.success (Capture/Settle)</option>
                  </select>
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700 block">Test traveler name</label>
                  <input
                    type="text"
                    value={simCustomerName}
                    onChange={(e) => setSimCustomerName(e.target.value)}
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-medium text-slate-700 block">Gross total amount (USD)</label>
                  <input
                    type="number"
                    value={simAmount}
                    onChange={(e) => setSimAmount(e.target.value)}
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 font-mono tabular-nums focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>

              <div className="pt-2">
                <button
                  type="submit"
                  disabled={simulating}
                  className="w-full sm:w-auto h-9 px-4 bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs rounded-lg transition-colors flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {simulating ? <RefreshCw className="h-3.5 w-3.5 animate-spin" /> : <Play className="h-3.5 w-3.5" />}
                  <span>{simulating ? 'Transmitting inbound ping...' : 'Dispatch test webhook'}</span>
                </button>
              </div>
            </form>
          </div>

          {/* Simulator Info / Results */}
          <div className="bg-white rounded-xl border border-slate-200/80 p-6 shadow-2xs flex flex-col justify-between space-y-4">
            <div>
              <div className="flex items-center justify-between pb-3 border-b border-slate-100">
                <span className="text-xs font-semibold text-slate-900">Simulator output</span>
                <span className="text-[11px] font-mono font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md">JSON trace</span>
              </div>

              {simResult ? (
                <div className="mt-4 space-y-2.5">
                  <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                    <CheckCircle2 className="h-4 w-4" />
                    <span>Response 200 OK</span>
                  </div>
                  <pre className="bg-slate-950 p-3.5 rounded-lg overflow-x-auto text-[11px] font-mono text-slate-200 max-h-64 leading-relaxed">
                    {JSON.stringify(simResult, null, 2)}
                  </pre>
                </div>
              ) : (
                <div className="py-10 text-center text-slate-500 text-xs">
                  <Terminal className="h-7 w-7 mx-auto mb-2 text-slate-300 stroke-1.5" />
                  <p>Dispatch a test webhook to inspect the ingestion trace.</p>
                </div>
              )}
            </div>

            <div className="pt-3.5 border-t border-slate-100 text-xs text-slate-500 flex items-start gap-2">
              <ShieldCheck className="h-4 w-4 text-emerald-600 shrink-0 mt-0.5" />
              <span>Idempotency verification ensures duplicate pings never create duplicate bookings.</span>
            </div>
          </div>
        </div>
      )}

      {/* TAB CONTENT: WEBHOOK LOGS TABLE */}
      {activeTab !== 'simulator' && (
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
          <div className="px-6 py-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h3 className="font-semibold text-slate-900 text-sm">Ingested event history</h3>
              <p className="text-xs text-slate-500 mt-0.5">Select any row to inspect raw payload, idempotency keys, and trace metadata.</p>
            </div>

            <div className="flex items-center gap-2 text-xs text-slate-500 font-mono">
              <span className="h-2 w-2 rounded-full bg-emerald-500" />
              <span>Auto-polling (15s)</span>
            </div>
          </div>

          {filteredLogs.length === 0 ? (
            <div className="p-12 text-center text-slate-500 space-y-2">
              <Terminal className="h-8 w-8 mx-auto text-slate-300 stroke-1.5" />
              <p className="text-xs font-semibold text-slate-700">No webhook logs found</p>
              <p className="text-xs text-slate-500 max-w-sm mx-auto">
                No webhooks match this filter. Send a test ping using the Test simulator tab above.
              </p>
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredLogs.map((log) => {
                const isExpanded = expandedLogId === log.id;
                const isSuccess = log.status === 'success' || log.status === 'CONFIRMED' || log.status === '200 OK';
                const isCancelled = log.status === 'CANCELLED' || log.eventType === 'booking.cancelled';

                return (
                  <div key={log.id} className="transition-colors hover:bg-slate-50/60">
                    <div
                      onClick={() => setExpandedLogId(isExpanded ? null : log.id)}
                      className="px-6 py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 cursor-pointer"
                    >
                      {/* Left: Provider & Reference */}
                      <div className="flex items-start sm:items-center gap-3.5">
                        <div className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 border ${
                          isCancelled
                            ? 'bg-amber-50 text-amber-700 border-amber-200/80'
                            : isSuccess
                            ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                            : 'bg-red-50 text-red-700 border-red-200/80'
                        }`}>
                          {isCancelled ? (
                            <AlertTriangle className="h-4 w-4" />
                          ) : isSuccess ? (
                            <CheckCircle2 className="h-4 w-4" />
                          ) : (
                            <XCircle className="h-4 w-4" />
                          )}
                        </div>

                        <div>
                          <div className="flex items-center gap-2 flex-wrap">
                            <span className="font-semibold text-slate-900 text-xs">
                              {log.channelName || log.provider || 'OTA Channel'}
                            </span>
                            <span className="text-[11px] font-mono font-medium bg-slate-100 text-slate-700 px-2 py-0.5 rounded-md">
                              {log.eventType || 'booking.created'}
                            </span>
                            {log.simulated && (
                              <span className="text-[11px] font-medium bg-slate-100 text-slate-600 px-2 py-0.5 rounded-md border border-slate-200">
                                Simulated
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-2 mt-1 text-xs text-slate-500 font-mono tabular-nums flex-wrap">
                            <span className="font-medium text-slate-700">{log.otaBookingRef || log.orderId || log.bookingId || 'Ref N/A'}</span>
                            {log.customerName && (
                              <>
                                <span>·</span>
                                <span className="font-sans text-slate-600">{log.customerName}</span>
                              </>
                            )}
                            {log.paxCount ? (
                              <>
                                <span>·</span>
                                <span>{log.paxCount} pax</span>
                              </>
                            ) : null}
                          </div>
                        </div>
                      </div>

                      {/* Right: Status & Actions */}
                      <div className="flex items-center gap-3 shrink-0 self-end sm:self-center">
                        <div className="text-right">
                          <span className={`text-[11px] font-medium px-2 py-0.5 rounded-md border ${
                            isCancelled
                              ? 'bg-amber-50 text-amber-800 border-amber-200/80'
                              : isSuccess
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200/80'
                              : 'bg-red-50 text-red-800 border-red-200/80'
                          }`}>
                            {log.status || 'PROCESSED'}
                          </span>
                          <span className="text-[11px] text-slate-400 font-mono tabular-nums block mt-1">
                            {new Date(log.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit', second: '2-digit' })}
                          </span>
                        </div>

                        <div className="text-slate-400">
                          {isExpanded ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                        </div>
                      </div>
                    </div>

                    {/* EXPANDED DETAILS ACCORDION */}
                    {isExpanded && (
                      <div className="px-6 pb-5 pt-3 bg-slate-50/70 border-t border-slate-100 space-y-4">
                        {log.details && (
                          <div className="p-3 bg-white rounded-lg border border-slate-200/80 text-xs text-slate-700">
                            <span className="font-semibold text-slate-900 block mb-0.5">Execution summary</span>
                            {log.details}
                          </div>
                        )}

                        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
                          <div className="p-3 bg-white rounded-lg border border-slate-200/80">
                            <span className="text-[11px] font-medium text-slate-500 block mb-1">Idempotency key</span>
                            <div className="flex items-center justify-between gap-2">
                              <span className="truncate text-slate-800 font-mono font-medium text-[11px]">{log.idempotencyKey || `${log.channelId}_${log.otaBookingRef}`}</span>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleCopy(log.idempotencyKey || `${log.channelId}_${log.otaBookingRef}`, log.id);
                                }}
                                aria-label="Copy idempotency key"
                                className="p-1 text-slate-400 hover:text-slate-700 rounded cursor-pointer"
                              >
                                {copiedKey === log.id ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                              </button>
                            </div>
                          </div>

                          <div className="p-3 bg-white rounded-lg border border-slate-200/80">
                            <span className="text-[11px] font-medium text-slate-500 block mb-1">Total gross value</span>
                            <span className="text-slate-900 font-semibold font-mono text-sm tabular-nums">
                              ${log.totalAmount || log.grossAmount || 0} USD
                            </span>
                          </div>

                          <div className="p-3 bg-white rounded-lg border border-slate-200/80 flex items-center justify-between gap-2">
                            <div>
                              <span className="text-[11px] font-medium text-slate-500 block">Manual action</span>
                              <span className="text-[11px] text-slate-600">Re-dispatch payload</span>
                            </div>
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRetryWebhook(log.id);
                              }}
                              disabled={retryingId === log.id}
                              className="h-8 px-3 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-medium transition-colors flex items-center gap-1.5 cursor-pointer shrink-0 disabled:opacity-50"
                            >
                              <RefreshCw className={`h-3 w-3 ${retryingId === log.id ? 'animate-spin' : ''}`} />
                              <span>Retry event</span>
                            </button>
                          </div>
                        </div>

                        {/* Raw JSON viewer */}
                        {log.payload && (
                          <div className="space-y-1.5">
                            <div className="flex items-center justify-between">
                              <span className="text-[11px] font-medium text-slate-500">Raw inbound payload</span>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  handleCopy(JSON.stringify(log.payload, null, 2), `payload_${log.id}`);
                                }}
                                className="text-xs font-medium text-slate-700 hover:text-slate-900 flex items-center gap-1 cursor-pointer"
                              >
                                {copiedKey === `payload_${log.id}` ? <Check className="h-3.5 w-3.5 text-emerald-600" /> : <Copy className="h-3.5 w-3.5" />}
                                <span>Copy JSON</span>
                              </button>
                            </div>
                            <pre className="bg-slate-950 text-slate-200 p-4 rounded-lg text-[11px] font-mono overflow-x-auto max-h-48 leading-relaxed border border-slate-800">
                              {JSON.stringify(log.payload, null, 2)}
                            </pre>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
