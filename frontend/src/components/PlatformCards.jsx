import { motion } from 'framer-motion';
import { FaYoutube, FaInstagram, FaFacebook } from 'react-icons/fa6';
import { FiArrowRight } from 'react-icons/fi';
import { useStore } from '../store';

const PLATFORM_CARDS = [
  {
    id: 'youtube',
    title: 'YouTube',
    breadcrumb: 'YouTube Video Downloader',
    description:
      'Save available 480p–4K MP4 videos, Shorts, and crisp MP3 audio with streams automatically merged.',
    icon: FaYoutube,
  },
  {
    id: 'instagram',
    title: 'Instagram',
    breadcrumb: 'Instagram Video Downloader',
    description:
      'Download public Reels, video posts, and clips in clean original available quality.',
    icon: FaInstagram,
  },
  {
    id: 'facebook',
    title: 'Facebook',
    breadcrumb: 'Facebook Video Downloader',
    description:
      'Capture public Facebook Watch videos and Reels with synced audio in seconds.',
    icon: FaFacebook,
  },
];

export default function PlatformCards({ onSelectPlatform }) {
  const { activePlatform, setActivePlatform, setSelectedFormat } = useStore();

  const handleCardClick = (card) => {
    setActivePlatform(card.id, card.breadcrumb);
    setSelectedFormat('mp4');
    if (onSelectPlatform) onSelectPlatform(card.id);
  };

  return (
    <section
      id="supported-platforms"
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
            Supported Platforms
          </h2>
          <p className="mt-2 text-sm sm:text-[15px] text-[#6B7280]">
            Seamless downloads across your everyday video and social platforms.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5 sm:gap-6">
          {PLATFORM_CARDS.map((card, index) => {
            const Icon = card.icon;
            const isSelected = activePlatform === card.id;

            return (
              <motion.button
                key={card.id}
                type="button"
                onClick={() => handleCardClick(card)}
                initial={{ opacity: 0, y: 20 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, amount: 0.2 }}
                whileHover={{ y: -5 }}
                transition={{
                  duration: 0.4,
                  delay: index * 0.06,
                  ease: [0.22, 1, 0.36, 1],
                }}
                className={`glass-sheet group w-full rounded-3xl p-6 text-left flex flex-col gap-4 cursor-pointer ${
                  isSelected ? '!border-black/25 ring-2 ring-black/[0.06]' : ''
                }`}
              >
                <div className="flex items-center justify-between gap-3">
                  <div className="flex items-center gap-3 min-w-0">
                    <span className="w-11 h-11 rounded-2xl bg-[#F4F4F5] border border-black/[0.05] flex items-center justify-center shrink-0 text-[#111113] group-hover:bg-[#111113] group-hover:text-white transition-colors duration-250">
                      <Icon className="w-5 h-5" />
                    </span>
                    <h3 className="text-[17px] font-semibold text-[#111113] tracking-tight">
                      {card.title}
                    </h3>
                  </div>

                  <FiArrowRight className="w-4 h-4 text-[#9CA3AF] group-hover:text-[#111113] group-hover:translate-x-1 transition-all duration-200 shrink-0" />
                </div>

                <p className="text-[13.5px] text-[#6B7280] leading-relaxed">
                  {card.description}
                </p>
              </motion.button>
            );
          })}
        </div>
      </div>
    </section>
  );
}
