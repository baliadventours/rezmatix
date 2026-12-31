import React, { useState, useEffect, FormEvent } from 'react';
import {
  db,
  collection,
  addDoc,
  updateDoc,
  deleteDoc,
  doc,
  onSnapshot,
  query,
  orderBy,
  where,
  handleFirestoreError,
} from '../../lib/firebase';
import { Guide, UserProfile } from '../../types';
import { cn } from '../../lib/utils';
import { Loader2, Phone, Edit2, CheckCheck, Trash2 } from 'lucide-react';

interface GuideManagerProps {
  currentUserProfile: UserProfile | null;
}

export function GuideManager({ currentUserProfile }: GuideManagerProps) {
  const [guides, setGuides] = useState<Guide[]>([]);
  const [loading, setLoading] = useState(true);
  const [name, setName] = useState('');
  const [whatsapp, setWhatsapp] = useState('');
  const [editingGuide, setEditingGuide] = useState<Guide | null>(null);

  useEffect(() => {
    if (!currentUserProfile) return;
    const isSupplier = currentUserProfile.role === 'supplier';

    let q;
    if (isSupplier) {
      q = query(
        collection(db, 'guides'),
        where('supplierId', '==', currentUserProfile.uid),
        orderBy('name', 'asc')
      );
    } else {
      q = query(collection(db, 'guides'), orderBy('name', 'asc'));
    }

    const unsubscribe = onSnapshot(
      q,
      snapshot => {
        setGuides(snapshot.docs.map(d => ({ id: d.id, ...d.data() } as Guide)));
        setLoading(false);
      },
      error => {
        console.error('Guide fetch error:', error);
        if (isSupplier) {
          onSnapshot(
            query(collection(db, 'guides'), where('supplierId', '==', currentUserProfile.uid)),
            snap => {
              setGuides(snap.docs.map(d => ({ id: d.id, ...d.data() } as Guide)));
            }
          );
        }
        setLoading(false);
      }
    );
    return unsubscribe;
  }, [currentUserProfile?.uid]);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!currentUserProfile) return;

    try {
      if (editingGuide) {
        await updateDoc(doc(db, 'guides', editingGuide.id), {
          name,
          whatsapp,
        });
        setEditingGuide(null);
      } else {
        await addDoc(collection(db, 'guides'), {
          name,
          whatsapp,
          isActive: true,
          supplierId: currentUserProfile.role === 'supplier' ? currentUserProfile.uid : null,
          createdByAdmin: currentUserProfile.role === 'admin',
        });
      }
      setName('');
      setWhatsapp('');
    } catch (err) {
      handleFirestoreError(err, 'write' as any, editingGuide ? `guides/${editingGuide.id}` : 'guides');
    }
  };

  const toggleActive = async (guide: Guide) => {
    await updateDoc(doc(db, 'guides', guide.id), { isActive: !guide.isActive });
  };

  const handleDelete = async (id: string) => {
    if (confirm('Delete this guide?')) {
      try {
        await deleteDoc(doc(db, 'guides', id));
        alert('Guide deleted successfully');
      } catch (error) {
        console.error('Delete failed', error);
        alert('Failed to delete guide. Check permissions.');
      }
    }
  };

  if (loading) {
    return (
      <div className="flex justify-center p-20">
        <Loader2 className="h-5 w-5 animate-spin text-slate-400" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-slate-900 tracking-tight">Drivers & Guides</h2>
        <p className="text-slate-500 text-xs mt-0.5">Manage your field operations team and WhatsApp dispatch numbers.</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-2xs flex flex-col md:flex-row gap-3.5 items-stretch md:items-end"
      >
        <div className="flex-1 space-y-1.5">
          <label className="text-xs font-medium text-slate-700">Full name</label>
          <input
            required
            value={name}
            onChange={e => setName(e.target.value)}
            placeholder="e.g. Ketut Wijaya"
            className="w-full h-10 rounded-lg border border-slate-200 px-3 text-sm text-slate-900 focus:border-slate-900 outline-none transition-colors bg-white"
          />
        </div>
        <div className="flex-1 space-y-1.5">
          <label className="text-xs font-medium text-slate-700">WhatsApp number</label>
          <input
            required
            value={whatsapp}
            onChange={e => setWhatsapp(e.target.value)}
            placeholder="e.g. 628123456789"
            className="w-full h-10 rounded-lg border border-slate-200 px-3 text-sm text-slate-900 tabular-nums focus:border-slate-900 outline-none transition-colors bg-white"
          />
        </div>
        <div className="flex gap-2">
          <button
            type="submit"
            className="h-10 bg-slate-900 text-white px-5 rounded-lg font-medium text-xs hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap"
          >
            {editingGuide ? 'Update guide' : 'Add driver / guide'}
          </button>
          {editingGuide && (
            <button
              type="button"
              onClick={() => {
                setEditingGuide(null);
                setName('');
                setWhatsapp('');
              }}
              className="h-10 bg-white border border-slate-200 text-slate-700 px-4 rounded-lg font-medium text-xs hover:bg-slate-50 transition-colors cursor-pointer"
            >
              Cancel
            </button>
          )}
        </div>
      </form>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {guides.map(guide => (
          <div
            key={guide.id}
            className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-2xs hover:border-slate-300 transition-colors group"
          >
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-3 min-w-0">
                <div className="h-10 w-10 rounded-full bg-slate-100 flex items-center justify-center text-slate-700 font-semibold text-sm border border-slate-200 shrink-0">
                  {guide.name.charAt(0).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <h4 className="font-semibold text-sm text-slate-900 truncate">{guide.name}</h4>
                  <a
                    href={`https://wa.me/${guide.whatsapp}`}
                    target="_blank"
                    rel="noreferrer"
                    className="text-xs text-slate-500 hover:text-slate-900 hover:underline flex items-center gap-1 mt-0.5 tabular-nums"
                  >
                    <Phone className="h-3 w-3 text-slate-400" /> +{guide.whatsapp}
                  </a>
                </div>
              </div>
              <div className="flex items-center gap-1 shrink-0">
                <button
                  onClick={() => {
                    setEditingGuide(guide);
                    setName(guide.name);
                    setWhatsapp(guide.whatsapp);
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }}
                  className="p-1.5 text-slate-500 hover:text-slate-900 hover:bg-slate-100 rounded-md transition-colors cursor-pointer"
                  title="Edit"
                  aria-label="Edit guide"
                >
                  <Edit2 className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => toggleActive(guide)}
                  className={cn(
                    'p-1.5 rounded-md transition-colors border cursor-pointer',
                    guide.isActive
                      ? 'text-emerald-700 bg-emerald-50 border-emerald-200/80'
                      : 'text-slate-400 bg-slate-50 border-slate-200'
                  )}
                  title={guide.isActive ? 'Active' : 'Inactive'}
                  aria-label={guide.isActive ? 'Set inactive' : 'Set active'}
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                </button>
                <button
                  onClick={() => handleDelete(guide.id)}
                  className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-md transition-colors cursor-pointer"
                  title="Delete"
                  aria-label="Delete guide"
                >
                  <Trash2 className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
        {guides.length === 0 && (
          <div className="col-span-full p-14 text-center bg-white rounded-xl border border-slate-200 border-dashed">
            <p className="text-slate-400 text-xs">
              No guides or drivers registered yet.
            </p>
          </div>
        )}
      </div>
    </div>
  );
}
export default GuideManager;
