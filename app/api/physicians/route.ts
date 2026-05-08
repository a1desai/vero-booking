import { getDb } from '@/lib/db';

export async function GET() {
  const db = getDb();
  const physicians = db.prepare('SELECT * FROM physicians ORDER BY name').all();
  return Response.json(physicians);
}
