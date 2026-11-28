import React, { useState } from 'react';
import { Download, Music, Trash2, Volume2 } from 'lucide-react';
import type { CurriculumBundle, UserSettings } from '../../types';
import {
  api,
  getDownloadedOfflineSlugs,
  removeOfflineCategoryPack,
  saveOfflineCategoryPack,
} from '../../lib/api/client';
import { soundEngine } from '../../lib/audio/soundEngine';
import { PWAInstallButton } from '../ui/PWAInstallButton';

interface SettingsPageProps {
  settings: UserSettings;
  curriculum: CurriculumBundle;
  onSettingsChanged: (next: UserSettings) => void;
}

export const SettingsPage: React.FC<SettingsPageProps> = ({
  settings,
  curriculum,
  onSettingsChanged,
}) => {
  const [downloaded, setDownloaded] = useState<string[]>(getDownloadedOfflineSlugs());
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');

  const update = async (patch: Partial<UserSettings>) => {
    setSaving(true);
    setError('');
    try {
      const res = await api.updateSettings(patch);
      onSettingsChanged(res.settings);
      soundEngine.setPreferences({
        soundEnabled: res.settings.sound_enabled,
        musicEnabled: res.settings.music_enabled,
        voiceEnabled: res.settings.voice_enabled,
      });
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Gagal menyimpan pengaturan.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl space-y-6 p-4 sm:p-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h1 className="font-display text-3xl font-bold text-slate-900">Pengaturan Aplikasi</h1>
          <p className="text-sm text-slate-600">Atur suara, musik, unduhan materi offline, dan instalasi Android PWA.</p>
        </div>
        <PWAInstallButton variant="full" />
      </div>

      {error && (
        <div className="rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-bold text-rose-800">
          {error}
        </div>
      )}

      {/* Audio Preferences */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
        <h2 className="font-display text-xl font-bold text-slate-900">Audio & Suara Ceri</h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <button
            type="button"
            disabled={saving}
            onClick={() => update({ sound_enabled: !settings.sound_enabled })}
            className={`tactile-btn flex items-center justify-between rounded-2xl border p-4 text-sm font-bold ${
              settings.sound_enabled ? 'border-emerald-300 bg-emerald-50 text-emerald-900' : 'border-slate-200 bg-slate-50 text-slate-600'
            }`}
          >
            <span className="inline-flex items-center gap-2"><Volume2 className="h-4 w-4" /> Efek Suara</span>
            <span>{settings.sound_enabled ? 'Aktif' : 'Mati'}</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => update({ music_enabled: !settings.music_enabled })}
            className={`tactile-btn flex items-center justify-between rounded-2xl border p-4 text-sm font-bold ${
              settings.music_enabled ? 'border-emerald-300 bg-emerald-50 text-emerald-900' : 'border-slate-200 bg-slate-50 text-slate-600'
            }`}
          >
            <span className="inline-flex items-center gap-2"><Music className="h-4 w-4" /> Musik Ceria</span>
            <span>{settings.music_enabled ? 'Aktif' : 'Mati'}</span>
          </button>

          <button
            type="button"
            disabled={saving}
            onClick={() => update({ voice_enabled: !settings.voice_enabled })}
            className={`tactile-btn flex items-center justify-between rounded-2xl border p-4 text-sm font-bold ${
              settings.voice_enabled ? 'border-emerald-300 bg-emerald-50 text-emerald-900' : 'border-slate-200 bg-slate-50 text-slate-600'
            }`}
          >
            <span>Suara Ceri (ID)</span>
            <span>{settings.voice_enabled ? 'Aktif' : 'Mati'}</span>
          </button>
        </div>
      </div>

      {/* Offline Downloads */}
      <div className="rounded-3xl border border-slate-200 bg-white p-6 space-y-4">
        <div>
          <h2 className="font-display text-xl font-bold text-slate-900">Materi Offline (PWA Android)</h2>
          <p className="text-sm text-slate-600">
            Unduh kategori belajar agar anak tetap dapat berlatih saat perangkat sedang tidak terhubung ke internet.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {curriculum.categories.map((cat) => {
            const isSaved = downloaded.includes(cat.slug);
            return (
              <div
                key={cat.id}
                className="flex items-center justify-between rounded-2xl border border-slate-200 bg-slate-50 px-4 py-3"
              >
                <div>
                  <div className="font-bold text-slate-900">{cat.name}</div>
                  <div className="text-xs text-slate-500">{isSaved ? 'Tersedia Offline' : 'Hanya Online'}</div>
                </div>
                {isSaved ? (
                  <button
                    type="button"
                    onClick={() => {
                      removeOfflineCategoryPack(cat.slug);
                      setDownloaded(getDownloadedOfflineSlugs());
                    }}
                    className="inline-flex items-center gap-1 rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" /> Hapus
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      saveOfflineCategoryPack(cat.slug, curriculum);
                      setDownloaded(getDownloadedOfflineSlugs());
                      soundEngine.playPop();
                    }}
                    className="inline-flex items-center gap-1 rounded-xl bg-sky-500 px-3 py-2 text-xs font-bold text-white hover:bg-sky-600"
                  >
                    <Download className="h-3.5 w-3.5" /> Simpan Offline
                  </button>
                )}
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
