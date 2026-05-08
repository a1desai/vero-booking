import { getDb } from '@/lib/db';
import { notFound } from 'next/navigation';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

interface BookingDetail {
  id: number;
  patient_name: string;
  patient_dob: string;
  reason: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  created_at: string;
  datetime: string;
  physician_name: string;
  specialty: string;
}

const STATUS_CONFIG = {
  pending: {
    badge:   'bg-amber-50 text-amber-700 ring-1 ring-amber-200',
    dot:     'bg-amber-400',
    icon: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" className="text-amber-500">
        <circle cx="14" cy="14" r="11" stroke="currentColor" strokeWidth="2"/>
        <path d="M14 8v6l3.5 3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
    heading: 'Awaiting confirmation',
    detail:  'The clinic will review your request and confirm within one business day.',
    bg:      'bg-amber-50',
    ring:    'ring-amber-100',
  },
  confirmed: {
    badge:   'bg-emerald-50 text-emerald-700 ring-1 ring-emerald-200',
    dot:     'bg-emerald-400',
    icon: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" className="text-emerald-500">
        <circle cx="14" cy="14" r="11" stroke="currentColor" strokeWidth="2"/>
        <path d="M9 14l3.5 3.5L19 9" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"/>
      </svg>
    ),
    heading: 'Confirmed',
    detail:  'Your appointment is confirmed. Please arrive 10 minutes early.',
    bg:      'bg-emerald-50',
    ring:    'ring-emerald-100',
  },
  cancelled: {
    badge:   'bg-slate-100 text-slate-500 ring-1 ring-slate-200',
    dot:     'bg-slate-400',
    icon: (
      <svg width="28" height="28" viewBox="0 0 28 28" fill="none" className="text-slate-400">
        <circle cx="14" cy="14" r="11" stroke="currentColor" strokeWidth="2"/>
        <path d="M10 10l8 8M18 10l-8 8" stroke="currentColor" strokeWidth="2" strokeLinecap="round"/>
      </svg>
    ),
    heading: 'Cancelled',
    detail:  'This appointment has been cancelled. You can book a new one below.',
    bg:      'bg-slate-50',
    ring:    'ring-slate-100',
  },
};

function fmtDateTime(iso: string) {
  return new Date(iso).toLocaleString('en-US', {
    weekday: 'long', month: 'long', day: 'numeric',
    hour: 'numeric', minute: '2-digit', hour12: true,
  });
}

function fmtDob(iso: string) {
  return new Date(iso + 'T12:00:00').toLocaleDateString('en-US', {
    year: 'numeric', month: 'long', day: 'numeric',
  });
}

export default async function BookingStatusPage(props: PageProps<'/booking/[id]'>) {
  const { id } = await props.params;

  const booking = getDb().prepare(`
    SELECT b.*, ts.datetime, p.name as physician_name, p.specialty
    FROM bookings b
    JOIN time_slots ts ON b.slot_id = ts.id
    JOIN physicians p ON ts.physician_id = p.id
    WHERE b.id = ?
  `).get(id) as BookingDetail | undefined;

  if (!booking) notFound();

  const cfg = STATUS_CONFIG[booking.status];

  return (
    <div className="max-w-lg mx-auto px-4 py-12">
      {/* Status card */}
      <div className={`${cfg.bg} ring-8 ${cfg.ring} rounded-2xl p-6 mb-6 flex items-start gap-4`}>
        <div className="shrink-0 mt-0.5">{cfg.icon}</div>
        <div>
          <p className="font-semibold text-slate-900 text-lg">{cfg.heading}</p>
          <p className="text-sm text-slate-500 mt-1">{cfg.detail}</p>
        </div>
      </div>

      {/* Booking details */}
      <div className="bg-white border border-slate-200 rounded-xl shadow-sm overflow-hidden">
        <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between">
          <p className="text-xs font-semibold text-slate-400 uppercase tracking-wide">Booking details</p>
          <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium capitalize ${cfg.badge}`}>
            <span className={`w-1.5 h-1.5 rounded-full ${cfg.dot}`}></span>
            {booking.status}
          </span>
        </div>

        <dl className="divide-y divide-slate-50">
          <Row label="Reference">#{booking.id}</Row>
          <Row label="Patient">{booking.patient_name}</Row>
          <Row label="Date of birth">{fmtDob(booking.patient_dob)}</Row>
          <Row label="Physician">{booking.physician_name} · {booking.specialty}</Row>
          <Row label="Appointment">{fmtDateTime(booking.datetime)}</Row>
          <Row label="Reason">{booking.reason}</Row>
        </dl>
      </div>

      <div className="mt-6 flex flex-col items-center gap-3 text-sm">
        {booking.status === 'cancelled' && (
          <Link
            href="/"
            className="w-full text-center px-4 py-2.5 bg-blue-600 text-white rounded-lg font-medium hover:bg-blue-700 transition-colors"
          >
            Book a new appointment
          </Link>
        )}
        <Link href="/" className="text-slate-400 hover:text-slate-600 transition-colors">
          ← Back to home
        </Link>
      </div>
    </div>
  );
}

function Row({ label, children }: { label: string; children: React.ReactNode }) {
  return (
    <div className="px-5 py-3.5 flex gap-4">
      <dt className="text-sm text-slate-400 w-32 shrink-0">{label}</dt>
      <dd className="text-sm text-slate-800 font-medium">{children}</dd>
    </div>
  );
}
