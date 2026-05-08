import { getDb } from '@/lib/db';
import { notFound } from 'next/navigation';
import BookingClient from './BookingClient';

interface Physician {
  id: number;
  name: string;
  specialty: string;
  bio: string;
}

interface TimeSlot {
  id: number;
  physician_id: number;
  datetime: string;
}

export default async function BookPage(props: PageProps<'/book/[physicianId]'>) {
  const { physicianId } = await props.params;
  const db = getDb();

  const physician = db
    .prepare('SELECT * FROM physicians WHERE id = ?')
    .get(physicianId) as Physician | undefined;

  if (!physician) notFound();

  const slots = db.prepare(`
    SELECT id, physician_id, datetime
    FROM time_slots
    WHERE physician_id = ? AND is_available = 1 AND datetime > datetime('now')
    ORDER BY datetime
  `).all(physicianId) as TimeSlot[];

  return (
    <main className="max-w-3xl mx-auto px-4 py-10">
      <BookingClient physician={physician} slots={slots} />
    </main>
  );
}
