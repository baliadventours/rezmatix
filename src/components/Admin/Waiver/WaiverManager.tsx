import React, { useState, useEffect, useMemo } from 'react';
import { db, collection, query, onSnapshot, doc, deleteDoc, where } from '../../../lib/firebase';
import { useTenant } from '../../../lib/TenantContext';
import { SignedWaiver, WaiverTemplate, Booking, Tour } from '../../../types';
import { getWaiverTemplates, deleteWaiverTemplate, openWaiverWhatsApp } from '../../../lib/waiverService';
import { WaiverViewerModal } from './WaiverViewerModal';
import { WaiverTemplateEditorModal } from './WaiverTemplateEditorModal';
import QRCode from 'react-qr-code';
import {
  ShieldCheck, FileText, Search, Plus, Trash2, Eye, Printer, 
  QrCode, ExternalLink, Share2, Copy, Check, MessageSquare, 
  Calendar, User, AlertCircle, Filter, RefreshCw
} from 'lucide-react';

interface WaiverManagerProps {
  tours?: Tour[];
  bookings?: Booking[];
}

export const WaiverManager: React.FC<WaiverManagerProps> = ({
  tours = [],
  bookings = []
}) => {
  const { tenant, tenantId } = useTenant();
  const activeTenantId = tenantId || 'global';

  const [activeTab, setActiveTab] = useState<'submissions' | 'templates' | 'kiosk'>('submissions');
  const [loading, setLoading] = useState(true);
  const [waivers, setWaivers] = useState<SignedWaiver[]>([]);
  const [templates, setTemplates] = useState<WaiverTemplate[]>([]);

  // Search & Filters for submissions
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedTourFilter, setSelectedTourFilter] = useState('all');

  // Modals
  const [viewingWaiver, setViewingWaiver] = useState<SignedWaiver | null>(null);
  const [editingTemplate, setEditingTemplate] = useState<WaiverTemplate | null>(null);
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);

  // Kiosk / QR Generator state
  const [kioskTourId, setKioskTourId] = useState('');
  const [copiedUrl, setCopiedUrl] = useState(false);
  const [actionNotice, setActionNotice] = useState<{ type: 'success' | 'error'; message: string } | null>(null);

  // 1. Subscribe to signed_waivers collection
  useEffect(() => {
    setLoading(true);
    const q = query(collection(db, 'signed_waivers'));

    const unsubscribe = onSnapshot(q, (snapshot) => {
      const list: SignedWaiver[] = [];
      snapshot.forEach((docSnap) => {
        const data = docSnap.data() as SignedWaiver;
        if (!data.tenantId || data.tenantId === activeTenantId || activeTenantId === 'global') {
          list.push({ ...data, id: docSnap.id });
        }
      });

      // Sort newest first
      list.sort((a, b) => new Date(b.signedAt || 0).getTime() - new Date(a.signedAt || 0).getTime());
      setWaivers(list);
      setLoading(false);
    }, (err) => {
      console.error('Error fetching signed waivers:', err);
      setLoading(false);
    });

    return () => unsubscribe();
  }, [activeTenantId]);

  // 2. Fetch Templates
  const loadTemplates = async () => {
    try {
      const list = await getWaiverTemplates(activeTenantId);
      setTemplates(list);
    } catch (err) {
      console.error('Error loading waiver templates:', err);
    }
  };

  useEffect(() => {
    loadTemplates();
  }, [activeTenantId]);

  // Filtered Submissions
  const filteredWaivers = useMemo(() => {
    return waivers.filter(w => {
      if (selectedTourFilter !== 'all') {
        if (w.tourId !== selectedTourFilter && w.tourTitle !== selectedTourFilter) {
          return false;
        }
      }

      if (!searchQuery.trim()) return true;
      const q = searchQuery.toLowerCase();
      const matchSigner = w.signerName?.toLowerCase().includes(q);
      const matchEmail = w.signerEmail?.toLowerCase().includes(q);
      const matchPhone = w.signerPhone?.toLowerCase().includes(q);
      const matchBooking = w.bookingCode?.toLowerCase().includes(q) || w.bookingId?.toLowerCase().includes(q);
      const matchTour = w.tourTitle?.toLowerCase().includes(q);
      const matchParticipant = w.participants?.some(p => p.fullName?.toLowerCase().includes(q) || p.passportOrId?.toLowerCase().includes(q));

      return matchSigner || matchEmail || matchPhone || matchBooking || matchTour || matchParticipant;
    });
  }, [waivers, searchQuery, selectedTourFilter]);

  // Stats calculation
  const stats = useMemo(() => {
    const totalParticipants = waivers.reduce((acc, w) => acc + (w.participants?.length || 1), 0);
    const todayStr = new Date().toISOString().split('T')[0];
    const signedToday = waivers.filter(w => w.signedAt?.startsWith(todayStr)).length;

    return {
      totalWaivers: waivers.length,
      totalParticipants,
      signedToday,
      activeTemplates: templates.filter(t => t.active).length
    };
  }, [waivers, templates]);

  // Delete Waiver
  const handleDeleteWaiver = async (id: string, name: string) => {
    if (!window.confirm(`Are you sure you want to delete the waiver for "${name}"?`)) return;

    try {
      await deleteDoc(doc(db, 'signed_waivers', id));
      setActionNotice({ type: 'success', message: 'Signed waiver document deleted.' });
      setTimeout(() => setActionNotice(null), 3000);
    } catch (err: any) {
      setActionNotice({ type: 'error', message: err.message || 'Failed to delete waiver.' });
    }
  };

  // Delete Template
  const handleDeleteTemplate = async (templateId: string, title: string) => {
    if (!window.confirm(`Are you sure you want to delete the template "${title}"?`)) return;

    try {
      await deleteWaiverTemplate(templateId);
      await loadTemplates();
      setActionNotice({ type: 'success', message: `Template "${title}" deleted.` });
      setTimeout(() => setActionNotice(null), 3000);
    } catch (err: any) {
      setActionNotice({ type: 'error', message: err.message || 'Failed to delete template.' });
    }
  };

  // Kiosk Link URL
  const kioskUrl = useMemo(() => {
    const origin = typeof window !== 'undefined' ? window.location.origin : '';
    if (kioskTourId) {
      return `${origin}/waiver?template=${kioskTourId}`;
    }
    return `${origin}/waiver`;
  }, [kioskTourId]);

  const handleCopyKioskUrl = () => {
    navigator.clipboard.writeText(kioskUrl);
    setCopiedUrl(true);
    setTimeout(() => setCopiedUrl(false), 2500);
  };

  return (
    <div className="space-y-6">
      
      {/* Toast Notice */}
      {actionNotice && (
        <div
          className={`px-4 py-3 rounded-xl flex items-center justify-between text-xs font-medium border transition-colors ${
            actionNotice.type === 'success'
              ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
              : 'bg-rose-50 border-rose-200 text-rose-800'
          }`}
        >
          <span>{actionNotice.message}</span>
          <button onClick={() => setActionNotice(null)} aria-label="Dismiss notice" className="opacity-70 hover:opacity-100 cursor-pointer">✕</button>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1">
          <h2 className="text-xl font-semibold tracking-tight text-slate-900">
            Activity & Liability Waivers
          </h2>
          <p className="text-xs text-slate-500 max-w-2xl">
            Manage digital liability waivers, custom activity templates, medical declarations, and on-site QR check-in kiosks.
          </p>
        </div>

        <button
          onClick={() => {
            setEditingTemplate(null);
            setIsTemplateModalOpen(true);
          }}
          className="h-9 px-4 bg-slate-900 hover:bg-slate-800 text-white text-xs font-medium rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer self-start sm:self-auto whitespace-nowrap shrink-0"
        >
          <Plus className="w-3.5 h-3.5" />
          New Waiver Template
        </button>
      </div>

      {/* Stats Strip */}
      <div className="grid grid-cols-2 sm:grid-cols-4 bg-white rounded-xl border border-slate-200/80 divide-y sm:divide-y-0 sm:divide-x divide-slate-200/80 shadow-2xs">
        <div className="p-4 space-y-1">
          <span className="text-xs text-slate-500 block">Total Waivers Signed</span>
          <span className="text-2xl font-semibold text-slate-900 tabular-nums">{stats.totalWaivers}</span>
        </div>
        <div className="p-4 space-y-1">
          <span className="text-xs text-slate-500 block">Participants Covered</span>
          <span className="text-2xl font-semibold text-slate-900 tabular-nums">{stats.totalParticipants}</span>
        </div>
        <div className="p-4 space-y-1">
          <span className="text-xs text-slate-500 block">Signed Today</span>
          <span className="text-2xl font-semibold text-slate-900 tabular-nums">{stats.signedToday}</span>
        </div>
        <div className="p-4 space-y-1">
          <span className="text-xs text-slate-500 block">Active Templates</span>
          <span className="text-2xl font-semibold text-slate-900 tabular-nums">{stats.activeTemplates}</span>
        </div>
      </div>

      {/* Tabs Navigation */}
      <div className="inline-flex items-center gap-1 p-1 bg-slate-100 rounded-lg border border-slate-200/80">
        <button
          onClick={() => setActiveTab('submissions')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
            activeTab === 'submissions'
              ? 'bg-white text-slate-900 shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <ShieldCheck className="w-3.5 h-3.5" />
          Signed Waivers ({waivers.length})
        </button>

        <button
          onClick={() => setActiveTab('templates')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
            activeTab === 'templates'
              ? 'bg-white text-slate-900 shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <FileText className="w-3.5 h-3.5" />
          Templates ({templates.length})
        </button>

        <button
          onClick={() => setActiveTab('kiosk')}
          className={`px-3.5 py-1.5 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 cursor-pointer whitespace-nowrap ${
            activeTab === 'kiosk'
              ? 'bg-white text-slate-900 shadow-2xs'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <QrCode className="w-3.5 h-3.5" />
          On-Site QR Kiosk
        </button>
      </div>

      {/* TAB 1: Signed Submissions */}
      {activeTab === 'submissions' && (
        <div className="bg-white rounded-xl p-5 shadow-2xs border border-slate-200/80 space-y-4">
          {/* Filter & Search Toolbar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="relative flex-1 min-w-[240px] max-w-md">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                placeholder="Search by guest name, booking ref, tour, or passport ID..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full h-9 pl-9 pr-3 text-xs bg-white border border-slate-200 rounded-lg focus:outline-none focus:border-slate-400 text-slate-900"
              />
            </div>

            <div className="flex items-center gap-2">
              <select
                value={selectedTourFilter}
                onChange={(e) => setSelectedTourFilter(e.target.value)}
                className="h-9 text-xs bg-white border border-slate-200 rounded-lg px-3 focus:outline-none focus:border-slate-400 font-medium text-slate-700 cursor-pointer"
              >
                <option value="all">All Tours</option>
                {tours.map(t => (
                  <option key={t.id} value={t.id}>{t.title}</option>
                ))}
              </select>

              <button
                onClick={loadTemplates}
                title="Refresh"
                aria-label="Refresh waivers"
                className="h-9 w-9 flex items-center justify-center text-slate-500 hover:text-slate-900 bg-white hover:bg-slate-50 rounded-lg border border-slate-200 transition-colors cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Waivers Table */}
          {loading ? (
            <div className="text-center py-12 text-xs font-medium text-slate-500">
              Loading signed waivers...
            </div>
          ) : filteredWaivers.length === 0 ? (
            <div className="text-center py-14 space-y-2.5 bg-slate-50/70 rounded-xl border border-dashed border-slate-200">
              <ShieldCheck className="w-8 h-8 text-slate-300 mx-auto" />
              <div className="space-y-1">
                <h4 className="text-sm font-semibold text-slate-800">No Signed Waivers Found</h4>
                <p className="text-xs text-slate-500 max-w-sm mx-auto">
                  Guests who complete the digital waiver online or via QR check-in appear here automatically.
                </p>
              </div>
            </div>
          ) : (
            <div className="overflow-x-auto rounded-lg border border-slate-200/80">
              <table className="w-full text-left text-xs">
                <thead className="bg-slate-50 text-slate-500 font-medium border-b border-slate-200/80">
                  <tr>
                    <th className="py-2.5 px-4">Primary Signer</th>
                    <th className="py-2.5 px-4">Activity / Tour</th>
                    <th className="py-2.5 px-4">Booking Ref</th>
                    <th className="py-2.5 px-4">Participants</th>
                    <th className="py-2.5 px-4">Signed Date</th>
                    <th className="py-2.5 px-4 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredWaivers.map((w) => (
                    <tr key={w.id} className="hover:bg-slate-50/70 transition-colors">
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-900">{w.signerName}</div>
                        <div className="text-[11px] text-slate-500">{w.signerEmail}</div>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-medium text-slate-800">{w.tourTitle || 'Tour Activity'}</div>
                        <div className="text-[11px] text-slate-500">{w.templateTitle}</div>
                      </td>
                      <td className="py-3 px-4">
                        {w.bookingCode ? (
                          <span className="font-mono font-medium text-slate-800 text-xs">
                            #{w.bookingCode}
                          </span>
                        ) : (
                          <span className="text-slate-400 text-xs">Direct / Kiosk</span>
                        )}
                      </td>
                      <td className="py-3 px-4 tabular-nums">
                        <span className="font-medium text-slate-700">{w.participants?.length || 1} person(s)</span>
                        {w.participants?.some(p => p.isMinor) && (
                          <span className="ml-1.5 text-[11px] text-amber-700 font-medium">
                            · Includes minor
                          </span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-slate-600 font-mono text-[11px] tabular-nums">
                        {new Date(w.signedAt).toLocaleDateString()} {new Date(w.signedAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            onClick={() => setViewingWaiver(w)}
                            className="h-7 px-2.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 text-xs font-medium rounded-md transition-colors flex items-center gap-1.5 cursor-pointer"
                            title="View Certificate"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Certificate
                          </button>
                          <button
                            onClick={() => handleDeleteWaiver(w.id, w.signerName)}
                            className="h-7 w-7 flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                            title="Delete Record"
                            aria-label={`Delete waiver for ${w.signerName}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      )}

      {/* TAB 2: Waiver Templates */}
      {activeTab === 'templates' && (
        <div className="space-y-4">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {templates.map(tmpl => (
              <div
                key={tmpl.id}
                className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-2xs flex flex-col justify-between space-y-4 hover:border-slate-300 transition-colors"
              >
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2 text-xs text-slate-500">
                    <span className="font-medium text-slate-700">{tmpl.activityType}</span>
                    {tmpl.isDefault && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span className="text-emerald-700 font-medium">Default template</span>
                      </>
                    )}
                  </div>

                  <h3 className="text-sm font-semibold text-slate-900">{tmpl.title}</h3>
                  <p className="text-xs text-slate-500 leading-relaxed line-clamp-2">
                    {tmpl.description || tmpl.termsContent}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 flex items-center justify-between text-xs">
                  <div className="text-xs text-slate-500 tabular-nums">
                    {tmpl.medicalQuestions?.length || 0} medical check(s) · {tmpl.appliedTourIds?.length || 'All'} tour(s)
                  </div>

                  <div className="flex items-center gap-1.5">
                    <button
                      onClick={() => {
                        setEditingTemplate(tmpl);
                        setIsTemplateModalOpen(true);
                      }}
                      className="h-8 px-3 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 font-medium rounded-lg transition-colors cursor-pointer"
                    >
                      Edit
                    </button>
                    <button
                      onClick={() => handleDeleteTemplate(tmpl.id, tmpl.title)}
                      aria-label={`Delete template ${tmpl.title}`}
                      className="h-8 w-8 flex items-center justify-center text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TAB 3: On-Site QR Kiosk Generator */}
      {activeTab === 'kiosk' && (
        <div className="bg-white rounded-xl p-6 shadow-2xs border border-slate-200/80 space-y-5">
          <div className="space-y-1">
            <h3 className="text-sm font-semibold text-slate-900">On-Site QR Code & Mobile Check-in Kiosk</h3>
            <p className="text-xs text-slate-500 max-w-xl">
              Display this QR code on a tablet, driver phone, or printed stand at departure points so arriving guests can sign their digital waiver on their smartphone.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-8 items-center bg-slate-50/70 p-6 rounded-xl border border-slate-200/80">
            {/* QR Visual */}
            <div className="flex flex-col items-center justify-center space-y-3">
              <div className="bg-white p-5 rounded-xl border border-slate-200 inline-block">
                <QRCode
                  value={kioskUrl}
                  size={200}
                  level="H"
                />
              </div>
              <span className="text-xs text-slate-500">
                Scan with smartphone camera
              </span>
            </div>

            {/* Config & Controls */}
            <div className="space-y-4 text-xs">
              <div className="space-y-1.5">
                <label className="block font-medium text-slate-700">Specific Activity Template (Optional)</label>
                <select
                  value={kioskTourId}
                  onChange={(e) => setKioskTourId(e.target.value)}
                  className="w-full h-9 px-3 bg-white border border-slate-200 rounded-lg text-slate-800 focus:outline-none focus:border-slate-400 font-medium cursor-pointer"
                >
                  <option value="">General (All Tours / Default)</option>
                  {templates.map(t => (
                    <option key={t.id} value={t.id}>{t.title} ({t.activityType})</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1.5">
                <label className="block font-medium text-slate-700">Direct Public Signing URL</label>
                <div className="flex items-center gap-2">
                  <input
                    type="text"
                    readOnly
                    value={kioskUrl}
                    className="flex-1 h-9 px-3 bg-white border border-slate-200 rounded-lg text-slate-700 font-mono text-[11px] select-all focus:outline-none"
                  />
                  <button
                    onClick={handleCopyKioskUrl}
                    className="h-9 px-3.5 bg-slate-900 hover:bg-slate-800 text-white font-medium rounded-lg transition-colors flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    {copiedUrl ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
                    {copiedUrl ? 'Copied' : 'Copy'}
                  </button>
                </div>
              </div>

              <div className="pt-1 flex flex-wrap gap-2">
                <a
                  href={kioskUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="h-9 px-4 bg-white border border-slate-200 hover:bg-slate-50 text-slate-800 font-medium rounded-lg transition-colors flex items-center gap-1.5"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                  Open Public Guest Screen
                </a>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* View Certificate Modal */}
      <WaiverViewerModal
        isOpen={!!viewingWaiver}
        onClose={() => setViewingWaiver(null)}
        waiver={viewingWaiver}
      />

      {/* Edit / Create Template Modal */}
      <WaiverTemplateEditorModal
        isOpen={isTemplateModalOpen}
        onClose={() => setIsTemplateModalOpen(false)}
        template={editingTemplate}
        tours={tours}
        onSaved={loadTemplates}
      />
    </div>
  );
};

export default WaiverManager;
