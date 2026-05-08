'use client';

import { useState } from 'react';
import Link from 'next/link';

interface Physician {
  id: number;
  name: string;
  specialty: string;
}

interface TimeSlot {
  id: number;
  datetime: string;
}

interface Props {
  physician: Physician;
  slots: TimeSlot[];
}

function groupByDate(slots: TimeSlot[]): Record<string, TimeSlot[]> {
  return slots.reduce<Record<string, TimeSlot[]>>((acc, slot) => {
    const date = new Date(slot.datetime).toLocaleDateString('en-CA');
    (acc[date] ??= []).push(slot);
    return acc;
  }, {});
}

function fmtDate(dateStr: string) {
  const d = new Date(dateStr + 'T12:00:00');
  const today = new Date();
  const tomorrow = new Date(today);
  tomorrow.setDate(today.getDate() + 1);

  if (d.toDateString() === today.toDateString()) return 'Today';
  if (d.toDateString() === tomorrow.toDateString()) return 'Tomorrow';
  return d.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
}

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: 'numeric', minute: '2-digit', hour12: true,
  });
}

function fmtDateFull(dateStr: string) {
  return new Date(dateStr + 'T12:00:00').toLocaleDateString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric',
  });
}

function splitAmPm(slots: TimeSlot[]) {
  const am = slots.filter((s) => new Date(s.datetime).getHours() < 12);
  const pm = slots.filter((s) => new Date(s.datetime).getHours() >= 12);
  return { am, pm };
}

const SPECIALTY_STYLES: Record<string, { bg: string; text: string }> = {
  'Family Medicine':   { bg: 'bg-blue-100',   text: 'text-blue-700' },
  'Internal Medicine': { bg: 'bg-violet-100', text: 'text-violet-700' },
  'Pediatrics':        { bg: 'bg-emerald-100', text: 'text-emerald-700' },
  'Cardiology':        { bg: 'bg-rose-100',   text: 'text-rose-700' },
};

