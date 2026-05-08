import { getDb } from '@/lib/db';

export async function GET() {
  const db = getDb();
  const bookings = db.prepare(`
    SELECT b.*, ts.datetime, p.name as physician_name, p.specialty
    FROM bookings b
    JOIN time_slots ts ON b.slot_id = ts.id
    JOIN physicians p ON ts.physician_id = p.id
    ORDER BY ts.datetime ASC
  `).all();
  return Response.json(bookings);
}

export async function POST(request: Request) {
  const db = getDb();
  const body = await request.json();
  const { slot_id, patient_name, patient_dob, reason } = body;

  if (!slot_id || !patient_name || !patient_dob || !reason) {
    return Response.json({ error: 'Missing required fields' }, { status: 400 });
  }

  const bookingId = db.transaction(() => {
    const slot = db.prepare('SELECT id FROM time_slots WHERE id = ? AND is_available = 1').get(slot_id);
    if (!slot) return null;

    const result = db.prepare(`
      INSERT INTO bookings (slot_id, patient_name, patient_dob, reason, status)
      VALUES (?, ?, ?, ?, 'pending')
    `).run(slot_id, patient_name, patient_dob, reason);

    db.prepare('UPDATE time_slots SET is_available = 0 WHERE id = ?').run(slot_id);
    return result.lastInsertRowid;
  })();

  if (!bookingId) {
    return Response.json({ error: 'Slot no longer available' }, { status: 409 });
  }

  return Response.json({ id: bookingId }, { status: 201 });
}
