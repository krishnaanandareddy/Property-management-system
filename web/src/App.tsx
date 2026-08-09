import React, { useState } from 'react';
import { QueryClient, QueryClientProvider, useQuery } from '@tanstack/react-query';
import axios from 'axios';
import { Navbar } from './components/Navbar';
import { TapeChart } from './components/TapeChart';
import { WalkInModal } from './components/WalkInModal';
import { TapeChartResponse, Reservation } from './types/pms';
import { Building2, CheckCircle2, Clock, Hotel, Layers, RefreshCw, Sparkles, Users } from 'lucide-react';

const queryClient = new QueryClient();

function PMSDashboard() {
  const [isWalkInOpen, setIsWalkInOpen] = useState(false);
  const [selectedRes, setSelectedRes] = useState<Reservation | null>(null);

  // Date Range state
  const today = new Date();
  const defaultStart = new Date(today);
  defaultStart.setDate(defaultStart.getDate() - 2);
  const defaultEnd = new Date(defaultStart);
  defaultEnd.setDate(defaultEnd.getDate() + 14);

  const [dateRange, setDateRange] = useState({
    start: defaultStart.toISOString().split('T')[0],
    end: defaultEnd.toISOString().split('T')[0],
  });

  // Query Tape Chart Data
  const { data, isLoading, isError, refetch, isRefetching } = useQuery<TapeChartResponse>({
    queryKey: ['tapeChart', dateRange.start, dateRange.end],
    queryFn: async () => {
      const res = await axios.get(`/api/v1/pms/tape-chart?startDate=${dateRange.start}&endDate=${dateRange.end}`);
      return res.data;
    },
    refetchInterval: 30000, // Background re-validation every 30 seconds
  });

  const rooms = data?.rooms || [];
  const reservations = data?.reservations || [];

  // Summary Metrics
  const totalRooms = rooms.length;
  const occupiedRooms = rooms.filter((r) => r.room_clean_status === 'OCCUPIED').length;
  const dirtyRooms = rooms.filter((r) => r.room_clean_status === 'DIRTY').length;
  const occupancyPct = totalRooms > 0 ? Math.round((occupiedRooms / totalRooms) * 100) : 0;

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100 flex flex-col selection:bg-brand-500 selection:text-slate-950">
      {/* Top Navbar */}
      <Navbar
        onOpenWalkIn={() => setIsWalkInOpen(true)}
        onRefresh={() => refetch()}
        isRefetching={isRefetching}
      />

      {/* Main Operations Container */}
      <main className="flex-1 p-4 md:p-6 max-w-[1600px] w-full mx-auto space-y-6">
        {/* Key Operational KPI Metric Cards */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-4 flex items-center justify-between shadow-lg">
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Occupancy Rate</p>
              <h3 className="text-2xl font-extrabold text-white mt-1">{occupancyPct}%</h3>
              <p className="text-[11px] text-emerald-400 font-medium mt-1">{occupiedRooms} of {totalRooms} Rooms Occupied</p>
            </div>
            <div className="p-3 rounded-xl bg-brand-500/10 text-brand-400 border border-brand-500/20">
              <Building2 className="h-6 w-6 stroke-[2]" />
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-4 flex items-center justify-between shadow-lg">
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Checked In</p>
              <h3 className="text-2xl font-extrabold text-emerald-400 mt-1">{occupiedRooms}</h3>
              <p className="text-[11px] text-slate-400 font-medium mt-1">Active Guest Folios</p>
            </div>
            <div className="p-3 rounded-xl bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Users className="h-6 w-6 stroke-[2]" />
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-4 flex items-center justify-between shadow-lg">
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Housekeeping Alert</p>
              <h3 className="text-2xl font-extrabold text-amber-400 mt-1">{dirtyRooms}</h3>
              <p className="text-[11px] text-amber-400/80 font-medium mt-1">Rooms Pending Cleaning</p>
            </div>
            <div className="p-3 rounded-xl bg-amber-500/10 text-amber-400 border border-amber-500/20">
              <Clock className="h-6 w-6 stroke-[2]" />
            </div>
          </div>

          <div className="bg-slate-900 border border-slate-800/80 rounded-xl p-4 flex items-center justify-between shadow-lg">
            <div>
              <p className="text-xs font-semibold text-slate-400 uppercase tracking-wider">Active Reservations</p>
              <h3 className="text-2xl font-extrabold text-sky-400 mt-1">{reservations.length}</h3>
              <p className="text-[11px] text-sky-400/80 font-medium mt-1">Direct & OTA Bookings</p>
            </div>
            <div className="p-3 rounded-xl bg-sky-500/10 text-sky-400 border border-sky-500/20">
              <Layers className="h-6 w-6 stroke-[2]" />
            </div>
          </div>
        </div>

        {/* Tape Chart Grid Header & Container */}
        <div className="space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <h2 className="text-lg font-bold text-white tracking-tight">Front Desk Tape Chart Grid</h2>
              <span className="text-xs text-slate-400 font-medium">(Interactive Room Matrix)</span>
            </div>
            <div className="text-xs text-slate-400 flex items-center gap-1.5">
              <Sparkles className="h-3.5 w-3.5 text-brand-400" /> Click any booking block for details
            </div>
          </div>

          {isLoading ? (
            <div className="h-96 rounded-xl bg-slate-900 border border-slate-800 flex flex-col items-center justify-center gap-3">
              <RefreshCw className="h-8 w-8 text-brand-400 animate-spin" />
              <p className="text-sm font-semibold text-slate-300">Loading Hotel Vihari Grand room grid...</p>
            </div>
          ) : isError ? (
            <div className="h-96 rounded-xl bg-slate-900 border border-rose-900/50 p-6 flex flex-col items-center justify-center text-center gap-3">
              <p className="text-base font-bold text-rose-400">Failed to connect to PMS API Server</p>
              <p className="text-xs text-slate-400 max-w-md">
                Make sure the backend node server is running on http://localhost:5001 and PostgreSQL is active.
              </p>
              <button
                onClick={() => refetch()}
                className="px-4 py-2 bg-slate-800 hover:bg-slate-700 text-white rounded-lg text-xs font-semibold"
              >
                Retry Connection
              </button>
            </div>
          ) : (
            <TapeChart
              rooms={rooms}
              reservations={reservations}
              startDate={dateRange.start}
              endDate={dateRange.end}
              onDateChange={(start, end) => setDateRange({ start, end })}
              onSelectReservation={(res) => setSelectedRes(res)}
            />
          )}
        </div>
      </main>

      {/* Reservation Details Drawer / Modal */}
      {selectedRes && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/75 backdrop-blur-sm">
          <div className="bg-slate-900 border border-slate-800 w-full max-w-md rounded-2xl shadow-2xl p-6 space-y-4">
            <div className="flex items-center justify-between border-b border-slate-800 pb-3">
              <div>
                <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-brand-500/20 text-brand-400 border border-brand-500/30 uppercase">
                  {selectedRes.booking_source}
                </span>
                <h3 className="text-lg font-bold text-white mt-1">Ref: #{selectedRes.booking_reference}</h3>
              </div>
              <button
                onClick={() => setSelectedRes(null)}
                className="text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 px-2.5 py-1 rounded-lg"
              >
                Close
              </button>
            </div>

            <div className="space-y-2 text-xs">
              <div className="flex justify-between py-1 border-b border-slate-800/60">
                <span className="text-slate-400">Guest Name:</span>
                <span className="font-bold text-white">{selectedRes.guest_name}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/60">
                <span className="text-slate-400">Phone:</span>
                <span className="font-semibold text-slate-200">{selectedRes.guest_phone}</span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/60">
                <span className="text-slate-400">Dates:</span>
                <span className="font-semibold text-slate-200">
                  {selectedRes.check_in.split('T')[0]} $\to$ {selectedRes.check_out.split('T')[0]}
                </span>
              </div>
              <div className="flex justify-between py-1 border-b border-slate-800/60">
                <span className="text-slate-400">Nightly Rate:</span>
                <span className="font-bold text-emerald-400">₹{Number(selectedRes.room_rate_per_night).toLocaleString('en-IN')}</span>
              </div>
              <div className="flex justify-between py-1">
                <span className="text-slate-400">Status:</span>
                <span className="font-bold text-brand-400">{selectedRes.reservation_status}</span>
              </div>
              {selectedRes.notes && (
                <div className="p-2.5 rounded-lg bg-slate-950 border border-slate-800 text-slate-300 mt-2">
                  <span className="font-bold text-slate-400 block mb-0.5">Guest Notes:</span>
                  {selectedRes.notes}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Walk-In Check-In Modal Dialog */}
      <WalkInModal
        isOpen={isWalkInOpen}
        onClose={() => setIsWalkInOpen(false)}
        rooms={rooms}
        onSuccess={() => refetch()}
      />
    </div>
  );
}

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <PMSDashboard />
    </QueryClientProvider>
  );
}
