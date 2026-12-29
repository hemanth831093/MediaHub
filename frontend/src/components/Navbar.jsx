import { useState, useRef, useEffect } from 'react';
import { motion, AnimatePresence, LayoutGroup } from 'framer-motion';
import { FiChevronDown, FiMenu, FiX } from 'react-icons/fi';
import { useStore } from '../store';
import NavDropdown from './NavDropdown';

const NAV_MENUS = [
  {
    id: 'youtube',
    label: 'YouTube',
    items: [
      { label: 'YouTube Downloader', format: 'mp4' },
      { label: 'YouTube Video Downloader', format: 'mp4' },
      { label: 'YouTube Shorts Downloader', format: 'mp4' },
      { label: 'YouTube to MP3', format: 'mp3' },
      { label: 'YouTube to WAV', format: 'mp3' },
      { label: 'YouTube Audio Downloader', format: 'mp3' },
      { label: 'YouTube Song Downloader', format: 'mp3' },
      { label: 'YouTube to MP4', format: 'mp4' },
      { label: 'YouTube Music Downloader', format: 'mp3' },
      { label: 'YouTube Movies Downloader', format: 'mp4' },
    ],
  },
  {
    id: 'instagram',
    label: 'Instagram',
    items: [
      { label: 'Instagram Downloader', format: 'mp4' },
      { label: 'Instagram Video Downloader', format: 'mp4' },
      { label: 'Instagram Reels Downloader', format: 'mp4' },
      { label: 'Instagram Story Downloader', format: 'mp4' },
      { label: 'Instagram Photo Downloader', format: 'mp4' },
      { label: 'Instagram Audio Downloader', format: 'mp3' },
    ],
  },
  {
    id: 'facebook',
    label: 'Facebook',
    items: [
      { label: 'Facebook Downloader', format: 'mp4' },
      { label: 'Facebook Video Downloader', format: 'mp4' },
      { label: 'Facebook Reels Downloader', format: 'mp4' },
      { label: 'Facebook Watch Downloader', format: 'mp4' },
      { label: 'Facebook Story Downloader', format: 'mp4' },
    ],
  },
];

