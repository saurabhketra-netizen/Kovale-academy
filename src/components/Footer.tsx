import type { AppRoute } from '../lib/types.ts';

interface FooterProps {
  onNavigate: (next: AppRoute) => void;
  siteName?: string;
  supportEmail?: string;
}

export function Footer({
  onNavigate,
  siteName = 'Kovale Academy',
  supportEmail = 'support@kovaleacademy.edu',
}: FooterProps) {
  const go = (next: AppRoute) => {
    onNavigate(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="border-t border-slate-200 bg-white mt-24">
      <div className="max-w-[1200px] mx-auto px-6 py-16 grid grid-cols-1 md:grid-cols-4 gap-10">
        <div className="md:col-span-2 space-y-3">
          <div className="font-display text-lg font-semibold text-[#0F172A]">{siteName}</div>
          <p className="text-sm text-slate-600 max-w-sm leading-relaxed">
            Structured courses in software architecture, applied analytics, design systems, and cloud security taught by practicing engineers.
          </p>
          <p className="text-xs text-slate-500 pt-1">{supportEmail}</p>
        </div>

        <div className="space-y-3">
          <div className="text-xs font-semibold text-slate-900">Curriculum</div>
          <ul className="space-y-2 text-sm text-slate-600">
            <li>
              <button type="button" onClick={() => go({ page: 'courses' })} className="hover:text-slate-900 transition-colors">
                All Courses
              </button>
            </li>
            <li>
              <button type="button" onClick={() => go({ page: 'pricing' })} className="hover:text-slate-900 transition-colors">
                Pricing & Licenses
              </button>
            </li>
            <li>
              <button type="button" onClick={() => go({ page: 'dashboard', tab: 'courses' })} className="hover:text-slate-900 transition-colors">
                My Learning
              </button>
            </li>
          </ul>
        </div>

        <div className="space-y-3">
          <div className="text-xs font-semibold text-slate-900">Academy</div>
          <ul className="space-y-2 text-sm text-slate-600">
            <li>
              <button type="button" onClick={() => go({ page: 'about' })} className="hover:text-slate-900 transition-colors">
                About Us
              </button>
            </li>
            <li>
              <button type="button" onClick={() => go({ page: 'contact' })} className="hover:text-slate-900 transition-colors">
                Contact & Support
              </button>
            </li>
            <li>
              <button type="button" onClick={() => go({ page: 'auth', mode: 'login' })} className="hover:text-slate-900 transition-colors">
                Student Sign In
              </button>
            </li>
          </ul>
        </div>
      </div>

      <div className="border-t border-slate-100">
        <div className="max-w-[1200px] mx-auto px-6 py-5 flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-slate-500">
          <span>© {new Date().getFullYear()} {siteName}. All rights reserved.</span>
          <span>Secure payments verified server-side via Razorpay</span>
        </div>
      </div>
    </footer>
  );
}
