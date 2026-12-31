import { useState, useEffect, useMemo } from "react";
import { db, auth } from "../../lib/firebase";
import { updateDoc, deleteDoc, doc, serverTimestamp, getDoc, collection, addDoc } from '@/src/lib/firebase';
import { Booking, UserProfile, Guide, BookingLog, CommunicationSettings, Tour } from "../../types";
import * as Icons from "lucide-react";
import { 
  format, 
  parseISO, 
  addDays, 
  isToday, 
  startOfMonth, 
  endOfMonth, 
  eachDayOfInterval, 
  startOfWeek, 
  endOfWeek, 
  addMonths, 
  isSameMonth, 
  isSameDay, 
  subMonths 
} from "date-fns";
import { cn, formatPrice } from "../../lib/utils";
import { sendCustomWhatsApp, generateBookingMessage } from "../../lib/whatsappService";
import { sendBookingEmail } from "../../lib/emailService";
import CreateManualBookingModal from "./CreateManualBookingModal";

interface BookingManagerProps {
  setGlobalSelectedBooking: (booking: Booking | null) => void;
  setOriginalBooking: (booking: Booking | null) => void;
  setIsBookingDetailOpen: (open: boolean) => void;
  setAssignBooking: (booking: Booking | null) => void;
  setIsAssignOpen: (open: boolean) => void;
  handlePrintManifest: (booking: Booking) => void;
  updateBookingStatus: (id: string, status: any) => Promise<void>;
  handleDeleteBooking: (id: string) => Promise<void>;
  allGuides: Guide[];
  currentUserProfile: UserProfile | null;
  bookings: Booking[];
  initialView?: 'list' | 'daily' | 'calendar';
  tours?: Tour[];
}

