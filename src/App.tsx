import React, { Suspense, lazy, useCallback, useEffect, useState } from 'react';
import { onAuthStateChanged, type User } from 'firebase/auth';
import { ArrowLeft, Star } from 'lucide-react';
import type {
  AppRoute,
  ChildProfile,
  ChildSummary,
  CurriculumBundle,
  Profile,
  UserSettings,
} from './types';
import {
  SEED_ACTIVITIES,
  SEED_ASSETS,
  SEED_CATEGORIES,
  SEED_LESSONS,
  SEED_QUESTIONS,
} from './config/curriculum';
import { auth } from './lib/firebase/config';
import {
  loadCurrentProfileState,
  signOutFirebase,
  subscribeToChildren,
} from './lib/firebase/firestoreService';
import { api, getCachedCurriculum } from './lib/api/client';
import { soundEngine } from './lib/audio/soundEngine';
import { TopNavBar } from './components/ui/TopNavBar';
import { OfflineIndicator } from './components/ui/PWAInstallButton';
import { CelebrationModal } from './components/ui/CelebrationModal';
import { SplashScreen, OnboardingScreen } from './components/pages/SplashAndOnboarding';
import { ChildDashboard, CategoriesPage } from './components/pages/ChildDashboardAndCategories';
import { LoginPage } from './components/pages/LoginPage';

const DuniaCeria3DCanvas = lazy(() =>
  import('./components/3d/DuniaCeria3DCanvas').then((m) => ({ default: m.DuniaCeria3DCanvas }))
);
const ParentDashboard = lazy(() =>
  import('./components/dashboard/ParentDashboard').then((m) => ({ default: m.ParentDashboard }))
);
const AdminDashboard = lazy(() =>
  import('./components/dashboard/AdminDashboard').then((m) => ({ default: m.AdminDashboard }))
);
const RewardsPage = lazy(() =>
  import('./components/pages/RewardsAndProfilePages').then((m) => ({ default: m.RewardsPage }))
);
const ChildProfilePage = lazy(() =>
  import('./components/pages/RewardsAndProfilePages').then((m) => ({ default: m.ChildProfilePage }))
);
const SettingsPage = lazy(() =>
  import('./components/pages/SettingsPage').then((m) => ({ default: m.SettingsPage }))
);
const ColorsModule = lazy(() =>
  import('./features/colors/ColorsModule').then((m) => ({ default: m.ColorsModule }))
);
const CountingModule = lazy(() =>
  import('./features/counting/CountingModule').then((m) => ({ default: m.CountingModule }))
);
const ShapesModule = lazy(() =>
  import('./features/shapes/ShapesModule').then((m) => ({ default: m.ShapesModule }))
);
const AlphabetModule = lazy(() =>
  import('./features/alphabet/AlphabetModule').then((m) => ({ default: m.AlphabetModule }))
);
const AnimalsModule = lazy(() =>
  import('./features/animals/AnimalsModule').then((m) => ({ default: m.AnimalsModule }))
);
const VehiclesModule = lazy(() =>
  import('./features/vehicles/VehiclesModule').then((m) => ({ default: m.VehiclesModule }))
);
const HealthModule = lazy(() =>
  import('./features/health/HealthModule').then((m) => ({ default: m.HealthModule }))
);
const MusicModule = lazy(() =>
  import('./features/music/MusicModule').then((m) => ({ default: m.MusicModule }))
);
const DrawingStudio = lazy(() =>
  import('./features/drawing/DrawingStudio').then((m) => ({ default: m.DrawingStudio }))
);
const PuzzleArena = lazy(() =>
  import('./features/puzzle/PuzzleArena').then((m) => ({ default: m.PuzzleArena }))
);

