import React, { useState, useEffect } from 'react';
import { collection, query, getDocs, doc, setDoc, addDoc, deleteDoc, orderBy, serverTimestamp } from '@/src/lib/firebase';
import { db } from '../../lib/firebase';
import { Popup } from '../../types';
import { 
  Plus, 
  Trash2, 
  Edit2, 
  ExternalLink,
  Loader2,
  Check,
  X,
  Megaphone,
  Clock,
  Layout,
  ToggleLeft,
  ToggleRight
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { motion, AnimatePresence } from 'motion/react';

export default function PopupManager() {
  const [popups, setPopups] = useState<Popup[]>([]);
  const [loading, setLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingPopup, setEditingPopup] = useState<Popup | null>(null);
  const [saving, setSaving] = useState(false);

  const [formData, setFormData] = useState<Partial<Popup>>({
    title: '',
    content: '',
    imageURL: '',
    ctaText: '',
    ctaLink: '',
    isActive: true,
    displayDelay: 3,
    type: 'promotion'
  });

  useEffect(() => {
    fetchPopups();
  }, []);

  async function fetchPopups() {
    const q = query(collection(db, 'popups'), orderBy('updatedAt', 'desc'));
    const snap = await getDocs(q);
    setPopups(snap.docs.map(doc => ({ id: doc.id, ...doc.data() } as Popup)));
    setLoading(false);
  }

  const handleCreate = () => {
    setEditingPopup(null);
    setFormData({
      title: '',
      content: '',
      imageURL: '',
      ctaText: '',
      ctaLink: '',
      isActive: true,
      displayDelay: 3,
      type: 'promotion'
    });
    setIsModalOpen(true);
  };

  const handleEdit = (popup: Popup) => {
    setEditingPopup(popup);
    setFormData(popup);
    setIsModalOpen(true);
  };

  const handleDelete = async (id: string) => {
    if (!confirm('Are you sure you want to delete this popup?')) return;
    await deleteDoc(doc(db, 'popups', id));
    setPopups(popups.filter(p => p.id !== id));
  };

  const handleToggle = async (popup: Popup) => {
    const updated = { ...popup, isActive: !popup.isActive };
    await setDoc(doc(db, 'popups', popup.id), updated);
    setPopups(popups.map(p => p.id === popup.id ? updated : p));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    
    try {
      if (editingPopup) {
        await setDoc(doc(db, 'popups', editingPopup.id), {
          ...formData,
          updatedAt: serverTimestamp()
        });
      } else {
        await addDoc(collection(db, 'popups'), {
          ...formData,
          updatedAt: serverTimestamp()
        });
      }
      setIsModalOpen(false);
      fetchPopups();
    } catch (err) {
      console.error(err);
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <div className="h-64 flex items-center justify-center"><Loader2 className="animate-spin h-6 w-6 text-slate-400" /></div>;

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">Popups & announcements</h2>
          <p className="text-xs text-slate-500 mt-0.5">Manage storefront promotional banners and visitor announcement modals.</p>
        </div>
        <button
          onClick={handleCreate}
          className="inline-flex items-center gap-2 h-9 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium text-xs transition-colors cursor-pointer self-start sm:self-auto"
        >
          <Plus className="h-3.5 w-3.5" />
          New popup
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {popups.map((popup) => (
          <div key={popup.id} className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col hover:border-slate-300 transition-colors">
            <div className="flex justify-between items-start mb-4">
              <div className={cn(
                "h-9 w-9 rounded-lg flex items-center justify-center border",
                popup.type === 'promotion' ? "bg-amber-50 text-amber-700 border-amber-200/70" :
                popup.type === 'newsletter' ? "bg-slate-100 text-slate-700 border-slate-200" :
                "bg-sky-50 text-sky-700 border-sky-200/70"
              )}>
                <Megaphone className="h-4 w-4" />
              </div>
              <button 
                onClick={() => handleToggle(popup)}
                className={cn(
                  "flex items-center gap-1.5 px-2.5 py-1 rounded-md text-[11px] font-medium transition-colors cursor-pointer border",
                  popup.isActive
                    ? "bg-emerald-50 text-emerald-700 border-emerald-200/70"
                    : "bg-slate-50 text-slate-500 border-slate-200/80"
                )}
              >
                {popup.isActive ? <ToggleRight className="h-3.5 w-3.5" /> : <ToggleLeft className="h-3.5 w-3.5" />}
                {popup.isActive ? 'Active' : 'Inactive'}
              </button>
            </div>
            
            <h3 className="text-sm font-semibold text-slate-900 mb-1.5 truncate">{popup.title}</h3>
            <p className="text-xs text-slate-500 line-clamp-3 mb-5 flex-1 leading-relaxed">{popup.content}</p>
            
            <div className="flex items-center gap-4 text-[11px] font-medium text-slate-500 mb-4">
              <div className="flex items-center gap-1.5 tabular-nums">
                <Clock className="h-3.5 w-3.5 text-slate-400" />
                {popup.displayDelay}s delay
              </div>
              <div className="flex items-center gap-1.5 capitalize">
                <Layout className="h-3.5 w-3.5 text-slate-400" />
                {popup.type}
              </div>
            </div>

            <div className="flex items-center gap-2 pt-4 border-t border-slate-100">
              <button 
                onClick={() => handleEdit(popup)}
                className="flex-1 h-8 bg-white border border-slate-200 text-slate-700 rounded-lg text-xs font-medium hover:bg-slate-50 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Edit2 className="h-3.5 w-3.5" /> Edit
              </button>
              <button 
                onClick={() => handleDelete(popup.id)}
                className="flex-1 h-8 bg-white border border-slate-200 text-rose-600 rounded-lg text-xs font-medium hover:bg-rose-50 hover:border-rose-200 transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Trash2 className="h-3.5 w-3.5" /> Delete
              </button>
            </div>
          </div>
        ))}

        {popups.length === 0 && (
          <div className="col-span-full py-16 text-center bg-white rounded-xl border border-dashed border-slate-200">
            <Megaphone className="h-8 w-8 text-slate-300 mx-auto mb-3" />
            <h3 className="text-sm font-semibold text-slate-900 mb-1">No popups configured</h3>
            <p className="text-xs text-slate-500">Create a promotional or informational popup for your storefront visitors.</p>
          </div>
        )}
      </div>

      {/* Popup Editor Modal */}
      <AnimatePresence>
        {isModalOpen && (
          <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4">
            <motion.div 
              initial={{ opacity: 0 }}
              animate={{ opacity: 1 }}
              exit={{ opacity: 0 }}
              onClick={() => setIsModalOpen(false)}
              className="absolute inset-0 bg-slate-900/50 backdrop-blur-xs"
            />
            <motion.div
              initial={{ opacity: 0, scale: 0.96, y: 12 }}
              animate={{ opacity: 1, scale: 1, y: 0 }}
              exit={{ opacity: 0, scale: 0.96, y: 12 }}
              className="relative w-full max-w-2xl bg-white rounded-xl border border-slate-200 shadow-xl overflow-hidden"
            >
              <form onSubmit={handleSubmit}>
                <div className="px-6 py-4 border-b border-slate-200/80 flex items-center justify-between">
                  <div>
                    <h2 className="text-base font-semibold text-slate-900">{editingPopup ? 'Edit popup' : 'New popup'}</h2>
                    <p className="text-xs text-slate-500 mt-0.5">Configure display timing, copy, and call-to-action link.</p>
                  </div>
                  <button
                    type="button"
                    aria-label="Close modal"
                    onClick={() => setIsModalOpen(false)}
                    className="p-1.5 hover:bg-slate-100 rounded-lg transition-colors text-slate-400 hover:text-slate-700 cursor-pointer"
                  >
                    <X className="h-4 w-4" />
                  </button>
                </div>

                <div className="p-6 space-y-4 overflow-y-auto max-h-[70vh]">
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-700">Title</label>
                      <input 
                        required
                        type="text" 
                        value={formData.title}
                        onChange={(e) => setFormData({...formData, title: e.target.value})}
                        className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 outline-none"
                        placeholder="Save 10% on your first tour"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-700">Type</label>
                      <select 
                        value={formData.type}
                        onChange={(e) => setFormData({...formData, type: e.target.value as any})}
                        className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 outline-none"
                      >
                        <option value="promotion">Promotion</option>
                        <option value="newsletter">Newsletter</option>
                        <option value="info">Information</option>
                      </select>
                    </div>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-medium text-slate-700">Content</label>
                    <textarea 
                      required
                      rows={3}
                      value={formData.content}
                      onChange={(e) => setFormData({...formData, content: e.target.value})}
                      className="w-full bg-white border border-slate-200 rounded-lg p-3 text-xs text-slate-900 focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 outline-none"
                      placeholder="Enter the main message of your popup..."
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-700">CTA label</label>
                      <input 
                        type="text" 
                        value={formData.ctaText}
                        onChange={(e) => setFormData({...formData, ctaText: e.target.value})}
                        className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 outline-none"
                        placeholder="Book now"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-700">CTA link</label>
                      <input 
                        type="text" 
                        value={formData.ctaLink}
                        onChange={(e) => setFormData({...formData, ctaLink: e.target.value})}
                        className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 outline-none"
                        placeholder="/tours"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-700">Display delay (seconds)</label>
                      <input 
                        type="number" 
                        value={formData.displayDelay}
                        onChange={(e) => setFormData({...formData, displayDelay: parseInt(e.target.value)})}
                        className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 tabular-nums focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 outline-none"
                        min="0"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-medium text-slate-700">Image URL (optional)</label>
                      <input 
                        type="text" 
                        value={formData.imageURL}
                        onChange={(e) => setFormData({...formData, imageURL: e.target.value})}
                        className="w-full h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs text-slate-900 focus:border-slate-400 focus:ring-2 focus:ring-slate-900/10 outline-none"
                        placeholder="https://..."
                      />
                    </div>
                  </div>

                  <label className="flex items-center gap-2.5 cursor-pointer pt-1">
                    <input 
                      type="checkbox" 
                      checked={formData.isActive}
                      onChange={(e) => setFormData({...formData, isActive: e.target.checked})}
                      className="h-4 w-4 rounded border-slate-300 text-slate-900 focus:ring-slate-900 cursor-pointer" 
                    />
                    <span className="text-xs font-medium text-slate-700">Activate popup immediately</span>
                  </label>
                </div>

                <div className="px-6 py-4 bg-slate-50 border-t border-slate-200/80 flex justify-end gap-2.5">
                  <button 
                    type="button" 
                    onClick={() => setIsModalOpen(false)}
                    className="h-9 px-4 bg-white border border-slate-200 rounded-lg font-medium text-xs text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit"
                    disabled={saving}
                    className="h-9 px-4 bg-slate-900 hover:bg-slate-800 text-white rounded-lg font-medium text-xs transition-colors disabled:opacity-50 flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                    {editingPopup ? 'Save changes' : 'Create popup'}
                  </button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