export default function BookingManager({
  setGlobalSelectedBooking,
  setOriginalBooking,
  setIsBookingDetailOpen,
  setAssignBooking,
  setIsAssignOpen,
  handlePrintManifest,
  updateBookingStatus,
  handleDeleteBooking,
  allGuides = [],
  currentUserProfile,
  bookings = [],
  initialView = 'list',
  tours = []
}: BookingManagerProps) {
  // Navigation & Display Toggles
  const [viewMode, setViewMode] = useState<'list' | 'daily' | 'calendar'>(() => {
    if (initialView === 'calendar') return 'calendar';
    const saved = localStorage.getItem("booking_manager_view_mode");
    if (saved === 'list' || saved === 'daily' || saved === 'calendar') {
      return saved as 'list' | 'daily' | 'calendar';
    }
    return initialView || 'list';
  });

  useEffect(() => {
    localStorage.setItem("booking_manager_view_mode", viewMode);
  }, [viewMode]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isCreateBookingOpen, setIsCreateBookingOpen] = useState(false);
  
  // High-performance Pagination (Critical for 1000 Bookings/Day)
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(50);

  // Time-frame filters: Easily filter by Day, Month, Year
  const [selectedYear, setSelectedYear] = useState<string>(new Date().getFullYear().toString());
  const [selectedMonth, setSelectedMonth] = useState<string>((new Date().getMonth() + 1).toString().padStart(2, '0'));
  const [selectedDay, setSelectedDay] = useState<string>("all");
  const [dateFilterType, setDateFilterType] = useState<'tour' | 'booked'>('tour'); // Filter by departure date or booking creation date
  const [customRange, setCustomRange] = useState<{ start: string; end: string }>({ start: "", end: "" });
  const [quickShortcut, setQuickShortcut] = useState<string>("all");

  // Grid/Data filters
  const [filterStatus, setFilterStatus] = useState<string>("all");
  const [filterGuideState, setFilterGuideState] = useState<string>("all"); // 'all', 'assigned', 'unassigned'
  const [filterSource, setFilterSource] = useState<string>("all");
  const [filterTourId, setFilterTourId] = useState<string>("all");

  // Multi-Select States for bulk updates
  const [selectedIds, setSelectedIds] = useState<string[]>([]);
  const [bulkGuide, setBulkGuide] = useState<string>("");
  const [isBulkProcessing, setIsBulkProcessing] = useState(false);

  // Loading indicator for row level async operations
  const [savingRowId, setSavingRowId] = useState<string | null>(null);

  // Sync state with prop updates
  useEffect(() => {
    if (initialView) {
      setViewMode(initialView);
    }
  }, [initialView]);

  // Guides scoped by supplier permission rules
  const guides = useMemo(() => {
    if (currentUserProfile?.role === 'supplier') {
      return allGuides.filter(g => g.supplierId === currentUserProfile.uid);
    }
    return allGuides;
  }, [allGuides, currentUserProfile]);

  // Dynamically compile available tours list from bookings list + prop tours list
  const tourOptions = useMemo(() => {
    const optionsMap = new Map<string, string>();
    
    // Add official tours list if provided
    if (tours && tours.length > 0) {
      tours.forEach(t => {
        if (t.id && t.title) {
          optionsMap.set(t.id, t.title);
        }
      });
    }
    
    // Supplement from existing bookings to ensure old/custom tours can be filtered as well
    bookings.forEach(b => {
      if (b.tourId && b.tourTitle) {
        optionsMap.set(b.tourId, b.tourTitle);
      } else if (b.tourTitle) {
        optionsMap.set(b.tourTitle, b.tourTitle);
      }
    });

    return Array.from(optionsMap.entries())
      .map(([id, title]) => ({ id, title }))
      .sort((a, b) => a.title.localeCompare(b.title));
  }, [tours, bookings]);

  // Dynamically build years options based on actual bookings data + default list
  const yearOptions = useMemo(() => {
    const years = new Set<string>();
    const currentYear = new Date().getFullYear();
    years.add((currentYear - 1).toString());
    years.add(currentYear.toString());
    years.add((currentYear + 1).toString());
    
    bookings.forEach(b => {
      if (b.date) {
        const yr = b.date.split('-')[0];
        if (yr && yr.length === 4) years.add(yr);
      }
    });
    return Array.from(years).sort().reverse();
  }, [bookings]);

  // Complete highly optimized Filter Loop (Extremely fast under high volumes)
  const filteredBookings = useMemo(() => {
    const todayStr = format(new Date(), 'yyyy-MM-dd');
    const tomorrowStr = format(addDays(new Date(), 1), 'yyyy-MM-dd');
    const monthStartStr = format(startOfMonth(new Date()), 'yyyy-MM-dd');
    const monthEndStr = format(endOfMonth(new Date()), 'yyyy-MM-dd');

    return bookings
      .filter(b => {
        // Scoped to supplier roles
        if (currentUserProfile?.role === 'supplier') {
          return b.supplierId === currentUserProfile.uid;
        }
        return true;
      })
      .filter(b => {
        // Filter by specific Tour
        if (filterTourId !== 'all') {
          return b.tourId === filterTourId || b.tourTitle === filterTourId;
        }
        return true;
      })
      .filter(b => {
        // Direct booking status
        if (filterStatus !== 'all' && b.status !== filterStatus) return false;
        return true;
      })
      .filter(b => {
        // Guide assigned filters
        if (filterGuideState === 'assigned') return !!b.assignedGuideId;
        if (filterGuideState === 'unassigned') return b.status !== 'cancelled' && !b.assignedGuideId;
        return true;
      })
      .filter(b => {
        // Booking source filters
        if (filterSource !== 'all' && b.bookingSource !== filterSource) return false;
        return true;
      })
      .filter(b => {
        // Evaluate dynamic combinations of Day, Month, Year, Shortcuts, and Custom Range
        let targetDateStr = b.date; // default tour departure date

        if (dateFilterType === 'booked') {
          try {
            if (b.createdAt) {
              const createdDate = typeof b.createdAt === 'string' 
                ? parseISO(b.createdAt) 
                : (b.createdAt.toDate ? b.createdAt.toDate() : new Date(b.createdAt));
              targetDateStr = format(createdDate, 'yyyy-MM-dd');
            }
          } catch (e) {
            targetDateStr = b.date;
          }
        }

        if (!targetDateStr) return false;

        // Apply quick timeline shortcuts (preempts manual dropdowns)
        if (quickShortcut !== 'all') {
          if (quickShortcut === 'today') return targetDateStr === todayStr;
          if (quickShortcut === 'tomorrow') return targetDateStr === tomorrowStr;
          if (quickShortcut === 'this_month') return targetDateStr >= monthStartStr && targetDateStr <= monthEndStr;
        }

        // Apply Custom Date Range picker
        if (customRange.start && customRange.end) {
          return targetDateStr >= customRange.start && targetDateStr <= customRange.end;
        }

        // Split standard date yyyy-MM-dd
        const dateParts = targetDateStr.split('-');
        if (dateParts.length < 3) return false;
        const [yr, mo, dy] = dateParts;

        if (selectedYear !== 'all' && yr !== selectedYear) return false;
        if (selectedMonth !== 'all' && mo !== selectedMonth) return false;
        if (selectedDay !== 'all' && dy !== selectedDay) return false;

        return true;
      })
      .filter(b => {
        // Text Match search queries
        if (!searchQuery.trim()) return true;
        const q = searchQuery.toLowerCase();
        const c: any = b.customerData || {};
        return (
          (b.id || "").toLowerCase().includes(q) ||
          (c.fullName || "").toLowerCase().includes(q) ||
          (c.email || "").toLowerCase().includes(q) ||
          (c.phone || "").toLowerCase().includes(q) ||
          (b.tourTitle || "").toLowerCase().includes(q) ||
          (b.packageName || "").toLowerCase().includes(q) ||
          (b.assignedGuideName || "").toLowerCase().includes(q) ||
          (b.internalNotes || "").toLowerCase().includes(q)
        );
      })
      .sort((a, b) => {
        // Default sorted chronologically by Scheduled Tour Date
        return b.date.localeCompare(a.date) || (b.time || '').localeCompare(a.time || '');
      });
  }, [bookings, filterStatus, filterGuideState, filterSource, dateFilterType, selectedYear, selectedMonth, selectedDay, quickShortcut, customRange, searchQuery, currentUserProfile, filterTourId]);

  // Aggregate stats telemetry (Dynamic calculations on active results)
  const stats = useMemo(() => {
    const list = filteredBookings;
    const totalCount = list.length;
    const pendingCount = list.filter(b => b.status === 'pending').length;
    const confirmedCount = list.filter(b => b.status === 'confirmed').length;
    const completedCount = list.filter(b => b.status === 'completed').length;
    const cancelledCount = list.filter(b => b.status === 'cancelled').length;
    
    const activePax = list
      .filter(b => b.status !== 'cancelled')
      .reduce((sum, b) => sum + ((b.participants?.adults || 0) + (b.participants?.children || 0)), 0);
      
    const activeRevenue = list
      .filter(b => b.status === 'confirmed' || b.status === 'completed')
      .reduce((sum, b) => sum + (b.totalAmount || 0), 0);

    const assignedCount = list.filter(b => b.status !== 'cancelled' && b.assignedGuideId).length;
    const uncompletedActiveCount = list.filter(b => b.status !== 'cancelled' && b.status !== 'completed').length;
    const unassignedCount = uncompletedActiveCount - list.filter(b => b.status !== 'cancelled' && b.status !== 'completed' && b.assignedGuideId).length;

    return {
      total: totalCount,
      pending: pendingCount,
      confirmed: confirmedCount,
      completed: completedCount,
      cancelled: cancelledCount,
      pax: activePax,
      revenue: activeRevenue,
      assigned: assignedCount,
      unassigned: Math.max(0, unassignedCount)
    };
  }, [filteredBookings]);

  // Core Pagination Renders
  const paginatedList = useMemo(() => {
    const start = (currentPage - 1) * pageSize;
    return filteredBookings.slice(start, start + pageSize);
  }, [filteredBookings, currentPage, pageSize]);

  const totalPages = Math.max(1, Math.ceil(filteredBookings.length / pageSize));

  // Reset pagination dynamically whenever standard filters adapt
  useEffect(() => {
    setCurrentPage(1);
    setSelectedIds([]);
  }, [filterStatus, filterGuideState, filterSource, dateFilterType, selectedYear, selectedMonth, selectedDay, quickShortcut, customRange, searchQuery, filterTourId]);

  // Inline Quick Actions (Direct updates on Row level)
  const handleQuickStatusUpdate = async (booking: Booking, nextStatus: any) => {
    setSavingRowId(booking.id);
    try {
      const logger: BookingLog = {
        timestamp: new Date().toISOString(),
        type: 'status_change',
        message: `Status updated to ${nextStatus.toUpperCase()} via Quick Dispatch Controls`,
        userName: auth.currentUser?.displayName || auth.currentUser?.email || 'Admin'
      };
      
      await updateDoc(doc(db, 'bookings', booking.id), {
        status: nextStatus,
        updatedAt: serverTimestamp(),
        logs: [...(booking.logs || []), logger]
      });
    } catch (e) {
      console.error(e);
      alert("Error updating status inline.");
    } finally {
      setSavingRowId(null);
    }
  };

  const handleQuickAssignGuide = async (booking: Booking, guideId: string) => {
    setSavingRowId(booking.id);
    try {
      if (!guideId) {
        // Unassignment Flow
        const logger: BookingLog = {
          timestamp: new Date().toISOString(),
          type: 'assignment',
          message: `Guide unassigned via Quick Dispatch Controls`,
          userName: auth.currentUser?.displayName || auth.currentUser?.email || 'Admin'
        };
        await updateDoc(doc(db, 'bookings', booking.id), {
          assignedGuideId: null,
          assignedGuideName: null,
          assignedGuideWhatsapp: null,
          updatedAt: serverTimestamp(),
          logs: [...(booking.logs || []), logger]
        });
      } else {
        const guide = guides.find(g => g.id === guideId);
        if (guide) {
          // Trigger automatic dispatch flow (same as Admin parent method!)
          await handleTriggerGuideDispatch(booking, guide);
        }
      }
    } catch (e) {
      console.error(e);
      alert("Error assigning guide inline.");
    } finally {
      setSavingRowId(null);
    }
  };

  // Automated notification and email services trigger
  const handleTriggerGuideDispatch = async (booking: Booking, guide: Guide) => {
    // Scaffold WhatsApp messages
    const customer: any = booking.customerData || {};
    const pax = booking.participants || { adults: 0, children: 0 };
    let dispatchMsg = `*Tour Details Assignment*\n\n`;
    dispatchMsg += `Name of guest: ${customer.fullName || 'N/A'}\n`;
    dispatchMsg += `No of guest: ${pax.adults || 0} Adults, ${pax.children || 0} Children\n`;
    dispatchMsg += `Pick up address: ${customer.pickupAddress || 'N/A'}\n`;
    dispatchMsg += `Guest Whatsapp Number: ${customer.phone || 'N/A'}\n`;
    dispatchMsg += `Tour date: ${booking.date}\n`;
    dispatchMsg += `Tours: ${booking.tourTitle}\n`;
    dispatchMsg += `Package Booked: ${booking.packageName}\n`;

    if (booking.selectedAddOns && booking.selectedAddOns.length > 0) {
      dispatchMsg += `\n*Add-ons:*\n`;
      booking.selectedAddOns.forEach(addon => {
        dispatchMsg += `- ${addon.name} (x${addon.quantity})\n`;
      });
    }

    const packagedBooking = {
      ...booking,
      assignedGuideId: guide.id,
      assignedGuideName: guide.name,
      assignedGuideWhatsapp: guide.whatsapp
    };

    // Whapi Dispatch Notification to Guide
    try {
      await sendCustomWhatsApp(guide.whatsapp, dispatchMsg, packagedBooking, true, false);
    } catch (err) {
      console.warn("Guide WhatsApp auto dispatch failed:", err);
    }

    // Whapi Notification update to Guest
    try {
      const settingsSnap = await getDoc(doc(db, 'communicationSettings', 'global'));
      const settings = settingsSnap.exists() ? settingsSnap.data() as CommunicationSettings : null;
      
      let customerMsg = `*Guide Assigned*\n\nHello ${customer.fullName || 'Guest'}, we have assigned a guide for your tour "${booking.tourTitle}" on ${booking.date}.\n\n*Your Guide:* ${guide.name}\n*Guide WhatsApp:* ${guide.whatsapp}\n\nOur guide will contact you soon for pickup details. Enjoy your trip!`;
      
      if (settings?.whatsappTemplates?.guide_assigned?.enabled) {
        const template = settings.whatsappTemplates.guide_assigned.message;
        customerMsg = generateBookingMessage(template, packagedBooking);
      }
      
      await sendCustomWhatsApp(customer.phone || '', customerMsg, packagedBooking, false, true);
    } catch (err) {
      console.warn("Guest WhatsApp auto alert failed:", err);
    }

    // Email Dispatch Alerts
    try {
      await sendBookingEmail('guide_assigned', packagedBooking);
    } catch (err) {
      console.warn("Guide auto email Dispatch alert failed:", err);
    }

    // Commit state updates to database
    const logger: BookingLog = {
      timestamp: new Date().toISOString(),
      type: 'assignment',
      message: `Guide assigned: ${guide.name} (+${guide.whatsapp})`,
      userName: auth.currentUser?.displayName || auth.currentUser?.email || 'Admin'
    };

    await updateDoc(doc(db, 'bookings', booking.id), {
      assignedGuideId: guide.id,
      assignedGuideName: guide.name,
      assignedGuideWhatsapp: guide.whatsapp,
      updatedAt: serverTimestamp(),
      logs: [...(booking.logs || []), logger]
    });
  };

  // Bulk Actions
  const handleToggleSelectAll = () => {
    const listIds = paginatedList.map(b => b.id);
    const allSelected = listIds.every(id => selectedIds.includes(id));
    
    if (allSelected) {
      setSelectedIds(prev => prev.filter(id => !listIds.includes(id)));
    } else {
      setSelectedIds(prev => {
        const next = [...prev];
        listIds.forEach(id => {
          if (!next.includes(id)) next.push(id);
        });
        return next;
      });
    }
  };

  const handleSelectRow = (id: string, e: any) => {
    e.stopPropagation();
    setSelectedIds(prev => 
      prev.includes(id) ? prev.filter(x => x !== id) : [...prev, id]
    );
  };

  const executeBulkStatusChange = async (nextStatus: 'confirmed' | 'cancelled' | 'completed' | 'pending') => {
    if (!selectedIds.length) return;
    if (!confirm(`Are you sure you want to change status to ${nextStatus.toUpperCase()} for the ${selectedIds.length} selected bookings?`)) return;

    setIsBulkProcessing(true);
    try {
      for (const id of selectedIds) {
        const b = bookings.find(x => x.id === id);
        if (b) {
          const logger: BookingLog = {
            timestamp: new Date().toISOString(),
            type: 'status_change',
            message: `Bulk status update to: ${nextStatus.toUpperCase()}`,
            userName: auth.currentUser?.displayName || auth.currentUser?.email || 'Admin'
          };
          await updateDoc(doc(db, 'bookings', id), {
            status: nextStatus,
            updatedAt: serverTimestamp(),
            logs: [...(b.logs || []), logger]
          });
        }
      }
      alert(`Bulk update complete! Modified status to ${nextStatus.toUpperCase()} on ${selectedIds.length} items.`);
      setSelectedIds([]);
    } catch (e) {
      console.error(e);
      alert("Failure executing bulk updates.");
    } finally {
      setIsBulkProcessing(false);
    }
  };

  const executeBulkGuideAssign = async () => {
    if (!selectedIds.length || !bulkGuide) return;
    const guide = guides.find(g => g.id === bulkGuide);
    if (!guide) return;

    if (!confirm(`Do you wish to dispatch ${guide.name} for the ${selectedIds.length} selected bookings?`)) return;

    setIsBulkProcessing(true);
    try {
      let runCount = 0;
      for (const id of selectedIds) {
        const b = bookings.find(x => x.id === id);
        if (b && b.status !== 'cancelled') {
          await handleTriggerGuideDispatch(b, guide);
          runCount++;
        }
      }
      alert(`Successfully dispatched ${guide.name} to ${runCount} active tours.`);
      setSelectedIds([]);
      setBulkGuide("");
    } catch (e) {
      console.error(e);
      alert("Error occurred during bulk guide dispatching.");
    } finally {
      setIsBulkProcessing(false);
    }
  };

  const executeBulkDelete = async () => {
    if (currentUserProfile?.role !== 'admin') {
      alert("Access Restricted: Only Super Admin accounts can delete bookings.");
      return;
    }
    if (!selectedIds.length) return;
    if (!confirm(`🚨 EXTREME CAUTION: Personally confirm permanent deletion of ${selectedIds.length} bookings? This is 100% irreversible.`)) return;

    setIsBulkProcessing(true);
    try {
      for (const id of selectedIds) {
        await deleteDoc(doc(db, 'bookings', id));
      }
      alert(`Successfully removed ${selectedIds.length} booking records completely.`);
      setSelectedIds([]);
    } catch (e) {
      console.error(e);
      alert("Bulk delete operations aborted due to missing permissions.");
    } finally {
      setIsBulkProcessing(false);
    }
  };

  // Excel Spreadsheet Download Parser
  const exportToExcelFormat = () => {
    const listToExport = filteredBookings;
    if (!listToExport.length) {
      alert("No matching bookings to export.");
      return;
    }

    const headers = [
      "ID", "Trip Date", "Pickup Time", "Customer Lead Name", "WhatsApp", "Email", 
      "Nationality", "Tour Title", "Selected Product Package", "Pax Size", "Total Value",
      "Source", "Dispatch Status", "Assigned Operator/Driver", "Internal Notes"
    ];

    const dataCSV = listToExport.map(b => {
      const c: any = b.customerData || {};
      const p = b.participants || { adults: 0, children: 0 };
      return [
        b.id, b.date, b.time || 'N/A', c.fullName || 'N/A', c.phone || 'N/A', c.email || 'N/A',
        c.nationality || c.country || 'N/A', b.tourTitle, b.packageName,
        `Adults: ${p.adults || 0} - Children: ${p.children || 0}`, b.totalAmount,
        b.bookingSource || 'Direct', b.status, b.assignedGuideName || '🚨 UNASSIGNED',
        (b.internalNotes || '').replace(/\r?\n|\r/g, ' ')
      ];
    });

    const finalCSVString = [
      headers.join(','),
      ...dataCSV.map(row => row.map(val => `"${String(val).replace(/"/g, '""')}"`).join(','))
    ].join('\n');

    const byteBlob = new Blob([finalCSVString], { type: 'text/csv;charset=utf-8;' });
    const dynamicURL = URL.createObjectURL(byteBlob);
    const trigger = document.createElement("a");
    trigger.setAttribute("href", dynamicURL);
    trigger.setAttribute("download", `spreadsheet_bookings_${format(new Date(), 'yyyy-MM-dd')}.csv`);
    document.body.appendChild(trigger);
    trigger.click();
    document.body.removeChild(trigger);
  };

  // Landscape optimized printable manifest generator
  const triggerLandscapePrintPdf = () => {
    const printer = window.open('', '_blank');
    if (!printer) return;

    const manifestTableRows = filteredBookings.map(b => {
      const c: any = b.customerData || {};
      const p = b.participants || { adults: 0, children: 0 };
      return `
      <tr style="border-bottom: 1px solid #e1e8ed; font-size: 11px;">
        <td style="padding: 6px 10px; font-family: monospace; font-weight: bold; color: #1e293b;">#${b.id.slice(-8)}</td>
        <td style="padding: 6px 10px;">${b.date} <br><small style="color:#64748b font-weight: bold;">${b.time || ''}</small></td>
        <td style="padding: 6px 10px; font-weight: bold; color: #0f172a;">${c.fullName || 'Guest'}<br><small style="color: #64748b; font-weight: normal;">+${c.phone || ''}</small></td>
        <td style="padding: 6px 10px;"><strong>${b.tourTitle}</strong><br><small style="color:#0ea5e9; font-weight: bold;">${b.packageName}</small></td>
        <td style="padding: 6px 10px; font-weight: bold; text-align: center;">${(p.adults || 0) + (p.children || 0)} PAX<br><span style="font-size: 9px; color:#64748b">${p.adults || 0}A, ${p.children || 0}C</span></td>
        <td style="padding: 6px 10px; text-align: right; font-family: monospace; font-weight: bold; color: #16a34a;">${formatPrice(b.totalAmount)}</td>
        <td style="padding: 6px 10px;">
          <span style="display:inline-block; padding: 2.5px 6px; border-radius: 4px; font-size: 8px; font-weight: 900; text-transform: uppercase;
            background-color: ${b.status === 'confirmed' ? '#dcfce7; color: #15803d' : b.status === 'completed' ? '#dbeafe; color: #1d4ed8' : b.status === 'cancelled' ? '#fee2e2; color: #b91c1c' : '#fef3c7; color: #b45309'}">
            ${b.status}
          </span>
        </td>
        <td style="padding: 6px 10px; font-weight: bold; font-size: 10px;">${b.assignedGuideName || '<span style="color:#e11d48; font-weight:900;">🚨 VACANT</span>'}</td>
        <td style="padding: 6px 10px; font-size: 10px; color:#475569;">${b.internalNotes || c.pickupAddress || ''}</td>
      </tr>
    `;
    }).join('');

    printer.document.write(`
      <html>
        <head>
          <title>OPERATIONS MANIFEST REPORT - ${format(new Date(), 'yyyy-MM-dd')}</title>
          <style>
            body { font-family: 'Inter', system-ui, -apple-system, sans-serif; color: #0f172a; margin: 25px; }
            table { width: 100%; border-collapse: collapse; margin-top: 20px; }
            th { background-color: #f8fafc; border-bottom: 2px solid #cbd5e1; padding: 10px; font-size: 10px; font-weight: 850; text-transform: uppercase; tracking: 0.05em; text-align: left; color:#475569; }
            .header { display: flex; justify-content: space-between; align-items: flex-start; border-bottom: 3.5px solid #0f172a; padding-bottom: 12px; }
            .header h1 { font-size: 20px; font-weight: 900; text-transform: uppercase; letter-spacing: -0.01em; margin: 0; }
            .telemetry-row { display: grid; grid-template-columns: repeat(4, 1fr); gap: 15px; margin-top: 15px; background-color: #f1f5f9; padding: 15px; border-radius: 8px; }
            .telemetry-card { display: flex; flex-direction: column; }
            .telemetry-card span { font-size: 9px; font-weight: 800; color: #64748b; text-transform: uppercase; }
            .telemetry-card strong { font-size: 17px; font-weight: 900; margin-top: 3px; }
            @media print {
              body { margin: 10px; }
              .ctrl-panel-btn { display: none; }
            }
          </style>
        </head>
        <body>
          <div class="header">
            <div>
              <h1>Operations Departure Manifest</h1>
              <p style="font-size: 11px; margin-top: 3px; font-weight: bold; color: #475569;">
                Printed on ${format(new Date(), 'dd MMMM yyyy HH:mm')} | Scoped Manifest Filters
              </p>
            </div>
            <button onclick="window.print()" class="ctrl-panel-btn" style="padding: 10px 18px; bg-color: #0ea5e9; background: #0ea5e9; color: white; border: none; font-weight: 900; border-radius: 6px; text-transform: uppercase; font-size: 10px; cursor: pointer;">
              🖨️ LANDSCAPE PRINT / EXPORT PDF
            </button>
          </div>

          <div class="telemetry-row">
            <div class="telemetry-card">
              <span>ACTIVE MANIFESTED TRIPS</span>
              <strong>${stats.total} Reservations</strong>
            </div>
            <div class="telemetry-card">
              <span>MANIFEST CAPACITY</span>
              <strong>${stats.pax} Passengers</strong>
            </div>
            <div class="telemetry-card">
              <span>AGGREGATE DISPATCH VALUE</span>
              <strong>${formatPrice(stats.revenue)}</strong>
            </div>
            <div class="telemetry-card">
              <span>DISPATCHING RATIO</span>
              <strong>${stats.assigned} Assigned / ${stats.unassigned} Vacant</strong>
            </div>
          </div>

          <table>
            <thead>
              <tr>
                <th style="width: 85px;">ID</th>
                <th style="width: 110px;">Scheduled Drop</th>
                <th style="width: 140px;">Passenger Lead</th>
                <th>Tour Manifest Component</th>
                <th style="width: 90px; text-align: center;">Seats</th>
                <th style="text-align: right; width: 110px;">Collect Amount</th>
                <th style="width: 90px;">Status</th>
                <th style="width: 130px;">Assigned Crew</th>
                <th style="width: 200px;">Internal Dispatch Logistics/Address</th>
              </tr>
            </thead>
            <tbody>
              ${manifestTableRows}
            </tbody>
          </table>
        </body>
      </html>
    `);
    printer.document.close();
  };

  // Chronological Daily Dispatch View States
  const [targetDailyDate, setTargetDailyDate] = useState<string>(format(new Date(), 'yyyy-MM-dd'));

  const targetDailyBookings = useMemo(() => {
    return bookings
      .filter(b => {
        if (currentUserProfile?.role === 'supplier') {
          return b.supplierId === currentUserProfile.uid;
        }
        return true;
      })
      .filter(b => b.date === targetDailyDate)
      .sort((a, b) => (a.time || '').localeCompare(b.time || ''));
  }, [bookings, targetDailyDate, currentUserProfile]);

  const dailyScheduleStats = useMemo(() => {
    const active = targetDailyBookings;
    const total = active.length;
    const uncompletedActive = active.filter(b => b.status !== 'cancelled' && b.status !== 'completed').length;
    const assigned = active.filter(b => b.status !== 'cancelled' && b.assignedGuideId).length;
    
    const passengerSum = active
      .filter(b => b.status !== 'cancelled')
      .reduce((sum, b) => sum + ((b.participants?.adults || 0) + (b.participants?.children || 0)), 0);

    return {
      total,
      pax: passengerSum,
      assigned,
      unassigned: Math.max(0, uncompletedActive - active.filter(b => b.status !== 'cancelled' && b.status !== 'completed' && b.assignedGuideId).length),
      cancelled: active.filter(b => b.status === 'cancelled').length
    };
  }, [targetDailyBookings]);

  // Share Brief Dispatch sheet formatted text on Clipboard for driver groups WhatsApping
  const handleCopyWhatsappBriefing = () => {
    if (!targetDailyBookings.length) {
      alert("No operations scheduled on this date to brief.");
      return;
    }
    let briefingText = `*🚨 DISPATCH DIRECTIVE SHEET - ${format(parseISO(targetDailyDate), 'EEEE, d MMMM yyyy').toUpperCase()}*\n`;
    briefingText += `Capacity Load: ${dailyScheduleStats.pax} Passengers | Jobs: ${dailyScheduleStats.total} Tours\n`;
    briefingText += `========================================\n\n`;

    targetDailyBookings.forEach((b, index) => {
      if (b.status === 'cancelled') return;
      const c: any = b.customerData || {};
      const p = b.participants || { adults: 0, children: 0 };
      briefingText += `${index + 1}. *[${b.time || 'Pending Departure Time'}]* - Ref: #${b.id.slice(-8)}\n`;
      briefingText += `   *Activity:* ${b.tourTitle}\n`;
      briefingText += `   *Pkg:* ${b.packageName}\n`;
      briefingText += `   *Customer:* ${c.fullName || 'Guest'} (Seats: ${p.adults || 0}A, ${p.children || 0}C)\n`;
      briefingText += `   *WhatsApp:* +${c.phone || ''}\n`;
      briefingText += `   *Pickup Address:* ${c.pickupAddress || 'No Address Provided'}\n`;
      briefingText += `   *Dispatch Crew:* ${b.assignedGuideName ? `✅ ${b.assignedGuideName} (+${b.assignedGuideWhatsapp})` : '🚨 UNASSIGNED - NEEDS ACTION'}\n`;
      briefingText += `   *Status:* ${b.status.toUpperCase()} | *Collect Value:* ${formatPrice(b.totalAmount)} (${b.paymentStatus === 'paid' ? 'PAID ✅' : 'COLLECT CASH 💵'})\n`;
      if (b.internalNotes) briefingText += `   *Logistics Note:* "${b.internalNotes}"\n`;
      briefingText += `\n`;
    });

    navigator.clipboard.writeText(briefingText);
    alert("📋 WhatsApp Courier Format Sheet copied to clipboard! Paste directly to driver or logistics channels.");
  };

  // Calendar Engine Grid Calculations
  const calendarMonthStart = startOfMonth(new Date(selectedYear + "-" + selectedMonth + "-15"));
  const calendarMonthEnd = endOfMonth(calendarMonthStart);
  const calendarWeekStart = startOfWeek(calendarMonthStart);
  const calendarWeekEnd = endOfWeek(calendarMonthEnd);

  const calendarDays = useMemo(() => {
    try {
      return eachDayOfInterval({
        start: calendarWeekStart,
        end: calendarWeekEnd,
      });
    } catch (e) {
      return [];
    }
  }, [calendarWeekStart, calendarWeekEnd]);

  const handleNextMonth = () => {
    const nextDate = addMonths(calendarMonthStart, 1);
    setSelectedYear(nextDate.getFullYear().toString());
    setSelectedMonth((nextDate.getMonth() + 1).toString().padStart(2, '0'));
  };

  const handlePrevMonth = () => {
    const prevDate = subMonths(calendarMonthStart, 1);
    setSelectedYear(prevDate.getFullYear().toString());
    setSelectedMonth((prevDate.getMonth() + 1).toString().padStart(2, '0'));
  };

  const goToToday = () => {
    const today = new Date();
    setSelectedYear(today.getFullYear().toString());
    setSelectedMonth((today.getMonth() + 1).toString().padStart(2, '0'));
    setSelectedDay(today.getDate().toString().padStart(2, '0'));
  };

  const getBookingsForDay = (day: Date) => {
    const dayStr = format(day, "yyyy-MM-dd");
    return bookings
      .filter(b => {
        if (currentUserProfile?.role === "supplier") {
          return b.supplierId === currentUserProfile.uid;
        }
        return true;
      })
      .filter(b => b.date === dayStr);
  };

  return (
    <div className="space-y-5 text-slate-800 font-sans">
      
      {/* Filter & Controls Surface */}
      <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-2xs space-y-4">
        
        {/* Header & View Switcher */}
        <div className="flex flex-col xl:flex-row xl:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2.5">
              <h2 className="text-lg font-semibold text-slate-900 tracking-tight">
                Bookings & Dispatch
              </h2>
              <span className="px-2 py-0.5 rounded-md bg-slate-100 text-slate-600 text-xs font-medium tabular-nums">
                {bookings.length}
              </span>
            </div>
            <p className="text-xs text-slate-500 mt-0.5">Manage guest manifests, assign drivers and guides, and track departures across channels.</p>
          </div>
          
          <div className="inline-flex items-center gap-0.5 bg-slate-100 p-0.5 rounded-lg border border-slate-200/80 self-start xl:self-auto">
            <button
              type="button"
              onClick={() => { setViewMode('list'); setQuickShortcut('all'); }}
              className={cn(
                "px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer",
                viewMode === 'list' ? "bg-white text-slate-900 shadow-2xs font-semibold" : "text-slate-500 hover:text-slate-900"
              )}
            >
              <Icons.List className="h-3.5 w-3.5" /> List
            </button>
            <button
              type="button"
              onClick={() => { setViewMode('daily'); }}
              className={cn(
                "px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer",
                viewMode === 'daily' ? "bg-white text-slate-900 shadow-2xs font-semibold" : "text-slate-500 hover:text-slate-900"
              )}
            >
              <Icons.Clock4 className="h-3.5 w-3.5" /> Daily dispatch
            </button>
            <button
              type="button"
              onClick={() => { setViewMode('calendar'); }}
              className={cn(
                "px-3 py-1.5 rounded-md text-xs font-medium flex items-center gap-1.5 transition-all cursor-pointer",
                viewMode === 'calendar' ? "bg-white text-slate-900 shadow-2xs font-semibold" : "text-slate-500 hover:text-slate-900"
              )}
            >
              <Icons.CalendarDays className="h-3.5 w-3.5" /> Calendar
            </button>
          </div>
        </div>

        {/* Search & Primary Actions */}
        <div className="flex flex-col md:flex-row md:items-center gap-2.5">
          <div className="relative flex-1">
            <Icons.Search className="absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-slate-400" />
            <input
              type="text"
              placeholder="Search by guest name, booking ID, phone, email, or guide..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full h-9 pl-10 pr-9 bg-white border border-slate-200 rounded-lg text-xs text-slate-900 placeholder:text-slate-400 focus:border-slate-900 focus:ring-2 focus:ring-slate-900/10 outline-none transition-all"
            />
            {searchQuery && (
              <button type="button" onClick={() => setSearchQuery('')} aria-label="Clear search" className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 hover:bg-slate-100 rounded-md cursor-pointer">
                <Icons.X className="h-3.5 w-3.5 text-slate-400" />
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={exportToExcelFormat}
              className="h-9 px-3.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-medium text-xs rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Icons.Download className="h-3.5 w-3.5 text-slate-500" /> Export CSV
            </button>
            <button
              type="button"
              onClick={triggerLandscapePrintPdf}
              className="h-9 px-3.5 bg-white hover:bg-slate-50 text-slate-700 border border-slate-200 font-medium text-xs rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Icons.Printer className="h-3.5 w-3.5 text-slate-500" /> Print manifest
            </button>
            <button
              type="button"
              onClick={() => setIsCreateBookingOpen(true)}
              className="h-9 px-4 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Icons.Plus className="h-3.5 w-3.5" /> New booking
            </button>
          </div>
        </div>

        {/* Date & Status Filters */}
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-3 border-t border-slate-100">
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-500">Date field</label>
            <select
              value={dateFilterType}
              onChange={e => setDateFilterType(e.target.value as any)}
              className="w-full h-9 bg-white border border-slate-200 rounded-lg px-2.5 text-xs font-medium text-slate-700 focus:border-slate-900 outline-none"
            >
              <option value="tour">Departure date</option>
              <option value="booked">Booking date</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-500">Year</label>
            <select
              value={selectedYear}
              onChange={e => { setSelectedYear(e.target.value); setQuickShortcut('all'); }}
              className="w-full h-9 bg-white border border-slate-200 rounded-lg px-2.5 text-xs font-medium text-slate-700 focus:border-slate-900 outline-none"
            >
              <option value="all">All years</option>
              {yearOptions.map(y => <option key={y} value={y}>{y}</option>)}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-500">Month</label>
            <select
              value={selectedMonth}
              onChange={e => { setSelectedMonth(e.target.value); setQuickShortcut('all'); }}
              className="w-full h-9 bg-white border border-slate-200 rounded-lg px-2.5 text-xs font-medium text-slate-700 focus:border-slate-900 outline-none"
            >
              <option value="all">All months</option>
              {['01','02','03','04','05','06','07','08','09','10','11','12'].map(m => (
                <option key={m} value={m}>{format(new Date(`2026-${m}-15`), 'MMMM')}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-500">Day</label>
            <select
              value={selectedDay}
              onChange={e => { setSelectedDay(e.target.value); setQuickShortcut('all'); }}
              className="w-full h-9 bg-white border border-slate-200 rounded-lg px-2.5 text-xs font-medium text-slate-700 focus:border-slate-900 outline-none"
            >
              <option value="all">All days</option>
              {Array.from({ length: 31 }).map((_, i) => {
                const dayVal = (i + 1).toString().padStart(2, '0');
                return <option key={dayVal} value={dayVal}>Day {i + 1}</option>;
              })}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-500">Quick range</label>
            <select
              value={quickShortcut}
              onChange={e => { setQuickShortcut(e.target.value); if (e.target.value !== 'all') { setCustomRange({ start: '', end: '' }); setSelectedDay('all'); } }}
              className="w-full h-9 bg-white border border-slate-200 rounded-lg px-2.5 text-xs font-medium text-slate-700 focus:border-slate-900 outline-none"
            >
              <option value="all">Custom filter</option>
              <option value="today">Today</option>
              <option value="tomorrow">Tomorrow</option>
              <option value="this_month">Current month</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-500">Status</label>
            <select
              value={filterStatus}
              onChange={e => setFilterStatus(e.target.value)}
              className="w-full h-9 bg-white border border-slate-200 rounded-lg px-2.5 text-xs font-medium text-slate-700 focus:border-slate-900 outline-none"
            >
              <option value="all">All statuses</option>
              <option value="pending">Pending</option>
              <option value="confirmed">Confirmed</option>
              <option value="completed">Completed</option>
              <option value="cancelled">Cancelled</option>
            </select>
          </div>
        </div>

        {/* Secondary Filters */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-2.5 pt-2.5 border-t border-slate-100">
          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-500">Tour</label>
            <select
              value={filterTourId}
              onChange={e => setFilterTourId(e.target.value)}
              className="w-full h-9 bg-white border border-slate-200 rounded-lg px-2.5 text-xs font-medium text-slate-700 focus:border-slate-900 outline-none"
            >
              <option value="all">All tours</option>
              {tourOptions.map(t => (
                <option key={t.id} value={t.id}>{t.title}</option>
              ))}
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-500">Guide assignment</label>
            <select
              value={filterGuideState}
              onChange={e => setFilterGuideState(e.target.value)}
              className="w-full h-9 bg-white border border-slate-200 rounded-lg px-2.5 text-xs font-medium text-slate-700 focus:border-slate-900 outline-none"
            >
              <option value="all">All assignments</option>
              <option value="assigned">Assigned</option>
              <option value="unassigned">Unassigned</option>
            </select>
          </div>

          <div className="space-y-1">
            <label className="text-[11px] font-medium text-slate-500">Channel</label>
            <select
              value={filterSource}
              onChange={e => setFilterSource(e.target.value)}
              className="w-full h-9 bg-white border border-slate-200 rounded-lg px-2.5 text-xs font-medium text-slate-700 focus:border-slate-900 outline-none"
            >
              <option value="all">All channels</option>
              <option value="Direct">Direct website</option>
              <option value="Klook">Klook</option>
              <option value="Viator">Viator</option>
              <option value="GetYourGuide">GetYourGuide</option>
              <option value="Manual">Manual entry</option>
              <option value="Agent">Partner agents</option>
            </select>
          </div>

          <div className="grid grid-cols-2 gap-2">
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-slate-500">From</label>
              <input
                type="date"
                value={customRange.start}
                onChange={e => { setCustomRange(p => ({ ...p, start: e.target.value })); setQuickShortcut('all'); }}
                className="w-full h-9 bg-white border border-slate-200 rounded-lg px-2.5 text-xs font-medium text-slate-700 focus:border-slate-900 outline-none"
              />
            </div>
            <div className="space-y-1">
              <label className="text-[11px] font-medium text-slate-500">To</label>
              <input
                type="date"
                value={customRange.end}
                onChange={e => { setCustomRange(p => ({ ...p, end: e.target.value })); setQuickShortcut('all'); }}
                className="w-full h-9 bg-white border border-slate-200 rounded-lg px-2.5 text-xs font-medium text-slate-700 focus:border-slate-900 outline-none"
              />
            </div>
          </div>
        </div>
      </div>

      {/* Unified Enterprise Metrics Strip */}
      <div className="bg-white border border-slate-200/80 rounded-xl shadow-2xs grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200/80">
        <div className="px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Bookings</p>
          <p className="text-2xl font-semibold text-slate-900 tracking-tight tabular-nums mt-1">{stats.total}</p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Total guests</p>
          <p className="text-2xl font-semibold text-slate-900 tracking-tight tabular-nums mt-1">
            {stats.pax} <span className="text-xs font-normal text-slate-400">pax</span>
          </p>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Unassigned</p>
          <div className="flex items-center gap-2 mt-1">
            <p className="text-2xl font-semibold text-slate-900 tracking-tight tabular-nums">{stats.unassigned}</p>
            {stats.unassigned > 0 && (
              <span className="px-1.5 py-0.5 rounded bg-amber-50 text-amber-700 text-[11px] font-medium">Needs guide</span>
            )}
          </div>
        </div>
        <div className="px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Confirmed revenue</p>
          <p className="text-2xl font-semibold text-slate-900 tracking-tight font-mono tabular-nums mt-1">{formatPrice(stats.revenue)}</p>
        </div>
      </div>

      {/* Multi-Select Bulk Actions Bar */}
      {selectedIds.length > 0 && (
        <div className="bg-slate-900 text-white rounded-xl px-4 py-3 flex flex-col md:flex-row md:items-center justify-between gap-3 shadow-lg border border-slate-800 sticky bottom-4 z-40">
          <div className="flex items-center gap-3">
            <span className="h-6 min-w-6 px-2 rounded-md bg-white/15 text-white font-semibold text-xs flex items-center justify-center tabular-nums">
              {selectedIds.length}
            </span>
            <p className="text-xs font-medium text-slate-200">
              {selectedIds.length} booking{selectedIds.length === 1 ? '' : 's'} selected
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => executeBulkStatusChange('confirmed')}
              className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-500 text-xs font-medium rounded-lg transition-colors cursor-pointer"
              disabled={isBulkProcessing}
            >
              Confirm
            </button>
            <button
              type="button"
              onClick={() => executeBulkStatusChange('completed')}
              className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 border border-slate-700 text-xs font-medium rounded-lg transition-colors cursor-pointer"
              disabled={isBulkProcessing}
            >
              Mark completed
            </button>
            <button
              type="button"
              onClick={() => executeBulkStatusChange('cancelled')}
              className="px-3 py-1.5 bg-slate-800 hover:bg-rose-900/60 border border-slate-700 text-rose-200 text-xs font-medium rounded-lg transition-colors cursor-pointer"
              disabled={isBulkProcessing}
            >
              Cancel
            </button>

            {currentUserProfile?.role === 'admin' && (
              <button
                type="button"
                onClick={executeBulkDelete}
                className="px-3 py-1.5 bg-rose-600/20 hover:bg-rose-600 text-rose-200 hover:text-white border border-rose-500/30 text-xs font-medium rounded-lg transition-colors cursor-pointer"
                disabled={isBulkProcessing}
              >
                Delete
              </button>
            )}

            <div className="h-5 w-px bg-slate-700 hidden md:block mx-1" />

            <div className="flex items-center gap-1.5">
              <select
                value={bulkGuide}
                onChange={e => setBulkGuide(e.target.value)}
                className="bg-slate-800 border border-slate-700 text-white text-xs rounded-lg px-2.5 py-1.5 focus:outline-none"
              >
                <option value="">Assign guide...</option>
                {guides.map(g => (
                  <option key={g.id} value={g.id}>{g.name}</option>
                ))}
              </select>
              <button
                type="button"
                onClick={executeBulkGuideAssign}
                className="px-3 py-1.5 bg-white text-slate-900 hover:bg-slate-100 rounded-lg text-xs font-semibold transition-colors disabled:opacity-40 cursor-pointer"
                disabled={!bulkGuide || isBulkProcessing}
              >
                Apply
              </button>
            </div>
          </div>
        </div>
      )}

      {/* 1. LIST VIEW */}
      {viewMode === 'list' && (
        <div className="bg-white border border-slate-200/80 rounded-xl overflow-hidden shadow-2xs">
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs bg-white min-w-[1220px]">
              <thead>
                <tr className="bg-slate-50/70 border-b border-slate-200/80 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <th className="py-3 pl-4 pr-2 text-center w-[44px]">
                    <input
                      type="checkbox"
                      checked={paginatedList.length > 0 && paginatedList.every(b => selectedIds.includes(b.id))}
                      onChange={handleToggleSelectAll}
                      aria-label="Select all bookings on page"
                      className="rounded border-slate-300 text-slate-900 focus:ring-slate-900 cursor-pointer h-3.5 w-3.5"
                    />
                  </th>
                  <th className="px-3 py-3 w-[135px]">Booking</th>
                  <th className="px-3 py-3 w-[190px]">Guest</th>
                  <th className="px-3 py-3">Tour & Package</th>
                  <th className="px-3 py-3 text-center w-[95px]">Guests</th>
                  <th className="px-3 py-3 text-right w-[115px]">Amount</th>
                  <th className="px-3 py-3 w-[100px]">Channel</th>
                  <th className="px-3 py-3 min-w-[142px] w-[142px]">Status</th>
                  <th className="px-3 py-3 min-w-[185px] w-[185px]">Guide</th>
                  <th className="px-3 py-3 text-right w-[88px] pr-4">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {paginatedList.map((booking) => {
                  const totalPassengers = (booking.participants?.adults || 0) + (booking.participants?.children || 0);
                  const isRowSelected = selectedIds.includes(booking.id);
                  const isRowSaving = savingRowId === booking.id;

                  return (
                    <tr 
                      key={booking.id} 
                      className={cn(
                        "hover:bg-slate-50/80 transition-colors group cursor-pointer text-xs",
                        isRowSelected && "bg-slate-50"
                      )}
                      onClick={() => {
                        setGlobalSelectedBooking(booking);
                        setOriginalBooking(booking);
                        setIsBookingDetailOpen(true);
                      }}
                    >
                      <td className="py-3.5 pl-4 pr-2 text-center" onClick={e => e.stopPropagation()}>
                        <input
                          type="checkbox"
                          checked={isRowSelected}
                          onChange={(e) => handleSelectRow(booking.id, e)}
                          aria-label={`Select booking ${booking.id}`}
                          className="rounded border-slate-300 text-slate-900 focus:ring-slate-900 cursor-pointer h-3.5 w-3.5"
                        />
                      </td>

                      <td className="px-3 py-3.5">
                        <div className="flex flex-col gap-0.5">
                          <span className="font-mono text-[11px] font-semibold text-slate-900 select-all">
                            #{booking.id.slice(-8).toUpperCase()}
                          </span>
                          <span className="text-xs text-slate-600 tabular-nums">
                            {booking.date}
                          </span>
                          {booking.time && (
                            <span className="text-[11px] text-slate-400 flex items-center gap-1 tabular-nums">
                              <Icons.Clock className="h-3 w-3" /> {booking.time}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-3 py-3.5">
                        <div className="flex flex-col min-w-0">
                          <span className="font-semibold text-slate-900 truncate select-all">
                            {booking.customerData?.fullName || 'Guest'}
                          </span>
                          <span className="text-[11px] text-slate-500 truncate select-all">
                            {booking.customerData?.email || '—'}
                          </span>
                          {booking.customerData?.phone && (
                            <span className="text-[11px] text-slate-400 tabular-nums select-all">
                              {booking.customerData.phone.startsWith('+') ? booking.customerData.phone : `+${booking.customerData.phone}`}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="px-3 py-3.5">
                        <div className="max-w-[260px]">
                          <span className="font-medium text-slate-900 block truncate">
                            {booking.tourTitle}
                          </span>
                          <span className="text-[11px] text-slate-500 block truncate mt-0.5">
                            {booking.packageName}
                          </span>
                        </div>
                      </td>

                      <td className="px-3 py-3.5 text-center">
                        <div className="inline-flex flex-col items-center bg-slate-50 border border-slate-200/70 px-2.5 py-1 rounded-md tabular-nums">
                          <span className="font-semibold text-slate-900 text-xs">
                            {totalPassengers} pax
                          </span>
                          <span className="text-[10px] text-slate-500 whitespace-nowrap">
                            {booking.participants?.adults || 0}A · {booking.participants?.children || 0}C
                          </span>
                        </div>
                      </td>

                      <td className="px-3 py-3.5 text-right whitespace-nowrap">
                        <div className="font-mono font-semibold text-slate-900 tabular-nums">
                          {formatPrice(booking.totalAmount)}
                        </div>
                        <span className="text-[11px] text-slate-500 block capitalize">
                          {(booking.paymentMethod || 'manual').replace(/_/g, ' ')}
                        </span>
                      </td>

                      <td className="px-3 py-3.5">
                        <span className="inline-flex items-center px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-700 border border-slate-200/60">
                          {booking.bookingSource || 'Direct'}
                        </span>
                      </td>

                      <td className="px-3 py-3.5" onClick={e => e.stopPropagation()}>
                        {isRowSaving ? (
                          <div className="flex items-center gap-1.5 text-slate-500 text-xs">
                            <Icons.Loader2 className="animate-spin h-3.5 w-3.5" /> Saving...
                          </div>
                        ) : (
                          <select
                            value={booking.status}
                            onChange={e => handleQuickStatusUpdate(booking, e.target.value)}
                            className={cn(
                              "min-w-[122px] w-full h-8 rounded-lg px-2 text-xs font-medium border outline-none cursor-pointer transition-colors",
                              booking.status === 'confirmed' ? "bg-emerald-50 text-emerald-700 border-emerald-200" :
                              booking.status === 'completed' ? "bg-blue-50 text-blue-700 border-blue-200" :
                              booking.status === 'cancelled' ? "bg-rose-50 text-rose-700 border-rose-200" :
                              "bg-amber-50 text-amber-700 border-amber-200"
                            )}
                          >
                            <option value="pending">Pending</option>
                            <option value="confirmed">Confirmed</option>
                            <option value="completed">Completed</option>
                            <option value="cancelled">Cancelled</option>
                          </select>
                        )}
                      </td>

                      <td className="px-3 py-3.5" onClick={e => e.stopPropagation()}>
                        {booking.status === 'cancelled' ? (
                          <span className="text-[11px] font-medium text-slate-400 block">
                            Cancelled
                          </span>
                        ) : isRowSaving ? (
                          <span className="text-xs text-slate-400">Updating...</span>
                        ) : (
                          <select
                            value={booking.assignedGuideId || ''}
                            onChange={e => handleQuickAssignGuide(booking, e.target.value)}
                            className={cn(
                              "w-full h-8 rounded-lg px-2.5 text-xs font-medium border outline-none cursor-pointer transition-colors",
                              booking.assignedGuideId
                                ? "bg-white text-slate-800 border-slate-200 hover:border-slate-300"
                                : "bg-amber-50/60 text-amber-800 border-amber-200"
                            )}
                          >
                            <option value="">Unassigned</option>
                            {guides.map(g => (
                              <option key={g.id} value={g.id}>
                                {g.name}
                              </option>
                            ))}
                          </select>
                        )}
                      </td>

                      <td className="px-3 py-3.5 pr-4 text-right" onClick={e => e.stopPropagation()}>
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => {
                              setGlobalSelectedBooking(booking);
                              setOriginalBooking(booking);
                              setIsBookingDetailOpen(true);
                            }}
                            aria-label="View booking details"
                            className="p-1.5 hover:bg-slate-100 text-slate-500 hover:text-slate-900 rounded-md transition-colors cursor-pointer"
                            title="View Details"
                          >
                            <Icons.ArrowUpRight className="h-4 w-4" />
                          </button>
                          
                          {currentUserProfile?.role === 'admin' && (
                            <button
                              type="button"
                              onClick={() => handleDeleteBooking(booking.id)}
                              aria-label="Delete booking"
                              className="p-1.5 hover:bg-rose-50 text-slate-400 hover:text-rose-600 rounded-md transition-colors cursor-pointer"
                              title="Delete Booking"
                            >
                              <Icons.Trash2 className="h-4 w-4" />
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}

                {filteredBookings.length === 0 && (
                  <tr>
                    <td colSpan={10} className="p-14 text-center">
                      <p className="text-sm font-semibold text-slate-900">No bookings match your filters</p>
                      <p className="text-xs text-slate-500 mt-1">Adjust the date range, channel, or status filters above.</p>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination Footer */}
          {filteredBookings.length > 0 && (
            <div className="flex flex-col sm:flex-row items-center justify-between gap-3 px-4 py-3 border-t border-slate-100 text-xs bg-slate-50/40">
              <div className="flex items-center gap-3">
                <span className="text-slate-500">Rows per page</span>
                <select
                  value={pageSize}
                  onChange={e => setPageSize(Number(e.target.value))}
                  className="bg-white border border-slate-200 rounded-md px-2 py-1 text-xs font-medium text-slate-700 outline-none"
                >
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                  <option value={250}>250</option>
                  <option value={500}>500</option>
                </select>
                <span className="text-slate-500 tabular-nums whitespace-nowrap">
                  {Math.min(filteredBookings.length, (currentPage - 1) * pageSize + 1)}–{Math.min(filteredBookings.length, currentPage * pageSize)} of {filteredBookings.length}
                </span>
              </div>

              <div className="flex items-center gap-1.5 font-medium text-slate-600">
                <button
                  type="button"
                  onClick={() => setCurrentPage(1)}
                  disabled={currentPage === 1}
                  className="px-2.5 py-1 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  First
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPage(p => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="px-2.5 py-1 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  Previous
                </button>
                <span className="px-2.5 py-1 text-slate-700 tabular-nums">
                  {currentPage} / {totalPages}
                </span>
                <button
                  type="button"
                  onClick={() => setCurrentPage(p => Math.min(totalPages, p + 1))}
                  disabled={currentPage === totalPages}
                  className="px-2.5 py-1 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  Next
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentPage(totalPages)}
                  disabled={currentPage === totalPages}
                  className="px-2.5 py-1 bg-white border border-slate-200 rounded-md hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                >
                  Last
                </button>
              </div>
            </div>
          )}
        </div>
      )}

      {/* 2. DAILY DISPATCH VIEW */}
      {viewMode === 'daily' && (
        <div className="space-y-4">
          <div className="bg-white border border-slate-200/80 rounded-xl px-5 py-4 shadow-2xs flex flex-col sm:flex-row items-center justify-between gap-4">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setTargetDailyDate(format(addDays(parseISO(targetDailyDate), -1), 'yyyy-MM-dd'))}
                aria-label="Previous day"
                className="p-2 hover:bg-slate-50 border border-slate-200 rounded-lg text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
              >
                <Icons.ChevronLeft className="h-4 w-4" />
              </button>
              <h3 className="text-sm font-semibold text-slate-900 min-w-[200px] text-center">
                {format(parseISO(targetDailyDate), 'EEEE, d MMMM yyyy')}
              </h3>
              <button
                type="button"
                onClick={() => setTargetDailyDate(format(addDays(parseISO(targetDailyDate), 1), 'yyyy-MM-dd'))}
                aria-label="Next day"
                className="p-2 hover:bg-slate-50 border border-slate-200 rounded-lg text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
              >
                <Icons.ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <input
                type="date"
                value={targetDailyDate}
                onChange={e => setTargetDailyDate(e.target.value)}
                className="h-9 bg-white border border-slate-200 rounded-lg px-3 text-xs font-medium text-slate-700 outline-none"
              />
              <button
                type="button"
                onClick={() => setTargetDailyDate(format(new Date(), 'yyyy-MM-dd'))}
                className="h-9 px-3.5 bg-white hover:bg-slate-50 border border-slate-200 font-medium text-xs rounded-lg transition-colors text-slate-700 cursor-pointer"
              >
                Today
              </button>
              <button
                type="button"
                onClick={handleCopyWhatsappBriefing}
                className="h-9 px-3.5 bg-slate-900 hover:bg-slate-800 text-white font-semibold text-xs rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <Icons.Copy className="h-3.5 w-3.5" /> Copy dispatch sheet
              </button>
            </div>
          </div>

          <div className="bg-white border border-slate-200/80 rounded-xl shadow-2xs grid grid-cols-2 md:grid-cols-4 divide-y md:divide-y-0 md:divide-x divide-slate-200/80">
            <div className="px-4 py-3.5">
              <p className="text-xs font-medium text-slate-500">Departures</p>
              <p className="text-xl font-semibold text-slate-900 tabular-nums mt-0.5">{dailyScheduleStats.total}</p>
            </div>
            <div className="px-4 py-3.5">
              <p className="text-xs font-medium text-slate-500">Total guests</p>
              <p className="text-xl font-semibold text-slate-900 tabular-nums mt-0.5">{dailyScheduleStats.pax}</p>
            </div>
            <div className="px-4 py-3.5">
              <p className="text-xs font-medium text-slate-500">Assigned guides</p>
              <p className="text-xl font-semibold text-emerald-700 tabular-nums mt-0.5">{dailyScheduleStats.assigned}</p>
            </div>
            <div className="px-4 py-3.5">
              <p className="text-xs font-medium text-slate-500">Unassigned</p>
              <p className="text-xl font-semibold text-amber-700 tabular-nums mt-0.5">{dailyScheduleStats.unassigned}</p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
            {targetDailyBookings.map((b) => {
              const paxCount = (b.participants?.adults || 0) + (b.participants?.children || 0);
              const isUrgentUnassigned = b.status !== 'cancelled' && !b.assignedGuideId;

              return (
                <div
                  key={b.id}
                  onClick={() => {
                    setGlobalSelectedBooking(b);
                    setOriginalBooking(b);
                    setIsBookingDetailOpen(true);
                  }}
                  className={cn(
                    "bg-white rounded-xl border p-4 hover:border-slate-300 transition-colors cursor-pointer flex flex-col justify-between space-y-3 shadow-2xs",
                    b.status === 'cancelled' ? "border-slate-200 opacity-60" :
                    isUrgentUnassigned ? "border-amber-300" :
                    "border-slate-200/80"
                  )}
                >
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-1.5 text-xs text-slate-600">
                        <Icons.Clock className="h-3.5 w-3.5 text-slate-400" />
                        <span className="font-semibold text-slate-900 tabular-nums">{b.time || "Time TBD"}</span>
                      </div>
                      <span className={cn(
                        "inline-block px-2 py-0.5 rounded-md text-[11px] font-medium border capitalize",
                        b.status === 'confirmed' ? "bg-emerald-50 text-emerald-700 border-emerald-200/60" :
                        b.status === 'completed' ? "bg-blue-50 text-blue-700 border-blue-200/60" :
                        b.status === 'cancelled' ? "bg-rose-50 text-rose-700 border-rose-200/60" :
                        "bg-amber-50 text-amber-700 border-amber-200/60"
                      )}>
                        {b.status}
                      </span>
                    </div>

                    <div>
                      <span className="font-mono text-[11px] text-slate-400">#{b.id.slice(-8).toUpperCase()}</span>
                      <h4 className="font-semibold text-sm text-slate-900 line-clamp-2 mt-0.5">
                        {b.tourTitle}
                      </h4>
                      <p className="text-xs text-slate-500 mt-0.5">
                        {b.packageName}
                      </p>
                    </div>

                    <div className="bg-slate-50/70 p-3 rounded-lg border border-slate-100 text-xs space-y-1.5">
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Lead guest</span>
                        <span className="font-medium text-slate-900 text-right truncate">{b.customerData?.fullName || '—'}</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Party size</span>
                        <span className="font-semibold text-slate-900 tabular-nums">{paxCount} pax ({b.participants?.adults || 0}A, {b.participants?.children || 0}C)</span>
                      </div>
                      <div className="flex justify-between gap-2">
                        <span className="text-slate-500">Phone</span>
                        <span className="font-mono text-slate-700 select-all truncate">{b.customerData?.phone ? `+${b.customerData.phone.replace(/^\+/, '')}` : '—'}</span>
                      </div>
                    </div>

                    {b.customerData?.pickupAddress && (
                      <div className="text-xs text-slate-600 flex items-start gap-1.5">
                        <Icons.MapPin className="h-3.5 w-3.5 text-slate-400 shrink-0 mt-0.5" />
                        <span className="line-clamp-2">{b.customerData.pickupAddress}</span>
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t border-slate-100" onClick={e => e.stopPropagation()}>
                    {b.status === 'cancelled' ? (
                      <div className="bg-slate-50 text-slate-500 text-xs font-medium py-1.5 rounded-lg text-center">
                        Departure cancelled
                      </div>
                    ) : (
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between">
                          <label className="text-[11px] font-medium text-slate-500">Assigned guide</label>
                          {b.assignedGuideId ? (
                            <span className="text-[11px] font-medium text-emerald-700">Dispatched</span>
                          ) : (
                            <span className="text-[11px] font-medium text-amber-700">Unassigned</span>
                          )}
                        </div>
                        <select
                          value={b.assignedGuideId || ''}
                          onChange={e => handleQuickAssignGuide(b, e.target.value)}
                          className={cn(
                            "w-full h-9 rounded-lg px-2.5 text-xs font-medium border outline-none cursor-pointer",
                            b.assignedGuideId ? "bg-white text-slate-800 border-slate-200" : "bg-amber-50/60 text-amber-800 border-amber-200"
                          )}
                        >
                          <option value="">Assign guide or driver...</option>
                          {guides.map(g => (
                            <option key={g.id} value={g.id}>{g.name}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                </div>
              );
            })}

            {targetDailyBookings.length === 0 && (
              <div className="col-span-full py-16 text-center bg-white border border-slate-200/80 rounded-xl">
                <Icons.Calendar className="h-7 w-7 text-slate-300 mx-auto mb-2" />
                <p className="text-sm font-medium text-slate-700">No departures scheduled for this date</p>
                <p className="text-xs text-slate-500 mt-0.5">Select another date or create a new reservation.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* 3. MONTHLY CALENDAR VIEW */}
      {viewMode === 'calendar' && (
        <div className="bg-white border border-slate-200/80 rounded-xl p-5 shadow-2xs">
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 mb-4">
            <div className="flex items-center gap-2">
              <button 
                type="button"
                onClick={handlePrevMonth} 
                aria-label="Previous month"
                className="p-2 hover:bg-slate-50 border border-slate-200 rounded-lg text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
              >
                <Icons.ChevronLeft className="h-4 w-4" />
              </button>
              <h3 className="text-base font-semibold text-slate-900 min-w-[170px] text-center">
                {format(calendarMonthStart, 'MMMM yyyy')}
              </h3>
              <button 
                type="button"
                onClick={handleNextMonth} 
                aria-label="Next month"
                className="p-2 hover:bg-slate-50 border border-slate-200 rounded-lg text-slate-600 hover:text-slate-900 transition-colors cursor-pointer"
              >
                <Icons.ChevronRight className="h-4 w-4" />
              </button>
            </div>

            <button
              type="button"
              onClick={goToToday}
              className="h-9 px-3.5 bg-white hover:bg-slate-50 border border-slate-200 text-slate-700 font-medium text-xs rounded-lg transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <Icons.Calendar className="h-3.5 w-3.5 text-slate-500" /> Today
            </button>
          </div>

          <div className="grid grid-cols-7 gap-px rounded-xl overflow-hidden bg-slate-200/80 border border-slate-200/80">
            {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
              <div key={day} className="bg-slate-50 py-2.5 text-center">
                <span className="text-[11px] font-semibold text-slate-500 uppercase tracking-wider">{day}</span>
              </div>
            ))}
            
            {calendarDays.map((day, idx) => {
              const dayBookings = getBookingsForDay(day);
              const isSelected = isSameDay(day, new Date(selectedYear + "-" + selectedMonth + "-" + selectedDay));
              const isCurrentMonth = isSameMonth(day, calendarMonthStart);
              const totalPaxCount = dayBookings.reduce((sum, b) => sum + ((b.participants?.adults || 0) + (b.participants?.children || 0)), 0);

              return (
                <div 
                  key={idx}
                  onClick={() => {
                    setSelectedDay(format(day, 'dd'));
                    setSelectedMonth(format(day, 'MM'));
                    setSelectedYear(format(day, 'yyyy'));
                    setViewMode('list');
                  }}
                  className={cn(
                    "min-h-[104px] bg-white p-2.5 transition-colors cursor-pointer relative flex flex-col justify-between hover:bg-slate-50/90",
                    !isCurrentMonth && "bg-slate-50/40 text-slate-300",
                    isToday(day) && "bg-slate-50/80"
                  )}
                >
                  <div className="flex justify-between items-start">
                    <span className={cn(
                      "text-xs font-medium tabular-nums inline-flex items-center justify-center",
                      !isCurrentMonth ? "text-slate-300" : isToday(day) ? "h-6 w-6 rounded-full bg-slate-900 text-white font-semibold" : "text-slate-700",
                      isSelected && !isToday(day) && "text-slate-950 font-semibold"
                    )}>
                      {format(day, 'd')}
                    </span>
                    {dayBookings.length > 0 && isCurrentMonth && (
                      <span className={cn(
                        "h-1.5 w-1.5 rounded-full mt-1",
                        dayBookings.some(b => b.status === 'pending') ? "bg-amber-500" : "bg-emerald-500"
                      )} />
                    )}
                  </div>

                  {dayBookings.length > 0 && isCurrentMonth && (
                    <div className="space-y-1">
                      <div className="px-2 py-1 rounded-md bg-slate-100 text-slate-800 text-[11px] font-medium tabular-nums">
                        {dayBookings.length} booking{dayBookings.length === 1 ? '' : 's'} · {totalPaxCount} pax
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {/* Manual Booking Creation Modal */}
      <CreateManualBookingModal
        isOpen={isCreateBookingOpen}
        onClose={() => setIsCreateBookingOpen(false)}
        tours={tours}
        allGuides={allGuides}
        currentUserProfile={currentUserProfile}
      />
    </div>
  );
}