const LazyViewFallback = () => (
  <div className="mx-auto flex min-h-[50vh] max-w-md items-center justify-center p-6">
    <div className="rounded-3xl border border-sky-200 bg-white px-8 py-6 text-center shadow-sm">
      <div className="font-display text-lg font-bold text-sky-600">Dunia Ceria 3D 2R</div>
      <p className="mt-1 text-xs text-slate-500">Memuat area bermain...</p>
    </div>
  </div>
);

const FALLBACK_CURRICULUM: CurriculumBundle = {
  categories: SEED_CATEGORIES,
  lessons: SEED_LESSONS,
  activities: SEED_ACTIVITIES,
  questions: SEED_QUESTIONS,
  assets: SEED_ASSETS,
};

const DEFAULT_SETTINGS: UserSettings = {
  id: 'set-default',
  user_id: '',
  sound_enabled: true,
  music_enabled: true,
  voice_enabled: true,
  daily_limit_minutes: 45,
  disabled_categories: [],
};

export default function App() {
  const [route, setRoute] = useState<AppRoute>('/');
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [needsEmailVerification, setNeedsEmailVerification] = useState(false);
  const [needsRegistration, setNeedsRegistration] = useState(false);
  const [authUser, setAuthUser] = useState<Profile | null>(null);
  const [loginMode, setLoginMode] = useState<'register' | 'login' | 'admin'>('register');
  const [pendingRoute, setPendingRoute] = useState<AppRoute | null>(null);
  const [curriculum, setCurriculum] = useState<CurriculumBundle>(
    () => getCachedCurriculum() || FALLBACK_CURRICULUM
  );
  const [childrenList, setChildrenList] = useState<ChildProfile[]>([]);
  const [activeChild, setActiveChild] = useState<ChildProfile | null>(null);
  const [childSummary, setChildSummary] = useState<ChildSummary | null>(null);
  const [settings, setSettings] = useState<UserSettings>(DEFAULT_SETTINGS);
  const [minutesUsed, setMinutesUsed] = useState(0);
  const [celebration, setCelebration] = useState<{
    open: boolean;
    stars: number;
    badges: Array<{ badge_name: string; description: string }>;
  }>({ open: false, stars: 3, badges: [] });

  const loadCurriculum = useCallback(async () => {
    try {
      const data = await api.getCurriculum();
      setCurriculum(data);
    } catch {
      const cached = getCachedCurriculum();
      if (cached) setCurriculum(cached);
    }
  }, []);

  const loadChildren = useCallback(async (preferredChild?: ChildProfile) => {
    try {
      const res = await api.getChildren();
      setChildrenList(res.children);
      setActiveChild((prev) => {
        if (preferredChild && res.children.some((c) => c.id === preferredChild.id)) {
          return res.children.find((c) => c.id === preferredChild.id) || preferredChild;
        }
        if (prev && res.children.some((c) => c.id === prev.id)) {
          return res.children.find((c) => c.id === prev.id) || res.children[0] || null;
        }
        return res.children[0] || null;
      });
    } catch {
      setChildrenList([]);
      setActiveChild(null);
    }
  }, []);

  const loadSummary = useCallback(async (childId: string) => {
    try {
      const sum = await api.getChildSummary(childId);
      setChildSummary(sum);
    } catch {
      setChildSummary(null);
    }
  }, []);

  const syncFirebaseUserState = useCallback(async (fbUser: User | null) => {
    setFirebaseUser(fbUser);
    if (!fbUser) {
      setNeedsEmailVerification(false);
      setNeedsRegistration(false);
      setAuthUser(null);
      setChildrenList([]);
      setActiveChild(null);
      setChildSummary(null);
      setSettings(DEFAULT_SETTINGS);
      setAuthReady(true);
      return;
    }

    try {
      const state = await loadCurrentProfileState(fbUser);
      setNeedsEmailVerification(state.needsEmailVerification);
      setNeedsRegistration(state.needsRegistration);
      setAuthUser(state.needsEmailVerification ? null : state.profile);
    } catch {
      setNeedsEmailVerification(!fbUser.emailVerified);
      setNeedsRegistration(true);
      setAuthUser(null);
    } finally {
      setAuthReady(true);
    }
  }, []);

  // Firebase Auth listener
  useEffect(() => {
    const unsub = onAuthStateChanged(auth, (fbUser) => {
      syncFirebaseUserState(fbUser);
    });
    return () => unsub();
  }, [syncFirebaseUserState]);

  // Load authenticated user data & attach real-time children listener only when auth is ready, signed in & verified
  useEffect(() => {
    if (!authReady || !authUser || !firebaseUser?.emailVerified) return;
    loadCurriculum();
    api.getSettings()
      .then((res) => {
        setSettings(res.settings);
        soundEngine.setPreferences({
          soundEnabled: res.settings.sound_enabled,
          musicEnabled: res.settings.music_enabled,
          voiceEnabled: res.settings.voice_enabled,
        });
      })
      .catch(() => {});

    const unsubChildren = subscribeToChildren(
      authUser.id,
      authUser.role === 'admin',
      (list) => {
        setChildrenList(list);
        setActiveChild((prev) => {
          if (prev && list.some((c) => c.id === prev.id)) {
            return list.find((c) => c.id === prev.id) || list[0] || null;
          }
          return list[0] || null;
        });
      },
      (err) => {
        console.error('Children subscription error:', err);
      }
    );

    return () => unsubChildren();
  }, [authReady, authUser, firebaseUser?.emailVerified, loadCurriculum]);

  useEffect(() => {
    if (authReady && authUser && firebaseUser?.emailVerified && activeChild) {
      loadSummary(activeChild.id);
    } else if (!activeChild) {
      setChildSummary(null);
    }
  }, [authReady, authUser, firebaseUser?.emailVerified, activeChild, loadSummary]);

  // Track active play minutes for parental duration guard
  useEffect(() => {
    const timer = window.setInterval(() => {
      if (
        authUser &&
        route !== '/' &&
        route !== '/onboarding' &&
        route !== '/login' &&
        route !== '/parent' &&
        route !== '/admin'
      ) {
        setMinutesUsed((m) => m + 1);
      }
    }, 60000);
    return () => window.clearInterval(timer);
  }, [authUser, route]);

  const handleNavigate = (next: AppRoute) => {
    if (!authUser && next !== '/' && next !== '/onboarding' && next !== '/login') {
      setPendingRoute(next);
      setLoginMode('register');
      setRoute('/login');
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    setRoute(next);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleOpenCategory = (slug: string) => {
    if (slug === 'drawing') handleNavigate('/drawing');
    else if (slug === 'puzzle') handleNavigate('/puzzle');
    else handleNavigate(`/learning/${slug}`);
  };

  const handleCompleteActivity = async (activityId: string, stars: number, categorySlug: string) => {
    if (!activeChild) {
      setCelebration({ open: true, stars, badges: [] });
      return;
    }
    try {
      const res = await api.saveProgress({
        child_id: activeChild.id,
        activity_id: activityId,
        category_slug: categorySlug,
        score: 100,
        stars,
        duration_seconds: 60,
      });
      setCelebration({ open: true, stars, badges: res.newBadges });
      await loadSummary(activeChild.id);
    } catch {
      setCelebration({ open: true, stars, badges: [] });
    }
  };

  const handleAuthSuccess = (user: Profile, createdChild?: ChildProfile) => {
    setNeedsEmailVerification(false);
    setNeedsRegistration(false);
    setAuthUser(user);
    if (createdChild) {
      setChildrenList([createdChild]);
      setActiveChild(createdChild);
    }
    const target =
      user.role === 'admin'
        ? '/admin'
        : pendingRoute && pendingRoute !== '/login' && pendingRoute !== '/admin'
          ? pendingRoute
          : '/child';
    setPendingRoute(null);
    setRoute(target);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleLogout = async () => {
    await signOutFirebase();
    setAuthUser(null);
    setNeedsEmailVerification(false);
    setNeedsRegistration(false);
    setChildrenList([]);
    setActiveChild(null);
    setChildSummary(null);
    setSettings(DEFAULT_SETTINGS);
    setMinutesUsed(0);
    setLoginMode('login');
    setPendingRoute(null);
    setRoute('/login');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  // Splash & Onboarding render full screen without top bar
  if (route === '/') {
    return (
      <>
        <SplashScreen
          isAuthenticated={Boolean(authUser)}
          onStartChild={() => {
            if (authUser) {
              handleNavigate('/child');
            } else {
              setLoginMode('register');
              setPendingRoute('/child');
              handleNavigate('/login');
            }
          }}
          onStartOnboarding={() => handleNavigate('/onboarding')}
          onRegisterOrLogin={() => {
            if (authUser) {
              handleNavigate(authUser.role === 'admin' ? '/admin' : '/child');
            } else {
              setLoginMode('register');
              setPendingRoute('/child');
              handleNavigate('/login');
            }
          }}
        />
        <OfflineIndicator />
      </>
    );
  }

  if (route === '/onboarding') {
    return (
      <>
        <OnboardingScreen
          isAuthenticated={Boolean(authUser)}
          onFinish={() => {
            if (authUser) {
              handleNavigate('/child');
            } else {
              setLoginMode('register');
              setPendingRoute('/child');
              handleNavigate('/login');
            }
          }}
        />
        <OfflineIndicator />
      </>
    );
  }

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#F8FBFF] flex items-center justify-center p-6">
        <div className="rounded-3xl border border-sky-200 bg-white px-8 py-6 text-center shadow-sm">
          <div className="font-display text-xl font-bold text-sky-600">Dunia Ceria 3D 2R</div>
          <p className="mt-1 text-sm text-slate-500">Menyiapkan ruang belajar...</p>
        </div>
      </div>
    );
  }

  // Require registration / sign-in for every other route
  if (!authUser || route === '/login') {
    return (
      <div className="min-h-screen flex flex-col bg-[#F8FBFF]">
        <TopNavBar currentRoute="/login" onNavigate={handleNavigate} authUser={authUser} />
        <main className="flex-1">
          <LoginPage
            initialMode={loginMode}
            firebaseUser={firebaseUser}
            needsEmailVerification={needsEmailVerification}
            needsRegistration={needsRegistration}
            onSuccess={handleAuthSuccess}
            onRefreshAuthState={syncFirebaseUserState}
            onBackHome={() => {
              if (authUser) {
                handleNavigate('/child');
              } else {
                setRoute('/');
              }
            }}
          />
        </main>
        <OfflineIndicator />
      </div>
    );
  }

  const renderLearningModule = (slug: string) => {
    const cat = curriculum.categories.find((c) => c.slug === slug);
    const catQuestions = curriculum.questions.filter((q) => {
      const act = curriculum.activities.find((a) => a.id === q.activity_id);
      const les = act ? curriculum.lessons.find((l) => l.id === act.lesson_id) : null;
      return les?.category_id === cat?.id;
    });

    return (
      <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={() => handleNavigate('/world')}
              className="rounded-2xl border border-slate-200 bg-white p-3 text-slate-700 hover:bg-slate-50"
              aria-label="Kembali ke Dunia 3D"
            >
              <ArrowLeft className="h-5 w-5" />
            </button>
            <div>
              <div className="text-xs font-bold" style={{ color: cat?.color_hex || '#0EA5E9' }}>
                {cat?.building_name || 'Area Belajar'}
              </div>
              <h1 className="font-display text-3xl font-bold text-slate-900">
                {cat?.name || 'Aktivitas Belajar'}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-2 rounded-2xl bg-amber-50 border border-amber-200 px-4 py-2 text-sm font-bold text-amber-900 tabular-nums">
            <Star className="h-4 w-4 fill-amber-400 text-amber-500" />
            <span>{activeChild?.name || 'Anak'}: {childSummary?.totalStars ?? 0} Bintang</span>
          </div>
        </div>

        {slug === 'colors' && (
          <ColorsModule onCompleteActivity={(id, s) => handleCompleteActivity(id, s, 'colors')} />
        )}
        {slug === 'counting' && (
          <CountingModule onCompleteActivity={(id, s) => handleCompleteActivity(id, s, 'counting')} />
        )}
        {slug === 'shapes' && (
          <ShapesModule onCompleteActivity={(id, s) => handleCompleteActivity(id, s, 'shapes')} />
        )}
        {slug === 'alphabet' && (
          <AlphabetModule onCompleteActivity={(id, s) => handleCompleteActivity(id, s, 'alphabet')} />
        )}
        {slug === 'animals' && (
          <AnimalsModule onCompleteActivity={(id, s) => handleCompleteActivity(id, s, 'animals')} />
        )}
        {slug === 'vehicles' && (
          <VehiclesModule onCompleteActivity={(id, s) => handleCompleteActivity(id, s, 'vehicles')} />
        )}
        {slug === 'health' && (
          <HealthModule onCompleteActivity={(id, s) => handleCompleteActivity(id, s, 'health')} />
        )}
        {slug === 'music' && (
          <MusicModule onCompleteActivity={(id, s) => handleCompleteActivity(id, s, 'music')} />
        )}

        {/* Dynamic Admin-added Questions for custom or existing categories */}
        {catQuestions.length > 0 && (
          <div className="rounded-3xl border border-sky-200 bg-white p-6 space-y-4">
            <h2 className="font-display text-xl font-bold text-slate-900">Tantangan Tambahan dari Guru</h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {catQuestions.map((q) => (
                <div key={q.id} className="rounded-2xl border border-slate-200 bg-slate-50 p-4 space-y-3">
                  <p className="font-bold text-slate-900">{q.question}</p>
                  <div className="flex flex-wrap gap-2">
                    {q.options.map((opt) => (
                      <button
                        key={opt}
                        type="button"
                        onClick={() => {
                          if (opt === q.correct_answer) {
                            handleCompleteActivity(q.activity_id, 3, slug);
                          } else {
                            soundEngine.playEncourage();
                            soundEngine.speak('Yuk coba pilihan yang lain!');
                          }
                        }}
                        className="rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-bold text-slate-800 hover:border-sky-400"
                      >
                        {opt}
                      </button>
                    ))}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    );
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FBFF]">
      <TopNavBar currentRoute={route} onNavigate={handleNavigate} authUser={authUser} />

      <main className="flex-1">
        <Suspense fallback={<LazyViewFallback />}>
        {route === '/child' && (
          <ChildDashboard
            childrenList={childrenList}
            activeChild={activeChild}
            categories={curriculum.categories}
            dailyLimitMinutes={settings.daily_limit_minutes}
            minutesUsed={minutesUsed}
            onSelectChild={setActiveChild}
            onChildCreated={(child) => loadChildren(child)}
            onNavigate={handleNavigate}
          />
        )}

        {route === '/world' && (
          <div className="h-[calc(100vh-61px)] w-full">
            <DuniaCeria3DCanvas
              categories={curriculum.categories}
              onSelectCategory={handleOpenCategory}
            />
          </div>
        )}

        {route === '/learning' && (
          <CategoriesPage curriculum={curriculum} onSelectCategory={handleOpenCategory} />
        )}

        {route.startsWith('/learning/') && renderLearningModule(route.replace('/learning/', ''))}

        {route === '/drawing' && (
          <div className="mx-auto max-w-6xl space-y-6 p-4 sm:p-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleNavigate('/world')}
                className="rounded-2xl border border-slate-200 bg-white p-3 text-slate-700"
                aria-label="Kembali ke Dunia 3D"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div>
                <div className="text-xs font-bold text-amber-600">Studio Seni</div>
                <h1 className="font-display text-3xl font-bold text-slate-900">Studio Menggambar & Mewarnai</h1>
              </div>
            </div>
            {activeChild ? (
              <DrawingStudio
                childId={activeChild.id}
                onCompleteDrawing={() => handleCompleteActivity('act-drawing-studio', 3, 'drawing')}
              />
            ) : (
              <div className="rounded-3xl border border-amber-200 bg-amber-50 p-6 text-center space-y-3">
                <p className="font-bold text-slate-800">Buat profil anak terlebih dahulu sebelum menyimpan gambar ke galeri.</p>
                <button
                  type="button"
                  onClick={() => handleNavigate('/child')}
                  className="tactile-btn rounded-2xl bg-sky-500 px-5 py-2.5 text-sm font-bold text-white"
                >
                  Buat Profil Anak
                </button>
              </div>
            )}
          </div>
        )}

        {route === '/puzzle' && (
          <div className="mx-auto max-w-5xl space-y-6 p-4 sm:p-6">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => handleNavigate('/world')}
                className="rounded-2xl border border-slate-200 bg-white p-3 text-slate-700"
                aria-label="Kembali ke Dunia 3D"
              >
                <ArrowLeft className="h-5 w-5" />
              </button>
              <div>
                <div className="text-xs font-bold text-pink-600">Taman Puzzle</div>
                <h1 className="font-display text-3xl font-bold text-slate-900">Permainan Puzzle & Logika</h1>
              </div>
            </div>
            <PuzzleArena
              onCompleteActivity={(id, s) => handleCompleteActivity(id, s, 'puzzle')}
            />
          </div>
        )}

        {route === '/rewards' && <RewardsPage summary={childSummary} onGoHome={() => handleNavigate('/child')} />}

        {route === '/profile' && (
          <ChildProfilePage
            childrenList={childrenList}
            activeChild={activeChild}
            summary={childSummary}
            onSelectChild={setActiveChild}
            onAvatarUpdated={() => loadChildren()}
            onGoHome={() => handleNavigate('/child')}
          />
        )}

        {route === '/parent' && (
          authUser.role === 'parent' || authUser.role === 'teacher' || authUser.role === 'admin' ? (
            <ParentDashboard
              user={authUser}
              categories={curriculum.categories}
              onLogout={handleLogout}
              onRefreshChildren={() => loadChildren()}
            />
          ) : (
            <LoginPage
              initialMode="login"
              firebaseUser={firebaseUser}
              needsEmailVerification={needsEmailVerification}
              needsRegistration={needsRegistration}
              onSuccess={handleAuthSuccess}
              onRefreshAuthState={syncFirebaseUserState}
              onBackHome={() => handleNavigate('/child')}
            />
          )
        )}

        {route === '/admin' && (
          authUser.role === 'admin' ? (
            <AdminDashboard
              user={authUser}
              onLogout={handleLogout}
              onCurriculumChanged={loadCurriculum}
            />
          ) : (
            <LoginPage
              initialMode="admin"
              notice="Masuk dengan akun Administrator untuk membuka Dashboard Admin."
              firebaseUser={firebaseUser}
              needsEmailVerification={needsEmailVerification}
              needsRegistration={needsRegistration}
              onSuccess={handleAuthSuccess}
              onRefreshAuthState={syncFirebaseUserState}
              onBackHome={() => handleNavigate('/child')}
            />
          )
        )}

        {route === '/settings' && (
          <SettingsPage
            settings={settings}
            curriculum={curriculum}
            onSettingsChanged={(next) => {
              setSettings(next);
              loadCurriculum();
            }}
          />
        )}
        </Suspense>
      </main>

      <CelebrationModal
        open={celebration.open}
        starsEarned={celebration.stars}
        newBadges={celebration.badges}
        onContinue={() => setCelebration({ open: false, stars: 3, badges: [] })}
      />

      <OfflineIndicator />
    </div>
  );
}
