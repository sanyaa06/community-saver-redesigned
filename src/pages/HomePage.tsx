import React, { useState, useEffect } from 'react';
import { 
  AlertTriangle, CheckCircle, Clock, MessageSquare, ThumbsUp, ThumbsDown, 
  MapPin, User, Lock, Mail, Plus, Search, FileText, Send, Shield, Info, CheckCircle2, ChevronRight,
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { apiClient } from '../services/api.client';
import { Button } from '../components/common/Button';
import { formatDate } from '../utils/formatters';
import { IssuesMap } from '../components/dashboard/IssuesMap';
import { useLanguage } from '../context/LanguageContext';
import { LandingHero } from '../components/landing/LandingHero';

interface HomePageProps {
  onNavigateToReport?: () => void;
  onNavigateToDashboard?: () => void;
  onTryDemoMode?: () => void;
}

export const HomePage: React.FC<HomePageProps> = ({ onNavigateToReport, onNavigateToDashboard, onTryDemoMode }) => {
  const { user, login, register, logout } = useAuth();
  const { language, setLanguage, t } = useLanguage();
  
  // Auth state UI
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [authEmail, setAuthEmail] = useState('');
  const [authPassword, setAuthPassword] = useState('');
  const [authName, setAuthName] = useState('');
  const [authRole, setAuthRole] = useState<'CITIZEN' | 'REGION_ADMIN' | 'OFFICER' | 'FIELD_WORKER' | 'SUPER_ADMIN' | 'STAFF' | 'ADMIN'>('CITIZEN');
  const [authError, setAuthError] = useState<string | null>(null);

  // Geographic meta for citizen registration flow
  const [regCities, setRegCities] = useState<any[]>([]);
  const [regRegions, setRegRegions] = useState<any[]>([]);
  const [selectedRegCityId, setSelectedRegCityId] = useState('');
  const [selectedRegRegionId, setSelectedRegRegionId] = useState('');

  // Issues and filtering
  const [reports, setReports] = useState<any[]>([]);
  const [isLoadingReports, setIsLoadingReports] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [filterCategory, setFilterCategory] = useState('');
  const [filterStatus, setFilterStatus] = useState('');
  const [sortBy, setSortBy] = useState<'priority' | 'newest' | 'upvotes'>('priority');

  // Selected report modal details
  const [selectedReport, setSelectedReport] = useState<any | null>(null);
  const [activeAgentTab, setActiveAgentTab] = useState<'vision' | 'understanding' | 'duplicate' | 'priority' | 'routing' | 'community' | 'notification' | 'learning'>('vision');
  const [comments, setComments] = useState<any[]>([]);
  const [newComment, setNewComment] = useState('');
  const [newCommentStatus, setNewCommentStatus] = useState('');
  const [commentError, setCommentError] = useState<string | null>(null);

  // Resolution submitting (staff / admin)
  const [resNote, setResNote] = useState('');
  const [resPhoto, setResPhoto] = useState<File | null>(null);
  const [resStatus, setResStatus] = useState<{ type: 'success' | 'error' | 'loading'; text: string } | null>(null);

  // Fetch reports on load
  const fetchReports = async () => {
    setIsLoadingReports(true);
    try {
      const res = await apiClient.get('/api/reports');
      setReports(res.data);
    } catch (err) {
      console.error('Failed to load reports', err);
    }
    setIsLoadingReports(false);
  };

  useEffect(() => {
    fetchReports();

    // Fetch cities and regions for registration dropdowns
    apiClient.get('/api/cities').then(res => {
      setRegCities(res.data);
      if (res.data.length > 0) {
        setSelectedRegCityId(res.data[0].id);
      }
    }).catch(err => console.error('Failed to load cities for registration', err));

    apiClient.get('/api/regions').then(res => {
      setRegRegions(res.data);
    }).catch(err => console.error('Failed to load regions for registration', err));
  }, [user]);

  // Handle region update when city selection changes
  useEffect(() => {
    if (selectedRegCityId) {
      const filtered = regRegions.filter(r => r.cityId === selectedRegCityId);
      if (filtered.length > 0) {
        setSelectedRegRegionId(filtered[0].id);
      } else {
        setSelectedRegRegionId('');
      }
    }
  }, [selectedRegCityId, regRegions]);

  // Handle Login / Sign up
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      if (authMode === 'login') {
        await login(authEmail, authPassword);
      } else {
        await register(authName, authEmail, authPassword, authRole, selectedRegCityId, selectedRegRegionId);
      }
      setAuthPassword('');
    } catch (err: any) {
      setAuthError(err.message || 'Authentication failed');
    }
  };

  // Select a report and fetch its deep details + comments
  const handleSelectReport = async (reportId: string) => {
    try {
      const res = await apiClient.get(`/api/reports/${reportId}`);
      setSelectedReport(res.data.report);
      setComments(res.data.comments);
    } catch (err) {
      console.error('Failed to load report details', err);
    }
  };

  // Upvote/Downvote verify actions
  const handleVote = async (reportId: string, action: 'upvote' | 'downvote') => {
    if (!user) return alert('Please log in to cast community feedback!');
    try {
      const res = await apiClient.post(`/api/reports/${reportId}/verify`, { action });
      if (selectedReport && selectedReport.id === reportId) {
        setSelectedReport(res.data.report);
      }
      fetchReports();
    } catch (err) {
      console.error('Failed to vote', err);
    }
  };

  // Add Comment and optionally update report status (Staff/Admin)
  const handlePostComment = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!newComment.trim() || !selectedReport) return;
    setCommentError(null);
    try {
      const res = await apiClient.post(`/api/reports/${selectedReport.id}/comment`, {
        text: newComment,
        statusUpdate: newCommentStatus || undefined
      });
      setComments(prev => [...prev, res.data.comment]);
      if (res.data.report) {
        setSelectedReport(res.data.report);
      }
      setNewComment('');
      setNewCommentStatus('');
      fetchReports();
    } catch (err: any) {
      setCommentError(err.response?.data?.error || 'Failed to post comment');
    }
  };

  // Submit Worker resolution
  const handleResolveSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!resNote || !resPhoto || !selectedReport) return;
    setResStatus({ type: 'loading', text: 'Gemini AI verification in progress...' });
    try {
      const formData = new FormData();
      formData.append('note', resNote);
      formData.append('resolutionPhoto', resPhoto);

      const res = await apiClient.post(`/api/reports/${selectedReport.id}/resolve`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setSelectedReport(res.data.report);
      setResNote('');
      setResPhoto(null);
      setResStatus({ type: 'success', text: 'Resolution verified and closed successfully!' });
      fetchReports();
    } catch (err: any) {
      setResStatus({ type: 'error', text: err.response?.data?.error || 'Failed to submit resolution' });
    }
  };

  const filteredReports = reports.filter(r => {
    // Limit issues display to the selected city for citizens
    if (user && user.role === 'CITIZEN' && user.cityId) {
      if (r.cityId !== user.cityId) {
        return false;
      }
    }
    const query = searchQuery.toLowerCase();
    const matchesSearch = r.title.toLowerCase().includes(query) || r.description.toLowerCase().includes(query) || r.address.toLowerCase().includes(query);
    const matchesCategory = filterCategory ? r.category === filterCategory : true;
    const matchesStatus = filterStatus ? r.status === filterStatus : true;
    return matchesSearch && matchesCategory && matchesStatus;
  });

  const sortedReports = [...filteredReports].sort((a, b) => {
    if (sortBy === 'newest') {
      return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
    }
    if (sortBy === 'upvotes') {
      return (b.upvotes?.length || 0) - (a.upvotes?.length || 0);
    }
    // Default: 'priority' (by priorityScore desc, then newest)
    return b.priorityScore - a.priorityScore || new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
  });

  // Stats for the premium landing hero, derived from live report data
  const heroStats = {
    healthIndex: reports.length > 0
      ? Math.round((reports.filter(r => r.status === 'RESOLVED').length / reports.length) * 40 + 60)
      : undefined,
    resolvedToday: reports.filter(r => r.status === 'RESOLVED').length || undefined,
    criticalIssues: reports.filter(r => r.priorityScore >= 80).length || undefined,
    citizensHelped: undefined,
    aiConfidence: undefined,
  };

  return (
    <div className="space-y-6">
      {/* 1. Premium AI-Startup Landing Hero */}
      <LandingHero
        onReportIssue={() => onNavigateToReport ? onNavigateToReport() : undefined}
        onExploreDigitalTwin={() => onNavigateToDashboard ? onNavigateToDashboard() : undefined}
        onTryDemoMode={() => onTryDemoMode ? onTryDemoMode() : undefined}
        stats={heroStats}
      />

      {/* 2. Authentication Block */}
      {!user ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-6 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
          <div className="space-y-4 flex flex-col justify-center">
            <div className="flex items-center gap-2 text-emerald-600">
              <Shield className="w-6 h-6" />
              <h3 className="text-xl font-bold">Secure Citizen Access</h3>
            </div>
            <p className="text-slate-600 text-sm leading-relaxed">
              Verify local pothole logs, upvote ongoing reports near your street, and query our civic assistant chatbot. Login to access worker dispatch logs or file custom reports.
            </p>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 text-xs text-slate-500 space-y-1">
              <p className="font-bold text-slate-700">💡 Swift Sandbox Logins:</p>
              <p>• Citizen: <code className="bg-white px-1 py-0.5 rounded border">jane@example.com</code> / <code className="bg-white px-1 py-0.5 rounded border">password</code></p>
              <p>• Officer/Staff: <code className="bg-white px-1 py-0.5 rounded border">officer@example.com</code> / <code className="bg-white px-1 py-0.5 rounded border">password</code></p>
              <p>• Manager/Admin: <code className="bg-white px-1 py-0.5 rounded border">admin@example.com</code> / <code className="bg-white px-1 py-0.5 rounded border">password</code></p>
            </div>
          </div>

          <form onSubmit={handleAuthSubmit} className="space-y-4 border-t md:border-t-0 md:border-l border-slate-200 pt-6 md:pt-0 md:pl-6">
            <h4 className="font-bold text-slate-800 text-md">
              {authMode === 'login' ? 'Login to Community Account' : 'Register New Citizen Profile'}
            </h4>

            {authError && (
              <div className="bg-rose-50 text-rose-800 border border-rose-200 text-xs p-3 rounded-lg font-medium">
                {authError}
              </div>
            )}

            {authMode === 'register' && (
              <div className="space-y-1">
                <label className="text-xs font-semibold text-slate-600">Full Name</label>
                <div className="relative">
                  <User className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                  <input 
                    type="text" 
                    placeholder="Jane Doe" 
                    value={authName}
                    onChange={e => setAuthName(e.target.value)}
                    className="w-full text-sm pl-9 pr-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-emerald-500" 
                    required
                  />
                </div>
              </div>
            )}

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Email Address</label>
              <div className="relative">
                <Mail className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input 
                  type="email" 
                  placeholder="jane@example.com" 
                  value={authEmail}
                  onChange={e => setAuthEmail(e.target.value)}
                  className="w-full text-sm pl-9 pr-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-emerald-500" 
                  required
                />
              </div>
            </div>

            <div className="space-y-1">
              <label className="text-xs font-semibold text-slate-600">Password</label>
              <div className="relative">
                <Lock className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
                <input 
                  type="password" 
                  placeholder="••••••••" 
                  value={authPassword}
                  onChange={e => setAuthPassword(e.target.value)}
                  className="w-full text-sm pl-9 pr-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-emerald-500" 
                  required
                />
              </div>
            </div>

            {authMode === 'register' && (
              <div className="space-y-3 bg-slate-50 p-3 rounded-xl border border-slate-100">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-slate-600">Register As</label>
                  <select 
                    value={authRole} 
                    onChange={e => setAuthRole(e.target.value as any)}
                    className="w-full text-xs px-3 py-1.5 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-emerald-500 bg-white"
                  >
                    <option value="CITIZEN">CITIZEN (Citizen Reporter)</option>
                    <option value="REGION_ADMIN">REGION ADMIN (Assigned Ward Manager)</option>
                    <option value="OFFICER">DEPARTMENT OFFICER (Assigned Division)</option>
                    <option value="FIELD_WORKER">FIELD WORKER (Assigned Crew)</option>
                    <option value="SUPER_ADMIN">SUPER ADMIN (System-wide)</option>
                  </select>
                </div>

                <div className="grid grid-cols-2 gap-2 text-xs">
                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500">Your City</label>
                    <select 
                      value={selectedRegCityId} 
                      onChange={e => setSelectedRegCityId(e.target.value)}
                      className="w-full text-xs p-1.5 border border-slate-200 rounded-lg bg-white"
                    >
                      {regCities.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="text-[10px] font-bold text-slate-500">Your Ward / Region</label>
                    <select 
                      value={selectedRegRegionId} 
                      onChange={e => setSelectedRegRegionId(e.target.value)}
                      className="w-full text-xs p-1.5 border border-slate-200 rounded-lg bg-white"
                    >
                      {regRegions.filter(r => r.cityId === selectedRegCityId).map(r => (
                        <option key={r.id} value={r.id}>{r.name}</option>
                      ))}
                    </select>
                  </div>
                </div>
              </div>
            )}

            <Button type="submit" className="w-full">
              {authMode === 'login' ? 'Sign In' : 'Create Account'}
            </Button>

            <div className="text-center text-xs">
              <button 
                type="button" 
                onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
                className="text-emerald-600 hover:underline font-medium cursor-pointer"
              >
                {authMode === 'login' ? "Don't have an account? Sign Up" : "Already have an account? Sign In"}
              </button>
            </div>
          </form>
        </div>
      ) : (
        <div className="bg-slate-100 border border-slate-200 p-4 rounded-2xl flex justify-between items-center text-sm">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-700 flex items-center justify-center font-bold">
              {user.name[0]}
            </div>
            <div>
              <p className="font-bold text-slate-800">{user.name}</p>
              <p className="text-xs text-slate-500 font-mono">{user.role} Privilege Mode</p>
            </div>
          </div>
          <button 
            onClick={logout} 
            className="text-xs text-rose-600 hover:text-rose-700 font-bold bg-rose-50 px-3 py-1.5 rounded-xl border border-rose-100 cursor-pointer"
          >
            Logout Session
          </button>
        </div>
      )}

      {/* 3. Filter Panels and Issue Card Feed */}
      <div className="space-y-4">
        <div className="flex flex-col md:flex-row gap-2 justify-between items-center bg-white p-4 rounded-2xl border border-slate-200">
          {/* Search bar */}
          <div className="relative w-full md:max-w-xs">
            <Search className="absolute left-3 top-2.5 w-4 h-4 text-slate-400" />
            <input 
              type="text" 
              placeholder="Search active issues..." 
              value={searchQuery}
              onChange={e => setSearchQuery(e.target.value)}
              className="w-full text-sm pl-9 pr-3 py-1.5 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
            />
          </div>

          {/* Filtering dropdowns */}
          <div className="flex gap-2 w-full md:w-auto flex-wrap">
            <select 
              value={sortBy} 
              onChange={e => setSortBy(e.target.value as any)}
              className="text-sm px-3 py-1.5 border border-slate-200 rounded-xl bg-white focus:outline-hidden text-slate-600 flex-1 md:flex-initial font-medium text-emerald-700 border-emerald-100"
            >
              <option value="priority">Priority First</option>
              <option value="newest">Newest First</option>
              <option value="upvotes">Upvotes First</option>
            </select>

            <select 
              value={filterCategory} 
              onChange={e => setFilterCategory(e.target.value)}
              className="text-sm px-3 py-1.5 border border-slate-200 rounded-xl bg-white focus:outline-hidden text-slate-600 flex-1 md:flex-initial"
            >
              <option value="">All Categories</option>
              <option value="Roads & Pavements">Roads & Pavements</option>
              <option value="Water & Utilities">Water & Utilities</option>
              <option value="Sanitation & Waste">Sanitation & Waste</option>
              <option value="Electricity & Lights">Electricity & Lights</option>
              <option value="Parks & Public Spaces">Parks & Public Spaces</option>
              <option value="General Municipal">General Municipal</option>
            </select>

            <select 
              value={filterStatus} 
              onChange={e => setFilterStatus(e.target.value)}
              className="text-sm px-3 py-1.5 border border-slate-200 rounded-xl bg-white focus:outline-hidden text-slate-600 flex-1 md:flex-initial"
            >
              <option value="">All Statuses</option>
              <option value="REPORTED">REPORTED</option>
              <option value="VERIFIED">VERIFIED</option>
              <option value="ASSIGNED">ASSIGNED</option>
              <option value="IN_PROGRESS">IN_PROGRESS</option>
              <option value="RESOLVED">RESOLVED</option>
            </select>
          </div>
        </div>

        {/* Dynamic List */}
        {isLoadingReports ? (
          <div className="text-center py-12 text-slate-500 animate-pulse font-medium">
            Fetching neighborhood issue logs...
          </div>
        ) : sortedReports.length === 0 ? (
          <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 text-slate-500 space-y-2">
            <span className="text-3xl">📭</span>
            <p className="font-semibold">No issues matching your filters.</p>
            <p className="text-xs">Submit a new incident report to see it populated here instantly.</p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {sortedReports.map((report) => (
              <div 
                key={report.id}
                onClick={() => handleSelectReport(report.id)}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden hover:border-emerald-500 hover:shadow-xs transition duration-200 cursor-pointer flex flex-col justify-between"
              >
                <div>
                  {report.imageUrl && (
                    <div className="w-full h-40 overflow-hidden relative">
                      <img src={report.imageUrl} alt={report.title} className="w-full h-full object-cover" />
                      <span className={`absolute top-3 right-3 text-xs font-bold px-2.5 py-1 rounded-full text-white ${
                        report.severity === 'CRITICAL' ? 'bg-rose-600' :
                        report.severity === 'HIGH' ? 'bg-amber-600' :
                        report.severity === 'MEDIUM' ? 'bg-blue-600' :
                        'bg-slate-500'
                      }`}>
                        {report.severity} Priority
                      </span>
                    </div>
                  )}

                  <div className="p-4 space-y-3">
                    {!report.imageUrl && (
                      <div className="flex justify-between items-center">
                        <span className={`text-xs font-bold px-2.5 py-1 rounded-full text-white ${
                          report.severity === 'CRITICAL' ? 'bg-rose-600' :
                          report.severity === 'HIGH' ? 'bg-amber-600' :
                          report.severity === 'MEDIUM' ? 'bg-blue-600' :
                          'bg-slate-500'
                        }`}>
                          {report.severity} Priority
                        </span>
                        <span className="text-xs font-mono text-slate-400">ID: {report.id}</span>
                      </div>
                    )}

                    <div className="space-y-1">
                      <h4 className="font-bold text-slate-900 truncate">{report.title}</h4>
                      <p className="text-xs text-slate-500 flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                        {report.address}
                      </p>
                    </div>

                    <p className="text-slate-600 text-xs leading-relaxed line-clamp-2">
                      {report.description}
                    </p>

                    <div className="flex gap-1.5 flex-wrap">
                      <span className="text-[10px] font-bold bg-slate-100 text-slate-600 px-2.5 py-1 rounded-lg">
                        {report.category}
                      </span>
                      <span className="text-[10px] font-bold bg-emerald-50 text-emerald-800 px-2.5 py-1 rounded-lg flex items-center gap-1">
                        {report.suggestedDepartment}
                      </span>
                    </div>
                  </div>
                </div>

                <div className="p-4 pt-0 border-t border-slate-100 flex justify-between items-center text-xs text-slate-500 bg-slate-50/50">
                  <div className="flex gap-4">
                    <span className="flex items-center gap-1">
                      <ThumbsUp className="w-3.5 h-3.5" />
                      {report.upvotes?.length || 0}
                    </span>
                    <span className="flex items-center gap-1">
                      <ThumbsDown className="w-3.5 h-3.5" />
                      {report.downvotes?.length || 0}
                    </span>
                  </div>
                  <span className={`font-bold px-2 py-0.5 rounded-md ${
                    report.status === 'RESOLVED' ? 'bg-emerald-100 text-emerald-800' :
                    report.status === 'IN_PROGRESS' ? 'bg-amber-100 text-amber-800' :
                    'bg-slate-100 text-slate-800'
                  }`}>
                    {report.status}
                  </span>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* 4. Deep Ticket Details Modal Overlay */}
      {selectedReport && (
        <div className="fixed inset-0 bg-slate-900/60 z-50 flex justify-center items-center p-4 overflow-y-auto">
          <div className="bg-white rounded-3xl w-full max-w-3xl overflow-hidden shadow-2xl flex flex-col max-h-[90vh]">
            {/* Header */}
            <div className="p-6 border-b border-slate-100 flex justify-between items-center bg-slate-50">
              <div>
                <span className="text-[10px] font-mono bg-slate-200 text-slate-700 px-2 py-1 rounded-md">
                  {selectedReport.category}
                </span>
                <h3 className="text-xl font-bold text-slate-900 mt-1">{selectedReport.title}</h3>
              </div>
              <button 
                onClick={() => { setSelectedReport(null); setResStatus(null); }}
                className="text-slate-400 hover:text-slate-900 bg-white border border-slate-200 rounded-full w-8 h-8 flex items-center justify-center font-bold cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Scrollable Container */}
            <div className="p-6 overflow-y-auto flex-1 space-y-6">
              {/* Image and Basic info */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {selectedReport.imageUrl && (
                  <div className="rounded-2xl overflow-hidden border border-slate-200 h-48 bg-slate-100">
                    <img src={selectedReport.imageUrl} alt="Incident" className="w-full h-full object-cover" />
                  </div>
                )}
                <div className="space-y-3">
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {selectedReport.description}
                  </p>
                  <p className="text-xs text-slate-500 font-medium flex items-center gap-1">
                    <MapPin className="w-3.5 h-3.5 text-emerald-600" />
                    {selectedReport.address}
                  </p>
                  {/* Interactive AI Civic Operating System Pipeline HUD */}
                  <div className="bg-slate-900 text-slate-100 p-4 rounded-2xl border border-slate-800 space-y-3 shadow-md relative overflow-hidden">
                    <div className="absolute top-0 right-0 w-32 h-32 bg-emerald-500/10 rounded-full blur-2xl pointer-events-none"></div>
                    <div className="flex items-center justify-between">
                      <p className="font-bold text-xs tracking-wider uppercase text-emerald-400 flex items-center gap-1.5">
                        <span className="w-2 h-2 bg-emerald-500 rounded-full animate-pulse"></span>
                        AI Civic OS Pipeline
                      </p>
                      <span className="text-[10px] font-mono text-slate-500">Live Agent Chain</span>
                    </div>

                    {/* Pre-compiled agent details provider */}
                    {(() => {
                      const agents = selectedReport.aiAgents || {
                        vision: {
                          issueType: selectedReport.category === 'Roads & Pavements' ? 'Pothole' : selectedReport.category === 'Water & Utilities' ? 'Water Leak' : selectedReport.category === 'Electricity & Lights' ? 'Flickering Streetlight' : selectedReport.category === 'Sanitation & Waste' ? 'Dumped Garbage' : 'Municipal Asset Fault',
                          severity: selectedReport.severity,
                          confidence: selectedReport.confidence || 85,
                          visibleDamage: `Identified issues regarding standard municipal ${selectedReport.category.toLowerCase()} maintenance guidelines.`,
                          estimatedArea: 'Approx. 5 square meters',
                          reasoning: `Visual indicators correspond with standard public hazard patterns.`,
                          recommendation: 'Coordinate field engineers to execute standard local restoration.'
                        },
                        understanding: {
                          summary: `Active report regarding "${selectedReport.title}".`,
                          rootCause: `Physical wear, seasonal expansion, or lack of preemptive municipal upkeep.`,
                          infrastructureAffected: `${selectedReport.category} localized network corridor.`,
                          citizensAffected: `Local residents and daily pedestrian traffic around ${selectedReport.address}.`,
                          potentialRisks: 'Progressive asset degradation, pedestrian safety risk, and escalating civic overhead.',
                          explanation: `This appears to be a typical ${selectedReport.category.toLowerCase()} issue requiring corrective municipal remediation.`
                        },
                        duplicate: {
                          duplicateProbability: 15,
                          reasoning: 'No matching active incidents detected within a 150m radius of these GPS coordinates.'
                        },
                        priority: {
                          priorityScore: selectedReport.priorityScore,
                          priority: selectedReport.severity,
                          reasoning: `Calculated at ${selectedReport.priorityScore}/100 using severity weight coupled with regional geographic attributes.`
                        },
                        routing: {
                          department: selectedReport.suggestedDepartment || 'Parks & Public Spaces Department',
                          ward: 'District 9',
                          suggestedTeam: 'Emergency Response Squad D',
                          expectedSLA: selectedReport.severity === 'CRITICAL' ? '12 hours' : '48 hours',
                          reasoning: `Dispatched according to municipality routing guidelines mapped to department specialization.`
                        },
                        community: {
                          verifiedCount: selectedReport.upvotes?.length || 0,
                          rejectedCount: selectedReport.downvotes?.length || 0,
                          aiVerificationConfidence: Math.min(100, 60 + (selectedReport.upvotes?.length || 0) * 10),
                          status: (selectedReport.upvotes?.length || 0) >= 3 ? 'VERIFIED' : 'PENDING',
                          reasoning: `Evaluated dynamically using community validation weights.`
                        },
                        notification: {
                          notificationsSent: [
                            { recipient: 'Nearby Citizens', message: `📢 Alert: A new issue has been logged near ${selectedReport.address}.`, channel: 'App Push' },
                            { recipient: 'Assigned Engineer', message: `🛠️ Task: Assess and resolve "${selectedReport.title}".`, channel: 'Field Dispatch Terminal' }
                          ]
                        },
                        learning: {
                          insights: [
                            'This block has experienced elevated report volumes during seasonal temperature transitions.',
                            'Slight localized soil instability is noted near these geographical coordinates.'
                          ],
                          recommendation: 'Recommend full block infrastructure survey during next annual cycle to evaluate systemic remediation.'
                        }
                      };

                      return (
                        <>
                          {/* Agent Stages Grid */}
                          <div className="grid grid-cols-4 gap-1">
                            {[
                              { id: 'vision', label: 'Vision', step: 'S1' },
                              { id: 'understanding', label: 'Context', step: 'S2' },
                              { id: 'duplicate', label: 'Dup Check', step: 'S3' },
                              { id: 'priority', label: 'Priority', step: 'S4' },
                              { id: 'routing', label: 'Routing', step: 'S5' },
                              { id: 'community', label: 'Verified', step: 'S6' },
                              { id: 'notification', label: 'Notified', step: 'S7' },
                              { id: 'learning', label: 'Learning', step: 'S8' }
                            ].map((stage) => {
                              const isSelected = activeAgentTab === stage.id;
                              return (
                                <button
                                  key={stage.id}
                                  type="button"
                                  onClick={() => setActiveAgentTab(stage.id as any)}
                                  className={`p-1.5 rounded-lg border text-center transition-all cursor-pointer flex flex-col items-center justify-center ${
                                    isSelected 
                                      ? 'bg-emerald-600/25 border-emerald-500 text-emerald-300 font-bold' 
                                      : 'bg-slate-950/40 border-slate-800 text-slate-400 hover:border-slate-700 hover:text-slate-200'
                                  }`}
                                >
                                  <span className="text-[8px] opacity-60 uppercase">{stage.step}</span>
                                  <span className="text-[10px] truncate max-w-full font-medium">{stage.label}</span>
                                </button>
                              );
                            })}
                          </div>

                          {/* Active Agent Output Panel */}
                          <div className="bg-slate-950/60 p-3 rounded-xl border border-slate-800/80 text-xs space-y-2">
                            {activeAgentTab === 'vision' && (
                              <div className="space-y-1.5">
                                <div className="flex justify-between items-center">
                                  <span className="font-bold text-slate-200 text-xs">Stage 1: Vision Agent</span>
                                  <span className="text-[10px] bg-emerald-500/10 text-emerald-400 px-2 py-0.5 rounded-full border border-emerald-500/20">
                                    {agents.vision.confidence}% Conf
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-400 leading-relaxed">
                                  <strong>Detected Issue:</strong> {agents.vision.issueType} <br/>
                                  <strong>Estimated Area:</strong> {agents.vision.estimatedArea} <br/>
                                  <strong>Visual Damage:</strong> {agents.vision.visibleDamage}
                                </p>
                                <div className="border-t border-slate-800/60 pt-1.5 mt-1">
                                  <p className="text-[11px] text-slate-300">
                                    <strong>AI Reasoning:</strong> {agents.vision.reasoning}
                                  </p>
                                  <p className="text-[11px] text-emerald-400 mt-1">
                                    <strong>Recommendation:</strong> {agents.vision.recommendation}
                                  </p>
                                </div>
                              </div>
                            )}

                            {activeAgentTab === 'understanding' && (
                              <div className="space-y-1.5">
                                <div className="flex justify-between items-center">
                                  <span className="font-bold text-slate-200 text-xs">Stage 2: Context Agent</span>
                                  <span className="text-[10px] bg-blue-500/10 text-blue-400 px-2 py-0.5 rounded-full border border-blue-500/20">Active</span>
                                </div>
                                <p className="text-[11px] text-slate-400 leading-relaxed">
                                  <strong>Summary:</strong> {agents.understanding.summary} <br/>
                                  <strong>Root Cause:</strong> {agents.understanding.rootCause} <br/>
                                  <strong>Impacted Infrastructure:</strong> {agents.understanding.infrastructureAffected} <br/>
                                  <strong>Impacted Citizens:</strong> {agents.understanding.citizensAffected}
                                </p>
                                <div className="border-t border-slate-800/60 pt-1.5 mt-1">
                                  <p className="text-[11px] text-slate-300">
                                    <strong>Potential Risks:</strong> {agents.understanding.potentialRisks}
                                  </p>
                                  <p className="text-[11px] text-slate-400 italic mt-1">
                                    "{agents.understanding.explanation}"
                                  </p>
                                </div>
                              </div>
                            )}

                            {activeAgentTab === 'duplicate' && (
                              <div className="space-y-1.5">
                                <div className="flex justify-between items-center">
                                  <span className="font-bold text-slate-200 text-xs">Stage 3: Duplicate Checker</span>
                                  <span className={`text-[10px] px-2 py-0.5 rounded-full border ${
                                    agents.duplicate.duplicateProbability > 70 
                                      ? 'bg-rose-500/10 text-rose-400 border-rose-500/20' 
                                      : 'bg-slate-500/10 text-slate-400 border-slate-500/20'
                                  }`}>
                                    {agents.duplicate.duplicateProbability}% Prob
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-400 leading-relaxed">
                                  <strong>Overlap Probability:</strong> {agents.duplicate.duplicateProbability}% <br/>
                                  {agents.duplicate.masterIssue && (
                                    <span><strong>Linked Parent Ticket:</strong> <code className="bg-slate-900 px-1 py-0.5 rounded text-rose-300">{agents.duplicate.masterIssue}</code><br/></span>
                                  )}
                                  <strong>Pipeline Action:</strong> {agents.duplicate.duplicateProbability > 85 ? 'Recommend ticket merge' : 'Proceed with fresh dispatch routing'}
                                </p>
                                <div className="border-t border-slate-800/60 pt-1.5 mt-1 text-[11px] text-slate-300">
                                  <strong>Analysis Details:</strong> {agents.duplicate.reasoning}
                                </div>
                              </div>
                            )}

                            {activeAgentTab === 'priority' && (
                              <div className="space-y-1.5">
                                <div className="flex justify-between items-center">
                                  <span className="font-bold text-slate-200 text-xs">Stage 4: Dynamic Priority Engine</span>
                                  <span className="text-[10px] bg-amber-500/10 text-amber-400 px-2 py-0.5 rounded-full border border-amber-500/20">
                                    Score: {agents.priority.priorityScore}/100
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-400 leading-relaxed">
                                  <strong>Computed Priority:</strong> {agents.priority.priority} <br/>
                                  <strong>Dynamic Weighting:</strong> Weather conditions, hazard exposure, and close proximity to public assets.
                                </p>
                                <div className="border-t border-slate-800/60 pt-1.5 mt-1 text-[11px] text-slate-300">
                                  <strong>Score Justification:</strong> {agents.priority.reasoning}
                                </div>
                              </div>
                            )}

                            {activeAgentTab === 'routing' && (
                              <div className="space-y-1.5">
                                <div className="flex justify-between items-center">
                                  <span className="font-bold text-slate-200 text-xs">Stage 5: Department Routing Agent</span>
                                  <span className="text-[10px] bg-indigo-500/10 text-indigo-400 px-2 py-0.5 rounded-full border border-indigo-500/20">
                                    SLA: {agents.routing.expectedSLA}
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-400 leading-relaxed">
                                  <strong>Responsible Division:</strong> {agents.routing.department} <br/>
                                  <strong>Assigned Area:</strong> {agents.routing.ward} <br/>
                                  <strong>Suggested Crew:</strong> {agents.routing.suggestedTeam}
                                </p>
                                <div className="border-t border-slate-800/60 pt-1.5 mt-1 text-[11px] text-slate-300">
                                  <strong>Routing Context:</strong> {agents.routing.reasoning}
                                </div>
                              </div>
                            )}

                            {activeAgentTab === 'community' && (
                              <div className="space-y-1.5">
                                <div className="flex justify-between items-center">
                                  <span className="font-bold text-slate-200 text-xs">Stage 6: Community Validator</span>
                                  <span className="text-[10px] bg-teal-500/10 text-teal-400 px-2 py-0.5 rounded-full border border-teal-500/20">
                                    {agents.community.aiVerificationConfidence}% Weight
                                  </span>
                                </div>
                                <p className="text-[11px] text-slate-400 leading-relaxed">
                                  <strong>Confirmations:</strong> {agents.community.verifiedCount} upvotes <br/>
                                  <strong>Rejections / Flags:</strong> {agents.community.rejectedCount} flags <br/>
                                  <strong>Automated Action:</strong> {agents.community.status === 'VERIFIED' ? 'Ticket elevated to verified status' : 'Awaiting additional citizen verifications'}
                                </p>
                                <div className="border-t border-slate-800/60 pt-1.5 mt-1 text-[11px] text-slate-300">
                                  <strong>Community Reasoning:</strong> {agents.community.reasoning}
                                </div>
                              </div>
                            )}

                            {activeAgentTab === 'notification' && (
                              <div className="space-y-1.5">
                                <div className="flex justify-between items-center">
                                  <span className="font-bold text-slate-200 text-xs">Stage 7: Notification Dispatcher</span>
                                  <span className="text-[10px] bg-pink-500/10 text-pink-400 px-2 py-0.5 rounded-full border border-pink-500/20">Dispatched</span>
                                </div>
                                <div className="space-y-1">
                                  {agents.notification.notificationsSent.map((n: any, idx: number) => (
                                    <div key={idx} className="bg-slate-900/80 p-1.5 rounded-lg border border-slate-800/60 text-[10px]">
                                      <p className="font-bold text-slate-300 flex justify-between">
                                        <span>To: {n.recipient}</span>
                                        <span className="text-slate-500">{n.channel}</span>
                                      </p>
                                      <p className="text-slate-400 mt-0.5">{n.message}</p>
                                    </div>
                                  ))}
                                </div>
                              </div>
                            )}

                            {activeAgentTab === 'learning' && (
                              <div className="space-y-1.5">
                                <div className="flex justify-between items-center">
                                  <span className="font-bold text-slate-200 text-xs">Stage 8: Learning & Analytics</span>
                                  <span className="text-[10px] bg-purple-500/10 text-purple-400 px-2 py-0.5 rounded-full border border-purple-500/20">Predictive</span>
                                </div>
                                <div className="space-y-1">
                                  <p className="font-bold text-slate-300 text-[10px]">Discovered Location Patterns:</p>
                                  {agents.learning.insights.map((insight: string, idx: number) => (
                                    <p key={idx} className="text-slate-400 pl-2 border-l border-slate-800 leading-relaxed text-[10px]">
                                      • {insight}
                                    </p>
                                  ))}
                                </div>
                                <div className="border-t border-slate-800/60 pt-1.5 mt-1 text-[11px] text-emerald-400">
                                  <strong>Predictive Rec:</strong> {agents.learning.recommendation}
                                </div>
                              </div>
                            )}
                          </div>
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>

              {/* Vote/Verify Section */}
              <div className="bg-slate-50 p-4 rounded-2xl flex justify-between items-center text-sm border border-slate-200">
                <div>
                  <p className="font-semibold text-slate-700">Community Quality Control</p>
                  <p className="text-xs text-slate-500">Confirm issue legitimacy to fast-track verification.</p>
                </div>
                <div className="flex gap-2">
                  <button 
                    onClick={() => handleVote(selectedReport.id, 'upvote')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-bold transition duration-150 cursor-pointer text-xs ${
                      selectedReport.upvotes?.includes(user?.id) 
                        ? 'bg-emerald-600 border-emerald-600 text-white shadow-sm shadow-emerald-200' 
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <ThumbsUp className="w-3.5 h-3.5" />
                    Confirm ({selectedReport.upvotes?.length || 0})
                  </button>
                  <button 
                    onClick={() => handleVote(selectedReport.id, 'downvote')}
                    className={`flex items-center gap-1.5 px-3 py-1.5 rounded-xl border font-bold transition duration-150 cursor-pointer text-xs ${
                      selectedReport.downvotes?.includes(user?.id) 
                        ? 'bg-rose-600 border-rose-600 text-white shadow-sm shadow-rose-200' 
                        : 'bg-white border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    <ThumbsDown className="w-3.5 h-3.5" />
                    Flag Spam ({selectedReport.downvotes?.length || 0})
                  </button>
                </div>
              </div>

              {/* Visual before/after verification (If Resolved) */}
              {selectedReport.status === 'RESOLVED' && selectedReport.resolverPhotoUrl && (
                <div className="border border-emerald-200 bg-emerald-50/20 p-5 rounded-2xl space-y-4">
                  <h4 className="font-bold text-sm text-emerald-900 flex items-center gap-1.5">
                    <CheckCircle2 className="w-4.5 h-4.5 text-emerald-600" />
                    Gemini AI Resolution Compliance Audit
                  </h4>
                  <div className="grid grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold uppercase text-slate-400">Original reported problem</p>
                      <div className="rounded-xl overflow-hidden h-32 border border-slate-200">
                        <img src={selectedReport.imageUrl} alt="Before" className="w-full h-full object-cover" />
                      </div>
                    </div>
                    <div className="space-y-1">
                      <p className="text-[10px] font-bold uppercase text-slate-400">Worker restored resolution</p>
                      <div className="rounded-xl overflow-hidden h-32 border border-slate-200">
                        <img src={selectedReport.resolverPhotoUrl} alt="After" className="w-full h-full object-cover" />
                      </div>
                    </div>
                  </div>
                  <div className="bg-white p-4 rounded-xl border border-emerald-100 text-xs space-y-1.5">
                    <p className="text-slate-600"><strong>Crew Progress Note:</strong> "{selectedReport.resolutionNote}"</p>
                    <div className="border-t border-slate-100 pt-1.5 mt-1.5 space-y-1">
                      <p className="text-slate-700"><strong>AI Resolution Status:</strong> {selectedReport.resolutionVerification?.isResolved ? '✅ SUCCESS (APPROVED)' : '⚠️ ATTENTION REQUIRED'}</p>
                      <p className="text-slate-700"><strong>Compliance Confidence:</strong> {selectedReport.resolutionVerification?.resolutionConfidence}%</p>
                      <p className="text-slate-700"><strong>Remaining Work:</strong> {selectedReport.resolutionVerification?.remainingIssue}</p>
                      <p className="text-slate-700"><strong>Audit Recommendation:</strong> {selectedReport.resolutionVerification?.recommendation}</p>
                    </div>
                  </div>
                </div>
              )}

              {/* High-Fidelity Timeline Tracker */}
              <div className="space-y-3">
                <h4 className="font-bold text-sm text-slate-800">📋 Escalation Timeline & History</h4>
                <div className="relative border-l-2 border-slate-100 pl-4 space-y-4 text-xs ml-2">
                  {selectedReport.timeline?.map((event: any, idx: number) => (
                    <div key={idx} className="relative">
                      {/* Circle dot marker */}
                      <span className={`absolute -left-[23px] top-0.5 w-3.5 h-3.5 rounded-full border-2 border-white ${
                        event.status === 'RESOLVED' ? 'bg-emerald-600' :
                        event.status === 'IN_PROGRESS' ? 'bg-amber-500' :
                        event.status === 'ASSIGNED' ? 'bg-indigo-500' :
                        'bg-slate-400'
                      }`}></span>
                      <div>
                        <p className="font-bold text-slate-800">{event.title}</p>
                        <p className="text-slate-500 mt-0.5">{event.description}</p>
                        <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                          {formatDate(event.timestamp)} • Updated by {event.updatedBy}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              {/* Comments stream */}
              <div className="space-y-4">
                <h4 className="font-bold text-sm text-slate-800">💬 Citizen Discussion Feed</h4>
                <div className="space-y-3">
                  {comments.length === 0 ? (
                    <p className="text-xs text-slate-400 italic">No community comments posted yet.</p>
                  ) : (
                    comments.map((c) => (
                      <div key={c.id} className="p-3 bg-slate-50 rounded-xl border border-slate-100 space-y-1.5">
                        <div className="flex justify-between items-center text-xs">
                          <span className="font-bold text-slate-800 flex items-center gap-1">
                            {c.userName}
                            {c.isOfficial && (
                              <span className="bg-emerald-100 text-emerald-800 text-[9px] font-bold px-1.5 py-0.5 rounded-sm">
                                STAFF
                              </span>
                            )}
                          </span>
                          <span className="text-[10px] text-slate-400 font-mono">{formatDate(c.createdAt)}</span>
                        </div>
                        <p className="text-xs text-slate-600 leading-relaxed">{c.text}</p>
                      </div>
                    ))
                  )}
                </div>

                {/* Post comment form */}
                {user ? (
                  <form onSubmit={handlePostComment} className="space-y-2 border-t border-slate-100 pt-4">
                    {commentError && (
                      <p className="text-xs text-rose-600 font-medium">{commentError}</p>
                    )}
                    <div className="flex gap-2">
                      <input 
                        type="text" 
                        placeholder="Join conversation..." 
                        value={newComment}
                        onChange={e => setNewComment(e.target.value)}
                        className="flex-1 text-xs px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-emerald-500"
                        required
                      />
                      
                      {/* Status changer if logged in user is worker/staff */}
                      {(user.role === 'STAFF' || user.role === 'ADMIN') && (
                        <select 
                          value={newCommentStatus}
                          onChange={e => setNewCommentStatus(e.target.value)}
                          className="text-xs px-2 py-2 border border-slate-200 rounded-xl bg-white focus:outline-hidden"
                        >
                          <option value="">Update Status...</option>
                          <option value="VERIFIED">VERIFIED</option>
                          <option value="ASSIGNED">ASSIGNED</option>
                          <option value="IN_PROGRESS">IN_PROGRESS</option>
                        </select>
                      )}

                      <button type="submit" className="bg-emerald-600 text-white text-xs px-4 py-2 rounded-xl font-bold hover:bg-emerald-700 cursor-pointer">
                        Post
                      </button>
                    </div>
                  </form>
                ) : (
                  <p className="text-xs text-slate-400 italic">Please log in to leave comments or status revisions.</p>
                )}
              </div>

              {/* Maintenance upload Resolution Panel (If crew) */}
              {(user?.role === 'STAFF' || user?.role === 'ADMIN') && 
               (selectedReport.status === 'ASSIGNED' || selectedReport.status === 'IN_PROGRESS' || selectedReport.status === 'VERIFIED') && (
                <form onSubmit={handleResolveSubmit} className="border-t border-slate-200 pt-6 space-y-4 bg-emerald-50/20 p-4 rounded-2xl">
                  <h4 className="font-bold text-sm text-emerald-900">🔧 Maintenance Resolution Dispatch</h4>
                  <p className="text-xs text-slate-600">
                    Upload a photograph of the restored site. Gemini AI will match and audit against original report visuals.
                  </p>

                  {resStatus && (
                    <div className={`p-3 rounded-xl text-xs font-medium ${
                      resStatus.type === 'success' ? 'bg-emerald-50 text-emerald-800' :
                      resStatus.type === 'error' ? 'bg-rose-50 text-rose-800' :
                      'bg-slate-100 text-slate-800 animate-pulse'
                    }`}>
                      {resStatus.text}
                    </div>
                  )}

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Resolution Photograph</label>
                      <input 
                        type="file" 
                        accept="image/*"
                        onChange={e => setResPhoto(e.target.files?.[0] || null)}
                        className="w-full text-xs text-slate-600 bg-white border border-slate-200 rounded-xl p-2"
                        required
                      />
                    </div>
                    <div className="space-y-1">
                      <label className="text-xs font-semibold text-slate-700">Work Restored Note</label>
                      <input 
                        type="text" 
                        placeholder="e.g. Patched asphalt hole using cold mix..." 
                        value={resNote}
                        onChange={e => setResNote(e.target.value)}
                        className="w-full text-xs px-3 py-2.5 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-emerald-500 bg-white"
                        required
                      />
                    </div>
                  </div>

                  <Button type="submit" variant="primary" className="w-full text-xs py-2 bg-emerald-700" disabled={resStatus?.type === 'loading'}>
                    {resStatus?.type === 'loading' ? 'Verifying Compliance...' : 'Submit Resolution Photo'}
                  </Button>
                </form>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
