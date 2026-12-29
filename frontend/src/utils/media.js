export const PLATFORMS = {
  all: {
    id: 'all',
    label: 'Video Downloader',
    title: 'Universal Video Downloader',
    placeholder: 'Paste your video link here',
    description: 'Download your favorite videos easily from supported platforms.',
  },
  youtube: {
    id: 'youtube',
    name: 'YouTube',
    label: 'YouTube Video Downloader',
    title: 'YouTube Video Downloader',
    placeholder: 'Paste your YouTube video link here',
    description: 'Download your favorite YouTube videos in available HD and MP3 formats.',
  },
  instagram: {
    id: 'instagram',
    name: 'Instagram',
    label: 'Instagram Video Downloader',
    title: 'Instagram Video Downloader',
    placeholder: 'Paste your Instagram video or Reel link here',
    description: 'Save Instagram videos and Reels easily in original available quality.',
  },
  facebook: {
    id: 'facebook',
    name: 'Facebook',
    label: 'Facebook Video Downloader',
    title: 'Facebook Video Downloader',
    placeholder: 'Paste your Facebook video link here',
    description: 'Download Facebook videos and Reels quickly in available resolutions.',
  },
};

export function validateUrl(input) {
  const trimmed = (input || '').trim();
  if (!trimmed) {
    return { valid: false, error: 'Please paste a video URL first.' };
  }
  try {
    const parsed = new URL(trimmed);
    if (!['http:', 'https:'].includes(parsed.protocol)) {
      return { valid: false, error: 'URL must start with http:// or https://.' };
    }
    if (!parsed.hostname || !parsed.hostname.includes('.')) {
      return { valid: false, error: 'Please enter a valid video URL.' };
    }
    return { valid: true, url: trimmed, hostname: parsed.hostname.toLowerCase() };
  } catch {
    return { valid: false, error: 'Please enter a valid video URL (e.g., https://youtube.com/...).' };
  }
}

export function detectPlatform(input) {
  const trimmed = (input || '').trim().toLowerCase();
  if (!trimmed) return null;
  try {
    const host = new URL(trimmed).hostname.replace(/^www\./, '').replace(/^m\./, '');
    if (host === 'youtu.be' || host.endsWith('youtube.com') || host.endsWith('youtube-nocookie.com')) {
      return 'youtube';
    }
    if (host === 'instagr.am' || host.endsWith('instagram.com')) {
      return 'instagram';
    }
    if (host === 'fb.watch' || host === 'fb.com' || host.endsWith('facebook.com')) {
      return 'facebook';
    }
    return 'other';
  } catch {
    return null;
  }
}

const TARGET_TIERS = [
  { key: '480p', label: 'MP4 - 480p', quality: '480p', min: 450, max: 520 },
  { key: '720p', label: 'MP4 - 720p HD', quality: '720p', min: 680, max: 760 },
  { key: '1080p', label: 'MP4 - 1080p Full HD', quality: '1080p', min: 1020, max: 1140 },
  { key: '1440p', label: 'MP4 - 1440p QHD', quality: '1440p', min: 1380, max: 1520 },
  { key: '2k', label: 'MP4 - 2K', quality: '2048p', min: 1980, max: 2080 },
];

function formatBytesShort(bytes) {
  if (!bytes || bytes <= 0) return null;
  const units = ['B', 'KB', 'MB', 'GB'];
  let size = bytes;
  let i = 0;
  while (size >= 1024 && i < units.length - 1) {
    size /= 1024;
    i += 1;
  }
  return `${size.toFixed(size >= 10 ? 0 : 1)} ${units[i]}`;
}

/**
 * Derive selectable download options strictly from formats returned by /api/analyze.
 * Exposes 480p, 720p, 1080p, 1440p, and 2K only when matching resolutions exist.
 */
export function buildQualityOptions(formats = []) {
  const list = Array.isArray(formats) ? formats : [];
  const videoFormats = list.filter((f) => typeof f.height === 'number' && f.height > 0);
  const options = [];

  for (const tier of TARGET_TIERS) {
    const matches = videoFormats.filter((f) => f.height >= tier.min && f.height <= tier.max);
    if (matches.length > 0) {
      const mp4Match = matches.find((f) => f.ext === 'mp4' && f.filesize) || matches.find((f) => f.ext === 'mp4') || matches[0];
      options.push({
        label: tier.label,
        badge: tier.key === '2k' ? '2K' : tier.quality,
        format: 'mp4',
        quality: tier.quality,
        filesize: formatBytesShort(mp4Match?.filesize),
      });
    }
  }

  // Fallback for vertical or non-standard resolutions (e.g., Reels, Shorts, 360p, 4K)
  if (options.length === 0) {
    const maxHeight = videoFormats.reduce((max, f) => (f.height > max ? f.height : max), 0);
    options.push({
      label: maxHeight ? `MP4 - Best Available (${maxHeight}p)` : 'MP4 - Best Available',
      badge: maxHeight ? `${maxHeight}p` : 'Best',
      format: 'mp4',
      quality: 'best',
      filesize: null,
    });
  } else {
    // Include MP4 highest available if a 4K/2160p stream exists
    const fourK = videoFormats.find((f) => f.height >= 2100);
    if (fourK) {
      options.push({
        label: 'MP4 - 4K (2160p)',
        badge: '4K',
        format: 'mp4',
        quality: '2160p',
        filesize: formatBytesShort(fourK.filesize),
      });
    }
  }

  // Audio-only option (MP3 via backend FFmpeg extraction)
  const audioFormats = list.filter(
    (f) => f.ext === 'mp3' || f.ext === 'm4a' || (f.ext === 'webm' && f.abr && !f.height)
  );
  if (audioFormats.length > 0 || list.length > 0) {
    options.push({
      label: 'MP3 - Audio Only',
      badge: 'MP3',
      format: 'mp3',
      quality: 'best',
      filesize: null,
    });
  }

  return options;
}
