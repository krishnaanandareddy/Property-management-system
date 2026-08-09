import React, { useState } from 'react';
import { Room } from '../types/pms';
import { X, UserPlus, ShieldAlert, CheckCircle2, CreditCard } from 'lucide-react';
import axios from 'axios';

interface WalkInModalProps {
  isOpen: boolean;
  onClose: () => void;
  rooms: Room[];
  onSuccess: () => void;
}

export const WalkInModal: React.FC<WalkInModalProps> = ({ isOpen, onClose, rooms, onSuccess }) => {
  const todayStr = new Date().toISOString().split('T')[0];
  const tomorrowObj = new Date();
  tomorrowObj.setDate(tomorrowObj.getDate() + 1);
  const tomorrowStr = tomorrowObj.toISOString().split('T')[0];

  const [formData, setFormData] = useState({
    fullName: '',
    phone: '',
    email: '',
    idType: 'AADHAAR' as 'AADHAAR' | 'PASSPORT' | 'DRIVING_LICENSE' | 'VOTER_ID',
    idNumber: '',
    city: '',
    state: '',
    roomId: rooms[0]?.room_id || '',
    checkIn: todayStr,
    checkOut: tomorrowStr,
    roomRatePerNight: Number(rooms[0]?.base_price || 2200),
    notes: '',
  });

  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);

  if (!isOpen) return null;

  const availableRooms = rooms.filter((r) => r.room_clean_status !== 'MAINTENANCE');

  const handleRoomChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const rId = e.target.value;
    const found = rooms.find((r) => r.room_id === rId);
    setFormData((prev) => ({
      ...prev,
      roomId: rId,
      roomRatePerNight: found ? Number(found.base_price) : prev.roomRatePerNight,
    }));
  };

  const selectedRoom = rooms.find((r) => r.room_id === formData.roomId) || rooms[0];

  // Calculate nights
  const cIn = new Date(formData.checkIn);
  const cOut = new Date(formData.checkOut);
  const nights = Math.max(1, Math.ceil((cOut.getTime() - cIn.getTime()) / (1000 * 3600 * 24)));
  const totalAmount = nights * formData.roomRatePerNight;
  const gstTax = totalAmount * 0.12;
  const grandTotal = totalAmount + gstTax;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setErrorMsg(null);
    setSuccessMsg(null);

    try {
      const response = await axios.post('/api/v1/pms/reservations/walk-in', {
        ...formData,
        roomTypeId: selectedRoom.room_type_id,
        roomRatePerNight: Number(formData.roomRatePerNight),
      });

      if (response.data.success) {
        setSuccessMsg(response.data.message);
        setTimeout(() => {
          onSuccess();
          onClose();
        }, 1200);
      }
    } catch (err: any) {
      setErrorMsg(err.response?.data?.message || err.message || 'Walk-in check-in failed.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-fade-in">
      <div className="bg-slate-900 border border-slate-800 w-full max-w-2xl rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        {/* Modal Header */}
        <div className="px-6 py-4 border-b border-slate-800 flex items-center justify-between bg-slate-950/60">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-lg bg-brand-500/10 text-brand-400 border border-brand-500/20">
              <UserPlus className="h-5 w-5" />
            </div>
            <div>
              <h2 className="text-lg font-bold text-white">Fast Walk-In Check-In</h2>
              <p className="text-xs text-slate-400">Register new guest & execute immediate check-in</p>
            </div>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg hover:bg-slate-800 text-slate-400 hover:text-white transition"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSubmit} className="p-6 overflow-y-auto space-y-5">
          {errorMsg && (
            <div className="p-3.5 rounded-xl bg-rose-950/80 border border-rose-800 text-rose-200 text-xs flex items-start gap-2.5">
              <ShieldAlert className="h-4 w-4 text-rose-400 shrink-0 mt-0.5" />
              <span>{errorMsg}</span>
            </div>
          )}

          {successMsg && (
            <div className="p-3.5 rounded-xl bg-emerald-950/80 border border-emerald-800 text-emerald-200 text-xs flex items-center gap-2.5">
              <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
              <span>{successMsg}</span>
            </div>
          )}

          {/* Section 1: Guest Information */}
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">1. Guest Information</h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Full Name *</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Rajesh Kumar"
                  value={formData.fullName}
                  onChange={(e) => setFormData({ ...formData, fullName: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Phone Number *</label>
                <input
                  type="tel"
                  required
                  placeholder="e.g. +91 9876543210"
                  value={formData.phone}
                  onChange={(e) => setFormData({ ...formData, phone: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">ID Type & Number</label>
                <div className="flex gap-2">
                  <select
                    value={formData.idType}
                    onChange={(e: any) => setFormData({ ...formData, idType: e.target.value })}
                    className="bg-slate-950 border border-slate-800 rounded-lg px-2.5 py-2 text-xs text-white focus:outline-none focus:border-brand-500"
                  >
                    <option value="AADHAAR">Aadhaar</option>
                    <option value="PASSPORT">Passport</option>
                    <option value="DRIVING_LICENSE">Driving Lic.</option>
                    <option value="VOTER_ID">Voter ID</option>
                  </select>
                  <input
                    type="text"
                    placeholder="Document Number"
                    value={formData.idNumber}
                    onChange={(e) => setFormData({ ...formData, idNumber: e.target.value })}
                    className="flex-1 bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">City / State</label>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="text"
                    placeholder="City"
                    value={formData.city}
                    onChange={(e) => setFormData({ ...formData, city: e.target.value })}
                    className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
                  />
                  <input
                    type="text"
                    placeholder="State"
                    value={formData.state}
                    onChange={(e) => setFormData({ ...formData, state: e.target.value })}
                    className="bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
                  />
                </div>
              </div>
            </div>
          </div>

          {/* Section 2: Room Selection & Stay Dates */}
          <div>
            <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-3">2. Room & Stay Details</h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Select Room *</label>
                <select
                  value={formData.roomId}
                  onChange={handleRoomChange}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-xs font-semibold text-white focus:outline-none focus:border-brand-500"
                >
                  {availableRooms.map((r) => (
                    <option key={r.room_id} value={r.room_id}>
                      Room {r.room_number} - {r.room_type_name} (Fl. {r.floor_number})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Check-In Date *</label>
                <input
                  type="date"
                  required
                  value={formData.checkIn}
                  onChange={(e) => setFormData({ ...formData, checkIn: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1">Check-Out Date *</label>
                <input
                  type="date"
                  required
                  value={formData.checkOut}
                  onChange={(e) => setFormData({ ...formData, checkOut: e.target.value })}
                  className="w-full bg-slate-950 border border-slate-800 rounded-lg px-3 py-2 text-sm text-white focus:outline-none focus:border-brand-500"
                />
              </div>
            </div>
          </div>

          {/* Section 3: Billing & Tariff Summary */}
          <div className="p-4 rounded-xl bg-slate-950 border border-slate-800/80 space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs text-slate-400 font-medium">Nightly Rate:</span>
              <div className="flex items-center gap-1">
                <span className="text-xs text-slate-400">₹</span>
                <input
                  type="number"
                  value={formData.roomRatePerNight}
                  onChange={(e) => setFormData({ ...formData, roomRatePerNight: Number(e.target.value) })}
                  className="w-24 bg-slate-900 border border-slate-700 rounded px-2 py-0.5 text-xs text-right text-white font-bold"
                />
              </div>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">Stay Duration:</span>
              <span className="font-semibold text-slate-200">{nights} Night(s)</span>
            </div>

            <div className="flex items-center justify-between text-xs">
              <span className="text-slate-400">GST (12% CGST/SGST):</span>
              <span className="font-semibold text-slate-300">₹{gstTax.toFixed(2)}</span>
            </div>

            <div className="h-px bg-slate-800 my-1" />

            <div className="flex items-center justify-between">
              <span className="text-sm font-bold text-white flex items-center gap-1.5">
                <CreditCard className="h-4 w-4 text-brand-400" /> Total Folio Estimate:
              </span>
              <span className="text-base font-extrabold text-brand-400">
                ₹{grandTotal.toLocaleString('en-IN', { maximumFractionDigits: 2 })}
              </span>
            </div>
          </div>

          {/* Modal Footer */}
          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-semibold transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="px-5 py-2 rounded-lg bg-gradient-to-r from-brand-600 to-emerald-500 hover:from-brand-500 hover:to-emerald-400 text-slate-950 text-xs font-bold transition disabled:opacity-50 shadow-lg shadow-brand-500/20"
            >
              {loading ? 'Processing...' : 'Confirm Walk-In Check-In'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
