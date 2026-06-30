import { create } from 'zustand';
import { reportsService, ReportInput } from '../services/api';

export interface OfflineReport {
  id: string; // Temporary offline id
  input: ReportInput;
  createdAt: string;
  status: 'PENDING' | 'SYNCING' | 'FAILED';
  error?: string;
}

interface OfflineState {
  queue: OfflineReport[];
  isOnline: boolean;
  addReportToQueue: (input: ReportInput) => void;
  setOnlineStatus: (status: boolean) => void;
  syncQueue: () => Promise<void>;
  clearQueue: () => void;
}

export const useOfflineStore = create<OfflineState>((set, get) => ({
  queue: [],
  isOnline: true,

  addReportToQueue: (input) => {
    const newReport: OfflineReport = {
      id: `offline_${Date.now()}`,
      input,
      createdAt: new Date().toISOString(),
      status: 'PENDING',
    };
    set((state) => ({ queue: [...state.queue, newReport] }));
  },

  setOnlineStatus: (isOnline) => {
    set({ isOnline });
    if (isOnline) {
      // Auto-trigger sync when transitioning to online
      get().syncQueue();
    }
  },

  syncQueue: async () => {
    const { queue, isOnline, syncQueue } = get();
    if (!isOnline || queue.length === 0) return;

    // Start syncing items one by one
    for (const report of queue) {
      if (report.status === 'SYNCING') continue;

      // Update item status to SYNCING
      set((state) => ({
        queue: state.queue.map((item) =>
          item.id === report.id ? { ...item, status: 'SYNCING' } : item
        ),
      }));

      try {
        await reportsService.createReport(report.input);
        // On success, remove from queue
        set((state) => ({
          queue: state.queue.filter((item) => item.id !== report.id),
        }));
      } catch (err: any) {
        console.error(`Failed to sync offline report ${report.id}`, err);
        set((state) => ({
          queue: state.queue.map((item) =>
            item.id === report.id
              ? { ...item, status: 'FAILED', error: err.message || 'Network sync error' }
              : item
          ),
        }));
      }
    }
  },

  clearQueue: () => set({ queue: [] }),
}));
