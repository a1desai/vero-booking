import type { Metadata } from 'next';
import Link from 'next/link';
import './globals.css';

export const metadata: Metadata = {
  title: 'Vero Booking',
  description: 'Patient appointment booking',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="min-h-screen bg-slate-50 text-slate-900 antialiased">
        <nav className="border-b border-slate-200 bg-white">
          <div className="max-w-5xl mx-auto px-4 h-14 flex items-center justify-between">
            <Link href="/" className="text-lg font-bold tracking-tight">
              Vero <span className="text-blue-600">Booking</span>
            </Link>
            <Link
              href="/admin"
              className="text-sm text-slate-500 hover:text-slate-900 transition-colors"
            >
              Admin
            </Link>
          </div>
        </nav>
        {children}
      </body>
    </html>
  );
}
