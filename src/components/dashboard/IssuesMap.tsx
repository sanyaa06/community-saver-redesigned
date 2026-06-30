import React, { useEffect, useState } from 'react';
import { MapPin } from 'lucide-react';
import { apiClient } from '../../services/api.client';

interface IssueMarker {
  id: string;
  title: string;
  latitude: number;
  longitude: number;
  severity: 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
  status: string;
  address: string;
  cityId?: string;
  regionId?: string;
}

interface IssuesMapProps {
  cityId?: string;
  regionId?: string;
  reports?: IssueMarker[];
}

export const IssuesMap: React.FC<IssuesMapProps> = ({ cityId, regionId, reports }) => {
  const [issues, setIssues] = useState<IssueMarker[]>([]);
  const [selectedPin, setSelectedPin] = useState<IssueMarker | null>(null);
  const [loading, setLoading] = useState(true);
  const [cities, setCities] = useState<any[]>([]);

  // Bounding center and span calculation
  const [mapCenter, setMapCenter] = useState({ lat: 37.7749, lng: -122.4194 });
  const [mapName, setMapName] = useState('San Francisco');
  const LAT_SPAN = 0.08;
  const LNG_SPAN = 0.08;

  useEffect(() => {
    // Fetch cities to know their coordinates
    apiClient.get('/api/cities')
      .then(res => {
        setCities(res.data);
      })
      .catch(err => console.error('Failed to load cities for map', err));
  }, []);

  const fetchPins = async () => {
    if (reports) {
      setIssues(reports);
      setLoading(false);
      return;
    }
    try {
      const res = await apiClient.get('/api/reports');
      setIssues(res.data);
    } catch (err) {
      console.error('Failed to load map pins', err);
    }
    setLoading(false);
  };

  useEffect(() => {
    fetchPins();
  }, [reports, cityId, regionId]);

  useEffect(() => {
    // Auto-recenter map based on selected city or region
    if (cityId && cities.length > 0) {
      const activeCity = cities.find(c => c.id === cityId);
      if (activeCity) {
        setMapCenter({ lat: activeCity.latitude, lng: activeCity.longitude });
        setMapName(activeCity.name);
        return;
      }
    }

    // Recenter based on first issue if issues exist
    const filteredIssues = issues.filter(i => {
      if (cityId && i.cityId !== cityId) return false;
      if (regionId && i.regionId !== regionId) return false;
      return true;
    });

    if (filteredIssues.length > 0) {
      setMapCenter({ lat: filteredIssues[0].latitude, lng: filteredIssues[0].longitude });
      if (cityId && cities.length > 0) {
        const c = cities.find(ct => ct.id === cityId);
        if (c) setMapName(c.name);
      } else {
        setMapName('Active Region');
      }
    } else {
      // Default to Jaipur if cityId is city_jaipur or SF
      if (cityId === 'city_jaipur') {
        setMapCenter({ lat: 26.9124, lng: 75.7873 });
        setMapName('Jaipur');
      } else {
        setMapCenter({ lat: 37.7749, lng: -122.4194 });
        setMapName('San Francisco');
      }
    }
  }, [issues, cityId, regionId, cities]);

  // Filter issues according to props
  const displayIssues = issues.filter(i => {
    if (cityId && i.cityId !== cityId) return false;
    if (regionId && i.regionId !== regionId) return false;
    return true;
  });

  // Map coordinates to pixel percentage
  const getPositionPercent = (lat: number, lng: number) => {
    const x = 50 + ((lng - mapCenter.lng) / LNG_SPAN) * 100;
    const y = 50 - ((lat - mapCenter.lat) / LAT_SPAN) * 100;
    return {
      left: `${Math.max(5, Math.min(95, x))}%`,
      top: `${Math.max(5, Math.min(95, y))}%`
    };
  };

  return (
    <div className="bg-white border border-[#D8D3C7] rounded-2xl p-5 space-y-4 shadow-sm">
      <div className="flex justify-between items-center">
        <div>
          <h3 className="font-bold text-[#1F2933] text-md">Mini Digital Twin Map</h3>
          <p className="text-xs text-[#59636E]">Coordinate view of unresolved infrastructure reports in {mapName}.</p>
        </div>
        <div className="flex gap-3 text-[10px] font-bold">
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-[#DC2626] rounded-full"></span> Critical</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-[#D97706] rounded-full"></span> High</span>
          <span className="flex items-center gap-1"><span className="w-2.5 h-2.5 bg-[#256D5A] rounded-full"></span> Medium</span>
        </div>
      </div>

      {loading ? (
        <div className="h-96 w-full rounded-2xl bg-[#F8F7F2] flex items-center justify-center">
          <p className="text-sm text-[#59636E] font-semibold">Loading map data...</p>
        </div>
      ) : (
        <div className="bg-[#1F2933] h-96 w-full rounded-2xl flex items-center justify-center relative overflow-hidden shadow-inner border border-[#111827]">
          <div className="absolute inset-0 bg-[linear-gradient(90deg,rgba(248,247,242,0.08)_1px,transparent_1px),linear-gradient(rgba(248,247,242,0.08)_1px,transparent_1px)] bg-[size:32px_32px]"></div>
          
          {/* Grid lines */}
          <div className="absolute left-1/4 top-0 bottom-0 border-l border-slate-800/60 border-dashed"></div>
          <div className="absolute left-2/4 top-0 bottom-0 border-l border-slate-800/60 border-dashed"></div>
          <div className="absolute left-3/4 top-0 bottom-0 border-l border-slate-800/60 border-dashed"></div>
          <div className="absolute top-1/4 left-0 right-0 border-t border-slate-800/60 border-dashed"></div>
          <div className="absolute top-2/4 left-0 right-0 border-t border-slate-800/60 border-dashed"></div>
          <div className="absolute top-3/4 left-0 right-0 border-t border-slate-800/60 border-dashed"></div>

          {/* Map scale indicator */}
          <div className="absolute bottom-3 left-3 bg-white/95 px-2 py-1 rounded border border-[#D8D3C7] text-[9px] font-mono text-[#59636E]">
            {mapName} Map Grid Viewport
          </div>

          {/* Render Active Issue Markers */}
          {displayIssues.map((pin) => {
            const { left, top } = getPositionPercent(pin.latitude, pin.longitude);
            
            let color = 'bg-[#256D5A]';
            let shadow = 'shadow-[#256D5A]/40';
            if (pin.severity === 'CRITICAL') {
              color = 'bg-[#DC2626]';
              shadow = 'shadow-[#DC2626]/40';
            } else if (pin.severity === 'HIGH') {
              color = 'bg-[#D97706]';
              shadow = 'shadow-[#D97706]/40';
            }

            return (
              <div
                key={pin.id}
                style={{ left, top }}
                onClick={() => setSelectedPin(pin)}
                className="absolute transform -translate-x-1/2 -translate-y-1/2 cursor-pointer z-10"
              >
                {(pin.severity === 'CRITICAL' || pin.severity === 'HIGH') && (
                  <span className={`absolute inline-flex h-6 w-6 rounded-full opacity-75 animate-ping -left-1.5 -top-1.5 ${
                    pin.severity === 'CRITICAL' ? 'bg-[#DC2626]/30' : 'bg-[#D97706]/30'
                  }`}></span>
                )}
                
                <div className={`w-3 h-3 rounded-full ${color} ${shadow} shadow-md border border-white hover:scale-125 transition duration-150`}></div>
              </div>
            );
          })}

          {/* Selected Pin Tooltip HUD */}
          {selectedPin && (
            <div className="absolute bottom-4 right-4 left-4 md:left-auto md:w-80 bg-slate-950/95 border border-slate-800 rounded-xl p-4 text-white z-20 space-y-2 shadow-2xl backdrop-blur-xs">
              <div className="flex justify-between items-start">
                <div>
                  <span className={`text-[9px] font-bold px-1.5 py-0.5 rounded-sm uppercase ${
                    selectedPin.severity === 'CRITICAL' ? 'bg-rose-500/20 text-rose-300' :
                    selectedPin.severity === 'HIGH' ? 'bg-amber-500/20 text-amber-300' :
                    'bg-blue-500/20 text-blue-300'
                  }`}>
                    {selectedPin.severity} Severity
                  </span>
                  <h4 className="font-bold text-xs mt-1 truncate">{selectedPin.title}</h4>
                </div>
                <button 
                  onClick={() => setSelectedPin(null)} 
                  className="text-slate-500 hover:text-white text-xs font-bold"
                >
                  ✕
                </button>
              </div>
              
              <p className="text-[10px] text-slate-400 flex items-center gap-1">
                <MapPin className="w-3 h-3 text-emerald-500" />
                {selectedPin.address}
              </p>

              <div className="flex justify-between items-center pt-1.5 border-t border-slate-800 text-[10px]">
                <span className="text-slate-400">Status: <strong className="text-white">{selectedPin.status}</strong></span>
                <span className="text-slate-500 font-mono">ID: {selectedPin.id}</span>
              </div>
            </div>
          )}
        </div>
      )}
    </div>
  );
};
