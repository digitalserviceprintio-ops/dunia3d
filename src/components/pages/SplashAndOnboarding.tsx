import React, { useState } from 'react';
import { ArrowRight, Compass, Palette, Sparkles, Star, UserPlus } from 'lucide-react';
import { motion } from 'motion/react';
import { CeriMascot2D } from '../mascot/CeriMascot2D';
import { PWAInstallButton } from '../ui/PWAInstallButton';
import { soundEngine } from '../../lib/audio/soundEngine';

const SPLASH_ISLAND_IMG = '/src/assets/images/splash_fantasy_island_1795874997256.jpg';

interface SplashScreenProps {
  isAuthenticated: boolean;
  onStartChild: () => void;
  onStartOnboarding: () => void;
  onRegisterOrLogin: () => void;
}

export const SplashScreen: React.FC<SplashScreenProps> = ({
  isAuthenticated,
  onStartChild,
  onStartOnboarding,
  onRegisterOrLogin,
}) => {
  return (
    <div className="min-h-screen bg-gradient-to-b from-sky-100 via-[#F8FBFF] to-emerald-50 flex flex-col justify-between px-4 py-6 sm:px-8">
      <div className="mx-auto flex w-full max-w-6xl items-center justify-between gap-4">
        <span className="font-display text-2xl font-bold text-sky-600">Dunia Ceria 3D 2R</span>
        <div className="flex items-center gap-3">
          <PWAInstallButton variant="compact" />
          <button
            type="button"
            onClick={() => {
              soundEngine.playPop();
              onRegisterOrLogin();
            }}
            className="rounded-2xl border border-slate-200 bg-white px-4 py-2 text-xs sm:text-sm font-bold text-slate-700 hover:bg-slate-50"
          >
            {isAuthenticated ? 'Masuk Aplikasi' : 'Daftar / Masuk'}
          </button>
        </div>
      </div>

      <div className="mx-auto my-8 grid w-full max-w-6xl grid-cols-1 lg:grid-cols-12 gap-8 items-center">
        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.35 }}
          className="lg:col-span-6 space-y-6"
        >
          <p className="text-sm font-bold text-sky-700">Media Belajar Interaktif Anak TK · Usia 4–6 Tahun</p>
          <h1 className="font-display text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight text-slate-900 [text-wrap:balance]">
            Jelajahi Pulau Taman Bermain 3D Bersama Raza
          </h1>
          <p className="text-base sm:text-lg leading-relaxed text-slate-600">
            Belajar mengenal warna, angka, bentuk 3D, huruf, hewan, musik, dan menggambar dengan suara ceria Bahasa Indonesia yang ramah anak.
          </p>

          <CeriMascot2D
            mood="wave"
            size="sm"
            message="Halo teman-teman! Yuk, kita belajar sambil bermain!"
          />

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                soundEngine.playSuccess();
                soundEngine.speakCeriGreeting();
                onStartChild();
              }}
              className="tactile-btn inline-flex items-center gap-2 rounded-3xl bg-amber-400 px-8 py-4 font-display text-xl font-bold text-slate-900 shadow-lg hover:bg-amber-300"
            >
              {isAuthenticated ? (
                <>
                  Mulai Bermain
                  <ArrowRight className="h-6 w-6" />
                </>
              ) : (
                <>
                  <UserPlus className="h-6 w-6" />
                  Daftar & Mulai Bermain
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => {
                soundEngine.playPop();
                onStartOnboarding();
              }}
              className="tactile-btn rounded-3xl border border-sky-200 bg-white px-6 py-4 font-display text-base font-bold text-sky-700 hover:bg-sky-50"
            >
              Lihat Panduan
            </button>
          </div>
        </motion.div>

        <motion.div
          initial={{ opacity: 0, scale: 0.96 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.4 }}
          className="lg:col-span-6"
        >
          <div className="overflow-hidden rounded-[2rem] border-4 border-white bg-sky-100 shadow-2xl">
            <img
              src={SPLASH_ISLAND_IMG}
              alt="Pulau Taman Bermain Dunia Ceria 3D 2R"
              referrerPolicy="no-referrer"
              className="w-full h-auto object-cover"
            />
          </div>
        </motion.div>
      </div>

      <footer className="mx-auto w-full max-w-6xl text-center text-xs text-slate-500">
        Aman untuk Anak · Tanpa Iklan · Wajib Daftar Akun Pendamping untuk Menyimpan Progres Belajar
      </footer>
    </div>
  );
};

