import React, { useState } from 'react';
import { Download, Smartphone, WifiOff } from 'lucide-react';
import { useOnlineStatus, usePWAInstall } from '../../hooks/usePWAInstall';

export const PWAInstallButton: React.FC<{ variant?: 'compact' | 'full' }> = ({ variant = 'compact' }) => {
  const { isInstallable, isInstalled, isIOS, isMobile, isInIframe, install } = usePWAInstall();
  const [showMobileGuide, setShowMobileGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  if (isInstallable) {
    return (
      <button
        type="button"
        onClick={install}
        className={`tactile-btn inline-flex items-center gap-2 rounded-2xl bg-sky-500 font-semibold text-white shadow-sm hover:bg-sky-600 whitespace-nowrap shrink-0 ${
          variant === 'full' ? 'px-5 py-3 text-base' : 'px-4 py-2 text-sm'
        }`}
      >
        <Download className="h-4 w-4" />
        Install di HP
      </button>
    );
  }

  if (isIOS || isMobile || variant === 'full') {
    return (
      <>
        <button
          type="button"
          onClick={() => setShowMobileGuide(true)}
          className={`tactile-btn inline-flex items-center gap-2 rounded-2xl border border-sky-200 bg-white font-semibold text-sky-700 hover:bg-sky-50 whitespace-nowrap shrink-0 ${
            variant === 'full' ? 'px-5 py-3 text-base' : 'px-4 py-2 text-xs sm:text-sm'
          }`}
        >
          <Smartphone className="h-4 w-4" />
          Pasang di HP
        </button>

        {showMobileGuide && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4">
            <div className="w-full max-w-md rounded-3xl bg-white p-6 shadow-xl border border-slate-200 space-y-4 text-left">
              <h3 className="font-display text-xl font-bold text-slate-900">
                Pasang Dunia Ceria 3D 2R di HP
              </h3>
              {isInIframe && (
                <div className="rounded-2xl border border-amber-200 bg-amber-50 p-3 text-xs font-semibold text-amber-900">
                  Buka tautan aplikasi ini langsung di browser Chrome (Android) atau Safari (iPhone) agar tombol instalasi otomatis muncul.
                </div>
              )}
              {isIOS ? (
                <p className="text-sm leading-relaxed text-slate-600">
                  1. Buka aplikasi ini melalui <strong>Safari</strong>.<br />
                  2. Ketuk tombol <strong>Bagikan (Share)</strong> di bagian bawah layar.<br />
                  3. Gulir ke bawah lalu pilih <strong>Tambahkan ke Layar Utama (Add to Home Screen)</strong>.
                </p>
              ) : (
                <div className="space-y-2.5 text-sm leading-relaxed text-slate-600">
                  <p>
                    <strong>Android (Chrome / Edge):</strong><br />
                    1. Ketuk ikon menu <strong>⋮</strong> di pojok kanan atas browser.<br />
                    2. Pilih <strong>Tambahkan ke layar utama</strong> atau <strong>Instal aplikasi</strong>.<br />
                    3. Ketuk <strong>Instal</strong> untuk memasang ikon <strong>Dunia Ceria 3D 2R</strong> di layar HP.
                  </p>
                  <p>
                    <strong>iPhone / iPad (Safari):</strong><br />
                    Ketuk ikon <strong>Bagikan (Share)</strong> lalu pilih <strong>Tambahkan ke Layar Utama</strong>.
                  </p>
                </div>
              )}
              <button
                type="button"
                onClick={() => setShowMobileGuide(false)}
                className="w-full rounded-2xl bg-sky-500 py-3 text-sm font-bold text-white hover:bg-sky-600"
              >
                Mengerti
              </button>
            </div>
          </div>
        )}
      </>
    );
  }

  return null;
};

export const OfflineIndicator: React.FC = () => {
  const isOnline = useOnlineStatus();
  if (isOnline) return null;

  return (
    <div className="fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-2xl bg-amber-500 px-4 py-2 text-xs font-bold text-white shadow-lg">
      <WifiOff className="h-4 w-4" />
      <span>Mode Offline — Materi tersimpan tetap aktif</span>
    </div>
  );
};
