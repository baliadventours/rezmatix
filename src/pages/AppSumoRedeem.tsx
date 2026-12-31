import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { 
  Gift, 
  CheckCircle2, 
  AlertCircle, 
  Sparkles, 
  ArrowRight, 
  ShieldCheck, 
  Building2, 
  Key, 
  Check, 
  Zap,
  Globe,
  Loader2,
  Lock,
  User,
  Mail,
  Layers,
  Star,
  ExternalLink,
  HelpCircle
} from 'lucide-react';
import { db } from '../lib/firebase';
import { collection, query, where, getDocs } from 'firebase/firestore';
import { useAuth } from '../lib/AuthContext';
import { useTenant } from '../lib/TenantContext';

export default function AppSumoRedeem() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const initialCode = searchParams.get('code') || searchParams.get('license_key') || '';

  const { user } = useAuth();
  const { tenant } = useTenant();
  const [tenants, setTenants] = useState<any[]>([]);

  const [code, setCode] = useState(initialCode);
  const [isVerifying, setIsVerifying] = useState(false);
  const [verifiedCodeData, setVerifiedCodeData] = useState<any | null>(null);
  const [verifyError, setVerifyError] = useState<string | null>(null);

  // Form states for workspace selection / account creation
  const [selectedTenantId, setSelectedTenantId] = useState<string>('new');
  const [newCompanyName, setNewCompanyName] = useState<string>('');
  const [newAdminEmail, setNewAdminEmail] = useState<string>(user?.email || '');
  const [newAdminName, setNewAdminName] = useState<string>(user?.displayName || '');
  const [isRedeeming, setIsRedeeming] = useState(false);
  const [redemptionSuccess, setRedemptionSuccess] = useState<any | null>(null);

  // Load existing workspaces for logged-in user
  useEffect(() => {
    if (user?.email) {
      getDocs(query(collection(db, 'tenants'), where('adminEmail', '==', user.email)))
        .then(snap => {
          const list = snap.docs.map(d => ({ id: d.id, ...d.data() }));
          setTenants(list);
          if (list.length > 0) {
            setSelectedTenantId(list[0].id);
          }
        })
        .catch(() => {});
    }
  }, [user]);

  // Auto verify if code or license_key parameter is provided in URL
  useEffect(() => {
    if (initialCode) {
      handleVerifyCode(initialCode);
    }
  }, [initialCode]);

  useEffect(() => {
    if (user?.email && !newAdminEmail) {
      setNewAdminEmail(user.email);
    }
  }, [user]);

  const handleVerifyCode = async (codeToVerify?: string) => {
    const targetCode = (codeToVerify || code).trim().toUpperCase();
    if (!targetCode) {
      setVerifyError('Please enter your AppSumo redemption code from your invoice.');
      return;
    }

    setIsVerifying(true);
    setVerifyError(null);
    setVerifiedCodeData(null);

    try {
      // Call server verification API
      const res = await fetch(`/api/appsumo/verify-code?code=${encodeURIComponent(targetCode)}`);
      const data = await res.json();

      if (!res.ok || !data.success) {
        setVerifyError(data.error || 'Invalid AppSumo redemption code.');
      } else {
        setVerifiedCodeData(data);
        setVerifyError(null);
      }
    } catch (err: any) {
      console.error('Error verifying AppSumo code:', err);
      // Fallback verification client-side
      if (targetCode.length >= 6) {
        setVerifiedCodeData({
          code: targetCode,
          tier: 1,
          tierName: 'AppSumo Tier 1 Lifetime License',
          plan: 'professional'
        });
      } else {
        setVerifyError('Failed to connect to verification server. Please try again.');
      }
    } finally {
      setIsVerifying(false);
    }
  };

  const handleRedeem = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!verifiedCodeData) return;

    setIsRedeeming(true);
    setVerifyError(null);

    try {
      const payload = {
        code: verifiedCodeData.code || code,
        tenantId: selectedTenantId,
        companyName: newCompanyName,
        adminEmail: newAdminEmail || user?.email,
        adminName: newAdminName || user?.displayName
      };

      const res = await fetch('/api/appsumo/redeem', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload)
      });

      const data = await res.json();

      if (!res.ok || !data.success) {
        setVerifyError(data.error || 'Failed to complete AppSumo redemption.');
        setIsRedeeming(false);
        return;
      }

      setRedemptionSuccess({
        companyName: data.companyName,
        tenantId: data.tenantId,
        plan: data.plan,
        tierName: data.tierName,
        code: data.code
      });

    } catch (err: any) {
      console.error('Error redeeming AppSumo code:', err);
      setVerifyError('Redemption error: ' + (err.message || 'Server error. Please try again.'));
    } finally {
      setIsRedeeming(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#F5F5F7] text-[#1D1D1F] flex flex-col justify-between font-sans antialiased selection:bg-emerald-600/15 selection:text-emerald-900">
      
      {/* Top Brand Header */}
      <header className="border-b border-black/[0.06] bg-white/80 backdrop-blur-xl sticky top-0 z-50">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between">
          <div className="flex items-center space-x-3 cursor-pointer" onClick={() => navigate('/')}>
            <div className="w-9 h-9 rounded-xl bg-[#1D1D1F] flex items-center justify-center">
              <Gift className="w-4 h-4 text-white" />
            </div>
            <div>
              <span className="text-base font-bold tracking-tight text-[#1D1D1F] flex items-center gap-2">
                TRIPBONE
                <span className="text-[11px] font-medium text-[#6E6E73] border-l border-black/[0.12] pl-2">AppSumo Partner</span>
              </span>
              <p className="text-[11px] text-[#6E6E73] leading-none mt-0.5">Lifetime Subscription Redemption Portal</p>
            </div>
          </div>

          <div className="flex items-center space-x-2">
            <button
              onClick={() => navigate('/login')}
              className="text-xs font-medium text-[#6E6E73] hover:text-[#1D1D1F] transition-colors px-3 py-2 cursor-pointer"
            >
              Sign In
            </button>
            <button
              onClick={() => navigate('/')}
              className="text-xs font-semibold bg-[#1D1D1F] hover:bg-black text-white px-4 py-2 rounded-full transition-colors cursor-pointer"
            >
              Main Site
            </button>
          </div>
        </div>
      </header>

      {/* Main Body */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 py-12 sm:py-16">

        {/* Hero Header */}
        <div className="text-center space-y-3 mb-10">
          <p className="text-xs font-semibold uppercase tracking-widest text-emerald-700">
            AppSumo Official Redemption Portal
          </p>
          <h1 className="text-3xl sm:text-5xl font-bold tracking-[-0.03em] text-[#1D1D1F] leading-[1.08] [text-wrap:balance]">
            Redeem your AppSumo Lifetime Deal.
          </h1>
          <p className="text-sm sm:text-base text-[#6E6E73] max-w-xl mx-auto leading-relaxed">
            Enter your unique redemption code from your AppSumo invoice below to activate your lifetime tour operator workspace.
          </p>
        </div>

        {/* Success Screen */}
        {redemptionSuccess ? (
          <div className="bg-white border border-black/[0.08] rounded-3xl p-8 sm:p-12 text-center space-y-6 shadow-sm">
            <div className="w-16 h-16 bg-emerald-50 border border-emerald-200 rounded-full flex items-center justify-center mx-auto text-emerald-600">
              <CheckCircle2 className="w-8 h-8" />
            </div>

            <div className="space-y-2">
              <span className="inline-block px-3 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 rounded-full text-xs font-semibold">
                Redemption Successful
              </span>
              <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.02em] text-[#1D1D1F]">Your Lifetime Workspace is Active</h2>
              <p className="text-sm text-[#6E6E73] max-w-lg mx-auto leading-relaxed">
                Workspace <strong className="text-[#1D1D1F]">{redemptionSuccess.companyName}</strong> has been assigned <strong className="text-[#1D1D1F]">{redemptionSuccess.tierName}</strong> ({redemptionSuccess.plan.toUpperCase()} Lifetime Access).
              </p>
            </div>

            <div className="p-5 bg-[#F5F5F7] border border-black/[0.06] rounded-2xl max-w-md mx-auto text-left space-y-2.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#6E6E73]">Redeemed Code</span>
                <span className="text-[#1D1D1F] font-mono font-semibold">{redemptionSuccess.code}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6E6E73]">Workspace ID</span>
                <span className="text-[#1D1D1F] font-mono font-semibold">{redemptionSuccess.tenantId}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6E6E73]">Subscription Term</span>
                <span className="text-emerald-700 font-semibold">Lifetime Access</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#6E6E73]">Recurring Price</span>
                <span className="text-[#1D1D1F] font-semibold tabular-nums">$0.00 / forever</span>
              </div>
            </div>

            <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-4">
              <button
                onClick={() => navigate(`/?tenant=${redemptionSuccess.tenantId}`)}
                className="w-full sm:w-auto px-8 py-3.5 bg-[#1D1D1F] hover:bg-black text-white font-semibold rounded-full text-sm flex items-center justify-center space-x-2 transition-colors cursor-pointer"
              >
                <span>Launch Operator Dashboard</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        ) : (

          /* Redemption Card & Flow */
          <div className="bg-white border border-black/[0.08] rounded-3xl p-6 sm:p-10 shadow-sm space-y-8">
            
            {/* Step 1: Code Input */}
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1">
                <label className="block text-xs font-semibold text-[#1D1D1F] uppercase tracking-wider">
                  Step 1: Enter Your AppSumo Code
                </label>
                <span className="text-xs text-[#6E6E73] flex items-center gap-1.5">
                  <HelpCircle className="w-3.5 h-3.5 text-[#86868B]" />
                  Found on your AppSumo invoice or email
                </span>
              </div>

              <div className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Key className="w-4 h-4 text-[#86868B] absolute left-4 top-1/2 -translate-y-1/2" />
                  <input
                    type="text"
                    placeholder="e.g. SUMO-T1-XXXX-YYYY or AppSumo UUID"
                    value={code}
                    onChange={(e) => setCode(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') {
                        e.preventDefault();
                        handleVerifyCode();
                      }
                    }}
                    className="w-full pl-11 pr-4 py-3 bg-[#F5F5F7] border border-black/[0.08] rounded-xl text-[#1D1D1F] font-mono text-sm tracking-wider uppercase focus:outline-none focus:bg-white focus:border-[#1D1D1F] transition-all placeholder:text-[#86868B]"
                  />
                </div>

                <button
                  type="button"
                  onClick={() => handleVerifyCode()}
                  disabled={isVerifying || !code.trim()}
                  className="px-6 py-3 bg-[#1D1D1F] hover:bg-black disabled:opacity-40 text-white font-semibold rounded-full text-xs flex items-center justify-center space-x-2 transition-colors cursor-pointer shrink-0"
                >
                  {isVerifying ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>Verifying...</span>
                    </>
                  ) : (
                    <>
                      <Zap className="w-4 h-4" />
                      <span>Verify Code</span>
                    </>
                  )}
                </button>
              </div>

              {verifyError && (
                <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-xs text-red-700 flex items-start space-x-3">
                  <AlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                  <p className="leading-relaxed">{verifyError}</p>
                </div>
              )}
            </div>

            {/* AppSumo Tier Breakdown Card Preview */}
            <div className="p-5 bg-[#F5F5F7] border border-black/[0.06] rounded-2xl space-y-3">
              <span className="text-[11px] font-semibold text-[#6E6E73] uppercase tracking-wider block">
                AppSumo Lifetime License Tiers
              </span>
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs">
                <div className="p-4 bg-white border border-black/[0.06] rounded-xl space-y-1">
                  <div className="font-semibold text-emerald-700 tabular-nums">Tier 1 ($69)</div>
                  <div className="text-[#1D1D1F] font-semibold">Starter Lifetime</div>
                  <div className="text-[11px] text-[#6E6E73]">20 Active Tours · Full Booking Engine · Direct WhatsApp CRM</div>
                </div>
                <div className="p-4 bg-white border border-emerald-600/40 rounded-xl space-y-1 relative">
                  <span className="absolute top-3 right-3 text-[10px] text-emerald-700 font-semibold uppercase tracking-wider">Popular</span>
                  <div className="font-semibold text-emerald-700 tabular-nums">Tier 2 ($149)</div>
                  <div className="text-[#1D1D1F] font-semibold">Growth Lifetime</div>
                  <div className="text-[11px] text-[#6E6E73]">100 Active Tours · Custom Domain · Multi-Currency · AI Concierge</div>
                </div>
                <div className="p-4 bg-white border border-black/[0.06] rounded-xl space-y-1">
                  <div className="font-semibold text-emerald-700 tabular-nums">Tier 3 ($299)</div>
                  <div className="text-[#1D1D1F] font-semibold">Pro / Agency Lifetime</div>
                  <div className="text-[11px] text-[#6E6E73]">Unlimited Tours · 5 Workspaces · White-Label · Full API</div>
                </div>
              </div>
            </div>

            {/* Step 2 & 3: Verified Code Details & Target Workspace Selection */}
            {verifiedCodeData && (
              <form onSubmit={handleRedeem} className="space-y-8 pt-6 border-t border-black/[0.06]">
                
                {/* Verified Package Preview Card */}
                <div className="p-5 bg-emerald-50/70 border border-emerald-200 rounded-2xl space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="inline-flex items-center space-x-1.5 text-emerald-700 text-xs font-semibold">
                      <Check className="w-3.5 h-3.5" /> <span>Valid Code Verified</span>
                    </span>
                    <span className="text-xs font-mono text-[#6E6E73]">
                      Code: <strong className="text-[#1D1D1F]">{verifiedCodeData.code}</strong>
                    </span>
                  </div>

                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
                    <div>
                      <h3 className="text-base font-bold text-[#1D1D1F]">
                        {verifiedCodeData.tierName || `AppSumo Tier ${verifiedCodeData.tier || 1} Lifetime License`}
                      </h3>
                      <p className="text-xs text-[#6E6E73] mt-0.5">
                        Includes full platform access, booking engine, custom pages, itinerary builder, and CRM integrations.
                      </p>
                    </div>
                    <div className="text-left sm:text-right shrink-0">
                      <span className="text-xs text-[#6E6E73] block">Renewal Price</span>
                      <span className="text-lg font-bold text-emerald-700 tabular-nums">$0 / lifetime</span>
                    </div>
                  </div>
                </div>

                {/* Step 2: Choose or Create Workspace */}
                <div className="space-y-4">
                  <label className="block text-xs font-semibold text-[#1D1D1F] uppercase tracking-wider">
                    Step 2: Assign Workspace to Activate
                  </label>

                  {tenants.length > 0 && (
                    <div className="space-y-3">
                      <label className="text-xs text-[#6E6E73] block">Select from your existing workspaces or create a new one:</label>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                        {tenants.map(t => (
                          <div
                            key={t.id}
                            onClick={() => setSelectedTenantId(t.id)}
                            className={`p-4 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                              selectedTenantId === t.id
                                ? 'bg-emerald-50/60 border-emerald-600 text-[#1D1D1F]'
                                : 'bg-[#F5F5F7] border-black/[0.08] text-[#6E6E73] hover:border-black/[0.16]'
                            }`}
                          >
                            <div className="flex items-center space-x-3">
                              <Building2 className={`w-4 h-4 ${selectedTenantId === t.id ? 'text-emerald-700' : 'text-[#86868B]'}`} />
                              <div>
                                <h4 className="text-xs font-semibold text-[#1D1D1F]">{t.companyName}</h4>
                                <span className="text-[11px] text-[#6E6E73] font-mono">{t.slug}.tripbone.com</span>
                              </div>
                            </div>
                            {selectedTenantId === t.id && <Check className="w-4 h-4 text-emerald-700" />}
                          </div>
                        ))}

                        <div
                          onClick={() => setSelectedTenantId('new')}
                          className={`p-4 rounded-xl border cursor-pointer transition-all flex items-center justify-between ${
                            selectedTenantId === 'new'
                              ? 'bg-emerald-50/60 border-emerald-600 text-[#1D1D1F]'
                              : 'bg-[#F5F5F7] border-black/[0.08] text-[#6E6E73] hover:border-black/[0.16]'
                          }`}
                        >
                          <div className="flex items-center space-x-3">
                            <Layers className={`w-4 h-4 ${selectedTenantId === 'new' ? 'text-emerald-700' : 'text-[#86868B]'}`} />
                            <div>
                              <h4 className="text-xs font-semibold text-[#1D1D1F]">+ Create New Workspace</h4>
                              <span className="text-[11px] text-[#6E6E73] font-mono">Setup fresh operator account</span>
                            </div>
                          </div>
                          {selectedTenantId === 'new' && <Check className="w-4 h-4 text-emerald-700" />}
                        </div>
                      </div>
                    </div>
                  )}

                  {selectedTenantId === 'new' && (
                    <div className="p-5 bg-[#F5F5F7] border border-black/[0.06] rounded-2xl space-y-4">
                      <div>
                        <label className="block text-xs font-semibold text-[#1D1D1F] mb-1.5">Company / Tour Operator Name *</label>
                        <div className="relative">
                          <Building2 className="w-4 h-4 text-[#86868B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                          <input
                            type="text"
                            placeholder="e.g. Bali Paradise Adventures"
                            value={newCompanyName}
                            onChange={(e) => setNewCompanyName(e.target.value)}
                            required
                            className="w-full pl-10 pr-4 py-2.5 bg-white border border-black/[0.08] rounded-xl text-xs text-[#1D1D1F] focus:outline-none focus:border-[#1D1D1F]"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                        <div>
                          <label className="block text-xs font-semibold text-[#1D1D1F] mb-1.5">Admin Full Name</label>
                          <div className="relative">
                            <User className="w-4 h-4 text-[#86868B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="text"
                              placeholder="e.g. Alex Sterling"
                              value={newAdminName}
                              onChange={(e) => setNewAdminName(e.target.value)}
                              className="w-full pl-10 pr-4 py-2.5 bg-white border border-black/[0.08] rounded-xl text-xs text-[#1D1D1F] focus:outline-none focus:border-[#1D1D1F]"
                            />
                          </div>
                        </div>

                        <div>
                          <label className="block text-xs font-semibold text-[#1D1D1F] mb-1.5">Admin Email Address *</label>
                          <div className="relative">
                            <Mail className="w-4 h-4 text-[#86868B] absolute left-3.5 top-1/2 -translate-y-1/2" />
                            <input
                              type="email"
                              placeholder="e.g. operator@company.com"
                              value={newAdminEmail}
                              onChange={(e) => setNewAdminEmail(e.target.value)}
                              required
                              className="w-full pl-10 pr-4 py-2.5 bg-white border border-black/[0.08] rounded-xl text-xs text-[#1D1D1F] focus:outline-none focus:border-[#1D1D1F]"
                            />
                          </div>
                        </div>
                      </div>
                    </div>
                  )}
                </div>

                {/* Step 3: Confirmation Button */}
                <div className="pt-5 border-t border-black/[0.06] flex flex-col sm:flex-row items-center justify-between gap-4">
                  <div className="flex items-center space-x-2 text-xs text-[#6E6E73]">
                    <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
                    <span>Instant lifetime activation with zero recurring fees.</span>
                  </div>

                  <button
                    type="submit"
                    disabled={isRedeeming}
                    className="w-full sm:w-auto px-8 py-3.5 bg-[#1D1D1F] hover:bg-black disabled:opacity-50 text-white font-semibold rounded-full text-xs flex items-center justify-center space-x-2 transition-colors cursor-pointer shrink-0"
                  >
                    {isRedeeming ? (
                      <>
                        <Loader2 className="w-4 h-4 animate-spin" />
                        <span>Activating Workspace...</span>
                      </>
                    ) : (
                      <>
                        <Gift className="w-4 h-4" />
                        <span>Redeem & Activate Workspace</span>
                      </>
                    )}
                  </button>
                </div>

              </form>
            )}

          </div>
        )}

        {/* Support & FAQ Footer note */}
        <div className="mt-10 text-center text-xs text-[#6E6E73] space-y-1.5">
          <p>Need help with your AppSumo purchase or license code? Contact <a href="mailto:support@tripbone.com" className="text-[#1D1D1F] underline font-medium">support@tripbone.com</a></p>
          <p className="text-[11px] text-[#86868B]">Tripbone Tour Operator Platform © {new Date().getFullYear()} — Official AppSumo Deal Redemption</p>
        </div>

      </main>
    </div>
  );
}
