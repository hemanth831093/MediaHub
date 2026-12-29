import { useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiChevronDown } from 'react-icons/fi';

const FAQ_ITEMS = [
  {
    q: 'Which video and audio formats are supported?',
    a: 'MediaHub downloads MP4 videos (merging video and audio automatically via FFmpeg) and extracts high-quality MP3 audio from supported YouTube, Instagram, and Facebook links.',
  },
  {
    q: 'Why are only certain resolutions shown?',
    a: 'MediaHub queries the source directly and displays only genuine available qualities (such as 480p, 720p, 1080p, 1440p, 2K, or 4K when provided). Lower-resolution videos are never upscaled.',
  },
  {
    q: 'Do I need to install an app or browser extension?',
    a: 'No. Paste any public link into MediaHub in Chrome, Edge, Safari, or mobile browsers and save files directly with real-time progress tracking.',
  },
  {
    q: 'Is MediaHub free and private to use?',
    a: 'Yes. No account or login is required. Download jobs run in isolated temporary folders that are automatically cleaned up after completion or failure.',
  },
];

export default function FAQ() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <section
      id="faq"
      className="w-full py-16 sm:py-20 pb-20 sm:pb-24 px-4 sm:px-6 lg:px-8"
    >
      <div className="max-w-3xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="text-center mb-10"
        >
          <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#111113]">
            Frequently Asked Questions
          </h2>
          <p className="mt-2 text-sm sm:text-[15px] text-[#6B7280]">
            Everything you need to know about formats, quality, and privacy.
          </p>
        </motion.div>

        <div className="space-y-3">
          {FAQ_ITEMS.map((item, idx) => {
            const isOpen = openIndex === idx;

            return (
              <motion.div
                key={item.q}
                initial={{ opacity: 0, y: 14 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                transition={{ duration: 0.35, delay: idx * 0.04 }}
                className="glass-sheet rounded-2xl overflow-hidden"
              >
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                  aria-expanded={isOpen}
                  className="w-full px-6 py-4.5 flex items-center justify-between gap-4 text-left cursor-pointer"
                >
                  <span className="text-[14.5px] sm:text-[15px] font-semibold text-[#111113] leading-snug">
                    {item.q}
                  </span>
                  <FiChevronDown
                    className={`w-4 h-4 text-[#6B7280] shrink-0 transition-transform duration-250 ${
                      isOpen ? 'rotate-180 text-[#111113]' : ''
                    }`}
                  />
                </button>

                <AnimatePresence initial={false}>
                  {isOpen && (
                    <motion.div
                      initial={{ height: 0, opacity: 0 }}
                      animate={{ height: 'auto', opacity: 1 }}
                      exit={{ height: 0, opacity: 0 }}
                      transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                      className="overflow-hidden"
                    >
                      <p className="px-6 pb-5 text-[13.5px] sm:text-[14px] text-[#6B7280] leading-relaxed">
                        {item.a}
                      </p>
                    </motion.div>
                  )}
                </AnimatePresence>
              </motion.div>
            );
          })}
        </div>
      </div>
    </section>
  );
}
