import React, { useEffect, useState } from 'react';
import { 
  BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer,
  PieChart, Pie, Cell 
} from 'recharts';
import { 
  ShieldAlert, ShieldCheck, Clock, CheckCircle, BarChart3, AlertTriangle, Layers, MapPin,
  Building2, Users, Plus, ArrowLeftRight, CheckSquare, Sparkles, HeartPulse, HardHat, FileCheck
} from 'lucide-react';
import { useAuth } from '../hooks/useAuth';
import { apiClient } from '../services/api.client';
import { IssuesMap } from '../components/dashboard/IssuesMap';
import { Button } from '../components/common/Button';
import { City, Region, Department, User, Report } from '../types';

export const DashboardPage: React.FC = () => {
  const { user } = useAuth();
  
  // Dashboard view selection (for Super Admin: 'dashboard' | 'compare' | 'manage')
  const [adminSubTab, setAdminSubTab] = useState<'dashboard' | 'compare' | 'manage'>('dashboard');

  // Metadata arrays
  const [cities, setCities] = useState<City[]>([]);
  const [regions, setRegions] = useState<Region[]>([]);
  const [departments, setDepartments] = useState<Department[]>([]);
  const [users, setUsers] = useState<User[]>([]);
  const [reports, setReports] = useState<Report[]>([]);

  // Selected filters for Super Admin dashboard
  const [selectedCityId, setSelectedCityId] = useState<string>('city_jaipur');
  const [selectedRegionId, setSelectedRegionId] = useState<string>('');

  // Live metrics
  const [metrics, setMetrics] = useState<any>(null);
  const [loading, setLoading] = useState(true);

  // Management panel states
  const [newCityName, setNewCityName] = useState('');
  const [newCityState, setNewCityState] = useState('');
  const [newCityCountry, setNewCityCountry] = useState('India');
  const [newCityLat, setNewCityLat] = useState('26.9124');
  const [newCityLng, setNewCityLng] = useState('75.7873');

  const [newRegionName, setNewRegionName] = useState('');
  const [newRegionCityId, setNewRegionCityId] = useState('');
  const [newRegionLat, setNewRegionLat] = useState('');
  const [newRegionLng, setNewRegionLng] = useState('');

  const [newDeptName, setNewDeptName] = useState('');
  const [newDeptCityId, setNewDeptCityId] = useState('');
  const [newDeptRegionId, setNewDeptRegionId] = useState('');

  const [newUserName, setNewUserName] = useState('');
  const [newUserEmail, setNewUserEmail] = useState('');
  const [newUserPassword, setNewUserPassword] = useState('');
  const [newUserRole, setNewUserRole] = useState<'CITIZEN' | 'REGION_ADMIN' | 'OFFICER' | 'FIELD_WORKER' | 'SUPER_ADMIN'>('REGION_ADMIN');
  const [newUserCityId, setNewUserCityId] = useState('');
  const [newUserRegionId, setNewUserRegionId] = useState('');
  const [newUserDeptId, setNewUserDeptId] = useState('');

  // Transfer / update state
  const [selectedTransferUserId, setSelectedTransferUserId] = useState('');
  const [transferCityId, setTransferCityId] = useState('');
  const [transferRegionId, setTransferRegionId] = useState('');
  const [transferDeptId, setTransferDeptId] = useState('');

  const [operationMsg, setOperationMsg] = useState<{ type: 'success' | 'error'; text: string } | null>(null);

  // Field Worker active issue handling
  const [assignedIssues, setAssignedIssues] = useState<Report[]>([]);
  const [repairNote, setRepairNote] = useState('');
  const [repairPhoto, setRepairPhoto] = useState<File | null>(null);
  const [selectedIssueId, setSelectedIssueId] = useState<string>('');
  const [submittingRepair, setSubmittingRepair] = useState(false);

  // Load basic lists
  const loadMetadata = async () => {
    try {
      const [citiesRes, regionsRes, deptsRes] = await Promise.all([
        apiClient.get('/api/cities'),
        apiClient.get('/api/regions'),
        apiClient.get('/api/departments')
      ]);
      setCities(citiesRes.data);
      setRegions(regionsRes.data);
      setDepartments(deptsRes.data);

      if (user && (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN')) {
        const usersRes = await apiClient.get('/api/admin/users');
        setUsers(usersRes.data);
      }
    } catch (err) {
      console.error('Failed to load metadata', err);
    }
  };

  const fetchMetrics = async () => {
    if (!user) return;
    setLoading(true);
    try {
      let queryParams = '';
      if (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN') {
        queryParams = `?cityId=${selectedCityId}&regionId=${selectedRegionId}`;
      }
      const res = await apiClient.get(`/api/admin/metrics${queryParams}`);
      setMetrics(res.data);

      // Also retrieve reports list to display
      const reportsRes = await apiClient.get(`/api/reports${queryParams}`);
      setReports(reportsRes.data);

      // If user is worker, filter specifically reports assigned to them or in region
      if (user.role === 'FIELD_WORKER') {
        const workersIssues = reportsRes.data.filter((r: Report) => 
          r.status !== 'RESOLVED' && r.status !== 'COMMUNITY_VERIFIED'
        );
        setAssignedIssues(workersIssues);
      }
    } catch (err) {
      console.error('Failed to load metrics', err);
    }
    setLoading(false);
  };

  useEffect(() => {
    loadMetadata();
  }, [user]);

  useEffect(() => {
    fetchMetrics();
  }, [user, selectedCityId, selectedRegionId]);

  // Set default form values once cities are loaded
  useEffect(() => {
    if (cities.length > 0) {
      if (!newRegionCityId) setNewRegionCityId(cities[0].id);
      if (!newDeptCityId) setNewDeptCityId(cities[0].id);
      if (!newUserCityId) setNewUserCityId(cities[0].id);
      if (!transferCityId) setTransferCityId(cities[0].id);
    }
  }, [cities]);

  // Set default regions depending on selected cities in forms
  useEffect(() => {
    const matched = regions.filter(r => r.cityId === newDeptCityId);
    if (matched.length > 0) {
      setNewDeptRegionId(matched[0].id);
    }
  }, [newDeptCityId, regions]);

  useEffect(() => {
    const matched = regions.filter(r => r.cityId === newUserCityId);
    if (matched.length > 0) {
      setNewUserRegionId(matched[0].id);
    }
  }, [newUserCityId, regions]);

  useEffect(() => {
    const matched = departments.filter(d => d.regionId === newUserRegionId);
    if (matched.length > 0) {
      setNewUserDeptId(matched[0].id);
    } else {
      setNewUserDeptId('');
    }
  }, [newUserRegionId, departments]);

  useEffect(() => {
    const matched = regions.filter(r => r.cityId === transferCityId);
    if (matched.length > 0) {
      setTransferRegionId(matched[0].id);
    }
  }, [transferCityId, regions]);

  useEffect(() => {
    const matched = departments.filter(d => d.regionId === transferRegionId);
    if (matched.length > 0) {
      setTransferDeptId(matched[0].id);
    } else {
      setTransferDeptId('');
    }
  }, [transferRegionId, departments]);

  // Handle creation of City
  const handleCreateCity = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/api/cities', {
        name: newCityName,
        state: newCityState,
        country: newCityCountry,
        latitude: newCityLat,
        longitude: newCityLng
      });
      setNewCityName('');
      setNewCityState('');
      setOperationMsg({ type: 'success', text: 'City created successfully! Active and ready for mapping.' });
      loadMetadata();
    } catch (err: any) {
      setOperationMsg({ type: 'error', text: err.response?.data?.error || 'Failed to create city' });
    }
  };

  // Handle creation of Region / Ward
  const handleCreateRegion = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/api/regions', {
        name: newRegionName,
        cityId: newRegionCityId,
        latitude: newRegionLat,
        longitude: newRegionLng,
        radiusKm: 3
      });
      setNewRegionName('');
      setNewRegionLat('');
      setNewRegionLng('');
      setOperationMsg({ type: 'success', text: 'Ward / Region established! Dispatched automatic GPS perimeter routing.' });
      loadMetadata();
    } catch (err: any) {
      setOperationMsg({ type: 'error', text: err.response?.data?.error || 'Failed to establish region' });
    }
  };

  // Handle creation of Department
  const handleCreateDepartment = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/api/departments', {
        name: newDeptName,
        cityId: newDeptCityId,
        regionId: newDeptRegionId
      });
      setNewDeptName('');
      setOperationMsg({ type: 'success', text: 'Municipal Department division activated in region.' });
      loadMetadata();
    } catch (err: any) {
      setOperationMsg({ type: 'error', text: err.response?.data?.error || 'Failed to create department' });
    }
  };

  // Handle creation of Administrator / User
  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      await apiClient.post('/api/admin/users', {
        name: newUserName,
        email: newUserEmail,
        password: newUserPassword,
        role: newUserRole,
        cityId: newUserRole !== 'SUPER_ADMIN' ? newUserCityId : undefined,
        regionId: newUserRole !== 'SUPER_ADMIN' ? newUserRegionId : undefined,
        departmentId: newUserRole === 'OFFICER' ? newUserDeptId : undefined
      });
      setNewUserName('');
      setNewUserEmail('');
      setNewUserPassword('');
      setOperationMsg({ type: 'success', text: `Authorized credential created: assigned to role [${newUserRole}].` });
      loadMetadata();
    } catch (err: any) {
      setOperationMsg({ type: 'error', text: err.response?.data?.error || 'Failed to register admin credentials' });
    }
  };

  // Handle transfer/update of User
  const handleTransferUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTransferUserId) return;
    try {
      const selectedU = users.find(u => u.id === selectedTransferUserId);
      if (!selectedU) return;
      await apiClient.put(`/api/admin/users/${selectedTransferUserId}`, {
        name: selectedU.name,
        email: selectedU.email,
        role: selectedU.role,
        cityId: transferCityId || undefined,
        regionId: transferRegionId || undefined,
        departmentId: transferDeptId || undefined
      });
      setOperationMsg({ type: 'success', text: 'Transfer completed! Assigned admin moved to new geographic boundaries.' });
      loadMetadata();
    } catch (err: any) {
      setOperationMsg({ type: 'error', text: err.response?.data?.error || 'Failed to transfer user' });
    }
  };

  // Handle worker repair resolution dispatch
  const handleWorkerResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedIssueId || !repairNote || !repairPhoto) {
      alert('Resolution photo and progress note are required!');
      return;
    }
    setSubmittingRepair(true);
    try {
      const formData = new FormData();
      formData.append('note', repairNote);
      formData.append('resolutionPhoto', repairPhoto);

      await apiClient.post(`/api/reports/${selectedIssueId}/resolve`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      setRepairNote('');
      setRepairPhoto(null);
      setSelectedIssueId('');
      alert('Repair resolution submitted and verified with Gemini Vision successfully!');
      fetchMetrics();
    } catch (err: any) {
      alert(err.response?.data?.error || 'Failed to submit repair resolution');
    }
    setSubmittingRepair(false);
  };

  if (!user || user.role === 'CITIZEN') {
    return (
      <div className="max-w-2xl mx-auto py-12 text-center space-y-4">
        <div className="w-16 h-16 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto border border-amber-200">
          <ShieldAlert className="w-8 h-8" />
        </div>
        <h3 className="text-xl font-bold text-slate-900">Restricted Management Console</h3>
        <p className="text-sm text-slate-500 max-w-md mx-auto leading-relaxed">
          The Department Analytics dashboard is restricted to designated administrators, department officers, and field workers. Please authenticate with supervisor or worker credentials to log in.
        </p>
      </div>
    );
  }

  // Calculate dynamic community health score for region admins
  // Formula: 100 - (pending issues * 4) - (SLA breaches * 10), capped at 30 min, 100 max
  const pendingCount = metrics?.metrics?.pending || 0;
  const breachesCount = metrics?.metrics?.slaBreachedCount || 0;
  const rawScore = 100 - (pendingCount * 3) - (breachesCount * 12);
  const healthScore = Math.max(45, Math.min(100, rawScore));

  const PIE_COLORS = ['#3b82f6', '#10b981', '#f59e0b', '#ec4899', '#8b5cf6', '#64748b'];

  return (
    <div className="space-y-6">
      {/* HEADER CONTROLS */}
      <div className="bg-slate-900 text-white rounded-3xl p-6 shadow-xl space-y-4 relative overflow-hidden">
        <div className="absolute top-0 right-0 w-80 h-80 bg-emerald-600/10 rounded-full filter blur-3xl"></div>
        <div className="flex flex-col md:flex-row justify-between md:items-center gap-4 relative z-10">
          <div>
            <div className="flex items-center gap-2">
              <span className="text-xs bg-emerald-500/20 text-emerald-300 font-bold uppercase tracking-widest px-3 py-1 rounded-full">
                {user.role} Dashboard
              </span>
              <span className="text-[10px] text-slate-400 font-mono">ID: {user.id}</span>
            </div>
            <h2 className="text-2xl font-black mt-1.5 tracking-tight">Civic Workload Command Center</h2>
            <p className="text-xs text-slate-400">
              {user.role === 'SUPER_ADMIN' ? 'System-wide monitoring of municipal regions, departments, and comparative city metrics.' :
               user.role === 'REGION_ADMIN' ? 'Region analytics portal: monitoring active incident queues and citizen satisfaction.' :
               user.role === 'OFFICER' ? `Department dispatcher portal: managing workload queue for ${user.departmentId ? 'assigned division' : 'department'}.` :
               'Field worker console: track and submit verification of active repairs.'}
            </p>
          </div>

          {/* SUPER ADMIN ACTIONS / SUB-TABS */}
          {(user.role === 'SUPER_ADMIN' || user.role === 'ADMIN') && (
            <div className="flex flex-wrap gap-1 bg-slate-800 p-1 rounded-xl">
              <button 
                onClick={() => setAdminSubTab('dashboard')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${adminSubTab === 'dashboard' ? 'bg-emerald-500 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
              >
                📊 Dashboard
              </button>
              <button 
                onClick={() => setAdminSubTab('compare')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${adminSubTab === 'compare' ? 'bg-emerald-500 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
              >
                ⚖️ Compare Cities
              </button>
              <button 
                onClick={() => setAdminSubTab('manage')}
                className={`px-3 py-1.5 text-xs font-semibold rounded-lg cursor-pointer ${adminSubTab === 'manage' ? 'bg-emerald-500 text-white shadow-sm' : 'text-slate-400 hover:text-white'}`}
              >
                ⚙️ Setup & Admin
              </button>
            </div>
          )}
        </div>

        {/* REGION / CITY SELECTION BAR FOR SUPER ADMINS */}
        {(user.role === 'SUPER_ADMIN' || user.role === 'ADMIN') && adminSubTab === 'dashboard' && (
          <div className="flex flex-wrap gap-4 pt-3 border-t border-slate-800 relative z-10 text-xs">
            <div className="space-y-1">
              <label className="text-slate-400 font-medium block">Active City</label>
              <select 
                value={selectedCityId}
                onChange={e => {
                  setSelectedCityId(e.target.value);
                  setSelectedRegionId(''); // reset region
                }}
                className="bg-slate-800 text-white border border-slate-700 px-3 py-1.5 rounded-xl outline-hidden focus:ring-1 focus:ring-emerald-500"
              >
                {cities.map(c => (
                  <option key={c.id} value={c.id}>{c.name} ({c.state})</option>
                ))}
              </select>
            </div>

            <div className="space-y-1">
              <label className="text-slate-400 font-medium block">Active Region / Ward</label>
              <select 
                value={selectedRegionId}
                onChange={e => setSelectedRegionId(e.target.value)}
                className="bg-slate-800 text-white border border-slate-700 px-3 py-1.5 rounded-xl outline-hidden focus:ring-1 focus:ring-emerald-500"
              >
                <option value="">-- All Regions --</option>
                {regions.filter(r => r.cityId === selectedCityId).map(r => (
                  <option key={r.id} value={r.id}>{r.name}</option>
                ))}
              </select>
            </div>
          </div>
        )}

        {/* LOCKED METRICS ANNOUNCER FOR REGIONAL ROLE */}
        {user.role !== 'SUPER_ADMIN' && user.role !== 'ADMIN' && (
          <div className="pt-3 border-t border-slate-800 text-xs text-slate-400 flex items-center gap-1.5">
            <Building2 className="w-4 h-4 text-emerald-400" />
            Locked viewport scope: 
            <strong className="text-white">
              {cities.find(c => c.id === user.cityId)?.name || 'Jaipur'}
            </strong>
            {user.regionId && (
              <>
                <span>→</span>
                <strong className="text-white">
                  {regions.find(r => r.id === user.regionId)?.name || 'Ward 12'}
                </strong>
              </>
            )}
            {user.role === 'OFFICER' && user.departmentId && (
              <>
                <span>→</span>
                <strong className="text-white">
                  {departments.find(d => d.id === user.departmentId)?.name || 'Roads Division'}
                </strong>
              </>
            )}
          </div>
        )}
      </div>

      {/* DASHBOARD TAB VIEWPORT */}
      {adminSubTab === 'dashboard' && (
        <div className="space-y-6">
          {/* STATS ROW */}
          {metrics?.metrics && (
            <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1.5">
                <div className="flex justify-between items-center text-slate-400">
                  <Layers className="w-4 h-4 text-slate-500" />
                  <span className="text-[10px] font-bold text-slate-400 font-mono uppercase">Total Issues</span>
                </div>
                <p className="text-2xl font-black text-slate-900">{metrics.metrics.total}</p>
                <p className="text-[10px] text-slate-500 font-medium">Logged incident queue</p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1.5">
                <div className="flex justify-between items-center text-slate-400">
                  <Clock className="w-4 h-4 text-indigo-500" />
                  <span className="text-[10px] font-bold text-indigo-500 font-mono uppercase">Pending</span>
                </div>
                <p className="text-2xl font-black text-slate-900">{metrics.metrics.pending}</p>
                <p className="text-[10px] text-slate-500 font-medium">Unresolved reports</p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-slate-200 shadow-xs space-y-1.5">
                <div className="flex justify-between items-center text-slate-400">
                  <CheckCircle className="w-4 h-4 text-emerald-500" />
                  <span className="text-[10px] font-bold text-emerald-500 font-mono uppercase">Resolved</span>
                </div>
                <p className="text-2xl font-black text-emerald-600">{metrics.metrics.resolved}</p>
                <p className="text-[10px] text-slate-500 font-medium">Compliance closed</p>
              </div>

              <div className="bg-white p-5 rounded-2xl border border-rose-100 shadow-xs space-y-1.5 bg-rose-50/10">
                <div className="flex justify-between items-center text-rose-500">
                  <AlertTriangle className="w-4 h-4" />
                  <span className="text-[10px] font-bold font-mono uppercase">SLA Breached</span>
                </div>
                <p className="text-2xl font-black text-rose-600">{metrics.metrics.slaBreachedCount}</p>
                <p className="text-[10px] text-rose-500/80 font-semibold">{metrics.metrics.slaRiskCount} more at critical risk</p>
              </div>
            </div>
          )}

          {/* REGIONAL STATS DETAILS (COMMUNITY HEALTH SCORE & TRENDS) */}
          {user.role === 'REGION_ADMIN' && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {/* HEALTH CARD */}
              <div className="md:col-span-1 bg-gradient-to-br from-emerald-950 to-slate-900 text-white p-5 rounded-2xl border border-slate-800 space-y-4 flex flex-col justify-between">
                <div>
                  <div className="flex items-center gap-1 text-emerald-400 font-semibold text-xs uppercase tracking-wider">
                    <HeartPulse className="w-4 h-4" /> Community Health Score
                  </div>
                  <h4 className="text-sm text-slate-300 mt-1 leading-relaxed">Dynamic neighborhood safety index based on unresolved reports & compliance response metrics.</h4>
                </div>
                <div className="py-2 text-center relative flex items-center justify-center">
                  <div className="w-28 h-28 rounded-full border-4 border-slate-800 flex flex-col items-center justify-center relative">
                    <span className="text-4xl font-extrabold text-emerald-400">{healthScore}</span>
                    <span className="text-[9px] uppercase font-bold text-slate-400 tracking-wider">INDEX</span>
                  </div>
                </div>
                <p className="text-[10px] text-slate-400 text-center font-medium">
                  {healthScore >= 85 ? '🌟 Excellent! Active civic repair responses.' : 
                   healthScore >= 70 ? '👍 Stable neighborhood conditions.' : 
                   '⚠️ Attention! High volume of pending SLA reports.'}
                </p>
              </div>

              {/* REPORT OVERVIEW MAP & LISTINGS */}
              <div className="md:col-span-2 bg-white border border-slate-200 p-5 rounded-2xl space-y-4">
                <h4 className="font-bold text-slate-800 text-sm flex items-center gap-1">
                  <CheckSquare className="w-4 h-4 text-emerald-500" /> Active Regional Reports ({reports.length})
                </h4>
                <div className="overflow-y-auto max-h-56 divide-y divide-slate-100 text-xs">
                  {reports.length === 0 ? (
                    <div className="py-8 text-center text-slate-400 italic">No reports recorded in this region.</div>
                  ) : (
                    reports.map(rep => (
                      <div key={rep.id} className="py-2.5 flex justify-between items-start gap-4">
                        <div className="truncate">
                          <p className="font-bold text-slate-800 truncate">{rep.title}</p>
                          <p className="text-slate-400 truncate text-[10px] mt-0.5">{rep.address}</p>
                        </div>
                        <span className={`px-2 py-0.5 rounded-sm text-[9px] font-bold ${
                          rep.status === 'RESOLVED' ? 'bg-emerald-50 text-emerald-700' :
                          rep.status === 'IN_PROGRESS' ? 'bg-blue-50 text-blue-700' :
                          'bg-amber-50 text-amber-700'
                        }`}>
                          {rep.status}
                        </span>
                      </div>
                    ))
                  )}
                </div>
              </div>
            </div>
          )}

          {/* FIELD WORKER CONSOLE VIEWPORT */}
          {user.role === 'FIELD_WORKER' && (
            <div className="bg-white border border-slate-200 p-6 rounded-3xl space-y-6">
              <div className="flex items-center gap-2 text-indigo-600">
                <HardHat className="w-6 h-6" />
                <h3 className="text-lg font-bold text-slate-950">Field Repair Dispatch & Resolution</h3>
              </div>
              <p className="text-xs text-slate-500 leading-relaxed">
                As a Field Worker, you are assigned to complete physical repairs within your ward. Choose an active incident from your dispatched list, record the resolution parameters, upload an image of the closed work site, and verify resolution using Gemini Vision.
              </p>

              <form onSubmit={handleWorkerResolve} className="space-y-4 border-t border-slate-100 pt-4 text-xs">
                <div className="space-y-1">
                  <label className="font-bold text-slate-700">Select Dispatched Incident <span className="text-rose-500">*</span></label>
                  <select 
                    value={selectedIssueId}
                    onChange={e => setSelectedIssueId(e.target.value)}
                    className="w-full text-sm px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-indigo-500 bg-white"
                    required
                  >
                    <option value="">-- Choose Incident from Queue --</option>
                    {assignedIssues.map(issue => (
                      <option key={issue.id} value={issue.id}>
                        [{issue.category}] {issue.title} (ID: {issue.id})
                      </option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700">Work Note / Progress Log <span className="text-rose-500">*</span></label>
                    <textarea 
                      rows={3}
                      value={repairNote}
                      onChange={e => setRepairNote(e.target.value)}
                      placeholder="Describe materials used, repair durability, and final safety status..."
                      className="w-full text-xs p-2 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-indigo-500"
                      required
                    />
                  </div>

                  <div className="space-y-1.5">
                    <label className="font-bold text-slate-700">Resolution Evidence Photo <span className="text-rose-500">*</span></label>
                    <input 
                      type="file" 
                      accept="image/*"
                      onChange={e => setRepairPhoto(e.target.files ? e.target.files[0] : null)}
                      className="w-full text-xs p-2 border border-slate-200 rounded-xl bg-slate-50"
                      required
                    />
                    <p className="text-[10px] text-slate-400">Gemini Vision will automatically audit this photo against the original incident photo for validation.</p>
                  </div>
                </div>

                <Button 
                  type="submit" 
                  className="w-full py-2 bg-indigo-600 hover:bg-indigo-700 font-bold"
                  disabled={submittingRepair}
                >
                  {submittingRepair ? 'Analyzing & Verifying Site Resolution...' : 'Submit Resolution to AI Audit'}
                </Button>
              </form>
            </div>
          )}

          {/* CHARTING GRID */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Department workload chart */}
            <div className="bg-white border border-slate-200 p-5 rounded-2xl space-y-4">
              <div>
                <h4 className="font-bold text-slate-800 text-sm">Department Workload Allocation</h4>
                <p className="text-[10px] text-slate-500">Volume of active incident dispatches per department division.</p>
              </div>
              <div className="h-64 w-full text-xs">
                {!metrics?.departmentWorkload || metrics.departmentWorkload.length === 0 ? (
                  <div className="h-full flex items-center justify-center text-slate-400 italic">No assigned department tickets.</div>
                ) : (
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart data={metrics?.departmentWorkload}>
                      <CartesianGrid strokeDasharray="3 3" stroke="#f1f5f9" />
                      <XAxis dataKey="name" stroke="#64748b" fontSize={10} tickLine={false} />
                      <YAxis stroke="#64748b" fontSize={10} tickLine={false} />
                      <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                      <Bar dataKey="value" name="Tickets" fill="#10b981" radius={[4, 4, 0, 0]} />
                    </BarChart>
                  </ResponsiveContainer>
                )}
              </div>
            </div>

            {/* Category distribution chart */}
            <div className="bg-white border border-slate-200 p-5 rounded-2xl space-y-4">
              <div>
                <h4 className="font-bold text-slate-800 text-sm">Incident Category Breakdown</h4>
                <p className="text-[10px] text-slate-500">Distribution of public reports across hazard types.</p>
              </div>
              <div className="h-64 w-full text-xs flex justify-center items-center">
                {!metrics?.categoryDistribution || metrics.categoryDistribution.length === 0 ? (
                  <div className="text-slate-400 italic">No category distributions recorded.</div>
                ) : (
                  <div className="w-full h-full flex flex-col md:flex-row items-center justify-center">
                    <div className="w-1/2 h-full">
                      <ResponsiveContainer width="100%" height="100%">
                        <PieChart>
                          <Pie
                            data={metrics?.categoryDistribution}
                            cx="50%"
                            cy="50%"
                            innerRadius={50}
                            outerRadius={70}
                            paddingAngle={4}
                            dataKey="value"
                          >
                            {metrics?.categoryDistribution.map((entry: any, index: number) => (
                              <Cell key={`cell-${index}`} fill={PIE_COLORS[index % PIE_COLORS.length]} />
                            ))}
                          </Pie>
                          <Tooltip contentStyle={{ fontSize: 11, borderRadius: 8 }} />
                        </PieChart>
                      </ResponsiveContainer>
                    </div>
                    <div className="w-1/2 flex flex-col gap-1.5 text-[10px] pl-4">
                      {metrics?.categoryDistribution.map((entry: any, idx: number) => (
                        <div key={idx} className="flex items-center gap-2">
                          <span className="w-2.5 h-2.5 rounded-sm" style={{ backgroundColor: PIE_COLORS[idx % PIE_COLORS.length] }}></span>
                          <span className="text-slate-600 truncate max-w-[120px]">{entry.name} ({entry.value})</span>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>

          {/* GEOSPATIAL MAP (Locks based on selection) */}
          <IssuesMap 
            cityId={(user.role === 'SUPER_ADMIN' || user.role === 'ADMIN') ? selectedCityId : user.cityId}
            regionId={(user.role === 'SUPER_ADMIN' || user.role === 'ADMIN') ? selectedRegionId : user.regionId}
            reports={reports}
          />
        </div>
      )}

      {/* COMPARE CITIES TAB VIEWPORT */}
      {adminSubTab === 'compare' && (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN') && (
        <div className="space-y-6">
          <div className="bg-white border border-slate-200 p-6 rounded-3xl space-y-4 shadow-xs">
            <div>
              <h3 className="font-bold text-slate-950 text-md">Inter-City SLA & Workload Comparisons</h3>
              <p className="text-xs text-slate-500">Analyze response speeds, participation levels, and category density across all municipal cities.</p>
            </div>

            <div className="overflow-x-auto border border-slate-100 rounded-2xl">
              <table className="w-full text-xs text-left text-slate-600">
                <thead className="bg-slate-50 text-slate-500 font-bold uppercase text-[10px] tracking-wider border-b border-slate-100">
                  <tr>
                    <th className="px-4 py-3">City Name</th>
                    <th className="px-4 py-3">Pending Incident Queue</th>
                    <th className="px-4 py-3">Resolved Infrastructure</th>
                    <th className="px-4 py-3">Road Hazards</th>
                    <th className="px-4 py-3">Water Issues</th>
                    <th className="px-4 py-3">Sanitation Issues</th>
                    <th className="px-4 py-3">SLA Compliance</th>
                    <th className="px-4 py-3">Citizen Participation</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {metrics?.cityComparisons?.map((c: any) => (
                    <tr key={c.id} className="hover:bg-slate-50/50">
                      <td className="px-4 py-3.5 font-bold text-slate-800">{c.name}</td>
                      <td className="px-4 py-3.5 font-mono font-bold text-indigo-600">{c.pending}</td>
                      <td className="px-4 py-3.5 font-mono font-bold text-emerald-600">{c.resolved}</td>
                      <td className="px-4 py-3.5 font-mono text-slate-500">{c.roads}</td>
                      <td className="px-4 py-3.5 font-mono text-slate-500">{c.water}</td>
                      <td className="px-4 py-3.5 font-mono text-slate-500">{c.garbage}</td>
                      <td className="px-4 py-3.5 font-semibold">
                        <span className={`px-2 py-0.5 rounded-sm font-bold text-[9px] ${
                          c.slaPerformance >= 90 ? 'bg-emerald-50 text-emerald-700' :
                          c.slaPerformance >= 70 ? 'bg-amber-50 text-amber-700' :
                          'bg-rose-50 text-rose-700'
                        }`}>
                          {c.slaPerformance}% Compliance
                        </span>
                      </td>
                      <td className="px-4 py-3.5 font-mono text-slate-500">{c.citizenParticipation} upvotes</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* SETUP & ADMIN (MANAGEMENT TAB VIEWPORT) */}
      {adminSubTab === 'manage' && (user.role === 'SUPER_ADMIN' || user.role === 'ADMIN') && (
        <div className="space-y-6">
          {/* DISPLAY MESSAGE BOX */}
          {operationMsg && (
            <div className={`p-4 rounded-xl text-xs font-semibold ${operationMsg.type === 'success' ? 'bg-emerald-50 border border-emerald-200 text-emerald-800' : 'bg-rose-50 border border-rose-200 text-rose-800'}`}>
              {operationMsg.text}
            </div>
          )}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* 1. REGION / WARD CREATOR */}
            <div className="bg-white border border-slate-200 p-5 rounded-3xl space-y-4 shadow-xs">
              <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <MapPin className="w-4 h-4 text-emerald-500" /> Create Geographic Region / Ward
              </h4>
              <form onSubmit={handleCreateRegion} className="space-y-3.5 text-xs">
                <div className="space-y-1">
                  <label className="font-medium text-slate-600">Select Parent City</label>
                  <select 
                    value={newRegionCityId}
                    onChange={e => setNewRegionCityId(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 bg-white"
                    required
                  >
                    {cities.map(c => (
                      <option key={c.id} value={c.id}>{c.name}</option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label className="font-medium text-slate-600">Region / Ward Name</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Ward 12 (Malviya Nagar)" 
                    value={newRegionName}
                    onChange={e => setNewRegionName(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2"
                    required
                  />
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="font-medium text-slate-600">Latitude (Center)</label>
                    <input 
                      type="text" 
                      placeholder="e.g. 26.8530" 
                      value={newRegionLat}
                      onChange={e => setNewRegionLat(e.target.value)}
                      className="w-full border border-slate-200 rounded-lg p-2"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-medium text-slate-600">Longitude (Center)</label>
                    <input 
                      type="text" 
                      placeholder="e.g. 75.8250" 
                      value={newRegionLng}
                      onChange={e => setNewRegionLng(e.target.value)}
                      className="w-full border border-slate-200 rounded-lg p-2"
                      required
                    />
                  </div>
                </div>

                <Button type="submit" className="w-full py-1.5">Establish Region Boundary</Button>
              </form>
            </div>

            {/* 2. DEPARTMENT CREATOR */}
            <div className="bg-white border border-slate-200 p-5 rounded-3xl space-y-4 shadow-xs">
              <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <Building2 className="w-4 h-4 text-emerald-500" /> Create Municipal Department
              </h4>
              <form onSubmit={handleCreateDepartment} className="space-y-3.5 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="font-medium text-slate-600">Parent City</label>
                    <select 
                      value={newDeptCityId}
                      onChange={e => setNewDeptCityId(e.target.value)}
                      className="w-full border border-slate-200 rounded-lg p-2 bg-white"
                      required
                    >
                      {cities.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="font-medium text-slate-600">Assigned Ward</label>
                    <select 
                      value={newDeptRegionId}
                      onChange={e => setNewDeptRegionId(e.target.value)}
                      className="w-full border border-slate-200 rounded-lg p-2 bg-white"
                      required
                    >
                      {regions.filter(r => r.cityId === newDeptCityId).map(r => (
                        <option key={r.id} value={r.id}>{r.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="space-y-1">
                  <label className="font-medium text-slate-600">Department Name</label>
                  <input 
                    type="text" 
                    placeholder="e.g. Roads Department" 
                    value={newDeptName}
                    onChange={e => setNewDeptName(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2"
                    required
                  />
                </div>

                <Button type="submit" className="w-full py-1.5">Activate Division Department</Button>
              </form>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* 3. ASSIGN/CREATE ADMINISTRATIVE SUPERVISORS */}
            <div className="bg-white border border-slate-200 p-5 rounded-3xl space-y-4 shadow-xs">
              <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <Users className="w-4 h-4 text-emerald-500" /> Create Supervisor Credentials
              </h4>
              <form onSubmit={handleCreateUser} className="space-y-3 text-xs">
                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="font-medium text-slate-600">Supervisor Name</label>
                    <input 
                      type="text" 
                      placeholder="John Officer" 
                      value={newUserName}
                      onChange={e => setNewUserName(e.target.value)}
                      className="w-full border border-slate-200 rounded-lg p-2"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-medium text-slate-600">Account Email</label>
                    <input 
                      type="email" 
                      placeholder="officer@ward12.com" 
                      value={newUserEmail}
                      onChange={e => setNewUserEmail(e.target.value)}
                      className="w-full border border-slate-200 rounded-lg p-2"
                      required
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <div className="space-y-1">
                    <label className="font-medium text-slate-600">Security Password</label>
                    <input 
                      type="password" 
                      placeholder="••••••••" 
                      value={newUserPassword}
                      onChange={e => setNewUserPassword(e.target.value)}
                      className="w-full border border-slate-200 rounded-lg p-2"
                      required
                    />
                  </div>
                  <div className="space-y-1">
                    <label className="font-medium text-slate-600">System Role</label>
                    <select 
                      value={newUserRole}
                      onChange={e => setNewUserRole(e.target.value as any)}
                      className="w-full border border-slate-200 rounded-lg p-2 bg-white"
                      required
                    >
                      <option value="REGION_ADMIN">Region Admin</option>
                      <option value="OFFICER">Department Officer</option>
                      <option value="FIELD_WORKER">Field Worker</option>
                      <option value="SUPER_ADMIN">Super Admin</option>
                    </select>
                  </div>
                </div>

                {newUserRole !== 'SUPER_ADMIN' && (
                  <div className="grid grid-cols-3 gap-2 bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                    <div className="space-y-1">
                      <label className="font-semibold text-[10px] text-slate-500">City</label>
                      <select 
                        value={newUserCityId}
                        onChange={e => setNewUserCityId(e.target.value)}
                        className="w-full text-[10px] border border-slate-200 rounded-md p-1 bg-white"
                      >
                        {cities.map(c => (
                          <option key={c.id} value={c.id}>{c.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="font-semibold text-[10px] text-slate-500">Region</label>
                      <select 
                        value={newUserRegionId}
                        onChange={e => setNewUserRegionId(e.target.value)}
                        className="w-full text-[10px] border border-slate-200 rounded-md p-1 bg-white"
                      >
                        {regions.filter(r => r.cityId === newUserCityId).map(r => (
                          <option key={r.id} value={r.id}>{r.name}</option>
                        ))}
                      </select>
                    </div>

                    <div className="space-y-1">
                      <label className="font-semibold text-[10px] text-slate-500">Department</label>
                      <select 
                        value={newUserDeptId}
                        disabled={newUserRole !== 'OFFICER'}
                        onChange={e => setNewUserDeptId(e.target.value)}
                        className="w-full text-[10px] border border-slate-200 rounded-md p-1 bg-white disabled:opacity-50"
                      >
                        <option value="">-- Select Dept --</option>
                        {departments.filter(d => d.regionId === newUserRegionId).map(d => (
                          <option key={d.id} value={d.id}>{d.name}</option>
                        ))}
                      </select>
                    </div>
                  </div>
                )}

                <Button type="submit" className="w-full py-1.5">Activate Officer Credentials</Button>
              </form>
            </div>

            {/* 4. TRANSFER OFFICER / REGIONAL ADJUSTER */}
            <div className="bg-white border border-slate-200 p-5 rounded-3xl space-y-4 shadow-xs">
              <h4 className="font-bold text-slate-900 text-sm flex items-center gap-1.5">
                <ArrowLeftRight className="w-4 h-4 text-emerald-500" /> Transfer Administrator Boundaries
              </h4>
              <form onSubmit={handleTransferUser} className="space-y-3.5 text-xs">
                <div className="space-y-1">
                  <label className="font-medium text-slate-600">Select Assigned Admin</label>
                  <select 
                    value={selectedTransferUserId}
                    onChange={e => setSelectedTransferUserId(e.target.value)}
                    className="w-full border border-slate-200 rounded-lg p-2 bg-white"
                    required
                  >
                    <option value="">-- Choose Supervisor --</option>
                    {users.filter(u => u.role !== 'SUPER_ADMIN').map(u => (
                      <option key={u.id} value={u.id}>{u.name} ({u.role})</option>
                    ))}
                  </select>
                </div>

                <div className="grid grid-cols-3 gap-2 bg-indigo-50/20 p-2.5 rounded-xl border border-indigo-100/40">
                  <div className="space-y-1">
                    <label className="font-semibold text-[10px] text-indigo-900">New City</label>
                    <select 
                      value={transferCityId}
                      onChange={e => setTransferCityId(e.target.value)}
                      className="w-full text-[10px] border border-slate-200 rounded-md p-1 bg-white"
                    >
                      {cities.map(c => (
                        <option key={c.id} value={c.id}>{c.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-[10px] text-indigo-900">New Region</label>
                    <select 
                      value={transferRegionId}
                      onChange={e => setTransferRegionId(e.target.value)}
                      className="w-full text-[10px] border border-slate-200 rounded-md p-1 bg-white"
                    >
                      {regions.filter(r => r.cityId === transferCityId).map(r => (
                        <option key={r.id} value={r.id}>{r.name}</option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1">
                    <label className="font-semibold text-[10px] text-indigo-900">New Division</label>
                    <select 
                      value={transferDeptId}
                      onChange={e => setTransferDeptId(e.target.value)}
                      className="w-full text-[10px] border border-slate-200 rounded-md p-1 bg-white"
                    >
                      <option value="">-- None/Citizen --</option>
                      {departments.filter(d => d.regionId === transferRegionId).map(d => (
                        <option key={d.id} value={d.id}>{d.name}</option>
                      ))}
                    </select>
                  </div>
                </div>

                <Button type="submit" className="w-full py-1.5 bg-indigo-600 hover:bg-indigo-700">Reassign Admin Boundaries</Button>
              </form>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
