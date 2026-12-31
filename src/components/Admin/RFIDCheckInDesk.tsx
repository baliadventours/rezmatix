import React, { useState, useEffect, useRef, useMemo } from 'react';
import { 
  Radio, CheckCircle2, AlertCircle, RefreshCw, Search, 
  Smartphone, Zap, Volume2, VolumeX, Maximize2, Minimize2, 
  UserCheck, Clock, ShieldCheck, Ticket, Users, ArrowRight,
  Check, Key
} from 'lucide-react';
import { collection, query, where, getDocs, updateDoc, doc, onSnapshot, serverTimestamp } from '../../lib/firebase';
import { db } from '../../lib/firebase';
import { useTenant } from '../../lib/TenantContext';
import { Booking } from '../../types';
import { cn } from '../../lib/utils';

// Web Audio API Audio Synthesizer for Operator Feedback
function playSound(type: 'success' | 'error' | 'tap') {
  try {
    const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();

    if (type === 'success') {
      // Pleasant double chime (880Hz -> 1320Hz)
      const osc1 = ctx.createOscillator();
      const gain1 = ctx.createGain();
      osc1.frequency.setValueAtTime(880, ctx.currentTime);
      osc1.frequency.exponentialRampToValueAtTime(1320, ctx.currentTime + 0.15);
      gain1.gain.setValueAtTime(0.25, ctx.currentTime);
      gain1.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.35);
      osc1.connect(gain1);
      gain1.connect(ctx.destination);
      osc1.start();
      osc1.stop(ctx.currentTime + 0.35);
    } else if (type === 'tap') {
      // Short click/chirp
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.setValueAtTime(600, ctx.currentTime);
      gain.gain.setValueAtTime(0.2, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.08);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.08);
    } else {
      // Error buzz (220Hz low saw)
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      osc.frequency.setValueAtTime(180, ctx.currentTime + 0.15);
      gain.gain.setValueAtTime(0.3, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.4);
    }
  } catch (err) {
    console.debug('Audio error:', err);
  }
}

function getGuestName(b: Booking): string {
  return b.customerData?.fullName || (b as any).customerInfo?.name || (b as any).guestName || 'Guest';
}

function getGuestContact(b: Booking): string {
  return b.customerData?.phone || b.customerData?.email || (b as any).customerInfo?.phone || (b as any).customerInfo?.email || 'No contact';
}

function getPaxCount(b: Booking): number {
  if (b.participants) {
    return (b.participants.adults || 0) + (b.participants.children || 0);
  }
  return (b as any).totalPassengers || 1;
}

function getBookingDate(b: Booking): string {
  return b.date || (b as any).travelDate || 'Today';
}

