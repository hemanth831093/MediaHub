import { useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import {
  FiClock,
  FiUser,
  FiDownload,
  FiCheckCircle,
  FiAlertCircle,
  FiRefreshCw,
  FiX,
} from 'react-icons/fi';
import { FaYoutube, FaInstagram, FaFacebook } from 'react-icons/fa6';
import { useStore } from '../store';
import { buildQualityOptions } from '../utils/media';

const PLATFORM_META = {
  youtube: { label: 'YouTube', icon: FaYoutube },
  instagram: { label: 'Instagram', icon: FaInstagram },
  facebook: { label: 'Facebook', icon: FaFacebook },
};

export default function PreviewCard({ sectionRef }) {
  const {
    metadata,
    detectedPlatform,
    selectedFormat,
    selectedQuality,
    setSelectedFormat,
    setSelectedQuality,
    download,
    activeJob,
    retryDownload,
    error,
    clearError,
  } = useStore();

  const qualityOptions = useMemo(
    () => buildQualityOptions(metadata?.formats),
    [metadata]
  );

  if (!metadata) return null;

  const currentSelection = `${selectedFormat || 'mp4'}:${selectedQuality || 'best'}`;
  const validSelection = qualityOptions.some(
    (opt) => `${opt.format}:${opt.quality}` === currentSelection
  )
    ? currentSelection
    : `${qualityOptions[0]?.format || 'mp4'}:${qualityOptions[0]?.quality || 'best'}`;

  const handleSelectOption = (format, quality) => {
    setSelectedFormat(format);
    setSelectedQuality(quality);
    clearError();
  };

  const handleFormatChange = (e) => {
    const [format, quality] = e.target.value.split(':');
    handleSelectOption(format, quality);
  };

  const getStatusText = (status) => {
    switch (status) {
      case 'queued':
        return 'Queued...';
      case 'processing':
        return 'Processing...';
      case 'downloading':
        return 'Downloading...';
      case 'converting':
        return 'Merging & Converting...';
      case 'completed':
        return 'Download Complete';
      case 'failed':
        return 'Download Failed';
      default:
        return status;
    }
  };

  const isDownloading =
    activeJob && ['queued', 'processing', 'downloading', 'converting'].includes(activeJob.status);
  const isCompleted = activeJob && activeJob.status === 'completed';
  const isFailed = activeJob && activeJob.status === 'failed';

  const platformInfo = detectedPlatform ? PLATFORM_META[detectedPlatform] : null;
  const PlatformIcon = platformInfo?.icon;

  return (
    <section ref={sectionRef} className="w-full px-4 sm:px-6 lg:px-8 pb-8">
      <motion.div
        initial={{ opacity: 0, y: 20, scale: 0.98 }}
        animate={{ opacity: 1, y: 0, scale: 1 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="max-w-3xl mx-auto"
      >
        <div className="glass-sheet rounded-3xl p-4 sm:p-6">
          <div className="flex flex-col sm:flex-row gap-5">
            {/* Thumbnail */}
            <div className="relative w-full sm:w-56 aspect-video rounded-2xl overflow-hidden bg-[#F4F4F5] shrink-0">
              {metadata.thumbnail && (
                <img
                  src={metadata.thumbnail}
                  alt={metadata.title || 'Video thumbnail'}
                  className="w-full h-full object-cover"
                />
              )}
              {metadata.duration_formatted && (
                <span className="absolute bottom-2 right-2 px-2 py-0.5 rounded-full bg-black/75 backdrop-blur-xs text-white text-[11px] font-medium tabular-nums">
                  {metadata.duration_formatted}
                </span>
              )}
            </div>

            {/* Metadata & Actions */}
            <div className="flex-1 flex flex-col min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1.5">
                {platformInfo && PlatformIcon && (
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-[#F4F4F5] text-[#111113] border border-black/[0.06]">
                    <PlatformIcon className="w-3 h-3" />
                    {platformInfo.label}
                  </span>
                )}
              </div>

              <h3 className="text-[16px] sm:text-[18px] font-bold text-[#111113] leading-snug line-clamp-2">
                {metadata.title}
              </h3>

              <div className="flex flex-wrap items-center gap-3.5 text-xs text-[#6B7280] mt-1.5">
                {metadata.duration_formatted && (
                  <span className="inline-flex items-center gap-1">
                    <FiClock className="w-3.5 h-3.5" />
                    {metadata.duration_formatted}
                  </span>
                )}
                {metadata.uploader && (
                  <span className="inline-flex items-center gap-1 truncate max-w-[220px]">
                    <FiUser className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{metadata.uploader}</span>
                  </span>
                )}
              </div>

              {/* Monochrome Quality Pills */}
              <div className="mt-4 flex flex-wrap gap-1.5">
                {qualityOptions.map((opt) => {
                  const value = `${opt.format}:${opt.quality}`;
                  const active = validSelection === value;
                  return (
                    <button
                      key={value}
                      type="button"
                      disabled={isDownloading}
                      onClick={() => handleSelectOption(opt.format, opt.quality)}
                      className={`px-3 py-1.5 rounded-full text-xs font-semibold border transition-all cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${
                        active
                          ? 'bg-[#111113] text-white border-[#111113] shadow-sm'
                          : 'bg-white text-[#3F3F46] border-black/[0.08] hover:border-black/25 hover:text-[#111113]'
                      }`}
                    >
                      {opt.badge}
                      {opt.filesize ? ` · ${opt.filesize}` : ''}
                    </button>
                  );
                })}
              </div>

              {/* Select + Primary Download Pill */}
              <div className="flex flex-col sm:flex-row gap-2.5 mt-4 pt-4 border-t border-black/[0.06]">
                <select
                  value={validSelection}
                  onChange={handleFormatChange}
                  disabled={isDownloading}
                  aria-label="Select download format and quality"
                  className="flex-1 px-4 py-2.5 rounded-full bg-[#F4F4F5] border border-black/[0.06] text-[#111113] text-xs sm:text-sm font-medium outline-none focus:border-black/25 transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
                >
                  {qualityOptions.map((opt) => (
                    <option key={opt.label} value={`${opt.format}:${opt.quality}`}>
                      {opt.label}
                      {opt.filesize ? ` (${opt.filesize})` : ''}
                    </option>
                  ))}
                </select>

                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={download}
                    disabled={isDownloading && !isCompleted && !isFailed}
                    className="flex-1 sm:flex-none inline-flex items-center justify-center gap-2 px-6 py-2.5 rounded-full bg-[#111113] hover:bg-[#27272A] active:scale-[0.98] text-white font-semibold text-xs sm:text-sm shadow-[0_6px_18px_rgba(0,0,0,0.14)] transition-all disabled:opacity-60 disabled:cursor-not-allowed whitespace-nowrap cursor-pointer"
                  >
                    {isCompleted ? (
                      <>
                        <FiCheckCircle className="w-4 h-4" />
                        <span>Download Again</span>
                      </>
                    ) : isDownloading ? (
                      <>
                        <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                          <circle className="opacity-30" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-95" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        <span>{getStatusText(activeJob.status)}</span>
                      </>
                    ) : (
                      <>
                        <FiDownload className="w-4 h-4 stroke-[2.4]" />
                        <span>Download</span>
                      </>
                    )}
                  </button>

                  {isFailed && (
                    <button
                      type="button"
                      onClick={() => {
                        clearError();
                        retryDownload();
                      }}
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-full bg-[#F4F4F5] hover:bg-[#E4E4E7] text-[#111113] border border-black/[0.08] font-semibold text-xs sm:text-sm transition-colors whitespace-nowrap cursor-pointer"
                    >
                      <FiRefreshCw className="w-3.5 h-3.5" />
                      Retry
                    </button>
                  )}
                </div>
              </div>

              {/* Animated Progress / Feedback */}
              <AnimatePresence>
                {isDownloading && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-4 space-y-1.5">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-[#111113]">
                          {getStatusText(activeJob.status)}
                        </span>
                        <span className="font-semibold text-[#6B7280] tabular-nums">
                          {Math.round(activeJob.progress || 0)}%
                        </span>
                      </div>
                      <div className="h-2 rounded-full bg-[#F4F4F5] overflow-hidden">
                        <motion.div
                          className="h-full rounded-full bg-gradient-to-r from-[#52525B] to-[#111113]"
                          initial={{ width: 0 }}
                          animate={{ width: `${Math.max(activeJob.progress || 0, 4)}%` }}
                          transition={{ duration: 0.35, ease: 'easeOut' }}
                        />
                      </div>
                    </div>
                  </motion.div>
                )}

                {isCompleted && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-4 px-3.5 py-2.5 rounded-2xl bg-[#F4F4F5] border border-black/[0.06] flex items-center gap-2 text-xs sm:text-sm text-[#111113]">
                      <FiCheckCircle className="w-4 h-4 shrink-0" />
                      <span>Download completed. Your file download should start automatically.</span>
                    </div>
                  </motion.div>
                )}

                {isFailed && (
                  <motion.div
                    initial={{ height: 0, opacity: 0 }}
                    animate={{ height: 'auto', opacity: 1 }}
                    exit={{ height: 0, opacity: 0 }}
                    className="overflow-hidden"
                  >
                    <div className="mt-4 px-3.5 py-2.5 rounded-2xl bg-red-50 border border-red-200 flex items-start gap-2 text-xs sm:text-sm">
                      <FiAlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
                      <div>
                        <p className="font-semibold text-red-700">Download failed</p>
                        <p className="text-xs text-red-600 mt-0.5">
                          {activeJob.error || 'An error occurred during download.'}
                        </p>
                      </div>
                    </div>
                  </motion.div>
                )}
              </AnimatePresence>

              <p className="mt-3 text-[11px] text-[#9CA3AF]">
                Only download videos you own or have permission to download.
              </p>
            </div>
          </div>
        </div>

        {error && !activeJob && (
          <div className="mt-3 px-4 py-3 rounded-2xl bg-red-50 border border-red-200 flex items-start justify-between gap-3">
            <div className="flex items-start gap-2">
              <FiAlertCircle className="w-4 h-4 text-red-600 shrink-0 mt-0.5" />
              <p className="text-sm text-red-700">{error}</p>
            </div>
            <button
              type="button"
              onClick={clearError}
              aria-label="Dismiss error"
              className="text-red-500 hover:text-red-700 cursor-pointer"
            >
              <FiX className="w-4 h-4" />
            </button>
          </div>
        )}
      </motion.div>
    </section>
  );
}
