import { getDb } from '@/lib/db';
import AdminClient from './AdminClient';

export const dynamic = 'force-dynamic';

export interface Booking {
  id: number;
  slot_id: number;
  patient_name: string;
  patient_dob: string;
  reason: string;
  status: 'pending' | 'confirmed' | 'cancelled';
  created_at: string;
  datetime: string;
  physician_name: string;
  specialty: string;
}

export default function AdminPage() {
  const bookings = getDb().prepare(`
    SELECT b.*, ts.datetime, p.name as physician_name, p.specialty
    FROM bookings b
    JOIN time_slots ts ON b.slot_id = ts.id
    JOIN physicians p ON ts.physician_id = p.id
    ORDER BY ts.datetime ASC
  `).all() as Booking[];

  return (
    <main className="max-w-6xl mx-auto px-4 py-10">
      <AdminClient initialBookings={bookings} />
    </main>
  );
}
