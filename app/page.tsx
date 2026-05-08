import { getDb } from '@/lib/db';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

interface Physician {
  id: number;
  name: string;
  specialty: string;
  bio: string;
}

const SPECIALTY_COLORS: Record<string, string> = {
  'Family Medicine':   'bg-blue-100 text-blue-700',
  'Internal Medicine': 'bg-violet-100 text-violet-700',
  'Pediatrics':        'bg-green-100 text-green-700',
  'Cardiology':        'bg-rose-100 text-rose-700',
};

function initials(name: string) {
  return name.split(' ').slice(-1)[0][0];
}

export default function Home() {
  const physicians = getDb()
    .prepare('SELECT * FROM physicians ORDER BY name')
    .all() as Physician[];

  return (
    <main className="max-w-5xl mx-auto px-4 py-10">
      <div className="mb-8">
        <h1 className="text-3xl font-bold text-slate-900">Book an Appointment</h1>
        <p className="mt-1 text-slate-500">Choose a physician to see available times.</p>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        {physicians.map((p) => (
          <div
            key={p.id}
            className="bg-white border border-slate-200 rounded-xl p-6 flex flex-col gap-4 hover:border-blue-300 hover:shadow-sm transition-all"
          >
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-full bg-blue-100 flex items-center justify-center text-blue-700 font-semibold text-lg shrink-0">
                {initials(p.name)}
              </div>
              <div>
                <p className="font-semibold text-slate-900">{p.name}</p>
                <span
                  className={`inline-block text-xs font-medium px-2 py-0.5 rounded-full mt-0.5 ${SPECIALTY_COLORS[p.specialty] ?? 'bg-slate-100 text-slate-600'}`}
                >
                  {p.specialty}
                </span>
              </div>
            </div>

            <p className="text-sm text-slate-500 leading-relaxed">{p.bio}</p>

            <Link
              href={`/book/${p.id}`}
              className="mt-auto inline-flex items-center justify-center px-4 py-2 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 transition-colors"
            >
              Book Appointment
            </Link>
          </div>
        ))}
      </div>
    </main>
  );
}
