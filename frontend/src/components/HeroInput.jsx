import { useState } from 'react';
import { motion } from 'framer-motion';
import {
  FiLink2,
  FiDownload,
  FiClipboard,
  FiCheck,
  FiAlertCircle,
  FiFilm,
  FiMusic,
} from 'react-icons/fi';
import { FaYoutube, FaInstagram, FaFacebook } from 'react-icons/fa6';
import { useStore } from '../store';
import { PLATFORMS } from '../utils/media';

const PLATFORM_BADGES = {
  youtube: { label: 'YouTube', icon: FaYoutube },
  instagram: { label: 'Instagram', icon: FaInstagram },
  facebook: { label: 'Facebook', icon: FaFacebook },
};

export default function HeroInput({ inputRef, onAnalyzed }) {
  const {
    url,
    setUrl,
    analyze,
    analyzing,
    error,
    clearError,
    activePlatform,
    selectedFormat,
    setSelectedFormat,
    detectedPlatform,
  } = useStore();
  const [pasted, setPasted] = useState(false);

  const platformConfig = PLATFORMS[activePlatform] || PLATFORMS.all;
  const detectedMeta = detectedPlatform ? PLATFORM_BADGES[detectedPlatform] : null;
  const DetectedIcon = detectedMeta?.icon;
  const isAudioMode = selectedFormat === 'mp3';

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      if (text) {
        setUrl(text.trim());
        clearError();
        setPasted(true);
        setTimeout(() => setPasted(false), 1800);
      }
    } catch {
      inputRef?.current?.focus();
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const ok = await analyze();
    if (ok && onAnalyzed) {
      onAnalyzed();
    }
  };

  return (
    <section className="relative w-full overflow-hidden pt-12 sm:pt-20 pb-12 sm:pb-16 px-4 sm:px-6 lg:px-8">
      {/* Subtle Floating Glass Shutters (ambient monochrome depth) */}
      <div
        className="pointer-events-none select-none absolute inset-0 overflow-hidden"
        aria-hidden="true"
      >
        <div className="animate-float-slow hidden lg:block absolute top-16 -left-16 w-72 h-24 rounded-3xl glass-shutter-bar -rotate-12 opacity-75" />
        <div className="animate-float-slower hidden lg:block absolute top-44 -right-20 w-80 h-28 rounded-3xl glass-shutter-bar rotate-12 opacity-70" />
        <div className="animate-float-slow hidden md:block absolute bottom-10 left-[8%] w-40 h-14 rounded-2xl glass-shutter-bar rotate-3 opacity-55" />
        <div className="animate-float-slower hidden md:block absolute bottom-16 right-[10%] w-44 h-16 rounded-2xl glass-shutter-bar -rotate-6 opacity-55" />
      </div>

      <div className="relative z-10 max-w-4xl mx-auto flex flex-col items-center text-center">
        {/* Heading with smooth shutter reveal */}
        <motion.div
          initial={{ opacity: 0, y: 22 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
          className="max-w-3xl"
        >
          <h1 className="text-4xl sm:text-5xl lg:text-[62px] font-bold tracking-[-0.035em] leading-[1.08] text-[#111113]">
            Download Videos &amp;
            <br className="hidden sm:inline" />{' '}
            Audio in Pure Clarity
          </h1>
          <p className="mt-5 text-[15px] sm:text-[17px] text-[#6B7280] max-w-xl mx-auto leading-relaxed">
            Save crisp MP4 videos up to 4K or extract high-quality MP3 audio in a quiet, distraction-free glass interface.
          </p>
        </motion.div>

        {/* Floating Glass URL Input Pill */}
        <motion.form
          onSubmit={handleSubmit}
          initial={{ opacity: 0, y: 24, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.55, delay: 0.1, ease: [0.22, 1, 0.36, 1] }}
          className="w-full max-w-2xl mt-9 sm:mt-11"
          noValidate
        >
          <div className="glass-sheet rounded-[28px] sm:rounded-full p-2 flex flex-col sm:flex-row items-stretch sm:items-center gap-2 focus-within:ring-4 focus-within:ring-black/[0.06] focus-within:!border-black/20">
            <div className="flex-1 flex items-center gap-2.5 pl-4 pr-2 py-1.5 sm:py-0 min-w-0">
              <FiLink2 className="w-4.5 h-4.5 text-[#9CA3AF] shrink-0" />
              <input
                ref={inputRef}
                type="url"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  if (error) clearError();
                }}
                placeholder={platformConfig.placeholder}
                aria-label="Video URL"
                className="flex-1 min-w-0 bg-transparent text-[#111113] placeholder:text-[#9CA3AF] text-sm sm:text-[15px] outline-none py-2.5"
              />

              {detectedMeta && DetectedIcon && (
                <span className="hidden sm:inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-[11px] font-semibold bg-[#F4F4F5] text-[#111113] border border-black/[0.06] shrink-0">
                  <DetectedIcon className="w-3 h-3" />
                  {detectedMeta.label}
                </span>
              )}

              <button
                type="button"
                onClick={handlePaste}
                title="Paste link from clipboard"
                aria-label="Paste link from clipboard"
                className="p-2 rounded-full text-[#9CA3AF] hover:text-[#111113] hover:bg-[#F4F4F5] transition-colors shrink-0 cursor-pointer"
              >
                {pasted ? (
                  <FiCheck className="w-4 h-4 text-[#111113]" />
                ) : (
                  <FiClipboard className="w-4 h-4" />
                )}
              </button>
            </div>

            <button
              type="submit"
              disabled={analyzing}
              className="inline-flex items-center justify-center gap-2 px-7 py-3 rounded-full bg-[#111113] hover:bg-[#27272A] active:scale-[0.98] text-white font-semibold text-sm shadow-[0_6px_20px_rgba(0,0,0,0.16)] transition-all disabled:opacity-70 disabled:cursor-not-allowed shrink-0 cursor-pointer"
            >
              {analyzing ? (
                <>
                  <svg className="animate-spin h-4 w-4" viewBox="0 0 24 24" fill="none">
                    <circle
                      className="opacity-30"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                    />
                    <path
                      className="opacity-95"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z"
                    />
                  </svg>
                  <span>Analyzing...</span>
                </>
              ) : (
                <>
                  <FiDownload className="w-4 h-4 stroke-[2.4]" />
                  <span>Download</span>
                </>
              )}
            </button>
          </div>

          {/* Mobile detected platform pill */}
          {detectedMeta && DetectedIcon && (
            <div className="sm:hidden mt-2.5 flex justify-center">
              <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-white/85 text-[#111113] border border-black/[0.06] shadow-xs">
                <DetectedIcon className="w-3.5 h-3.5" />
                {detectedMeta.label} link detected
              </span>
            </div>
          )}

          {/* Error Feedback */}
          {error && (
            <motion.div
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              role="alert"
              className="mt-4 inline-flex items-center gap-2 px-4 py-2.5 rounded-2xl bg-white/95 border border-red-200 text-red-600 text-sm font-medium shadow-sm max-w-full"
            >
              <FiAlertCircle className="w-4 h-4 shrink-0" />
              <span className="text-left break-words">{error}</span>
            </motion.div>
          )}
        </motion.form>

        {/* Format Mode Switcher Pill (real functional toggle) */}
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.2, ease: [0.22, 1, 0.36, 1] }}
          className="mt-6 inline-flex items-center gap-1 bg-white/75 backdrop-blur-md p-1 rounded-full border border-black/[0.06] shadow-[0_4px_16px_rgba(0,0,0,0.04)]"
          role="group"
          aria-label="Default output mode"
        >
          <button
            type="button"
            onClick={() => setSelectedFormat('mp4')}
            className={`relative z-10 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              !isAudioMode ? 'text-[#111113]' : 'text-[#6B7280] hover:text-[#111113]'
            }`}
          >
            {!isAudioMode && (
              <motion.span
                layoutId="hero-mode-pill"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 -z-10 rounded-full bg-white shadow-[0_2px_8px_rgba(0,0,0,0.08)]"
              />
            )}
            <FiFilm className="w-3.5 h-3.5" />
            MP4 Video
          </button>
          <button
            type="button"
            onClick={() => setSelectedFormat('mp3')}
            className={`relative z-10 inline-flex items-center gap-1.5 px-4 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
              isAudioMode ? 'text-[#111113]' : 'text-[#6B7280] hover:text-[#111113]'
            }`}
          >
            {isAudioMode && (
              <motion.span
                layoutId="hero-mode-pill"
                transition={{ type: 'spring', stiffness: 420, damping: 32 }}
                className="absolute inset-0 -z-10 rounded-full bg-white shadow-[0_2px_8px_rgba(0,0,0,0.08)]"
              />
            )}
            <FiMusic className="w-3.5 h-3.5" />
            MP3 Audio
          </button>
        </motion.div>
      </div>
    </section>
  );
}
