# Vero Booking

A patient appointment booking system built for the Vero co-op work sample.

## How to run

```bash
npm install
npm run dev
```

Open [http://localhost:3000](http://localhost:3000). No database setup required — the app auto-seeds on first run.

- **Patient flow:** `http://localhost:3000`
- **Admin view:** `http://localhost:3000/admin`
- **Booking status:** `http://localhost:3000/booking/[id]` (e.g. `http://localhost:3000/booking/1`)

## What I built

Three flows connected by a shared SQLite database:

**Patient flow**
1. Browse physicians (Family Medicine, Internal Medicine, Pediatrics, Cardiology)
2. Select a date and an available 30-minute time slot
3. Submit name, date of birth, and reason for visit → booking created with status `pending`
4. Receive a reference number (e.g. `#7`) and a link to check status later

**Booking status page**
- Patients can return to `/booking/[id]` at any time to see their current status (pending, confirmed, or cancelled)
- No account required — just the reference number from the confirmation screen

**Admin view**
- See all bookings across physicians in a table, filterable by status
- Confirm or cancel pending/confirmed bookings with one click
- Stat cards at the top double as filter tabs (All / Pending / Confirmed / Cancelled)
- Cancelling a booking makes that slot available again for patients

## Key technical decisions

**SQLite via `better-sqlite3` — zero infrastructure**  
The entire data layer is a single `booking.db` file in the project root. Anyone can clone and run with `npm run dev`. I used WAL mode for safer concurrent writes and foreign keys for referential integrity.

**Double-booking prevention in a transaction**  
The POST `/api/bookings` route checks slot availability and marks it unavailable in a single SQLite transaction. If two requests race for the same slot, the second gets a `409 Conflict` — this is enforced at the database level, not just the UI.

**Cancelled bookings free up slots**  
When an admin cancels a booking, the PATCH handler restores `is_available = 1` on that slot. This keeps the data consistent and means clinics don't lose appointment capacity from patient no-shows.

**Server Components for data fetching, Client Components for interaction**  
Pages load physician and slot data server-side (no client fetch waterfall), then hand off to Client Components only where state is needed (slot picker, form, admin actions). The split keeps initial load fast and avoids prop-drilling through the entire tree.

**Auto-seed on startup**  
Rather than a separate seed script, the database module checks if physicians exist and seeds if not. This means the README is genuinely two commands to a working demo.

## What I would improve with more time

- **Authentication** — patients shouldn't see each other's data, and the admin route should be protected. I'd add a simple session-based auth layer (or NextAuth) rather than leaving it open.
- **Email confirmations** — send patients a confirmation email when their booking status changes. Resend or Postmark would work well here with minimal setup.
- **Recurring availability** — right now slots are seeded once at startup for the next 14 days. A real system would have physicians set weekly availability patterns that generate slots on a rolling basis.
- **Optimistic UI on admin actions** — status updates currently wait for the server response before updating. Adding optimistic state updates would make the admin view feel faster.
- **Mobile polish** — the slot grid and table need more work at small breakpoints; I'd add horizontal scroll handling and a card-based layout for mobile admin views.
