import { getDb } from '@/lib/db';
import Link from 'next/link';

export const dynamic = 'force-dynamic';

interface Physician {
  id: number;
  name: string;
  specialty: string;
  bio: string;
}

const SPECIALTY_STYLES: Record<string, { accent: string; badge: string; avatar: string }> = {
  'Family Medicine':   { accent: 'border-t-blue-500',   badge: 'bg-blue-50 text-blue-700',   avatar: 'bg-blue-100 text-blue-700' },
  'Internal Medicine': { accent: 'border-t-violet-500', badge: 'bg-violet-50 text-violet-700', avatar: 'bg-violet-100 text-violet-700' },
  'Pediatrics':        { accent: 'border-t-emerald-500', badge: 'bg-emerald-50 text-emerald-700', avatar: 'bg-emerald-100 text-emerald-700' },
  'Cardiology':        { accent: 'border-t-rose-500',   badge: 'bg-rose-50 text-rose-700',   avatar: 'bg-rose-100 text-rose-700' },
};

const DEFAULT_STYLE = { accent: 'border-t-slate-400', badge: 'bg-slate-100 text-slate-600', avatar: 'bg-slate-100 text-slate-600' };

function initials(name: string) {
  const parts = name.replace('Dr. ', '').split(' ');
  return parts.map((p) => p[0]).join('').slice(0, 2);
}

export default function Home() {
  const physicians = getDb()
    .prepare('SELECT * FROM physicians ORDER BY specialty, name')
    .all() as Physician[];

  return (
    <div>
      {/* Hero */}
      <div className="bg-white border-b border-slate-100">
        <div className="max-w-5xl mx-auto px-4 py-12">
          <p className="text-sm font-medium text-blue-600 mb-3">Patient Portal</p>
          <h1 className="text-4xl font-bold text-slate-900 tracking-tight max-w-xl">
            Book an appointment with a physician
          </h1>
          <p className="mt-3 text-slate-500 max-w-lg">
            Choose a physician below and select a time that works for you. Appointments are reviewed and confirmed within one business day.
          </p>
          <div className="mt-6 flex items-center gap-5 text-sm text-slate-400">
            <span className="flex items-center gap-1.5">
              <span className="w-2 h-2 rounded-full bg-emerald-400 inline-block"></span>
              {physicians.length} physicians available
            </span>
            <span>30-minute slots</span>
            <span>No account required</span>
          </div>
        </div>
      </div>

      {/* Physician grid */}
      <div className="max-w-5xl mx-auto px-4 py-8">
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {physicians.map((p) => {
            const style = SPECIALTY_STYLES[p.specialty] ?? DEFAULT_STYLE;
            return (
              <div
                key={p.id}
                className={`bg-white border border-slate-200 border-t-4 ${style.accent} rounded-xl shadow-sm hover:shadow-md transition-all flex flex-col`}
              >
                <div className="p-6 flex flex-col gap-4 flex-1">
                  <div className="flex items-center gap-3">
                    <div className={`w-11 h-11 rounded-full flex items-center justify-center font-semibold text-sm shrink-0 ${style.avatar}`}>
                      {initials(p.name)}
                    </div>
                    <div>
                      <p className="font-semibold text-slate-900">{p.name}</p>
                      <span className={`inline-block text-xs font-medium px-2 py-0.5 rounded-full mt-0.5 ${style.badge}`}>
                        {p.specialty}
                      </span>
                    </div>
                  </div>
                  <p className="text-sm text-slate-500 leading-relaxed line-clamp-2">{p.bio}</p>
                </div>
                <div className="px-6 pb-6">
                  <Link
                    href={`/book/${p.id}`}
                    className="block w-full text-center px-4 py-2.5 bg-blue-600 text-white text-sm font-medium rounded-lg hover:bg-blue-700 active:bg-blue-800 transition-colors"
                  >
                    Book Appointment
                  </Link>
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}
