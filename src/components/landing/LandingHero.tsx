import React from 'react';
import {
  ArrowRight, BookOpen, CheckCircle2, ClipboardList, MapPin, RadioTower,
  ShieldCheck, Sparkles,
} from 'lucide-react';

interface LandingHeroProps {
  onReportIssue: () => void;
  onExploreDigitalTwin: () => void;
  onTryDemoMode: () => void;
  stats?: {
    healthIndex?: number;
    resolvedToday?: number;
    criticalIssues?: number;
    citizensHelped?: number;
    aiConfidence?: number;
  };
}

const steps = [
  { icon: ClipboardList, title: 'Report', text: 'Citizens submit location-tagged civic issues.' },
  { icon: ShieldCheck, title: 'Triage', text: 'AI classifies severity, duplicates, and SLA risk.' },
  { icon: RadioTower, title: 'Dispatch', text: 'Departments receive concise action queues.' },
  { icon: CheckCircle2, title: 'Resolve', text: 'Resolutions update the community record.' },
];

export const LandingHero: React.FC<LandingHeroProps> = ({
  onReportIssue,
  onExploreDigitalTwin,
  onTryDemoMode,
  stats,
}) => {
  const healthIndex = stats?.healthIndex ?? 84;
  const resolvedToday = stats?.resolvedToday ?? 18;
  const criticalIssues = stats?.criticalIssues ?? 3;

  return (
    <div className="space-y-8 pb-2">
      <section className="cs-card cs-fade-in p-6 md:p-8">
        <div className="grid grid-cols-1 lg:grid-cols-[1.05fr_0.95fr] gap-8 items-center">
          <div className="space-y-5">
            <span className="inline-flex items-center gap-2 rounded-full border border-[#D8D3C7] bg-[#F8F7F2] px-3 py-1 text-xs font-semibold text-[#256D5A]">
              <ShieldCheck className="h-4 w-4" />
              Government-ready civic operations
            </span>
            <div className="space-y-3">
              <h1 className="max-w-2xl text-4xl md:text-5xl font-bold tracking-tight text-[#1F2933]">
                Community issue reporting with municipal-grade clarity.
              </h1>
              <p className="max-w-xl text-sm md:text-base leading-7 text-[#59636E]">
                A practical civic-tech workspace for reporting, routing, tracking, and resolving local infrastructure issues.
              </p>
            </div>
            <div className="flex flex-wrap gap-3">
              <button onClick={onTryDemoMode} className="cs-btn cs-btn-primary text-base px-5 py-3">
                Try Demo Mode
                <ArrowRight className="h-4 w-4" />
              </button>
              <button onClick={() => window.open('/ARCHITECTURE.md', '_blank')} className="cs-btn cs-btn-secondary">
                <BookOpen className="h-4 w-4" />
                View Documentation
              </button>
              <button onClick={onTryDemoMode} className="cs-btn cs-btn-ghost">
                Report Issue
              </button>
              <button onClick={onTryDemoMode} className="cs-btn cs-btn-ghost">
                Voice Report
              </button>
            </div>
          </div>

          <div className="rounded-2xl border border-[#D8D3C7] bg-[#F8F7F2] p-4">
            <div className="flex items-center justify-between border-b border-[#D8D3C7] pb-3">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wide text-[#59636E]">Live civic snapshot</p>
                <p className="text-lg font-bold text-[#1F2933]">Malviya Nagar, Jaipur</p>
              </div>
              <span className="rounded-full bg-[#256D5A] px-3 py-1 text-xs font-bold text-white">Demo ready</span>
            </div>
            <div className="mt-4 grid grid-cols-3 gap-3">
              {[
                ['Health', `${healthIndex}/100`],
                ['Resolved', String(resolvedToday)],
                ['Critical', String(criticalIssues)],
              ].map(([label, value]) => (
                <div key={label} className="rounded-xl bg-white p-3 text-center border border-[#E5E0D6]">
                  <p className="text-2xl font-bold text-[#1F2933]">{value}</p>
                  <p className="mt-1 text-[11px] font-semibold text-[#59636E]">{label}</p>
                </div>
              ))}
            </div>
            <div className="relative mt-4 h-56 overflow-hidden rounded-xl bg-white border border-[#E5E0D6]">
              <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(31,41,51,0.06)_1px,transparent_1px),linear-gradient(rgba(31,41,51,0.06)_1px,transparent_1px)] bg-[size:36px_36px]" />
              <div className="absolute left-[18%] top-[24%] h-16 w-24 rounded-lg border border-[#E5E0D6] bg-[#F8F7F2]" />
              <div className="absolute right-[14%] top-[18%] h-20 w-28 rounded-lg border border-[#E5E0D6] bg-[#F8F7F2]" />
              <div className="absolute left-[34%] bottom-[17%] h-20 w-32 rounded-lg border border-[#E5E0D6] bg-[#F8F7F2]" />
              <div className="absolute left-1/2 top-[44%] -translate-x-1/2 -translate-y-1/2">
                <span className="absolute -inset-3 rounded-full bg-[#D97706]/15 cs-soft-pulse" />
                <span className="relative flex h-10 w-10 items-center justify-center rounded-full bg-[#D97706] text-white shadow-sm">
                  <MapPin className="h-5 w-5" />
                </span>
              </div>
              <div className="absolute bottom-3 left-3 rounded-lg bg-white/95 px-3 py-2 text-xs font-semibold text-[#1F2933] shadow-sm border border-[#E5E0D6]">
                Pothole cluster routed to Roads
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="grid grid-cols-1 md:grid-cols-4 gap-3">
        {steps.map((step, index) => (
          <div key={step.title} className="cs-card cs-slide-in p-4" style={{ animationDelay: `${index * 50}ms` }}>
            <step.icon className="h-5 w-5 text-[#256D5A]" />
            <h3 className="mt-3 text-sm font-bold text-[#1F2933]">{step.title}</h3>
            <p className="mt-1 text-xs leading-5 text-[#59636E]">{step.text}</p>
          </div>
        ))}
      </section>

      <section className="grid grid-cols-1 lg:grid-cols-[0.9fr_1.1fr] gap-4">
        <div className="cs-card p-5">
          <div className="flex items-center gap-2">
            <Sparkles className="h-5 w-5 text-[#D97706]" />
            <h2 className="text-lg font-bold text-[#1F2933]">Try Demo Mode</h2>
          </div>
          <p className="mt-2 text-sm leading-6 text-[#59636E]">
            Explore Citizen and Admin workflows with seeded Jaipur civic data. No account required.
          </p>
          <button onClick={onTryDemoMode} className="cs-btn cs-btn-primary mt-4 w-full">
            Open Public Demo
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        <button onClick={onExploreDigitalTwin} className="cs-card group p-5 text-left hover:border-[#256D5A] transition">
          <div className="flex items-center justify-between gap-4">
            <div>
              <h2 className="text-lg font-bold text-[#1F2933]">Live Digital Twin preview</h2>
              <p className="mt-2 text-sm leading-6 text-[#59636E]">
                View geospatial hotspots, issue status, and department routing in a compact operations map.
              </p>
            </div>
            <span className="rounded-full bg-[#F8F7F2] p-3 text-[#256D5A] border border-[#D8D3C7] group-hover:bg-[#256D5A] group-hover:text-white transition">
              <MapPin className="h-5 w-5" />
            </span>
          </div>
        </button>
      </section>
    </div>
  );
};
