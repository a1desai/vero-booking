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
  return new Date(dateStr + 'T12:00:00').toLocaleDateString('en-US', {
    weekday: 'short', month: 'short', day: 'numeric',
  });
}

function fmtTime(iso: string) {
  return new Date(iso).toLocaleTimeString('en-US', {
    hour: 'numeric', minute: '2-digit', hour12: true,
  });
}

export default function BookingClient({ physician, slots }: Props) {
  const grouped = groupByDate(slots);
  const dates = Object.keys(grouped).sort();

  const [selectedDate, setSelectedDate] = useState(dates[0] ?? '');
  const [selectedSlot, setSelectedSlot] = useState<TimeSlot | null>(null);
  const [form, setForm] = useState({ patient_name: '', patient_dob: '', reason: '' });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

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
      setDone(true);
    } catch {
      setError('Network error. Please try again.');
    } finally {
      setSubmitting(false);
    }
  };

  if (done && selectedSlot) {
    return (
      <div className="text-center py-20">
        <div className="w-16 h-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-5">
          <svg className="w-8 h-8 text-green-600" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" />
          </svg>
        </div>
        <h2 className="text-2xl font-bold text-slate-900 mb-2">Request Submitted</h2>
        <p className="text-slate-500 mb-1">
          {physician.name} &mdash; {fmtDate(new Date(selectedSlot.datetime).toLocaleDateString('en-CA'))} at {fmtTime(selectedSlot.datetime)}
        </p>
        <p className="text-sm text-amber-600 font-medium mt-2 mb-8">Pending confirmation from the clinic</p>
        <Link href="/" className="text-blue-600 hover:underline text-sm">
          ← Book another appointment
        </Link>
      </div>
    );
  }

  return (
    <div>
      <Link href="/" className="text-sm text-blue-600 hover:underline mb-6 inline-block">
        ← All Physicians
      </Link>

      <div className="flex items-center gap-4 mb-8">
        <div className="w-14 h-14 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-bold text-xl shrink-0">
          {physician.name.split(' ').slice(-1)[0][0]}
        </div>
        <div>
          <h1 className="text-2xl font-bold text-slate-900">{physician.name}</h1>
          <p className="text-blue-600 text-sm">{physician.specialty}</p>
        </div>
      </div>

      {slots.length === 0 ? (
        <p className="text-slate-500">No available appointments. Please check back later.</p>
      ) : (
        <>
          {/* Date picker */}
          <section className="mb-6">
            <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3">Select a Date</h2>
            <div className="flex flex-wrap gap-2">
              {dates.map((date) => (
                <button
                  key={date}
                  onClick={() => { setSelectedDate(date); setSelectedSlot(null); }}
                  className={`px-3 py-1.5 rounded-lg text-sm font-medium transition-colors ${
                    selectedDate === date
                      ? 'bg-blue-600 text-white'
                      : 'bg-white border border-slate-200 text-slate-600 hover:border-blue-300'
                  }`}
                >
                  {fmtDate(date)}
                </button>
              ))}
            </div>
          </section>

          {/* Time slot grid */}
          {selectedDate && (
            <section className="mb-8">
              <h2 className="text-xs font-semibold text-slate-400 uppercase tracking-widest mb-3">Select a Time</h2>
              <div className="grid grid-cols-4 sm:grid-cols-6 gap-2">
                {(grouped[selectedDate] ?? []).map((slot) => (
                  <button
                    key={slot.id}
                    onClick={() => setSelectedSlot(slot)}
                    className={`py-2 rounded-lg text-sm font-medium transition-colors ${
                      selectedSlot?.id === slot.id
                        ? 'bg-blue-600 text-white'
                        : 'bg-white border border-slate-200 text-slate-700 hover:border-blue-300 hover:text-blue-600'
                    }`}
                  >
                    {fmtTime(slot.datetime)}
                  </button>
                ))}
              </div>
            </section>
          )}

          {/* Patient form */}
          {selectedSlot && (
            <form onSubmit={handleSubmit} className="border-t border-slate-200 pt-8">
              <h2 className="text-lg font-semibold text-slate-900 mb-1">Your Information</h2>
              <p className="text-sm text-slate-400 mb-6">
                {fmtDate(selectedDate)} at {fmtTime(selectedSlot.datetime)} with {physician.name}
              </p>

              <div className="space-y-4">
                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Full Name</label>
                  <input
                    type="text"
                    required
                    placeholder="Jane Smith"
                    value={form.patient_name}
                    onChange={(e) => setForm((f) => ({ ...f, patient_name: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Date of Birth</label>
                  <input
                    type="date"
                    required
                    value={form.patient_dob}
                    max={new Date().toISOString().split('T')[0]}
                    onChange={(e) => setForm((f) => ({ ...f, patient_dob: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
                  />
                </div>

                <div>
                  <label className="block text-sm font-medium text-slate-700 mb-1">Reason for Visit</label>
                  <textarea
                    required
                    rows={3}
                    placeholder="Briefly describe the reason for your visit..."
                    value={form.reason}
                    onChange={(e) => setForm((f) => ({ ...f, reason: e.target.value }))}
                    className="w-full px-3 py-2 border border-slate-300 rounded-lg text-sm focus:outline-none focus:ring-2 focus:ring-blue-500 resize-none"
                  />
                </div>

                {error && <p className="text-sm text-red-600">{error}</p>}

                <button
                  type="submit"
                  disabled={submitting}
                  className="w-full py-2.5 bg-blue-600 text-white rounded-lg text-sm font-semibold hover:bg-blue-700 disabled:opacity-50 transition-colors"
                >
                  {submitting ? 'Submitting…' : 'Request Appointment'}
                </button>
              </div>
            </form>
          )}
        </>
      )}
    </div>
  );
}
