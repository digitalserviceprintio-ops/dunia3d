import React from 'react';
import { Menu, X } from 'lucide-react';
import type { AppRoute, Profile } from '../../types';
import { soundEngine } from '../../lib/audio/soundEngine';
import { PWAInstallButton } from './PWAInstallButton';

interface TopNavBarProps {
  currentRoute: AppRoute;
  onNavigate: (route: AppRoute) => void;
  authUser: Profile | null;
}

export const TopNavBar: React.FC<TopNavBarProps> = ({ currentRoute, onNavigate, authUser }) => {
  const [mobileOpen, setMobileOpen] = React.useState(false);

  const navItems: Array<{ label: string; route: AppRoute }> = [
    { label: 'Beranda', route: '/child' },
    { label: 'Dunia 3D', route: '/world' },
    { label: 'Belajar', route: '/learning' },
    { label: 'Menggambar', route: '/drawing' },
    { label: 'Bintang', route: '/rewards' },
  ];

  const handleGo = (route: AppRoute) => {
    soundEngine.playPop();
    setMobileOpen(false);
    onNavigate(route);
  };

  if (!authUser) {
    return (
      <header className="sticky top-0 z-40 border-b border-sky-100 bg-white/95">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 py-3.5">
          <button
            type="button"
            onClick={() => handleGo('/')}
            className="font-display text-xl font-bold tracking-tight text-sky-600 whitespace-nowrap shrink-0"
          >
            Dunia Ceria 3D 2R
          </button>
          <div className="flex items-center gap-2">
            <PWAInstallButton variant="compact" />
            <button
              type="button"
              onClick={() => handleGo('/')}
              className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-50"
            >
              Halaman Awal
            </button>
          </div>
        </div>
      </header>
    );
  }

  const primaryRoute: AppRoute = authUser.role === 'admin' ? '/admin' : '/parent';
  const primaryLabel = authUser.role === 'admin' ? 'Panel Admin' : 'Orang Tua';

  return (
    <header className="sticky top-0 z-40 border-b border-sky-100 bg-white/95">
      <div className="mx-auto flex max-w-7xl items-center justify-between gap-8 px-4 sm:px-6 py-3.5">
        {/* Zone 1: Single-line Brand Title */}
        <button
          type="button"
          onClick={() => handleGo('/child')}
          className="font-display text-xl font-bold tracking-tight text-sky-600 whitespace-nowrap shrink-0"
        >
          Dunia Ceria 3D 2R
        </button>

        {/* Zone 2: 5 concise single-line text links */}
        <nav className="hidden md:flex items-center gap-6 text-sm font-semibold text-slate-600">
          {navItems.map((item) => {
            const active =
              currentRoute === item.route ||
              (item.route === '/learning' && currentRoute.startsWith('/learning/'));
            return (
              <button
                key={item.route}
                type="button"
                onClick={() => handleGo(item.route)}
                className={`transition-colors whitespace-nowrap shrink-0 pb-0.5 ${
                  active
                    ? 'text-sky-600 border-b-2 border-sky-500'
                    : 'hover:text-slate-900'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: 1 Primary Action + Mobile Menu Trigger */}
        <div className="flex items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={() => handleGo(primaryRoute)}
            className="tactile-btn rounded-2xl bg-sky-500 px-4 py-2 text-xs sm:text-sm font-bold text-white hover:bg-sky-600 whitespace-nowrap shrink-0"
          >
            {primaryLabel}
          </button>

          <button
            type="button"
            onClick={() => setMobileOpen((v) => !v)}
            className="md:hidden rounded-xl border border-slate-200 p-2 text-slate-700"
            aria-label="Menu navigasi"
          >
            {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="md:hidden border-t border-slate-100 bg-white px-4 py-3 flex flex-wrap gap-2">
          {navItems.map((item) => (
            <button
              key={item.route}
              type="button"
              onClick={() => handleGo(item.route)}
              className={`rounded-xl px-3.5 py-2 text-sm font-bold ${
                currentRoute === item.route ? 'bg-sky-100 text-sky-800' : 'bg-slate-50 text-slate-700'
              }`}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => handleGo('/puzzle')}
            className="rounded-xl bg-slate-50 px-3.5 py-2 text-sm font-bold text-slate-700"
          >
            Puzzle
          </button>
          <button
            type="button"
            onClick={() => handleGo('/profile')}
            className="rounded-xl bg-slate-50 px-3.5 py-2 text-sm font-bold text-slate-700"
          >
            Profil Anak
          </button>
          <button
            type="button"
            onClick={() => handleGo('/settings')}
            className="rounded-xl bg-slate-50 px-3.5 py-2 text-sm font-bold text-slate-700"
          >
            Pengaturan
          </button>
          <div className="w-full pt-1">
            <PWAInstallButton variant="compact" />
          </div>
        </div>
      )}
    </header>
  );
};
