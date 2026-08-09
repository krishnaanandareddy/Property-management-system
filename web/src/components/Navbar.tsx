import React, { useState, useEffect } from 'react';
import { Hotel, UserPlus, RefreshCw, Calendar, ShieldCheck, Sparkles } from 'lucide-react';

interface NavbarProps {
  onOpenWalkIn: () => void;
  onRefresh: () => void;
  isRefetching?: boolean;
}

export const Navbar: React.FC<NavbarProps> = ({ onOpenWalkIn, onRefresh, isRefetching }) => {
  const [currentTime, setCurrentTime] = useState<string>('');

  useEffect(() => {
    const update = () => {
      const now = new Date();
      setCurrentTime(
        now.toLocaleDateString('en-IN', {
          weekday: 'short',
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          second: '2-digit',
        })
      );
    };
    update();
    const timer = setInterval(update, 1000);
    return () => clearInterval(timer);
  }, []);

  return (
    <header className="bg-slate-900/90 border-b border-slate-800 backdrop-blur sticky top-0 z-40 px-6 py-3.5 flex flex-col md:flex-row items-center justify-between gap-4">
      {/* Brand & Property Title */}
      <div className="flex items-center gap-3.5">
        <div className="h-11 w-11 rounded-xl bg-gradient-to-tr from-brand-600 to-emerald-400 flex items-center justify-center shadow-lg shadow-brand-500/20 text-slate-950 font-bold">
          <Hotel className="h-6 w-6 stroke-[2.5]" />
        </div>
        <div>
          <div className="flex items-center gap-2">
            <h1 className="text-xl font-bold tracking-tight text-white">Hotel Vihari Grand</h1>
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-500/10 text-emerald-400 border border-emerald-500/20">
              <Sparkles className="h-2.5 w-2.5" /> LIVE PMS
            </span>
          </div>
          <p className="text-xs text-slate-400 font-medium">Property Management & Front Desk Operations</p>
        </div>
      </div>

      {/* Clock & Status */}
      <div className="hidden lg:flex items-center gap-6 text-xs text-slate-300 font-medium bg-slate-950/60 px-4 py-2 rounded-lg border border-slate-800/80">
        <div className="flex items-center gap-2">
          <Calendar className="h-4 w-4 text-brand-500" />
          <span>{currentTime || 'Loading time...'}</span>
        </div>
        <div className="h-3 w-px bg-slate-800" />
        <div className="flex items-center gap-1.5 text-emerald-400">
          <ShieldCheck className="h-4 w-4" />
          <span>PostgreSQL Active</span>
        </div>
      </div>

      {/* Primary Actions */}
      <div className="flex items-center gap-3">
        <button
          onClick={onRefresh}
          disabled={isRefetching}
          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold border border-slate-700 transition disabled:opacity-50"
          title="Refresh Tape Chart Data"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${isRefetching ? 'animate-spin text-brand-400' : ''}`} />
          <span>Refresh</span>
        </button>

        <button
          onClick={onOpenWalkIn}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-gradient-to-r from-brand-600 to-emerald-500 hover:from-brand-500 hover:to-emerald-400 text-slate-950 text-xs font-bold shadow-lg shadow-brand-500/20 transition active:scale-95"
        >
          <UserPlus className="h-4 w-4 stroke-[2.5]" />
          <span>New Walk-In Check-In</span>
        </button>
      </div>
    </header>
  );
};
