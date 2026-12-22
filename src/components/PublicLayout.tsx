import React, { useState } from 'react';
import { Menu, X } from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandMark, SaceCricosEmblem } from './BrandMark';
import { PWAInstallButton } from './PWAInstallButton';
import { SaceDualBar } from './BrochureMotifs';

export const PublicLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const { route, navigate, firebaseUser, isAdmin, isSuperAdmin } = useApp();
  const [mobileOpen, setMobileOpen] = useState(false);

  const navItems: { label: string; active: boolean; onClick: () => void }[] = [
    { label: 'Courses', active: route.view === 'courses' || route.view === 'course-detail', onClick: () => navigate({ view: 'courses' }) },
    { label: 'Assessment', active: route.view === 'assessment', onClick: () => navigate({ view: 'assessment' }) },
    { label: 'IELTS & PTE', active: route.view === 'ielts-info' || route.view === 'pte-info', onClick: () => navigate({ view: 'ielts-info' }) },
    { label: 'Trainers', active: route.view === 'trainers', onClick: () => navigate({ view: 'trainers' }) },
    { label: 'About', active: route.view === 'about', onClick: () => navigate({ view: 'about' }) },
  ];

  const primaryAction = () => {
    if (firebaseUser) navigate({ view: 'dashboard', tab: 'home' });
    else navigate({ view: 'login' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-white text-[#1C1524]">
      <header className="sticky top-0 z-40 h-18 border-b border-[#E4DCEB] bg-white/98 backdrop-blur-sm">
        <div className="mx-auto flex h-full max-w-7xl items-center justify-between gap-6 px-4 sm:px-6 lg:px-8 py-2">
          <BrandMark onClick={() => navigate({ view: 'home' })} imgClassName="h-9 sm:h-11 w-auto object-contain" />

          <nav className="hidden md:flex items-center gap-7 text-sm font-medium text-[#5C5366]">
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={item.onClick}
                className={`whitespace-nowrap shrink-0 py-1 transition-colors border-b-2 ${
                  item.active
                    ? 'text-[#520380] border-[#E8A322] font-semibold'
                    : 'border-transparent hover:text-[#520380]'
                }`}
              >
                {item.label}
              </button>
            ))}
          </nav>

          <div className="flex items-center gap-3 shrink-0">
            {isAdmin && (
              <button
                type="button"
                onClick={() => navigate({ view: 'admin-workspace' })}
                className="hidden lg:inline-flex items-center justify-center rounded-lg border border-[#E8A322] bg-[#FFF8E6] px-3.5 py-2 text-xs font-semibold text-[#520380] hover:bg-[#FFB025]/30 transition-colors whitespace-nowrap shrink-0"
              >
                {isSuperAdmin ? 'Superadmin' : 'Admin'}
              </button>
            )}
            <button
              type="button"
              onClick={primaryAction}
              className="hidden sm:inline-flex items-center justify-center rounded-lg bg-[#520380] px-4 py-2 text-sm font-medium text-white hover:bg-[#3E0261] transition-colors whitespace-nowrap shrink-0"
            >
              {firebaseUser ? 'Dashboard' : 'Sign In'}
            </button>
            <button
              type="button"
              onClick={() => setMobileOpen((v) => !v)}
              className="inline-flex md:hidden items-center justify-center h-10 w-10 rounded-lg border border-[#E4DCEB] text-[#1C1524]"
              aria-label="Toggle menu"
            >
              {mobileOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
            </button>
          </div>
        </div>

        {mobileOpen && (
          <div className="md:hidden border-b border-[#E4DCEB] bg-white px-4 py-4 space-y-2 shadow-sm">
            {navItems.map((item) => (
              <button
                key={item.label}
                type="button"
                onClick={() => {
                  item.onClick();
                  setMobileOpen(false);
                }}
                className="block w-full text-left py-2.5 text-sm font-medium text-[#1C1524] hover:text-[#520380]"
              >
                {item.label}
              </button>
            ))}
            <button
              type="button"
              onClick={() => {
                navigate({ view: 'contact' });
                setMobileOpen(false);
              }}
              className="block w-full text-left py-2.5 text-sm font-medium text-[#1C1524] hover:text-[#520380]"
            >
              Contact
            </button>
            {isAdmin && (
              <button
                type="button"
                onClick={() => {
                  navigate({ view: 'admin-workspace' });
                  setMobileOpen(false);
                }}
                className="block w-full text-left py-2.5 text-sm font-semibold text-[#520380]"
              >
                {isSuperAdmin ? 'Superadmin Console' : 'Admin Console'}
              </button>
            )}
            <div className="pt-2 border-t border-[#E4DCEB] flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => {
                  primaryAction();
                  setMobileOpen(false);
                }}
                className="flex-1 rounded-lg bg-[#520380] px-4 py-2.5 text-sm font-medium text-white"
              >
                {firebaseUser ? 'Open Dashboard' : 'Sign In'}
              </button>
              {!firebaseUser && (
                <button
                  type="button"
                  onClick={() => {
                    navigate({ view: 'register' });
                    setMobileOpen(false);
                  }}
                  className="flex-1 rounded-lg border border-[#E4DCEB] px-4 py-2.5 text-sm font-medium text-[#1C1524]"
                >
                  Register
                </button>
              )}
            </div>
          </div>
        )}
      </header>

      <main className="flex-1">{children}</main>

      <footer className="bg-white border-t border-[#E4DCEB]">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 py-12">
          {/* Brochure Page 12 Signature Brand Strip */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pb-10 border-b border-[#E4DCEB]">
            <BrandMark onClick={() => navigate({ view: 'home' })} imgClassName="h-12 sm:h-16 w-auto object-contain" />
            <div className="flex items-center gap-4">
              <SaceCricosEmblem className="h-20 sm:h-24 w-auto object-contain" />
            </div>
          </div>

          <div className="mt-10 grid grid-cols-1 md:grid-cols-4 gap-10">
            <div className="space-y-3 md:col-span-1">
              <h3 className="font-display text-sm font-bold text-[#520380]">Address</h3>
              <p className="text-sm text-[#1C1524] leading-relaxed">
                Woodards House, Level 1, 47 Waymouth Street, Adelaide SA 5000, Australia
              </p>
              <p className="text-xs text-[#5C5366] leading-relaxed">
                <strong className="text-[#520380]">Telephone:</strong> +61 8 8410 5222<br />
                <strong className="text-[#520380]">Email:</strong> registrar@sacecoll.sa.edu.au<br />
                <strong className="text-[#520380]">Website:</strong> www.sace.edu.au<br />
                ABN: 32 008 156 161 · CRICOS: 00094M
              </p>
              <div className="pt-1">
                <PWAInstallButton />
              </div>
            </div>

              <div>
                <h3 className="font-display text-sm font-semibold text-[#1C1524]">Programmes</h3>
                <ul className="mt-3 space-y-2 text-sm text-[#5C5366]">
                  <li><button type="button" onClick={() => navigate({ view: 'courses' })} className="hover:text-[#520380]">All Courses</button></li>
                  <li><button type="button" onClick={() => navigate({ view: 'assessment' })} className="hover:text-[#520380]">English Assessment</button></li>
                  <li><button type="button" onClick={() => navigate({ view: 'ielts-info' })} className="hover:text-[#520380]">IELTS Preparation</button></li>
                  <li><button type="button" onClick={() => navigate({ view: 'pte-info' })} className="hover:text-[#520380]">PTE Preparation</button></li>
                </ul>
              </div>

              <div>
                <h3 className="font-display text-sm font-semibold text-[#1C1524]">Community</h3>
                <ul className="mt-3 space-y-2 text-sm text-[#5C5366]">
                  <li><button type="button" onClick={() => navigate({ view: 'trainers' })} className="hover:text-[#520380]">Trainers Directory</button></li>
                  <li><button type="button" onClick={() => navigate({ view: 'verify-cert' })} className="hover:text-[#520380]">Verify Certificate</button></li>
                  <li><button type="button" onClick={() => navigate({ view: 'about' })} className="hover:text-[#520380]">About SACE</button></li>
                  <li><button type="button" onClick={() => navigate({ view: 'contact' })} className="hover:text-[#520380]">Contact Us</button></li>
                </ul>
              </div>

              <div>
                <h3 className="font-display text-sm font-semibold text-[#1C1524]">Portals</h3>
                <ul className="mt-3 space-y-2 text-sm text-[#5C5366]">
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate(firebaseUser ? { view: 'dashboard', tab: 'home' } : { view: 'login' })}
                      className="hover:text-[#520380]"
                    >
                      Student Dashboard
                    </button>
                  </li>
                  <li>
                    <button
                      type="button"
                      onClick={() => navigate(firebaseUser ? { view: 'trainer-workspace' } : { view: 'login' })}
                      className="hover:text-[#520380]"
                    >
                      Trainer Workspace
                    </button>
                  </li>
                  {isAdmin && (
                    <li>
                      <button
                        type="button"
                        onClick={() => navigate({ view: 'admin-workspace' })}
                        className="font-semibold text-[#520380] hover:underline"
                      >
                        {isSuperAdmin ? 'Superadmin Console' : 'SACE Admin Console'}
                      </button>
                    </li>
                  )}
                </ul>
              </div>
            </div>

        <div className="mt-10 pt-6 border-t border-[#E4DCEB] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-3 text-xs text-[#5C5366]">
            <span>© {new Date().getFullYear()} South Australian College of English (Est. 1987). Official site: sace.edu.au</span>
            <span>Mock test scores and AI feedback are study estimates, not official exam certifications.</span>
          </div>
        </div>
        <SaceDualBar />
      </footer>
    </div>
  );
};
