import React, { useState, useEffect, useMemo } from 'react';
import { db } from '../../lib/firebase';
import { collection, query, where, onSnapshot, getDocs, addDoc, doc, updateDoc, writeBatch, serverTimestamp, getDoc, orderBy } from '@/src/lib/firebase';
import { Booking, UserProfile, Payout, PayoutMethod } from '../../types';
import * as Icons from 'lucide-react';
import { cn, formatPrice } from '../../lib/utils';
import { format, isBefore, startOfDay, parseISO, addDays } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';

interface PayoutManagerProps {
  currentUserProfile: UserProfile | null;
}

type PayoutTab = 'queue' | 'history' | 'settings';

export default function PayoutManager({ currentUserProfile }: PayoutManagerProps) {
  const [activeTab, setActiveTab] = useState<PayoutTab>('queue');
  const [pendingBookings, setPendingBookings] = useState<Booking[]>([]);
  const [payoutHistory, setPayoutHistory] = useState<Payout[]>([]);
  const [suppliers, setSuppliers] = useState<UserProfile[]>([]);
  const [loading, setLoading] = useState(true);
  const [processing, setProcessing] = useState(false);

  const isAdmin = currentUserProfile?.role === 'admin';
  const isSupplier = currentUserProfile?.role === 'supplier';

  // State for payout method settings
  const [payoutMethod, setPayoutMethod] = useState<PayoutMethod>(currentUserProfile?.payoutMethod || {
    type: 'bank_transfer',
    bankName: '',
    accountNumber: '',
    accountHolder: ''
  });

  useEffect(() => {
    // 1. Fetch bookings ready for payout (confirmed, date passed, not yet paid)
    const now = startOfDay(new Date());
    let q = query(
      collection(db, 'bookings')
    );

    const unsubscribeBookings = onSnapshot(q, (snapshot) => {
      const allPending = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Booking[];
      
      // Auto-complete bookings logic: Mark confirmed bookings as completed 1 day after the tour date
      const now = new Date();
      allPending.forEach(async (b) => {
        if (b.status === 'confirmed') {
          try {
            const tourDate = parseISO(b.date);
            const completionDate = addDays(tourDate, 1);
            if (isBefore(completionDate, now)) {
              await updateDoc(doc(db, 'bookings', b.id), {
                status: 'completed',
                updatedAt: serverTimestamp()
              });
            }
          } catch (e) {}
        }
      });

      // Filter out already paid ones (handling missing payoutStatus)
      const unpaid = allPending.filter(b => b.payoutStatus !== 'paid');

      if (isSupplier) {
        setPendingBookings(unpaid.filter(b => b.supplierId === currentUserProfile.uid));
      } else {
        setPendingBookings(unpaid);
      }
      setLoading(false);
    }, (error) => {
      console.error("Error fetching bookings for payout:", error);
      setLoading(false);
    });

    // 2. Fetch payout history
    let payoutQ = query(collection(db, 'payouts'), orderBy('createdAt', 'desc'));
    if (isSupplier) {
      payoutQ = query(collection(db, 'payouts'), where('supplierId', '==', currentUserProfile.uid), orderBy('createdAt', 'desc'));
    }

    const unsubscribePayouts = onSnapshot(payoutQ, (snapshot) => {
      const history = snapshot.docs.map(doc => ({ id: doc.id, ...doc.data() })) as Payout[];
      setPayoutHistory(history);
    });

    // 3. Fetch suppliers (Admin only)
    if (isAdmin) {
      const fetchSuppliers = async () => {
        const q = query(collection(db, 'users'), where('role', '==', 'supplier'));
        const snap = await getDocs(q);
        setSuppliers(snap.docs.map(doc => ({ uid: doc.id, ...doc.data() })) as UserProfile[]);
      };
      fetchSuppliers();
    }

    return () => {
      unsubscribeBookings();
      unsubscribePayouts();
    };
  }, [currentUserProfile, isAdmin, isSupplier]);

  // Group pending bookings by supplier (for Admin review)
  const groupedBookings = useMemo(() => {
    const groups: { [supplierId: string]: { supplier: UserProfile | null, bookings: Booking[], readyTotal: number, upcomingTotal: number, readyCount: number, upcomingCount: number } } = {};
    const now = startOfDay(new Date());

    pendingBookings.forEach(b => {
      const sid = b.supplierId || 'platform';
      if (!groups[sid]) {
        const supplier = suppliers.find(s => s.uid === sid) || null;
        groups[sid] = { supplier, bookings: [], readyTotal: 0, upcomingTotal: 0, readyCount: 0, upcomingCount: 0 };
      }
      
      groups[sid].bookings.push(b);
      
      const isReadyValue = b.status === 'completed';
      const earnings = b.supplierId ? (b.supplierEarnings || 0) : (b.totalAmount || 0);

      if (isReadyValue) {
        groups[sid].readyTotal += earnings;
        groups[sid].readyCount += 1;
      } else {
        groups[sid].upcomingTotal += earnings;
        groups[sid].upcomingCount += 1;
      }
    });

    return groups;
  }, [pendingBookings, suppliers]);

  const handleUpdatePayoutMethod = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentUserProfile) return;
    setProcessing(true);
    try {
      await updateDoc(doc(db, 'users', currentUserProfile.uid), {
        payoutMethod,
        updatedAt: serverTimestamp()
      });
      alert('Payout method updated successfully!');
    } catch (err) {
      console.error(err);
      alert('Failed to update payout method.');
    } finally {
      setProcessing(false);
    }
  };

  const handleProcessPayout = async (supplierId: string, groupBookings: Booking[], amount: number) => {
    if (!isAdmin) return;
    const confirm = window.confirm(`Process payout of ${formatPrice(amount)} for this supplier?`);
    if (!confirm) return;

    setProcessing(true);
    try {
      const batch = writeBatch(db);
      
      // Get supplier details
      const supplierDoc = await getDoc(doc(db, 'users', supplierId));
      const supplierData = supplierDoc.data() as UserProfile;

      // 1. Create Payout record
      const payoutRef = doc(collection(db, 'payouts'));
      const payoutData: Omit<Payout, 'id'> = {
        supplierId,
        supplierName: supplierData.companyName || supplierData.displayName || supplierData.email,
        amount,
        currency: 'USD',
        status: 'completed',
        payoutMethod: supplierData.payoutMethod || { type: 'other', details: 'No method specified' },
        bookingIds: groupBookings.map(b => b.id),
        processedAt: serverTimestamp(),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp()
      };
      batch.set(payoutRef, payoutData);

      // 2. Update all bookings
      groupBookings.forEach(b => {
        const bookingRef = doc(db, 'bookings', b.id);
        batch.update(bookingRef, {
          payoutId: payoutRef.id,
          payoutStatus: 'paid',
          updatedAt: serverTimestamp()
        });
      });

      await batch.commit();
      alert('Payout processed and records updated!');
    } catch (err) {
      console.error(err);
      alert('Error processing payout.');
    } finally {
      setProcessing(false);
    }
  };

  if (loading) return (
    <div className="flex items-center justify-center p-20">
      <Icons.Loader2 className="h-6 w-6 animate-spin text-slate-400" />
    </div>
  );

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">Payout management</h2>
          <p className="text-xs text-slate-500 mt-0.5">Manage supplier earnings and disburse completed booking payouts.</p>
        </div>

        <div className="inline-flex bg-slate-100 p-1 rounded-lg border border-slate-200/80 self-start md:self-auto">
          <button
            onClick={() => setActiveTab('queue')}
            className={cn(
               "px-3.5 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-2 cursor-pointer",
               activeTab === 'queue' ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600 hover:text-slate-900"
            )}
          >
            <Icons.Clock className="h-3.5 w-3.5" />
            Payout queue
            {pendingBookings.length > 0 && (
               <span className="ml-0.5 px-1.5 py-0.5 bg-slate-900 text-white text-[10px] font-medium rounded-full tabular-nums">
                 {pendingBookings.length}
               </span>
            )}
          </button>
          <button
            onClick={() => setActiveTab('history')}
            className={cn(
               "px-3.5 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-2 cursor-pointer",
               activeTab === 'history' ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600 hover:text-slate-900"
            )}
          >
            <Icons.History className="h-3.5 w-3.5" />
            Payout history
          </button>
          {isSupplier && (
            <button
               onClick={() => setActiveTab('settings')}
               className={cn(
                  "px-3.5 py-1.5 rounded-md text-xs font-medium transition-all flex items-center gap-2 cursor-pointer",
                  activeTab === 'settings' ? "bg-white text-slate-900 shadow-2xs" : "text-slate-600 hover:text-slate-900"
               )}
            >
               <Icons.Settings className="h-3.5 w-3.5" />
               Method setup
            </button>
          )}
        </div>
      </div>

      <AnimatePresence mode="wait">
        {activeTab === 'queue' && (
          <motion.div
            key="queue"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="space-y-5"
          >
            {isAdmin ? (
               // Admin View: Grouped by Supplier
               Object.keys(groupedBookings).length > 0 ? (
                  <div className="grid grid-cols-1 gap-5">
                     {Object.entries(groupedBookings).map(([sid, group]) => (
                        <div key={sid} className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden flex flex-col md:flex-row">
                           <div className="p-6 border-b md:border-b-0 md:border-r border-slate-200/80 bg-slate-50/50 md:w-80 shrink-0 flex flex-col justify-between">
                              <div>
                                <div className="flex items-center gap-3 mb-5">
                                   <div className="h-10 w-10 bg-white rounded-lg flex items-center justify-center text-slate-700 border border-slate-200/80 shrink-0">
                                      <Icons.Store className="h-5 w-5" />
                                   </div>
                                   <div className="flex-1 min-w-0">
                                      <h3 className="text-sm font-semibold text-slate-900 truncate">
                                         {group.supplier?.companyName || group.supplier?.displayName || sid}
                                      </h3>
                                      <p className="text-[11px] font-medium text-slate-500">Supplier account</p>
                                   </div>
                                </div>
                                
                                <div className="grid grid-cols-2 gap-3 mb-5">
                                   <div className="p-3 bg-white rounded-lg border border-slate-200/80">
                                      <p className="text-[11px] font-medium text-slate-500 mb-1">Ready payout</p>
                                      <p className="text-lg font-semibold text-slate-900 tabular-nums">{formatPrice(group.readyTotal)}</p>
                                      <p className="text-[10px] text-emerald-700 font-medium mt-0.5 tabular-nums">{group.readyCount} completed</p>
                                   </div>
                                   <div className="p-3 bg-white rounded-lg border border-slate-200/80">
                                      <p className="text-[11px] font-medium text-slate-500 mb-1">Total bookings</p>
                                      <p className="text-lg font-semibold text-slate-900 tabular-nums">{group.bookings.length}</p>
                                      <p className="text-[10px] text-slate-500 font-medium mt-0.5 tabular-nums">{group.upcomingCount} upcoming</p>
                                   </div>
                                </div>

                                {group.supplier?.payoutMethod && (
                                  <div className="mb-5 p-3.5 bg-white rounded-lg border border-slate-200/80">
                                    <p className="text-[11px] font-medium text-slate-500 mb-1.5 flex items-center gap-1.5">
                                      <Icons.Wallet className="h-3.5 w-3.5 text-slate-400" /> Payout method
                                    </p>
                                    <div className="space-y-0.5">
                                      <p className="text-xs font-semibold text-slate-900 capitalize">
                                        {group.supplier.payoutMethod.type.replace('_', ' ')}
                                      </p>
                                      {group.supplier.payoutMethod.type === 'bank_transfer' && (
                                        <div className="text-xs text-slate-500">
                                          <p>{group.supplier.payoutMethod.bankName}</p>
                                          <p className="font-mono text-slate-700">{group.supplier.payoutMethod.accountNumber}</p>
                                          <p>{group.supplier.payoutMethod.accountHolder}</p>
                                        </div>
                                      )}
                                      {group.supplier.payoutMethod.type === 'paypal' && (
                                        <p className="text-xs text-slate-600">{group.supplier.payoutMethod.paypalEmail}</p>
                                      )}
                                      {group.supplier.payoutMethod.type === 'other' && (
                                        <p className="text-xs text-slate-500 line-clamp-2">{group.supplier.payoutMethod.details}</p>
                                      )}
                                    </div>
                                  </div>
                                )}
                              </div>

                              <button
                                 onClick={() => {
                                   const readyBookings = group.bookings.filter(b => b.status === 'completed');
                                   if (readyBookings.length === 0) {
                                     alert("Nothing ready for payout yet. Please mark bookings as 'Completed' first.");
                                     return;
                                   }
                                   handleProcessPayout(sid, readyBookings, group.readyTotal);
                                 }}
                                 disabled={processing}
                                 className="w-full h-9 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium text-xs transition-colors disabled:opacity-50 cursor-pointer"
                              >
                                 {processing ? 'Processing...' : 'Process payout'}
                              </button>
                           </div>

                           <div className="flex-1 overflow-x-auto">
                              <table className="w-full text-left">
                                 <thead className="bg-slate-50/80 border-b border-slate-200/80">
                                    <tr>
                                       <th className="px-5 py-3 text-[11px] font-medium text-slate-500">Date</th>
                                       <th className="px-5 py-3 text-[11px] font-medium text-slate-500">Tour</th>
                                       <th className="px-5 py-3 text-[11px] font-medium text-slate-500 text-right">Earnings</th>
                                    </tr>
                                 </thead>
                                 <tbody className="divide-y divide-slate-100">
                                    {group.bookings.map(b => (
                                       <tr key={b.id} className="hover:bg-slate-50/60 transition-colors">
                                          <td className="px-5 py-3.5">
                                             <p className="text-xs font-medium text-slate-900 tabular-nums">{format(parseISO(b.date), 'dd MMM yyyy')}</p>
                                             <p className="text-[11px] text-slate-400 font-mono">#{b.id.slice(-8).toUpperCase()}</p>
                                          </td>
                                          <td className="px-5 py-3.5">
                                             <p className="text-xs font-medium text-slate-800 line-clamp-1">{b.tourTitle}</p>
                                          </td>
                                          <td className="px-5 py-3.5 text-right">
                                             <p className="text-xs font-semibold text-slate-900 tabular-nums">{formatPrice(b.supplierEarnings)}</p>
                                          </td>
                                       </tr>
                                    ))}
                                 </tbody>
                              </table>
                           </div>
                        </div>
                     ))}
                  </div>
               ) : (
                  <div className="text-center py-16 bg-white rounded-xl border border-dashed border-slate-200">
                     <Icons.CheckCircle2 className="h-9 w-9 text-emerald-600 mx-auto mb-3" />
                     <h3 className="text-sm font-semibold text-slate-900">All caught up</h3>
                     <p className="text-xs text-slate-500 mt-1">No pending payouts found in the queue.</p>
                  </div>
               )
            ) : (
               // Supplier View: Their own Queue
               <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
                  <div className="p-6 border-b border-slate-200/80 bg-slate-50/50 flex flex-col md:flex-row justify-between md:items-center gap-4">
                     <div>
                        <h3 className="text-sm font-semibold text-slate-900">My payout queue</h3>
                        <p className="text-xs text-slate-500 mt-0.5">Bookings completed and awaiting payout processing.</p>
                     </div>
                     <div className="flex gap-6">
                        <div className="text-right">
                           <p className="text-xl font-semibold text-slate-900 tabular-nums">
                             {formatPrice(pendingBookings.filter(b => b.status === 'completed').reduce((acc, b) => acc + (b.supplierEarnings || 0), 0))}
                           </p>
                           <p className="text-[11px] font-medium text-emerald-700">Ready for payout</p>
                        </div>
                        <div className="text-right border-l border-slate-200 pl-6">
                           <p className="text-xl font-semibold text-slate-500 tabular-nums">
                             {formatPrice(pendingBookings.filter(b => b.status === 'confirmed').reduce((acc, b) => acc + (b.supplierEarnings || 0), 0))}
                           </p>
                           <p className="text-[11px] font-medium text-slate-500">Upcoming</p>
                        </div>
                     </div>
                  </div>
                  <div className="overflow-x-auto">
                     <table className="w-full text-left">
                        <thead className="bg-slate-50/80 border-b border-slate-200/80">
                           <tr>
                              <th className="px-5 py-3 text-[11px] font-medium text-slate-500">Date</th>
                              <th className="px-5 py-3 text-[11px] font-medium text-slate-500">Booking ID</th>
                              <th className="px-5 py-3 text-[11px] font-medium text-slate-500">Status</th>
                              <th className="px-5 py-3 text-[11px] font-medium text-slate-500">Tour</th>
                              <th className="px-5 py-3 text-[11px] font-medium text-slate-500 text-right">Your earnings</th>
                           </tr>
                        </thead>
                        <tbody className="divide-y divide-slate-100">
                           {pendingBookings.length > 0 ? pendingBookings.map(b => (
                              <tr key={b.id} className="hover:bg-slate-50/60 transition-colors">
                                 <td className="px-5 py-3.5 text-xs font-medium text-slate-900 tabular-nums">{format(parseISO(b.date), 'dd MMM yyyy')}</td>
                                 <td className="px-5 py-3.5 text-xs font-mono text-slate-500 uppercase">#{b.id.slice(-8)}</td>
                                 <td className="px-5 py-3.5">
                                    <span className={cn(
                                      "px-2 py-0.5 rounded-md text-[11px] font-medium capitalize",
                                      b.status === 'completed' ? "bg-emerald-50 text-emerald-700 border border-emerald-200/70" : "bg-slate-100 text-slate-600 border border-slate-200/70"
                                    )}>
                                      {b.status}
                                    </span>
                                 </td>
                                 <td className="px-5 py-3.5 text-xs font-medium text-slate-900">{b.tourTitle}</td>
                                 <td className="px-5 py-3.5 text-xs font-semibold text-slate-900 text-right tabular-nums">{formatPrice(b.supplierEarnings)}</td>
                              </tr>
                           )) : (
                              <tr>
                                 <td colSpan={5} className="py-16 text-center text-xs text-slate-500">No pending payouts</td>
                              </tr>
                           )}
                        </tbody>
                     </table>
                  </div>
               </div>
            )}
          </motion.div>
        )}

        {activeTab === 'history' && (
          <motion.div
            key="history"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden"
          >
             <div className="px-6 py-4 border-b border-slate-200/80 bg-slate-50/50">
                <h3 className="text-sm font-semibold text-slate-900">Payout history</h3>
             </div>
             <div className="overflow-x-auto">
                <table className="w-full text-left">
                   <thead className="bg-slate-50/80 border-b border-slate-200/80">
                      <tr>
                         <th className="px-5 py-3 text-[11px] font-medium text-slate-500">Date</th>
                         <th className="px-5 py-3 text-[11px] font-medium text-slate-500">Reference</th>
                         {isAdmin && <th className="px-5 py-3 text-[11px] font-medium text-slate-500">Supplier</th>}
                         <th className="px-5 py-3 text-[11px] font-medium text-slate-500">Method</th>
                         <th className="px-5 py-3 text-[11px] font-medium text-slate-500 text-right">Amount</th>
                         <th className="px-5 py-3 text-[11px] font-medium text-slate-500 text-center">Status</th>
                      </tr>
                   </thead>
                   <tbody className="divide-y divide-slate-100">
                      {payoutHistory.length > 0 ? payoutHistory.map(p => (
                         <tr key={p.id} className="hover:bg-slate-50/60 transition-colors">
                            <td className="px-5 py-3.5 text-xs font-medium text-slate-900 tabular-nums">
                               {format(p.createdAt?.toDate ? p.createdAt.toDate() : new Date(), 'dd MMM yyyy')}
                            </td>
                            <td className="px-5 py-3.5 text-xs font-mono text-slate-500 uppercase">#{p.id.slice(-8)}</td>
                            {isAdmin && <td className="px-5 py-3.5 text-xs font-medium text-slate-900">{p.supplierName}</td>}
                            <td className="px-5 py-3.5">
                               <span className="text-[11px] font-medium text-slate-700 bg-slate-100 px-2 py-0.5 rounded-md capitalize">
                                  {p.payoutMethod.type.replace('_', ' ')}
                               </span>
                            </td>
                            <td className="px-5 py-3.5 text-xs font-semibold text-slate-900 text-right tabular-nums">{formatPrice(p.amount)}</td>
                            <td className="px-5 py-3.5 text-center">
                               <span className="px-2 py-0.5 bg-emerald-50 text-emerald-700 border border-emerald-200/70 rounded-md text-[11px] font-medium capitalize">
                                  {p.status}
                               </span>
                            </td>
                         </tr>
                      )) : (
                         <tr>
                            <td colSpan={isAdmin ? 6 : 5} className="py-16 text-center text-xs text-slate-500">No payout history found</td>
                         </tr>
                      )}
                   </tbody>
                </table>
             </div>
          </motion.div>
        )}

        {activeTab === 'settings' && isSupplier && (
          <motion.div
            key="settings"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            className="max-w-2xl"
          >
             <div className="bg-white p-6 rounded-xl border border-slate-200/80 shadow-2xs space-y-6">
                <div className="flex items-center gap-3 pb-4 border-b border-slate-100">
                   <div className="h-10 w-10 bg-slate-100 rounded-lg flex items-center justify-center text-slate-700">
                      <Icons.Wallet className="h-5 w-5" />
                   </div>
                   <div>
                      <h3 className="text-base font-semibold text-slate-900">Payout method</h3>
                      <p className="text-xs text-slate-500">Configure how you receive disbursements for completed tours.</p>
                   </div>
                </div>

                <form onSubmit={handleUpdatePayoutMethod} className="space-y-4">
                   <div className="space-y-1.5">
                       <label className="text-xs font-medium text-slate-700">Method type</label>
                       <select
                          value={payoutMethod.type}
                          onChange={(e) => setPayoutMethod({ ...payoutMethod, type: e.target.value as any })}
                          className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 outline-none transition-all"
                       >
                          <option value="bank_transfer">Bank transfer</option>
                          <option value="paypal">PayPal</option>
                          <option value="other">Other</option>
                       </select>
                   </div>

                   {payoutMethod.type === 'bank_transfer' && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-4">
                         <div className="space-y-1.5">
                            <label className="text-xs font-medium text-slate-700">Bank name</label>
                            <input
                               type="text"
                               value={payoutMethod.bankName}
                               onChange={(e) => setPayoutMethod({ ...payoutMethod, bankName: e.target.value })}
                               className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 outline-none transition-all"
                               placeholder="e.g. Bank of America"
                            />
                         </div>
                         <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                            <div className="space-y-1.5">
                               <label className="text-xs font-medium text-slate-700">Account number</label>
                               <input
                                  type="text"
                                  value={payoutMethod.accountNumber}
                                  onChange={(e) => setPayoutMethod({ ...payoutMethod, accountNumber: e.target.value })}
                                  className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-mono text-slate-900 focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 outline-none transition-all"
                                  placeholder="0000 0000 0000"
                               />
                            </div>
                            <div className="space-y-1.5">
                               <label className="text-xs font-medium text-slate-700">Account holder</label>
                               <input
                                  type="text"
                                  value={payoutMethod.accountHolder}
                                  onChange={(e) => setPayoutMethod({ ...payoutMethod, accountHolder: e.target.value })}
                                  className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 outline-none transition-all"
                                  placeholder="John Doe"
                               />
                            </div>
                         </div>
                      </motion.div>
                   )}

                   {payoutMethod.type === 'paypal' && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-1.5">
                         <label className="text-xs font-medium text-slate-700">PayPal email</label>
                         <input
                            type="email"
                            value={payoutMethod.paypalEmail}
                            onChange={(e) => setPayoutMethod({ ...payoutMethod, paypalEmail: e.target.value })}
                            className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 outline-none transition-all"
                            placeholder="your-paypal@email.com"
                         />
                      </motion.div>
                   )}

                   {payoutMethod.type === 'other' && (
                      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} className="space-y-1.5">
                         <label className="text-xs font-medium text-slate-700">Payment instructions</label>
                         <textarea
                            value={payoutMethod.details}
                            onChange={(e) => setPayoutMethod({ ...payoutMethod, details: e.target.value })}
                            className="w-full bg-white border border-slate-200 rounded-lg p-3 text-xs text-slate-900 focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 outline-none transition-all h-28 resize-none"
                            placeholder="Provide any other details for payout..."
                         />
                      </motion.div>
                   )}

                   <div className="pt-2 flex justify-end">
                     <button
                        type="submit"
                        disabled={processing}
                        className="h-9 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium text-xs transition-colors disabled:opacity-50 cursor-pointer"
                     >
                        {processing ? 'Saving...' : 'Save payout settings'}
                     </button>
                   </div>
                </form>
             </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
