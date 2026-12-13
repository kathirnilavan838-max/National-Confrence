interface FooterProps {
  onOpenAdmin: () => void;
}

export function Footer({ onOpenAdmin }: FooterProps) {
  return (
    <footer className="bg-stone-950 text-stone-300 no-print">
      <div className="grid grid-cols-4 h-1.5 w-full" aria-hidden="true">
        <div className="bg-blue-600" />
        <div className="bg-emerald-500" />
        <div className="bg-rose-500" />
        <div className="bg-amber-400" />
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 pb-8 border-b border-stone-800">
          <div className="md:col-span-5">
            <p className="font-display text-2xl font-bold text-white tracking-tight">
              National Conference 2027
            </p>
            <p className="mt-2.5 text-sm text-stone-400 leading-relaxed max-w-sm">
              Official delegate registration and paper presentation submission portal with automatic email confirmation.
            </p>
          </div>

          <div className="md:col-span-3 space-y-2 text-sm">
            <p className="font-semibold text-white">Portal Sections</p>
            <ul className="space-y-1.5 text-stone-400">
              <li>
                <a href="#register" className="hover:text-white transition-colors">
                  Registration Details
                </a>
              </li>
              <li>
                <a href="#paper-upload" className="hover:text-white transition-colors">
                  Paper Presentation Upload
                </a>
              </li>
              <li>
                <button
                  type="button"
                  onClick={onOpenAdmin}
                  className="hover:text-white transition-colors cursor-pointer"
                >
                  Admin Login
                </button>
              </li>
            </ul>
          </div>

          <div className="md:col-span-4 space-y-2 text-sm">
            <p className="font-semibold text-white">Secretariat Desk</p>
            <p className="text-stone-400">
              National Convention Center · March 18–20, 2027
            </p>
            <p className="text-stone-400">
              Email: secretariat@nationalconference.org
            </p>
          </div>
        </div>

        <div className="pt-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-stone-500">
          <p>&copy; 2027 National Conference Secretariat. All rights reserved.</p>
          <p>Delegate Registration &amp; Paper Submission Portal</p>
        </div>
      </div>
    </footer>
  );
}
