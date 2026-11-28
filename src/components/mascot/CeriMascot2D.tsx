import React from 'react';
import { Volume2 } from 'lucide-react';
import { motion } from 'motion/react';
import { soundEngine } from '../../lib/audio/soundEngine';

export type CeriMood = 'idle' | 'wave' | 'happy' | 'celebrate';

interface CeriMascot2DProps {
  mood?: CeriMood;
  message?: string;
  size?: 'sm' | 'md' | 'lg';
  onSpeak?: () => void;
}

const CERI_PORTRAIT_URL = '/src/assets/images/ceri_mascot_portrait_1795874997589.jpg';

export const CeriMascot2D: React.FC<CeriMascot2DProps> = ({
  mood = 'idle',
  message = 'Halo teman-teman! Yuk, kita belajar sambil bermain!',
  size = 'md',
  onSpeak,
}) => {
  const dim = size === 'sm' ? 'h-16 w-16' : size === 'lg' ? 'h-32 w-32' : 'h-20 w-20';

  const handleClick = () => {
    soundEngine.playPop();
    soundEngine.speak(message);
    onSpeak?.();
  };

  return (
    <div className="flex flex-col sm:flex-row items-center gap-4">
      <motion.button
        type="button"
        onClick={handleClick}
        aria-label="Bicara dengan Ceri"
        animate={
          mood === 'celebrate'
            ? { y: [0, -10, 0], rotate: [0, -4, 4, 0] }
            : mood === 'wave'
              ? { rotate: [0, -3, 3, 0] }
              : { y: [0, -4, 0] }
        }
        transition={{
          duration: mood === 'celebrate' ? 0.7 : 2.6,
          repeat: Infinity,
          ease: 'easeInOut',
        }}
        className={`relative shrink-0 overflow-hidden rounded-3xl border-4 border-amber-300 bg-sky-100 shadow-md ${dim}`}
      >
        <img
          src={CERI_PORTRAIT_URL}
          alt="Maskot Ceri"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover"
          onError={(e) => {
            (e.currentTarget as HTMLImageElement).style.display = 'none';
          }}
        />
      </motion.button>

      {message && (
        <div className="relative flex-1 rounded-3xl border border-sky-200 bg-white px-5 py-4 storybook-shadow">
          <p className="text-base font-semibold leading-snug text-slate-800">{message}</p>
          <button
            type="button"
            onClick={handleClick}
            className="mt-2 inline-flex items-center gap-1.5 text-xs font-bold text-sky-600 hover:text-sky-700"
          >
            <Volume2 className="h-4 w-4" />
            Dengarkan Ceri
          </button>
        </div>
      )}
    </div>
  );
};
