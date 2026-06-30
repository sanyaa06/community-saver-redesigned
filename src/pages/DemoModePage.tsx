import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertTriangle, BarChart3, CheckCircle2, Clock, FileText, HeartPulse, Info,
  Lightbulb, MapPin, Mic, MicOff, PlusCircle, RadioTower, ShieldCheck, Sparkles,
  Trophy, Upload, Users, X,
} from 'lucide-react';
import {
  Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts';
import { apiClient } from '../services/api.client';
import { IssuesMap } from '../components/dashboard/IssuesMap';
import { Button } from '../components/common/Button';
import { Report, TimelineEvent } from '../types';

type DemoPersona = 'citizen' | 'admin';
type ReportStep = 'form' | 'analyzing' | 'success';

interface DemoAnalysis {
  title: string;
  description: string;
  category: string;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  priorityScore: number;
  suggestedDepartment: string;
  estimatedSLA: string;
  slaHours: number;
  confidence: number;
  aiReasoning: string;
}

const DEMO_STORAGE_KEY = 'communitySaver.demoReports.v1';
const MALVIYA_NAGAR = {
  cityId: 'city_jaipur',
  regionId: 'region_malviya_nagar',
  address: 'Malviya Nagar, Jaipur',
  latitude: 26.8547,
  longitude: 75.8068,
};

const seededReports: Report[] = [
  {
    id: 'DEMO-JPR-1024',
    title: 'Deep pothole near Gaurav Tower turn',
    description: 'A large pothole is forcing two-wheelers into traffic during evening rush near Malviya Nagar.',
    category: 'Roads & Pavements',
    severity: 'HIGH',
    status: 'ASSIGNED',
    latitude: 26.8547,
    longitude: 75.8068,
    address: 'Gaurav Tower Road, Malviya Nagar, Jaipur',
    suggestedDepartment: 'Jaipur Public Works Department',
    priorityScore: 88,
    confidence: 94,
    slaDeadline: '2026-07-01T10:30:00.000Z',
    slaBreachRisk: true,
    timeline: [
      {
        status: 'REPORTED',
        title: 'Demo report received',
        description: 'Citizen issue captured for evaluation.',
        timestamp: '2026-06-30T05:20:00.000Z',
        updatedBy: 'Demo Report Desk',
      },
      {
        status: 'ASSIGNED',
        title: 'Assigned to roads department',
        description: 'Roads crew assigned for inspection and repair.',
        timestamp: '2026-06-30T05:24:00.000Z',
        updatedBy: 'Smart Civic Analysis',
      },
    ],
    upvotes: ['demo-user-1', 'demo-user-2', 'demo-user-3', 'demo-user-4', 'demo-user-5', 'demo-user-6'],
    downvotes: [],
    createdAt: '2026-06-30T05:20:00.000Z',
    cityId: MALVIYA_NAGAR.cityId,
    regionId: MALVIYA_NAGAR.regionId,
    departmentId: 'dept_roads_jaipur',
  },
  {
    id: 'DEMO-JPR-1025',
    title: 'Garbage hotspot beside market lane',
    description: 'Overflowing bins and loose waste are blocking the footpath near the morning vegetable market.',
    category: 'Sanitation & Waste',
    severity: 'MEDIUM',
    status: 'IN_PROGRESS',
    latitude: 26.8561,
    longitude: 75.8116,
    address: 'Sector 10 Market, Malviya Nagar, Jaipur',
    suggestedDepartment: 'Sanitation Response Cell',
    priorityScore: 72,
    confidence: 91,
    slaDeadline: '2026-07-01T14:00:00.000Z',
    slaBreachRisk: false,
    timeline: [
      {
        status: 'REPORTED',
        title: 'Demo report received',
        description: 'Sanitation issue submitted in the public evaluation workspace.',
        timestamp: '2026-06-30T03:45:00.000Z',
        updatedBy: 'Demo Report Desk',
      },
      {
        status: 'IN_PROGRESS',
        title: 'Collection scheduled',
        description: 'Sanitation team scheduled before market peak hours.',
        timestamp: '2026-06-30T04:10:00.000Z',
        updatedBy: 'Smart Civic Analysis',
      },
    ],
    upvotes: ['demo-user-1', 'demo-user-8', 'demo-user-9'],
    downvotes: [],
    createdAt: '2026-06-30T03:45:00.000Z',
    cityId: MALVIYA_NAGAR.cityId,
    regionId: MALVIYA_NAGAR.regionId,
    departmentId: 'dept_sanitation_jaipur',
  },
  {
    id: 'DEMO-JPR-1026',
    title: 'Water leakage near school gate',
    description: 'A pipe leak is creating standing water outside the school and may damage the road edge.',
    category: 'Water & Utilities',
    severity: 'CRITICAL',
    status: 'REPORTED',
    latitude: 26.8496,
    longitude: 75.8027,
    address: 'Model School Road, Malviya Nagar, Jaipur',
    suggestedDepartment: 'Water Supply Division',
    priorityScore: 93,
    confidence: 89,
    slaDeadline: '2026-06-30T18:30:00.000Z',
    slaBreachRisk: true,
    timeline: [
      {
        status: 'REPORTED',
        title: 'Demo report received',
        description: 'Water utility issue logged for review.',
        timestamp: '2026-06-30T01:15:00.000Z',
        updatedBy: 'Demo Report Desk',
      },
    ],
    upvotes: ['demo-user-2', 'demo-user-4', 'demo-user-7', 'demo-user-10'],
    downvotes: [],
    createdAt: '2026-06-30T01:15:00.000Z',
    cityId: MALVIYA_NAGAR.cityId,
    regionId: MALVIYA_NAGAR.regionId,
    departmentId: 'dept_water_jaipur',
  },
  {
    id: 'DEMO-JPR-1027',
    title: 'Streetlight issue on residential lane',
    description: 'Two streetlights have been out for three nights, reducing visibility for residents walking home.',
    category: 'Electricity & Lights',
    severity: 'MEDIUM',
    status: 'RESOLVED',
    latitude: 26.8521,
    longitude: 75.8162,
    address: 'Apex Circle Lane, Malviya Nagar, Jaipur',
    suggestedDepartment: 'Street Lighting Unit',
    priorityScore: 64,
    confidence: 93,
    slaDeadline: '2026-06-30T16:00:00.000Z',
    slaBreachRisk: false,
    timeline: [
      {
        status: 'REPORTED',
        title: 'Demo report received',
        description: 'Lighting issue captured in the public evaluation workspace.',
        timestamp: '2026-06-29T19:10:00.000Z',
        updatedBy: 'Demo Report Desk',
      },
      {
        status: 'RESOLVED',
        title: 'Resolution verified',
        description: 'Streetlight restored and marked resolved.',
        timestamp: '2026-06-30T06:20:00.000Z',
        updatedBy: 'Field Verification',
      },
    ],
    upvotes: ['demo-user-5', 'demo-user-6'],
    downvotes: [],
    createdAt: '2026-06-29T19:10:00.000Z',
    cityId: MALVIYA_NAGAR.cityId,
    regionId: MALVIYA_NAGAR.regionId,
    departmentId: 'dept_lights_jaipur',
  },
];

const categoryColors = ['#D97706', '#256D5A', '#2E7D32', '#F59E0B', '#DC2626'];

const buildSmartCivicAnalysis = (description: string): DemoAnalysis => {
  const text = description.toLowerCase();
  let category = 'General Municipal';
  let severity: DemoAnalysis['severity'] = 'MEDIUM';
  let suggestedDepartment = 'General Municipal Department';
  let title = description.trim().split(/\s+/).slice(0, 8).join(' ') || 'Demo Report';
  let priorityScore = 54;
  let estimatedSLA = '48 hours';

  if (text.includes('pothole') || text.includes('road') || text.includes('pavement')) {
    category = 'Roads & Pavements';
    suggestedDepartment = 'Jaipur Public Works Department';
    title = 'Road surface damage reported';
    severity = text.includes('deep') || text.includes('accident') ? 'HIGH' : 'MEDIUM';
    priorityScore = severity === 'HIGH' ? 82 : 62;
    estimatedSLA = severity === 'HIGH' ? '24 hours' : '48 hours';
  } else if (text.includes('water') || text.includes('leak') || text.includes('pipe') || text.includes('flood')) {
    category = 'Water & Utilities';
    suggestedDepartment = 'Water Supply Division';
    title = 'Water leakage reported';
    severity = text.includes('school') || text.includes('gushing') || text.includes('flood') ? 'CRITICAL' : 'HIGH';
    priorityScore = severity === 'CRITICAL' ? 94 : 78;
    estimatedSLA = severity === 'CRITICAL' ? '6 hours' : '24 hours';
  } else if (text.includes('garbage') || text.includes('trash') || text.includes('waste')) {
    category = 'Sanitation & Waste';
    suggestedDepartment = 'Sanitation Response Cell';
    title = 'Waste collection issue reported';
    severity = text.includes('smell') || text.includes('market') ? 'MEDIUM' : 'LOW';
    priorityScore = severity === 'MEDIUM' ? 64 : 42;
    estimatedSLA = '48 hours';
  } else if (text.includes('light') || text.includes('streetlight') || text.includes('electric')) {
    category = 'Electricity & Lights';
    suggestedDepartment = 'Street Lighting Unit';
    title = 'Streetlight issue reported';
    severity = text.includes('unsafe') || text.includes('dark') ? 'HIGH' : 'MEDIUM';
    priorityScore = severity === 'HIGH' ? 76 : 58;
    estimatedSLA = '36 hours';
  }

  return {
    title,
    description,
    category,
    severity,
    priorityScore,
    suggestedDepartment,
    estimatedSLA,
    slaHours: Number.parseInt(estimatedSLA, 10) || 48,
    confidence: 88,
    aiReasoning: `${category} issue identified for Malviya Nagar, Jaipur. Priority reflects safety risk, number of likely residents affected, and urgency for municipal response. Recommended routing: ${suggestedDepartment}.`,
  };
};

const loadStoredReports = () => {
  if (typeof window === 'undefined') return seededReports;
  try {
    const stored = window.localStorage.getItem(DEMO_STORAGE_KEY);
    if (!stored) return seededReports;
    const parsed = JSON.parse(stored);
    return Array.isArray(parsed) ? parsed : seededReports;
  } catch {
    return seededReports;
  }
};

const makeDemoId = () => `DEMO-JPR-${Math.floor(1000 + Math.random() * 9000)}`;

const makeTimeline = (analysis: DemoAnalysis): TimelineEvent[] => [
  {
    status: 'REPORTED',
    title: 'Demo report received',
    description: 'Report entered in public evaluation mode.',
    timestamp: new Date().toISOString(),
    updatedBy: 'Demo Report Desk',
  },
  {
    status: 'VERIFIED',
    title: 'AI Analysis Preview completed',
    description: `${analysis.category} classified at ${analysis.severity} severity with priority score ${analysis.priorityScore}.`,
    timestamp: new Date(Date.now() + 60_000).toISOString(),
    updatedBy: 'Smart Civic Analysis',
  },
  {
    status: 'ASSIGNED',
    title: 'Department suggested',
    description: `${analysis.suggestedDepartment} identified for response within ${analysis.estimatedSLA}.`,
    timestamp: new Date(Date.now() + 120_000).toISOString(),
    updatedBy: 'Smart Civic Analysis',
  },
];

const ExplanationCard: React.FC<{ title: string; body: string }> = ({ title, body }) => (
  <div className="bg-white border border-[#D8D3C7] rounded-2xl p-4 flex gap-3 shadow-sm">
    <Info className="w-4 h-4 text-[#256D5A] shrink-0 mt-0.5" />
    <div>
      <h4 className="text-xs font-extrabold text-[#1F2933]">{title}</h4>
      <p className="text-[11px] text-[#59636E] leading-relaxed mt-1">{body}</p>
    </div>
  </div>
);

const MetricCard: React.FC<{ label: string; value: string; helper: string; icon: React.ElementType; tone?: 'green' | 'amber' | 'red' }> = ({
  label, value, helper, icon: Icon, tone = 'green',
}) => {
  const tones = {
    green: 'text-[#256D5A] bg-[#E9F3EF] border-[#CFE3DB]',
    amber: 'text-[#D97706] bg-[#FFF7ED] border-[#FED7AA]',
    red: 'text-[#DC2626] bg-[#FEF2F2] border-[#FECACA]',
  };

  return (
    <div className="bg-white border border-[#D8D3C7] rounded-2xl p-5 shadow-sm">
      <div className="flex items-center justify-between">
        <span className={`w-10 h-10 rounded-xl border flex items-center justify-center ${tones[tone]}`}>
          <Icon className="w-5 h-5" />
        </span>
        <span className="text-[10px] uppercase font-bold tracking-wide text-[#59636E]">{label}</span>
      </div>
      <p className="text-3xl font-black text-[#1F2933] mt-4">{value}</p>
      <p className="text-xs text-[#59636E] mt-1">{helper}</p>
    </div>
  );
};

const DemoBanner: React.FC<{ persona: DemoPersona; setPersona: (persona: DemoPersona) => void; onExit: () => void }> = ({
  persona, setPersona, onExit,
}) => (
  <div className="sticky top-[73px] z-40 bg-[#1F2933] text-white rounded-2xl border border-[#111827] shadow-xl p-4 mb-6">
    <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
      <div className="flex items-start gap-3">
        <div className="w-10 h-10 rounded-2xl bg-emerald-500/15 text-emerald-300 flex items-center justify-center border border-emerald-400/20">
          <Sparkles className="w-5 h-5" />
        </div>
        <div>
          <h2 className="font-black tracking-tight">Demo Mode: exploring sample civic data</h2>
          <p className="text-xs text-slate-300 mt-0.5">Demo Mode: reports are generated for evaluation and are not permanently submitted.</p>
        </div>
      </div>
      <div className="flex flex-wrap gap-2">
        <button
          onClick={() => setPersona('citizen')}
          className={`px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${persona === 'citizen' ? 'bg-[#256D5A] text-white border-[#256D5A]' : 'bg-[#1F2933] text-slate-300 border-slate-700 hover:text-white'}`}
        >
          Citizen Demo
        </button>
        <button
          onClick={() => setPersona('admin')}
          className={`px-4 py-2 rounded-xl text-xs font-bold border transition cursor-pointer ${persona === 'admin' ? 'bg-[#D97706] text-white border-[#D97706]' : 'bg-[#1F2933] text-slate-300 border-slate-700 hover:text-white'}`}
        >
          Admin Demo
        </button>
        <button
          onClick={onExit}
          className="px-4 py-2 rounded-xl text-xs font-bold bg-white/10 border border-white/15 text-slate-200 hover:bg-white/15 transition cursor-pointer"
        >
          Exit Demo
        </button>
      </div>
    </div>
  </div>
);

const DemoReportForm: React.FC<{
  onCreate: (report: Report) => void;
  onSuccess: (report: Report, analysis: DemoAnalysis, imagePreview?: string) => void;
  onViewMap: () => void;
}> = ({ onCreate, onSuccess, onViewMap }) => {
  const [step, setStep] = useState<ReportStep>('form');
  const [description, setDescription] = useState('');
  const [location, setLocation] = useState(MALVIYA_NAGAR.address);
  const [useSampleLocation, setUseSampleLocation] = useState(true);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [imagePreview, setImagePreview] = useState<string | undefined>();
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [isListening, setIsListening] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [lastReport, setLastReport] = useState<Report | null>(null);
  const [lastAnalysis, setLastAnalysis] = useState<DemoAnalysis | null>(null);
  const recognitionRef = useRef<any>(null);
  const finalTranscriptRef = useRef('');
  const interimTranscriptRef = useRef('');
  const timerRef = useRef<number | null>(null);

  useEffect(() => {
    return () => {
      if (recognitionRef.current) recognitionRef.current.abort();
      if (timerRef.current) window.clearInterval(timerRef.current);
      if (imagePreview) URL.revokeObjectURL(imagePreview);
    };
  }, [imagePreview]);

  const appendTranscript = (text: string) => {
    const transcript = text.trim();
    if (!transcript) return;
    setDescription(prev => prev ? `${prev}\n\n${transcript}` : transcript);
    setVoiceTranscript(transcript);
  };

  const startVoiceInput = async () => {
    setVoiceError(null);
    setVoiceTranscript('');
    setInterimTranscript('');
    finalTranscriptRef.current = '';
    interimTranscriptRef.current = '';

    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      setVoiceError('Voice reporting is currently supported in Chromium-based browsers. You can still type your report.');
      return;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(track => track.stop());

      const recognition = new Recognition();
      recognitionRef.current = recognition;
      recognition.continuous = true;
      recognition.interimResults = true;
      recognition.lang = navigator.language || 'en-IN';

      recognition.onstart = () => {
        setIsListening(true);
        setRecordingTime(0);
        timerRef.current = window.setInterval(() => setRecordingTime(prev => prev + 1), 1000);
      };

      recognition.onresult = (event: any) => {
        let finalChunk = '';
        let interimChunk = '';
        for (let index = event.resultIndex; index < event.results.length; index += 1) {
          const transcript = event.results[index][0]?.transcript || '';
          if (event.results[index].isFinal) finalChunk += transcript;
          else interimChunk += transcript;
        }
        if (finalChunk.trim()) {
          finalTranscriptRef.current = `${finalTranscriptRef.current} ${finalChunk}`.trim();
          setVoiceTranscript(finalTranscriptRef.current);
        }
        interimTranscriptRef.current = interimChunk.trim();
        setInterimTranscript(interimTranscriptRef.current);
      };

      recognition.onerror = (event: any) => {
        setIsListening(false);
        if (timerRef.current) window.clearInterval(timerRef.current);
        const permissionErrors = ['not-allowed', 'service-not-allowed', 'permission-denied'];
        if (permissionErrors.includes(event.error)) {
          setVoiceError('Microphone permission was denied. Please allow microphone access or type your report.');
        } else if (event.error === 'no-speech') {
          setVoiceError('No speech was detected. Please try again or type your report.');
        } else {
          setVoiceError('Speech recognition stopped unexpectedly. You can still type your report.');
        }
      };

      recognition.onend = () => {
        setIsListening(false);
        if (timerRef.current) window.clearInterval(timerRef.current);
        const completeTranscript = `${finalTranscriptRef.current} ${interimTranscriptRef.current}`.trim();
        appendTranscript(completeTranscript);
        interimTranscriptRef.current = '';
        setInterimTranscript('');
      };

      recognition.start();
    } catch {
      setIsListening(false);
      setVoiceError('Microphone access denied or unavailable in this browser. Please check permissions or type your report.');
    }
  };

  const stopVoiceInput = () => {
    if (timerRef.current) window.clearInterval(timerRef.current);
    if (recognitionRef.current) recognitionRef.current.stop();
    setIsListening(false);
  };

  const handleImageSelect = (file?: File) => {
    if (imagePreview) URL.revokeObjectURL(imagePreview);
    if (!file) {
      setImageFile(null);
      setImagePreview(undefined);
      return;
    }
    setImageFile(file);
    setImagePreview(URL.createObjectURL(file));
  };

  const analyzeDemoReport = async () => {
    const input = description.trim();
    if (!input) {
      setVoiceError('Please enter a text description or use voice input before generating a Demo Report.');
      return;
    }

    setStep('analyzing');
    setVoiceError(null);

    let analysis: DemoAnalysis;
    try {
      const formData = new FormData();
      formData.append('description', input);
      formData.append('location', useSampleLocation ? MALVIYA_NAGAR.address : location);
      if (imageFile) formData.append('image', imageFile);
      const res = await apiClient.post('/api/demo/analyze', formData, {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      analysis = res.data;
    } catch {
      analysis = buildSmartCivicAnalysis(input);
    }

    const latJitter = (Math.random() - 0.5) * 0.012;
    const lngJitter = (Math.random() - 0.5) * 0.012;
    const now = new Date();
    const report: Report = {
      id: makeDemoId(),
      title: analysis.title,
      description: input,
      category: analysis.category,
      severity: analysis.severity,
      status: 'VERIFIED',
      latitude: MALVIYA_NAGAR.latitude + latJitter,
      longitude: MALVIYA_NAGAR.longitude + lngJitter,
      address: useSampleLocation ? MALVIYA_NAGAR.address : location,
      imageUrl: imagePreview,
      suggestedDepartment: analysis.suggestedDepartment,
      priorityScore: analysis.priorityScore,
      confidence: analysis.confidence,
      slaDeadline: new Date(now.getTime() + analysis.slaHours * 60 * 60 * 1000).toISOString(),
      slaBreachRisk: analysis.priorityScore >= 80,
      timeline: makeTimeline(analysis),
      upvotes: ['judge-demo'],
      downvotes: [],
      createdAt: now.toISOString(),
      cityId: MALVIYA_NAGAR.cityId,
      regionId: MALVIYA_NAGAR.regionId,
    };

    onCreate(report);
    setLastReport(report);
    setLastAnalysis(analysis);
    setStep('success');
    onSuccess(report, analysis, imagePreview);
  };

  if (step === 'success' && lastReport && lastAnalysis) {
    return (
      <div className="bg-white border border-[#D8D3C7] rounded-2xl p-5 shadow-sm space-y-5">
        <div className="flex items-start gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#EAF4EA] text-[#2E7D32] flex items-center justify-center">
            <CheckCircle2 className="w-6 h-6" />
          </div>
          <div>
            <h3 className="text-xl font-black text-[#1F2933]">Report Generated Successfully</h3>
            <p className="text-xs text-[#59636E] mt-1">Demo Mode: reports are generated for evaluation and are not permanently submitted.</p>
          </div>
        </div>

        <div className="grid grid-cols-2 lg:grid-cols-3 gap-3 text-sm">
          {[
            ['Issue ID', lastReport.id],
            ['Category', lastReport.category],
            ['Severity', lastReport.severity],
            ['Priority Score', `${lastReport.priorityScore}/100`],
            ['Department', lastReport.suggestedDepartment],
            ['Estimated SLA', lastAnalysis.estimatedSLA],
          ].map(([label, value]) => (
            <div key={label} className="rounded-xl border border-[#E5E0D6] bg-[#F8F7F2] p-3">
              <p className="text-[10px] uppercase font-bold text-[#59636E]">{label}</p>
              <p className="mt-1 font-bold text-[#1F2933]">{value}</p>
            </div>
          ))}
        </div>

        <div className="rounded-xl border border-[#E5E0D6] p-4">
          <p className="text-xs font-black uppercase tracking-wide text-[#59636E]">AI Reasoning</p>
          <p className="mt-2 text-sm leading-6 text-[#1F2933]">{lastAnalysis.aiReasoning}</p>
        </div>

        <div className="rounded-xl border border-[#E5E0D6] p-4">
          <p className="text-xs font-black uppercase tracking-wide text-[#59636E]">Timeline</p>
          <div className="mt-3 space-y-3">
            {lastReport.timeline.map(item => (
              <div key={`${item.title}-${item.timestamp}`} className="flex gap-3">
                <span className="mt-1 h-2.5 w-2.5 rounded-full bg-[#256D5A]" />
                <div>
                  <p className="text-sm font-bold text-[#1F2933]">{item.title}</p>
                  <p className="text-xs text-[#59636E]">{item.description}</p>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-wrap gap-3">
          <Button type="button" onClick={onViewMap}>View on Digital Twin</Button>
          <Button
            type="button"
            variant="secondary"
            onClick={() => {
              setStep('form');
              setDescription('');
              setVoiceTranscript('');
              setInterimTranscript('');
              setLastReport(null);
              setLastAnalysis(null);
              handleImageSelect(undefined);
            }}
          >
            Create Another Demo Report
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="bg-white border border-[#D8D3C7] rounded-2xl p-5 shadow-sm space-y-4">
      <div className="flex items-start justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <PlusCircle className="w-5 h-5 text-[#256D5A]" />
            <h3 className="text-lg font-black text-[#1F2933]">Create Demo Report</h3>
          </div>
          <p className="text-xs text-[#59636E] mt-1">Enter a real issue, add voice or image if useful, and generate a full civic report.</p>
        </div>
        <span className="rounded-full bg-[#FFF7ED] text-[#D97706] px-3 py-1 text-[10px] font-black">AI Analysis Preview</span>
      </div>

      {voiceError && (
        <div className="bg-amber-50 border border-amber-200 text-amber-900 rounded-xl p-3 text-xs font-semibold">
          {voiceError}
        </div>
      )}

      <div className="space-y-2">
        <label className="text-xs font-bold text-[#1F2933]">Issue description</label>
        <textarea
          rows={5}
          value={description}
          onChange={event => setDescription(event.target.value)}
          placeholder="Example: There is a deep pothole near Gaurav Tower causing two-wheelers to swerve into traffic."
          className="w-full rounded-xl border border-[#D8D3C7] p-3 text-sm text-[#1F2933] focus:border-[#256D5A] focus:outline-hidden"
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-3">
        <div className="rounded-xl border border-[#E5E0D6] bg-[#F8F7F2] p-3 space-y-3">
          <div className="flex items-center justify-between">
            <p className="text-xs font-bold text-[#1F2933]">Voice input</p>
            {isListening && (
              <span className="text-[10px] font-bold text-[#DC2626]">
                {Math.floor(recordingTime / 60)}:{(recordingTime % 60).toString().padStart(2, '0')}
              </span>
            )}
          </div>
          <Button
            type="button"
            variant={isListening ? 'danger' : 'secondary'}
            onClick={isListening ? stopVoiceInput : startVoiceInput}
            className="w-full"
          >
            {isListening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            {isListening ? 'Stop Voice Report' : 'Voice Report'}
          </Button>
          <div className="min-h-20 rounded-lg bg-white border border-[#E5E0D6] p-3 text-xs leading-5 text-[#59636E]">
            {voiceTranscript || interimTranscript ? (
              <>
                <span>{voiceTranscript}</span>
                {interimTranscript && <span className="text-[#7B8490]"> {interimTranscript}</span>}
              </>
            ) : (
              'Live transcript appears here after microphone permission is granted.'
            )}
          </div>
        </div>

        <div className="rounded-xl border border-[#E5E0D6] bg-[#F8F7F2] p-3 space-y-3">
          <p className="text-xs font-bold text-[#1F2933]">Image upload</p>
          {!imagePreview ? (
            <label className="flex min-h-28 cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-[#D8D3C7] bg-white p-4 text-center text-xs text-[#59636E] hover:border-[#256D5A]">
              <Upload className="w-5 h-5 text-[#256D5A] mb-2" />
              Add optional issue photo
              <input
                type="file"
                accept="image/*"
                className="hidden"
                onChange={event => handleImageSelect(event.target.files?.[0])}
              />
            </label>
          ) : (
            <div className="relative overflow-hidden rounded-lg border border-[#D8D3C7] bg-white">
              <img src={imagePreview} alt="Demo issue upload" className="h-32 w-full object-cover" />
              <button
                type="button"
                onClick={() => handleImageSelect(undefined)}
                className="absolute right-2 top-2 rounded-full bg-white p-1 text-[#DC2626] shadow"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          )}
        </div>
      </div>

      <div className="rounded-xl border border-[#E5E0D6] bg-[#F8F7F2] p-3 space-y-3">
        <label className="flex items-center gap-2 text-xs font-bold text-[#1F2933]">
          <input
            type="checkbox"
            checked={useSampleLocation}
            onChange={event => setUseSampleLocation(event.target.checked)}
          />
          Use sample location: Malviya Nagar, Jaipur
        </label>
        {!useSampleLocation && (
          <input
            value={location}
            onChange={event => setLocation(event.target.value)}
            className="w-full rounded-xl border border-[#D8D3C7] bg-white p-3 text-sm focus:border-[#256D5A] focus:outline-hidden"
            placeholder="Enter a Jaipur location"
          />
        )}
      </div>

      <Button type="button" onClick={analyzeDemoReport} disabled={step === 'analyzing'} className="w-full py-3">
        <Sparkles className="w-4 h-4" />
        {step === 'analyzing' ? 'Generating Demo Report...' : 'Generate Demo Report'}
      </Button>
    </div>
  );
};

const CitizenDemo: React.FC<{
  reports: Report[];
  onCreateReport: (report: Report) => void;
  onSuccess: (report: Report, analysis: DemoAnalysis, imagePreview?: string) => void;
  onViewMap: () => void;
}> = ({ reports, onCreateReport, onSuccess, onViewMap }) => {
  const nearbyIssues = reports.filter(report => report.status !== 'RESOLVED');
  const pending = nearbyIssues.length;
  const slaRisk = reports.filter(report => report.slaBreachRisk && report.status !== 'RESOLVED').length;
  const healthScore = Math.max(45, Math.min(98, 100 - pending * 4 - slaRisk * 8));

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 lg:grid-cols-4 gap-4">
        <MetricCard label="Community Health Score" value={`${healthScore}/100`} helper="Updates as Demo Reports are generated." icon={HeartPulse} />
        <MetricCard label="Nearby Issues" value={`${nearbyIssues.length}`} helper="Open issues within the demo ward." icon={MapPin} tone="amber" />
        <MetricCard label="Demo Reports" value={`${reports.filter(report => report.id.startsWith('DEMO-JPR')).length}`} helper="Session-only evaluation reports." icon={Trophy} />
        <MetricCard label="SLA Risk" value={`${slaRisk}`} helper="Issues requiring faster response." icon={AlertTriangle} tone={slaRisk ? 'red' : 'green'} />
      </div>

      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        <div className="xl:col-span-2 space-y-6">
          <DemoReportForm onCreate={onCreateReport} onSuccess={onSuccess} onViewMap={onViewMap} />

          <div className="bg-white border border-[#D8D3C7] rounded-2xl p-5 shadow-sm">
            <div className="flex items-center justify-between gap-4 mb-4">
              <div>
                <h3 className="font-black text-[#1F2933]">Nearby Issues</h3>
                <p className="text-xs text-[#59636E]">Reports around Malviya Nagar, including judge-created Demo Reports.</p>
              </div>
              <span className="text-[10px] font-bold text-[#256D5A] bg-[#E9F3EF] border border-[#CFE3DB] rounded-full px-3 py-1">Session workspace</span>
            </div>
            <div className="divide-y divide-[#E5E0D6]">
              {nearbyIssues.map(issue => (
                <div key={issue.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <h4 className="font-bold text-sm text-[#1F2933]">{issue.title}</h4>
                      <span className={`text-[10px] font-black px-2 py-0.5 rounded-md ${issue.slaBreachRisk ? 'bg-red-50 text-[#DC2626]' : 'bg-amber-50 text-[#D97706]'}`}>
                        {issue.severity}
                      </span>
                    </div>
                    <p className="text-xs text-[#59636E] mt-1">{issue.address}</p>
                  </div>
                  <span className="text-xs font-bold text-[#1F2933] bg-[#F8F7F2] border border-[#D8D3C7] rounded-xl px-3 py-1.5">{issue.status}</span>
                </div>
              ))}
            </div>
          </div>

          <div id="demo-digital-twin">
            <IssuesMap cityId={MALVIYA_NAGAR.cityId} regionId={MALVIYA_NAGAR.regionId} reports={reports} />
          </div>
        </div>

        <div className="space-y-6">
          <ExplanationCard
            title="How Demo Reports work"
            body="Judges can generate issue reports without logging in. Reports are stored in this browser for evaluation only."
          />

          <div className="bg-white border border-[#D8D3C7] rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-5 h-5 text-[#2E7D32]" />
              <h3 className="font-black text-[#1F2933]">Recent Resolutions</h3>
            </div>
            <p className="text-sm text-[#59636E]">Streetlight restored at Apex Circle Lane after field verification.</p>
            <span className="inline-flex rounded-full bg-[#EAF4EA] px-3 py-1 text-xs font-bold text-[#2E7D32]">Closed today</span>
          </div>

          <div className="bg-white border border-[#D8D3C7] rounded-2xl p-5 shadow-sm space-y-4">
            <div className="flex items-center gap-2">
              <Lightbulb className="w-5 h-5 text-[#D97706]" />
              <h3 className="font-black text-[#1F2933]">AI Recommendation card</h3>
            </div>
            <p className="text-sm text-[#59636E]">Prioritize school-zone water leakage, then batch nearby road repairs for one field crew route.</p>
            <span className="inline-flex rounded-full bg-[#FFF7ED] px-3 py-1 text-xs font-bold text-[#D97706]">Smart Civic Analysis</span>
          </div>
        </div>
      </div>
    </div>
  );
};

const AdminDemo: React.FC<{ reports: Report[] }> = ({ reports }) => {
  const pendingReports = reports.filter(report => report.status !== 'RESOLVED');
  const slaRisk = pendingReports.filter(report => report.slaBreachRisk).length;
  const healthScore = Math.max(45, Math.min(98, 100 - pendingReports.length * 4 - slaRisk * 8));

  const departmentWorkload = useMemo(() => {
    const counts: Record<string, number> = {};
    reports.forEach(report => {
      const name = report.suggestedDepartment.replace('Jaipur ', '').replace(' Department', '');
      counts[name] = (counts[name] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [reports]);

  const categoryData = useMemo(() => {
    const counts: Record<string, number> = {};
    reports.forEach(report => {
      counts[report.category] = (counts[report.category] || 0) + 1;
    });
    return Object.entries(counts).map(([name, value]) => ({ name, value }));
  }, [reports]);

  return (
    <div className="space-y-6">
      <div className="bg-[#1F2933] text-white rounded-2xl p-6 border border-[#111827] shadow-xl">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div>
            <span className="text-xs bg-[#D97706]/20 text-amber-200 font-bold uppercase tracking-widest px-3 py-1 rounded-full">AI Operations Center</span>
            <h2 className="text-2xl font-black mt-3">Jaipur Civic Command: Malviya Nagar</h2>
            <p className="text-xs text-slate-300 mt-1">Admin Demo updates as judge-created Demo Reports are generated.</p>
          </div>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
            {[
              ['Intake', `${reports.length} reports`],
              ['Triage', `${slaRisk} SLA risks`],
              ['Routing', `${departmentWorkload.length} departments`],
              ['Health', `${healthScore}/100`],
            ].map(([label, value]) => (
              <div key={label} className="bg-white/5 border border-white/10 rounded-2xl p-3">
                <p className="text-[10px] text-slate-400 uppercase font-bold">{label}</p>
                <p className="text-xs font-black mt-1">{value}</p>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
        <MetricCard label="Region Health" value={`${healthScore}`} helper="Composite civic score for Malviya Nagar." icon={HeartPulse} />
        <MetricCard label="Pending Issues" value={`${pendingReports.length}`} helper="Open queue across ward departments." icon={Clock} tone="amber" />
        <MetricCard label="SLA Breach Risk" value={`${slaRisk}`} helper="Needs action before the next review window." icon={AlertTriangle} tone={slaRisk ? 'red' : 'green'} />
        <MetricCard label="Citizen Signal" value={`${reports.reduce((sum, report) => sum + (report.upvotes?.length || 0), 0)}`} helper="Community confirmations in evaluation data." icon={Users} />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        <div className="lg:col-span-2 space-y-6">
          <div className="bg-white border border-[#D8D3C7] rounded-2xl p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <FileText className="w-5 h-5 text-[#D97706]" />
              <h3 className="font-black text-[#1F2933]">Pending Issues</h3>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-xs text-left">
                <thead className="text-[#59636E] uppercase text-[10px] border-b border-[#E5E0D6]">
                  <tr>
                    <th className="py-3 pr-4">Issue</th>
                    <th className="py-3 pr-4">Department</th>
                    <th className="py-3 pr-4">Priority</th>
                    <th className="py-3 pr-4">SLA</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5E0D6]">
                  {pendingReports.map(report => (
                    <tr key={report.id}>
                      <td className="py-3 pr-4">
                        <p className="font-bold text-[#1F2933]">{report.title}</p>
                        <p className="text-[#59636E] mt-0.5">{report.address}</p>
                      </td>
                      <td className="py-3 pr-4 text-[#59636E]">{report.suggestedDepartment}</td>
                      <td className="py-3 pr-4 font-black text-[#1F2933]">{report.priorityScore}</td>
                      <td className="py-3 pr-4">
                        <span className={`px-2 py-1 rounded-md font-bold ${report.slaBreachRisk ? 'bg-red-50 text-[#DC2626]' : 'bg-emerald-50 text-[#256D5A]'}`}>
                          {report.slaBreachRisk ? 'At risk' : 'On track'}
                        </span>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <IssuesMap cityId={MALVIYA_NAGAR.cityId} regionId={MALVIYA_NAGAR.regionId} reports={reports} />
        </div>

        <div className="space-y-6">
          <ExplanationCard
            title="Evaluation workspace"
            body="Admin Demo uses the same session-only reports created by judges in Citizen Demo."
          />

          <div className="bg-white border border-[#D8D3C7] rounded-2xl p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <BarChart3 className="w-5 h-5 text-[#256D5A]" />
              <h3 className="font-black text-[#1F2933]">Department Workload</h3>
            </div>
            <div className="h-56">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={departmentWorkload}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                  <XAxis dataKey="name" fontSize={10} tickLine={false} />
                  <YAxis fontSize={10} tickLine={false} />
                  <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                  <Bar dataKey="value" fill="#256D5A" radius={[6, 6, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white border border-[#D8D3C7] rounded-2xl p-5 shadow-sm">
            <div className="flex items-center gap-2 mb-4">
              <RadioTower className="w-5 h-5 text-[#256D5A]" />
              <h3 className="font-black text-[#1F2933]">Region Health</h3>
            </div>
            <div className="h-52">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie data={categoryData} dataKey="value" innerRadius={48} outerRadius={72} paddingAngle={4}>
                    {categoryData.map((item, index) => <Cell key={item.name} fill={categoryColors[index % categoryColors.length]} />)}
                  </Pie>
                  <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      <div className="bg-white border border-[#D8D3C7] rounded-2xl p-6 shadow-sm">
        <div className="flex items-center gap-2 mb-4">
          <Lightbulb className="w-5 h-5 text-[#D97706]" />
          <h3 className="font-black text-[#1F2933]">AI Recommendations</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {[
            'Prioritize high-severity reports near schools and market streets.',
            'Batch road and water utility inspections in Malviya Nagar to reduce field travel.',
            'Use citizen confirmations to tune department workload for the next shift.',
          ].map((rec, index) => (
            <div key={rec} className="bg-[#F8F7F2] border border-[#E5E0D6] rounded-2xl p-4">
              <p className="text-[10px] font-black text-[#59636E] uppercase">Recommendation {index + 1}</p>
              <p className="text-sm text-[#1F2933] leading-relaxed mt-2">{rec}</p>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export const DemoModePage: React.FC<{ onExitDemo: () => void }> = ({ onExitDemo }) => {
  const [persona, setPersona] = useState<DemoPersona>(() => {
    const requestedView = new URLSearchParams(window.location.search).get('demoView');
    return requestedView === 'admin' ? 'admin' : 'citizen';
  });
  const [reports, setReports] = useState<Report[]>(loadStoredReports);

  useEffect(() => {
    window.localStorage.setItem(DEMO_STORAGE_KEY, JSON.stringify(reports));
  }, [reports]);

  const handleCreateReport = (report: Report) => {
    setReports(prev => [report, ...prev]);
  };

  const viewMap = () => {
    setPersona('citizen');
    window.setTimeout(() => {
      document.getElementById('demo-digital-twin')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 50);
  };

  return (
    <div className="space-y-6">
      <DemoBanner persona={persona} setPersona={setPersona} onExit={onExitDemo} />

      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        <ExplanationCard
          title="Demo Report"
          body="Create a real evaluation report with text, optional voice, optional image, and session-only storage."
        />
        <ExplanationCard
          title="Smart Civic Analysis"
          body="The generated report includes category, severity, priority score, department, SLA, reasoning, and timeline."
        />
        <ExplanationCard
          title="Digital Twin"
          body="Each Demo Report appears in the issue list and on the Malviya Nagar map for the current browser session."
        />
      </div>

      {persona === 'citizen' ? (
        <CitizenDemo
          reports={reports}
          onCreateReport={handleCreateReport}
          onSuccess={() => undefined}
          onViewMap={viewMap}
        />
      ) : (
        <AdminDemo reports={reports} />
      )}
    </div>
  );
};
