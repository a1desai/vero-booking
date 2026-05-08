'use client';

import { useState } from 'react';
import type { Booking } from './page';

type Filter = 'all' | 'pending' | 'confirmed' | 'cancelled';

const STATUS_BADGE: Record<string, string> = {
  pending:   'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
  confirmed: 'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
  cancelled: 'bg-slate-100 text-slate-500 ring-1 ring-slate-200',
};

const STATUS_DOT: Record<string, string> = {
  pending:   'bg-amber-400',
  confirmed: 'bg-emerald-400',
  cancelled: 'bg-slate-400',
};

const FILTER_STYLES = {
  active:   'border-blue-300 bg-blue-50 text-blue-900',
  inactive: 'border-slate-200 bg-white text-slate-600 hover:border-slate-300',
};

function fmtDateTime(iso: string) {
  const d = new Date(iso);
  return {
    date: d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    time: d.toLocaleTimeString('en-US', { hour: 'numeric', minute: '2-digit', hour12: true }),
  };
}

function fmtDob(iso: string) {
  return new Date(iso + 'T12:00:00').toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  });
}

const STAT_ICONS: Record<string, React.ReactNode> = {
  all: (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" className="text-slate-400">
      <rect x="1" y="1" width="16" height="16" rx="3" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M5 9h8M5 6h8M5 12h5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  ),
  pending: (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" className="text-amber-400">
      <circle cx="9" cy="9" r="7" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M9 5v4l2.5 2.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  confirmed: (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" className="text-emerald-500">
      <circle cx="9" cy="9" r="7" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M5.5 9l2.5 2.5L12.5 6" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
    </svg>
  ),
  cancelled: (
    <svg width="18" height="18" viewBox="0 0 18 18" fill="none" className="text-slate-400">
      <circle cx="9" cy="9" r="7" stroke="currentColor" strokeWidth="1.5"/>
      <path d="M6.5 6.5l5 5M11.5 6.5l-5 5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  ),
};

export default function AdminClient({ initialBookings }: { initialBookings: Booking[] }) {
  const [bookings, setBookings] = useState(initialBookings);
  const [filter, setFilter] = useState<Filter>('all');
  const [updating, setUpdating] = useState<number | null>(null);

  const counts = {
    all:       bookings.length,
    pending:   bookings.filter((b) => b.status === 'pending').length,
    confirmed: bookings.filter((b) => b.status === 'confirmed').length,
    cancelled: bookings.filter((b) => b.status === 'cancelled').length,
  };

  const visible = filter === 'all' ? bookings : bookings.filter((b) => b.status === filter);

  const updateStatus = async (id: number, status: 'confirmed' | 'cancelled') => {
    setUpdating(id);
    try {
      const res = await fetch(`/api/bookings/${id}`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      if (res.ok) {
        setBookings((prev) => prev.map((b) => (b.id === id ? { ...b, status } : b)));
      }
    } finally {
      setUpdating(null);
    }
  };

  return (
    <div>
      {/* Header */}
      <div className="mb-8">
        <p className="text-sm font-medium text-blue-600 mb-1">Admin</p>
        <h1 className="text-3xl font-bold text-slate-900 tracking-tight">Appointments</h1>
        <p className="mt-1 text-slate-500">Review and manage patient booking requests.</p>
      </div>

      {/* Stat cards */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
        {(['all', 'pending', 'confirmed', 'cancelled'] as Filter[]).map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`p-4 rounded-xl border text-left transition-all ${filter === s ? FILTER_STYLES.active : FILTER_STYLES.inactive}`}
          >
            <div className="flex items-center justify-between mb-3">
              {STAT_ICONS[s]}
              {filter === s && (
                <span className="text-xs text-blue-500 font-medium">Active</span>
              )}
            </div>
            <div className="text-2xl font-bold text-slate-900">{counts[s]}</div>
            <div className="text-sm text-slate-500 capitalize mt-0.5">{s === 'all' ? 'Total' : s}</div>
          </button>
        ))}
      </div>

      {/* Table */}
      {visible.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm flex flex-col items-center justify-center py-20 text-center">
          <div className="w-12 h-12 rounded-full bg-slate-100 flex items-center justify-center mb-4">
            <svg width="20" height="20" viewBox="0 0 20 20" fill="none" className="text-slate-400">
              <rect x="2" y="2" width="16" height="16" rx="3" stroke="currentColor" strokeWidth="1.5"/>
              <path d="M6 10h8M6 6.5h8M6 13.5h4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
            </svg>
          </div>
          <p className="text-slate-500 font-medium">No {filter === 'all' ? '' : filter} bookings</p>
          <p className="text-slate-400 text-sm mt-1">They&apos;ll appear here when created.</p>
        </div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-slate-100">
                <th className="text-left px-5 py-3.5 font-medium text-slate-400 text-xs uppercase tracking-wide">Patient</th>
                <th className="text-left px-5 py-3.5 font-medium text-slate-400 text-xs uppercase tracking-wide">Physician</th>
                <th className="text-left px-5 py-3.5 font-medium text-slate-400 text-xs uppercase tracking-wide">Appointment</th>
                <th className="text-left px-5 py-3.5 font-medium text-slate-400 text-xs uppercase tracking-wide">Reason</th>
                <th className="text-left px-5 py-3.5 font-medium text-slate-400 text-xs uppercase tracking-wide">Status</th>
                <th className="text-left px-5 py-3.5 font-medium text-slate-400 text-xs uppercase tracking-wide">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {visible.map((b) => {
                const { date, time } = fmtDateTime(b.datetime);
                return (
                  <tr key={b.id} className="hover:bg-slate-50/50 transition-colors">
                    <td className="px-5 py-4">
                      <div className="font-medium text-slate-900">{b.patient_name}</div>
                      <div className="text-xs text-slate-400 mt-0.5">DOB: {fmtDob(b.patient_dob)}</div>
                    </td>
                    <td className="px-5 py-4">
                      <div className="text-slate-800">{b.physician_name}</div>
                      <div className="text-xs text-slate-400 mt-0.5">{b.specialty}</div>
                    </td>
                    <td className="px-5 py-4 whitespace-nowrap">
                      <div className="text-slate-800">{date}</div>
                      <div className="text-xs text-slate-400 mt-0.5">{time}</div>
                    </td>
                    <td className="px-5 py-4 max-w-[180px]">
                      <p className="text-slate-600 line-clamp-2 text-sm">{b.reason}</p>
                    </td>
                    <td className="px-5 py-4">
                      <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium capitalize ${STATUS_BADGE[b.status]}`}>
                        <span className={`w-1.5 h-1.5 rounded-full ${STATUS_DOT[b.status]}`}></span>
                        {b.status}
                      </span>
                    </td>
                    <td className="px-5 py-4">
                      <div className="flex gap-2">
                        {b.status === 'pending' && (
                          <>
                            <button
                              onClick={() => updateStatus(b.id, 'confirmed')}
                              disabled={updating === b.id}
                              className="px-3 py-1.5 text-xs font-medium bg-emerald-600 text-white rounded-lg hover:bg-emerald-700 disabled:opacity-50 transition-colors"
                            >
                              Confirm
                            </button>
                            <button
                              onClick={() => updateStatus(b.id, 'cancelled')}
                              disabled={updating === b.id}
                              className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors"
                            >
                              Cancel
                            </button>
                          </>
                        )}
                        {b.status === 'confirmed' && (
                          <button
                            onClick={() => updateStatus(b.id, 'cancelled')}
                            disabled={updating === b.id}
                            className="px-3 py-1.5 text-xs font-medium bg-white border border-slate-200 text-slate-600 rounded-lg hover:bg-slate-50 disabled:opacity-50 transition-colors"
                          >
                            Cancel
                          </button>
                        )}
                        {b.status === 'cancelled' && (
                          <span className="text-xs text-slate-300">—</span>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
