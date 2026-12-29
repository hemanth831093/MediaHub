import { motion } from 'framer-motion';

const STEPS = [
  {
    number: '1',
    title: 'Copy the Link',
    description: 'Copy any public YouTube, Instagram, or Facebook video URL.',
  },
  {
    number: '2',
    title: 'Paste URL',
    description: 'Drop the link into the floating MediaHub bar above.',
  },
  {
    number: '3',
    title: 'Click Download',
    description: 'MediaHub validates the URL and fetches available streams.',
  },
  {
    number: '4',
    title: 'Pick Format',
    description: 'Choose an available MP4 resolution (480p–4K) or MP3 audio.',
  },
  {
    number: '5',
    title: 'Save Offline',
    description: 'Track progress live as your merged file saves to your device.',
  },
];

export default function HowToUse() {
  return (
    <section
      id="how-to-use"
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
            Five Simple Steps
          </h2>
          <p className="mt-2 text-sm sm:text-[15px] text-[#6B7280]">
            From pasted link to offline file in moments.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4 sm:gap-5">
          {STEPS.map((step, index) => (
            <motion.article
              key={step.number}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.2 }}
              whileHover={{ y: -5 }}
              transition={{
                duration: 0.38,
                delay: index * 0.05,
                ease: [0.22, 1, 0.36, 1],
              }}
              className="glass-sheet group rounded-3xl p-5 sm:p-6 flex flex-col gap-3"
            >
              <span className="w-8 h-8 rounded-xl bg-[#F4F4F5] border border-black/[0.06] text-[#111113] text-xs font-bold flex items-center justify-center tabular-nums group-hover:bg-[#111113] group-hover:text-white transition-colors duration-250">
                {step.number}
              </span>
              <h3 className="text-[15px] font-semibold text-[#111113] tracking-tight leading-snug mt-1">
                {step.title}
              </h3>
              <p className="text-[13px] text-[#6B7280] leading-relaxed">
                {step.description}
              </p>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  );
}
