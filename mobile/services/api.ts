import axios from 'axios';

// Fallback to the current environment API url or local container
const BASE_URL = process.env.EXPO_PUBLIC_API_URL || 'https://ais-dev-wh6swf3eirt2mjuwwtlvmi-103883438835.asia-east1.run.app';

export const api = axios.create({
  baseURL: BASE_URL,
  timeout: 15000,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Configure authorization interceptor
export const setAuthToken = (token: string | null) => {
  if (token) {
    api.defaults.headers.common['Authorization'] = `Bearer ${token}`;
  } else {
    delete api.defaults.headers.common['Authorization'];
  }
};

// Report services
export interface ReportInput {
  title: string;
  description: string;
  latitude: number;
  longitude: number;
  address: string;
  cityId: string;
  regionId: string;
  imageUri?: string;
  voiceUri?: string;
  forceSubmit?: boolean;
}

export const reportsService = {
  getReports: async (filters?: {
    category?: string;
    status?: string;
    cityId?: string;
    regionId?: string;
    lat?: number;
    lng?: number;
    radius?: number;
  }) => {
    const res = await api.get('/api/reports', { params: filters });
    return res.data;
  },

  getReportById: async (id: string) => {
    const res = await api.get(`/api/reports/${id}`);
    return res.data;
  },

  createReport: async (input: ReportInput, onUploadProgress?: (progress: number) => void) => {
    const formData = new FormData();
    formData.append('title', input.title);
    formData.append('description', input.description);
    formData.append('latitude', input.latitude.toString());
    formData.append('longitude', input.longitude.toString());
    formData.append('address', input.address);
    formData.append('cityId', input.cityId);
    formData.append('regionId', input.regionId);

    if (input.forceSubmit) {
      formData.append('forceSubmit', 'true');
    }

    if (input.imageUri) {
      const uriParts = input.imageUri.split('.');
      const fileType = uriParts[uriParts.length - 1];
      formData.append('image', {
        uri: input.imageUri,
        name: `report_photo.${fileType}`,
        type: `image/${fileType}`,
      } as any);
    }

    if (input.voiceUri) {
      const uriParts = input.voiceUri.split('.');
      const fileType = uriParts[uriParts.length - 1];
      formData.append('voice', {
        uri: input.voiceUri,
        name: `report_audio.${fileType}`,
        type: `audio/${fileType}`,
      } as any);
    }

    const res = await api.post('/api/reports', formData, {
      headers: {
        'Content-Type': 'multipart/form-data',
      },
      onUploadProgress: (progressEvent) => {
        if (progressEvent.total && onUploadProgress) {
          const progress = Math.round((progressEvent.loaded * 100) / progressEvent.total);
          onUploadProgress(progress);
        }
      },
    });
    return res.data;
  },

  verifyReport: async (id: string, action: 'upvote' | 'downvote') => {
    const res = await api.post(`/api/reports/${id}/verify`, { action });
    return res.data;
  },

  addComment: async (id: string, text: string, statusUpdate?: string) => {
    const res = await api.post(`/api/reports/${id}/comment`, { text, statusUpdate });
    return res.data;
  },
};

// Cities & Jurisdictions services
export const geoService = {
  getCities: async () => {
    const res = await api.get('/api/cities');
    return res.data;
  },
  getRegions: async () => {
    const res = await api.get('/api/regions');
    return res.data;
  },
};
