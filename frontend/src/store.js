import { create } from 'zustand';
import axios from 'axios';
import { buildQualityOptions, detectPlatform, validateUrl } from './utils/media';

const api = axios.create({ baseURL: '/api' });

export const useStore = create((set, get) => ({
  url: '',
  activePlatform: 'all',
  breadcrumbLabel: 'Video Downloader',
  detectedPlatform: null,
  analyzing: false,
  metadata: null,
  selectedFormat: 'mp4',
  selectedQuality: 'best',
  activeJob: null,
  history: [],
  error: null,
  pollTimeoutId: null,

  setUrl: (url) => set({ url, detectedPlatform: detectPlatform(url) }),
  setActivePlatform: (platformId, breadcrumbLabel) =>
    set({
      activePlatform: platformId || 'all',
      breadcrumbLabel: breadcrumbLabel || 'Video Downloader',
    }),
  setSelectedFormat: (format) => set({ selectedFormat: format }),
  setSelectedQuality: (quality) => set({ selectedQuality: quality }),

  analyze: async () => {
    const { url, selectedFormat: prevFormat } = get();
    const validation = validateUrl(url);
    if (!validation.valid) {
      set({ error: validation.error });
      return false;
    }

    const detected = detectPlatform(validation.url);
    get().stopPolling();

    set({
      analyzing: true,
      error: null,
      metadata: null,
      activeJob: null,
      detectedPlatform: detected,
    });

    try {
      const { data } = await api.post('/analyze', { url: validation.url });
      const options = buildQualityOptions(data.formats);
      // Preserve MP3 preference if the user picked a "to MP3" dropdown shortcut
      const preferred =
        prevFormat === 'mp3'
          ? options.find((o) => o.format === 'mp3')
          : options.filter((o) => o.format === 'mp4').slice(-1)[0] || options[0];

      set({
        metadata: data,
        analyzing: false,
        selectedFormat: preferred?.format || 'mp4',
        selectedQuality: preferred?.quality || 'best',
      });
      return true;
    } catch (err) {
      set({
        error: err.response?.data?.error || 'Failed to analyze URL. Please check the link and try again.',
        analyzing: false,
      });
      return false;
    }
  },

  download: async () => {
    const { url, selectedFormat, selectedQuality, metadata } = get();
    const validation = validateUrl(url);
    if (!validation.valid) {
      set({ error: validation.error });
      return;
    }

    set({ error: null, activeJob: { status: 'queued', progress: 0, title: metadata?.title } });
    try {
      const { data } = await api.post('/download', {
        url: validation.url,
        format: selectedFormat || 'mp4',
        quality: selectedQuality || 'best',
        title: metadata?.title,
        thumbnail: metadata?.thumbnail,
      });
      set({
        activeJob: { id: data.jobId, status: 'queued', progress: 0, title: metadata?.title },
      });
      get().startPolling(data.jobId);
    } catch (err) {
      set({
        error: err.response?.data?.error || 'Failed to start download',
        activeJob: null,
      });
    }
  },

  startPolling: (jobId) => {
    const { pollTimeoutId } = get();
    if (pollTimeoutId) clearTimeout(pollTimeoutId);

    const poll = async () => {
      try {
        const { data } = await api.get(`/download/status/${jobId}`);
        set({ activeJob: { id: jobId, ...data } });

        if (data.status === 'completed') {
          if (data.file_path) {
            setTimeout(() => get().triggerDownload(data.file_path, data.title), 500);
          }
          get().fetchHistory();
          set({ pollTimeoutId: null });
        } else if (data.status === 'failed') {
          set({ error: data.error || 'Download failed', pollTimeoutId: null });
          get().fetchHistory();
        } else if (['queued', 'processing', 'downloading', 'converting'].includes(data.status)) {
          const timeoutId = setTimeout(poll, 2000);
          set({ pollTimeoutId: timeoutId });
        }
      } catch (err) {
        console.error('Polling error:', err);
        const timeoutId = setTimeout(poll, 2000);
        set({ pollTimeoutId: timeoutId });
      }
    };

    const timeoutId = setTimeout(poll, 500);
    set({ pollTimeoutId: timeoutId });
  },

  stopPolling: () => {
    const { pollTimeoutId } = get();
    if (pollTimeoutId) {
      clearTimeout(pollTimeoutId);
      set({ pollTimeoutId: null });
    }
  },

  triggerDownload: (filePath, title) => {
    try {
      const link = document.createElement('a');
      link.href = filePath.startsWith('http') ? filePath : `${window.location.origin}${filePath}`;
      const ext = filePath.split('.').pop();
      const safeTitle = (title || 'download').replace(/[\\/:*?"<>|]/g, '_');
      link.download = `${safeTitle}.${ext}`;
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } catch (err) {
      console.error('Error triggering download:', err);
    }
  },

  retryDownload: async () => {
    set({ activeJob: null, error: null });
    await get().download();
  },

  fetchHistory: async () => {
    try {
      const { data } = await api.get('/history');
      set({ history: data });
    } catch (err) {
      console.error('Failed to fetch history:', err);
    }
  },

  clearError: () => set({ error: null }),
  clearActiveJob: () => set({ activeJob: null }),
}));
