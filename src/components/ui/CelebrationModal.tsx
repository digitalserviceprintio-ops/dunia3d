import React, { useEffect } from 'react';
import confetti from 'canvas-confetti';
import { Award, Star } from 'lucide-react';
import { motion } from 'motion/react';
import { CeriMascot2D } from '../mascot/CeriMascot2D';
import { soundEngine } from '../../lib/audio/soundEngine';

interface CelebrationModalProps {
  open: boolean;
  starsEarned: number;
  title?: string;
  subtitle?: string;
  newBadges?: Array<{ badge_name: string; description: string }>;
  onContinue: () => void;
}

export const CelebrationModal: React.FC<CelebrationModalProps> = ({
  open,
  starsEarned,
  title = 'Hebat Sekali!',
  subtitle = 'Kamu berhasil menyelesaikan permainan belajar dengan ceria!',
  newBadges = [],
  onContinue,
}) => {
  useEffect(() => {
    if (!open) return;
    soundEngine.playSuccess();
    soundEngine.speak(`${title} Kamu mendapat ${starsEarned} bintang emas!`);
    confetti({
      particleCount: 85,
      spread: 75,
      origin: { y: 0.6 },
      colors: ['#38BDF8', '#FACC15', '#4ADE80', '#FB7185', '#A855F7'],
    });
  }, [open, starsEarned, title]);

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/55 p-4">
      <motion.div
        initial={{ scale: 0.9, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        transition={{ duration: 0.22 }}
        className="w-full max-w-md rounded-3xl border-4 border-amber-300 bg-white p-6 text-center shadow-2xl"
      >
        <div className="mx-auto flex items-center justify-center gap-2">
          {Array.from({ length: starsEarned }).map((_, idx) => (
            <Star
              key={idx}
              className="h-10 w-10 fill-amber-400 text-amber-500 drop-shadow-sm"
            />
          ))}
        </div>

        <h2 className="mt-4 font-display text-3xl font-bold text-slate-900">{title}</h2>
        <p className="mt-1 text-base text-slate-600">{subtitle}</p>

        <div className="mt-5 text-left">
          <CeriMascot2D
            mood="celebrate"
            size="sm"
            message={`Yeay! Kamu mendapatkan +${starsEarned} bintang baru! Ayo lanjutkan petualanganmu!`}
          />
        </div>

        {newBadges.length > 0 && (
          <div className="mt-4 rounded-2xl border border-emerald-200 bg-emerald-50 p-3 text-left">
            <div className="flex items-center gap-2 text-sm font-bold text-emerald-800">
              <Award className="h-5 w-5 text-emerald-600" />
              <span>Lencana Baru Terbuka!</span>
            </div>
            {newBadges.map((b) => (
              <div key={b.badge_name} className="mt-1 text-xs text-emerald-700">
                <strong>{b.badge_name}</strong> — {b.description}
              </div>
            ))}
          </div>
        )}

        <button
          type="button"
          onClick={() => {
            soundEngine.playPop();
            onContinue();
          }}
          className="tactile-btn mt-6 w-full rounded-2xl bg-emerald-500 py-3.5 text-lg font-bold text-white shadow-md hover:bg-emerald-600"
        >
          Lanjut Bermain
        </button>
      </motion.div>
    </div>
  );
};
