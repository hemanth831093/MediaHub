import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiX } from 'react-icons/fi';
import { useStore } from '../store';

const PLATFORM_LINKS = [
  { label: 'YouTube Downloader', platform: 'youtube', format: 'mp4' },
  { label: 'Instagram Downloader', platform: 'instagram', format: 'mp4' },
  { label: 'Facebook Downloader', platform: 'facebook', format: 'mp4' },
];

const TOOL_LINKS = [
  { label: 'MP4 Video Saver', platform: 'all', format: 'mp4' },
  { label: 'MP3 Audio Extractor', platform: 'all', format: 'mp3' },
  { label: 'Shorts Downloader', platform: 'youtube', format: 'mp4' },
];

const INFO_CONTENT = {
  'Help Center': {
    title: 'Help Center',
    body: [
      '1. Copy a public http:// or https:// link from YouTube, Instagram, or Facebook.',
      '2. Paste it into the MediaHub input bar and click Download to inspect available formats.',
      '3. Select your preferred resolution or MP3 audio option and click Download again.',
    ],
  },
  'About Us': {
    title: 'About MediaHub',
    body: [
      'MediaHub is a minimalist web video and audio downloader designed for clean, fast downloads from YouTube, Instagram, and Facebook.',
    ],
  },
};

const footerLinkClass =
  'text-[13.5px] text-white/65 hover:text-white transition-colors duration-150 text-left cursor-pointer';

export default function Footer({ onSelectPlatform }) {
  const { setActivePlatform, setSelectedFormat } = useStore();
  const [activeInfoKey, setActiveInfoKey] = useState(null);

  useEffect(() => {
    if (!activeInfoKey) return;
    const handleKey = (e) => {
      if (e.key === 'Escape') setActiveInfoKey(null);
    };
    document.addEventListener('keydown', handleKey);
    return () => document.removeEventListener('keydown', handleKey);
  }, [activeInfoKey]);

  const handleSelect = (item) => {
    setActivePlatform(item.platform, item.label);
    setSelectedFormat(item.format || 'mp4');
    if (onSelectPlatform) onSelectPlatform(item.platform);
  };

  const scrollTo = (id) => {
    const el = document.getElementById(id);
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const activeInfo = activeInfoKey ? INFO_CONTENT[activeInfoKey] : null;

  return (
    <>
      <footer className="w-full bg-[#0E0E10] text-white pt-14 pb-10 px-4 sm:px-6 lg:px-8">
        <div className="max-w-6xl mx-auto">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-[1.5fr_1fr_1fr_1fr] gap-10 lg:gap-8">
            {/* Brand */}
            <div className="flex flex-col gap-4">
              <button
                type="button"
                onClick={() => handleSelect({ label: 'Video Downloader', platform: 'all', format: 'mp4' })}
                className="self-start cursor-pointer group focus:outline-none focus-visible:ring-2 focus-visible:ring-white/30 rounded-xl"
                aria-label="MediaHub Home"
              >
                <img
                  src="/mediahub-logo.png"
                  alt="MediaHub"
                  className="h-20 w-auto object-contain mix-blend-screen group-hover:scale-105 transition-transform duration-200"
                />
              </button>
              <p className="text-[13px] text-white/55 leading-relaxed max-w-xs">
                Clean, fast video and audio downloads for personal offline viewing.
              </p>
            </div>

            {/* Platforms */}
            <div>
              <h3 className="text-[13px] font-semibold text-white mb-4">Platforms</h3>
              <ul className="space-y-2.5">
                {PLATFORM_LINKS.map((item) => (
                  <li key={item.label}>
                    <button
                      type="button"
                      onClick={() => handleSelect(item)}
                      className={footerLinkClass}
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Tools */}
            <div>
              <h3 className="text-[13px] font-semibold text-white mb-4">Tools</h3>
              <ul className="space-y-2.5">
                {TOOL_LINKS.map((item) => (
                  <li key={item.label}>
                    <button
                      type="button"
                      onClick={() => handleSelect(item)}
                      className={footerLinkClass}
                    >
                      {item.label}
                    </button>
                  </li>
                ))}
              </ul>
            </div>

            {/* Support */}
            <div>
              <h3 className="text-[13px] font-semibold text-white mb-4">Support</h3>
              <ul className="space-y-2.5">
                <li>
                  <button type="button" onClick={() => scrollTo('how-to-use')} className={footerLinkClass}>
                    How It Works
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => scrollTo('faq')} className={footerLinkClass}>
                    FAQ
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setActiveInfoKey('Help Center')} className={footerLinkClass}>
                    Help Center
                  </button>
                </li>
                <li>
                  <button type="button" onClick={() => setActiveInfoKey('About Us')} className={footerLinkClass}>
                    About Us
                  </button>
                </li>
              </ul>
            </div>
          </div>

          <div className="mt-12 pt-6 border-t border-white/10 flex flex-col sm:flex-row items-center justify-between gap-2 text-[11.5px] text-white/45">
            <p>© 2026 MediaHub. Please respect content creators and copyright.</p>
          </div>
        </div>
      </footer>

      <AnimatePresence>
        {activeInfo && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-50 bg-black/45 backdrop-blur-sm flex items-center justify-center p-4"
            role="dialog"
            aria-modal="true"
            aria-labelledby="footer-info-title"
            onClick={() => setActiveInfoKey(null)}
          >
            <motion.div
              initial={{ opacity: 0, y: 18, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              exit={{ opacity: 0, y: 12, scale: 0.96 }}
              transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
              className="bg-white/95 backdrop-blur-xl border border-black/[0.08] text-[#111113] rounded-3xl shadow-2xl max-w-md w-full p-6 sm:p-7 relative"
              onClick={(e) => e.stopPropagation()}
            >
              <button
                type="button"
                onClick={() => setActiveInfoKey(null)}
                aria-label="Close dialog"
                className="absolute top-4 right-4 p-2 rounded-full text-[#6B7280] hover:text-[#111113] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
              >
                <FiX className="w-4.5 h-4.5" />
              </button>

              <h4 id="footer-info-title" className="text-lg font-bold text-[#111113] pr-8 mb-3">
                {activeInfo.title}
              </h4>

              <div className="space-y-2.5 text-sm text-[#6B7280] leading-relaxed">
                {activeInfo.body.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
              </div>

              <div className="mt-6 flex justify-end">
                <button
                  type="button"
                  onClick={() => setActiveInfoKey(null)}
                  className="px-5 py-2 rounded-full bg-[#111113] hover:bg-[#27272A] text-white text-sm font-semibold transition-colors cursor-pointer"
                >
                  Close
                </button>
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
