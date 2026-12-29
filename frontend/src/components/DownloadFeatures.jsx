import { motion } from 'framer-motion';
import { FiVideo, FiMusic, FiRefreshCw, FiShield } from 'react-icons/fi';

const UTILITIES = [
  {
    id: 'video',
    title: 'Up to 4K MP4 Video',
    subtitle: '480p, 720p, 1080p, 1440p & 4K',
    description:
      'Choose the exact resolution available from the source with video and audio automatically merged via FFmpeg.',
    Icon: FiVideo,
  },
  {
    id: 'audio',
    title: 'MP3 Audio',
    subtitle: 'High-quality extraction',
    description:
      'Extract crisp MP3 audio tracks from talks, podcasts, and music videos right in MediaHub.',
    Icon: FiMusic,
  },
  {
    id: 'recovery',
    title: 'Clean Recovery Queue',
    subtitle: 'Isolated per-job temp folders',
    description:
      'Fresh metadata extraction, unique job IDs, and automatic cleanup prevent stale or corrupted partial downloads.',
    Icon: FiRefreshCw,
  },
  {
    id: 'private',
    title: 'Private & Instant',
    subtitle: 'No account required',
    description:
      'Runs cleanly in desktop and mobile browsers with real-time progress polling and zero watermarks.',
    Icon: FiShield,
  },
];

export default function DownloadFeatures() {
  return (
    <section
      id="download-features"
      className="w-full py-16 sm:py-20 px-4 sm:px-6 lg:px-8"
    >
      <div className="max-w-6xl mx-auto">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.3 }}
          transition={{ duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
          className="text-center max-w-xl mx-auto mb-10 sm:mb-12"
        >
          <h2 className="text-2xl sm:text-3xl font-bold tracking-[-0.025em] text-[#111113]">
            Refined Monochrome Utility
          </h2>
          <p className="mt-2 text-sm sm:text-[15px] text-[#6B7280]">
            Zero extensions, zero pop-ups—just fast, quiet format extraction.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5 sm:gap-6">
          {UTILITIES.map((item, index) => {
            const { Icon } = item;

            return (
              <motion.article
                key={item.id}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                whileHover={{ y: -4 }}
                transition={{
                  duration: 0.4,
                  delay: index * 0.05,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className="glass-sheet group rounded-3xl p-6 sm:p-7 flex flex-col gap-3.5"
              >
                <div className="flex items-start gap-4">
                  <span className="w-11 h-11 rounded-2xl bg-[#F4F4F5] border border-black/[0.05] text-[#111113] flex items-center justify-center shrink-0 group-hover:bg-[#111113] group-hover:text-white transition-colors duration-250">
                    <Icon className="w-5 h-5" />
                  </span>
                  <div className="min-w-0">
                    <h3 className="text-[17px] font-semibold text-[#111113] tracking-tight leading-snug">
                      {item.title}
                    </h3>
                    <p className="text-xs font-medium text-[#9CA3AF] mt-0.5">
                      {item.subtitle}
                    </p>
                  </div>
                </div>

                <p className="text-[14px] text-[#6B7280] leading-relaxed">
                  {item.description}
                </p>
              </motion.article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
