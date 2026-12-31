import React, { useState, useEffect, FormEvent } from 'react';
import { 
  CreditCard, Wallet, Database, DollarSign, Save, Loader2, Info, Check, 
  ShieldCheck, ExternalLink, Zap, AlertCircle, Copy, Key, QrCode, Building, CheckCircle2,
  Activity, RefreshCw, AlertTriangle, ShieldAlert, FileText, ChevronRight, Globe
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { getActiveTenantId } from '../../lib/firebase';
import { PaymentService, TenantPaymentSettings } from '../../services/payment/PaymentService';
import { PaymentGatewayRegistry } from '../../services/payment/PaymentGatewayRegistry';
import { GatewayConfig, PaymentProviderId, TestConnectionResult } from '../../services/payment/types';
import { PaymentHealthDashboard } from './Payment/PaymentHealthDashboard';
import { WebhookMonitor } from './Payment/WebhookMonitor';

const SUPPORTED_CURRENCIES_LIST = [
  { code: 'USD', symbol: '$', name: 'US Dollar', flag: '🇺🇸', region: 'Global Default' },
  { code: 'EUR', symbol: '€', name: 'Euro', flag: '🇪🇺', region: 'European Union' },
  { code: 'GBP', symbol: '£', name: 'British Pound', flag: '🇬🇧', region: 'United Kingdom' },
  { code: 'AUD', symbol: 'A$', name: 'Australian Dollar', flag: '🇦🇺', region: 'Australia' },
  { code: 'CAD', symbol: 'C$', name: 'Canadian Dollar', flag: '🇨🇦', region: 'Canada' },
  { code: 'IDR', symbol: 'Rp', name: 'Indonesian Rupiah', flag: '🇮🇩', region: 'Indonesia' },
  { code: 'SGD', symbol: 'S$', name: 'Singapore Dollar', flag: '🇸🇬', region: 'Singapore' },
  { code: 'JPY', symbol: '¥', name: 'Japanese Yen', flag: '🇯🇵', region: 'Japan' },
  { code: 'CNY', symbol: '¥', name: 'Chinese Yuan', flag: '🇨🇳', region: 'China' },
  { code: 'CHF', symbol: 'Fr', name: 'Swiss Franc', flag: '🇨🇭', region: 'Switzerland' },
  { code: 'NZD', symbol: 'NZ$', name: 'New Zealand Dollar', flag: '🇳🇿', region: 'New Zealand' },
  { code: 'THB', symbol: '฿', name: 'Thai Baht', flag: '🇹🇭', region: 'Thailand' },
  { code: 'MYR', symbol: 'RM', name: 'Malaysian Ringgit', flag: '🇲🇾', region: 'Malaysia' },
  { code: 'AED', symbol: 'AED', name: 'UAE Dirham', flag: '🇦🇪', region: 'United Arab Emirates' },
  { code: 'INR', symbol: '₹', name: 'Indian Rupee', flag: '🇮🇳', region: 'India' },
  { code: 'PHP', symbol: '₱', name: 'Philippine Peso', flag: '🇵🇭', region: 'Philippines' },
  { code: 'VND', symbol: '₫', name: 'Vietnamese Dong', flag: '🇻🇳', region: 'Vietnam' },
];

export default function PaymentManager() {
  const activeTenantId = getActiveTenantId() || 'global';
  const registry = PaymentGatewayRegistry.getInstance();
  const allGateways = registry.getAllGateways();

  const [tenantSettings, setTenantSettings] = useState<TenantPaymentSettings | null>(null);
  const [selectedProviderId, setSelectedProviderId] = useState<PaymentProviderId>('stripe');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [activeTab, setActiveTab] = useState<'gateways' | 'currency' | 'deposit' | 'health' | 'webhooks'>('gateways');
  const [verificationResult, setVerificationResult] = useState<TestConnectionResult | null>(null);
  const [saveMessage, setSaveMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  useEffect(() => {
    const loadData = async () => {
      try {
        const data = await PaymentService.getTenantSettings(activeTenantId);
        setTenantSettings(data);
        setSelectedProviderId(data?.activeProviderId || 'stripe');
      } catch (err: any) {
        console.error('Error loading BYOPG settings:', err);
        setTenantSettings({
          activeProviderId: 'bank_transfer',
          providerConfigs: {
            stripe: { providerId: 'stripe', mode: 'sandbox', enabled: false },
            xendit: { providerId: 'xendit', mode: 'sandbox', enabled: false },
            razorpay: { providerId: 'razorpay', mode: 'sandbox', enabled: false },
            adyen: { providerId: 'adyen', mode: 'sandbox', enabled: false },
            paypal: { providerId: 'paypal', mode: 'sandbox', enabled: false },
            midtrans: { providerId: 'midtrans', mode: 'sandbox', enabled: false },
            bank_transfer: { providerId: 'bank_transfer', mode: 'live', enabled: true },
            pay_on_arrival: { providerId: 'pay_on_arrival', mode: 'live', enabled: true },
          },
          depositType: 'percentage',
          depositPercentage: 100,
          autoConfirmOnPayment: true,
          currencyConversionEnabled: false,
          updatedAt: new Date().toISOString(),
        });
      } finally {
        setLoading(false);
      }
    };
    loadData();
  }, [activeTenantId]);

  if (loading || !tenantSettings) {
    return (
      <div className="flex flex-col items-center justify-center p-20 space-y-3">
        <Loader2 className="h-6 w-6 text-slate-600 animate-spin" />
        <p className="text-slate-500 font-medium text-xs">
          Loading payment gateway settings...
        </p>
      </div>
    );
  }

  const currentConfig: GatewayConfig = tenantSettings.providerConfigs[selectedProviderId] || {
    providerId: selectedProviderId,
    mode: 'sandbox',
    enabled: false,
  };

  const handleConfigChange = (field: keyof GatewayConfig, value: any) => {
    setTenantSettings(prev => {
      if (!prev) return prev;
      const updatedConfigs = { ...prev.providerConfigs };
      updatedConfigs[selectedProviderId] = {
        ...updatedConfigs[selectedProviderId],
        [field]: value,
      };
      return { ...prev, providerConfigs: updatedConfigs };
    });
  };

  const handleVerifyCredentials = async () => {
    setVerifying(true);
    setVerificationResult(null);
    try {
      const res = await PaymentService.testAndVerifyCredentials(activeTenantId, selectedProviderId, currentConfig);
      setVerificationResult(res);

      // Update local state with verification metadata
      handleConfigChange('verificationMeta', {
        verifiedAt: new Date().toISOString(),
        connectionStatus: res.success ? 'connected' : 'failed',
        merchantName: res.merchantName,
        accountStatus: res.accountStatus,
        mode: res.mode,
        errorMessage: res.message,
      });

      if (res.success) {
        setSaveMessage({ type: 'success', text: `Verified successfully! Merchant: ${res.merchantName || 'Active'}` });
      } else {
        setSaveMessage({ type: 'error', text: `Verification failed: ${res.message}` });
      }
    } catch (err: any) {
      setSaveMessage({ type: 'error', text: `Credential test failed: ${err.message}` });
    } finally {
      setVerifying(false);
    }
  };

  const handleSave = async (e?: FormEvent) => {
    if (e) e.preventDefault();
    setSaving(true);
    setSaveMessage(null);

    try {
      // First verify credentials if active provider credentials changed
      const res = await PaymentService.testAndVerifyCredentials(activeTenantId, selectedProviderId, currentConfig);
      
      if (!res.success && currentConfig.enabled) {
        setSaveMessage({
          type: 'error',
          text: `Cannot save invalid credentials for active provider (${selectedProviderId.toUpperCase()}): ${res.message}`
        });
        setSaving(false);
        return;
      }

      await PaymentService.saveTenantSettings(activeTenantId, tenantSettings);
      setSaveMessage({ type: 'success', text: 'BYOPG payment gateway configuration saved securely!' });
      setTimeout(() => setSaveMessage(null), 4000);
    } catch (err: any) {
      console.error('Error saving payment settings:', err);
      setSaveMessage({ type: 'error', text: err.message || 'Failed to save configuration.' });
    } finally {
      setSaving(false);
    }
  };

  const copyToClipboard = (text: string, label: string) => {
    navigator.clipboard.writeText(text);
    setCopiedKey(label);
    setTimeout(() => setCopiedKey(null), 2000);
  };

  const activeGatewayObj = registry.getGateway(tenantSettings.activeProviderId);

  return (
    <div className="space-y-6 max-w-5xl mx-auto">
      {/* Top Header Card */}
      <div className="bg-white border border-slate-200/80 p-5 md:p-6 rounded-xl shadow-2xs flex flex-col md:flex-row md:items-center justify-between gap-5">
        <div className="space-y-1.5">
          <div className="flex items-center gap-2 flex-wrap">
            <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-700 text-[11px] font-medium border border-slate-200/80">
              BYOPG architecture
            </span>
            <span className="px-2 py-0.5 rounded-md bg-emerald-50 text-emerald-700 text-[11px] font-medium border border-emerald-200/80">
              100% direct payouts
            </span>
          </div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
            Payment Gateways
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl leading-relaxed">
            Connect your own merchant credentials directly so guest payments settle straight into your business account.
          </p>
        </div>

        <div className="bg-slate-50 p-3.5 rounded-xl border border-slate-200/80 shrink-0 md:text-right">
          <span className="text-[11px] font-medium text-slate-400 block">Primary merchant gateway</span>
          <div className="text-sm font-semibold text-slate-900 mt-0.5 flex items-center md:justify-end gap-2">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            {activeGatewayObj?.name || tenantSettings.activeProviderId.toUpperCase()}
          </div>
          <span className="text-[11px] font-medium text-slate-500 block mt-0.5 uppercase">
            Mode: {tenantSettings.providerConfigs[tenantSettings.activeProviderId]?.mode || 'sandbox'}
          </span>
        </div>
      </div>

      {/* Tabs Bar */}
      <div className="inline-flex items-center gap-1 bg-slate-100 p-1 rounded-xl border border-slate-200/60 overflow-x-auto max-w-full">
        <button
          onClick={() => setActiveTab('gateways')}
          className={`px-3 py-1.5 rounded-lg font-medium text-xs transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
            activeTab === 'gateways' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <CreditCard className="h-3.5 w-3.5" />
          Gateways ({allGateways.length})
        </button>

        <button
          onClick={() => setActiveTab('currency')}
          className={`px-3 py-1.5 rounded-lg font-medium text-xs transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
            activeTab === 'currency' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Globe className="h-3.5 w-3.5" />
          Currency ({tenantSettings.defaultCurrency || 'USD'})
        </button>

        <button
          onClick={() => setActiveTab('deposit')}
          className={`px-3 py-1.5 rounded-lg font-medium text-xs transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
            activeTab === 'deposit' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <DollarSign className="h-3.5 w-3.5" />
          Deposit &amp; policy
        </button>

        <button
          onClick={() => setActiveTab('health')}
          className={`px-3 py-1.5 rounded-lg font-medium text-xs transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
            activeTab === 'health' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Activity className="h-3.5 w-3.5" />
          Health &amp; diagnostics
        </button>

        <button
          onClick={() => setActiveTab('webhooks')}
          className={`px-3 py-1.5 rounded-lg font-medium text-xs transition-colors flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
            activeTab === 'webhooks' ? 'bg-white text-slate-900 shadow-2xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <RefreshCw className="h-3.5 w-3.5" />
          Webhook monitor
        </button>
      </div>

      {saveMessage && (
        <div className={`px-4 py-3 rounded-xl text-xs font-medium flex items-center justify-between border ${
          saveMessage.type === 'success' ? 'bg-emerald-50 text-emerald-800 border-emerald-200/80' : 'bg-rose-50 text-rose-800 border-rose-200/80'
        }`}>
          <div className="flex items-center gap-2">
            {saveMessage.type === 'success' ? <CheckCircle2 className="h-4 w-4 text-emerald-600" /> : <AlertCircle className="h-4 w-4 text-rose-600" />}
            <span>{saveMessage.text}</span>
          </div>
          <button onClick={() => setSaveMessage(null)} aria-label="Dismiss message" className="text-slate-400 hover:text-slate-700 font-medium cursor-pointer">Dismiss</button>
        </div>
      )}

      {/* TAB 1: GATEWAY PROVIDERS */}
      {activeTab === 'gateways' && (
        <div className="space-y-5">
          {/* Active Provider Selector Grid */}
          <div className="space-y-3">
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Multi-gateway providers
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Enable multiple providers simultaneously. All enabled gateways appear as checkout options.
                </p>
              </div>
              <div className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-700 bg-white px-3 py-1.5 rounded-lg border border-slate-200/80 tabular-nums self-start md:self-auto">
                <span className="text-slate-500">Enabled:</span>
                <span className="font-semibold text-slate-900">
                  {Object.values(tenantSettings.providerConfigs).filter(c => c?.enabled).length} / {allGateways.length}
                </span>
              </div>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
              {allGateways.map((gw) => {
                const isSelected = selectedProviderId === gw.providerId;
                const cfg = tenantSettings.providerConfigs[gw.providerId];
                const isEnabled = cfg?.enabled ?? false;
                const isConnected = cfg?.verificationMeta?.connectionStatus === 'connected';

                return (
                  <button
                    key={gw.providerId}
                    type="button"
                    onClick={() => {
                      setSelectedProviderId(gw.providerId);
                      setVerificationResult(null);
                    }}
                    className={`p-4 rounded-xl border text-left transition-colors relative flex flex-col justify-between min-h-[128px] cursor-pointer ${
                      isSelected
                        ? 'border-slate-900 bg-slate-50/70 ring-1 ring-slate-900/10'
                        : isEnabled
                        ? 'border-emerald-200/80 bg-white hover:border-emerald-300'
                        : 'border-slate-200/80 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-start justify-between w-full gap-2">
                      <span className="font-semibold text-xs text-slate-900 block">{gw.name}</span>
                      <span className={`px-1.5 py-0.5 rounded-md font-medium text-[10px] shrink-0 ${
                        isEnabled 
                          ? 'bg-emerald-50 text-emerald-700 border border-emerald-200/80' 
                          : 'bg-slate-100 text-slate-500'
                      }`}>
                        {isEnabled ? 'Enabled' : 'Off'}
                      </span>
                    </div>

                    <div className="space-y-1 my-2">
                      <div className="flex items-center gap-1.5">
                        <span className={`h-1.5 w-1.5 rounded-full ${isConnected ? 'bg-emerald-500' : 'bg-slate-300'}`} />
                        <span className="text-[11px] text-slate-500">
                          {isConnected ? 'Verified' : 'Not tested'}
                        </span>
                      </div>
                      <span className="text-[10px] font-medium uppercase text-slate-400 block">
                        Mode: {cfg?.mode || 'sandbox'}
                      </span>
                    </div>

                    {/* Enable toggle & Configure button */}
                    <div className="mt-1 flex items-center justify-between border-t border-slate-100 pt-2 w-full">
                      <span className="text-[11px] text-slate-700 font-medium">Configure</span>
                      <div className="flex items-center gap-1.5" onClick={(e) => e.stopPropagation()}>
                        <label className="text-[11px] text-slate-500 cursor-pointer">
                          {isEnabled ? 'Active' : 'Enable'}
                        </label>
                        <input
                          type="checkbox"
                          checked={isEnabled}
                          onChange={(e) => {
                            const updated = e.target.checked;
                            handleConfigChange('enabled', updated);
                          }}
                          className="h-3.5 w-3.5 text-slate-900 rounded border-slate-300 cursor-pointer accent-slate-900"
                        />
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Credential Form */}
          <div className="bg-white rounded-xl border border-slate-200/80 p-5 md:p-6 shadow-2xs space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-slate-100">
              <div>
                <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                  <Key className="h-4 w-4 text-slate-600" />
                  {registry.getGateway(selectedProviderId).name} configuration
                </h3>
                <p className="text-xs text-slate-500 mt-0.5">
                  Enter and verify merchant credentials for {selectedProviderId.toUpperCase()}.
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleVerifyCredentials}
                  disabled={verifying}
                  className="h-9 inline-flex items-center gap-1.5 px-3.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-medium transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <RefreshCw className={`h-3.5 w-3.5 ${verifying ? 'animate-spin' : ''}`} />
                  {verifying ? 'Verifying...' : 'Verify credentials'}
                </button>

                {tenantSettings.activeProviderId !== selectedProviderId && (
                  <button
                    type="button"
                    onClick={() => setTenantSettings({ ...tenantSettings, activeProviderId: selectedProviderId })}
                    className="h-9 px-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-medium transition-colors cursor-pointer"
                  >
                    Set as primary
                  </button>
                )}
              </div>
            </div>

            {/* Merchant Verification Badge */}
            {currentConfig.verificationMeta && (
              <div className={`p-3.5 rounded-xl border flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                currentConfig.verificationMeta.connectionStatus === 'connected'
                  ? 'bg-emerald-50/60 border-emerald-200/80 text-emerald-900'
                  : 'bg-rose-50/60 border-rose-200/80 text-rose-900'
              }`}>
                <div className="flex items-center gap-2.5">
                  {currentConfig.verificationMeta.connectionStatus === 'connected' ? (
                    <CheckCircle2 className="h-4 w-4 text-emerald-600 shrink-0" />
                  ) : (
                    <AlertCircle className="h-4 w-4 text-rose-600 shrink-0" />
                  )}
                  <div>
                    <h4 className="font-semibold text-xs">
                      Merchant account status: {currentConfig.verificationMeta.accountStatus?.toUpperCase() || 'UNVERIFIED'}
                    </h4>
                    <p className="text-xs mt-0.5">
                      Merchant: <strong className="font-semibold">{currentConfig.verificationMeta.merchantName || 'N/A'}</strong> &middot; Mode: <strong className="font-semibold">{currentConfig.verificationMeta.mode?.toUpperCase()}</strong>
                    </p>
                  </div>
                </div>

                <span className="text-[11px] font-mono text-slate-500 tabular-nums">
                  Verified: {new Date(currentConfig.verificationMeta.verifiedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            )}

            {/* Mode Selector */}
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1.5">
                  Environment mode
                </label>
                <select
                  value={currentConfig.mode}
                  onChange={(e) => handleConfigChange('mode', e.target.value as any)}
                  className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-medium text-slate-900 focus:outline-none focus:border-slate-400"
                >
                  <option value="sandbox">Sandbox / Test mode</option>
                  <option value="live">Live production mode</option>
                </select>
              </div>

              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1.5">
                  Gateway enablement
                </label>
                <div className="h-9 flex items-center gap-2.5">
                  <input
                    type="checkbox"
                    id="enableGateway"
                    checked={currentConfig.enabled}
                    onChange={(e) => handleConfigChange('enabled', e.target.checked)}
                    className="h-4 w-4 rounded border-slate-300 accent-slate-900 cursor-pointer"
                  />
                  <label htmlFor="enableGateway" className="text-xs font-medium text-slate-700 cursor-pointer">
                    Enable this provider for merchant checkouts
                  </label>
                </div>
              </div>
            </div>

            {/* Provider Dynamic Fields */}
            {selectedProviderId === 'stripe' && (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1.5">
                    Stripe Secret Key (sk_live_... or sk_test_...)
                  </label>
                  <input
                    type="password"
                    value={currentConfig.secretKey || currentConfig.apiKey || ''}
                    onChange={(e) => {
                      handleConfigChange('secretKey', e.target.value);
                      handleConfigChange('apiKey', e.target.value);
                    }}
                    placeholder="sk_test_..."
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1.5">
                    Stripe Publishable Key (pk_live_... or pk_test_...)
                  </label>
                  <input
                    type="text"
                    value={currentConfig.publicKey || ''}
                    onChange={(e) => handleConfigChange('publicKey', e.target.value)}
                    placeholder="pk_test_..."
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1.5">
                    Stripe Webhook Signing Secret (whsec_...)
                  </label>
                  <input
                    type="password"
                    value={currentConfig.webhookSecret || ''}
                    onChange={(e) => handleConfigChange('webhookSecret', e.target.value)}
                    placeholder="whsec_..."
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>
            )}

            {selectedProviderId === 'xendit' && (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1.5">
                    Xendit Secret API Key (xnd_development_... or xnd_production_...)
                  </label>
                  <input
                    type="password"
                    value={currentConfig.apiKey || currentConfig.secretKey || ''}
                    onChange={(e) => {
                      handleConfigChange('apiKey', e.target.value);
                      handleConfigChange('secretKey', e.target.value);
                    }}
                    placeholder="xnd_development_..."
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1.5">
                    Xendit Callback Token (Verification Secret)
                  </label>
                  <input
                    type="password"
                    value={currentConfig.webhookSecret || ''}
                    onChange={(e) => handleConfigChange('webhookSecret', e.target.value)}
                    placeholder="Verification token from Xendit dashboard..."
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>
            )}

            {selectedProviderId === 'razorpay' && (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1.5">
                    Razorpay Key ID (rzp_test_... or rzp_live_...)
                  </label>
                  <input
                    type="text"
                    value={currentConfig.publicKey || currentConfig.apiKey || ''}
                    onChange={(e) => {
                      handleConfigChange('publicKey', e.target.value);
                      handleConfigChange('apiKey', e.target.value);
                    }}
                    placeholder="rzp_test_..."
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1.5">
                    Razorpay Key Secret
                  </label>
                  <input
                    type="password"
                    value={currentConfig.secretKey || ''}
                    onChange={(e) => handleConfigChange('secretKey', e.target.value)}
                    placeholder="Secret key..."
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1.5">
                    Razorpay Webhook Secret
                  </label>
                  <input
                    type="password"
                    value={currentConfig.webhookSecret || ''}
                    onChange={(e) => handleConfigChange('webhookSecret', e.target.value)}
                    placeholder="Webhook secret..."
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>
            )}

            {selectedProviderId === 'adyen' && (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1.5">
                    Adyen Merchant Account ID
                  </label>
                  <input
                    type="text"
                    value={currentConfig.merchantId || ''}
                    onChange={(e) => handleConfigChange('merchantId', e.target.value)}
                    placeholder="YourAdyenMerchantAccount"
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1.5">
                    Adyen API Key
                  </label>
                  <input
                    type="password"
                    value={currentConfig.apiKey || currentConfig.secretKey || ''}
                    onChange={(e) => {
                      handleConfigChange('apiKey', e.target.value);
                      handleConfigChange('secretKey', e.target.value);
                    }}
                    placeholder="AQEy..."
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>
            )}

            {selectedProviderId === 'paypal' && (
              <div className="space-y-4">
                <div className="p-3.5 bg-slate-50 border border-slate-200/80 rounded-xl text-xs text-slate-700 flex items-start gap-2.5">
                  <span className="px-2 py-0.5 bg-slate-900 text-white rounded text-[10px] font-medium shrink-0 mt-0.5">
                    Web SDK v6
                  </span>
                  <div>
                    <p className="font-semibold text-slate-900">PayPal Web SDK v6 enabled</p>
                    <p className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                      Supports modular SDK loading, server-side client tokens, one-time payment sessions, and real-time eligibility checks.
                    </p>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1.5">
                    PayPal Client ID
                  </label>
                  <input
                    type="text"
                    value={currentConfig.publicKey || currentConfig.apiKey || ''}
                    onChange={(e) => {
                      handleConfigChange('publicKey', e.target.value);
                      handleConfigChange('apiKey', e.target.value);
                    }}
                    placeholder="A..."
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1.5">
                    PayPal Secret Key
                  </label>
                  <input
                    type="password"
                    value={currentConfig.secretKey || ''}
                    onChange={(e) => handleConfigChange('secretKey', e.target.value)}
                    placeholder="E..."
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>
            )}

            {selectedProviderId === 'midtrans' && (
              <div className="space-y-4">
                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1.5">
                    Midtrans Server Key (SB-Mid-server-... or Mid-server-...)
                  </label>
                  <input
                    type="password"
                    value={currentConfig.secretKey || currentConfig.apiKey || ''}
                    onChange={(e) => {
                      handleConfigChange('secretKey', e.target.value);
                      handleConfigChange('apiKey', e.target.value);
                    }}
                    placeholder="SB-Mid-server-..."
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1.5">
                    Midtrans Client Key (SB-Mid-client-... or Mid-client-...)
                  </label>
                  <input
                    type="text"
                    value={currentConfig.publicKey || ''}
                    onChange={(e) => handleConfigChange('publicKey', e.target.value)}
                    placeholder="SB-Mid-client-..."
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>
            )}

            {selectedProviderId === 'wise' && (
              <div className="space-y-4">
                <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-xl">
                  <div className="flex items-start gap-3">
                    <Info className="h-4 w-4 text-slate-500 shrink-0 mt-0.5" />
                    <div className="space-y-1.5">
                      <h4 className="font-semibold text-xs text-slate-900">
                        Wise (TransferWise) developer integration
                      </h4>
                      <p className="text-xs text-slate-600 leading-relaxed">
                        Accept international bank payments with mid-market exchange rates and receive funds in multi-currency accounts.
                      </p>
                      <div className="pt-1 flex items-center gap-4">
                        <a
                          href="https://docs.wise.com/guides/developer"
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-900 hover:underline"
                        >
                          <ExternalLink className="h-3.5 w-3.5" /> Developer docs
                        </a>
                        <a
                          href="https://wise.com/settings/api-tokens"
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-900 hover:underline"
                        >
                          <Key className="h-3.5 w-3.5" /> Generate API token
                        </a>
                      </div>
                    </div>
                  </div>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1.5">
                    Wise API Token (Read/Write)
                  </label>
                  <input
                    type="password"
                    value={currentConfig.apiKey || currentConfig.secretKey || ''}
                    onChange={(e) => {
                      handleConfigChange('apiKey', e.target.value);
                      handleConfigChange('secretKey', e.target.value);
                    }}
                    placeholder="1a2b3c4d-5e6f-7a8b-9c0d-1e2f3a4b5c6d"
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    Generated under Wise Settings &gt; API tokens for profile verification and quotes.
                  </p>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label className="text-xs font-medium text-slate-700 block mb-1.5">
                      Wise Profile ID (optional)
                    </label>
                    <input
                      type="text"
                      value={currentConfig.profileId || ''}
                      onChange={(e) => handleConfigChange('profileId', e.target.value)}
                      placeholder="Auto-detected if left blank"
                      className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                    />
                  </div>

                  <div>
                    <label className="text-xs font-medium text-slate-700 block mb-1.5">
                      Webhook Secret / Public Key (optional)
                    </label>
                    <input
                      type="password"
                      value={currentConfig.webhookSecret || ''}
                      onChange={(e) => handleConfigChange('webhookSecret', e.target.value)}
                      placeholder="Wise webhook public key"
                      className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                    />
                  </div>
                </div>
              </div>
            )}

            {selectedProviderId === 'bank_transfer' && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1.5">
                    Bank name
                  </label>
                  <input
                    type="text"
                    value={currentConfig.bankName || ''}
                    onChange={(e) => handleConfigChange('bankName', e.target.value)}
                    placeholder="Bank Central Asia (BCA)"
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1.5">
                    Account number / IBAN
                  </label>
                  <input
                    type="text"
                    value={currentConfig.accountNumber || ''}
                    onChange={(e) => handleConfigChange('accountNumber', e.target.value)}
                    placeholder="1234567890 or IBAN"
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1.5">
                    SWIFT / BIC code
                  </label>
                  <input
                    type="text"
                    value={currentConfig.swiftCode || ''}
                    onChange={(e) => handleConfigChange('swiftCode', e.target.value.toUpperCase())}
                    placeholder="CENAIDJA"
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono uppercase text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                  <p className="text-[11px] text-slate-500 mt-1">
                    8 or 11 character code for international wire and Wise/Revolut transfers.
                  </p>
                </div>

                <div>
                  <label className="text-xs font-medium text-slate-700 block mb-1.5">
                    Account holder name
                  </label>
                  <input
                    type="text"
                    value={currentConfig.accountHolder || ''}
                    onChange={(e) => handleConfigChange('accountHolder', e.target.value)}
                    placeholder="PT Bali Adventours"
                    className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                </div>

                <div className="sm:col-span-2">
                  <label className="text-xs font-medium text-slate-700 block mb-1.5">
                    Bank instructions for guests
                  </label>
                  <textarea
                    rows={2}
                    value={currentConfig.instructions || ''}
                    onChange={(e) => handleConfigChange('instructions', e.target.value)}
                    placeholder="Please include your Booking ID in the transfer reference line."
                    className="w-full bg-white border border-slate-200 rounded-lg p-3 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                  />
                </div>
              </div>
            )}

            {selectedProviderId === 'pay_on_arrival' && (
              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1.5">
                  Pay on arrival / cash instructions
                </label>
                <textarea
                  rows={2}
                  value={currentConfig.instructions || ''}
                  onChange={(e) => handleConfigChange('instructions', e.target.value)}
                  placeholder="You can pay cash or card directly to your guide or driver upon arrival."
                  className="w-full bg-white border border-slate-200 rounded-lg p-3 text-xs text-slate-900 focus:outline-none focus:border-slate-400"
                />
              </div>
            )}

            <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
              <button
                type="button"
                onClick={() => handleSave()}
                disabled={saving}
                className="h-9 inline-flex items-center gap-2 px-4 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-lg text-xs transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Save className={`h-3.5 w-3.5 ${saving ? 'animate-spin' : ''}`} />
                {saving ? 'Saving & testing...' : 'Save gateway configuration'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* TAB 2: HEALTH & DIAGNOSTIC */}
      {activeTab === 'health' && (
        <PaymentHealthDashboard
          tenantId={activeTenantId}
          activeProviderName={registry.getGateway(tenantSettings.activeProviderId)?.name || tenantSettings.activeProviderId}
          lastDiagnostic={tenantSettings.lastDiagnostic}
          onDiagnosticComplete={(result) => setTenantSettings({ ...tenantSettings, lastDiagnostic: result })}
        />
      )}

      {/* TAB 3: WEBHOOK MONITOR */}
      {activeTab === 'webhooks' && (
        <WebhookMonitor tenantId={activeTenantId} />
      )}

      {/* TAB 4: DEPOSIT & POLICY RULES */}
      {activeTab === 'deposit' && (
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 md:p-6 shadow-2xs space-y-5">
          <div className="pb-4 border-b border-slate-100">
            <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
              <DollarSign className="h-4 w-4 text-slate-600" />
              Deposit &amp; booking confirmation rules
            </h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Configure deposit amounts, partial payment percentages, and automated confirmation behavior.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1.5">
                Default storefront currency
              </label>
              <select
                value={tenantSettings.defaultCurrency || 'USD'}
                onChange={(e) => setTenantSettings({ ...tenantSettings, defaultCurrency: e.target.value, depositCurrency: e.target.value })}
                className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-medium text-slate-900 focus:outline-none focus:border-slate-400"
              >
                {SUPPORTED_CURRENCIES_LIST.map((c) => (
                  <option key={c.code} value={c.code}>
                    {c.code} — {c.name} ({c.symbol})
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-xs font-medium text-slate-700 block mb-1.5">
                Deposit requirement type
              </label>
              <select
                value={tenantSettings.depositType}
                onChange={(e) => setTenantSettings({ ...tenantSettings, depositType: e.target.value as any })}
                className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-medium text-slate-900 focus:outline-none focus:border-slate-400"
              >
                <option value="full">100% full payment upfront</option>
                <option value="percentage">Percentage deposit (e.g. 50%)</option>
                <option value="fixed">Fixed deposit amount (e.g. $50)</option>
              </select>
            </div>

            {tenantSettings.depositType === 'percentage' && (
              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1.5">
                  Required deposit percentage (%)
                </label>
                <input
                  type="number"
                  min="1"
                  max="100"
                  value={tenantSettings.depositPercentage}
                  onChange={(e) => setTenantSettings({ ...tenantSettings, depositPercentage: Number(e.target.value) })}
                  className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono tabular-nums text-slate-900 focus:outline-none focus:border-slate-400"
                />
              </div>
            )}

            {tenantSettings.depositType === 'fixed' && (
              <div>
                <label className="text-xs font-medium text-slate-700 block mb-1.5">
                  Fixed deposit amount ({tenantSettings.defaultCurrency || 'USD'})
                </label>
                <input
                  type="number"
                  min="1"
                  value={tenantSettings.fixedDepositAmount || 50}
                  onChange={(e) => setTenantSettings({ ...tenantSettings, fixedDepositAmount: Number(e.target.value) })}
                  className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono tabular-nums text-slate-900 focus:outline-none focus:border-slate-400"
                />
              </div>
            )}

            <div className="sm:col-span-2 pt-1">
              <div className="flex items-center gap-2.5">
                <input
                  type="checkbox"
                  id="autoConfirm"
                  checked={tenantSettings.autoConfirmOnPayment}
                  onChange={(e) => setTenantSettings({ ...tenantSettings, autoConfirmOnPayment: e.target.checked })}
                  className="h-4 w-4 rounded border-slate-300 accent-slate-900 cursor-pointer"
                />
                <label htmlFor="autoConfirm" className="text-xs font-medium text-slate-700 cursor-pointer">
                  Automatically mark booking as confirmed upon successful gateway payment receipt
                </label>
              </div>
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
            <button
              type="button"
              onClick={() => handleSave()}
              disabled={saving}
              className="h-9 inline-flex items-center gap-2 px-4 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-lg text-xs transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Save className={`h-3.5 w-3.5 ${saving ? 'animate-spin' : ''}`} />
              {saving ? 'Saving...' : 'Save deposit rules'}
            </button>
          </div>
        </div>
      )}

      {/* TAB 5: DEFAULT CURRENCY & RATES */}
      {activeTab === 'currency' && (
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 md:p-6 shadow-2xs space-y-5">
          <div className="pb-4 border-b border-slate-100 flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div>
              <h3 className="text-base font-semibold text-slate-900 flex items-center gap-2">
                <Globe className="h-4 w-4 text-slate-600" />
                Default currency &amp; multi-currency settings
              </h3>
              <p className="text-xs text-slate-500 mt-0.5">
                Set the default currency shown across tours, car rentals, invoices, and checkout.
              </p>
            </div>
            <div className="inline-flex items-center gap-2 px-3 py-1.5 bg-slate-50 text-slate-700 rounded-lg border border-slate-200 text-xs font-medium self-start md:self-auto">
              <span className="text-slate-500">Active default:</span>
              <span className="bg-slate-900 text-white px-2 py-0.5 rounded font-mono text-[11px]">{tenantSettings.defaultCurrency || 'USD'}</span>
            </div>
          </div>

          {/* Currency Selector Grid */}
          <div>
            <label className="text-xs font-medium text-slate-700 block mb-3">
              Primary default currency
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3">
              {SUPPORTED_CURRENCIES_LIST.map((cur) => {
                const isSelected = (tenantSettings.defaultCurrency || 'USD') === cur.code;
                return (
                  <button
                    key={cur.code}
                    type="button"
                    onClick={() => setTenantSettings({ ...tenantSettings, defaultCurrency: cur.code, depositCurrency: cur.code })}
                    className={`p-3.5 rounded-xl border text-left transition-colors relative flex flex-col justify-between cursor-pointer ${
                      isSelected
                        ? 'border-slate-900 bg-slate-50 ring-1 ring-slate-900/10'
                        : 'border-slate-200/80 bg-white hover:border-slate-300'
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-mono font-semibold text-slate-900 text-sm">{cur.code}</span>
                      {isSelected ? (
                        <span className="h-4 w-4 rounded-full bg-slate-900 text-white flex items-center justify-center">
                          <Check className="h-2.5 w-2.5 stroke-[3]" />
                        </span>
                      ) : (
                        <span className="text-xs font-medium text-slate-400">{cur.symbol}</span>
                      )}
                    </div>
                    <div className="mt-2">
                      <div className="text-xs font-medium text-slate-700 truncate">{cur.name}</div>
                      <div className="text-[11px] text-slate-400 truncate mt-0.5">{cur.region}</div>
                    </div>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Multi-currency switch */}
          <div className="p-4 bg-slate-50 border border-slate-200/80 rounded-xl">
            <div className="flex items-center justify-between gap-4">
              <div>
                <h4 className="text-xs font-semibold text-slate-900">Real-time currency converter for international guests</h4>
                <p className="text-xs text-slate-500 mt-0.5">
                  Allow visitors to switch display currencies on the storefront while base amounts remain anchored to your default currency.
                </p>
              </div>
              <input
                type="checkbox"
                id="currencyConversion"
                checked={tenantSettings.currencyConversionEnabled ?? true}
                onChange={(e) => setTenantSettings({ ...tenantSettings, currencyConversionEnabled: e.target.checked })}
                className="h-4 w-4 rounded border-slate-300 accent-slate-900 cursor-pointer shrink-0"
              />
            </div>
          </div>

          <div className="pt-4 border-t border-slate-100 flex items-center justify-end">
            <button
              type="button"
              onClick={() => handleSave()}
              disabled={saving}
              className="h-9 inline-flex items-center gap-2 px-4 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-lg text-xs transition-colors disabled:opacity-50 cursor-pointer"
            >
              <Save className={`h-3.5 w-3.5 ${saving ? 'animate-spin' : ''}`} />
              {saving ? 'Saving...' : 'Save default currency'}
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
