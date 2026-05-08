import { getDb } from '@/lib/db';

export async function GET(_req: Request, ctx: RouteContext<'/api/physicians/[id]/slots'>) {
  const { id } = await ctx.params;
  const db = getDb();
  const slots = db.prepare(`
    SELECT id, physician_id, datetime
    FROM time_slots
    WHERE physician_id = ? AND is_available = 1 AND datetime > datetime('now')
    ORDER BY datetime
  `).all(id);
  return Response.json(slots);
}
