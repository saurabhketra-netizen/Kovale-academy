import { Menu, X } from 'lucide-react';
import { useState } from 'react';
import { useAuth } from '../context/AuthContext.tsx';
import type { AppRoute } from '../lib/types.ts';

interface NavbarProps {
  route: AppRoute;
  onNavigate: (next: AppRoute) => void;
  siteName?: string;
}

export function Navbar({ route, onNavigate, siteName = 'Kovale Academy' }: NavbarProps) {
  const { user, profile, isAdmin, logout } = useAuth();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navigate = (next: AppRoute) => {
    setMobileOpen(false);
    onNavigate(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const linkClass = (active: boolean) =>
    `whitespace-nowrap shrink-0 text-sm transition-colors duration-150 ${
      active
        ? 'text-[#0F172A] font-semibold underline underline-offset-8 decoration-[#1E3A8A] decoration-2'
        : 'text-slate-600 font-medium hover:text-[#0F172A]'
    }`;

  return (
    <header className="sticky top-0 z-40 bg-[#FAFAFA]/95 backdrop-blur-sm border-b border-slate-200">
      <div className="max-w-[1200px] mx-auto px-6 h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-element brand wordmark */}
        <button
          type="button"
          onClick={() => navigate({ page: 'home' })}
          className="font-display text-xl font-semibold tracking-tight text-[#0F172A] whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E3A8A] rounded-sm"
        >
          {siteName}
        </button>

        {/* Zone 2: 4–5 concise single-line text nav links */}
        <nav className="hidden md:flex items-center gap-6" aria-label="Primary navigation">
          <button
            type="button"
            onClick={() => navigate({ page: 'courses' })}
            className={linkClass(route.page === 'courses' || route.page === 'course-detail')}
          >
            Courses
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'pricing' })}
            className={linkClass(route.page === 'pricing')}
          >
            Pricing
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'about' })}
            className={linkClass(route.page === 'about')}
          >
            About
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'contact' })}
            className={linkClass(route.page === 'contact')}
          >
            Contact
          </button>
          {user && (
            <button
              type="button"
              onClick={() =>
                navigate(isAdmin ? { page: 'admin', tab: 'analytics' } : { page: 'dashboard', tab: 'overview' })
              }
              className={linkClass(route.page === 'dashboard' || route.page === 'admin' || route.page === 'learn')}
            >
              {isAdmin ? 'Admin' : 'Dashboard'}
            </button>
          )}
        </nav>

        {/* Zone 3: 1 primary action */}
        <div className="hidden md:flex items-center shrink-0">
          {user ? (
            <button
              type="button"
              onClick={async () => {
                await logout();
                navigate({ page: 'home' });
              }}
              className="px-4 py-2 text-xs font-medium text-slate-700 bg-white border border-slate-300 rounded-lg hover:bg-slate-50 transition-colors whitespace-nowrap shrink-0"
              title={profile?.email || user.email || ''}
            >
              Sign out
            </button>
          ) : (
            <button
              type="button"
              onClick={() => navigate({ page: 'auth', mode: 'login' })}
              className="px-4 py-2 text-xs font-medium text-white bg-[#1E3A8A] rounded-lg hover:bg-[#1E40AF] transition-colors whitespace-nowrap shrink-0"
            >
              Sign in
            </button>
          )}
        </div>

        {/* Mobile menu trigger */}
        <button
          type="button"
          className="md:hidden p-2 -mr-2 text-slate-700 hover:text-slate-900"
          aria-label={mobileOpen ? 'Close navigation menu' : 'Open navigation menu'}
          onClick={() => setMobileOpen((prev) => !prev)}
        >
          {mobileOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
        </button>
      </div>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="md:hidden border-t border-slate-200 bg-white px-6 py-4 space-y-2">
          <button
            type="button"
            onClick={() => navigate({ page: 'courses' })}
            className="block w-full text-left py-2.5 text-sm font-medium text-slate-700"
          >
            Courses
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'pricing' })}
            className="block w-full text-left py-2.5 text-sm font-medium text-slate-700"
          >
            Pricing
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'about' })}
            className="block w-full text-left py-2.5 text-sm font-medium text-slate-700"
          >
            About
          </button>
          <button
            type="button"
            onClick={() => navigate({ page: 'contact' })}
            className="block w-full text-left py-2.5 text-sm font-medium text-slate-700"
          >
            Contact
          </button>
          {user && (
            <>
              <button
                type="button"
                onClick={() => navigate({ page: 'dashboard', tab: 'overview' })}
                className="block w-full text-left py-2.5 text-sm font-medium text-slate-700"
              >
                Student Dashboard
              </button>
              {isAdmin && (
                <button
                  type="button"
                  onClick={() => navigate({ page: 'admin', tab: 'analytics' })}
                  className="block w-full text-left py-2.5 text-sm font-medium text-[#1E3A8A]"
                >
                  Admin Console
                </button>
              )}
            </>
          )}
          <div className="pt-3 border-t border-slate-100">
            {user ? (
              <button
                type="button"
                onClick={async () => {
                  await logout();
                  navigate({ page: 'home' });
                }}
                className="w-full py-2.5 text-sm font-medium text-slate-700 border border-slate-300 rounded-lg"
              >
                Sign out
              </button>
            ) : (
              <button
                type="button"
                onClick={() => navigate({ page: 'auth', mode: 'login' })}
                className="w-full py-2.5 text-sm font-medium text-white bg-[#1E3A8A] rounded-lg"
              >
                Sign in
              </button>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