export default function Navbar({ onSelectPlatform }) {
  const { activePlatform, setActivePlatform, setSelectedFormat } = useStore();
  const [openDropdown, setOpenDropdown] = useState(null);
  const [mobileOpen, setMobileOpen] = useState(false);
  const [mobileExpanded, setMobileExpanded] = useState(null);
  const navRef = useRef(null);
  const closeTimerRef = useRef(null);

  const cancelCloseTimer = () => {
    if (closeTimerRef.current) {
      clearTimeout(closeTimerRef.current);
      closeTimerRef.current = null;
    }
  };

  const scheduleClose = () => {
    cancelCloseTimer();
    closeTimerRef.current = setTimeout(() => setOpenDropdown(null), 130);
  };

  useEffect(() => {
    const handlePointerOutside = (e) => {
      if (navRef.current && !navRef.current.contains(e.target)) {
        setOpenDropdown(null);
      }
    };
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        setOpenDropdown(null);
        setMobileOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerOutside);
    document.addEventListener('touchstart', handlePointerOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      cancelCloseTimer();
      document.removeEventListener('mousedown', handlePointerOutside);
      document.removeEventListener('touchstart', handlePointerOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const handleHomeClick = () => {
    cancelCloseTimer();
    setActivePlatform('all', 'Video Downloader');
    setSelectedFormat('mp4');
    setOpenDropdown(null);
    setMobileOpen(false);
    if (onSelectPlatform) onSelectPlatform('all');
  };

  const handleItemSelect = (platformId, item) => {
    cancelCloseTimer();
    setActivePlatform(platformId, item.label);
    setSelectedFormat(item.format || 'mp4');
    setOpenDropdown(null);
    setMobileOpen(false);
    if (onSelectPlatform) onSelectPlatform(platformId);
  };

  const handleHowItWorks = () => {
    setOpenDropdown(null);
    setMobileOpen(false);
    const el = document.getElementById('how-to-use');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <header ref={navRef} className="sticky top-0 z-50 px-3 sm:px-6 pt-3 sm:pt-4 pointer-events-none">
      <motion.div
        initial={{ opacity: 0, y: -14 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
        className="pointer-events-auto max-w-6xl mx-auto h-[58px] px-3 sm:px-5 rounded-full bg-white/80 backdrop-blur-xl border border-black/[0.07] shadow-[0_8px_32px_rgba(0,0,0,0.06)] flex items-center justify-between gap-3"
      >
        {/* Left Brand */}
        <button
          type="button"
          onClick={handleHomeClick}
          className="flex items-center gap-2.5 pl-1 shrink-0 group cursor-pointer focus:outline-none focus-visible:ring-2 focus-visible:ring-black/20 rounded-full"
          aria-label="MediaHub Home"
        >
          <img
            src="/mediahub-icon.png"
            alt="MediaHub"
            className="w-9 h-9 rounded-xl object-contain shadow-sm shrink-0 group-hover:scale-105 transition-transform duration-200"
          />
          <span className="text-[16px] font-extrabold tracking-tight text-[#111113]">
            MEDIAHUB
          </span>
        </button>

        {/* Center Pill Navigation */}
        <LayoutGroup id="mediahub-nav">
          <nav
            className="hidden md:flex items-center gap-0.5 bg-[#F4F4F5] p-1 rounded-full border border-black/[0.04]"
            aria-label="Primary navigation"
          >
            {(() => {
              const highlightedId = openDropdown || activePlatform;
              return (
                <>
                  <button
                    type="button"
                    onClick={handleHomeClick}
                    className={`relative px-4 py-1.5 rounded-full text-[13px] transition-colors duration-200 cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-black/20 ${
                      highlightedId === 'all'
                        ? 'text-[#111113] font-semibold'
                        : 'text-[#6B7280] font-medium hover:text-[#111113]'
                    }`}
                  >
                    {highlightedId === 'all' && (
                      <motion.span
                        layoutId="nav-active-pill"
                        transition={{ type: 'spring', stiffness: 460, damping: 34 }}
                        className="absolute inset-0 z-0 rounded-full bg-white shadow-[0_2px_10px_rgba(0,0,0,0.09)]"
                      />
                    )}
                    <span className="relative z-10">Home</span>
                  </button>

                  {NAV_MENUS.map((menu) => (
                    <NavDropdown
                      key={menu.id}
                      menu={menu}
                      isOpen={openDropdown === menu.id}
                      isHighlighted={highlightedId === menu.id}
                      onOpen={() => {
                        cancelCloseTimer();
                        setOpenDropdown(menu.id);
                      }}
                      onClose={scheduleClose}
                      onToggle={() => {
                        cancelCloseTimer();
                        setActivePlatform(menu.id, `${menu.label} Video Downloader`);
                        setOpenDropdown((prev) => (prev === menu.id ? null : menu.id));
                      }}
                      onSelectItem={handleItemSelect}
                    />
                  ))}
                </>
              );
            })()}
          </nav>
        </LayoutGroup>

        {/* Right Utility Link */}
        <button
          type="button"
          onClick={handleHowItWorks}
          className="hidden md:inline-flex items-center px-3.5 py-1.5 rounded-full text-[13px] font-medium text-[#6B7280] hover:text-[#111113] hover:bg-[#F4F4F5] transition-colors cursor-pointer shrink-0"
        >
          How It Works
        </button>

        {/* Mobile Toggle */}
        <button
          type="button"
          onClick={() => setMobileOpen((prev) => !prev)}
          aria-label="Toggle navigation menu"
          aria-expanded={mobileOpen}
          className="md:hidden p-2 rounded-full text-[#111113] hover:bg-[#F4F4F5] transition-colors cursor-pointer"
        >
          {mobileOpen ? <FiX className="w-5 h-5" /> : <FiMenu className="w-5 h-5" />}
        </button>
      </motion.div>

      {/* Mobile Floating Shutter Drawer */}
      <AnimatePresence>
        {mobileOpen && (
          <motion.div
            initial={{ opacity: 0, y: -12, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -10, scale: 0.98 }}
            transition={{ duration: 0.24, ease: [0.22, 1, 0.36, 1] }}
            className="pointer-events-auto md:hidden max-w-6xl mx-auto mt-2.5 bg-white/95 backdrop-blur-xl border border-black/[0.08] rounded-3xl shadow-[0_20px_50px_rgba(0,0,0,0.12)] max-h-[calc(100vh-92px)] overflow-y-auto p-3"
          >
            <div className="space-y-1">
              <button
                type="button"
                onClick={handleHomeClick}
                className={`w-full text-left px-4 py-2.5 rounded-xl text-[15px] font-medium transition-colors cursor-pointer ${
                  activePlatform === 'all'
                    ? 'bg-[#F4F4F5] text-[#111113]'
                    : 'text-[#6B7280] hover:bg-[#F4F4F5] hover:text-[#111113]'
                }`}
              >
                Home
              </button>

              {NAV_MENUS.map((menu) => {
                const isExpanded = mobileExpanded === menu.id;
                return (
                  <div key={menu.id} className="rounded-xl overflow-hidden">
                    <button
                      type="button"
                      onClick={() => setMobileExpanded(isExpanded ? null : menu.id)}
                      aria-expanded={isExpanded}
                      className={`w-full flex items-center justify-between px-4 py-2.5 text-[15px] font-medium transition-colors cursor-pointer ${
                        isExpanded || activePlatform === menu.id
                          ? 'bg-[#F4F4F5] text-[#111113]'
                          : 'text-[#6B7280] hover:bg-[#F4F4F5] hover:text-[#111113]'
                      }`}
                    >
                      <span>{menu.label}</span>
                      <FiChevronDown
                        className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                          isExpanded ? 'rotate-180' : ''
                        }`}
                      />
                    </button>

                    <AnimatePresence initial={false}>
                      {isExpanded && (
                        <motion.div
                          initial={{ height: 0, opacity: 0 }}
                          animate={{ height: 'auto', opacity: 1 }}
                          exit={{ height: 0, opacity: 0 }}
                          transition={{ duration: 0.22, ease: [0.22, 1, 0.36, 1] }}
                          className="overflow-hidden"
                        >
                          <div className="pl-3 pr-1 py-1 space-y-0.5">
                            {menu.items.map((item) => (
                              <button
                                key={item.label}
                                type="button"
                                onClick={() => handleItemSelect(menu.id, item)}
                                className="w-full text-left px-4 py-2 rounded-lg text-[14px] text-[#4B5563] hover:bg-[#F4F4F5] hover:text-[#111113] transition-colors cursor-pointer block"
                              >
                                {item.label}
                              </button>
                            ))}
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              })}

              <button
                type="button"
                onClick={handleHowItWorks}
                className="w-full text-left px-4 py-2.5 rounded-xl text-[15px] font-medium text-[#6B7280] hover:bg-[#F4F4F5] hover:text-[#111113] transition-colors cursor-pointer"
              >
                How It Works
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  );
}
