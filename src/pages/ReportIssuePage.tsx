import React, { useState, useEffect, useRef } from 'react';
import { FileUploadZone } from '../components/forms/FileUploadZone';
import { Button } from '../components/common/Button';
import { apiClient } from '../services/api.client';
import { useAuth } from '../hooks/useAuth';
import { Mic, MicOff, Camera, Video, Sparkles, Check, AlertTriangle, AlertCircle, X, CheckSquare } from 'lucide-react';

interface ReportIssuePageProps {
  onReportCreated?: () => void;
  onNavigateToHome?: () => void;
}

type SpeechRecognitionConstructor = new () => SpeechRecognition;

interface SpeechRecognition extends EventTarget {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  start: () => void;
  stop: () => void;
  abort: () => void;
  onstart: (() => void) | null;
  onend: (() => void) | null;
  onerror: ((event: SpeechRecognitionErrorEvent) => void) | null;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
}

interface SpeechRecognitionErrorEvent extends Event {
  error: string;
  message?: string;
}

interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: SpeechRecognitionResultList;
}

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

export const ReportIssuePage: React.FC<ReportIssuePageProps> = ({ onReportCreated, onNavigateToHome }) => {
  const { user } = useAuth();
  
  // Form State
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [voiceFile, setVoiceFile] = useState<File | null>(null);
  const [statusMsg, setStatusMsg] = useState<{ type: 'success' | 'error' | 'loading' | 'warning'; text: string } | null>(null);
  const [duplicateData, setDuplicateData] = useState<any | null>(null);

  // Web Voice Recording States
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [isTranscribing, setIsTranscribing] = useState(false);
  const [extractedFields, setExtractedFields] = useState<any | null>(null);
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [voiceTranscript, setVoiceTranscript] = useState('');
  const [interimTranscript, setInterimTranscript] = useState('');
  const [speechSupported, setSpeechSupported] = useState(true);

  const recognitionRef = useRef<SpeechRecognition | null>(null);
  const finalTranscriptRef = useRef('');
  const interimTranscriptRef = useRef('');
  const recordingIntervalRef = useRef<any>(null);

  // Webcam States
  const [showCamera, setShowCamera] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);

  // Dynamic Geographic options
  const [cities, setCities] = useState<any[]>([]);
  const [regions, setRegions] = useState<any[]>([]);
  const [selectedCityId, setSelectedCityId] = useState('');
  const [selectedRegionId, setSelectedRegionId] = useState('');

  // Location coordinates
  const [latitude, setLatitude] = useState(37.7749);
  const [longitude, setLongitude] = useState(-122.4194);
  const [address, setAddress] = useState('Market St & 5th St, San Francisco, CA');

  // Load geo lists
  useEffect(() => {
    apiClient.get('/api/cities').then(res => {
      setCities(res.data);
      if (user && user.cityId) {
        setSelectedCityId(user.cityId);
      } else if (res.data.length > 0) {
        setSelectedCityId(res.data[0].id);
      }
    }).catch(err => console.error('Failed to load cities for report', err));

    apiClient.get('/api/regions').then(res => {
      setRegions(res.data);
      if (user && user.regionId) {
        setSelectedRegionId(user.regionId);
      }
    }).catch(err => console.error('Failed to load regions for report', err));
  }, [user]);

  // Adjust coordinates and address when city / region changes
  useEffect(() => {
    if (selectedCityId) {
      const activeCity = cities.find(c => c.id === selectedCityId);
      const activeRegion = regions.find(r => r.id === selectedRegionId);

      const baseLat = activeRegion ? activeRegion.latitude : (activeCity ? activeCity.latitude : 37.7749);
      const baseLng = activeRegion ? activeRegion.longitude : (activeCity ? activeCity.longitude : -122.4194);

      // Add small jitter for visual pin separation
      setLatitude(baseLat + (Math.random() - 0.5) * 0.015);
      setLongitude(baseLng + (Math.random() - 0.5) * 0.015);

      const cityLabel = activeCity ? activeCity.name : 'San Francisco';
      const regionLabel = activeRegion ? `, ${activeRegion.name}` : '';
      setAddress(`GPS tagged location in ${cityLabel}${regionLabel}`);
    }
  }, [selectedCityId, selectedRegionId, cities, regions]);

  // Lock region selection to matching city
  useEffect(() => {
    if (selectedCityId) {
      const matched = regions.filter(r => r.cityId === selectedCityId);
      if (matched.length > 0) {
        // Only reset if current region is not in matched
        const isStillValid = matched.some(m => m.id === selectedRegionId);
        if (!isStillValid) {
          setSelectedRegionId(matched[0].id);
        }
      } else {
        setSelectedRegionId('');
      }
    }
  }, [selectedCityId, regions]);

  const handleFileSelect = (file: File) => {
    setImageFile(file);
  };

  const handleVoiceSelect = (file: File) => {
    setVoiceFile(file);
  };

  const applyTranscriptToForm = (rawTranscript: string) => {
    const transcript = rawTranscript.trim();
    if (!transcript) {
      setVoiceError('No speech was detected. Please try again or type your report.');
      return;
    }

    setDescription(prev => {
      if (prev.includes(transcript)) return prev;
      return prev ? `${prev}\n\n${transcript}` : transcript;
    });

    if (!title.trim()) {
      const generatedTitle = transcript
        .split(/\s+/)
        .slice(0, 9)
        .join(' ')
        .replace(/[,.!?;:]$/, '');
      setTitle(generatedTitle || 'Voice reported civic issue');
    }

    setExtractedFields({
      category: 'Pending AI analysis',
      severity: 'Pending',
      estimatedSLA: 'Assigned after submission',
      suggestedDepartment: 'Routed by AI dispatch'
    });
  };

  // --- Live Browser Speech Recognition ---
  const startRecording = async () => {
    setVoiceError(null);
    setExtractedFields(null);
    setInterimTranscript('');
    setVoiceTranscript('');
    finalTranscriptRef.current = '';
    interimTranscriptRef.current = '';

    const Recognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!Recognition) {
      setSpeechSupported(false);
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
        setSpeechSupported(true);
        setIsTranscribing(false);
        setIsRecording(true);
      };

      recognition.onresult = (event: SpeechRecognitionEvent) => {
        let finalChunk = '';
        let interimChunk = '';

        for (let i = event.resultIndex; i < event.results.length; i += 1) {
          const transcript = event.results[i][0]?.transcript || '';
          if (event.results[i].isFinal) {
            finalChunk += transcript;
          } else {
            interimChunk += transcript;
          }
        }

        if (finalChunk.trim()) {
          finalTranscriptRef.current = `${finalTranscriptRef.current} ${finalChunk}`.trim();
          setVoiceTranscript(finalTranscriptRef.current);
        }
        interimTranscriptRef.current = interimChunk.trim();
        setInterimTranscript(interimTranscriptRef.current);
      };

      recognition.onerror = (event: SpeechRecognitionErrorEvent) => {
        console.error('Speech recognition error', event.error, event.message);
        setIsRecording(false);
        setIsTranscribing(false);
        if (recordingIntervalRef.current) {
          clearInterval(recordingIntervalRef.current);
        }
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
        setIsRecording(false);
        setIsTranscribing(true);
        if (recordingIntervalRef.current) {
          clearInterval(recordingIntervalRef.current);
        }
        const completeTranscript = `${finalTranscriptRef.current} ${interimTranscriptRef.current}`.trim();
        applyTranscriptToForm(completeTranscript);
        setVoiceTranscript(completeTranscript);
        interimTranscriptRef.current = '';
        setInterimTranscript('');
        setIsTranscribing(false);
      };

      setRecordingTime(0);
      recordingIntervalRef.current = setInterval(() => {
        setRecordingTime(prev => prev + 1);
      }, 1000);

      recognition.start();
    } catch (err: any) {
      console.error('Failed to access microphone', err);
      setIsRecording(false);
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
      setVoiceError('Microphone access denied or unavailable in this browser. Please check permissions.');
    }
  };

  const stopRecording = () => {
    if (recordingIntervalRef.current) {
      clearInterval(recordingIntervalRef.current);
    }
    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }
    setIsRecording(false);
  };

  const processVoiceFile = async (file: File) => {
    setIsTranscribing(true);
    setVoiceError(null);
    try {
      const formData = new FormData();
      formData.append('voice', file, 'voice_report.webm');

      // Call server voice transcribe with form extraction enabled
      const res = await apiClient.post('/api/voice/transcribe?mode=form', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data) {
        const { transcription, extractedFields } = res.data;
        if (transcription) {
          setDescription(prev => prev ? `${prev}\n\n${transcription}` : transcription);
        }
        if (extractedFields) {
          setTitle(extractedFields.title || '');
          setExtractedFields(extractedFields);
        }
      }
    } catch (err: any) {
      console.error('Failed to transcribe voice', err);
      setVoiceError('AI voice transcription failed. You can still type details manually.');
    } finally {
      setIsTranscribing(false);
    }
  };

  // --- Live Webcam Snapshot ---
  const startCamera = async () => {
    setCameraError(null);
    setShowCamera(true);
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: 'environment' } });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
      }
    } catch (err: any) {
      console.error('Failed to access camera', err);
      setCameraError('Camera access denied or unavailable in this browser.');
    }
  };

  const capturePhoto = () => {
    if (!videoRef.current) return;
    try {
      const video = videoRef.current;
      const canvas = document.createElement('canvas');
      canvas.width = video.videoWidth || 640;
      canvas.height = video.videoHeight || 480;
      const ctx = canvas.getContext('2d');
      if (ctx) {
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        canvas.toBlob((blob) => {
          if (blob) {
            const file = new File([blob], `snap_${Date.now()}.jpg`, { type: 'image/jpeg' });
            setImageFile(file);
            stopCamera();
          }
        }, 'image/jpeg', 0.85);
      }
    } catch (err) {
      console.error('Failed to capture photo', err);
    }
  };

  const stopCamera = () => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach(track => track.stop());
      streamRef.current = null;
    }
    setShowCamera(false);
  };

  useEffect(() => {
    return () => {
      // Cleanup camera & timers on unmount
      if (streamRef.current) {
        streamRef.current.getTracks().forEach(track => track.stop());
      }
      if (recordingIntervalRef.current) {
        clearInterval(recordingIntervalRef.current);
      }
      if (recognitionRef.current) {
        recognitionRef.current.abort();
      }
    };
  }, []);

  const handleSubmit = async (e: React.FormEvent, force: boolean = false) => {
    e.preventDefault();

    if (!user) {
      setStatusMsg({ type: 'error', text: 'You must be logged in to report an issue. Please log in on the Home tab.' });
      return;
    }

    if (!title.trim() || !description.trim()) {
      setStatusMsg({ type: 'error', text: 'Please fill out all required fields.' });
      return;
    }

    setStatusMsg({ type: 'loading', text: 'AI vision engine is analyzing your report...' });
    setDuplicateData(null);

    try {
      const formData = new FormData();
      formData.append('title', title);
      formData.append('description', description);
      formData.append('latitude', latitude.toString());
      formData.append('longitude', longitude.toString());
      formData.append('address', address);
      formData.append('cityId', selectedCityId);
      formData.append('regionId', selectedRegionId);

      if (force) {
        formData.append('forceSubmit', 'true');
      }
      if (imageFile) {
        formData.append('image', imageFile);
      }
      if (voiceFile) {
        formData.append('voice', voiceFile);
      }

      const res = await apiClient.post('/api/reports', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });

      if (res.data && res.data.duplicateWarning) {
        setStatusMsg({ type: 'warning', text: 'Duplicate issue detected nearby.' });
        setDuplicateData(res.data.existingReport);
        return;
      }

      setStatusMsg({ type: 'success', text: 'Report successfully analyzed by AI and assigned!' });
      setTitle('');
      setDescription('');
      setImageFile(null);
      setVoiceFile(null);
      setVoiceTranscript('');
      setInterimTranscript('');
      finalTranscriptRef.current = '';
      interimTranscriptRef.current = '';

      if (onReportCreated) onReportCreated();
      if (onNavigateToHome) {
        setTimeout(() => {
          onNavigateToHome();
        }, 1500);
      }
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: err.response?.data?.error || 'Failed to file report' });
    }
  };

  const joinExistingIssue = async (reportId: string) => {
    setStatusMsg({ type: 'loading', text: 'Joining and upvoting existing issue...' });
    try {
      await apiClient.post(`/api/reports/${reportId}/verify`, { action: 'upvote' });
      setStatusMsg({ type: 'success', text: 'Successfully joined existing report! Your verification vote has been cast.' });
      setDuplicateData(null);
      setTitle('');
      setDescription('');
      setImageFile(null);
      if (onReportCreated) onReportCreated();
      if (onNavigateToHome) {
        setTimeout(() => {
          onNavigateToHome();
        }, 1500);
      }
    } catch (err: any) {
      setStatusMsg({ type: 'error', text: 'Failed to join issue' });
    }
  };

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <div className="space-y-1">
        <h2 className="text-2xl font-bold tracking-tight text-slate-900">Report an Infrastructure Issue</h2>
        <p className="text-slate-500 text-sm">Our AI will automatically categorize, predict severity, map wards, and dispatch the correct department.</p>
      </div>

      {!user ? (
        <div className="bg-amber-50 border border-amber-200 text-amber-800 p-4 rounded-xl text-sm font-medium">
          ⚠️ Please log in or sign up on the main screen to file a verified community report.
        </div>
      ) : (
        <form onSubmit={(e) => handleSubmit(e, false)} className="bg-white p-6 rounded-2xl border border-slate-200 space-y-6 shadow-xs">
          {statusMsg && (
            <div className={`p-4 rounded-xl text-sm font-medium ${
              statusMsg.type === 'success' ? 'bg-emerald-50 text-emerald-800 border border-emerald-200' :
              statusMsg.type === 'error' ? 'bg-rose-50 text-rose-800 border border-rose-200' :
              statusMsg.type === 'warning' ? 'bg-amber-50 text-amber-800 border border-amber-200' :
              'bg-slate-50 text-slate-800 border border-slate-200 animate-pulse'
            }`}>
              {statusMsg.text}
            </div>
          )}

          {/* Duplicate Warning Dialog */}
          {duplicateData && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 space-y-3">
              <h4 className="font-bold text-amber-900 text-sm">⚠️ Similar Issue Reported Nearby</h4>
              <p className="text-xs text-amber-800">
                AI detected an active unresolved report: <strong>"{duplicateData.title}"</strong> at <em>{duplicateData.address}</em>.
              </p>
              <div className="flex gap-2">
                <Button 
                  type="button" 
                  variant="primary" 
                  className="text-xs py-1.5 bg-amber-600 hover:bg-amber-700"
                  onClick={() => joinExistingIssue(duplicateData.id)}
                >
                  Join & Upvote Existing
                </Button>
                <Button 
                  type="button" 
                  variant="secondary" 
                  className="text-xs py-1.5"
                  onClick={(e) => handleSubmit(e, true)}
                >
                  Submit Anyway as New
                </Button>
              </div>
            </div>
          )}

          {/* Geolocation Tagging Selectors */}
          <div className="space-y-3 bg-slate-50 p-4 rounded-2xl border border-slate-100">
            <h4 className="text-xs font-bold text-slate-700 uppercase tracking-wide">Select Issue Jurisdiction</h4>
            <div className="grid grid-cols-2 gap-3 text-xs">
              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Incident City</label>
                <select 
                  value={selectedCityId} 
                  onChange={e => setSelectedCityId(e.target.value)}
                  className="w-full text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                >
                  {cities.map(c => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-600">Assigned Ward / Region</label>
                <select 
                  value={selectedRegionId} 
                  onChange={e => setSelectedRegionId(e.target.value)}
                  className="w-full text-xs px-2.5 py-1.5 border border-slate-200 rounded-lg bg-white"
                >
                  {regions.filter(r => r.cityId === selectedCityId).map(r => (
                    <option key={r.id} value={r.id}>{r.name}</option>
                  ))}
                </select>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Issue Title <span className="text-rose-500">*</span></label>
            <input 
              type="text" 
              placeholder="e.g. Deep pothole causing tire damage" 
              value={title}
              onChange={e => setTitle(e.target.value)}
              className="w-full text-sm px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-emerald-500" 
              required
            />
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {/* Left Column: Photo Upload or Live Webcam Snap */}
            <div className="space-y-3 bg-slate-50 p-4.5 rounded-2xl border border-slate-100">
              <label className="text-xs font-extrabold text-slate-700 uppercase tracking-wide flex items-center justify-between">
                <span>Incident Photo</span>
                <span className="text-[10px] text-slate-400 font-normal">(Optional)</span>
              </label>
              
              {!showCamera && !imageFile ? (
                <div className="space-y-3">
                  <FileUploadZone onFileSelected={handleFileSelect} accept="image/*" placeholder="Upload pothole/waste image" />
                  <Button
                    type="button"
                    variant="secondary"
                    onClick={startCamera}
                    className="w-full text-xs py-2 bg-white border border-slate-200 hover:bg-slate-50 flex items-center justify-center gap-1.5"
                  >
                    <Camera className="w-4 h-4 text-emerald-600" />
                    Snap Live Photo using Camera
                  </Button>
                </div>
              ) : showCamera ? (
                <div className="space-y-3">
                  <div className="relative aspect-video rounded-xl bg-slate-900 overflow-hidden border border-slate-800 shadow-inner">
                    <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
                    <div className="absolute inset-0 border-2 border-dashed border-white/20 pointer-events-none"></div>
                    {cameraError && (
                      <div className="absolute inset-0 bg-slate-950/80 p-4 flex flex-col items-center justify-center text-center">
                        <AlertCircle className="w-6 h-6 text-rose-500 mb-1" />
                        <p className="text-[11px] text-white font-semibold">{cameraError}</p>
                      </div>
                    )}
                  </div>
                  <div className="flex gap-2">
                    <Button
                      type="button"
                      variant="primary"
                      onClick={capturePhoto}
                      className="flex-1 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-xs font-bold"
                    >
                      Capture Snapshot
                    </Button>
                    <Button
                      type="button"
                      variant="secondary"
                      onClick={stopCamera}
                      className="px-3 py-1.5 text-xs font-semibold"
                    >
                      <X className="w-4 h-4" />
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div className="relative aspect-video rounded-xl overflow-hidden border bg-white flex items-center justify-center group shadow-xs">
                    <img src={URL.createObjectURL(imageFile)} alt="Incident snap" className="w-full h-full object-contain" />
                    <button
                      type="button"
                      onClick={() => setImageFile(null)}
                      className="absolute top-2 right-2 bg-slate-950/70 hover:bg-rose-600 text-white rounded-full p-1.5 transition shadow-md"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>
                  <p className="text-[10px] text-emerald-700 font-bold bg-emerald-50 px-2.5 py-1 rounded-lg border border-emerald-100/50 inline-flex items-center gap-1.5">
                    <Check className="w-3.5 h-3.5" /> Photo loaded ({ (imageFile.size / 1024).toFixed(0) } KB)
                  </p>
                </div>
              )}
            </div>

            {/* Right Column: Live Browser Speech Recognition */}
            <div className="space-y-3 bg-slate-50 p-4.5 rounded-2xl border border-slate-100">
              <label className="text-xs font-extrabold text-slate-700 uppercase tracking-wide flex items-center justify-between">
                <span>Voice Report Description</span>
                <span className="text-[10px] text-emerald-700 font-bold">Live speech</span>
              </label>

              {!speechSupported && (
                <div className="bg-amber-50 border border-amber-200 rounded-xl p-3 text-xs text-amber-800 font-semibold leading-relaxed">
                  Voice reporting is currently supported in Chromium-based browsers. You can still type your report.
                </div>
              )}

              <div className="space-y-3">
                <Button
                  type="button"
                  variant={isRecording ? 'danger' : 'secondary'}
                  onClick={isRecording ? stopRecording : startRecording}
                  disabled={isTranscribing}
                  className={`w-full text-xs py-2 flex items-center justify-center gap-1.5 font-bold ${
                    isRecording
                      ? 'bg-rose-600 hover:bg-rose-700 text-white'
                      : 'bg-emerald-50 border border-emerald-100 hover:bg-emerald-100 text-emerald-800'
                  }`}
                >
                  {isRecording ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
                  {isRecording ? 'Stop Voice Report' : 'Start Live Voice Report'}
                </Button>

                {isRecording && (
                  <div className="bg-white border border-emerald-200 rounded-xl p-4 space-y-3 shadow-2xs">
                    <div className="flex items-center justify-between">
                      <p className="text-xs font-extrabold text-emerald-900 tracking-wide flex items-center gap-2">
                        <span className="w-2 h-2 bg-rose-600 rounded-full animate-pulse"></span>
                        Listening...
                      </p>
                      <p className="text-[11px] text-slate-500 font-mono font-bold">
                        {Math.floor(recordingTime / 60)}:{(recordingTime % 60).toString().padStart(2, '0')}
                      </p>
                    </div>
                    <div className="min-h-24 rounded-xl bg-slate-50 border border-slate-100 p-3 text-sm leading-relaxed text-slate-700">
                      {voiceTranscript || interimTranscript ? (
                        <>
                          <span>{voiceTranscript}</span>
                          {interimTranscript && <span className="text-slate-400"> {interimTranscript}</span>}
                        </>
                      ) : (
                        <span className="text-slate-400">Speak now. Your transcript will appear here live.</span>
                      )}
                    </div>
                  </div>
                )}

                {isTranscribing && (
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-3 text-xs text-slate-600 font-semibold">
                    Preparing transcript for AI analysis...
                  </div>
                )}

                {!isRecording && voiceTranscript && (
                  <div className="bg-white border border-slate-200 rounded-xl p-3.5 space-y-3 shadow-2xs">
                    <div className="flex items-center justify-between border-b pb-2">
                      <p className="text-xs font-bold text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded-md flex items-center gap-1 border border-emerald-100/50">
                        <Check className="w-3.5 h-3.5" /> Transcript Added
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          setVoiceTranscript('');
                          setInterimTranscript('');
                          setExtractedFields(null);
                          finalTranscriptRef.current = '';
                          interimTranscriptRef.current = '';
                        }}
                        className="text-[10px] text-slate-400 hover:text-rose-600 font-bold"
                      >
                        Clear Transcript
                      </button>
                    </div>
                    <p className="text-xs leading-relaxed text-slate-700">{voiceTranscript}</p>
                    <div className="bg-emerald-50 text-emerald-900 border border-emerald-100 p-2.5 rounded-xl text-[10px] leading-relaxed font-semibold">
                      This transcript has been added to the description and will be analyzed by the existing AI dispatch pipeline when you submit.
                    </div>
                  </div>
                )}

                <div className="pt-2 border-t border-slate-200">
                  <p className="text-[10px] font-bold uppercase tracking-wide text-slate-400 mb-2">Optional audio file fallback</p>
                  <FileUploadZone onFileSelected={handleVoiceSelect} accept="audio/*" placeholder="Upload pre-recorded audio file" />
                  {voiceFile && (
                    <div className="mt-2 flex items-center justify-between bg-white border border-slate-200 rounded-xl p-2 text-[10px]">
                      <span className="font-semibold text-slate-600">Audio file attached: {voiceFile.name}</span>
                      <button
                        type="button"
                        onClick={() => {
                          setVoiceFile(null);
                          setExtractedFields(null);
                        }}
                        className="font-bold text-rose-600"
                      >
                        Remove
                      </button>
                    </div>
                  )}
                </div>
              </div>

              {voiceError && (
                <div className="bg-rose-50 border border-rose-100 rounded-xl p-2.5 text-[10px] text-rose-700 flex items-start gap-1.5">
                  <AlertCircle className="w-4 h-4 text-rose-500 shrink-0 mt-0.5" />
                  <p className="font-semibold leading-normal">{voiceError}</p>
                </div>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-sm font-medium text-slate-700">Detailed Description <span className="text-rose-500">*</span></label>
            <textarea 
              rows={4} 
              placeholder="Describe what you see, specific location landmarks, and any immediate hazard risks to kids or vehicles..." 
              value={description}
              onChange={e => setDescription(e.target.value)}
              className="w-full text-sm px-3 py-2 border border-slate-200 rounded-xl focus:outline-hidden focus:ring-1 focus:ring-emerald-500" 
              required
            />
          </div>

          <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 grid grid-cols-2 gap-4 text-xs">
            <div>
              <p className="font-semibold text-slate-700">Latitude / Longitude</p>
              <p className="font-mono mt-1 text-slate-500">{latitude.toFixed(6)}, {longitude.toFixed(6)}</p>
            </div>
            <div>
              <p className="font-semibold text-slate-700">Tagged Address</p>
              <p className="mt-1 text-slate-500">{address}</p>
            </div>
          </div>

          <Button 
            type="submit" 
            variant="primary" 
            className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-700" 
            disabled={statusMsg?.type === 'loading'}
          >
            {statusMsg?.type === 'loading' ? 'Analyzing Details...' : 'Submit to AI Dispatch'}
          </Button>
        </form>
      )}
    </div>
  );
};
