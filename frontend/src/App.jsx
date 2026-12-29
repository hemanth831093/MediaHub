import { useRef } from 'react';
import { MotionConfig } from 'framer-motion';
import Navbar from './components/Navbar';
import HeroInput from './components/HeroInput';
import PreviewCard from './components/PreviewCard';
import PlatformCards from './components/PlatformCards';
import DownloadFeatures from './components/DownloadFeatures';
import HowToUse from './components/HowToUse';
import FAQ from './components/FAQ';
import Footer from './components/Footer';
import { useStore } from './store';

function App() {
  const { metadata } = useStore();
  const inputRef = useRef(null);
  const previewRef = useRef(null);

  const handleSelectPlatform = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
    setTimeout(() => {
      inputRef.current?.focus();
    }, 260);
  };

  const handleAnalyzed = () => {
    setTimeout(() => {
      previewRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 120);
  };

  return (
    <MotionConfig reducedMotion="user">
      <div className="min-h-screen flex flex-col text-[var(--text)] overflow-x-hidden">
        <Navbar onSelectPlatform={handleSelectPlatform} />

        <main className="flex-1">
          <HeroInput inputRef={inputRef} onAnalyzed={handleAnalyzed} />
          {metadata && <PreviewCard sectionRef={previewRef} />}
          <PlatformCards onSelectPlatform={handleSelectPlatform} />
          <DownloadFeatures />
          <HowToUse />
          <FAQ />
        </main>

        <Footer onSelectPlatform={handleSelectPlatform} />
      </div>
    </MotionConfig>
  );
}

export default App;
