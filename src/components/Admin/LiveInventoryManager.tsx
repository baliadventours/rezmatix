import React, { useState, useEffect, useMemo } from 'react';
import { format } from 'date-fns';
import {
  db,
  collection,
  doc,
  setDoc,
  updateDoc,
  onSnapshot,
  query,
  where,
  serverTimestamp,
} from '../../lib/firebase';
import { Tour } from '../../types';
import { cn } from '../../lib/utils';
import BulkAvailabilityModal from './BulkAvailabilityModal';
import { PlusCircle, Database, Loader2, Check, X, CheckCircle2 } from 'lucide-react';

interface LiveInventoryManagerProps {
  tours: Tour[];
}

export function LiveInventoryManager({ tours }: LiveInventoryManagerProps) {
  const [selectedTourId, setSelectedTourId] = useState<string>('all');
  const [selectedDate, setSelectedDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));
  const [inventoryItems, setInventoryItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [isBulkOpen, setIsBulkOpen] = useState(false);
  const [editingCapacityId, setEditingCapacityId] = useState<string | null>(null);
  const [tempCapacity, setTempCapacity] = useState<number>(0);

  useEffect(() => {
    let q = query(collection(db, 'inventory'));
    if (selectedTourId !== 'all') {
      q = query(collection(db, 'inventory'), where('tourId', '==', selectedTourId));
    }

    const unsub = onSnapshot(q, snapshot => {
      const items = snapshot.docs.map(d => ({ id: d.id, ...d.data() }));
      setInventoryItems(items);
    });
    return () => unsub();
  }, [selectedTourId]);

  const filteredInventory = useMemo(() => {
    const inventoryMap = new Map();
    inventoryItems.forEach(item => {
      if (item.date === selectedDate) {
        inventoryMap.set(`${item.tourId}_${item.timeSlot}`, item);
      }
    });

    const toursToShow = selectedTourId === 'all' ? tours : tours.filter(t => t.id === selectedTourId);

    const dayRecords: any[] = [];
    toursToShow.forEach(tour => {
      const slots = tour.timeSlots?.length ? tour.timeSlots : ['daily'];
      slots.forEach(slot => {
        const existing = inventoryMap.get(`${tour.id}_${slot}`);
        if (existing) {
          dayRecords.push(existing);
        } else if (tour.maxCapacity || tour.slotCapacity) {
          dayRecords.push({
            id: `temp_${tour.id}_${slot}`,
            tourId: tour.id,
            date: selectedDate,
            timeSlot: slot,
            bookedCount: 0,
            maxCapacity:
              tour.slotCapacity && slot !== 'daily' ? tour.slotCapacity : tour.maxCapacity || 999,
            isPlaceholder: true,
          });
        }
      });
    });

    return dayRecords;
  }, [inventoryItems, selectedDate, selectedTourId, tours]);

  const handleUpdateCapacity = async (item: any) => {
    if (tempCapacity < item.bookedCount) {
      alert('Capacity cannot be less than already booked spots.');
      return;
    }

    setLoading(true);
    try {
      const invId = item.isPlaceholder ? `${item.tourId}_${item.date}_${item.timeSlot}` : item.id;
      const invRef = doc(db, 'inventory', invId);

      if (item.isPlaceholder) {
        await setDoc(invRef, {
          tourId: item.tourId,
          date: item.date,
          timeSlot: item.timeSlot,
          bookedCount: 0,
          maxCapacity: tempCapacity,
          updatedAt: serverTimestamp(),
        });
      } else {
        await updateDoc(invRef, {
          maxCapacity: tempCapacity,
          updatedAt: serverTimestamp(),
        });
      }
      setEditingCapacityId(null);
    } catch (err) {
      console.error(err);
      alert('Failed to update capacity.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl p-5 border border-slate-200/80 shadow-2xs">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-0.5">
            <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
              Live Inventory
            </h2>
            <p className="text-xs text-slate-500 tabular-nums">
              Real-time occupancy and seat capacity tracking for {selectedDate}
            </p>
          </div>

          <div className="flex flex-wrap items-end gap-2.5">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-slate-500 block">
                Tour
              </label>
              <select
                value={selectedTourId}
                onChange={e => setSelectedTourId(e.target.value)}
                className="h-9 w-full md:w-56 bg-white border border-slate-200 rounded-lg px-3 text-xs font-medium text-slate-700 focus:border-slate-900 outline-none transition-colors"
              >
                <option value="all">All Tours</option>
                {tours.map(t => (
                  <option key={t.id} value={t.id}>
                    {t.title}
                  </option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-[11px] font-medium text-slate-500 block">
                Date
              </label>
              <input
                type="date"
                value={selectedDate}
                onChange={e => setSelectedDate(e.target.value)}
                className="h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-medium text-slate-700 focus:border-slate-900 outline-none transition-colors tabular-nums"
              />
            </div>

            <button
              onClick={() => setSelectedDate(format(new Date(), 'yyyy-MM-dd'))}
              className="h-9 px-3 bg-white hover:bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700 transition-colors cursor-pointer"
            >
              Today
            </button>
            <button
              onClick={() => setIsBulkOpen(true)}
              className="h-9 px-3.5 bg-slate-900 hover:bg-slate-800 text-white rounded-lg text-xs font-medium transition-colors shadow-2xs flex items-center gap-1.5 cursor-pointer"
            >
              <PlusCircle className="h-3.5 w-3.5" /> Bulk setup
            </button>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4">
        {filteredInventory.map(item => {
          const tour = tours.find(t => t.id === item.tourId);
          const remaining = Math.max(0, item.maxCapacity - item.bookedCount);
          const percentage = Math.min(100, Math.round((item.bookedCount / item.maxCapacity) * 100));

          return (
            <div
              key={item.id}
              className={cn(
                'bg-white rounded-xl border p-5 shadow-2xs hover:border-slate-300 transition-colors group',
                item.isPlaceholder ? 'border-slate-200/70' : 'border-slate-200'
              )}
            >
              <div className="flex justify-between items-start mb-3.5">
                <div
                  className={cn(
                    'h-9 w-9 rounded-lg flex items-center justify-center',
                    item.isPlaceholder ? 'bg-slate-100 text-slate-500' : 'bg-slate-900 text-white'
                  )}
                >
                  <Database className="h-4 w-4" />
                </div>
                <div
                  className={cn(
                    'px-2 py-0.5 rounded-md text-[11px] font-medium tabular-nums border',
                    remaining === 0
                      ? 'bg-rose-50 text-rose-700 border-rose-200/80'
                      : remaining <= 5
                      ? 'bg-amber-50 text-amber-700 border-amber-200/80'
                      : 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                  )}
                >
                  {remaining === 0 ? 'Sold out' : `${remaining} left`}
                </div>
              </div>

              <h3 className="font-semibold text-sm text-slate-900 leading-snug mb-1 line-clamp-1">
                {tour?.title || 'Unknown Tour'}
              </h3>
              <div className="flex items-center gap-2 mb-4 text-[11px] tabular-nums">
                <span className="text-slate-500">
                  {item.date}
                </span>
                <span className="text-slate-300">·</span>
                <span className="font-medium text-slate-700">
                  {item.timeSlot}
                </span>
              </div>

              <div className="space-y-2">
                <div className="flex justify-between items-center text-xs text-slate-500">
                  <span>{item.isPlaceholder ? 'Default capacity' : 'Occupancy'}</span>
                  {editingCapacityId === item.id ? (
                    <div className="flex items-center gap-1.5">
                      <input
                        type="number"
                        autoFocus
                        value={tempCapacity}
                        onChange={e => setTempCapacity(parseInt(e.target.value) || 0)}
                        className="w-16 bg-white border border-slate-900 rounded-md px-1.5 py-0.5 text-center text-xs font-medium text-slate-900 outline-none tabular-nums"
                      />
                      <button
                        onClick={() => handleUpdateCapacity(item)}
                        disabled={loading}
                        className="text-emerald-600 p-1 hover:bg-emerald-50 rounded cursor-pointer"
                        aria-label="Save capacity"
                      >
                        {loading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Check className="h-3.5 w-3.5" />}
                      </button>
                      <button
                        onClick={() => setEditingCapacityId(null)}
                        className="text-slate-400 p-1 hover:bg-slate-100 rounded cursor-pointer"
                        aria-label="Cancel edit"
                      >
                        <X className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => {
                        setTempCapacity(item.maxCapacity);
                        setEditingCapacityId(item.id);
                      }}
                      className="text-slate-900 font-semibold tabular-nums cursor-pointer hover:bg-slate-100 px-1.5 py-0.5 rounded transition-colors"
                      title="Click to edit capacity"
                    >
                      {item.bookedCount} / {item.maxCapacity}
                    </button>
                  )}
                </div>
                <div className="h-1.5 w-full bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className={cn(
                      'h-full transition-all duration-500',
                      percentage > 90 ? 'bg-rose-600' : percentage > 70 ? 'bg-amber-500' : 'bg-slate-900'
                    )}
                    style={{ width: `${percentage}%` }}
                  />
                </div>
              </div>

              <div className="mt-4 pt-3.5 border-t border-slate-100 flex items-center justify-between">
                {item.isPlaceholder ? (
                  <div className="text-[11px] font-medium text-emerald-700 flex items-center gap-1">
                    <CheckCircle2 className="h-3.5 w-3.5" /> Available
                  </div>
                ) : (
                  <button
                    onClick={() => {
                      if (confirm(`Reset inventory for ${tour?.title} on ${item.date}?`)) {
                        updateDoc(doc(db, 'inventory', item.id), { bookedCount: 0 });
                      }
                    }}
                    className="text-[11px] font-medium text-rose-600 hover:text-rose-700 hover:underline transition-colors cursor-pointer"
                  >
                    Reset count
                  </button>
                )}
                <div className="text-[11px] font-mono text-slate-400">
                  #{tour?.id?.substring(0, 4)}
                </div>
              </div>
            </div>
          );
        })}

        {filteredInventory.length === 0 && (
          <div className="col-span-full bg-white p-16 rounded-xl border border-dashed border-slate-200 text-center">
            <Database className="h-8 w-8 text-slate-300 mx-auto mb-3" />
            <p className="text-slate-700 font-medium text-sm">
              No tours found with capacity limits.
            </p>
            <p className="text-xs text-slate-500 mt-1">
              Set a daily capacity in a tour's pricing settings to track live inventory.
            </p>
          </div>
        )}
      </div>

      <BulkAvailabilityModal isOpen={isBulkOpen} onClose={() => setIsBulkOpen(false)} tours={tours} />
    </div>
  );
}
export default LiveInventoryManager;
