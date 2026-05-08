'use client';

import { useState } from 'react';
import type { Booking } from './page';

const STATUS_BADGE: Record<string, string> = {
  pending:   'bg-amber-100 text-amber-700',
  confirmed: 'bg-green-100 text-green-700',
  cancelled: 'bg-slate-100 text-slate-500',
};

function fmtDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-US', {
    month: 'short', day: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true,
  });
}

function fmtDate(iso: string) {
  return new Date(iso + 'T12:00:00').toLocaleDateString('en-US', {
    year: 'numeric', month: 'short', day: 'numeric',
  });
}

type Filter = 'all' | 'pending' | 'confirmed' | 'cancelled';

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
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Admin Dashboard</h1>
        <p className="mt-1 text-slate-500">Review and manage patient booking requests.</p>
      </div>

      {/* Stats / filter tabs */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 mb-8">
        {(['all', 'pending', 'confirmed', 'cancelled'] as Filter[]).map((s) => (
          <button
            key={s}
            onClick={() => setFilter(s)}
            className={`p-4 rounded-xl border text-left transition-colors ${
              filter === s
                ? 'border-blue-300 bg-blue-50'
                : 'border-slate-200 bg-white hover:border-slate-300'
            }`}
          >
            <div className="text-2xl font-bold text-slate-900">{counts[s]}</div>
            <div className="text-sm text-slate-500 capitalize">{s === 'all' ? 'Total' : s}</div>
          </button>
        ))}
      </div>

      {visible.length === 0 ? (
        <div className="text-center py-16 text-slate-400">No bookings found.</div>
      ) : (
        <div className="bg-white border border-slate-200 rounded-xl overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-slate-50 border-b border-slate-200">
              <tr>
                <th className="text-left px-4 py-3 font-medium text-slate-500">Patient</th>
                <th className="text-left px-4 py-3 font-medium text-slate-500">Physician</th>
                <th className="text-left px-4 py-3 font-medium text-slate-500">Appointment</th>
                <th className="text-left px-4 py-3 font-medium text-slate-500">Reason</th>
                <th className="text-left px-4 py-3 font-medium text-slate-500">Status</th>
                <th className="text-left px-4 py-3 font-medium text-slate-500">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visible.map((b) => (
                <tr key={b.id} className="hover:bg-slate-50">
                  <td className="px-4 py-3">
                    <div className="font-medium text-slate-900">{b.patient_name}</div>
                    <div className="text-xs text-slate-400">DOB: {fmtDate(b.patient_dob)}</div>
                  </td>
                  <td className="px-4 py-3">
                    <div className="text-slate-900">{b.physician_name}</div>
                    <div className="text-xs text-slate-400">{b.specialty}</div>
                  </td>
                  <td className="px-4 py-3 text-slate-700 whitespace-nowrap">{fmtDateTime(b.datetime)}</td>
                  <td className="px-4 py-3 text-slate-600 max-w-[180px]">
                    <span className="line-clamp-2">{b.reason}</span>
                  </td>
                  <td className="px-4 py-3">
                    <span className={`inline-flex px-2 py-0.5 rounded-full text-xs font-medium capitalize ${STATUS_BADGE[b.status]}`}>
                      {b.status}
                    </span>
                  </td>
                  <td className="px-4 py-3">
                    <div className="flex gap-2">
                      {b.status === 'pending' && (
                        <>
                          <button
                            onClick={() => updateStatus(b.id, 'confirmed')}
                            disabled={updating === b.id}
                            className="px-2.5 py-1 text-xs bg-green-600 text-white rounded-lg hover:bg-green-700 disabled:opacity-50 transition-colors"
                          >
                            Confirm
                          </button>
                          <button
                            onClick={() => updateStatus(b.id, 'cancelled')}
                            disabled={updating === b.id}
                            className="px-2.5 py-1 text-xs bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 disabled:opacity-50 transition-colors"
                          >
                            Cancel
                          </button>
                        </>
                      )}
                      {b.status === 'confirmed' && (
                        <button
                          onClick={() => updateStatus(b.id, 'cancelled')}
                          disabled={updating === b.id}
                          className="px-2.5 py-1 text-xs bg-slate-100 text-slate-600 rounded-lg hover:bg-slate-200 disabled:opacity-50 transition-colors"
                        >
                          Cancel
                        </button>
                      )}
                      {b.status === 'cancelled' && (
                        <span className="text-xs text-slate-400">—</span>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
