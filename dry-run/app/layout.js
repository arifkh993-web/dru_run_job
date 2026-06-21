import './globals.css';

export const metadata = {
  title: 'Dry Run — Job Readiness Platform',
  description: "Find what's missing. Practice until it isn't.",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body className="bg-slate-950 text-slate-100 min-h-screen">
        <nav className="border-b border-slate-800 px-6 py-4 flex items-center justify-between">
          <a href="/" className="font-semibold text-lg tracking-tight">
            Dry Run
          </a>
          <div className="flex gap-6 text-sm text-slate-400">
            <a href="/" className="hover:text-slate-100">
              Home
            </a>
            <a href="/dashboard" className="hover:text-slate-100">
              Dashboard
            </a>
          </div>
        </nav>
        <main className="max-w-4xl mx-auto px-6 py-10">{children}</main>
      </body>
    </html>
  );
}