export default function RFIDCheckInDesk() {
  const { tenantId } = useTenant();

  const [bookings, setBookings] = useState<Booking[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [selectedBooking, setSelectedBooking] = useState<Booking | null>(null);

  // Scanner status & NFC support
  const [nfcSupported, setNfcSupported] = useState(false);
  const [nfcListening, setNfcListening] = useState(false);
  const [nfcReaderError, setNfcReaderError] = useState<string | null>(null);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [isFullscreen, setIsFullscreen] = useState(false);

  // Manual / Keyboard Wedge RFID input buffer
  const [lastScannedTag, setLastScannedTag] = useState<string | null>(null);
  const [scanStatusMessage, setScanStatusMessage] = useState<{
    type: 'success' | 'error' | 'warning' | 'info';
    text: string;
    subtext?: string;
  } | null>(null);

  // Wristband pairing mode
  const [isPairingMode, setIsPairingMode] = useState(false);
  const [pairingBooking, setPairingBooking] = useState<Booking | null>(null);

  const keyboardBufferRef = useRef<string>('');
  const lastKeyTimeRef = useRef<number>(0);
  const containerRef = useRef<HTMLDivElement | null>(null);

  // Detect Web NFC support on mount
  useEffect(() => {
    if (typeof window !== 'undefined' && 'NDEFReader' in window) {
      setNfcSupported(true);
    }
  }, []);

  // Subscribe to bookings for this tenant
  useEffect(() => {
    if (!tenantId) return;

    setLoading(true);
    const q = query(
      collection(db, 'bookings'),
      where('tenantId', '==', tenantId)
    );

    const unsub = onSnapshot(q, (snapshot) => {
      const list: Booking[] = [];
      snapshot.forEach((d) => {
        list.push({ id: d.id, ...d.data() } as Booking);
      });
      // Sort newest first or by travel date
      list.sort((a, b) => (b.createdAt?.seconds || 0) - (a.createdAt?.seconds || 0));
      setBookings(list);
      setLoading(false);
    }, (err) => {
      console.error('Bookings load error:', err);
      setLoading(false);
    });

    return () => unsub();
  }, [tenantId]);

  // Handle Hardware RFID Keyboard Wedge (USB/Bluetooth RFID scanner)
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ignore if typing inside regular text inputs
      const activeEl = document.activeElement;
      if (activeEl && (activeEl.tagName === 'INPUT' || activeEl.tagName === 'TEXTAREA')) {
        // Exception: allow Enter on our manual input
        if (e.key !== 'Enter') return;
      }

      const now = Date.now();
      // Most hardware scanners type characters very quickly (< 50ms per key)
      if (now - lastKeyTimeRef.current > 300) {
        keyboardBufferRef.current = '';
      }
      lastKeyTimeRef.current = now;

      if (e.key === 'Enter') {
        const scannedCode = keyboardBufferRef.current.trim();
        keyboardBufferRef.current = '';
        if (scannedCode) {
          processScannedTag(scannedCode);
        }
      } else if (e.key.length === 1) {
        keyboardBufferRef.current += e.key;
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [bookings, isPairingMode, pairingBooking, soundEnabled]);

  // Start Web NFC scanning for mobile Android or NFC POS terminals
  const startNfcScanning = async () => {
    if (!('NDEFReader' in window)) {
      setNfcReaderError('Web NFC is not supported on this browser. Use Chrome for Android or a USB RFID scanner.');
      return;
    }

    try {
      setNfcReaderError(null);
      const ndef = new (window as any).NDEFReader();
      await ndef.scan();
      setNfcListening(true);

      ndef.addEventListener('reading', ({ serialNumber, message }: any) => {
        let tagCode = serialNumber || '';
        // Also check if text record exists
        if (message && message.records) {
          for (const record of message.records) {
            if (record.recordType === 'text') {
              const textDecoder = new TextDecoder(record.encoding || 'utf-8');
              const text = textDecoder.decode(record.data);
              if (text) tagCode = text;
            }
          }
        }

        if (tagCode) {
          processScannedTag(tagCode);
        }
      });

      ndef.addEventListener('readingerror', () => {
        if (soundEnabled) playSound('error');
        setScanStatusMessage({
          type: 'error',
          text: 'RFID / NFC Read Error',
          subtext: 'Could not read tag. Please tap the wristband closer to the reader.'
        });
      });
    } catch (err: any) {
      console.error('NFC Scan Start Error:', err);
      setNfcReaderError(err?.message || 'Failed to start NFC reader. Ensure NFC is enabled in device settings.');
      setNfcListening(false);
    }
  };

  // Process a Scanned Tag (from USB wedge, Web NFC, or manual search)
  const processScannedTag = async (rawCode: string) => {
    const code = rawCode.trim().toUpperCase();
    setLastScannedTag(code);

    if (soundEnabled) playSound('tap');

    // Case 1: Staff is currently pairing a wristband to a specific booking
    if (isPairingMode && pairingBooking) {
      try {
        const bookingRef = doc(db, 'bookings', pairingBooking.id);
        await updateDoc(bookingRef, {
          rfidTag: code,
          checkInStatus: 'checked_in',
          checkedInAt: new Date().toISOString(),
          updatedAt: serverTimestamp()
        });

        if (soundEnabled) playSound('success');
        setScanStatusMessage({
          type: 'success',
          text: `Wristband Paired & Checked In!`,
          subtext: `${getGuestName(pairingBooking)} (${pairingBooking.bookingReference || pairingBooking.id.slice(-6)}) is now active.`
        });

        setIsPairingMode(false);
        setPairingBooking(null);
        return;
      } catch (err) {
        console.error('Pairing error:', err);
        if (soundEnabled) playSound('error');
        setScanStatusMessage({
          type: 'error',
          text: 'Failed to pair wristband',
          subtext: 'Could not save to database. Check network connection.'
        });
        return;
      }
    }

    // Case 2: Standard Gate Check-In scan
    // Search by rfidTag first, then fallback to bookingReference or ID
    const matched = bookings.find(b => 
      (b.rfidTag && b.rfidTag.toUpperCase() === code) ||
      (b.bookingReference && b.bookingReference.toUpperCase() === code) ||
      b.id.toUpperCase() === code ||
      b.id.toUpperCase().endsWith(code)
    );

    if (!matched) {
      if (soundEnabled) playSound('error');
      setScanStatusMessage({
        type: 'error',
        text: 'Unrecognized Tag or Ticket',
        subtext: `No booking matches UID / Code: "${code}". Tap "Pair Wristband" below to assign.`
      });
      return;
    }

    // Found booking! Check if already checked in
    setSelectedBooking(matched);
    const isAlreadyCheckedIn = matched.checkInStatus === 'checked_in' || matched.status === 'completed';

    if (isAlreadyCheckedIn) {
      if (soundEnabled) playSound('error');
      setScanStatusMessage({
        type: 'warning',
        text: 'Already Checked In / Attended',
        subtext: `${getGuestName(matched)} was already checked in at ${matched.checkedInAt ? new Date(matched.checkedInAt).toLocaleTimeString() : 'earlier today'}.`
      });
      return;
    }

    // Perform check-in!
    try {
      const bookingRef = doc(db, 'bookings', matched.id);
      await updateDoc(bookingRef, {
        checkInStatus: 'checked_in',
        status: 'completed',
        checkedInAt: new Date().toISOString(),
        updatedAt: serverTimestamp()
      });

      if (soundEnabled) playSound('success');
      setScanStatusMessage({
        type: 'success',
        text: 'Access Granted — Checked In!',
        subtext: `${getGuestName(matched)} • ${matched.tourTitle || 'Tour Experience'} • ${getPaxCount(matched)} Pax`
      });
    } catch (err) {
      console.error('Check-in error:', err);
      if (soundEnabled) playSound('error');
      setScanStatusMessage({
        type: 'error',
        text: 'Check-in update failed',
        subtext: 'Database write failed. Check permissions.'
      });
    }
  };

  // Filtered bookings list for search
  const filteredBookings = useMemo(() => {
    if (!searchQuery.trim()) return bookings.slice(0, 50);
    const q = searchQuery.toLowerCase();
    return bookings.filter(b => 
      getGuestName(b).toLowerCase().includes(q) ||
      (b.bookingReference && b.bookingReference.toLowerCase().includes(q)) ||
      (b.tourTitle && b.tourTitle.toLowerCase().includes(q)) ||
      (b.rfidTag && b.rfidTag.toLowerCase().includes(q)) ||
      getGuestContact(b).includes(q)
    );
  }, [bookings, searchQuery]);

  // High-level statistics
  const stats = useMemo(() => {
    const total = bookings.length;
    const checkedIn = bookings.filter(b => b.checkInStatus === 'checked_in' || b.status === 'completed').length;
    const pending = total - checkedIn;
    const rfidTagged = bookings.filter(b => Boolean(b.rfidTag)).length;
    return { total, checkedIn, pending, rfidTagged };
  }, [bookings]);

  const toggleFullscreen = () => {
    if (!containerRef.current) return;
    if (!document.fullscreenElement) {
      containerRef.current.requestFullscreen().catch(console.error);
      setIsFullscreen(true);
    } else {
      document.exitFullscreen().catch(console.error);
      setIsFullscreen(false);
    }
  };

  return (
    <div 
      ref={containerRef}
      className={cn(
        "space-y-6 bg-slate-50 min-h-screen p-4 sm:p-6 transition-all",
        isFullscreen && "bg-slate-900 text-white p-8"
      )}
    >
      {/* Top Header & Turnstile Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white rounded-xl border border-slate-200/80 p-5 shadow-2xs">
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-lg bg-slate-900 text-white flex items-center justify-center shrink-0">
            <Radio className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-xl font-semibold text-slate-900 tracking-tight">
              RFID & NFC Check-in Desk
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              Hardware Module · Ready for USB, Bluetooth & Web NFC
            </p>
          </div>
        </div>

        {/* Action Controls */}
        <div className="flex flex-wrap items-center gap-2">
          {nfcSupported && (
            <button
              onClick={startNfcScanning}
              disabled={nfcListening}
              className={cn(
                "flex items-center gap-2 h-9 px-3.5 rounded-lg text-xs font-medium transition-colors cursor-pointer",
                nfcListening
                  ? "bg-emerald-600 text-white"
                  : "bg-slate-900 text-white hover:bg-slate-800"
              )}
            >
              <Smartphone className="w-3.5 h-3.5" />
              <span>{nfcListening ? 'Web NFC Active (Ready to Tap)' : 'Start Phone NFC'}</span>
            </button>
          )}

          <button
            onClick={() => setSoundEnabled(!soundEnabled)}
            aria-label={soundEnabled ? 'Mute Chime' : 'Enable Audio Chime'}
            className="h-9 w-9 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 flex items-center justify-center transition-colors cursor-pointer"
            title={soundEnabled ? 'Mute Chime' : 'Enable Audio Chime'}
          >
            {soundEnabled ? <Volume2 className="w-4 h-4 text-emerald-600" /> : <VolumeX className="w-4 h-4 text-slate-400" />}
          </button>

          <button
            onClick={toggleFullscreen}
            aria-label="Kiosk Turnstile Fullscreen"
            className="h-9 w-9 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 flex items-center justify-center transition-colors cursor-pointer"
            title="Kiosk Turnstile Fullscreen"
          >
            {isFullscreen ? <Minimize2 className="w-4 h-4" /> : <Maximize2 className="w-4 h-4" />}
          </button>
        </div>
      </div>

      {/* Reader Error Notice if any */}
      {nfcReaderError && (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 px-4 py-3 rounded-xl text-xs flex items-center justify-between">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 text-amber-600 shrink-0" />
            <span>{nfcReaderError}</span>
          </div>
          <button 
            onClick={() => setNfcReaderError(null)}
            className="text-amber-800 font-bold hover:underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* Live Turnstile Scan Feedback Banner */}
      <div className={cn(
        "rounded-2xl p-6 transition-all border shadow-sm",
        !scanStatusMessage && "bg-white border-slate-200",
        scanStatusMessage?.type === 'success' && "bg-emerald-50 border-emerald-300 text-emerald-900",
        scanStatusMessage?.type === 'warning' && "bg-amber-50 border-amber-300 text-amber-900",
        scanStatusMessage?.type === 'error' && "bg-rose-50 border-rose-300 text-rose-900"
      )}>
        <div className="flex flex-col md:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-4 text-center md:text-left">
            <div className={cn(
              "w-16 h-16 rounded-2xl flex items-center justify-center shrink-0 text-white",
              !scanStatusMessage && "bg-slate-900",
              scanStatusMessage?.type === 'success' && "bg-emerald-600",
              scanStatusMessage?.type === 'warning' && "bg-amber-600",
              scanStatusMessage?.type === 'error' && "bg-rose-600"
            )}>
              {!scanStatusMessage ? (
                <Radio className="w-7 h-7" />
              ) : scanStatusMessage.type === 'success' ? (
                <CheckCircle2 className="w-9 h-9" />
              ) : scanStatusMessage.type === 'warning' ? (
                <Clock className="w-9 h-9" />
              ) : (
                <AlertCircle className="w-9 h-9" />
              )}
            </div>

            <div>
              <div className="text-xs uppercase font-black tracking-wider text-slate-400">
                {isPairingMode ? 'Pairing Mode Active' : 'Live Scanner Status'}
              </div>
              <h3 className="text-xl md:text-2xl font-black mt-0.5">
                {scanStatusMessage ? scanStatusMessage.text : 'Tap Wristband or Scan QR Code'}
              </h3>
              <p className="text-xs text-slate-500 mt-1 max-w-xl">
                {scanStatusMessage?.subtext || 'Any standard 125kHz / 13.56MHz USB keyboard reader, Android NFC tap, or barcode scanner will auto-detect instantly.'}
              </p>
            </div>
          </div>

          {/* Quick Manual Code Input for Operator Override */}
          <div className="w-full md:w-auto flex items-center gap-2">
            <input 
              type="text"
              placeholder="Manual UID / Ref..."
              className="px-3.5 py-2.5 bg-white border border-slate-200 rounded-xl text-xs font-mono w-full md:w-48 focus:outline-hidden focus:ring-2 focus:ring-orange-500"
              onKeyDown={(e) => {
                if (e.key === 'Enter') {
                  const val = (e.target as HTMLInputElement).value;
                  if (val) {
                    processScannedTag(val);
                    (e.target as HTMLInputElement).value = '';
                  }
                }
              }}
            />
            <button
              onClick={() => {
                const el = document.querySelector('input[placeholder="Manual UID / Ref..."]') as HTMLInputElement;
                if (el && el.value) {
                  processScannedTag(el.value);
                  el.value = '';
                }
              }}
              className="px-4 py-2.5 bg-slate-900 hover:bg-black text-white text-xs font-bold rounded-xl transition shrink-0"
            >
              Verify
            </button>
          </div>
        </div>
      </div>

      {/* Pairing Mode Indicator Bar */}
      {isPairingMode && pairingBooking && (
        <div className="bg-slate-900 border border-emerald-500/40 text-white rounded-2xl p-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Key className="w-5 h-5 text-emerald-400" />
            <div>
              <div className="text-xs font-mono font-semibold uppercase tracking-wider text-emerald-400">
                Ready to Pair New RFID Wristband
              </div>
              <div className="text-sm font-bold">
                Tap wristband now to link to: {getGuestName(pairingBooking)} ({pairingBooking.bookingReference || pairingBooking.id.slice(-6)})
              </div>
            </div>
          </div>
          <button
            onClick={() => {
              setIsPairingMode(false);
              setPairingBooking(null);
            }}
            className="px-3 py-1.5 bg-white/10 hover:bg-white/20 text-white text-xs font-bold rounded-lg transition-colors cursor-pointer"
          >
            Cancel
          </button>
        </div>
      )}

      {/* Gate Statistics Metrics */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white rounded-2xl border border-slate-200 p-4">
          <div className="text-xs font-bold text-slate-500 uppercase tracking-wider">Total Bookings</div>
          <div className="text-2xl font-black text-slate-900 mt-1 tabular-nums">{stats.total}</div>
          <div className="text-[11px] text-slate-400 mt-0.5">Manifest load</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-bold text-emerald-600 uppercase tracking-wider">Checked In / Attended</div>
          <div className="text-2xl font-black text-emerald-600 mt-1">{stats.checkedIn}</div>
          <div className="text-[11px] text-emerald-700/70 mt-0.5">
            {stats.total > 0 ? Math.round((stats.checkedIn / stats.total) * 100) : 0}% turnstile throughput
          </div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-bold text-amber-600 uppercase tracking-wider">Pending Arrival</div>
          <div className="text-2xl font-black text-amber-600 mt-1">{stats.pending}</div>
          <div className="text-[11px] text-amber-700/70 mt-0.5">Guests yet to arrive</div>
        </div>

        <div className="bg-white rounded-2xl border border-slate-200 p-4 shadow-xs">
          <div className="text-xs font-bold text-indigo-600 uppercase tracking-wider">RFID Paired Wristbands</div>
          <div className="text-2xl font-black text-indigo-600 mt-1">{stats.rfidTagged}</div>
          <div className="text-[11px] text-indigo-700/70 mt-0.5">Active wristbands in field</div>
        </div>
      </div>

      {/* Bookings Manifest & Search Ledger */}
      <div className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 text-slate-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input 
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search manifest by guest name, phone, tour, booking ref, or wristband UID..."
              className="w-full pl-10 pr-4 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:outline-hidden focus:ring-2 focus:ring-orange-500"
            />
          </div>
          <div className="text-xs text-slate-500 font-medium">
            Showing {filteredBookings.length} bookings
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-200 text-slate-500 font-bold uppercase tracking-wider">
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Ref / UID</th>
                <th className="py-3 px-4">Lead Guest</th>
                <th className="py-3 px-4">Experience</th>
                <th className="py-3 px-4">Pax</th>
                <th className="py-3 px-4">RFID Wristband</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filteredBookings.map((b) => {
                const isCheckedIn = b.checkInStatus === 'checked_in' || b.status === 'completed';

                return (
                  <tr key={b.id} className="hover:bg-slate-50/80 transition">
                    <td className="py-3 px-4">
                      {isCheckedIn ? (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-black uppercase">
                          <CheckCircle2 className="w-3 h-3 text-emerald-600" />
                          Checked In
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-amber-100 text-amber-800 text-[10px] font-black uppercase">
                          <Clock className="w-3 h-3 text-amber-600" />
                          Pending
                        </span>
                      )}
                    </td>

                    <td className="py-3 px-4 font-mono font-bold text-slate-700">
                      {b.bookingReference || b.id.slice(-8).toUpperCase()}
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-bold text-slate-900">{getGuestName(b)}</div>
                      <div className="text-[11px] text-slate-400">{getGuestContact(b)}</div>
                    </td>

                    <td className="py-3 px-4">
                      <div className="font-medium text-slate-800 line-clamp-1">{b.tourTitle || 'Tour Package'}</div>
                      <div className="text-[11px] text-slate-400">{getBookingDate(b)}</div>
                    </td>

                    <td className="py-3 px-4 font-bold text-slate-700">
                      {getPaxCount(b)} Pax
                    </td>

                    <td className="py-3 px-4">
                      {b.rfidTag ? (
                        <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-md bg-indigo-50 border border-indigo-200 text-indigo-700 font-mono text-[11px] font-bold">
                          <Radio className="w-3 h-3" />
                          {b.rfidTag}
                        </span>
                      ) : (
                        <span className="text-slate-400 italic text-[11px]">No wristband</span>
                      )}
                    </td>

                    <td className="py-3 px-4 text-right">
                      <div className="inline-flex items-center gap-2">
                        {!isCheckedIn ? (
                          <button
                            onClick={() => processScannedTag(b.bookingReference || b.id)}
                            className="px-3 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg font-bold text-[11px] transition shadow-xs"
                          >
                            Check In
                          </button>
                        ) : (
                          <span className="text-[11px] text-slate-400 font-medium">
                            {b.checkedInAt ? new Date(b.checkedInAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }) : 'Checked In'}
                          </span>
                        )}

                        <button
                          onClick={() => {
                            setIsPairingMode(true);
                            setPairingBooking(b);
                          }}
                          className="px-2.5 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg font-bold text-[11px] transition"
                          title="Assign RFID wristband UID"
                        >
                          Pair Wristband
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}

              {filteredBookings.length === 0 && (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-slate-400">
                    <UserCheck className="w-8 h-8 mx-auto mb-2 opacity-50" />
                    <div>No matching bookings found</div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
