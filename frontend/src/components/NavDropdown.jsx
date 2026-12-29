import { useLayoutEffect, useRef, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { FiChevronDown } from 'react-icons/fi';

export default function NavDropdown({
  menu,
  isOpen,
  isHighlighted,
  onOpen,
  onClose,
  onToggle,
  onSelectItem,
}) {
  const wrapperRef = useRef(null);
  const panelRef = useRef(null);
  const [alignRight, setAlignRight] = useState(false);

  useLayoutEffect(() => {
    if (!isOpen || !wrapperRef.current) {
      setAlignRight(false);
      return;
    }
    const triggerRect = wrapperRef.current.getBoundingClientRect();
    const dropdownWidth = panelRef.current?.offsetWidth || 260;
    setAlignRight(triggerRect.left + dropdownWidth > window.innerWidth - 16);
  }, [isOpen]);

  return (
    <div
      ref={wrapperRef}
      className="relative"
      onMouseEnter={onOpen}
      onMouseLeave={onClose}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={isOpen}
        aria-haspopup="menu"
        className={`relative flex items-center gap-1 px-4 py-1.5 rounded-full text-[13px] transition-colors duration-200 cursor-pointer whitespace-nowrap focus:outline-none focus-visible:ring-2 focus-visible:ring-black/20 ${
          isHighlighted
            ? 'text-[#111113] font-semibold'
            : 'text-[#6B7280] font-medium hover:text-[#111113]'
        }`}
      >
        {isHighlighted && (
          <motion.span
            layoutId="nav-active-pill"
            transition={{ type: 'spring', stiffness: 460, damping: 34 }}
            className="absolute inset-0 z-0 rounded-full bg-white shadow-[0_2px_10px_rgba(0,0,0,0.09)]"
          />
        )}
        <span className="relative z-10">{menu.label}</span>
        <FiChevronDown
          className={`relative z-10 w-3.5 h-3.5 shrink-0 opacity-75 transition-transform duration-200 ${
            isOpen ? 'rotate-180' : ''
          }`}
        />
      </button>

      <AnimatePresence>
        {isOpen && (
          <motion.div
            ref={panelRef}
            role="menu"
            aria-label={`${menu.label} menu`}
            initial={{ opacity: 0, y: -8, scale: 0.97 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: -6, scale: 0.97 }}
            transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
            className={`absolute top-full pt-3 z-50 w-[264px] max-w-[calc(100vw-2rem)] ${
              alignRight ? 'right-0' : 'left-0'
            }`}
          >
            <div className="bg-white/95 backdrop-blur-xl border border-black/[0.08] rounded-2xl shadow-[0_18px_46px_rgba(0,0,0,0.12)] py-2 overflow-hidden">
              {menu.items.map((item) => (
                <button
                  key={item.label}
                  type="button"
                  role="menuitem"
                  onClick={() => onSelectItem(menu.id, item)}
                  className="w-full px-5 py-2.5 text-left text-[14px] font-normal text-[#30343B] hover:bg-[#F4F4F5] hover:text-[#111113] transition-colors duration-150 cursor-pointer block"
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
}
