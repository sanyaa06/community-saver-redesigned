/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  BarChart3, FileText, Home, Languages, LayoutDashboard, Map, Settings,
  ShieldCheck, Smartphone, Users,
} from 'lucide-react';
import { AuthProvider } from './context/AuthContext';
import { MainLayout } from './layouts/MainLayout';
import { HomePage } from './pages/HomePage';
import { ReportIssuePage } from './pages/ReportIssuePage';
import { DashboardPage } from './pages/DashboardPage';
import { DemoModePage } from './pages/DemoModePage';
import { AIChatbot } from './components/chat/AIChatbot';
import { MobileSimulator } from './components/mobile/MobileSimulator';
import { LanguageProvider, useLanguage, Language } from './context/LanguageContext';

type AppSection = 'home' | 'report' | 'dashboard' | 'impact' | 'issues' | 'settings';

const navItems: Array<{ id: AppSection | 'adminDemo'; label: string; icon: React.ElementType }> = [
  { id: 'home', label: 'Home', icon: Home },
  { id: 'report', label: 'Report Issue', icon: FileText },
  { id: 'dashboard', label: 'Digital Twin', icon: Map },
  { id: 'impact', label: 'My Impact', icon: BarChart3 },
  { id: 'issues', label: 'Community Issues', icon: Users },
  { id: 'adminDemo', label: 'Admin Demo', icon: ShieldCheck },
  { id: 'settings', label: 'Settings', icon: Settings },
];

const Sidebar: React.FC<{
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
  onAdminDemo: () => void;
}> = ({ activeSection, onNavigate, onAdminDemo }) => (
  <aside className="hidden md:flex sticky top-24 h-[calc(100vh-7rem)] w-64 shrink-0 flex-col rounded-2xl border border-[#D8D3C7] bg-white p-3 shadow-sm">
    <div className="px-3 py-3">
      <p className="text-xs font-bold uppercase tracking-wide text-[#59636E]">Workspace</p>
      <h2 className="mt-1 text-lg font-bold text-[#1F2933]">Civic Console</h2>
    </div>
    <nav className="mt-2 space-y-1">
      {navItems.map(item => {
        const Icon = item.icon;
        const isActive = item.id === activeSection;
        const onClick = item.id === 'adminDemo' ? onAdminDemo : () => onNavigate(item.id as AppSection);
        return (
          <button
            key={item.id}
            onClick={onClick}
            className={`flex w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-semibold transition ${
              isActive
                ? 'bg-[#E9F3EF] text-[#256D5A]'
                : 'text-[#59636E] hover:bg-[#F8F7F2] hover:text-[#1F2933]'
            }`}
          >
            <Icon className="h-4 w-4" />
            {item.label}
          </button>
        );
      })}
    </nav>
    <div className="mt-auto rounded-xl border border-[#E5E0D6] bg-[#F8F7F2] p-3">
      <p className="text-xs font-bold text-[#1F2933]">Public demo available</p>
      <p className="mt-1 text-[11px] leading-5 text-[#59636E]">Citizen and admin sample data for judges.</p>
    </div>
  </aside>
);

const BottomNav: React.FC<{
  activeSection: AppSection;
  onNavigate: (section: AppSection) => void;
}> = ({ activeSection, onNavigate }) => {
  const mobileItems = navItems.filter(item => ['home', 'report', 'dashboard', 'impact'].includes(item.id));

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-40 grid grid-cols-4 border-t border-[#D8D3C7] bg-white md:hidden">
      {mobileItems.map(item => {
        const Icon = item.icon;
        const isActive = item.id === activeSection;
        return (
          <button
            key={item.id}
            onClick={() => onNavigate(item.id as AppSection)}
            className={`flex flex-col items-center gap-1 px-2 py-2 text-[10px] font-bold ${
              isActive ? 'text-[#256D5A]' : 'text-[#59636E]'
            }`}
          >
            <Icon className="h-4 w-4" />
            {item.label}
          </button>
        );
      })}
    </nav>
  );
};

const WorkspaceHeader: React.FC<{
  language: Language;
  setLanguage: (language: Language) => void;
}> = ({ language, setLanguage }) => (
  <div className="mb-5 flex flex-col gap-3 rounded-2xl border border-[#D8D3C7] bg-white p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between">
    <div>
      <p className="text-xs font-bold uppercase tracking-wide text-[#59636E]">Community Saver</p>
      <h2 className="text-xl font-bold text-[#1F2933]">Civic operations workspace</h2>
    </div>
    <label className="inline-flex w-fit items-center gap-2 rounded-xl border border-[#D8D3C7] bg-[#F8F7F2] px-3 py-2 text-xs font-bold text-[#1F2933]">
      <Languages className="h-4 w-4 text-[#256D5A]" />
      <select
        value={language}
        onChange={event => setLanguage(event.target.value as Language)}
        className="bg-transparent focus:outline-hidden"
      >
        <option value="en">English</option>
        <option value="es">Español</option>
        <option value="tl">Tagalog</option>
        <option value="hi">हिन्दी</option>
        <option value="fr">Français</option>
      </select>
    </label>
  </div>
);

