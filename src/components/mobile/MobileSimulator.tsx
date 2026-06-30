import React, { useState, useEffect, useRef } from 'react';
import { apiClient } from '../../services/api.client';
import { useAuthContext } from '../../context/AuthContext';
import { MyImpactTab } from './MyImpactTab';
import { 
  Home, 
  Map as MapIcon, 
  PlusCircle, 
  MessageSquare, 
  User, 
  Wifi, 
  WifiOff, 
  Clock, 
  Battery, 
  Camera, 
  ChevronRight, 
  AlertTriangle, 
  CheckCircle2, 
  ThumbsUp, 
  ThumbsDown, 
  ArrowLeft,
  X,
  Plus,
  Send,
  Zap,
  Trophy,
  Mic,
  MicOff,
  Sparkles,
  Loader2
} from 'lucide-react';

export const MobileSimulator: React.FC = () => {
  const { user, login, register, logout } = useAuthContext();

  // Voice recording refs
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const audioChunksRef = useRef<Blob[]>([]);
  const recordingIntervalRef = useRef<any>(null);

  const requestMicPermission = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      stream.getTracks().forEach(track => track.stop());
      setMicPermissionGranted(true);
      return true;
    } catch (err: any) {
      console.error('Microphone permission error:', err);
      setMicPermissionGranted(false);
      setVoiceError('Microphone permission denied. Please allow microphone access in your browser.');
      return false;
    }
  };

  const handleMicTap = async (target: 'report' | 'chat') => {
    setVoiceTarget(target);
    if (isRecording) {
      await stopVoiceRecording();
    } else {
      await startVoiceRecording(target);
    }
  };

  const startVoiceRecording = async (target: 'report' | 'chat') => {
    setVoiceError(null);
    const hasPermission = await requestMicPermission();
    if (!hasPermission) return;

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      audioChunksRef.current = [];
      const mediaRecorder = new MediaRecorder(stream, { mimeType: 'audio/webm' });
      mediaRecorderRef.current = mediaRecorder;

      mediaRecorder.ondataavailable = (event) => {
        if (event.data.size > 0) {
          audioChunksRef.current.push(event.data);
        }
      };

      mediaRecorder.onstop = async () => {
        const audioBlob = new Blob(audioChunksRef.current, { type: 'audio/webm' });
        stream.getTracks().forEach(track => track.stop());
        await processVoiceRecording(audioBlob, target);
      };

      mediaRecorder.start();
      setIsRecording(true);
      setRecordingTime(0);

      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);

      pushNotification('🎙️ Recording... Speak clearly now');
    } catch (err: any) {
      console.error('Failed to start voice recording:', err);
      setVoiceError('Could not start recording. Check browser permissions.');
    }
  };

  const stopVoiceRecording = async () => {
    if (recordingIntervalRef.current) {
      clearInterval(recordingIntervalRef.current);
    }
    if (mediaRecorderRef.current && mediaRecorderRef.current.state !== 'inactive') {
      mediaRecorderRef.current.stop();
    }
    setIsRecording(false);
  };

  const processVoiceRecording = async (blob: Blob, target: 'report' | 'chat') => {
    setIsTranscribing(true);
    setVoiceError(null);
    try {
      const formData = new FormData();
      formData.append('voice', blob, 'voice_report.webm');

      pushNotification('🤖 Sending voice query to Gemini...');
      const response = await apiClient.post(`/api/voice/transcribe${target === 'report' ? '?mode=form' : ''}`, formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (response.data) {
        const { transcription, extractedFields } = response.data;
        if (transcription) {
          if (target === 'report') {
            setReportDesc(prev => prev ? `${prev}\n\n${transcription}` : transcription);
            pushNotification('📝 Speech transcribed & appended to description!');
          } else {
            setChatInput(transcription);
            pushNotification('💬 Copilot recognized voice input!');
            setTimeout(() => {
              handleAutoSendChatMessage(transcription);
            }, 300);
          }
        }
        if (extractedFields && target === 'report') {
          setReportTitle(extractedFields.title);
          setExtractedFields(extractedFields);
          pushNotification('✨ AI analyzed parameters extracted!');
        }
      }
    } catch (err: any) {
      console.error('Error transcribing audio:', err);
      setVoiceError('Failed to transcribe audio. Falling back to typing.');
      pushNotification('❌ Voice transcription failed.');
    } finally {
      setIsTranscribing(false);
    }
  };
  
  // Simulated Phone Environment
  const [phoneTime, setPhoneTime] = useState('12:00 PM');
  const [isOnline, setIsOnline] = useState(true);
  const [activeTab, setActiveTab] = useState<'home' | 'map' | 'report' | 'copilot' | 'impact' | 'profile'>('home');
  const [currentRoute, setCurrentRoute] = useState<'auth' | 'tabs' | 'detail'>('tabs');
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [activeReport, setActiveReport] = useState<any | null>(null);
  const [activeComments, setActiveComments] = useState<any[]>([]);
  const [notifications, setNotifications] = useState<any[]>([]);
  const [showNotification, setShowNotification] = useState<string | null>(null);

  // Auth Screen states (Local to phone simulation)
  const [authMode, setAuthMode] = useState<'login' | 'register'>('login');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [name, setName] = useState('');
  const [role, setRole] = useState<'CITIZEN' | 'REGION_ADMIN' | 'OFFICER' | 'FIELD_WORKER' | 'SUPER_ADMIN'>('CITIZEN');
  const [authError, setAuthError] = useState<string | null>(null);
  const [cities, setCities] = useState<any[]>([]);
  const [regions, setRegions] = useState<any[]>([]);
  const [selectedCityId, setSelectedCityId] = useState('');
  const [selectedRegionId, setSelectedRegionId] = useState('');

  // Main reports database cache
  const [reports, setReports] = useState<any[]>([]);
  const [isLoadingReports, setIsLoadingReports] = useState(true);
  const [healthScore, setHealthScore] = useState(86);

  // Form Reporting states
  const [reportTitle, setReportTitle] = useState('');
  const [reportDesc, setReportDesc] = useState('');
  const [reportImage, setReportImage] = useState<string | null>(null);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [duplicateWarning, setDuplicateWarning] = useState<any | null>(null);
  
  // Voice Recording states
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [micPermissionGranted, setMicPermissionGranted] = useState<boolean | null>(null);
  const [voiceTarget, setVoiceTarget] = useState<'report' | 'chat'>('report');
  const [extractedFields, setExtractedFields] = useState<{
    category: string;
    severity: string;
    suggestedDepartment: string;
    priority: string;
    estimatedSLA: string;
  } | null>(null);
  
  // Geolocation Simulation
  const [latitude, setLatitude] = useState(37.7749);
  const [longitude, setLongitude] = useState(-122.4194);
  const [address, setAddress] = useState('GPS Tagged Location, San Francisco, CA');
  const [gpsAccuracy, setGpsAccuracy] = useState(12);

  // Chat Copilot State
  const [chatMessages, setChatMessages] = useState<any[]>([
    {
      id: 'w1',
      sender: 'copilot',
      text: 'Hello! I am your AI Civic Copilot. Speak or type any infrastructure problem (e.g., a massive pothole, flooding pipe, or broken streetlight) and I will auto-fill your report.'
    }
  ]);
  const [chatInput, setChatInput] = useState('');
  const [isCopilotTyping, setIsCopilotTyping] = useState(false);

  // Comment Thread State
  const [newComment, setNewComment] = useState('');
  const [isPostingComment, setIsPostingComment] = useState(false);

  // Offline caching simulator queue
  const [offlineQueue, setOfflineQueue] = useState<any[]>([]);

  // Super admin city switcher
  const [activeCity, setActiveCity] = useState('San Francisco');

  // Gamification & stats
  const userPoints = 480;
  const leaderboardPos = 14;
  const badges = [
    { id: '1', title: 'Pothole Patrol', emoji: '🕳️', desc: 'Reported 3+ road repairs' },
    { id: '2', title: 'Streetlamp Sentry', emoji: '💡', desc: 'Identified electrical failures' },
    { id: '3', title: 'Eco Guardian', emoji: '🌱', desc: 'Helped clear illegal waste dumps' }
  ];

  // Update clock in header
  useEffect(() => {
    const updateTime = () => {
      const now = new Date();
      setPhoneTime(now.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }));
    };
    updateTime();
    const interval = setInterval(updateTime, 60000);
    return () => clearInterval(interval);
  }, []);

  // Sync state if user changes
  useEffect(() => {
    if (!user) {
      setCurrentRoute('auth');
    } else {
      setCurrentRoute('tabs');
    }
  }, [user]);

  // Load geo models & reports
  useEffect(() => {
    fetchReports();
    
    apiClient.get('/api/cities').then(res => {
      setCities(res.data);
      if (res.data.length > 0) {
        setSelectedCityId(res.data[0].id);
      }
    }).catch(err => console.error(err));

    apiClient.get('/api/regions').then(res => {
      setRegions(res.data);
    }).catch(err => console.error(err));
  }, []);

  // Cascade region list when city is chosen
  useEffect(() => {
    if (selectedCityId) {
      const cityRegions = regions.filter(r => r.cityId === selectedCityId);
      if (cityRegions.length > 0) {
        setSelectedRegionId(cityRegions[0].id);
      } else {
        setSelectedRegionId('');
      }
    }
  }, [selectedCityId, regions]);

  // Adjust mock coordinates when city changes
  useEffect(() => {
    if (selectedCityId) {
      const activeCity = cities.find(c => c.id === selectedCityId);
      if (activeCity) {
        setLatitude(activeCity.latitude + (Math.random() - 0.5) * 0.01);
        setLongitude(activeCity.longitude + (Math.random() - 0.5) * 0.01);
        setAddress(`GPS Location in ${activeCity.name}`);
      }
    }
  }, [selectedCityId, cities]);

  const fetchReports = async () => {
    setIsLoadingReports(true);
    try {
      const res = await apiClient.get('/api/reports');
      setReports(res.data);
      
      // Calculate health score
      const total = res.data.length;
      if (total > 0) {
        const resolved = res.data.filter((r: any) => r.status === 'RESOLVED').length;
        const score = Math.round(70 + (resolved / total) * 30);
        setHealthScore(score);
      }
    } catch (err) {
      console.error(err);
    } finally {
      setIsLoadingReports(false);
    }
  };

  // Simulated notifications dispatch
  const pushNotification = (text: string) => {
    setShowNotification(text);
    setTimeout(() => {
      setShowNotification(null);
    }, 4500);
  };

  // Auth Submissions
  const handleAuthSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setAuthError(null);
    try {
      if (authMode === 'login') {
        await login(email, password);
        pushNotification(`👋 Welcome back, ${name || 'Citizen'}!`);
      } else {
        await register(name, email, password, role, selectedCityId, selectedRegionId);
        pushNotification(`🎉 Account registered successfully!`);
      }
    } catch (err: any) {
      setAuthError(err.response?.data?.error || 'Authentication Failed');
    }
  };

  // Emergency dispatch trigger
  const triggerSOS = () => {
    pushNotification('🚨 Emergency SOS dispatched! High-voltage and water teams alerted.');
  };

  // Snaps mockup photo
  const snapMockPhoto = (imgType: 'pothole' | 'leak' | 'garbage' | 'light') => {
    const urls = {
      pothole: 'https://images.unsplash.com/photo-1515162305285-0293e4767cc2?q=80&w=400&auto=format&fit=crop',
      leak: 'https://images.unsplash.com/photo-1542013936693-8848e5742381?q=80&w=400&auto=format&fit=crop',
      garbage: 'https://images.unsplash.com/photo-1611284446314-60a58ac0deb9?q=80&w=400&auto=format&fit=crop',
      light: 'https://images.unsplash.com/photo-1506318137071-a8e063b4bec0?q=80&w=400&auto=format&fit=crop',
    };
    setReportImage(urls[imgType]);
    pushNotification('📸 Incident photo compressed & attached successfully!');
  };

  // Submit Issue Report
  const handleReportSubmit = async (force: boolean = false) => {
    if (!reportTitle.trim() || !reportDesc.trim()) {
      pushNotification('⚠️ Title and description are required.');
      return;
    }

    if (!isOnline) {
      // Offline mode caching queue
      const queuedReport = {
        title: reportTitle,
        description: reportDesc,
        latitude,
        longitude,
        address,
        cityId: selectedCityId,
        regionId: selectedRegionId,
        imageUrl: reportImage,
        createdAt: new Date().toISOString(),
      };
      setOfflineQueue(prev => [...prev, queuedReport]);
      setReportTitle('');
      setReportDesc('');
      setReportImage(null);
      pushNotification('💾 Saved report to offline queue! Auto-sync when online.');
      setActiveTab('home');
      return;
    }

    setIsSubmitting(true);
    setUploadProgress(20);

    try {
      // Simulate incremental upload progress
      const progressInt = setInterval(() => {
        setUploadProgress(prev => {
          if (prev >= 90) {
            clearInterval(progressInt);
            return 90;
          }
          return prev + 15;
        });
      }, 200);

      const formData = new FormData();
      formData.append('title', reportTitle);
      formData.append('description', reportDesc);
      formData.append('latitude', latitude.toString());
      formData.append('longitude', longitude.toString());
      formData.append('address', address);
      formData.append('cityId', selectedCityId);
      formData.append('regionId', selectedRegionId);

      if (extractedFields) {
        if (extractedFields.category) formData.append('category', extractedFields.category);
        if (extractedFields.severity) formData.append('severity', extractedFields.severity);
        if (extractedFields.suggestedDepartment) formData.append('suggestedDepartment', extractedFields.suggestedDepartment);
        if (extractedFields.priority) {
          // If priority is High, map to a priorityScore like 80, otherwise 40
          const score = extractedFields.priority.toLowerCase() === 'high' || extractedFields.priority.toLowerCase() === 'critical' ? '85' : '45';
          formData.append('priorityScore', score);
        }
      }

      if (force) {
        formData.append('forceSubmit', 'true');
      }

      // Append dummy file block for image if selected
      if (reportImage) {
        const blob = await fetch(reportImage).then(r => r.blob());
        formData.append('image', blob, 'pothole.jpg');
      }

      const res = await apiClient.post('/api/reports', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      clearInterval(progressInt);
      setUploadProgress(100);

      if (res.data && res.data.duplicateWarning) {
        setDuplicateWarning(res.data.existingReport);
        setIsSubmitting(false);
        pushNotification('⚠️ Proximity warning: Similar issue reported.');
        return;
      }

      // Success
      setIsSubmitting(false);
      setReportTitle('');
      setReportDesc('');
      setReportImage(null);
      setDuplicateWarning(null);
      setExtractedFields(null); // Clear extracted AI fields
      fetchReports();
      pushNotification('🚀 Report processed by AI and dispatched!');
      
      // Auto open details of new ticket
      if (res.data && res.data.report) {
        viewReportDetails(res.data.report.id);
      } else {
        setActiveTab('home');
      }
    } catch (err) {
      console.error(err);
      pushNotification('❌ Failed to dispatch report.');
      setIsSubmitting(false);
    }
  };

  // Join Existing ticket upvote
  const handleJoinDuplicate = async (reportId: string) => {
    try {
      await apiClient.post(`/api/reports/${reportId}/verify`, { action: 'upvote' });
      pushNotification('👍 Joined unresolved issue and upvoted!');
      setDuplicateWarning(null);
      setReportTitle('');
      setReportDesc('');
      setReportImage(null);
      fetchReports();
      viewReportDetails(reportId);
    } catch (err) {
      pushNotification('❌ Failed to join issue.');
    }
  };

  // Trigger Offline Queue synchronization when network goes online
  useEffect(() => {
    if (isOnline && offlineQueue.length > 0) {
      const syncReports = async () => {
        pushNotification(`🔄 Syncing ${offlineQueue.length} reports in background queue...`);
        for (const item of offlineQueue) {
          try {
            const formData = new FormData();
            formData.append('title', item.title);
            formData.append('description', item.description);
            formData.append('latitude', item.latitude.toString());
            formData.append('longitude', item.longitude.toString());
            formData.append('address', item.address);
            formData.append('cityId', item.cityId);
            formData.append('regionId', item.regionId);
            formData.append('forceSubmit', 'true');

            await apiClient.post('/api/reports', formData, {
              headers: { 'Content-Type': 'multipart/form-data' }
            });
          } catch (err) {
            console.error('Offline sync failed for item', err);
          }
        }
        setOfflineQueue([]);
        fetchReports();
        pushNotification('✅ Offline reports synchronized successfully!');
      };
      syncReports();
    }
  }, [isOnline]);

  // View ticket details screen
  const viewReportDetails = async (id: string) => {
    setSelectedReportId(id);
    setCurrentRoute('detail');
    try {
      const res = await apiClient.get(`/api/reports/${id}`);
      setActiveReport(res.data.report);
      setActiveComments(res.data.comments || []);
    } catch (err) {
      console.error(err);
    }
  };

  // Voting in details screen
  const handleVote = async (action: 'upvote' | 'downvote') => {
    if (!selectedReportId) return;
    try {
      const res = await apiClient.post(`/api/reports/${selectedReportId}/verify`, { action });
      setActiveReport(res.data.report);
      fetchReports();
      pushNotification('🗳️ Vote recorded successfully.');
    } catch (err) {
      pushNotification('❌ Login required to verify reports.');
    }
  };

  // Adding comments
  const handleCommentSubmit = async () => {
    if (!newComment.trim() || !selectedReportId) return;
    setIsPostingComment(true);
    try {
      const res = await apiClient.post(`/api/reports/${selectedReportId}/comment`, { text: newComment });
      setActiveComments(prev => [res.data.comment, ...prev]);
      setNewComment('');
      pushNotification('💬 Comment posted!');
    } catch (err) {
      pushNotification('❌ Failed to add comment.');
    } finally {
      setIsPostingComment(false);
    }
  };

  // AI Copilot response triggers
  const handleAutoSendChatMessage = (userText: string) => {
    if (!userText.trim()) return;

    const userMsg = { id: `u_${Date.now()}`, sender: 'user', text: userText };
    setChatMessages(prev => [...prev, userMsg]);
    setIsCopilotTyping(true);

    setTimeout(() => {
      let reply = "I've analyzed your description. I can draft a formal dispatch report for you.";
      let draftData: any = null;

      const lower = userText.toLowerCase();

      if (lower.includes('pending') || lower.includes('show my reports') || lower.includes('my pending')) {
        const pending = reports.filter(r => r.status === 'PENDING' || r.status === 'ASSIGNED');
        if (pending.length > 0) {
          reply = `You have ${pending.length} pending or assigned reports in this area:\n\n` + 
            pending.map((r, i) => `${i + 1}. 📝 **${r.title}**\n   📍 *${r.address}*\n   Status: **${r.status}**`).join('\n\n') +
            `\n\nYou can track real-time resolution under the **Impact & Analytics** tab.`;
        } else {
          reply = "You do not have any pending reports. All your reported neighborhood issues are fully resolved or verified! Excellent work!";
        }
      } else if (lower.includes('water leakage') || lower.includes('leak nearby') || lower.includes('water leak')) {
        const leaks = reports.filter(r => r.category === 'Water & Utilities' || r.title.toLowerCase().includes('leak'));
        if (leaks.length > 0) {
          reply = `Yes, I found ${leaks.length} water-related issues reported nearby:\n\n` +
            leaks.map((r, i) => `${i + 1}. 💧 **${r.title}**\n   📍 *${r.address}*\n   Status: **${r.status}** (SLA: ${r.slaDeadline || '24 hours'})`).join('\n\n');
        } else {
          reply = "I don't see any active water leakage reported near your coordinates. If you've spotted one, you can say 'Report water leakage' or click the **Report Issue** tab to log it!";
        }
      } else if (lower.includes('report a pothole') || lower.includes('pothole near me')) {
        reply = "I've detected you want to report a pothole. I've pre-filled a high-priority 'Deep Roadway Pothole repair' draft for you!";
        draftData = {
          title: 'Deep Roadway Pothole repair',
          desc: 'Large road pothole causing traffic slowdowns and safety hazards on the lane.',
          imgType: 'pothole'
        };
      } else if (lower.includes('streetlight') || lower.includes('bulb') || lower.includes('lamp') || lower.includes('light')) {
        reply = "I detected a Streetlight / Electrical Failure. I have formulated a repair ticket for our Electricity Division to fix.";
        draftData = {
          title: 'Broken / Flickering Streetlight',
          desc: `Discovered a broken streetlight bulb causing dark pathways and security concerns. ${userText}`,
          imgType: 'light'
        };
      } else if (lower.includes('pothole') || lower.includes('asphalt') || lower.includes('cracks') || lower.includes('pavement')) {
        reply = "I detected a Roadway Asphalt Pothole. I've formulated a patching ticket for our Street Maintenance crew.";
        draftData = {
          title: 'Deep Roadway Pothole repair',
          desc: `Deep street pothole detected requiring immediate asphalt refilling. ${userText}`,
          imgType: 'pothole'
        };
      } else if (lower.includes('leak') || lower.includes('water') || lower.includes('flooding') || lower.includes('pipe') || lower.includes('drain')) {
        reply = "I detected an active Water Pipeline leakage or drainage failure. I've formulated a public utilities checkup ticket.";
        draftData = {
          title: 'Burst Water Utility Pipe Flowing',
          desc: `Active burst water pipe causing street flooding or wastage. ${userText}`,
          imgType: 'leak'
        };
      } else if (lower.includes('trash') || lower.includes('garbage') || lower.includes('dumped') || lower.includes('sanitation')) {
        reply = "I detected illegal waste dumping or sanitation heap. I've formulated a trash collection order.";
        draftData = {
          title: 'Illegal Trash / Garbage dumping cleanup',
          desc: `Uncollected trash pile requiring public sanitation truck sweeper. ${userText}`,
          imgType: 'garbage'
        };
      }

      setChatMessages(prev => [...prev, {
        id: `c_${Date.now()}`,
        sender: 'copilot',
        text: reply + (draftData ? " Would you like to pre-fill the report form with this draft?" : ""),
        draft: draftData
      }]);
      setIsCopilotTyping(false);
    }, 1200);
  };

  const handleSendChatMessage = () => {
    if (!chatInput.trim()) return;
    const userText = chatInput;
    setChatInput('');
    handleAutoSendChatMessage(userText);
  };

  const handleApplyChatDraft = (draft: any) => {
    setReportTitle(draft.title);
    setReportDesc(draft.desc);
    snapMockPhoto(draft.imgType);
    setActiveTab('report');
    pushNotification('🚀 Form drafted! Confirm GPS and tap dispatch.');
  };

  return (
    <div className="flex flex-col items-center justify-center p-4 bg-slate-950/5 rounded-3xl border border-slate-200/50 min-h-[750px] shadow-xs relative overflow-hidden">
      
      {/* Simulation Master Controller HUD */}
      <div className="w-full max-w-sm mb-4 px-3 py-2 bg-white rounded-2xl border border-slate-200 flex items-center justify-between shadow-xs text-xs">
        <div className="flex items-center gap-2">
          <div className={`w-2.5 h-2.5 rounded-full ${isOnline ? 'bg-emerald-500 animate-pulse' : 'bg-slate-400'}`} />
          <span className="font-bold text-slate-700">Expo Network State:</span>
        </div>
        <div className="flex gap-2">
          <button 
            onClick={() => setIsOnline(true)}
            className={`px-2.5 py-1 rounded-lg font-semibold transition ${isOnline ? 'bg-emerald-600 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            Online
          </button>
          <button 
            onClick={() => setIsOnline(false)}
            className={`px-2.5 py-1 rounded-lg font-semibold transition ${!isOnline ? 'bg-slate-700 text-white shadow-xs' : 'bg-slate-100 text-slate-600 hover:bg-slate-200'}`}
          >
            Offline
          </button>
        </div>
      </div>

      {/* 📱 SMARTPHONE DEVICE FRAME */}
      <div className="w-[370px] h-[780px] bg-slate-900 rounded-[50px] p-3.5 shadow-2xl relative border-4 border-slate-800 flex flex-col overflow-hidden">
        
        {/* Physical Speaker and Notch */}
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-40 h-7 bg-slate-900 rounded-b-2xl z-40 flex items-center justify-center gap-2">
          <div className="w-12 h-1 bg-slate-800 rounded-full" />
          <div className="w-2.5 h-2.5 bg-slate-950 rounded-full border border-slate-800" />
        </div>

        {/* Dynamic Push Notification Bar */}
        {showNotification && (
          <div className="absolute top-10 left-4 right-4 bg-white/95 backdrop-blur-md rounded-2xl p-3 border border-emerald-100 shadow-xl z-50 flex gap-2 items-center text-xs animate-bounce animate-duration-1000">
            <span className="text-lg">🔔</span>
            <div className="flex-1">
              <p className="font-bold text-slate-800 leading-tight">Expo Push Dispatch</p>
              <p className="text-slate-600 text-[10px] mt-0.5">{showNotification}</p>
            </div>
            <button onClick={() => setShowNotification(null)} className="text-slate-400 hover:text-slate-600">
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {/* Simulated Phone Content Screen */}
        <div className="w-full h-full bg-slate-50 rounded-[38px] overflow-hidden flex flex-col relative border border-slate-950/20">
          
          {/* Status Bar */}
          <div className="h-9 px-6 pt-2 flex justify-between items-center bg-white border-b border-slate-100 text-[11px] font-bold text-slate-700 z-30 select-none">
            <span className="font-sans">{phoneTime}</span>
            <div className="flex items-center gap-1.5">
              {offlineQueue.length > 0 && (
                <span className="bg-amber-100 text-amber-800 px-1.5 py-0.5 rounded-full text-[9px] font-bold">
                  💾 {offlineQueue.length}
                </span>
              )}
              {isOnline ? <Wifi className="w-3 h-3 text-slate-700" /> : <WifiOff className="w-3 h-3 text-rose-500" />}
              <span className="text-[10px]">5G</span>
              <Battery className="w-3.5 h-3.5 text-slate-700" />
            </div>
          </div>

          {/* SCREEN ROUTING */}

          {/* 1. AUTH SCREEN */}
          {currentRoute === 'auth' && (
            <div className="flex-1 flex flex-col justify-center p-5 bg-white overflow-y-auto">
              <div className="text-center mb-6">
                <h2 className="text-2xl font-black text-slate-900 tracking-tight">Community Saver</h2>
                <p className="text-xs text-slate-500 mt-1">Simulated Mobile Client</p>
              </div>

              <form onSubmit={handleAuthSubmit} className="space-y-3.5">
                <div className="bg-emerald-50 text-emerald-800 p-2.5 rounded-xl text-[10px] font-medium border border-emerald-100">
                  🔐 JWT auth and Secure Store session persistence fully integrated.
                </div>

                {authError && (
                  <div className="p-2.5 bg-rose-50 border border-rose-200 text-rose-800 text-xs rounded-xl font-medium">
                    ⚠️ {authError}
                  </div>
                )}

                {authMode === 'register' && (
                  <div>
                    <label className="text-[10px] font-bold text-slate-600 block mb-1">Full Name</label>
                    <input 
                      type="text" 
                      placeholder="e.g., John Doe" 
                      value={name} 
                      onChange={e => setName(e.target.value)}
                      className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden"
                      required
                    />
                  </div>
                )}

                <div>
                  <label className="text-[10px] font-bold text-slate-600 block mb-1">Email Address</label>
                  <input 
                    type="email" 
                    placeholder="name@email.com" 
                    value={email} 
                    onChange={e => setEmail(e.target.value)}
                    className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden"
                    required
                  />
                </div>

                <div>
                  <label className="text-[10px] font-bold text-slate-600 block mb-1">Password</label>
                  <input 
                    type="password" 
                    placeholder="••••••••" 
                    value={password} 
                    onChange={e => setPassword(e.target.value)}
                    className="w-full text-xs px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl focus:outline-hidden"
                    required
                  />
                </div>

                {authMode === 'register' && (
                  <div className="space-y-3 p-2 bg-slate-50 rounded-xl border border-slate-100">
                    <div>
                      <label className="text-[9px] font-bold text-slate-500 block mb-0.5">Mobile Role</label>
                      <select 
                        value={role} 
                        onChange={e => setRole(e.target.value as any)}
                        className="w-full text-xs p-1 border border-slate-200 bg-white rounded-lg"
                      >
                        <option value="CITIZEN">Citizen Reporter</option>
                        <option value="REGION_ADMIN">Region Admin</option>
                        <option value="OFFICER">Department Officer</option>
                        <option value="FIELD_WORKER">Field Worker</option>
                        <option value="SUPER_ADMIN">Super Admin</option>
                      </select>
                    </div>

                    <div className="grid grid-cols-2 gap-2">
                      <div>
                        <label className="text-[9px] font-bold text-slate-500 block mb-0.5">City</label>
                        <select 
                          value={selectedCityId} 
                          onChange={e => setSelectedCityId(e.target.value)}
                          className="w-full text-xs p-1 border border-slate-200 bg-white rounded-lg"
                        >
                          {cities.map(c => <option key={c.id} value={c.id}>{c.name}</option>)}
                        </select>
                      </div>
                      <div>
                        <label className="text-[9px] font-bold text-slate-500 block mb-0.5">Ward</label>
                        <select 
                          value={selectedRegionId} 
                          onChange={e => setSelectedRegionId(e.target.value)}
                          className="w-full text-xs p-1 border border-slate-200 bg-white rounded-lg"
                        >
                          {regions.filter(r => r.cityId === selectedCityId).map(r => <option key={r.id} value={r.id}>{r.name}</option>)}
                        </select>
                      </div>
                    </div>
                  </div>
                )}

                <button 
                  type="submit" 
                  className="w-full bg-emerald-600 hover:bg-emerald-700 text-white font-bold py-2 rounded-xl text-xs shadow-xs"
                >
                  {authMode === 'login' ? 'Sign In' : 'Create Account'}
                </button>

                <div className="text-center mt-4">
                  <button 
                    type="button"
                    onClick={() => setAuthMode(authMode === 'login' ? 'register' : 'login')}
                    className="text-emerald-600 font-semibold text-xs hover:underline"
                  >
                    {authMode === 'login' ? "Don't have an account? Sign Up" : "Already registered? Sign In"}
                  </button>
                </div>
              </form>
            </div>
          )}

          {/* 2. TABS INTERFACES */}
          {currentRoute === 'tabs' && (
            <div className="flex-1 flex flex-col h-full overflow-hidden">
              
              {/* TAB SCROLLABLE VIEWPORTS */}
              <div className="flex-1 overflow-y-auto">
                
                {/* A. HOME TAB VIEWPORT */}
                {activeTab === 'home' && (
                  <div className="p-4 space-y-4">
                    {/* Welcome Header */}
                    <div className="flex justify-between items-center">
                      <div>
                        <h4 className="font-extrabold text-slate-900 text-lg leading-tight">Hello, {user?.name || 'Citizen'}</h4>
                        <p className="text-[10px] text-slate-400 font-bold tracking-wide uppercase mt-0.5">
                          📍 SF • {user?.role || 'CITIZEN'}
                        </p>
                      </div>
                      <button onClick={logout} className="p-1 px-2.5 text-[10px] bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-lg font-bold">
                        Logout
                      </button>
                    </div>

                    {/* Emergency button */}
                    <button 
                      onClick={triggerSOS}
                      className="w-full bg-rose-100 hover:bg-rose-200 border border-rose-200 rounded-2xl p-3 flex items-center gap-3 text-left transition"
                    >
                      <span className="text-xl">⚡</span>
                      <div>
                        <p className="text-[11px] font-black text-rose-900 leading-tight tracking-wide">EMERGENCY REPORT DISPATCH</p>
                        <p className="text-[9px] text-rose-700 font-semibold mt-0.5">Broadcast active road bursts or line safety risks</p>
                      </div>
                    </button>

                    {/* Health Score Gauge */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs">
                      <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Community Health Index</p>
                      <div className="flex items-center gap-3.5 mt-2.5">
                        <div className="w-14 h-14 rounded-full bg-emerald-50 border-4 border-emerald-500 flex items-center justify-center">
                          <span className="text-emerald-700 font-black text-sm">{healthScore}</span>
                        </div>
                        <div className="flex-1">
                          <p className="text-[11px] font-bold text-slate-800">Excellent Ward Compliance</p>
                          <p className="text-[9px] text-slate-500 mt-0.5">Average pothole repair SLA completed under 12 hrs in your area.</p>
                        </div>
                      </div>
                    </div>

                    {/* Dynamic Active Alerts */}
                    <div className="bg-amber-50/50 rounded-2xl border border-amber-200 p-3">
                      <p className="text-[10px] font-bold text-amber-800">⚠️ Live Alert Bulletin</p>
                      <p className="text-[9px] text-amber-700 mt-1 leading-normal">
                        Water mains cleaning ongoing in Division 3 this Sunday. Brief pressure fluctuations expected.
                      </p>
                    </div>

                    {/* Quick AI shortcut banner */}
                    <button 
                      onClick={() => setActiveTab('copilot')}
                      className="w-full bg-emerald-50 hover:bg-emerald-100 border border-emerald-200 rounded-2xl p-3 flex items-center gap-3 text-left transition"
                    >
                      <span className="text-lg">🤖</span>
                      <div className="flex-1">
                        <p className="text-[11px] font-bold text-emerald-900">Chat with Citizen Copilot</p>
                        <p className="text-[9px] text-emerald-700 mt-0.5">"Pothole reported near library entrance." Drafts instantly.</p>
                      </div>
                      <ChevronRight className="w-4 h-4 text-emerald-700" />
                    </button>

                    {/* Nearby / Unresolved Issues list */}
                    <div className="space-y-2.5">
                      <div className="flex justify-between items-center">
                        <h5 className="font-extrabold text-xs text-slate-800 uppercase tracking-wider">Trending Unresolved</h5>
                        <button onClick={fetchReports} className="text-[10px] text-emerald-600 font-bold hover:underline">Refresh</button>
                      </div>

                      {isLoadingReports ? (
                        <div className="text-center py-4 text-xs text-slate-500">Loading nearby reports...</div>
                      ) : reports.length === 0 ? (
                        <div className="text-center py-4 text-xs text-slate-400 bg-white border border-slate-200 rounded-2xl">
                          Clean town! No unresolved reports nearby.
                        </div>
                      ) : (
                        reports.map((r) => (
                          <div 
                            key={r.id}
                            onClick={() => viewReportDetails(r.id)}
                            className="bg-white border border-slate-200 hover:border-emerald-300 rounded-2xl p-3 shadow-xs cursor-pointer text-left transition"
                          >
                            <div className="flex justify-between items-center text-[9px] text-slate-400 font-bold">
                              <span>📂 {r.category}</span>
                              <span className={`px-1.5 py-0.5 rounded-md ${r.status === 'RESOLVED' ? 'bg-emerald-50 text-emerald-700' : r.status === 'IN_PROGRESS' ? 'bg-amber-50 text-amber-700' : 'bg-rose-50 text-rose-700'}`}>
                                {r.status}
                              </span>
                            </div>
                            <h6 className="font-bold text-slate-800 text-xs mt-1.5 leading-snug">{r.title}</h6>
                            <p className="text-[10px] text-slate-500 mt-1">📍 {r.address}</p>
                            <div className="flex justify-between items-center text-[9px] text-slate-400 mt-2 pt-2 border-t border-slate-100">
                              <span>👍 {r.upvotes?.length || 0} confirmations</span>
                              <span className="text-emerald-600 font-bold">View details →</span>
                            </div>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                )}

                {/* B. MAP VIEWPORT */}
                {activeTab === 'map' && (
                  <div className="w-full h-full relative flex flex-col bg-slate-100">
                    {/* Simulated SVG Map */}
                    <div className="flex-1 relative overflow-hidden bg-emerald-50/20 p-4">
                      {/* Grid overlay */}
                      <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(0,0,0,0.05)_1px,transparent_1px),linear-gradient(to_bottom,rgba(0,0,0,0.05)_1px,transparent_1px)] bg-[size:24px_24px]" />
                      
                      {/* Current GPS dot */}
                      <div className="absolute top-[35%] left-[45%] w-5 h-5 rounded-full bg-blue-500/20 border-2 border-blue-600 flex items-center justify-center z-20">
                        <div className="w-2.5 h-2.5 rounded-full bg-blue-600 animate-pulse" />
                      </div>

                      {/* Mock Streets and Parks */}
                      <div className="absolute top-[10%] left-[5%] w-[90%] h-3 bg-slate-300/40 rounded-full rotate-2" />
                      <div className="absolute top-[45%] left-0 w-full h-4 bg-slate-300/40 rounded-full -rotate-3" />
                      <div className="absolute top-0 left-[60%] w-4 h-full bg-slate-300/40 rounded-full" />
                      <div className="absolute top-[65%] left-[10%] w-[35%] h-[20%] bg-emerald-100 rounded-3xl border border-emerald-200 flex items-center justify-center">
                        <span className="text-[8px] text-emerald-800 font-extrabold uppercase">Mission Park</span>
                      </div>

                      {/* Pins matching database */}
                      {reports.map((r, i) => {
                        // Generate random but stable visual grid spots
                        const spots = [
                          { top: '15%', left: '30%' },
                          { top: '25%', left: '70%' },
                          { top: '55%', left: '25%' },
                          { top: '50%', left: '80%' },
                          { top: '75%', left: '60%' },
                        ];
                        const spot = spots[i % spots.length];
                        const pinColor = r.status === 'RESOLVED' ? 'bg-emerald-500' : r.status === 'IN_PROGRESS' ? 'bg-amber-500' : 'bg-rose-500';

                        return (
                          <div 
                            key={r.id}
                            style={{ top: spot.top, left: spot.left }}
                            onClick={() => viewReportDetails(r.id)}
                            className="absolute -translate-x-1/2 -translate-y-1/2 z-20 cursor-pointer group"
                          >
                            <div className={`w-3.5 h-3.5 rounded-full border border-white ${pinColor} shadow-md flex items-center justify-center animate-bounce hover:scale-125 transition`} />
                            
                            {/* Hover tooltip */}
                            <div className="absolute bottom-5 left-1/2 -translate-x-1/2 bg-slate-900 text-white font-bold p-1 px-1.5 rounded-md text-[8px] whitespace-nowrap shadow-xl scale-0 group-hover:scale-100 transition z-30">
                              {r.title.slice(0, 18)}...
                            </div>
                          </div>
                        );
                      })}
                    </div>

                    {/* HUD legend */}
                    <div className="bg-white/95 backdrop-blur-md p-3 border-t border-slate-200 flex items-center justify-between text-[10px] font-bold text-slate-700">
                      <span className="uppercase text-[9px] tracking-wide text-slate-400">Map Legend</span>
                      <div className="flex gap-3">
                        <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-rose-500 rounded-full" /> Pending</span>
                        <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-amber-500 rounded-full" /> Progress</span>
                        <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-emerald-500 rounded-full" /> Resolved</span>
                      </div>
                    </div>
                  </div>
                )}

                {/* C. REPORT TAB VIEWPORT */}
                {activeTab === 'report' && (
                  <div className="p-4 space-y-4">
                    <h5 className="font-extrabold text-slate-900 text-sm">Draft Infrastructure Report</h5>

                    {duplicateWarning && (
                      <div className="bg-amber-50 border border-amber-200 rounded-2xl p-3 text-left space-y-2">
                        <h6 className="font-bold text-amber-900 text-xs">⚠️ AI Duplicate Warning</h6>
                        <p className="text-[10px] text-amber-800 leading-normal">
                          Similar unresolved report found nearby: <strong>"{duplicateWarning.title}"</strong> at <em>{duplicateWarning.address}</em>.
                        </p>
                        <div className="flex gap-2">
                          <button 
                            onClick={() => handleJoinDuplicate(duplicateWarning.id)}
                            className="bg-amber-600 hover:bg-amber-700 text-white text-[9px] font-bold p-1 px-2 rounded-lg"
                          >
                            Join & Upvote
                          </button>
                          <button 
                            onClick={() => handleReportSubmit(true)}
                            className="bg-slate-200 hover:bg-slate-300 text-slate-800 text-[9px] font-bold p-1 px-2 rounded-lg"
                          >
                            Submit anyway
                          </button>
                        </div>
                      </div>
                    )}

                    {/* Mock GPS block */}
                    <div className="bg-slate-100 rounded-2xl p-3 border border-slate-200 space-y-1.5 text-left text-[10px]">
                      <div className="flex justify-between items-center text-[9px] text-slate-400 font-bold uppercase">
                        <span>📍 GPS Locked</span>
                        <span>± {gpsAccuracy}m accuracy</span>
                      </div>
                      <p className="font-mono text-slate-700">{latitude.toFixed(5)}, {longitude.toFixed(5)}</p>
                      <p className="text-slate-600">Geocoded Address: <em className="text-slate-900 not-italic font-medium">{address}</em></p>
                    </div>

                    {/* Camera Snapper Mockups */}
                    <div className="bg-white rounded-2xl border border-slate-200 p-3.5 shadow-xs text-left">
                      <p className="text-[10px] font-bold text-slate-500 uppercase">Attach Photo</p>
                      <p className="text-[9px] text-slate-400 mt-0.5">Mock camera. Click any button to snap instance:</p>
                      
                      {reportImage ? (
                        <div className="mt-3 relative rounded-xl overflow-hidden border">
                          <img src={reportImage} alt="Preview" className="w-full h-24 object-cover" />
                          <button 
                            onClick={() => setReportImage(null)}
                            className="absolute bottom-2 right-2 bg-black/80 text-white font-bold p-1 px-2 rounded-md text-[9px]"
                          >
                            Remove
                          </button>
                        </div>
                      ) : (
                        <div className="grid grid-cols-4 gap-1.5 mt-2.5">
                          <button onClick={() => snapMockPhoto('pothole')} className="bg-slate-50 hover:bg-slate-100 p-2.5 rounded-xl border text-[9px] font-bold text-slate-600">🕳️ Pothole</button>
                          <button onClick={() => snapMockPhoto('leak')} className="bg-slate-50 hover:bg-slate-100 p-2.5 rounded-xl border text-[9px] font-bold text-slate-600">💧 Pipe leak</button>
                          <button onClick={() => snapMockPhoto('garbage')} className="bg-slate-50 hover:bg-slate-100 p-2.5 rounded-xl border text-[9px] font-bold text-slate-600">🗑️ Garbage</button>
                          <button onClick={() => snapMockPhoto('light')} className="bg-slate-50 hover:bg-slate-100 p-2.5 rounded-xl border text-[9px] font-bold text-slate-600">💡 Light</button>
                        </div>
                      )}
                    </div>

                    {/* Voice Reporter Panel */}
                    <div className="bg-slate-900 text-white rounded-2xl p-4 shadow-xs text-left relative overflow-hidden">
                      <div className="absolute top-0 right-0 p-3 bg-indigo-600/20 rounded-bl-3xl">
                        <Sparkles className="w-4 h-4 text-indigo-400 animate-pulse" />
                      </div>

                      <h4 className="text-xs font-bold text-slate-200">Voice-to-Form Reporter</h4>
                      <p className="text-[10px] text-slate-400 mt-1">Tap microphone, explain your issue in normal speech, and Gemini AI will auto-fill everything!</p>

                      <div className="mt-4 flex items-center justify-between gap-3">
                        {isRecording && voiceTarget === 'report' ? (
                          <div className="flex-1 flex items-center gap-3">
                            {/* Soundwave animation */}
                            <div className="flex gap-1 items-center h-6">
                              <span className="w-1 h-3 bg-red-500 rounded-full animate-bounce" style={{ animationDelay: '0ms' }} />
                              <span className="w-1 h-5 bg-red-400 rounded-full animate-bounce" style={{ animationDelay: '150ms' }} />
                              <span className="w-1 h-2 bg-red-500 rounded-full animate-bounce" style={{ animationDelay: '300ms' }} />
                              <span className="w-1 h-6 bg-red-400 rounded-full animate-bounce" style={{ animationDelay: '450ms' }} />
                              <span className="w-1 h-4 bg-red-500 rounded-full animate-bounce" style={{ animationDelay: '600ms' }} />
                            </div>
                            <span className="text-xs font-mono font-bold text-red-400">
                              Recording {Math.floor(recordingTime / 60)}:{(recordingTime % 60).toString().padStart(2, '0')}
                            </span>
                          </div>
                        ) : isTranscribing && voiceTarget === 'report' ? (
                          <div className="flex-1 flex items-center gap-2 text-xs text-indigo-300">
                            <Loader2 className="w-3.5 h-3.5 animate-spin text-indigo-400" />
                            <span>Gemini transcribing & analyzing...</span>
                          </div>
                        ) : (
                          <span className="text-[10px] text-slate-400 flex-1">
                            {voiceError && voiceTarget === 'report' ? (
                              <span className="text-rose-400 font-medium">⚠️ {voiceError}</span>
                            ) : (
                              "Click the mic to begin recording"
                            )}
                          </span>
                        )}

                        <button
                          onClick={() => handleMicTap('report')}
                          className={`p-3.5 rounded-full flex items-center justify-center transition-all ${
                            isRecording && voiceTarget === 'report'
                              ? 'bg-red-600 hover:bg-red-700 animate-pulse text-white scale-110' 
                              : 'bg-indigo-600 hover:bg-indigo-700 text-white shadow-xs'
                          }`}
                        >
                          {isRecording && voiceTarget === 'report' ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                        </button>
                      </div>
                    </div>

                    {/* AI Extracted Fields review area */}
                    {extractedFields && (
                      <div className="bg-emerald-50 border border-emerald-200 rounded-2xl p-3.5 text-left space-y-3">
                        <div className="flex items-center justify-between pb-2 border-b border-emerald-200/50">
                          <div className="flex items-center gap-1.5 font-bold text-emerald-800 uppercase">
                            <Sparkles className="w-3.5 h-3.5 text-emerald-600" />
                            <span className="text-[9px]">Review AI Classification</span>
                          </div>
                          <button 
                            onClick={() => setExtractedFields(null)}
                            className="text-emerald-500 hover:text-emerald-700 font-bold"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>

                        <div className="grid grid-cols-2 gap-2 text-[10px]">
                          <div>
                            <label className="text-slate-500 font-bold block mb-0.5">Category</label>
                            <select
                              value={extractedFields.category}
                              onChange={e => setExtractedFields(prev => ({ ...prev!, category: e.target.value }))}
                              className="w-full bg-white border border-slate-200 px-2 py-1 rounded-lg focus:outline-hidden font-medium text-slate-800"
                            >
                              <option value="Roads & Pavements">Roads & Pavements</option>
                              <option value="Water & Utilities">Water & Utilities</option>
                              <option value="Electricity & Lights">Electricity & Lights</option>
                              <option value="Sanitation & Waste">Sanitation & Waste</option>
                              <option value="Parks & Recreation">Parks & Recreation</option>
                            </select>
                          </div>

                          <div>
                            <label className="text-slate-500 font-bold block mb-0.5">Severity</label>
                            <select
                              value={extractedFields.severity}
                              onChange={e => setExtractedFields(prev => ({ ...prev!, severity: e.target.value }))}
                              className="w-full bg-white border border-slate-200 px-2 py-1 rounded-lg focus:outline-hidden font-medium text-slate-800"
                            >
                              <option value="MINOR">Minor</option>
                              <option value="MAJOR">Major</option>
                              <option value="CRITICAL">Critical</option>
                            </select>
                          </div>

                          <div>
                            <label className="text-slate-500 font-bold block mb-0.5">Department</label>
                            <input
                              type="text"
                              value={extractedFields.suggestedDepartment}
                              onChange={e => setExtractedFields(prev => ({ ...prev!, suggestedDepartment: e.target.value }))}
                              className="w-full bg-white border border-slate-200 px-2 py-1 rounded-lg focus:outline-hidden font-medium text-slate-800"
                            />
                          </div>

                          <div>
                            <label className="text-slate-500 font-bold block mb-0.5">Priority / SLA Est</label>
                            <div className="flex gap-1">
                              <select
                                value={extractedFields.priority}
                                onChange={e => setExtractedFields(prev => ({ ...prev!, priority: e.target.value }))}
                                className="flex-1 bg-white border border-slate-200 px-2 py-1 rounded-lg focus:outline-hidden font-medium text-slate-800 text-[9px]"
                              >
                                <option value="Low">Low</option>
                                <option value="Medium">Medium</option>
                                <option value="High">High</option>
                                <option value="Critical">Critical</option>
                              </select>
                              <input
                                type="text"
                                placeholder="SLA"
                                value={extractedFields.estimatedSLA}
                                onChange={e => setExtractedFields(prev => ({ ...prev!, estimatedSLA: e.target.value }))}
                                className="w-12 bg-white border border-slate-200 px-2 py-1 rounded-lg focus:outline-hidden font-medium text-slate-800 text-center text-[9px]"
                              />
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Inputs */}
                    <div className="space-y-3.5 text-left">
                      <div>
                        <label className="text-[10px] font-bold text-slate-500 block mb-1 uppercase">Title</label>
                        <input 
                          type="text" 
                          placeholder="e.g., Water pooling on intersection pavement"
                          value={reportTitle}
                          onChange={e => setReportTitle(e.target.value)}
                          className="w-full text-xs px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-hidden"
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-slate-500 block mb-1 uppercase">Description</label>
                        <textarea 
                          rows={2.5}
                          placeholder="Detailed description, warning hazards, size, etc."
                          value={reportDesc}
                          onChange={e => setReportDesc(e.target.value)}
                          className="w-full text-xs px-3 py-2 bg-white border border-slate-200 rounded-xl focus:outline-hidden"
                        />
                      </div>
                    </div>

                    {isSubmitting && (
                      <div className="bg-white rounded-2xl border p-3">
                        <div className="flex justify-between text-[10px] text-slate-500 font-bold mb-1.5">
                          <span>Uploading compressed assets...</span>
                          <span>{uploadProgress}%</span>
                        </div>
                        <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                          <div style={{ width: `${uploadProgress}%` }} className="bg-emerald-600 h-full transition-all duration-300" />
                        </div>
                      </div>
                    )}

                    <button 
                      onClick={() => handleReportSubmit(false)}
                      disabled={isSubmitting}
                      className="w-full bg-emerald-600 hover:bg-emerald-700 disabled:bg-emerald-300 text-white font-extrabold py-2.5 rounded-2xl text-xs transition"
                    >
                      {isSubmitting ? 'Analyzing Details...' : isOnline ? 'Submit to AI Dispatch' : 'Queue Report Offline'}
                    </button>
                  </div>
                )}

                {/* D. COPILOT TAB VIEWPORT */}
                {activeTab === 'copilot' && (
                  <div className="h-full flex flex-col bg-slate-50 text-left">
                    {/* Chat feed */}
                    <div className="flex-1 overflow-y-auto p-4 space-y-3 max-h-[480px]">
                      {chatMessages.map((msg) => (
                        <div key={msg.id} className={`flex gap-2 max-w-[85%] ${msg.sender === 'user' ? 'ml-auto flex-row-reverse' : ''}`}>
                          {msg.sender === 'copilot' && <span className="text-base mt-1">🤖</span>}
                          <div className={`p-2.5 rounded-2xl text-[11px] leading-normal ${msg.sender === 'user' ? 'bg-emerald-600 text-white rounded-tr-none' : 'bg-white border rounded-tl-none text-slate-800'}`}>
                            <p>{msg.text}</p>
                            
                            {msg.draft && (
                              <div className="mt-3 p-2 bg-slate-50 border rounded-xl text-[10px] text-slate-700">
                                <p className="font-bold text-slate-800 uppercase text-[8px] text-slate-400">Pre-fill draft preview</p>
                                <p className="font-bold mt-1">🏷️ {msg.draft.title}</p>
                                <p className="text-slate-500 mt-0.5 leading-snug">{msg.draft.desc.slice(0, 50)}...</p>
                                <button 
                                  onClick={() => handleApplyChatDraft(msg.draft)}
                                  className="w-full mt-2.5 bg-emerald-600 text-white font-bold py-1.5 rounded-lg text-[9px] hover:bg-emerald-700 transition"
                                >
                                  Pre-fill Report Page 🚀
                                </button>
                              </div>
                            )}
                          </div>
                        </div>
                      ))}

                      {isCopilotTyping && (
                        <div className="flex gap-2 max-w-[85%]">
                          <span className="text-base mt-1">🤖</span>
                          <div className="bg-white border rounded-2xl rounded-tl-none p-3.5">
                            <div className="flex gap-1">
                              <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce" />
                              <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-150" />
                              <div className="w-1.5 h-1.5 bg-slate-400 rounded-full animate-bounce delay-300" />
                            </div>
                          </div>
                        </div>
                      )}
                    </div>

                    {/* Prompts quick actions */}
                    <div className="px-3 py-2 border-t bg-white flex gap-1.5 overflow-x-auto whitespace-nowrap">
                      <button 
                        onClick={() => setChatInput('broken streetlight lamp near my apartment')}
                        className="bg-slate-100 hover:bg-slate-200 border rounded-full px-3 py-1 text-[10px] text-slate-600 font-semibold"
                      >
                        💡 Light broken
                      </button>
                      <button 
                        onClick={() => setChatInput('pothole damaging tire on the main road')}
                        className="bg-slate-100 hover:bg-slate-200 border rounded-full px-3 py-1 text-[10px] text-slate-600 font-semibold"
                      >
                        🚗 Deep Pothole
                      </button>
                      <button 
                        onClick={() => setChatInput('uncollected waste pile stinking up')}
                        className="bg-slate-100 hover:bg-slate-200 border rounded-full px-3 py-1 text-[10px] text-slate-600 font-semibold"
                      >
                        🗑️ Waste Pile
                      </button>
                    </div>

                    {/* Recording indicator overlay for Chat */}
                    {isRecording && voiceTarget === 'chat' && (
                      <div className="px-3 py-1 bg-rose-50 border-t flex items-center justify-between text-[10px] text-rose-700 font-bold">
                        <div className="flex items-center gap-1.5 animate-pulse">
                          <span className="w-2 h-2 bg-red-500 rounded-full" />
                          <span>Recording query... Speak now ({recordingTime}s)</span>
                        </div>
                        <button 
                          onClick={stopVoiceRecording}
                          className="text-red-500 hover:text-red-700 uppercase tracking-wider text-[8px]"
                        >
                          Stop ⏹️
                        </button>
                      </div>
                    )}
                    {isTranscribing && voiceTarget === 'chat' && (
                      <div className="px-3 py-1 bg-indigo-50 border-t flex items-center gap-2 text-[10px] text-indigo-700 font-bold">
                        <Loader2 className="w-3 h-3 animate-spin text-indigo-500" />
                        <span>Gemini is transcribing voice query...</span>
                      </div>
                    )}

                    {/* Entry panel */}
                    <div className="p-2 border-t bg-white flex gap-2 items-center">
                      <input 
                        type="text" 
                        placeholder={isRecording && voiceTarget === 'chat' ? "Listening..." : "Explain issue naturally..."} 
                        value={chatInput}
                        disabled={isRecording && voiceTarget === 'chat'}
                        onChange={e => setChatInput(e.target.value)}
                        onKeyDown={e => e.key === 'Enter' && handleSendChatMessage()}
                        className="flex-1 text-xs bg-slate-100 border border-slate-200 px-3 py-1.5 rounded-xl focus:outline-hidden disabled:bg-slate-50 disabled:text-slate-400"
                      />
                      
                      <button
                        onClick={() => handleMicTap('chat')}
                        disabled={isTranscribing}
                        className={`rounded-xl p-1.5 px-2.5 flex items-center justify-center transition ${
                          isRecording && voiceTarget === 'chat'
                            ? 'bg-rose-600 hover:bg-rose-700 text-white animate-pulse'
                            : 'bg-slate-100 hover:bg-slate-200 text-slate-600 border border-slate-200'
                        }`}
                        title="Voice query"
                      >
                        {isRecording && voiceTarget === 'chat' ? <MicOff className="w-3.5 h-3.5" /> : <Mic className="w-3.5 h-3.5" />}
                      </button>

                      <button 
                        onClick={handleSendChatMessage}
                        disabled={isRecording && voiceTarget === 'chat'}
                        className="bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl p-1.5 px-3 flex items-center justify-center transition disabled:bg-emerald-300"
                      >
                        <Send className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                )}

                {/* D.5 MY IMPACT VIEWPORT */}
                {activeTab === 'impact' && (
                  <MyImpactTab onViewDetails={viewReportDetails} />
                )}

                {/* E. PROFILE / ROLE DASHBOARDS VIEWPORT */}
                {activeTab === 'profile' && (
                  <div className="p-4 space-y-4 text-left">
                    
                    {/* User profile header */}
                    <div className="flex flex-col items-center py-2 bg-white rounded-2xl border border-slate-200 p-4">
                      <div className="w-14 h-14 rounded-full bg-emerald-600 text-white flex items-center justify-center font-bold text-xl">
                        {user?.name?.slice(0, 2).toUpperCase() || 'CS'}
                      </div>
                      <h5 className="font-bold text-slate-800 text-sm mt-2.5">{user?.name || 'Citizen Reporter'}</h5>
                      <span className="text-[9px] bg-emerald-50 text-emerald-800 font-bold px-2 py-0.5 rounded-full mt-1 border border-emerald-100 uppercase tracking-wider">
                        {user?.role || 'CITIZEN'}
                      </span>
                    </div>

                    {/* Adaptive Dashboard: CITIZEN */}
                    {user?.role === 'CITIZEN' && (
                      <div className="space-y-4">
                        {/* Points & leaderboard stats */}
                        <div className="grid grid-cols-3 gap-2">
                          <div className="bg-white border rounded-xl p-2.5 text-center">
                            <p className="text-sm font-black text-slate-800">{userPoints}</p>
                            <p className="text-[8px] text-slate-400 font-bold uppercase mt-0.5">Rep Points</p>
                          </div>
                          <div className="bg-white border rounded-xl p-2.5 text-center">
                            <p className="text-sm font-black text-slate-800">#{leaderboardPos}</p>
                            <p className="text-[8px] text-slate-400 font-bold uppercase mt-0.5">Leaderboard</p>
                          </div>
                          <div className="bg-white border rounded-xl p-2.5 text-center">
                            <p className="text-sm font-black text-slate-800">{reports.length}</p>
                            <p className="text-[8px] text-slate-400 font-bold uppercase mt-0.5">Reports</p>
                          </div>
                        </div>

                        {/* Gamified Badges */}
                        <div>
                          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide mb-2">Earned Badges</p>
                          <div className="grid grid-cols-3 gap-1.5">
                            {badges.map(b => (
                              <div key={b.id} className="bg-white border p-2 rounded-xl text-center flex flex-col items-center">
                                <span className="text-xl">{b.emoji}</span>
                                <span className="text-[9px] font-bold text-slate-700 mt-1">{b.title}</span>
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* Leaderboard panel */}
                        <div className="bg-white border rounded-2xl p-3 space-y-2">
                          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Top City Savers</p>
                          <div className="space-y-1.5 text-[10px] font-medium">
                            <div className="flex justify-between text-slate-700 py-1 border-b">
                              <span>🥇 1. Elena Rostova</span>
                              <span className="font-bold text-emerald-600">1,420 pts</span>
                            </div>
                            <div className="flex justify-between text-slate-700 py-1 border-b">
                              <span>🥈 2. Marcus Vance</span>
                              <span className="font-bold text-emerald-600">1,150 pts</span>
                            </div>
                            <div className="flex justify-between text-slate-700 py-1">
                              <span>🥉 3. Sanya S.</span>
                              <span className="font-bold text-emerald-600">980 pts</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}

                    {/* Adaptive Dashboard: REGION_ADMIN */}
                    {user?.role === 'REGION_ADMIN' && (
                      <div className="space-y-4">
                        <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">Region Analytics</p>
                        <div className="grid grid-cols-2 gap-2">
                          <div className="bg-rose-50 border border-rose-100 rounded-xl p-3">
                            <p className="text-lg font-black text-rose-700">{reports.filter(r => r.status === 'REPORTED').length}</p>
                            <p className="text-[8px] text-rose-500 font-bold uppercase mt-0.5">Pending Tickets</p>
                          </div>
                          <div className="bg-emerald-50 border border-emerald-100 rounded-xl p-3">
                            <p className="text-lg font-black text-emerald-700">{reports.filter(r => r.status === 'RESOLVED').length}</p>
                            <p className="text-[8px] text-emerald-500 font-bold uppercase mt-0.5">Resolved SLA</p>
                          </div>
                        </div>

                        {/* SLA Breach Warnings */}
                        <div className="bg-rose-50/50 border border-rose-200 rounded-2xl p-3 text-left">
                          <p className="text-[10px] font-bold text-rose-800">⚠️ Active SLA Breaches (3)</p>
                          <p className="text-[9px] text-rose-700 mt-1 leading-normal">
                            3 road patch requests exceeded the 24-hr resolution limit in Ward 4. Pushed to crew leader.
                          </p>
                        </div>
                      </div>
                    )}

                    {/* Adaptive Dashboard: SUPER_ADMIN */}
                    {user?.role === 'SUPER_ADMIN' && (
                      <div className="space-y-4">
                        <p className="text-[10px] font-bold text-slate-400 uppercase tracking-wide">Jurisdiction Switcher</p>
                        <div className="grid grid-cols-3 gap-1 bg-slate-100 p-1 rounded-xl border">
                          {['San Francisco', 'Oakland', 'San Jose'].map(c => (
                            <button 
                              key={c}
                              onClick={() => setActiveCity(c)}
                              className={`p-1 rounded-lg text-[9px] font-bold transition ${activeCity === c ? 'bg-white shadow-xs text-emerald-600' : 'text-slate-500'}`}
                            >
                              {c.split(' ')[0]}
                            </button>
                          ))}
                        </div>

                        <div className="bg-white border rounded-2xl p-3 space-y-2">
                          <p className="text-[10px] font-bold text-slate-500 uppercase tracking-wide">{activeCity} Workloads</p>
                          <div className="space-y-1.5 text-[10px] text-slate-600 font-medium">
                            <div className="flex justify-between py-1 border-b">
                              <span>Total Active Tickets</span>
                              <span className="font-bold text-slate-800">{reports.length + (activeCity === 'Oakland' ? 14 : activeCity === 'San Jose' ? -8 : 0)}</span>
                            </div>
                            <div className="flex justify-between py-1 border-b">
                              <span>SLA Compliance Ratio</span>
                              <span className="font-bold text-slate-800">89.2%</span>
                            </div>
                            <div className="flex justify-between py-1">
                              <span>Active Citizens</span>
                              <span className="font-bold text-emerald-600">324</span>
                            </div>
                          </div>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* SIMULATED BOTTOM TAB BAR */}
              <div className="h-14 bg-white border-t border-slate-200/80 flex items-center justify-around text-slate-400 z-30 select-none pb-1.5 pt-0.5">
                <button 
                  onClick={() => setActiveTab('home')}
                  className={`flex flex-col items-center flex-1 py-1 ${activeTab === 'home' ? 'text-emerald-600' : 'hover:text-slate-600'}`}
                >
                  <Home className="w-4 h-4" />
                  <span className="text-[8px] font-bold mt-1">Home</span>
                </button>

                <button 
                  onClick={() => setActiveTab('map')}
                  className={`flex flex-col items-center flex-1 py-1 ${activeTab === 'map' ? 'text-emerald-600' : 'hover:text-slate-600'}`}
                >
                  <MapIcon className="w-4 h-4" />
                  <span className="text-[8px] font-bold mt-1">Map</span>
                </button>

                <button 
                  onClick={() => setActiveTab('report')}
                  className={`flex flex-col items-center flex-1 py-1 ${activeTab === 'report' ? 'text-emerald-600' : 'hover:text-slate-600'}`}
                >
                  <PlusCircle className="w-4.5 h-4.5 text-emerald-600" />
                  <span className="text-[8px] font-bold mt-0.5">Report</span>
                </button>

                <button 
                  onClick={() => setActiveTab('copilot')}
                  className={`flex flex-col items-center flex-1 py-1 ${activeTab === 'copilot' ? 'text-emerald-600' : 'hover:text-slate-600'}`}
                >
                  <MessageSquare className="w-4 h-4" />
                  <span className="text-[8px] font-bold mt-1">Copilot</span>
                </button>

                <button 
                  onClick={() => setActiveTab('impact')}
                  className={`flex flex-col items-center flex-1 py-1 ${activeTab === 'impact' ? 'text-emerald-600' : 'hover:text-slate-600'}`}
                >
                  <Trophy className="w-4 h-4" />
                  <span className="text-[8px] font-bold mt-1">My Impact</span>
                </button>

                <button 
                  onClick={() => setActiveTab('profile')}
                  className={`flex flex-col items-center flex-1 py-1 ${activeTab === 'profile' ? 'text-emerald-600' : 'hover:text-slate-600'}`}
                >
                  <User className="w-4 h-4" />
                  <span className="text-[8px] font-bold mt-1">Profile</span>
                </button>
              </div>

            </div>
          )}

          {/* 3. TICKET DETAIL OVERLAY SCREEN */}
          {currentRoute === 'detail' && activeReport && (
            <div className="flex-1 flex flex-col bg-white overflow-y-auto text-left relative">
              {/* Top back bar */}
              <div className="px-4 py-2 border-b border-slate-100 flex items-center bg-slate-50/50 sticky top-0 z-30">
                <button 
                  onClick={() => {
                    setCurrentRoute('tabs');
                    setActiveReport(null);
                  }}
                  className="flex items-center gap-1.5 text-emerald-600 font-bold text-[10px]"
                >
                  <ArrowLeft className="w-3.5 h-3.5" /> Back to Feed
                </button>
              </div>

              {/* Details payload */}
              <div className="p-4 space-y-4">
                <div>
                  <span className="text-[8px] bg-slate-100 text-slate-500 font-bold px-2 py-0.5 rounded-full uppercase">
                    📂 {activeReport.category}
                  </span>
                  <h5 className="font-extrabold text-slate-800 text-sm mt-2">{activeReport.title}</h5>
                  <p className="text-[10px] text-slate-500 mt-1">📍 {activeReport.address}</p>

                  <div className="flex gap-2 mt-2">
                    <span className={`text-[8px] font-bold p-1 px-2 rounded-full uppercase ${activeReport.status === 'RESOLVED' ? 'bg-emerald-50 text-emerald-700 border border-emerald-200' : 'bg-rose-50 text-rose-700 border border-rose-200'}`}>
                      {activeReport.status}
                    </span>
                    <span className="text-[8px] font-bold p-1 px-2 rounded-full uppercase bg-slate-100 text-slate-600">
                      Severity: {activeReport.severity || 'Medium'}
                    </span>
                  </div>
                </div>

                {/* Comparative Photos */}
                <div className="grid grid-cols-2 gap-2 bg-slate-50 p-2.5 rounded-2xl border">
                  <div>
                    <p className="text-[8px] font-bold text-slate-400 uppercase mb-1">Before</p>
                    {activeReport.imageUrl ? (
                      <img src={activeReport.imageUrl} alt="Before" className="w-full h-20 object-cover rounded-lg" />
                    ) : (
                      <div className="w-full h-20 bg-slate-200 rounded-lg flex items-center justify-center text-[8px] text-slate-400">No Photo</div>
                    )}
                  </div>
                  <div>
                    <p className="text-[8px] font-bold text-slate-400 uppercase mb-1">After (Resolved)</p>
                    {activeReport.status === 'RESOLVED' ? (
                      <img src="https://images.unsplash.com/photo-1541888946425-d81bb19240f5?q=80&w=300&auto=format&fit=crop" alt="After" className="w-full h-20 object-cover rounded-lg" />
                    ) : (
                      <div className="w-full h-20 bg-slate-200 rounded-lg flex items-center justify-center text-[8px] text-slate-400">Awaiting Fix</div>
                    )}
                  </div>
                </div>

                {/* AI Agents details */}
                <div className="bg-emerald-50/20 border border-emerald-100 p-3 rounded-2xl space-y-2 text-[10px]">
                  <p className="font-bold text-emerald-900 flex items-center gap-1">🤖 Gemini Smart Diagnostics</p>
                  <div className="grid grid-cols-2 gap-1.5 text-slate-700 font-medium leading-relaxed">
                    <div>
                      <p className="text-[8px] text-slate-400 uppercase">Assigned Dept</p>
                      <p className="font-bold text-slate-800">{activeReport.suggestedDepartment || 'Municipal Works'}</p>
                    </div>
                    <div>
                      <p className="text-[8px] text-slate-400 uppercase">AI Confidence</p>
                      <p className="font-bold text-slate-800">{(activeReport.confidence || 0.94 * 100).toFixed(0)}%</p>
                    </div>
                  </div>
                  <p className="text-slate-600 border-t pt-1.5 mt-1.5 leading-normal italic text-[9px]">
                    "{activeReport.aiAgents?.understanding?.analysis || 'Issue prioritized based on high traffic hazard parameters.'}"
                  </p>
                </div>

                {/* Community Verification Votes */}
                <div className="bg-white border rounded-2xl p-3 space-y-2.5">
                  <p className="text-[10px] font-bold text-slate-500 uppercase">Verification Hub</p>
                  <p className="text-[9px] text-slate-500 leading-normal">Help expedite ticket resolution by voting if this issue is resolved or still pending.</p>
                  <div className="flex gap-2">
                    <button 
                      onClick={() => handleVote('upvote')}
                      className="flex-1 bg-emerald-50 hover:bg-emerald-100 border border-emerald-300 rounded-xl py-1.5 text-[9px] font-bold text-emerald-800 flex items-center justify-center gap-1"
                    >
                      👍 Still Pending ({activeReport.upvotes?.length || 0})
                    </button>
                    <button 
                      onClick={() => handleVote('downvote')}
                      className="flex-1 bg-slate-50 hover:bg-slate-100 border rounded-xl py-1.5 text-[9px] font-bold text-slate-700 flex items-center justify-center gap-1"
                    >
                      👎 Already Resolved
                    </button>
                  </div>
                </div>

                {/* Comments feed */}
                <div className="space-y-2">
                  <p className="text-[10px] font-bold text-slate-500 uppercase">Citizen Chat ({activeComments.length})</p>
                  
                  {/* comment write */}
                  <div className="flex gap-2">
                    <input 
                      type="text" 
                      placeholder="Add status update..." 
                      value={newComment}
                      onChange={e => setNewComment(e.target.value)}
                      className="flex-grow text-[10px] bg-slate-100 border px-2.5 py-1 rounded-lg"
                    />
                    <button 
                      onClick={handleCommentSubmit}
                      disabled={isPostingComment}
                      className="bg-emerald-600 hover:bg-emerald-700 text-white font-bold p-1 px-3 text-[9px] rounded-lg"
                    >
                      {isPostingComment ? '...' : 'Post'}
                    </button>
                  </div>

                  {/* list */}
                  <div className="space-y-1.5 mt-2 max-h-40 overflow-y-auto">
                    {activeComments.length === 0 ? (
                      <p className="text-center py-2 text-[9px] text-slate-400">No status comments yet.</p>
                    ) : (
                      activeComments.map(c => (
                        <div key={c.id} className="bg-slate-50 p-2 rounded-xl text-[10px]">
                          <div className="flex justify-between items-center text-[8px] text-slate-400 font-bold mb-0.5">
                            <span className="text-slate-800">{c.authorName || 'Citizen'} ({c.authorRole})</span>
                            <span>{new Date(c.createdAt).toLocaleDateString()}</span>
                          </div>
                          <p className="text-slate-700 leading-normal">{c.text}</p>
                        </div>
                      ))
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* Phone Navigation Bar Line */}
          <div className="h-5 bg-white border-t border-slate-100 flex justify-center items-center select-none z-30 pb-1">
            <div className="w-24 h-1 bg-slate-400 rounded-full" />
          </div>

        </div>
      </div>
    </div>
  );
};
