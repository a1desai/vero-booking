import { getDb } from '@/lib/db';

export async function PATCH(request: Request, ctx: RouteContext<'/api/bookings/[id]'>) {
  const { id } = await ctx.params;
  const db = getDb();
  const { status } = await request.json();

  if (status !== 'confirmed' && status !== 'cancelled') {
    return Response.json({ error: 'Invalid status' }, { status: 400 });
  }

  const ok = db.transaction(() => {
    const booking = db.prepare('SELECT slot_id FROM bookings WHERE id = ?').get(id) as { slot_id: number } | undefined;
    if (!booking) return false;

    db.prepare('UPDATE bookings SET status = ? WHERE id = ?').run(status, id);

    if (status === 'cancelled') {
      db.prepare('UPDATE time_slots SET is_available = 1 WHERE id = ?').run(booking.slot_id);
    }
    return true;
  })();

  if (!ok) return Response.json({ error: 'Booking not found' }, { status: 404 });
  return Response.json({ success: true });
}