const ImpactSummary: React.FC = () => (
  <div className="space-y-5">
    <div className="cs-card p-6">
      <p className="text-xs font-bold uppercase tracking-wide text-[#59636E]">My Impact</p>
      <h2 className="mt-1 text-2xl font-bold text-[#1F2933]">Your civic contribution summary</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-[#59636E]">A concise profile view for reports, votes, resolved issues, and community trust.</p>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
      {[
        ['Reports filed', '4'],
        ['Issues joined', '11'],
        ['Resolved nearby', '2'],
        ['Trust score', '92%'],
      ].map(([label, value]) => (
        <div key={label} className="cs-card p-5">
          <p className="text-3xl font-bold text-[#1F2933]">{value}</p>
          <p className="mt-1 text-xs font-semibold text-[#59636E]">{label}</p>
        </div>
      ))}
    </div>
    <div className="cs-card p-5">
      <h3 className="text-base font-bold text-[#1F2933]">Recent recognition</h3>
      <p className="mt-2 text-sm text-[#59636E]">Badge unlocked: Malviya Nagar Watch Captain.</p>
    </div>
  </div>
);

const CommunityIssuesSummary: React.FC<{ onReportIssue: () => void; onDigitalTwin: () => void }> = ({ onReportIssue, onDigitalTwin }) => (
  <div className="space-y-5">
    <div className="cs-card p-6">
      <p className="text-xs font-bold uppercase tracking-wide text-[#59636E]">Community Issues</p>
      <h2 className="mt-1 text-2xl font-bold text-[#1F2933]">Issue queue overview</h2>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-[#59636E]">Use Home for the public feed, Report Issue for intake, or Digital Twin for map-based triage.</p>
      <div className="mt-4 flex flex-wrap gap-3">
        <button className="cs-btn cs-btn-primary" onClick={onReportIssue}>Quick Report</button>
        <button className="cs-btn cs-btn-secondary" onClick={onDigitalTwin}>Open Digital Twin</button>
      </div>
    </div>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
      {[
        ['Pothole', 'Assigned', 'Roads'],
        ['Garbage hotspot', 'In progress', 'Sanitation'],
        ['Water leakage', 'At risk', 'Water Supply'],
      ].map(([title, status, dept]) => (
        <div key={title} className="cs-card p-5">
          <h3 className="font-bold text-[#1F2933]">{title}</h3>
          <p className="mt-2 text-sm text-[#59636E]">{dept}</p>
          <span className="mt-4 inline-flex rounded-full bg-[#F8F7F2] px-3 py-1 text-xs font-bold text-[#1F2933] border border-[#D8D3C7]">{status}</span>
        </div>
      ))}
    </div>
  </div>
);

const SettingsPanel: React.FC = () => (
  <div className="space-y-5">
    <div className="cs-card p-6">
      <div className="flex items-center gap-2">
        <Smartphone className="h-5 w-5 text-[#256D5A]" />
        <h2 className="text-2xl font-bold text-[#1F2933]">Mobile client preview</h2>
      </div>
      <p className="mt-2 max-w-2xl text-sm leading-6 text-[#59636E]">Expo mobile workflows remain available here without crowding the main judge experience.</p>
    </div>
    <div className="flex justify-center">
      <MobileSimulator />
    </div>
  </div>
);

function AppInner() {
  const [activeSection, setActiveSection] = useState<AppSection>('home');
  const [isDemoMode, setIsDemoMode] = useState(() => new URLSearchParams(window.location.search).get('demo') === '1');
  const { language, setLanguage } = useLanguage();

  const enterDemoMode = (persona: 'citizen' | 'admin' = 'citizen') => {
    const url = new URL(window.location.href);
    url.searchParams.set('demo', '1');
    url.searchParams.set('demoView', persona);
    window.history.pushState({}, '', url);
    setIsDemoMode(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const exitDemoMode = () => {
    const url = new URL(window.location.href);
    url.searchParams.delete('demo');
    url.searchParams.delete('demoView');
    window.history.pushState({}, '', url);
    setIsDemoMode(false);
    setActiveSection('home');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const renderSection = () => {
    if (activeSection === 'home') {
      return (
        <HomePage
          onNavigateToReport={() => setActiveSection('report')}
          onNavigateToDashboard={() => setActiveSection('dashboard')}
          onTryDemoMode={() => enterDemoMode('citizen')}
        />
      );
    }
    if (activeSection === 'report') {
      return <ReportIssuePage onNavigateToHome={() => setActiveSection('home')} />;
    }
    if (activeSection === 'dashboard') {
      return <DashboardPage />;
    }
    if (activeSection === 'impact') {
      return <ImpactSummary />;
    }
    if (activeSection === 'issues') {
      return <CommunityIssuesSummary onReportIssue={() => setActiveSection('report')} onDigitalTwin={() => setActiveSection('dashboard')} />;
    }
    return <SettingsPanel />;
  };

  return (
    <AuthProvider>
      <MainLayout>
        {isDemoMode ? (
          <DemoModePage onExitDemo={exitDemoMode} />
        ) : (
          <>
            <div className="flex gap-5">
              <Sidebar
                activeSection={activeSection}
                onNavigate={setActiveSection}
                onAdminDemo={() => enterDemoMode('admin')}
              />
              <div className="min-w-0 flex-1 pb-20 md:pb-0">
                <WorkspaceHeader language={language} setLanguage={setLanguage} />
                <div className="cs-fade-in">{renderSection()}</div>
              </div>
            </div>
            <BottomNav activeSection={activeSection} onNavigate={setActiveSection} />
          </>
        )}
        <AIChatbot />
      </MainLayout>
    </AuthProvider>
  );
}

export default function App() {
  return (
    <LanguageProvider>
      <AppInner />
    </LanguageProvider>
  );
}
