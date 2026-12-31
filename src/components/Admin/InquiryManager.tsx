import React, { useState, useMemo } from 'react';
import { format } from 'date-fns';
import { motion, AnimatePresence } from 'motion/react';
import { db, doc, updateDoc, deleteDoc, serverTimestamp } from '../../lib/firebase';
import { Inquiry } from '../../types';
import { cn } from '../../lib/utils';
import { sendCustomWhatsApp, getWhatsAppLink } from '../../lib/whatsappService';
import * as LucideIcons from 'lucide-react';

const Icons = LucideIcons;

interface InquiryManagerProps {
  inquiries: Inquiry[];
  onOpenProposalFromLead: (inquiry: Inquiry) => void;
}

export function InquiryManager({ inquiries, onOpenProposalFromLead }: InquiryManagerProps) {
  const [filterStatus, setFilterStatus] = useState<string>('all');
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedInquiry, setSelectedInquiry] = useState<Inquiry | null>(null);

  const filteredInquiries = useMemo(() => {
    return inquiries
      .filter(i => filterStatus === 'all' || i.status === filterStatus)
      .filter(i => {
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        return (
          i.userName.toLowerCase().includes(q) ||
          i.userEmail.toLowerCase().includes(q) ||
          (i.planTitle || '').toLowerCase().includes(q)
        );
      });
  }, [inquiries, filterStatus, searchQuery]);

  const updateInquiryStatus = async (id: string, status: Inquiry['status']) => {
    try {
      await updateDoc(doc(db, 'inquiries', id), {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      console.error('Failed to update inquiry status:', err);
      alert('Failed to update status. Check permissions.');
    }
  };

  const handleDeleteInquiry = async (id: string) => {
    if (confirm('Are you sure you want to delete this inquiry?')) {
      try {
        await deleteDoc(doc(db, 'inquiries', id));
      } catch (err) {
        console.error('Failed to delete inquiry:', err);
        alert('Failed to delete inquiry.');
      }
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-2xs space-y-4">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h2 className="text-xl font-semibold text-slate-900 tracking-tight">Trip Inquiries</h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Review custom travel itinerary requests and convert leads into proposals.
            </p>
          </div>
          <div className="relative flex-1 max-w-sm">
            <Icons.Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              placeholder="Search inquiries by guest or plan..."
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full h-9 pl-9 pr-3 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 outline-none transition-colors"
            />
          </div>
        </div>

        <div className="flex flex-wrap gap-1.5 pt-3 border-t border-slate-100">
          {['all', 'new', 'followed_up', 'converted', 'cancelled'].map(s => (
            <button
              key={s}
              onClick={() => setFilterStatus(s)}
              className={cn(
                'px-3 py-1.5 rounded-lg text-xs font-medium capitalize transition-colors cursor-pointer',
                filterStatus === s ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-600 hover:bg-slate-200/70'
              )}
            >
              {s.replace('_', ' ')}
            </button>
          ))}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-slate-50/80 border-b border-slate-200/80">
                <th className="px-5 py-3 text-[11px] font-medium text-slate-500 uppercase tracking-wider">Date</th>
                <th className="px-5 py-3 text-[11px] font-medium text-slate-500 uppercase tracking-wider">Customer</th>
                <th className="px-5 py-3 text-[11px] font-medium text-slate-500 uppercase tracking-wider">Plan details</th>
                <th className="px-5 py-3 text-[11px] font-medium text-slate-500 uppercase tracking-wider">Status</th>
                <th className="px-5 py-3 text-[11px] font-medium text-slate-500 uppercase tracking-wider text-right">
                  Actions
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredInquiries.map(inquiry => (
                <tr key={inquiry.id} className="hover:bg-slate-50/70 transition-colors group">
                  <td className="px-5 py-3.5 tabular-nums">
                    <div className="flex flex-col">
                      <span className="text-xs font-medium text-slate-900">
                        {inquiry.createdAt?.toDate
                          ? format(inquiry.createdAt.toDate(), 'dd MMM yyyy')
                          : 'Recently'}
                      </span>
                      <span className="text-[11px] text-slate-400">
                        {inquiry.createdAt?.toDate ? format(inquiry.createdAt.toDate(), 'HH:mm') : '-'}
                      </span>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex flex-col">
                      <span className="text-xs font-semibold text-slate-900">
                        {inquiry.userName}
                      </span>
                      <span className="text-[11px] text-slate-500">{inquiry.userEmail}</span>
                      {inquiry.userPhone && (
                        <span className="text-[11px] text-slate-600 tabular-nums mt-0.5">{inquiry.userPhone}</span>
                      )}
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="max-w-xs">
                      <span className="text-xs font-medium text-slate-900 block truncate">{inquiry.planTitle}</span>
                      <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                        {inquiry.summary}
                      </p>
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div
                      className={cn(
                        'inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-md text-[11px] font-medium capitalize border',
                        inquiry.status === 'new'
                          ? 'bg-blue-50 text-blue-700 border-blue-200/80'
                          : inquiry.status === 'followed_up'
                          ? 'bg-amber-50 text-amber-700 border-amber-200/80'
                          : inquiry.status === 'converted'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                          : 'bg-slate-100 text-slate-600 border-slate-200'
                      )}
                    >
                      <div
                        className={cn(
                          'h-1.5 w-1.5 rounded-full',
                          inquiry.status === 'new'
                            ? 'bg-blue-500'
                            : inquiry.status === 'followed_up'
                            ? 'bg-amber-500'
                            : inquiry.status === 'converted'
                            ? 'bg-emerald-500'
                            : 'bg-slate-400'
                        )}
                      />
                      {inquiry.status.replace('_', ' ')}
                    </div>
                  </td>
                  <td className="px-5 py-3.5">
                    <div className="flex items-center justify-end gap-1.5">
                      <button
                        onClick={() => onOpenProposalFromLead(inquiry)}
                        className="h-7 px-2.5 bg-slate-900 hover:bg-slate-800 text-white rounded-md text-[11px] font-medium flex items-center gap-1 transition-colors cursor-pointer"
                        title="Create Official Proposal from this Lead"
                      >
                        <Icons.FileText className="h-3 w-3" />
                        <span>Proposal</span>
                      </button>
                      <button
                        onClick={() => setSelectedInquiry(inquiry)}
                        className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                        title="View Full Plan"
                        aria-label="View full plan"
                      >
                        <Icons.ExternalLink className="h-3.5 w-3.5" />
                      </button>
                      <button
                        onClick={async () => {
                          const msg = `Hello ${inquiry.userName}, I saw your generated trip plan: ${inquiry.planTitle}. I'd love to help you customize it!`;
                          try {
                            await sendCustomWhatsApp(inquiry.userPhone || '', msg);
                            updateInquiryStatus(inquiry.id, 'followed_up');
                            alert('Follow-up message sent successfully via Whapi!');
                          } catch (err) {
                            console.error('[WhatsApp] API Error:', err);
                            const link = getWhatsAppLink(inquiry.userPhone || '', msg);
                            window.open(link, '_blank');
                          }
                        }}
                        className="p-1.5 text-emerald-600 hover:bg-emerald-50 rounded-md transition-colors cursor-pointer"
                        title="Follow up via WhatsApp"
                        aria-label="Follow up via WhatsApp"
                      >
                        <Icons.MessageSquare className="h-3.5 w-3.5" />
                      </button>
                      <select
                        value={inquiry.status}
                        onChange={e => updateInquiryStatus(inquiry.id, e.target.value as any)}
                        className="h-7 text-[11px] font-medium bg-white border border-slate-200 rounded-md px-2 outline-none text-slate-700 cursor-pointer focus:border-slate-900"
                      >
                        <option value="new">New</option>
                        <option value="followed_up">Followed Up</option>
                        <option value="converted">Converted</option>
                        <option value="cancelled">Cancelled</option>
                      </select>
                      <button
                        onClick={() => handleDeleteInquiry(inquiry.id)}
                        className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                        title="Delete"
                        aria-label="Delete inquiry"
                      >
                        <Icons.Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        {filteredInquiries.length === 0 && (
          <div className="p-14 text-center text-slate-400 text-xs border-t border-slate-100">
            No inquiries found.
          </div>
        )}
      </div>

      {/* Inquiry Detail Modal */}
      <AnimatePresence>
        {selectedInquiry && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-slate-950/50 backdrop-blur-xs"
            onClick={() => setSelectedInquiry(null)}
          >
            <motion.div
              initial={{ scale: 0.96, opacity: 0, y: 12 }}
              animate={{ scale: 1, opacity: 1, y: 0 }}
              exit={{ scale: 0.96, opacity: 0, y: 12 }}
              className="bg-white w-full max-w-4xl max-h-[90vh] rounded-xl border border-slate-200 shadow-2xl overflow-hidden flex flex-col"
              onClick={e => e.stopPropagation()}
            >
              <div className="bg-slate-900 px-6 py-5 text-white flex items-center justify-between shrink-0">
                <div className="flex items-center gap-3.5">
                  <div className="h-10 w-10 bg-white/10 rounded-lg flex items-center justify-center text-white border border-white/10">
                    <Icons.Map className="h-5 w-5" />
                  </div>
                  <div>
                    <h3 className="text-base font-semibold tracking-tight">{selectedInquiry.planTitle}</h3>
                    <p className="text-slate-400 text-xs mt-0.5">
                      Custom Itinerary Inquiry
                    </p>
                  </div>
                </div>
                <button
                  onClick={() => setSelectedInquiry(null)}
                  className="h-8 w-8 bg-white/10 rounded-lg flex items-center justify-center hover:bg-white/20 transition-colors cursor-pointer"
                  aria-label="Close modal"
                >
                  <Icons.X className="h-4 w-4" />
                </button>
              </div>

              <div className="flex-1 overflow-y-auto p-6 space-y-6">
                <div className="grid md:grid-cols-2 gap-6">
                  <div className="space-y-5">
                    <div>
                      <h4 className="text-xs font-semibold text-slate-900 mb-2.5">
                        Customer Profile
                      </h4>
                      <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/70 space-y-2.5">
                        <div className="flex justify-between items-center py-1.5 border-b border-slate-200/60">
                          <span className="text-xs text-slate-500">Name</span>
                          <span className="text-xs font-semibold text-slate-900">{selectedInquiry.userName}</span>
                        </div>
                        <div className="flex justify-between items-center py-1.5 border-b border-slate-200/60">
                          <span className="text-xs text-slate-500">Email</span>
                          <span className="text-xs font-medium text-slate-900">{selectedInquiry.userEmail}</span>
                        </div>
                        <div className="flex justify-between items-center py-1.5">
                          <span className="text-xs text-slate-500">Phone</span>
                          <span className="text-xs font-semibold text-slate-900 tabular-nums">
                            {selectedInquiry.userPhone || 'Not provided'}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div>
                      <h4 className="text-xs font-semibold text-slate-900 mb-2.5">
                        Trip Preferences
                      </h4>
                      <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/70 grid grid-cols-2 gap-3.5">
                        {selectedInquiry.formData &&
                          Object.entries(selectedInquiry.formData).map(([key, value]) => {
                            if (['name', 'email', 'phone', 'isConsent'].includes(key)) return null;
                            const labels: Record<string, string> = {
                              from: 'Traveling From',
                              tripTiming: 'Trip Timing',
                              duration: 'Duration (Days)',
                              persons: 'Number of People',
                              interests: 'Interests',
                              places: 'Preferred Places',
                              food: 'Food Preferences',
                              hotspots: 'Must Visit',
                              experience: 'Vibe/Experience',
                              hotelType: 'Hotel Style',
                              budget: 'Budget Range',
                            };
                            return (
                              <div key={key} className="space-y-0.5">
                                <p className="text-[11px] font-medium text-slate-500">
                                  {labels[key] || key}
                                </p>
                                <p className="text-xs font-semibold text-slate-900 capitalize">
                                  {String(value)}
                                </p>
                              </div>
                            );
                          })}
                      </div>
                    </div>
                  </div>

                  <div className="space-y-5">
                    <div>
                      <h4 className="text-xs font-semibold text-slate-900 mb-2.5">
                        Plan Summary
                      </h4>
                      <div className="bg-slate-50 rounded-xl p-4 border border-slate-200/70">
                        <p className="text-xs text-slate-700 leading-relaxed">
                          "{selectedInquiry.summary}"
                        </p>
                      </div>
                    </div>

                    <div className="pt-2 border-t border-slate-100">
                      <h4 className="text-xs font-semibold text-slate-900 mb-3">
                        Full Itinerary
                      </h4>
                      <div className="space-y-3 max-h-[420px] overflow-y-auto pr-1">
                        {selectedInquiry.itinerary?.dailyPlans?.map((day: any, idx: number) => (
                          <div
                            key={idx}
                            className="p-4 bg-white border border-slate-200/80 rounded-xl space-y-2"
                          >
                            <h5 className="text-xs font-semibold text-slate-900 flex items-center gap-2">
                              <span className="h-5 px-1.5 rounded bg-slate-100 text-slate-700 flex items-center justify-center text-[10px] font-semibold">
                                Day {day.day}
                              </span>
                              {day.title}
                            </h5>
                            <div className="space-y-2 pl-3 border-l border-slate-200 py-0.5">
                              {day.activities?.map((activity: any, aIdx: number) => (
                                <div key={aIdx} className="space-y-0.5">
                                  <p className="text-[11px] font-medium text-slate-400">
                                    {activity.time}
                                  </p>
                                  <p className="text-xs text-slate-900 font-medium leading-tight">
                                    {activity.title}
                                  </p>
                                  <p className="text-[11px] text-slate-500 leading-relaxed">
                                    {activity.description}
                                  </p>
                                </div>
                              ))}
                              {day.accommodationRecommendation && (
                                <div className="mt-2 p-2 bg-slate-50 rounded-lg border border-slate-200/70">
                                  <p className="text-[10px] font-medium text-slate-500">
                                    Recommended stay
                                  </p>
                                  <p className="text-xs font-medium text-slate-900">
                                    {day.accommodationRecommendation.name}
                                  </p>
                                </div>
                              )}
                            </div>
                          </div>
                        ))}
                        {!selectedInquiry.itinerary?.dailyPlans && (
                          <p className="text-xs text-slate-400">
                            Itinerary details missing or in legacy format.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              <div className="px-6 py-4 bg-slate-50 border-t border-slate-200 shrink-0 flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <span className="text-xs text-slate-500">Inquiry ID:</span>
                  <code className="text-xs font-mono text-slate-700 bg-white px-2.5 py-1 rounded-md border border-slate-200">
                    {selectedInquiry.id}
                  </code>
                </div>
                <div className="flex items-center gap-2.5">
                  <button
                    onClick={() => setSelectedInquiry(null)}
                    className="h-9 px-4 rounded-lg border border-slate-200 bg-white font-medium text-xs text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    Close
                  </button>
                  <button
                    onClick={() => {
                      const inq = selectedInquiry;
                      setSelectedInquiry(null);
                      onOpenProposalFromLead(inq);
                    }}
                    className="h-9 px-4 bg-white border border-slate-900 text-slate-900 hover:bg-slate-100 rounded-lg font-medium text-xs transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Icons.FileText className="h-3.5 w-3.5" /> Create proposal
                  </button>
                  <button
                    onClick={async () => {
                      const msg = `Hi ${selectedInquiry.userName}, I'm following up on your ${selectedInquiry.planTitle} trip plan!`;
                      try {
                        await sendCustomWhatsApp(selectedInquiry.userPhone || '', msg);
                        alert('Follow-up sent successfully via Whapi!');
                      } catch (err) {
                        console.error('[WhatsApp] API Error:', err);
                        window.open(getWhatsAppLink(selectedInquiry.userPhone || '', msg), '_blank');
                      }
                    }}
                    className="h-9 px-4 bg-slate-900 text-white rounded-lg font-medium text-xs hover:bg-slate-800 transition-colors flex items-center gap-1.5 cursor-pointer"
                  >
                    <Icons.Send className="h-3.5 w-3.5" /> Send WhatsApp offer
                  </button>
                </div>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
export default InquiryManager;
