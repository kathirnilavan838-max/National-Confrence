import { Menu, X } from 'lucide-react';
import { useState } from 'react';

interface NavbarProps {
  onOpenAdmin: () => void;
  isAdminLoggedIn: boolean;
}

export function Navbar({ onOpenAdmin, isAdminLoggedIn }: NavbarProps) {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handleNavClick = () => {
    setMobileMenuOpen(false);
  };

  return (
    <header className="sticky top-0 z-40 bg-[#FAF9F6]/95 backdrop-blur-sm border-b border-stone-200/80 no-print">
      <div className="grid grid-cols-4 h-1 w-full" aria-hidden="true">
        <div className="bg-blue-700" />
        <div className="bg-emerald-600" />
        <div className="bg-rose-600" />
        <div className="bg-amber-500" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between gap-8">
        <a
          href="#top"
          className="font-display text-lg sm:text-xl font-bold tracking-tight text-stone-900 whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 rounded"
        >
          National Conference
        </a>

        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-6 text-sm font-medium text-stone-600"
        >
          <a
            href="#register"
            className="hover:text-stone-950 hover:underline underline-offset-4 decoration-blue-700 decoration-2 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Registration
          </a>
          <a
            href="#paper-upload"
            className="hover:text-stone-950 hover:underline underline-offset-4 decoration-emerald-600 decoration-2 transition-colors whitespace-nowrap shrink-0 py-1"
          >
            Paper Upload
          </a>
          <button
            type="button"
            onClick={onOpenAdmin}
            className="hover:text-stone-950 hover:underline underline-offset-4 decoration-amber-600 decoration-2 transition-colors whitespace-nowrap shrink-0 py-1 cursor-pointer"
          >
            {isAdminLoggedIn ? 'Admin Dashboard' : 'Admin Login'}
          </button>
        </nav>

        <div className="flex items-center gap-3 shrink-0">
          <a
            href="#register"
            className="hidden sm:inline-flex items-center justify-center px-4 py-2 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
          >
            Register Now
          </a>

          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close menu' : 'Open menu'}
            className="md:hidden inline-flex items-center justify-center w-11 h-11 rounded-lg border border-stone-200 text-stone-700 hover:bg-stone-100 transition-colors"
          >
            {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
          </button>
        </div>
      </div>

      {mobileMenuOpen && (
        <div className="md:hidden border-t border-stone-200 bg-[#FAF9F6] px-4 py-4 space-y-2">
          <nav className="flex flex-col gap-1 text-base font-medium text-stone-700">
            <a
              href="#register"
              onClick={handleNavClick}
              className="py-2.5 px-3 rounded-lg hover:bg-stone-100 whitespace-nowrap"
            >
              Registration
            </a>
            <a
              href="#paper-upload"
              onClick={handleNavClick}
              className="py-2.5 px-3 rounded-lg hover:bg-stone-100 whitespace-nowrap"
            >
              Paper Upload
            </a>
            <button
              type="button"
              onClick={() => {
                setMobileMenuOpen(false);
                onOpenAdmin();
              }}
              className="text-left py-2.5 px-3 rounded-lg hover:bg-stone-100 whitespace-nowrap"
            >
              {isAdminLoggedIn ? 'Admin Dashboard' : 'Admin Login'}
            </button>
          </nav>
          <a
            href="#register"
            onClick={handleNavClick}
            className="mt-2 w-full inline-flex items-center justify-center px-4 py-3 text-sm font-semibold text-white bg-blue-700 rounded-lg hover:bg-blue-800 transition-colors"
          >
            Register Now
          </a>
        </div>
      )}
    </header>
  );
}
