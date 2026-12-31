import React, { useState } from 'react';
import {
  format,
  parseISO,
  isSameDay,
  addMonths,
  subMonths,
  isSameMonth,
  isToday,
  startOfMonth,
  endOfMonth,
  startOfWeek,
  endOfWeek,
  eachDayOfInterval,
} from 'date-fns';
import { Booking } from '../../types';
import { cn, formatPrice } from '../../lib/utils';
import * as LucideIcons from 'lucide-react';

const Icons = LucideIcons;

interface ScheduleCalendarProps {
  bookings: Booking[];
  onViewAllBookings: () => void;
  onSelectBooking: (booking: Booking) => void;
}

export function ScheduleCalendar({
  bookings,
  onViewAllBookings,
  onSelectBooking,
}: ScheduleCalendarProps) {
  const [viewDate, setViewDate] = useState(new Date());
  const [selectedDate, setSelectedDate] = useState(new Date());

  const monthStart = startOfMonth(viewDate);
  const monthEnd = endOfMonth(monthStart);
  const startDate = startOfWeek(monthStart);
  const endDate = endOfWeek(monthEnd);

  const calendarDays = eachDayOfInterval({
    start: startDate,
    end: endDate,
  });

  const getBookingsForDay = (day: Date) => {
    return bookings.filter(b => {
      try {
        const bookingDate = parseISO(b.date);
        return isSameDay(bookingDate, day);
      } catch {
        return false;
      }
    });
  };

  const nextMonth = () => setViewDate(addMonths(viewDate, 1));
  const previousMonth = () => setViewDate(subMonths(viewDate, 1));
  const goToToday = () => {
    setViewDate(new Date());
    setSelectedDate(new Date());
  };

  const selectedDayBookings = getBookingsForDay(selectedDate);
  const totalGuests = selectedDayBookings.reduce(
    (sum, b) => sum + ((b.participants?.adults || 0) + (b.participants?.children || 0)),
    0
  );
  const totalRevenue = selectedDayBookings.reduce((sum, b) => sum + b.totalAmount, 0);

  return (
    <div className="space-y-6">
      <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h2 className="text-xl font-semibold text-slate-900 tracking-tight">Schedule Calendar</h2>
          <p className="text-xs text-slate-500 mt-0.5">Inspect daily departures, guest counts, and assigned guides by date.</p>
        </div>
        <button
          onClick={onViewAllBookings}
          className="h-9 px-3.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-medium text-xs hover:bg-slate-50 transition-colors flex items-center gap-1.5 cursor-pointer self-start sm:self-auto"
        >
          <Icons.List className="h-3.5 w-3.5" /> View all bookings
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs overflow-hidden p-5">
        <div className="flex items-center justify-between mb-5">
          <div className="flex items-center gap-1.5">
            <button
              onClick={previousMonth}
              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
              aria-label="Previous month"
            >
              <Icons.ChevronLeft className="h-4 w-4" />
            </button>
            <h3 className="text-sm font-semibold text-slate-900 min-w-[140px] text-center">
              {format(viewDate, 'MMMM yyyy')}
            </h3>
            <button
              onClick={nextMonth}
              className="p-1.5 hover:bg-slate-100 rounded-lg text-slate-500 hover:text-slate-900 transition-colors cursor-pointer"
              aria-label="Next month"
            >
              <Icons.ChevronRight className="h-4 w-4" />
            </button>
          </div>
          <button
            onClick={goToToday}
            className="h-8 px-3 rounded-lg bg-slate-900 text-white font-medium text-xs hover:bg-slate-800 transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Icons.Calendar className="h-3.5 w-3.5" /> Today
          </button>
        </div>

        <div className="grid grid-cols-7 gap-px rounded-lg overflow-hidden bg-slate-200/80 border border-slate-200/80">
          {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map(day => (
            <div key={day} className="bg-slate-50 py-2.5 text-center">
              <span className="text-[11px] font-medium text-slate-500 uppercase tracking-wider">{day}</span>
            </div>
          ))}

          {calendarDays.map((day, idx) => {
            const dayBookings = getBookingsForDay(day);
            const isSelected = isSameDay(day, selectedDate);
            const isCurrentMonth = isSameMonth(day, monthStart);
            const guestsCount = dayBookings.reduce(
              (sum, b) => sum + ((b.participants?.adults || 0) + (b.participants?.children || 0)),
              0
            );

            return (
              <div
                key={idx}
                onClick={() => setSelectedDate(day)}
                className={cn(
                  'min-h-[104px] bg-white p-3 transition-colors cursor-pointer relative hover:bg-slate-50/80',
                  !isCurrentMonth && 'bg-slate-50/40',
                  isSelected && 'ring-2 ring-slate-900 ring-inset z-10 bg-slate-50'
                )}
              >
                <div className="flex justify-between items-start mb-2">
                  <span
                    className={cn(
                      'text-xs font-semibold tabular-nums transition-colors',
                      !isCurrentMonth ? 'text-slate-300' : isToday(day) ? 'bg-slate-900 text-white px-1.5 py-0.5 rounded-md' : 'text-slate-700',
                      isSelected && !isToday(day) && 'text-slate-900'
                    )}
                  >
                    {format(day, 'd')}
                  </span>
                  {dayBookings.length > 0 && (
                    <div
                      className={cn(
                        'h-1.5 w-1.5 rounded-full',
                        dayBookings.some(b => b.status === 'confirmed') ? 'bg-emerald-500' : 'bg-amber-500'
                      )}
                    />
                  )}
                </div>

                {dayBookings.length > 0 && isCurrentMonth && (
                  <div className="space-y-0.5 tabular-nums">
                    <div className="text-[11px] font-semibold text-slate-900 leading-tight">
                      {dayBookings.length} booking{dayBookings.length > 1 ? 's' : ''}
                    </div>
                    <div className="flex items-center gap-1 text-[11px] text-slate-500">
                      <Icons.Users className="h-3 w-3 text-slate-400" />
                      {guestsCount} pax
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </div>

      {/* Selected Day Details */}
      <div className="space-y-4 motion-safe:animate-in motion-safe:fade-in">
        <div className="bg-white rounded-xl border border-slate-200/80 shadow-2xs p-5 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h3 className="text-base font-semibold text-slate-900 tracking-tight">
              {format(selectedDate, 'EEEE, MMMM d, yyyy')}
            </h3>
            <p className="text-slate-500 text-xs mt-0.5 tabular-nums">
              {selectedDayBookings.length} booking{selectedDayBookings.length !== 1 ? 's' : ''} scheduled
            </p>
          </div>
          <div className="flex items-center gap-6 bg-slate-50 px-5 py-3 rounded-lg border border-slate-200/70 tabular-nums">
            <div className="text-right">
              <p className="text-[11px] font-medium text-slate-500">
                Total guests
              </p>
              <p className="text-lg font-semibold text-slate-900">{totalGuests}</p>
            </div>
            <div className="w-px h-8 bg-slate-200" />
            <div className="text-right">
              <p className="text-[11px] font-medium text-slate-500">
                Total revenue
              </p>
              <p className="text-lg font-semibold text-slate-900">{formatPrice(totalRevenue)}</p>
            </div>
          </div>
        </div>

        <div className="grid gap-3">
          {selectedDayBookings.map(booking => (
            <div
              key={booking.id}
              className="bg-white p-5 rounded-xl border border-slate-200/80 shadow-2xs hover:border-slate-300 transition-colors group flex flex-col md:flex-row md:items-center justify-between gap-4"
            >
              <div className="flex items-start gap-3.5">
                <div className="h-10 w-10 rounded-lg bg-slate-100 flex items-center justify-center text-slate-500 shrink-0">
                  <Icons.MapPin className="h-4 w-4" />
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center flex-wrap gap-2">
                    <h4 className="font-semibold text-slate-900 text-sm">{booking.tourTitle}</h4>
                    <span
                      className={cn(
                        'px-2 py-0.5 rounded-md text-[11px] font-medium capitalize border',
                        booking.status === 'confirmed'
                          ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                          : booking.status === 'cancelled'
                          ? 'bg-rose-50 text-rose-700 border-rose-200/80'
                          : 'bg-amber-50 text-amber-700 border-amber-200/80'
                      )}
                    >
                      {booking.status}
                    </span>
                    {booking.bookingSource && (
                      <span className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-slate-100 text-slate-600 border border-slate-200">
                        {booking.bookingSource}
                      </span>
                    )}
                  </div>
                  <div className="grid grid-cols-2 sm:grid-cols-3 gap-x-6 gap-y-1 text-xs">
                    <div>
                      <span className="text-slate-400">Guest: </span>
                      <span className="font-medium text-slate-800">
                        {booking.customerData?.fullName || 'N/A'}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">Email: </span>
                      <span className="text-slate-600">
                        {booking.customerData?.email || 'N/A'}
                      </span>
                    </div>
                    <div className="tabular-nums">
                      <span className="text-slate-400">Guests: </span>
                      <span className="font-medium text-slate-800">
                        {(booking.participants?.adults || 0) + (booking.participants?.children || 0)} pax
                      </span>
                    </div>
                    <div className="tabular-nums">
                      <span className="text-slate-400">Total: </span>
                      <span className="font-semibold text-slate-900">
                        {formatPrice(booking.totalAmount)}
                      </span>
                    </div>
                    <div>
                      <span className="text-slate-400">Guide: </span>
                      <span className="font-medium text-slate-800">
                        {booking.assignedGuideName || 'Unassigned'}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
              <button
                onClick={() => onSelectBooking(booking)}
                className="h-8 px-3.5 rounded-lg border border-slate-200 bg-white text-slate-700 font-medium text-xs hover:bg-slate-900 hover:text-white hover:border-slate-900 transition-colors self-end md:self-center cursor-pointer shrink-0"
              >
                View details
              </button>
            </div>
          ))}
          {selectedDayBookings.length === 0 && (
            <div className="p-12 text-center bg-white rounded-xl border border-slate-200 border-dashed">
              <p className="text-slate-400 text-xs">
                No tours scheduled for this day.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
export default ScheduleCalendar;
