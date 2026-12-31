import React, { useState, useEffect, useMemo } from "react";
import { 
  CreditCard, 
  CheckCircle2, 
  Zap, 
  Check, 
  ArrowRight, 
  ShieldCheck, 
  Download, 
  Clock, 
  AlertCircle, 
  FileText, 
  ExternalLink,
  Printer,
  X,
  RefreshCw,
  DollarSign,
  ChevronRight,
  TrendingUp,
  Receipt,
  Search,
  Filter,
  Eye
} from "lucide-react";
import { cn } from "../../lib/utils";
import { auth, db, doc, setDoc, getActiveTenantId, collection, onSnapshot } from "../../lib/firebase";
import { generateInvoiceNumber } from "../../lib/planUtils";

interface BillingViewProps {
  tenantData: any;
  setTenantData?: React.Dispatch<React.SetStateAction<any>>;
  tours?: any[];
  bookings?: any[];
  tenantInvoices?: any[];
  currentUser?: any;
}

export const BillingView: React.FC<BillingViewProps> = ({ 
  tenantData, 
  setTenantData,
  tours = [],
  bookings = [],
  tenantInvoices = [],
  currentUser
}) => {
  const [invoices, setInvoices] = useState<any[]>(tenantInvoices);
  const [selectedInvoiceForPayment, setSelectedInvoiceForPayment] = useState<any | null>(null);
  const [selectedInvoiceForView, setSelectedInvoiceForView] = useState<any | null>(null);
  const [billingCycle, setBillingCycle] = useState<'monthly' | 'yearly' | 'lifetime'>('monthly');
  const [isUpdatingPlan, setIsUpdatingPlan] = useState<string | null>(null);
  const [isPayingInvoice, setIsPayingInvoice] = useState(false);
  const [isGeneratingInvoice, setIsGeneratingInvoice] = useState(false);
  const [isCancelling, setIsCancelling] = useState(false);
  const [notification, setNotification] = useState<{ type: 'success' | 'error'; message: string } | null>(null);
  const [invoiceSearchQuery, setInvoiceSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'ALL' | 'PAID' | 'UNPAID' | 'OVERDUE'>('ALL');

  const activeTenantId = getActiveTenantId() || tenantData?.id || tenantData?.slug || tenantData?.tenantId || '';

  // All potential tenant ID identifiers to ensure 100% data discovery
  const candidateTenantIds = useMemo(() => {
    const ids = new Set<string>();
    if (activeTenantId) {
      ids.add(String(activeTenantId));
      ids.add(String(activeTenantId).replace(/^tenant_/, ''));
      if (!String(activeTenantId).startsWith('tenant_')) {
        ids.add(`tenant_${activeTenantId}`);
      }
    }
    if (tenantData?.id) {
      ids.add(String(tenantData.id));
      ids.add(String(tenantData.id).replace(/^tenant_/, ''));
      if (!String(tenantData.id).startsWith('tenant_')) {
        ids.add(`tenant_${tenantData.id}`);
      }
    }
    if (tenantData?.slug) {
      ids.add(String(tenantData.slug));
      ids.add(`tenant_${tenantData.slug}`);
    }
    if (tenantData?.tenantId) {
      ids.add(String(tenantData.tenantId));
      ids.add(`tenant_${tenantData.tenantId}`);
    }
    return Array.from(ids).filter(Boolean);
  }, [activeTenantId, tenantData?.id, tenantData?.slug, tenantData?.tenantId]);

  // Realtime listener for invoices matching any workspace tenant identifier
  useEffect(() => {
    try {
      const unsubscribe = onSnapshot(collection(db, 'invoices'), (snapshot) => {
        const list: any[] = [];
        const todayTime = Date.now();
        const compName = (tenantData?.companyName || '').toLowerCase().trim();

        snapshot.forEach((d) => {
          const data = d.data();
          const docId = d.id;
          const invoiceTenantId = data.tenantId || data.tenant || data.tenant_id;
          const invoiceTenantName = (data.tenantName || '').toLowerCase().trim();

          const matchesTenant = candidateTenantIds.length === 0 || 
            candidateTenantIds.includes(invoiceTenantId) ||
            candidateTenantIds.some(cid => docId.startsWith(cid + '_') || docId === cid) ||
            (compName && invoiceTenantName && compName === invoiceTenantName);

          if (!matchesTenant) return;

          let st = (data.status || '').toUpperCase();
          const isPaid = st === 'PAID';
          const isLife = data.billingInterval === 'lifetime' || String(data.dueDate || '').toLowerCase().includes('lifetime');
          const dueMs = data.dueDate && !isLife && data.dueDate !== 'Lifetime Access' ? new Date(data.dueDate).getTime() : 0;
          const isPastDue = !isPaid && !isLife && (
            st === 'OVERDUE' ||
            (dueMs > 0 && dueMs < todayTime) ||
            (tenantData?.trialEnds && new Date(tenantData.trialEnds).getTime() < todayTime && tenantData.status === 'past_due')
          );

          if (isPastDue && !isPaid) {
            st = 'OVERDUE';
          } else if (!st || st === 'PENDING') {
            st = 'UNPAID';
          }

          const computedNo = (data.no && /\d/.test(data.no))
            ? (data.no.startsWith('INV-') ? data.no : `INV-${data.no}`)
            : generateInvoiceNumber(data, invoiceTenantId || docId);

          list.push({ 
            id: docId, 
            ...data, 
            status: st, 
            isOverdue: isPastDue,
            no: computedNo,
            amount: data.amount || (data.price ? `$${data.price}.00` : '$49.00')
          });
        });

        list.sort((a, b) => new Date(b.createdAt || b.invoiceDate || 0).getTime() - new Date(a.createdAt || a.invoiceDate || 0).getTime());
        setInvoices(list);
      }, (err) => {
        console.warn("Realtime invoices listener note:", err);
      });

      return () => unsubscribe();
    } catch (e) {
      console.warn("Error setting up invoice listener:", e);
    }
  }, [candidateTenantIds, tenantData?.trialEnds, tenantData?.status, tenantData?.companyName]);

  // Initial synchronization fallback from prop
  useEffect(() => {
    if (tenantInvoices && tenantInvoices.length > 0 && invoices.length === 0) {
      setInvoices(tenantInvoices);
    }
  }, [tenantInvoices, invoices.length]);

  // Plan pricing tiers
  const pricingPlans = [
    {
      id: 'starter',
      name: 'Starter Plan',
      monthlyPrice: 49,
      yearlyPrice: 39,
      lifetimePrice: 499,
      desc: 'Up to 10 active tours, 100 monthly bookings & core booking widgets',
      features: ['10 Active Tours', '100 Bookings / mo', 'Standard Checkout', 'Email Alerts']
    },
    {
      id: 'professional',
      name: 'Professional Plan',
      monthlyPrice: 99,
      yearlyPrice: 79,
      lifetimePrice: 999,
      desc: 'Up to 50 tours, 500 bookings & AI guest travel assistant',
      features: ['50 Active Tours', '500 Bookings / mo', 'AI Tour Generator', 'WhatsApp Notifications', 'Multi-Language']
    },
    {
      id: 'business',
      name: 'Business Plan',
      monthlyPrice: 199,
      yearlyPrice: 159,
      lifetimePrice: 1999,
      desc: 'Up to 100 tours, 2,000 bookings, custom payments & multi-currency',
      features: ['100 Active Tours', '2,000 Bookings / mo', 'Multi-Gateway BYOPG', 'Channel Manager Sync', 'Custom Domain']
    },
    {
      id: 'enterprise',
      name: 'Enterprise Plan',
      monthlyPrice: 499,
      yearlyPrice: 399,
      lifetimePrice: 3999,
      desc: 'Unlimited tours, unlimited bookings, dedicated support & developer APIs',
      features: ['Unlimited Tours', 'Unlimited Bookings', 'Dedicated Support', 'Webhooks & REST APIs', 'White-Label Branding']
    }
  ];

  // Sync billing cycle with tenantData
  useEffect(() => {
    if (tenantData?.billingInterval === 'lifetime' || (tenantData?.plan || '').toLowerCase().includes('lifetime')) {
      setBillingCycle('lifetime');
    } else if (tenantData?.billingInterval === 'yearly') {
      setBillingCycle('yearly');
    }
  }, [tenantData?.billingInterval, tenantData?.plan]);

  // Auto-generate invoice in Firestore + API if missing for this workspace
  useEffect(() => {
    if (!activeTenantId || invoices.length > 0) return;

    const autoGenerateInvoice = async () => {
      try {
        setIsGeneratingInvoice(true);
        const resolvedTenantId = activeTenantId.startsWith('tenant_') ? activeTenantId : `tenant_${activeTenantId}`;
        const effInterval = tenantData?.billingInterval || 'monthly';
        const effPlan = (tenantData?.plan || 'starter').toLowerCase();
        const planObj = pricingPlans.find(p => p.id === effPlan) || pricingPlans[0];
        const planPrice = effInterval === 'lifetime' ? planObj.lifetimePrice : effInterval === 'yearly' ? planObj.yearlyPrice * 12 : planObj.monthlyPrice;
        const dueStr = effInterval === 'lifetime' ? 'Lifetime Access' : tenantData?.trialEnds ? new Date(tenantData.trialEnds).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }) : new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' });
        const generatedNo = `INV-${Math.floor(1000 + Math.random() * 9000)}`;
        const initialDocId = `${resolvedTenantId}_${generatedNo}`;

        const initialInvData = {
          id: initialDocId,
          tenantId: resolvedTenantId,
          tenantName: tenantData?.companyName || 'Operator Workspace',
          no: generatedNo,
          invoiceDate: new Date().toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }),
          dueDate: dueStr,
          amount: `$${planPrice}.00`,
          status: 'UNPAID',
          plan: `${planObj.name} (${effInterval.toUpperCase()})`,
          billingInterval: effInterval,
          paymentMethod: 'Card / Sandbox Gate',
          createdAt: new Date().toISOString()
        };

        // Write directly to Firestore for instant reactive appearance
        try {
          await setDoc(doc(db, 'invoices', initialDocId), initialInvData, { merge: true });
          setInvoices([initialInvData]);
        } catch (fsErr) {
          console.warn("Direct Firestore invoice seed warning:", fsErr);
        }

        // Call server API for persistent backend synchronization
        const res = await fetch('/api/tenant/generate-invoice', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            tenantId: resolvedTenantId,
            companyName: tenantData?.companyName || 'Operator Workspace',
            plan: effPlan,
            billingInterval: effInterval,
            trialEnds: tenantData?.trialEnds
          })
        });
        const data = await res.json();
        if (data.success && data.invoice) {
          setInvoices(prev => prev.some(i => i.id === data.invoice.id) ? prev : [data.invoice, ...prev]);
        }
      } catch (err) {
        console.warn("Auto-generate invoice notice:", err);
      } finally {
        setIsGeneratingInvoice(false);
      }
    };

    autoGenerateInvoice();
  }, [activeTenantId, invoices.length, tenantData?.companyName, tenantData?.plan, tenantData?.billingInterval, tenantData?.trialEnds]);

  // Quotas calculations
  const currentPlanStr = (tenantData?.plan || 'starter').toLowerCase();
  const isLifetime = tenantData?.billingInterval === 'lifetime' || currentPlanStr.includes('lifetime');

  const tourQuota = isLifetime || currentPlanStr.includes('enterprise')
    ? 999999
    : currentPlanStr.includes('business') 
    ? 100 
    : currentPlanStr.includes('professional') 
    ? 50 
    : 10;

  const bookingQuota = isLifetime || currentPlanStr.includes('enterprise')
    ? 999999
    : currentPlanStr.includes('business') 
    ? 2000 
    : currentPlanStr.includes('professional') 
    ? 500 
    : 100;

  const tourPercent = tourQuota >= 999999 ? 5 : Math.min(100, Math.round((tours.length / tourQuota) * 100));
  const bookingPercent = bookingQuota >= 999999 ? 5 : Math.min(100, Math.round((bookings.length / bookingQuota) * 100));

  // Trial status info
  const isTrial = tenantData?.status === 'trial' || !!tenantData?.trialEnds;
  const trialEndsFormatted = tenantData?.trialEnds 
    ? new Date(tenantData.trialEnds).toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' })
    : 'In 7 Days';

  const daysRemaining = tenantData?.trialEnds
    ? Math.max(0, Math.ceil((new Date(tenantData.trialEnds).getTime() - Date.now()) / (1000 * 60 * 60 * 24)))
    : 7;

  // Active / Primary Invoice Resolution
  const activeInvoice = useMemo(() => {
    // 1. Highest priority: Overdue invoice
    const overdue = invoices.find(inv => inv.isOverdue || (inv.status || '').toUpperCase() === 'OVERDUE');
    if (overdue) return overdue;

    // 2. Second priority: Unpaid subscription invoice
    const unpaid = invoices.find(inv => (inv.status || '').toUpperCase() === 'UNPAID');
    if (unpaid) return unpaid;

    // 3. Third priority: Most recent paid invoice
    if (invoices.length > 0) return invoices[0];

    // 4. Fallback synthetic invoice if none yet generated
    const effInterval = tenantData?.billingInterval || 'monthly';
    const effPlan = (tenantData?.plan || 'starter').toLowerCase();
    const planObj = pricingPlans.find(p => p.id === effPlan) || pricingPlans[0];
    const planPrice = effInterval === 'lifetime' ? planObj.lifetimePrice : effInterval === 'yearly' ? planObj.yearlyPrice * 12 : planObj.monthlyPrice;

    return {
      id: `${activeTenantId || 'tenant'}_INV-1001`,
      no: 'INV-1001',
      plan: `${planObj.name} (${effInterval.toUpperCase()})`,
      billingInterval: effInterval,
      amount: `$${planPrice}.00`,
      status: isTrial ? 'UNPAID' : 'PAID',
      dueDate: isLifetime ? 'Lifetime Access' : (tenantData?.trialEnds ? new Date(tenantData.trialEnds).toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }) : 'In 7 Days'),
      invoiceDate: new Date().toLocaleDateString('en-US', { month: '2-digit', day: '2-digit', year: 'numeric' }),
      paymentMethod: 'Card / Sandbox Gate',
      isOverdue: false
    };
  }, [invoices, tenantData, activeTenantId, isTrial, isLifetime, pricingPlans]);

  // Overdue subscription invoices
  const overdueInvoices = useMemo(() => {
    return invoices.filter(inv => inv.isOverdue || (inv.status || '').toUpperCase() === 'OVERDUE');
  }, [invoices]);

  // Invoices list for history table (fallback to activeInvoice if list is empty)
  const displayInvoices = useMemo(() => {
    if (invoices.length > 0) return invoices;
    if (activeInvoice) return [activeInvoice];
    return [];
  }, [invoices, activeInvoice]);

  // Filtered invoices for history table
  const filteredInvoices = useMemo(() => {
    return displayInvoices.filter(inv => {
      const matchSearch = !invoiceSearchQuery.trim() || 
        (inv.no || '').toLowerCase().includes(invoiceSearchQuery.toLowerCase()) ||
        (inv.plan || '').toLowerCase().includes(invoiceSearchQuery.toLowerCase()) ||
        (inv.amount || '').toLowerCase().includes(invoiceSearchQuery.toLowerCase()) ||
        (inv.dueDate || '').toLowerCase().includes(invoiceSearchQuery.toLowerCase());

      const st = (inv.status || '').toUpperCase();
      const isPaid = st === 'PAID';
      const isOverdue = inv.isOverdue || st === 'OVERDUE';
      const isUnpaid = !isPaid && !isOverdue;

      if (statusFilter === 'PAID') return matchSearch && isPaid;
      if (statusFilter === 'OVERDUE') return matchSearch && isOverdue;
      if (statusFilter === 'UNPAID') return matchSearch && isUnpaid;
      return matchSearch;
    });
  }, [displayInvoices, invoiceSearchQuery, statusFilter]);

  // Handle plan update (upgrade / downgrade)
  const handleUpdatePlan = async (pkg: any) => {
    if (!activeTenantId) {
      setNotification({ type: 'error', message: 'Tenant workspace identifier not found.' });
      return;
    }

    setIsUpdatingPlan(pkg.id);
    setNotification(null);

    const chosenInterval = billingCycle;
    const planSlug = pkg.id;

    try {
      const resolvedTenantId = activeTenantId.startsWith('tenant_') ? activeTenantId : `tenant_${activeTenantId}`;

      // 1. Direct Firestore update
      try {
        await setDoc(doc(db, 'tenants', resolvedTenantId), {
          plan: planSlug,
          billingInterval: chosenInterval,
          updatedAt: new Date().toISOString()
        }, { merge: true });
      } catch (firestoreErr: any) {
        console.warn("Direct Firestore setDoc warning (falling back to server API):", firestoreErr.message);
      }

      // 2. Server API fallback route to guarantee persistence and invoice alignment
      const res = await fetch('/api/tenant/update-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId: resolvedTenantId,
          plan: planSlug,
          billingInterval: chosenInterval
        })
      });

      const result = await res.json();
      if (!res.ok || !result.success) {
        throw new Error(result.error || 'Failed to update plan via server.');
      }

      // 3. Update local state
      if (setTenantData) {
        setTenantData((prev: any) => ({
          ...prev,
          plan: planSlug,
          billingInterval: chosenInterval
        }));
      }

      // 4. Refresh invoices list & synchronize any unpaid invoices in Firestore
      const newPlanAmt = chosenInterval === 'lifetime' 
        ? `$${pkg.lifetimePrice || 499}.00`
        : chosenInterval === 'yearly' 
        ? `$${pkg.yearlyPrice * 12}.00`
        : `$${pkg.monthlyPrice}.00`;

      for (const inv of invoices) {
        if (inv.status !== 'PAID') {
          try {
            await setDoc(doc(db, 'invoices', inv.id), {
              plan: `${pkg.name} (${chosenInterval.toUpperCase()})`,
              billingInterval: chosenInterval,
              amount: newPlanAmt,
              updatedAt: new Date().toISOString()
            }, { merge: true });
          } catch (syncErr) {
            console.warn("Direct Firestore invoice update warning:", syncErr);
          }
        }
      }

      setInvoices((prev) => 
        prev.map(inv => inv.status !== 'PAID' ? {
          ...inv,
          plan: `${pkg.name} (${chosenInterval.toUpperCase()})`,
          amount: newPlanAmt
        } : inv)
      );

      setNotification({ 
        type: 'success', 
        message: `🎉 Successfully updated subscription plan to ${pkg.name} (${chosenInterval.toUpperCase()})!` 
      });
    } catch (err: any) {
      console.error(err);
      setNotification({ 
        type: 'error', 
        message: `Failed to update plan: ${err.message || 'Please check your permissions.'}` 
      });
    } finally {
      setIsUpdatingPlan(null);
    }
  };

  // Handle invoice payment
  const handlePayInvoice = async (invoice: any, method: string = 'Instant Card Checkout') => {
    if (!activeTenantId || !invoice) return;
    setIsPayingInvoice(true);
    setNotification(null);

    const nowIso = new Date().toISOString();
    const paidAmt = invoice.amount || '$0.00';
    const resolvedTenantId = activeTenantId.startsWith('tenant_') ? activeTenantId : `tenant_${activeTenantId}`;

    try {
      // 1. Direct Firestore write
      try {
        await setDoc(doc(db, 'invoices', invoice.id), {
          status: 'PAID',
          paidAt: nowIso,
          paidAmount: paidAmt,
          balanceDue: '$0.00',
          paymentMethod: method,
          updatedAt: nowIso
        }, { merge: true });

        await setDoc(doc(db, 'tenants', resolvedTenantId), {
          status: 'active',
          manualPaymentPending: false,
          subscriptionStatus: 'active',
          trialEnds: 'Subscription Active',
          updatedAt: nowIso
        }, { merge: true });
      } catch (fsErr: any) {
        console.warn("Direct Firestore pay update warning (using server API):", fsErr.message);
      }

      // 2. Call server payment verification API
      const token = auth.currentUser ? await auth.currentUser.getIdToken() : undefined;
      const res = await fetch('/api/tenant/pay-invoice', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          ...(token ? { 'Authorization': `Bearer ${token}` } : {})
        },
        body: JSON.stringify({
          tenantId: resolvedTenantId,
          invoiceId: invoice.id,
          paymentMethod: method,
          amount: paidAmt
        })
      });

      const resData = await res.json();
      if (!res.ok || !resData.success) {
        throw new Error(resData.error || 'Server payment confirmation failed');
      }

      // 3. Update local invoice state
      setInvoices(prev => prev.map(inv => inv.id === invoice.id ? { 
        ...inv, 
        status: 'PAID', 
        paidAmount: paidAmt,
        balanceDue: '$0.00',
        isOverdue: false,
        paymentMethod: method 
      } : inv));
      
      if (setTenantData) {
        setTenantData((prev: any) => ({
          ...prev,
          status: 'active',
          manualPaymentPending: false
        }));
      }

      setSelectedInvoiceForPayment(null);
      setNotification({
        type: 'success',
        message: `🎉 Invoice ${invoice.no || invoice.id} paid successfully! Your workspace subscription is now FULLY ACTIVE.`
      });
    } catch (err: any) {
      console.error("Payment error:", err);
      setNotification({
        type: 'error',
        message: `Payment processing error: ${err.message}`
      });
    } finally {
      setIsPayingInvoice(false);
    }
  };

  // Generate missing invoice manually
  const handleManualGenerateInvoice = async () => {
    if (!activeTenantId) return;
    setIsGeneratingInvoice(true);
    try {
      const resolvedTenantId = activeTenantId.startsWith('tenant_') ? activeTenantId : `tenant_${activeTenantId}`;
      const res = await fetch('/api/tenant/generate-invoice', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          tenantId: resolvedTenantId,
          companyName: tenantData?.companyName || 'Operator Workspace',
          plan: tenantData?.plan || 'starter',
          billingInterval: tenantData?.billingInterval || 'monthly',
          trialEnds: tenantData?.trialEnds
        })
      });
      const data = await res.json();
      if (data.success && data.invoice) {
        setInvoices([data.invoice, ...invoices]);
        setNotification({
          type: 'success',
          message: `✅ Subscription invoice ${data.invoice.no} generated successfully!`
        });
      }
    } catch (err: any) {
      setNotification({ type: 'error', message: `Invoice generation failed: ${err.message}` });
    } finally {
      setIsGeneratingInvoice(false);
    }
  };

  // Handle cancel / pause subscription
  const handleCancelSubscription = async () => {
    if (!activeTenantId) return;
    const confirmCancel = window.confirm(
      "Are you sure you want to cancel your package subscription? Your workspace will remain accessible until the end of your current billing period."
    );
    if (!confirmCancel) return;

    setIsCancelling(true);
    try {
      const resolvedTenantId = activeTenantId.startsWith('tenant_') ? activeTenantId : `tenant_${activeTenantId}`;
      await setDoc(doc(db, 'tenants', resolvedTenantId), {
        subscriptionStatus: 'cancelled',
        status: 'cancelled',
        cancelledAt: new Date().toISOString(),
        updatedAt: new Date().toISOString()
      }, { merge: true });

      if (setTenantData) {
        setTenantData((prev: any) => ({
          ...prev,
          subscriptionStatus: 'cancelled',
          status: 'cancelled'
        }));
      }

      setNotification({
        type: 'success',
        message: 'Subscription has been cancelled. Your workspace remains active until the end of the current billing cycle.'
      });
    } catch (err: any) {
      setNotification({
        type: 'error',
        message: `Failed to cancel subscription: ${err.message}`
      });
    } finally {
      setIsCancelling(false);
    }
  };

  const currentPlanObj = pricingPlans.find(p => p.id === currentPlanStr) || pricingPlans[0];
  const isCurrentPlanActivePaid = activeInvoice?.status === 'PAID' && !isTrial;

  return (
    <div className="space-y-6">
      {/* ========================================================================= */}
      {/* 1. HEADER & STATUS */}
      {/* ========================================================================= */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">Billing &amp; Subscription</h2>
          <p className="text-xs text-slate-500 mt-1">
            Manage your active package tier, payable invoices, and payment history.
          </p>
        </div>

        {/* Status Pill */}
        <div className="flex items-center gap-2">
          {isTrial ? (
            <div className="inline-flex items-center gap-2 bg-amber-50 border border-amber-200/80 text-amber-800 px-3 py-1.5 rounded-lg text-xs font-medium">
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              <span className="tabular-nums">Trial period: {daysRemaining} days left ({trialEndsFormatted})</span>
            </div>
          ) : isCurrentPlanActivePaid ? (
            <div className="inline-flex items-center gap-2 bg-emerald-50 border border-emerald-200/80 text-emerald-800 px-3 py-1.5 rounded-lg text-xs font-medium">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
              <span>Active plan ({tenantData?.plan?.toUpperCase() || 'STARTER'})</span>
            </div>
          ) : (
            <div className="inline-flex items-center gap-2 bg-rose-50 border border-rose-200/80 text-rose-800 px-3 py-1.5 rounded-lg text-xs font-medium">
              <AlertCircle className="w-3.5 h-3.5 text-rose-600" />
              <span>Payment pending ({tenantData?.plan?.toUpperCase() || 'STARTER'})</span>
            </div>
          )}
        </div>
      </div>

      {/* Notifications */}
      {notification && (
        <div className={cn(
          "px-4 py-3 rounded-xl flex items-center justify-between gap-3 text-xs font-medium border",
          notification.type === 'success' 
            ? "bg-emerald-50 border-emerald-200/80 text-emerald-900" 
            : "bg-rose-50 border-rose-200/80 text-rose-900"
        )}>
          <div className="flex items-center gap-2.5">
            {notification.type === 'success' ? (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
            ) : (
              <AlertCircle className="w-4 h-4 text-rose-600 flex-shrink-0" />
            )}
            <span>{notification.message}</span>
          </div>
          <button
            onClick={() => setNotification(null)}
            aria-label="Dismiss notification"
            className="p-1 hover:bg-black/5 rounded-md cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Overdue Urgent Alert Banner */}
      {overdueInvoices.length > 0 && (
        <div className="bg-rose-50/70 border border-rose-200 rounded-xl p-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
            <div className="space-y-1.5 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 bg-rose-600 text-white text-[11px] font-medium px-2.5 py-0.5 rounded-md">
                <AlertCircle className="w-3.5 h-3.5" />
                <span>Overdue subscription invoice</span>
              </div>
              <h3 className="text-base font-semibold text-slate-900 tracking-tight">
                Payment past due: Invoice #{overdueInvoices[0]?.no || overdueInvoices[0]?.id}
              </h3>
              <p className="text-xs text-slate-600 leading-relaxed">
                Your workspace subscription invoice for <strong className="text-rose-700 font-semibold tabular-nums">{overdueInvoices[0]?.amount}</strong> was due on <strong className="text-slate-900 tabular-nums">{overdueInvoices[0]?.dueDate}</strong>.
                Complete payment to keep booking automation active without interruption.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              <button
                onClick={() => setSelectedInvoiceForPayment(overdueInvoices[0])}
                className="h-9 bg-rose-600 hover:bg-rose-700 text-white font-medium text-xs px-4 rounded-lg inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                <CreditCard className="w-3.5 h-3.5" />
                <span className="tabular-nums">Pay overdue ({overdueInvoices[0]?.amount})</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 2. SECTION 1: ACTIVE PACKAGE CARD & QUOTA METERS */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-5 md:p-6 shadow-2xs space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="flex items-start gap-3.5">
            <div className="w-10 h-10 rounded-lg bg-slate-100 border border-slate-200/80 text-slate-700 flex items-center justify-center shrink-0">
              <ShieldCheck className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="text-[11px] font-medium text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md border border-slate-200/80 capitalize">
                  {tenantData?.billingInterval === 'lifetime' ? 'Lifetime tier' : `${tenantData?.billingInterval || 'Monthly'} subscription`}
                </span>
                {isTrial && (
                  <span className="text-[11px] font-medium text-amber-700 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200/80">
                    7-day free trial
                  </span>
                )}
              </div>
              <h3 className="text-lg font-semibold text-slate-900 tracking-tight mt-1">
                {currentPlanObj.name}
              </h3>
              <p className="text-xs text-slate-500">
                {currentPlanObj.desc}
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <div className="md:text-right">
              <span className="text-[11px] font-medium text-slate-400 block">Next renewal / due date</span>
              <span className="text-sm font-semibold text-slate-900 tabular-nums">
                {isLifetime ? 'Lifetime access' : isTrial ? `Trial ends ${trialEndsFormatted}` : (activeInvoice?.dueDate || 'Active')}
              </span>
            </div>
          </div>
        </div>

        {/* Quotas Progress Bars */}
        <div className="grid grid-cols-1 md:grid-cols-3 border border-slate-200/80 rounded-xl divide-y md:divide-y-0 md:divide-x divide-slate-200/80 bg-slate-50/40 overflow-hidden">
          {/* Active Tours */}
          <div className="p-4 space-y-2.5">
            <div className="flex justify-between items-center">
              <span className="text-xs font-medium text-slate-500">Active tours</span>
              <span className="text-[11px] font-medium text-slate-700 bg-white px-2 py-0.5 rounded-md border border-slate-200/80 tabular-nums">
                {tourQuota >= 999999 ? 'Unlimited' : `${tourPercent}% used`}
              </span>
            </div>
            <p className="text-xl font-semibold text-slate-900 tabular-nums">
              {tours.length} <span className="text-xs font-normal text-slate-400">/ {tourQuota >= 999999 ? 'Unlimited' : `${tourQuota} tours`}</span>
            </p>
            <div className="w-full bg-slate-200/70 h-1.5 rounded-full overflow-hidden">
              <div 
                className="bg-slate-900 h-full rounded-full transition-all duration-500" 
                style={{ width: `${tourQuota >= 999999 ? 10 : tourPercent}%` }} 
              />
            </div>
          </div>

          {/* Monthly Bookings */}
          <div className="p-4 space-y-2.5">
            <div className="flex justify-between items-center">
              <span className="text-xs font-medium text-slate-500">Monthly bookings</span>
              <span className="text-[11px] font-medium text-slate-700 bg-white px-2 py-0.5 rounded-md border border-slate-200/80 tabular-nums">
                {bookingQuota >= 999999 ? 'Unlimited' : `${bookingPercent}% used`}
              </span>
            </div>
            <p className="text-xl font-semibold text-slate-900 tabular-nums">
              {bookings.length} <span className="text-xs font-normal text-slate-400">/ {bookingQuota >= 999999 ? 'Unlimited' : `${bookingQuota} bookings`}</span>
            </p>
            <div className="w-full bg-slate-200/70 h-1.5 rounded-full overflow-hidden">
              <div 
                className="bg-slate-900 h-full rounded-full transition-all duration-500" 
                style={{ width: `${bookingQuota >= 999999 ? 10 : bookingPercent}%` }} 
              />
            </div>
          </div>

          {/* BYOPG & Developer API */}
          <div className="p-4 space-y-2.5">
            <div className="flex justify-between items-center">
              <span className="text-xs font-medium text-slate-500">Payment gateway access</span>
              <span className="text-[11px] font-medium text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded-md border border-emerald-200/80">Multi-gateway</span>
            </div>
            <p className="text-xl font-semibold text-slate-900">
              BYOPG <span className="text-xs font-normal text-slate-400">/ All gateways</span>
            </p>
            <div className="w-full bg-slate-200/70 h-1.5 rounded-full overflow-hidden">
              <div className="bg-emerald-600 h-full rounded-full transition-all duration-500" style={{ width: '100%' }} />
            </div>
          </div>
        </div>

        {/* Upgrade / Downgrade Tiers Section */}
        <div className="pt-2 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h4 className="font-semibold text-slate-900 text-sm">Change or upgrade package</h4>
              <p className="text-xs text-slate-500">Switch your plan tier or adjust your billing interval at any time.</p>
            </div>

            {/* Cycle Toggle */}
            <div className="inline-flex items-center bg-slate-100 p-1 rounded-lg text-xs font-medium border border-slate-200/60 self-start sm:self-auto">
              <button 
                onClick={() => setBillingCycle('monthly')}
                className={cn(
                  "px-3 py-1 rounded-md transition-colors cursor-pointer",
                  billingCycle === 'monthly' ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600 hover:text-slate-900"
                )}
              >
                Monthly
              </button>
              <button 
                onClick={() => setBillingCycle('yearly')}
                className={cn(
                  "px-3 py-1 rounded-md transition-colors flex items-center gap-1.5 cursor-pointer",
                  billingCycle === 'yearly' ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600 hover:text-slate-900"
                )}
              >
                <span>Yearly</span>
                <span className="text-[10px] bg-emerald-100 text-emerald-800 font-semibold px-1.5 py-0.5 rounded tabular-nums">-20%</span>
              </button>
              <button 
                onClick={() => setBillingCycle('lifetime')}
                className={cn(
                  "px-3 py-1 rounded-md transition-colors flex items-center gap-1.5 cursor-pointer",
                  billingCycle === 'lifetime' ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600 hover:text-slate-900"
                )}
              >
                <span>Lifetime</span>
                <span className="text-[10px] bg-slate-900 text-white font-medium px-1.5 py-0.5 rounded">Offer</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {pricingPlans.map((pkg) => {
              const isCurrent = currentPlanStr === pkg.id && (
                billingCycle === 'lifetime' 
                  ? (tenantData?.billingInterval === 'lifetime' || currentPlanStr.includes('lifetime'))
                  : (tenantData?.billingInterval || 'monthly') === billingCycle
              );

              const priceDisplay = billingCycle === 'lifetime'
                ? `$${pkg.lifetimePrice}`
                : billingCycle === 'yearly'
                ? `$${pkg.yearlyPrice}`
                : `$${pkg.monthlyPrice}`;

              const periodDisplay = billingCycle === 'lifetime' ? ' / lifetime' : billingCycle === 'yearly' ? ' / mo (billed yearly)' : ' / month';

              return (
                <div 
                  key={pkg.id} 
                  className={cn(
                    "bg-white rounded-xl p-4 relative space-y-4 border transition-colors flex flex-col justify-between",
                    isCurrent ? "border-slate-900 ring-1 ring-slate-900/10" : "border-slate-200/80 hover:border-slate-300"
                  )}
                >
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <p className={cn("text-xs font-semibold", isCurrent ? "text-slate-900" : "text-slate-600")}>
                        {pkg.name}
                      </p>
                      {isCurrent && (
                        <span className="bg-slate-900 text-white text-[10px] font-medium px-2 py-0.5 rounded-md shrink-0">
                          Current
                        </span>
                      )}
                    </div>
                    <h5 className="text-xl font-semibold text-slate-900 tracking-tight tabular-nums">
                      {priceDisplay}
                      <span className="text-[11px] font-normal text-slate-400">{periodDisplay}</span>
                    </h5>
                    <p className="text-xs text-slate-500 leading-relaxed">{pkg.desc}</p>
                  </div>

                  <div className="pt-3 border-t border-slate-100">
                    <button 
                      disabled={isCurrent || isUpdatingPlan === pkg.id}
                      onClick={() => handleUpdatePlan(pkg)}
                      className={cn(
                        "w-full h-9 rounded-lg font-medium text-xs transition-colors flex items-center justify-center gap-1.5",
                        isCurrent 
                          ? "bg-slate-100 text-slate-600 cursor-default" 
                          : "bg-slate-900 hover:bg-slate-800 text-white cursor-pointer"
                      )}
                    >
                      {isUpdatingPlan === pkg.id ? (
                        <>
                          <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                          <span>Updating...</span>
                        </>
                      ) : isCurrent ? (
                        <>
                          <Check className="w-3.5 h-3.5" />
                          <span>Active tier</span>
                        </>
                      ) : (
                        <span>Switch to {pkg.name.split(' ')[0]}</span>
                      )}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Cancel Subscription Action */}
          <div className="pt-2 text-center">
            <button
              onClick={handleCancelSubscription}
              disabled={isCancelling}
              className="text-xs text-rose-600 hover:text-rose-700 font-medium hover:underline transition-colors cursor-pointer"
            >
              {isCancelling ? 'Processing cancellation...' : 'Cancel or pause workspace subscription'}
            </button>
          </div>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 3. SECTION 2: ACTIVE INVOICE CARD (DEDICATED DISPLAY & PAY ACTION) */}
      {/* ========================================================================= */}
      {activeInvoice && (
        <div className="bg-white rounded-xl border border-slate-200/80 p-5 md:p-6 shadow-2xs space-y-5">
          <div className="flex flex-col md:flex-row md:items-center justify-between gap-5 border-b border-slate-100 pb-5">
            <div className="space-y-1.5 max-w-2xl">
              <div className="inline-flex items-center gap-1.5 bg-slate-100 text-slate-700 text-[11px] font-medium px-2.5 py-0.5 rounded-md border border-slate-200/80">
                <Receipt className="w-3.5 h-3.5 text-slate-500" />
                <span>Active subscription invoice</span>
              </div>
              <h3 className="text-lg font-semibold tracking-tight text-slate-900 font-mono">
                Invoice #{activeInvoice.no || activeInvoice.id}
              </h3>
              <p className="text-xs text-slate-500 leading-relaxed">
                Plan: <strong className="text-slate-900 font-medium">{activeInvoice.plan || currentPlanObj.name}</strong> &middot; Billed to: <strong className="text-slate-900 font-medium">{tenantData?.companyName || 'Operator Workspace'}</strong>
              </p>
            </div>

            {/* Total Due & Pay Button */}
            <div className="flex flex-col sm:flex-row sm:items-center gap-4 bg-slate-50 border border-slate-200/80 rounded-xl p-4">
              <div>
                <span className="text-[11px] font-medium text-slate-500 block">Total amount</span>
                <span className="text-2xl font-semibold text-slate-900 tracking-tight tabular-nums">{activeInvoice.amount}</span>
              </div>

              <div className="flex items-center gap-2">
                {activeInvoice.status !== 'PAID' ? (
                  <button
                    onClick={() => setSelectedInvoiceForPayment(activeInvoice)}
                    className="h-9 bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs px-4 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <CreditCard className="w-3.5 h-3.5" />
                    <span>Pay now</span>
                  </button>
                ) : (
                  <div className="h-9 bg-emerald-50 text-emerald-700 border border-emerald-200/80 px-3 rounded-lg text-xs font-medium inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5" />
                    <span>Paid &amp; active</span>
                  </div>
                )}
                <button
                  onClick={() => setSelectedInvoiceForView(activeInvoice)}
                  className="h-9 bg-white hover:bg-slate-100 text-slate-700 font-medium text-xs px-3.5 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer border border-slate-200"
                  title="Preview Official Invoice Statement"
                >
                  <Eye className="w-3.5 h-3.5" />
                  <span>Preview</span>
                </button>
              </div>
            </div>
          </div>

          {/* Active Invoice Details Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
            <div>
              <span className="text-slate-400 font-medium block text-[11px]">Invoice date</span>
              <span className="font-medium text-slate-900 mt-0.5 block tabular-nums">{activeInvoice.invoiceDate || 'Today'}</span>
            </div>
            <div>
              <span className="text-slate-400 font-medium block text-[11px]">Due date</span>
              <span className="font-medium text-slate-900 mt-0.5 block tabular-nums">{activeInvoice.dueDate || trialEndsFormatted}</span>
            </div>
            <div>
              <span className="text-slate-400 font-medium block text-[11px]">Payment status</span>
              <span className={cn(
                "mt-0.5 inline-block font-medium text-[11px] px-2 py-0.5 rounded-md border",
                activeInvoice.status === 'PAID'
                  ? "bg-emerald-50 text-emerald-700 border-emerald-200/80"
                  : activeInvoice.isOverdue
                  ? "bg-rose-50 text-rose-700 border-rose-200/80"
                  : "bg-amber-50 text-amber-700 border-amber-200/80"
              )}>
                {activeInvoice.status || 'UNPAID'}
              </span>
            </div>
            <div>
              <span className="text-slate-400 font-medium block text-[11px]">Payment gateway</span>
              <span className="font-medium text-slate-900 mt-0.5 block">{activeInvoice.paymentMethod || 'Online Gateway / Sandbox'}</span>
            </div>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 4. SECTION 3: PAYMENT / INVOICE HISTORY TABLE */}
      {/* ========================================================================= */}
      <div className="bg-white rounded-xl border border-slate-200/80 p-5 md:p-6 shadow-2xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h3 className="font-semibold text-slate-900 text-base">Payment &amp; invoice history</h3>
            <p className="text-xs text-slate-500">Ledger of platform subscription statements and receipts.</p>
          </div>

          {/* Search and Filters */}
          <div className="flex flex-wrap items-center gap-2.5">
            {/* Search Input */}
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                placeholder="Search invoices..."
                value={invoiceSearchQuery}
                onChange={(e) => setInvoiceSearchQuery(e.target.value)}
                className="h-9 pl-8 pr-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 placeholder:text-slate-400 focus:outline-none focus:ring-2 focus:ring-slate-900/10 focus:border-slate-400 w-44"
              />
            </div>

            {/* Filter Pill */}
            <div className="inline-flex items-center bg-slate-100 p-1 rounded-lg text-xs font-medium border border-slate-200/60">
              {(['ALL', 'UNPAID', 'PAID', 'OVERDUE'] as const).map((filterOpt) => (
                <button
                  key={filterOpt}
                  onClick={() => setStatusFilter(filterOpt)}
                  className={cn(
                    "px-2.5 py-1 rounded-md transition-colors cursor-pointer capitalize",
                    statusFilter === filterOpt ? "bg-white text-slate-900 shadow-2xs" : "text-slate-500 hover:text-slate-900"
                  )}
                >
                  {filterOpt.toLowerCase()}
                </button>
              ))}
            </div>

            {invoices.length === 0 && (
              <button
                onClick={handleManualGenerateInvoice}
                disabled={isGeneratingInvoice}
                className="h-9 text-xs font-medium bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 px-3 rounded-lg inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <RefreshCw className={cn("w-3.5 h-3.5", isGeneratingInvoice && "animate-spin")} />
                <span>Generate invoice</span>
              </button>
            )}
          </div>
        </div>

        {/* Invoices Table */}
        <div className="overflow-x-auto border border-slate-200/80 rounded-lg">
          <table className="w-full text-left text-xs text-slate-600">
            <thead className="text-[11px] font-medium text-slate-500 border-b border-slate-200/80 bg-slate-50/80">
              <tr>
                <th className="py-2.5 px-4">Invoice #</th>
                <th className="py-2.5 px-4">Plan &amp; date</th>
                <th className="py-2.5 px-4">Due date</th>
                <th className="py-2.5 px-4">Amount</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 bg-white">
              {filteredInvoices.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-slate-400">
                    <FileText className="w-7 h-7 mx-auto mb-2 text-slate-300" />
                    <p className="font-medium text-xs text-slate-700">No invoices match the current filter</p>
                    <p className="text-[11px] text-slate-400 mt-0.5">Issued subscription statements will appear here.</p>
                  </td>
                </tr>
              ) : (
                filteredInvoices.map((inv) => {
                  const isPaid = inv.status === 'PAID';
                  const isOverdue = inv.isOverdue || (inv.status || '').toUpperCase() === 'OVERDUE';

                  return (
                    <tr 
                      key={inv.id} 
                      onClick={() => setSelectedInvoiceForView(inv)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer group"
                    >
                      <td className="py-3.5 px-4 font-medium text-slate-900">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedInvoiceForView(inv);
                          }}
                          className="inline-flex items-center gap-2 cursor-pointer text-left"
                          title="Preview invoice"
                        >
                          <FileText className="w-3.5 h-3.5 text-slate-400 flex-shrink-0" />
                          <span className="inline-flex items-center px-2 py-0.5 rounded-md text-xs font-mono font-medium border bg-slate-50 text-slate-900 border-slate-200 group-hover:border-slate-300">
                            {inv.no || inv.id}
                          </span>
                        </button>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-medium text-slate-900">{inv.plan || tenantData?.plan?.toUpperCase() || 'Starter Plan'}</div>
                        <div className="text-[11px] text-slate-400 tabular-nums">{inv.invoiceDate || 'Today'}</div>
                      </td>
                      <td className="py-3.5 px-4 text-slate-600 tabular-nums">
                        {inv.dueDate || (isTrial ? `Trial ends ${trialEndsFormatted}` : 'Lifetime access')}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-900 font-mono tabular-nums">
                        {(() => {
                          const raw = inv.amount ?? inv.totalAmount ?? inv.price;
                          if (typeof raw === 'number' && raw > 0) return `$${raw.toFixed(2)}`;
                          if (typeof raw === 'string' && raw.trim() !== '') {
                            const num = parseFloat(raw.replace(/[^0-9.]/g, ''));
                            if (!isNaN(num) && num > 0) return `$${num.toFixed(2)}`;
                            if (raw.startsWith('$')) return raw;
                            return `$${raw}`;
                          }
                          return '$49.00';
                        })()}
                      </td>
                      <td className="py-3.5 px-4">
                        {isPaid ? (
                          <span className="bg-emerald-50 border border-emerald-200/80 text-emerald-700 text-[11px] font-medium px-2 py-0.5 rounded-md inline-flex items-center gap-1">
                            <CheckCircle2 className="w-3 h-3" />
                            <span>Paid</span>
                          </span>
                        ) : isOverdue ? (
                          <span className="bg-rose-50 border border-rose-200/80 text-rose-700 text-[11px] font-medium px-2 py-0.5 rounded-md inline-flex items-center gap-1">
                            <AlertCircle className="w-3 h-3 text-rose-600" />
                            <span>Overdue</span>
                          </span>
                        ) : (
                          <span className="bg-amber-50 border border-amber-200/80 text-amber-700 text-[11px] font-medium px-2 py-0.5 rounded-md inline-flex items-center gap-1">
                            <Clock className="w-3 h-3" />
                            <span>Payable</span>
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5" onClick={(e) => e.stopPropagation()}>
                          <button 
                            type="button"
                            onClick={() => setSelectedInvoiceForView(inv)}
                            className="h-8 px-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium text-xs rounded-lg inline-flex items-center gap-1 transition-colors cursor-pointer"
                            title="Preview and Print Invoice"
                          >
                            <Eye className="h-3.5 w-3.5 text-slate-500" />
                            <span>Preview</span>
                          </button>
                          {!isPaid && (
                            <button
                              type="button"
                              onClick={() => setSelectedInvoiceForPayment(inv)}
                              className={cn(
                                "h-8 font-medium text-xs px-3 rounded-lg inline-flex items-center gap-1 transition-colors cursor-pointer",
                                isOverdue
                                  ? "bg-rose-600 hover:bg-rose-700 text-white"
                                  : "bg-slate-900 hover:bg-slate-800 text-white"
                              )}
                              title={isOverdue ? "Pay Overdue Invoice" : "Pay Subscription Invoice"}
                            >
                              <CreditCard className="w-3.5 h-3.5" />
                              <span>{isOverdue ? 'Pay overdue' : 'Pay now'}</span>
                            </button>
                          )}
                          <button 
                            type="button"
                            onClick={() => setSelectedInvoiceForView(inv)}
                            className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-400 hover:text-slate-900 transition-colors cursor-pointer"
                            title="View & Download Official Receipt"
                            aria-label="Download receipt"
                          >
                            <Download className="h-4 w-4" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* ========================================================================= */}
      {/* 5. MODAL: PAY INVOICE (INSTANT SANDBOX / CARD GATEWAY) */}
      {/* ========================================================================= */}
      {selectedInvoiceForPayment && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-md w-full p-6 space-y-5 shadow-xl relative">
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-lg bg-slate-100 border border-slate-200/80 text-slate-700 flex items-center justify-center">
                  <CreditCard className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="font-semibold text-slate-900 text-sm">Pay subscription invoice</h3>
                  <p className="text-xs text-slate-500 font-mono">#{selectedInvoiceForPayment.no || selectedInvoiceForPayment.id}</p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedInvoiceForPayment(null)}
                aria-label="Close payment modal"
                className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {/* Invoice Summary Box */}
            <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/80 space-y-2.5 text-xs">
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Plan &amp; workspace</span>
                <span className="font-medium text-slate-900">{selectedInvoiceForPayment.plan || currentPlanObj.name}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Due date</span>
                <span className="font-medium text-slate-900 tabular-nums">{selectedInvoiceForPayment.dueDate || trialEndsFormatted}</span>
              </div>
              <div className="flex justify-between items-center">
                <span className="text-slate-500">Company</span>
                <span className="font-medium text-slate-900">{tenantData?.companyName || 'Operator Workspace'}</span>
              </div>
              <div className="border-t border-slate-200 pt-2.5 flex justify-between items-center">
                <span className="font-semibold text-slate-900">Total payable</span>
                <span className="text-lg font-semibold text-slate-900 tabular-nums">{selectedInvoiceForPayment.amount || '$49.00'}</span>
              </div>
            </div>

            {/* Payment Actions */}
            <div className="space-y-2.5">
              <button
                disabled={isPayingInvoice}
                onClick={() => handlePayInvoice(selectedInvoiceForPayment, 'Instant Card / Sandbox')}
                className="w-full h-9 px-4 bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer disabled:opacity-50"
              >
                {isPayingInvoice ? (
                  <>
                    <RefreshCw className="w-3.5 h-3.5 animate-spin" />
                    <span>Processing payment...</span>
                  </>
                ) : (
                  <>
                    <Zap className="w-3.5 h-3.5" />
                    <span>Instant payment &amp; settle invoice</span>
                  </>
                )}
              </button>

              <button
                onClick={() => {
                  const checkoutUrl = `/api/billing/mock-checkout?productId=${encodeURIComponent(tenantData?.plan || 'starter')}&tenantId=${encodeURIComponent(activeTenantId)}&billingInterval=${encodeURIComponent(tenantData?.billingInterval || 'monthly')}`;
                  window.location.href = checkoutUrl;
                }}
                className="w-full h-9 px-4 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium text-xs rounded-lg flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Pay via online card gateway</span>
              </button>
            </div>

            <p className="text-[11px] text-slate-400 text-center flex items-center justify-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
              <span>256-bit encrypted transaction reflected immediately in your ledger.</span>
            </p>
          </div>
        </div>
      )}

      {/* ========================================================================= */}
      {/* 6. MODAL: VIEW & PRINT OFFICIAL RECEIPT */}
      {/* ========================================================================= */}
      {selectedInvoiceForView && (
        <div className="fixed inset-0 z-50 bg-slate-900/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 max-w-2xl w-full p-6 space-y-5 shadow-xl relative max-h-[90vh] overflow-y-auto">
            {/* Header with print button */}
            <div className="flex items-center justify-between border-b border-slate-100 pb-4">
              <div className="flex items-center gap-2">
                <FileText className="w-4 h-4 text-slate-600" />
                <h3 className="font-semibold text-slate-900 text-sm">Official subscription invoice</h3>
              </div>
              <div className="flex items-center gap-2">
                <button
                  onClick={() => window.print()}
                  className="h-8 px-3 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-medium inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Printer className="w-3.5 h-3.5" />
                  <span>Print receipt</span>
                </button>
                <button 
                  onClick={() => setSelectedInvoiceForView(null)}
                  aria-label="Close invoice preview"
                  className="p-1.5 text-slate-400 hover:text-slate-700 rounded-lg hover:bg-slate-100 cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Printable Invoice Container */}
            <div className="border border-slate-200/80 rounded-xl p-6 space-y-6 bg-slate-50/40">
              {/* Branding and Invoice No */}
              <div className="flex justify-between items-start gap-4">
                <div>
                  <h2 className="text-base font-semibold text-slate-900">Tripbone SaaS Platform</h2>
                  <p className="text-xs text-slate-500">Enterprise Tour Operator &amp; Booking OS</p>
                  <p className="text-xs text-slate-400 mt-1">support@tripbone.com</p>
                </div>
                <div className="text-right">
                  <div className="text-sm font-semibold font-mono text-slate-900">
                    {selectedInvoiceForView.no || selectedInvoiceForView.id}
                  </div>
                  <div className="text-xs text-slate-500 mt-1 tabular-nums">
                    Date: {selectedInvoiceForView.invoiceDate || 'Today'}
                  </div>
                  <div className={cn(
                    "mt-2 inline-block px-2 py-0.5 rounded-md text-[11px] font-medium border",
                    selectedInvoiceForView.status === 'PAID'
                      ? "bg-emerald-50 text-emerald-700 border-emerald-200/80"
                      : "bg-amber-50 text-amber-700 border-amber-200/80"
                  )}>
                    {selectedInvoiceForView.status || 'UNPAID'}
                  </div>
                </div>
              </div>

              {/* Billed To */}
              <div className="border-t border-slate-200/80 pt-4 grid grid-cols-2 gap-4 text-xs">
                <div>
                  <p className="text-[11px] font-medium text-slate-400">Billed to</p>
                  <h4 className="font-semibold text-slate-900 mt-0.5">{tenantData?.companyName || 'Operator Workspace'}</h4>
                  <p className="text-slate-600">{tenantData?.adminEmail || tenantData?.email || currentUser?.email || 'operator@workspace.com'}</p>
                  <p className="text-slate-500">{tenantData?.address || tenantData?.country || 'Global Workspace'}</p>
                </div>
                <div className="text-right">
                  <p className="text-[11px] font-medium text-slate-400">Due date</p>
                  <p className="font-medium text-slate-900 mt-0.5 tabular-nums">{selectedInvoiceForView.dueDate || trialEndsFormatted}</p>
                  <p className="text-[11px] font-medium text-slate-400 mt-2">Payment method</p>
                  <p className="font-medium text-slate-900">{selectedInvoiceForView.paymentMethod || 'Online Credit Card / Sandbox'}</p>
                </div>
              </div>

              {/* Line Items */}
              <div className="border-t border-slate-200/80 pt-4">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-slate-200 font-medium text-slate-500">
                    <tr>
                      <th className="pb-2">Description</th>
                      <th className="pb-2 text-center">Qty</th>
                      <th className="pb-2 text-right">Amount</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 text-slate-700">
                    <tr>
                      <td className="py-3">
                        <span className="font-semibold text-slate-900 block">{selectedInvoiceForView.plan || currentPlanObj.name}</span>
                        <span className="text-[11px] text-slate-500">Includes Multi-Gateway BYOPG, Channel Manager, AI Tour Planner &amp; Booking Suite</span>
                      </td>
                      <td className="py-3 text-center tabular-nums">1</td>
                      <td className="py-3 text-right font-semibold text-slate-900 font-mono tabular-nums">{selectedInvoiceForView.amount || '$49.00'}</td>
                    </tr>
                  </tbody>
                  <tfoot className="border-t border-slate-200">
                    <tr>
                      <td colSpan={2} className="pt-3 text-slate-500">Subtotal</td>
                      <td className="pt-3 text-right text-slate-900 font-medium font-mono tabular-nums">{selectedInvoiceForView.amount || '$49.00'}</td>
                    </tr>
                    <tr>
                      <td colSpan={2} className="pt-1 text-slate-500">Taxes &amp; processing fees (included)</td>
                      <td className="pt-1 text-right text-slate-900 font-mono tabular-nums">$0.00</td>
                    </tr>
                    <tr className="text-sm font-semibold text-slate-900">
                      <td colSpan={2} className="pt-3">Total amount</td>
                      <td className="pt-3 text-right text-slate-900 font-mono tabular-nums">{selectedInvoiceForView.amount || '$49.00'}</td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            </div>

            <div className="flex justify-end gap-2">
              {selectedInvoiceForView.status !== 'PAID' && (
                <button
                  onClick={() => {
                    setSelectedInvoiceForPayment(selectedInvoiceForView);
                    setSelectedInvoiceForView(null);
                  }}
                  className="h-9 px-4 bg-slate-900 hover:bg-slate-800 text-white font-medium text-xs rounded-lg inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <CreditCard className="w-3.5 h-3.5" />
                  <span>Pay invoice now</span>
                </button>
              )}
              <button
                onClick={() => setSelectedInvoiceForView(null)}
                className="h-9 px-4 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium text-xs rounded-lg cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default BillingView;
