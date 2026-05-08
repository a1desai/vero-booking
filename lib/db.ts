import Database from 'better-sqlite3';
import path from 'path';

declare global {
  // eslint-disable-next-line no-var
  var __db: Database.Database | undefined;
}

export function getDb(): Database.Database {
  if (!global.__db) {
    const db = new Database(path.join(process.cwd(), 'booking.db'));
    db.pragma('journal_mode = WAL');
    db.pragma('foreign_keys = ON');

    db.exec(`
      CREATE TABLE IF NOT EXISTS physicians (
        id   INTEGER PRIMARY KEY AUTOINCREMENT,
        name TEXT NOT NULL,
        specialty TEXT NOT NULL,
        bio  TEXT NOT NULL
      );

      CREATE TABLE IF NOT EXISTS time_slots (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        physician_id INTEGER NOT NULL REFERENCES physicians(id) ON DELETE CASCADE,
        datetime     TEXT NOT NULL,
        is_available INTEGER NOT NULL DEFAULT 1
      );

      CREATE TABLE IF NOT EXISTS bookings (
        id           INTEGER PRIMARY KEY AUTOINCREMENT,
        slot_id      INTEGER NOT NULL REFERENCES time_slots(id),
        patient_name TEXT NOT NULL,
        patient_dob  TEXT NOT NULL,
        reason       TEXT NOT NULL,
        status       TEXT NOT NULL DEFAULT 'pending'
                       CHECK(status IN ('pending','confirmed','cancelled')),
        created_at   TEXT NOT NULL DEFAULT (datetime('now'))
      );
    `);

    const count = (db.prepare('SELECT COUNT(*) as c FROM physicians').get() as { c: number }).c;
    if (count === 0) seedDatabase(db);

    global.__db = db;
  }
  return global.__db;
}

function slotsForPhysician(physicianId: number) {
  const slots: { physician_id: number; datetime: string }[] = [];
  const now = new Date();

  for (let dayOffset = 1; dayOffset <= 14; dayOffset++) {
    const date = new Date(now);
    date.setDate(now.getDate() + dayOffset);
    if (date.getDay() === 0 || date.getDay() === 6) continue;

    for (let h = 9; h <= 16; h++) {
      for (const m of [0, 30]) {
        if (h === 16 && m === 30) continue;
        const d = new Date(date);
        d.setHours(h, m, 0, 0);
        slots.push({ physician_id: physicianId, datetime: d.toISOString() });
      }
    }
  }
  return slots;
}

function seedDatabase(db: Database.Database) {
  const physicians = [
    { name: 'Dr. Sarah Chen',    specialty: 'Family Medicine',    bio: 'Over 15 years in primary care, focused on preventive health and chronic disease management.' },
    { name: 'Dr. James Okafor', specialty: 'Internal Medicine',  bio: 'Specialist in complex adult diagnoses and management of multi-system disease.' },
    { name: 'Dr. Maria Santos', specialty: 'Pediatrics',         bio: 'Dedicated to the health and development of children from newborns through adolescence.' },
    { name: 'Dr. David Kim',    specialty: 'Cardiology',         bio: 'Expert in cardiovascular health, preventive cardiology, and heart disease treatment.' },
  ];

  const insPhysician = db.prepare('INSERT INTO physicians (name, specialty, bio) VALUES (?, ?, ?)');
  const insSlot      = db.prepare('INSERT INTO time_slots (physician_id, datetime) VALUES (?, ?)');
  const insBooking   = db.prepare(`
    INSERT INTO bookings (slot_id, patient_name, patient_dob, reason, status)
    VALUES (?, ?, ?, ?, ?)
  `);

  db.transaction(() => {
    const physicianIds: number[] = [];
    for (const p of physicians) {
      physicianIds.push(insPhysician.run(p.name, p.specialty, p.bio).lastInsertRowid as number);
    }

    const slotIdsByPhysician: number[][] = [];
    for (const pid of physicianIds) {
      const ids: number[] = [];
      for (const s of slotsForPhysician(pid)) {
        ids.push(insSlot.run(s.physician_id, s.datetime).lastInsertRowid as number);
      }
      slotIdsByPhysician.push(ids);
    }

    const samples = [
      { pidIdx: 0, slotIdx: 0, name: 'Alice Johnson', dob: '1990-03-15', reason: 'Annual physical exam',        status: 'confirmed' },
      { pidIdx: 0, slotIdx: 2, name: 'Bob Martinez',  dob: '1985-07-22', reason: 'Persistent cough and fatigue', status: 'pending'   },
      { pidIdx: 1, slotIdx: 0, name: 'Carol White',   dob: '1978-11-08', reason: 'Blood pressure follow-up',    status: 'pending'   },
      { pidIdx: 2, slotIdx: 1, name: 'Danny Lee',     dob: '2015-02-14', reason: 'Routine vaccination',         status: 'cancelled' },
    ];

    for (const s of samples) {
      const slotId = slotIdsByPhysician[s.pidIdx][s.slotIdx];
      insBooking.run(slotId, s.name, s.dob, s.reason, s.status);
      if (s.status !== 'cancelled') {
        db.prepare('UPDATE time_slots SET is_available = 0 WHERE id = ?').run(slotId);
      }
    }
  })();
}
