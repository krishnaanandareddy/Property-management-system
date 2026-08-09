import React, { useState } from 'react';
import { Room, Reservation } from '../types/pms';
import { ChevronLeft, ChevronRight, Filter, Info, Phone, Tag } from 'lucide-react';

interface TapeChartProps {
  rooms: Room[];
  reservations: Reservation[];
  startDate: string;
  endDate: string;
  onDateChange: (newStart: string, newEnd: string) => void;
  onSelectReservation?: (res: Reservation) => void;
}

export const TapeChart: React.FC<TapeChartProps> = ({
  rooms,
  reservations,
  startDate,
  onDateChange,
  onSelectReservation,
}) => {
  const [selectedFloor, setSelectedFloor] = useState<number | 'ALL'>('ALL');
  const [selectedCategory, setSelectedCategory] = useState<string>('ALL');

  // Generate 14 days array starting from startDate
  const dates: Date[] = [];
  const baseDate = new Date(startDate);
  for (let i = 0; i < 14; i++) {
    const d = new Date(baseDate);
    d.setDate(d.getDate() + i);
    dates.push(d);
  }

  const formatShortDay = (d: Date) => d.toLocaleDateString('en-US', { weekday: 'short' });
  const formatDayNum = (d: Date) => d.getDate();
  const formatMonth = (d: Date) => d.toLocaleDateString('en-US', { month: 'short' });
  const formatDateStr = (d: Date) => d.toISOString().split('T')[0];

  const handlePrevWeek = () => {
    const d = new Date(startDate);
    d.setDate(d.getDate() - 7);
    const end = new Date(d);
    end.setDate(end.getDate() + 14);
    onDateChange(d.toISOString().split('T')[0], end.toISOString().split('T')[0]);
  };

  const handleNextWeek = () => {
    const d = new Date(startDate);
    d.setDate(d.getDate() + 7);
    const end = new Date(d);
    end.setDate(end.getDate() + 14);
    onDateChange(d.toISOString().split('T')[0], end.toISOString().split('T')[0]);
  };

  const handleToday = () => {
    const today = new Date();
    const start = new Date(today);
    start.setDate(start.getDate() - 2);
    const end = new Date(start);
    end.setDate(end.getDate() + 14);
    onDateChange(start.toISOString().split('T')[0], end.toISOString().split('T')[0]);
  };

  // Filter Rooms
  const filteredRooms = rooms.filter((r) => {
    if (selectedFloor !== 'ALL' && r.floor_number !== selectedFloor) return false;
    if (selectedCategory !== 'ALL' && r.room_type_code !== selectedCategory) return false;
    return true;
  });

  // Extract Unique Categories for Filter
  const categories = Array.from(new Set(rooms.map((r) => r.room_type_code)));

  return (
    <div className="bg-slate-900 rounded-xl border border-slate-800 shadow-2xl overflow-hidden flex flex-col">
      {/* Tape Chart Control Bar */}
      <div className="p-4 border-b border-slate-800 flex flex-wrap items-center justify-between gap-4 bg-slate-950/40">
        {/* Date Controls */}
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrevWeek}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
            title="Previous Week"
          >
            <ChevronLeft className="h-4 w-4" />
          </button>
          <button
            onClick={handleToday}
            className="px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition"
          >
            Today
          </button>
          <button
            onClick={handleNextWeek}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 border border-slate-700 transition"
            title="Next Week"
          >
            <ChevronRight className="h-4 w-4" />
          </button>
          <span className="text-xs text-slate-300 font-semibold ml-2">
            {formatMonth(dates[0])} {formatDayNum(dates[0])} – {formatMonth(dates[13])} {formatDayNum(dates[13])}, {dates[0].getFullYear()}
          </span>
        </div>

        {/* Filters & Status Legend */}
        <div className="flex flex-wrap items-center gap-3 text-xs">
          <div className="flex items-center gap-1.5 bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-700 text-slate-300">
            <Filter className="h-3.5 w-3.5 text-brand-400" />
            <span>Floor:</span>
            <select
              value={selectedFloor}
              onChange={(e) => setSelectedFloor(e.target.value === 'ALL' ? 'ALL' : Number(e.target.value))}
              className="bg-transparent text-white font-semibold focus:outline-none cursor-pointer"
            >
              <option value="ALL" className="bg-slate-900">All Floors</option>
              <option value={1} className="bg-slate-900">1st Floor</option>
              <option value={2} className="bg-slate-900">2nd Floor</option>
              <option value={3} className="bg-slate-900">3rd Floor</option>
            </select>
          </div>

          <div className="flex items-center gap-1.5 bg-slate-800/80 px-2.5 py-1.5 rounded-lg border border-slate-700 text-slate-300">
            <span>Category:</span>
            <select
              value={selectedCategory}
              onChange={(e) => setSelectedCategory(e.target.value)}
              className="bg-transparent text-white font-semibold focus:outline-none cursor-pointer"
            >
              <option value="ALL" className="bg-slate-900">All Types</option>
              {categories.map((cat) => (
                <option key={cat} value={cat} className="bg-slate-900">
                  {cat}
                </option>
              ))}
            </select>
          </div>

          {/* Status Badges Legend */}
          <div className="hidden xl:flex items-center gap-3 ml-2 pl-3 border-l border-slate-800">
            <span className="flex items-center gap-1.5 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shadow-sm shadow-emerald-500/50" /> Checked In
            </span>
            <span className="flex items-center gap-1.5 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500 shadow-sm shadow-amber-500/50" /> Confirmed
            </span>
            <span className="flex items-center gap-1.5 text-slate-300">
              <span className="w-2.5 h-2.5 rounded-full bg-rose-500 shadow-sm shadow-rose-500/50" /> Maintenance
            </span>
          </div>
        </div>
      </div>

      {/* Grid Container */}
      <div className="overflow-x-auto min-w-full">
        <table className="w-full border-collapse text-left">
          {/* Calendar Header Row */}
          <thead>
            <tr className="bg-slate-950/80 border-b border-slate-800 text-slate-400 text-xs">
              <th className="p-3 w-48 sticky left-0 z-20 bg-slate-950 border-r border-slate-800 font-semibold shadow-md">
                Room & Category
              </th>
              {dates.map((d, idx) => {
                const dateStr = formatDateStr(d);
                const isToday = dateStr === formatDateStr(new Date());
                return (
                  <th
                    key={dateStr}
                    className={`p-2.5 text-center min-w-[90px] border-r border-slate-800/60 ${
                      isToday ? 'bg-brand-950/50 text-brand-400 font-bold border-b-2 border-b-brand-500' : ''
                    }`}
                  >
                    <div className="text-[10px] uppercase tracking-wider font-semibold opacity-75">
                      {formatShortDay(d)}
                    </div>
                    <div className="text-sm font-extrabold">{formatDayNum(d)}</div>
                    <div className="text-[9px] opacity-60">{formatMonth(d)}</div>
                  </th>
                );
              })}
            </tr>
          </thead>

          {/* Rooms Rows */}
          <tbody className="divide-y divide-slate-800/60 text-xs">
            {filteredRooms.map((room) => {
              // Get active reservations for this room
              const roomReservations = reservations.filter((res) => res.room_id === room.room_id);

              return (
                <tr key={room.room_id} className="hover:bg-slate-800/30 transition group">
                  {/* Left Column: Room info badge */}
                  <td className="p-3 sticky left-0 z-10 bg-slate-900 group-hover:bg-slate-850 border-r border-slate-800 transition">
                    <div className="flex items-center justify-between gap-2">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-extrabold text-white bg-slate-800 px-2 py-0.5 rounded border border-slate-700">
                          {room.room_number}
                        </span>
                        <div>
                          <div className="text-xs font-semibold text-slate-200 line-clamp-1">
                            {room.room_type_name}
                          </div>
                          <div className="text-[10px] text-slate-400">
                            Floor {room.floor_number} • ₹{Number(room.base_price).toLocaleString('en-IN')}
                          </div>
                        </div>
                      </div>

                      {/* Clean/Dirty Status Badge */}
                      <span
                        className={`text-[9px] font-bold px-1.5 py-0.5 rounded uppercase tracking-wider border ${
                          room.room_clean_status === 'CLEAN'
                            ? 'bg-emerald-950/60 text-emerald-400 border-emerald-800'
                            : room.room_clean_status === 'DIRTY'
                            ? 'bg-amber-950/60 text-amber-400 border-amber-800'
                            : room.room_clean_status === 'MAINTENANCE'
                            ? 'bg-rose-950/60 text-rose-400 border-rose-800'
                            : 'bg-blue-950/60 text-blue-400 border-blue-800'
                        }`}
                      >
                        {room.room_clean_status}
                      </span>
                    </div>
                  </td>

                  {/* 14 Calendar Date Cells */}
                  {dates.map((dateObj) => {
                    const dateStr = formatDateStr(dateObj);

                    // Find if any reservation covers this date
                    const matchedRes = roomReservations.find((res) => {
                      const cIn = res.check_in.split('T')[0];
                      const cOut = res.check_out.split('T')[0];
                      return dateStr >= cIn && dateStr < cOut;
                    });

                    const isCheckInDay = matchedRes && matchedRes.check_in.split('T')[0] === dateStr;

                    return (
                      <td
                        key={dateStr}
                        className={`p-1 text-center relative border-r border-slate-800/40 h-14 ${
                          dateStr === formatDateStr(new Date()) ? 'bg-brand-950/10' : ''
                        }`}
                      >
                        {matchedRes ? (
                          <div
                            onClick={() => onSelectReservation && onSelectReservation(matchedRes)}
                            className={`h-full w-full rounded-md p-1.5 text-left cursor-pointer transition transform hover:scale-[1.02] shadow-md flex flex-col justify-between overflow-hidden border ${
                              matchedRes.reservation_status === 'CHECKED_IN'
                                ? 'bg-gradient-to-r from-emerald-950 to-emerald-900/90 text-emerald-100 border-emerald-600/80 shadow-emerald-950/50'
                                : 'bg-gradient-to-r from-amber-950 to-amber-900/90 text-amber-100 border-amber-600/80 shadow-amber-950/50'
                            }`}
                          >
                            <div className="flex items-center justify-between gap-1">
                              <span className="font-bold text-xs truncate">
                                {matchedRes.guest_name}
                              </span>
                              <span className="text-[9px] font-extrabold px-1 rounded bg-black/40 uppercase">
                                {matchedRes.booking_source}
                              </span>
                            </div>

                            <div className="flex items-center justify-between text-[9px] opacity-80 mt-1">
                              <span className="flex items-center gap-0.5">
                                <Tag className="h-2.5 w-2.5" /> #{matchedRes.booking_reference.split('-').pop()}
                              </span>
                              <span>₹{Number(matchedRes.room_rate_per_night).toLocaleString('en-IN')}/n</span>
                            </div>
                          </div>
                        ) : (
                          <div className="h-full w-full rounded hover:bg-slate-800/40 transition flex items-center justify-center text-slate-700 hover:text-slate-500 font-medium text-[10px] cursor-pointer">
                            +
                          </div>
                        )}
                      </td>
                    );
                  })}
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
};