interface OnboardingScreenProps {
  isAuthenticated: boolean;
  onFinish: () => void;
}

const ONBOARDING_STEPS = [
  {
    title: 'Jelajahi Pulau 3D Penuh Warna',
    desc: 'Putar pulau taman bermain 3D dan ketuk bangunan seperti Rumah Warna, Taman Angka, Studio Seni, atau Panggung Musik!',
    icon: Compass,
    color: '#38BDF8',
  },
  {
    title: '10 Modul Belajar & Studio Menggambar',
    desc: 'Bermain sambil belajar warna, berhitung 1–20, bentuk 3D, huruf A–Z, hewan, kendaraan, kesehatan, puzzle, dan piano!',
    icon: Palette,
    color: '#F59E0B',
  },
  {
    title: 'Kumpulkan Bintang & Stiker Ceria',
    desc: 'Setiap aktivitas memberi bintang emas, lencana prestasi, dan stiker lucu tanpa hukuman jika salah mencoba.',
    icon: Star,
    color: '#22C55E',
  },
];

export const OnboardingScreen: React.FC<OnboardingScreenProps> = ({ isAuthenticated, onFinish }) => {
  const [step, setStep] = useState(0);
  const current = ONBOARDING_STEPS[step];
  const Icon = current.icon;

  return (
    <div className="min-h-screen bg-[#F8FBFF] flex items-center justify-center p-4">
      <div className="w-full max-w-xl rounded-[2rem] border border-sky-200 bg-white p-6 sm:p-10 storybook-shadow text-center space-y-6">
        <div
          className="mx-auto flex h-24 w-24 items-center justify-center rounded-3xl text-white shadow-md"
          style={{ backgroundColor: current.color }}
        >
          <Icon className="h-12 w-12" />
        </div>

        <div className="space-y-2">
          <div className="text-xs font-bold text-sky-600">
            Langkah {step + 1} dari {ONBOARDING_STEPS.length}
          </div>
          <h1 className="font-display text-3xl font-bold text-slate-900">{current.title}</h1>
          <p className="text-base leading-relaxed text-slate-600">{current.desc}</p>
        </div>

        <div className="flex justify-center gap-2">
          {ONBOARDING_STEPS.map((_, i) => (
            <button
              key={i}
              type="button"
              onClick={() => setStep(i)}
              aria-label={`Langkah ${i + 1}`}
              className={`h-3 rounded-full transition-all ${i === step ? 'w-10 bg-sky-500' : 'w-3 bg-slate-200'}`}
            />
          ))}
        </div>

        <div className="flex gap-3 pt-2">
          {step + 1 < ONBOARDING_STEPS.length ? (
            <button
              type="button"
              onClick={() => {
                soundEngine.playPop();
                setStep((s) => s + 1);
              }}
              className="tactile-btn flex-1 rounded-2xl bg-sky-500 py-4 font-display text-lg font-bold text-white hover:bg-sky-600"
            >
              Lanjut
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                soundEngine.playSuccess();
                soundEngine.speakCeriGreeting();
                onFinish();
              }}
              className="tactile-btn flex-1 inline-flex items-center justify-center gap-2 rounded-2xl bg-emerald-500 py-4 font-display text-lg font-bold text-white hover:bg-emerald-600"
            >
              <Sparkles className="h-5 w-5" />
              {isAuthenticated ? 'Ayo Masuk Dunia Ceria 3D 2R!' : 'Daftar Akun & Masuk Dunia Ceria 3D 2R!'}
            </button>
          )}
        </div>
      </div>
    </div>
  );
};
