import React from 'react';
import {
  Home,
  BookOpen,
  Calendar,
  Mic,
  FileCheck,
  Award,
  User,
  LogOut,
  Briefcase,
  Shield,
  ExternalLink,
} from 'lucide-react';
import { useApp } from '../context/AppContext';
import { BrandMark, SaceCricosEmblem } from './BrandMark';
import { PWAInstallButton } from './PWAInstallButton';
import { SaceDualBar, SaceSkylineAccent } from './BrochureMotifs';
import type { DashboardTab } from '../types';

export const DashboardLayout: React.FC<{
  activeTab: DashboardTab;
  children: React.ReactNode;
}> = ({ activeTab, children }) => {
  const { navigate, profile, isAdmin, isSuperAdmin, isTrainer, logout } = useApp();

  const navItems: { id: DashboardTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
    { id: 'home', label: 'Home', icon: Home },
    { id: 'courses', label: 'My Courses', icon: BookOpen },
    { id: 'planner', label: 'Planner', icon: Calendar },
    { id: 'practice', label: 'Practice', icon: Mic },
    { id: 'exams', label: 'IELTS & PTE', icon: FileCheck },
    { id: 'certificates', label: 'Certificates', icon: Award },
    { id: 'profile', label: 'Profile', icon: User },
  ];

  const mobileTabs = navItems.slice(0, 5);

  return (
    <div className="min-h-screen bg-[#FAF8FC] text-[#1C1524] flex flex-col lg:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:fixed lg:inset-y-0 border-r border-[#E4DCEB] bg-white shadow-[2px_0_16px_rgba(82,3,128,0.04)] overflow-hidden">
        <div className="h-[4px] w-full bg-[#E8A322]" />
        <div className="h-[6px] w-full bg-[#520380]" />
        <div className="flex-1 flex flex-col px-4 py-5 overflow-y-auto">
        <div className="px-1 pb-4 border-b border-[#E4DCEB]">
          <BrandMark onClick={() => navigate({ view: 'home' })} imgClassName="h-9 w-auto object-contain" />
        </div>

        <nav className="mt-5 flex-1 space-y-1">
          {navItems.map(({ id, label, icon: Icon }) => {
            const active = activeTab === id || (activeTab === 'player' && id === 'courses');
            return (
              <button
                key={id}
                type="button"
                onClick={() => navigate({ view: 'dashboard', tab: id })}
                className={`w-full flex items-center gap-3 rounded-xl px-3 py-2.5 text-sm transition-all whitespace-nowrap ${
                  active
                    ? 'bg-[#520380] text-white font-semibold shadow-sm border-l-4 border-[#E8A322]'
                    : 'text-[#5C5366] font-medium hover:bg-[#F6F0FA] hover:text-[#520380]'
                }`}
              >
                <Icon className={`h-4 w-4 shrink-0 ${active ? 'text-[#FFB025]' : ''}`} />
                {label}
              </button>
            );
          })}

          <div className="pt-5 mt-5 border-t border-[#E4DCEB] space-y-1">
            <button
              type="button"
              onClick={() => navigate({ view: 'courses' })}
              className="w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-[#5C5366] hover:bg-[#FAF9FC] hover:text-[#1C1524]"
            >
              <ExternalLink className="h-4 w-4 shrink-0" />
              Course Catalogue
            </button>
            {(isTrainer || !isAdmin) && (
              <button
                type="button"
                onClick={() => navigate({ view: 'trainer-workspace' })}
                className="w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm text-[#5C5366] hover:bg-[#FAF9FC] hover:text-[#1C1524]"
              >
                <Briefcase className="h-4 w-4 shrink-0" />
                Trainer Workspace
              </button>
            )}
            {isAdmin && (
              <button
                type="button"
                onClick={() => navigate({ view: 'admin-workspace' })}
                className="w-full flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-semibold text-[#520380] hover:bg-[#F6F0FA]"
              >
                <Shield className="h-4 w-4 shrink-0 text-[#E8A322]" />
                {isSuperAdmin ? 'Superadmin Console' : 'Admin Console'}
              </button>
            )}
          </div>
        </nav>

        <div className="pt-3 border-t border-[#E4DCEB] space-y-3">
          <div className="px-2 flex items-center gap-2.5">
            <SaceCricosEmblem className="h-10 w-auto object-contain shrink-0" />
            <div className="text-[10px] leading-snug text-[#5C5366]">
              <div className="font-semibold text-[#520380]">Est. 1987</div>
              <div>CRICOS: 00094M</div>
            </div>
          </div>
          <div className="px-2">
            <PWAInstallButton />
          </div>
          <div className="px-2 flex items-center justify-between gap-2">
            <button
              type="button"
              onClick={() => navigate({ view: 'dashboard', tab: 'profile' })}
              className="flex items-center gap-2.5 min-w-0 text-left hover:opacity-85"
            >
              {profile?.photoUrl ? (
                <img
                  src={profile.photoUrl}
                  alt={profile.fullName}
                  className="h-9 w-9 rounded-full object-cover border border-[#E8A322] shrink-0"
                />
              ) : (
                <div className="h-9 w-9 rounded-full bg-[#520380] text-white flex items-center justify-center text-xs font-bold shrink-0">
                  {(profile?.fullName || 'S').slice(0, 1).toUpperCase()}
                </div>
              )}
              <div className="min-w-0">
                <div className="text-sm font-semibold text-[#1C1524] truncate">
                  {profile?.fullName || 'Student'}
                </div>
                <div className="text-xs text-[#5C5366] truncate">
                  CEFR {profile?.cefrLevel || 'Unassessed'}
                </div>
              </div>
            </button>
            <button
              type="button"
              onClick={logout}
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg border border-[#E4DCEB] text-[#5C5366] hover:text-red-700 hover:border-red-200 shrink-0"
              title="Sign Out"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <header className="lg:hidden sticky top-0 z-30 border-b border-[#E4DCEB] bg-white/98 backdrop-blur-sm">
        <div className="h-[3px] w-full bg-[#E8A322]" />
        <div className="h-[4px] w-full bg-[#520380]" />
        <div className="h-14 px-4 flex items-center justify-between">
          <BrandMark compact onClick={() => navigate({ view: 'home' })} imgClassName="h-10 w-auto object-contain" />
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => navigate({ view: 'dashboard', tab: 'certificates' })}
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-[#5C5366] hover:bg-[#F6F0FA] hover:text-[#520380]"
              aria-label="Certificates"
            >
              <Award className="h-5 w-5" />
            </button>
            <button
              type="button"
              onClick={() => navigate({ view: 'dashboard', tab: 'profile' })}
              className="h-9 w-9 inline-flex items-center justify-center rounded-lg text-[#5C5366] hover:bg-[#F6F0FA] hover:text-[#520380]"
              aria-label="Profile"
            >
              <User className="h-5 w-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="flex-1 lg:pl-64 pb-20 lg:pb-0 flex flex-col justify-between min-h-screen">
        <div className="mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8 py-6 lg:py-8">
          {children}
        </div>
        <div className="hidden lg:block mt-10 bg-white border-t border-[#E4DCEB] pt-4">
          <SaceSkylineAccent className="opacity-70" />
          <SaceDualBar />
        </div>
      </main>

      {/* Mobile Bottom Nav (compact height for 15% mobile sticky cap) */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-30 h-16 border-t border-[#E4DCEB] bg-white/98 backdrop-blur-sm grid grid-cols-5 items-center pb-safe shadow-[0_-2px_10px_rgba(82,3,128,0.06)]">
        {mobileTabs.map(({ id, label, icon: Icon }) => {
          const active = activeTab === id || (activeTab === 'player' && id === 'courses');
          return (
            <button
              key={id}
              type="button"
              onClick={() => navigate({ view: 'dashboard', tab: id })}
              className={`relative flex flex-col items-center justify-center h-full gap-1 text-[10px] font-semibold ${
                active ? 'text-[#520380]' : 'text-[#5C5366]'
              }`}
            >
              {active && <span className="absolute top-0 inset-x-3 h-[3px] rounded-b-full bg-[#E8A322]" />}
              <Icon className="h-5 w-5" />
              <span className="truncate max-w-full px-1">{label.split(' ')[0]}</span>
            </button>
          );
        })}
      </nav>
    </div>
  );
};