export default function BookingClient({ physician, slots }: Props) {
  const grouped = groupByDate(slots);
  const dates = Object.keys(grouped).sort();
  const style = SPECIALTY_STYLES[physician.specialty] ?? { bg: 'bg-slate-100', text: 'text-slate-600' };

  const [selectedDate, setSelectedDate] = useState(dates[0] ?? '');
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [form, setForm] = useState({ patient_name: '', patient_dob: '', reason: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [bookingId, setBookingId] = useState<number | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSlot) return;
    setSubmitting(true);
    setError(null);
    try {
      const res = await fetch('/api/bookings', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ slot_id: selectedSlot.id, ...form }),
      });
      if (!res.ok) {
        const data = await res.json();
        setError(data.error ?? 'Something went wrong. Please try again.');
        return;
      }
      const data = await res.json();
      setBookingId(data.id);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (bookingId && selectedSlot) {
    return (
      <div className="text-center py-20">
        <div className="w-16 h-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto mb-5 ring-8 ring-emerald-50">
          <svg className="w-7 h-7 text-emerald-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Request submitted</h2>
        <p className="text-slate-500 mb-1">{physician.name}</p>
        <p className="text-slate-500">
          {fmtDateFull(new Date(selectedSlot.datetime).toLocaleDateString('en-CA'))} &middot; {fmtTime(selectedSlot.datetime)}
        </p>
        <div className="mt-5 inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-amber-50 text-amber-700 text-sm font-medium">
          <span className="w-1.5 h-1.5 rounded-full bg-amber-400 inline-block"></span>
          Pending confirmation
        </div>

        <div className="mt-8 bg-slate-50 border border-slate-200 rounded-xl px-6 py-4 inline-block text-left">
          <p className="text-xs text-slate-400 font-medium uppercase tracking-wide mb-1">Your booking reference</p>
          <p className="text-2xl font-bold text-slate-900 tracking-tight">#{bookingId}</p>
          <p className="text-xs text-slate-400 mt-1">Save this to check your appointment status</p>
        </div>

        <div className="mt-6 flex flex-col items-center gap-3">
          <Link
            href={`/booking/${bookingId}`}
            className="px-5 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
          >
            View appointment status
          </Link>
          <Link href="/" className="text-sm text-slate-400 hover:text-slate-600 transition-colors">
            ← Back to home
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div>
      <Link href="/" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-900 transition-colors mb-8">
        <svg width="14" height="14" viewBox="0 0 14 14" fill="none">
          <path d="M9 11L5 7l4-4" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round"/>
        </svg>
        All physicians
      </Link>

      {/* Physician header */}
      <div className="bg-white border border-slate-200 rounded-xl p-5 flex items-center gap-4 mb-8 shadow-sm">
        <div className={`w-14 h-14 rounded-full flex items-center justify-center font-semibold text-lg shrink-0 ${style.bg} ${style.text}`}>
          {physician.name.replace('Dr. ', '').split(' ').map((n) => n[0]).join('').slice(0, 2)}
        </div>
        <div>
          <p className="font-semibold text-slate-900 text-lg">{physician.name}</p>
          <p className={`text-sm font-medium mt-0.5 ${style.text}`}>{physician.specialty}</p>
        </div>
      </div>

      {slots.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center text-slate-400 shadow-sm">
          No available appointments. Please check back later.
        </div>
      ) : (
        <>
          {/* Date tabs */}
          <section className="mb-6">
            <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3">Select a date</p>
            <div className="flex gap-2 flex-wrap">
              {dates.map((date) => (
                <button
                  key={date}
                  onClick={() => { setSelectedDate(date); setSelectedSlot(null); }}
                  className={`px-4 py-2 rounded-lg text-sm font-medium transition-all ${
                    selectedDate === date
                      ? 'bg-blue-600 text-white shadow-sm'
                      : 'bg-white border border-slate-200 text-slate-600 hover:border-blue-300 hover:text-blue-600'
                  }`}
                >
                  {fmtDate(date)}
                </button>
              ))}
            </div>
          </section>

          {/* Slot grid */}
          {selectedDate && (() => {
            const { am, pm } = splitAmPm(grouped[selectedDate] ?? []);
            return (
              <section className="bg-white border border-slate-200 rounded-xl p-5 mb-8 shadow-sm">
                <p className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-4">
                  {fmtDateFull(selectedDate)}
                </p>
                {am.length > 0 && (
                  <div className="mb-5">
                    <p className="text-xs text-slate-400 mb-2 font-medium">Morning</p>
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                      {am.map((slot) => (
                        <button
                          key={slot.id}
                          onClick={() => setSelectedSlot(slot)}
                          className={`py-2 rounded-lg text-sm font-medium transition-all ${
                            selectedSlot?.id === slot.id
                              ? 'bg-blue-600 text-white shadow-sm'
                              : 'bg-slate-50 border border-slate-200 text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700'
                          }`}
                        >
                          {fmtTime(slot.datetime)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
                {pm.length > 0 && (
                  <div>
                    <p className="text-xs text-slate-400 mb-2 font-medium">Afternoon</p>
                    <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                      {pm.map((slot) => (
                        <button
                          key={slot.id}
                          onClick={() => setSelectedSlot(slot)}
                          className={`py-2 rounded-lg text-sm font-medium transition-all ${
                            selectedSlot?.id === slot.id
                              ? 'bg-blue-600 text-white shadow-sm'
                              : 'bg-slate-50 border border-slate-200 text-slate-700 hover:border-blue-300 hover:bg-blue-50 hover:text-blue-700'
                          }`}
                        >
                          {fmtTime(slot.datetime)}
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </section>
            );
          })()}

          {/* Patient form */}
          {selectedSlot && (
            <form onSubmit={handleSubmit} className="bg-white border border-slate-200 rounded-xl p-6 shadow-sm">
              <div className="flex items-start justify-between mb-6">
                <div>
                  <h2 className="font-semibold text-slate-900 text-lg">Your information</h2>
                  <p className="text-sm text-slate-400 mt-0.5">
                    {fmtDateFull(selectedDate)} &middot; {fmtTime(selectedSlot.datetime)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedSlot(null)}
                  className="text-xs text-slate-400 hover:text-slate-600 underline"
                >
                  Change time
                </button>
              </div>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Full name</label>
                  <input
                    type="text"
                    required
                    placeholder="Jane Smith"
                    value={form.patient_name}
                    onChange={(e) => setForm((f) => ({ ...f, patient_name: e.target.value }))}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-shadow"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Date of birth</label>
                  <input
                    type="date"
                    required
                    value={form.patient_dob}
                    max={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setForm((f) => ({ ...f, patient_dob: e.target.value }))}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent transition-shadow"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1.5">Reason for visit</label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Briefly describe the reason for your visit..."
                    value={form.reason}
                    onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
                    className="w-full px-3.5 py-2.5 border border-slate-300 rounded-lg text-sm placeholder-slate-400 focus:outline-none focus:ring-2 focus:ring-blue-500 focus:border-transparent resize-none transition-shadow"
                  />
                </div>

                {error && (
                  <div className="flex items-center gap-2 px-3.5 py-2.5 bg-red-50 border border-red-200 rounded-lg text-sm text-red-700">
                    <svg width="14" height="14" viewBox="0 0 14 14" fill="none" className="shrink-0">
                      <circle cx="7" cy="7" r="6" stroke="currentColor" strokeWidth="1.5"/>
                      <path d="M7 4v3M7 9.5v.5" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round"/>
                    </svg>
                    {error}
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 active:bg-blue-800 disabled:opacity-50 transition-colors"
                >
                  {submitting ? 'Submitting…' : 'Request Appointment'}
                </button>

                <p className="text-xs text-center text-slate-400">
                  Your information is kept private and only shared with the clinic.
                </p>
              </div>
            </form>
          )}
        </>
      )}
    </div>
  );
}
