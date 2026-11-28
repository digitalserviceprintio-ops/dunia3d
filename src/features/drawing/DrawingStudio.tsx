import React, { useEffect, useRef, useState } from 'react';
import { Eraser, PaintBucket, Redo2, RotateCcw, Save, Trash2, Undo2 } from 'lucide-react';
import type { DrawingRecord } from '../../types';
import { api } from '../../lib/api/client';
import { soundEngine } from '../../lib/audio/soundEngine';

interface DrawingStudioProps {
  childId: string;
  onCompleteDrawing?: () => void;
}

const PALETTE = [
  '#EF4444', '#F97316', '#FACC15', '#22C55E', '#14B8A6', '#38BDF8',
  '#3B82F6', '#A855F7', '#EC4899', '#8B4513', '#0F172A', '#FFFFFF',
];

const TEMPLATES = [
  { id: 'bebas', label: 'Kanvas Kosong' },
  { id: 'rumah', label: 'Rumah' },
  { id: 'mobil', label: 'Mobil' },
  { id: 'bunga', label: 'Bunga' },
  { id: 'kucing', label: 'Kucing' },
  { id: 'kupukupu', label: 'Kupu-kupu' },
  { id: 'buah', label: 'Buah-buahan' },
  { id: 'pelangi', label: 'Pelangi' },
  { id: 'ikan', label: 'Ikan' },
];

function drawTemplateOnCanvas(ctx: CanvasRenderingContext2D, templateId: string, w: number, h: number) {
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, w, h);
  if (templateId === 'bebas') return;

  ctx.save();
  ctx.strokeStyle = '#1E293B';
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  const cx = w / 2;
  const cy = h / 2;

  if (templateId === 'rumah') {
    ctx.strokeRect(cx - 110, cy - 20, 220, 140);
    ctx.beginPath();
    ctx.moveTo(cx - 130, cy - 20);
    ctx.lineTo(cx, cy - 130);
    ctx.lineTo(cx + 130, cy - 20);
    ctx.closePath();
    ctx.stroke();
    ctx.strokeRect(cx - 25, cy + 45, 50, 75);
    ctx.strokeRect(cx - 85, cy + 15, 42, 42);
    ctx.strokeRect(cx + 43, cy + 15, 42, 42);
  } else if (templateId === 'mobil') {
    ctx.beginPath();
    ctx.roundRect(cx - 140, cy - 10, 280, 75, 20);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 85, cy - 10);
    ctx.lineTo(cx - 45, cy - 75);
    ctx.lineTo(cx + 55, cy - 75);
    ctx.lineTo(cx + 95, cy - 10);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx - 80, cy + 65, 32, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 80, cy + 65, 32, 0, Math.PI * 2);
    ctx.stroke();
  } else if (templateId === 'bunga') {
    for (let i = 0; i < 6; i++) {
      const a = (i * Math.PI) / 3;
      ctx.beginPath();
      ctx.arc(cx + Math.cos(a) * 65, cy - 30 + Math.sin(a) * 65, 38, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(cx, cy - 30, 34, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx, cy + 40);
    ctx.lineTo(cx, cy + 160);
    ctx.stroke();
  } else if (templateId === 'kucing') {
    ctx.beginPath();
    ctx.arc(cx, cy + 15, 85, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 68, cy - 35);
    ctx.lineTo(cx - 85, cy - 115);
    ctx.lineTo(cx - 25, cy - 68);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 68, cy - 35);
    ctx.lineTo(cx + 85, cy - 115);
    ctx.lineTo(cx + 25, cy - 68);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx - 32, cy, 10, 0, Math.PI * 2);
    ctx.arc(cx + 32, cy, 10, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx, cy + 28, 16, 0, Math.PI);
    ctx.stroke();
  } else if (templateId === 'kupukupu') {
    ctx.beginPath();
    ctx.ellipse(cx, cy, 18, 95, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx - 75, cy - 35, 65, 45, -0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx + 75, cy - 35, 65, 45, 0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx - 60, cy + 45, 48, 34, 0.3, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.ellipse(cx + 60, cy + 45, 48, 34, -0.3, 0, Math.PI * 2);
    ctx.stroke();
  } else if (templateId === 'buah') {
    // Apple + Orange + Banana outline
    ctx.beginPath();
    ctx.arc(cx - 85, cy + 10, 58, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx - 85, cy - 48);
    ctx.lineTo(cx - 80, cy - 80);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 75, cy + 15, 54, 0, Math.PI * 2);
    ctx.stroke();
  } else if (templateId === 'pelangi') {
    for (let r = 155; r >= 55; r -= 25) {
      ctx.beginPath();
      ctx.arc(cx, cy + 85, r, Math.PI, 0);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.arc(cx - 155, cy + 95, 36, 0, Math.PI * 2);
    ctx.arc(cx + 155, cy + 95, 36, 0, Math.PI * 2);
    ctx.stroke();
  } else if (templateId === 'ikan') {
    ctx.beginPath();
    ctx.ellipse(cx - 15, cy, 110, 68, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.beginPath();
    ctx.moveTo(cx + 92, cy);
    ctx.lineTo(cx + 155, cy - 55);
    ctx.lineTo(cx + 155, cy + 55);
    ctx.closePath();
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx - 75, cy - 12, 10, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

export const DrawingStudio: React.FC<DrawingStudioProps> = ({ childId, onCompleteDrawing }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const historyRef = useRef<ImageData[]>([]);
  const redoRef = useRef<ImageData[]>([]);

  const [brushColor, setBrushColor] = useState('#EF4444');
  const [brushSize, setBrushSize] = useState(10);
  const [isEraser, setIsEraser] = useState(false);
  const [template, setTemplate] = useState('rumah');
  const [title, setTitle] = useState('Karyaku Hari Ini');
  const [saving, setSaving] = useState(false);
  const [saveMessage, setSaveMessage] = useState('');
  const [gallery, setGallery] = useState<DrawingRecord[]>([]);

  const loadGallery = async () => {
    try {
      const res = await api.getDrawings(childId);
      setGallery(res.drawings);
    } catch {
      // ignore offline
    }
  };

  useEffect(() => {
    loadGallery();
  }, [childId]);

  const pushHistory = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    historyRef.current.push(ctx.getImageData(0, 0, canvas.width, canvas.height));
    if (historyRef.current.length > 25) historyRef.current.shift();
    redoRef.current = [];
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    drawTemplateOnCanvas(ctx, template, canvas.width, canvas.height);
    historyRef.current = [ctx.getImageData(0, 0, canvas.width, canvas.height)];
    redoRef.current = [];
  }, [template]);

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height,
    };
  };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    drawingRef.current = true;
    const { x, y } = getCoords(e);
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.strokeStyle = isEraser ? '#FFFFFF' : brushColor;
    ctx.lineWidth = isEraser ? brushSize * 2 : brushSize;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
  };

  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current) return;
    const ctx = canvasRef.current?.getContext('2d');
    if (!ctx) return;
    const { x, y } = getCoords(e);
    ctx.lineTo(x, y);
    ctx.stroke();
  };

  const onPointerUp = () => {
    if (!drawingRef.current) return;
    drawingRef.current = false;
    pushHistory();
  };

  const handleUndo = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || historyRef.current.length <= 1) return;
    const current = historyRef.current.pop()!;
    redoRef.current.push(current);
    const prev = historyRef.current[historyRef.current.length - 1];
    ctx.putImageData(prev, 0, 0);
    soundEngine.playPop();
  };

  const handleRedo = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx || redoRef.current.length === 0) return;
    const next = redoRef.current.pop()!;
    historyRef.current.push(next);
    ctx.putImageData(next, 0, 0);
    soundEngine.playPop();
  };

  const handleReset = () => {
    const canvas = canvasRef.current;
    const ctx = canvas?.getContext('2d');
    if (!canvas || !ctx) return;
    drawTemplateOnCanvas(ctx, template, canvas.width, canvas.height);
    pushHistory();
    soundEngine.playPop();
  };

  const handleSave = async () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    setSaving(true);
    setSaveMessage('');
    try {
      let imageData = canvas.toDataURL('image/webp', 0.85);
      if (!imageData.startsWith('data:image/webp')) {
        imageData = canvas.toDataURL('image/png');
      }
      await api.saveDrawing({
        child_id: childId,
        title: title.trim() || 'Lukisan Ceria',
        image_data: imageData,
      });
      soundEngine.playSuccess();
      soundEngine.speak('Yeay! Gambar indahmu sudah disimpan di galeri!');
      setSaveMessage('Berhasil disimpan ke Galeri Karya Anak!');
      await loadGallery();
      onCompleteDrawing?.();
    } catch (err) {
      setSaveMessage(err instanceof Error ? err.message : 'Gagal menyimpan gambar.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="space-y-6">
      {/* Toolbar */}
      <div className="rounded-3xl border border-slate-200 bg-white p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-2">
            {PALETTE.map((hex) => (
              <button
                key={hex}
                type="button"
                onClick={() => {
                  setBrushColor(hex);
                  setIsEraser(false);
                  soundEngine.playPop();
                }}
                className={`h-9 w-9 rounded-full border-4 transition ${
                  !isEraser && brushColor === hex ? 'border-slate-900 scale-110' : 'border-slate-200'
                }`}
                style={{ backgroundColor: hex }}
                aria-label={`Warna ${hex}`}
              />
            ))}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            {[
              { label: 'Kecil', size: 5 },
              { label: 'Sedang', size: 10 },
              { label: 'Besar', size: 20 },
            ].map((b) => (
              <button
                key={b.label}
                type="button"
                onClick={() => {
                  setBrushSize(b.size);
                  setIsEraser(false);
                }}
                className={`rounded-xl px-3 py-2 text-xs font-bold ${
                  !isEraser && brushSize === b.size ? 'bg-amber-400 text-slate-900' : 'bg-slate-100 text-slate-700'
                }`}
              >
                Kuas {b.label}
              </button>
            ))}

            <button
              type="button"
              onClick={() => setIsEraser((v) => !v)}
              className={`inline-flex items-center gap-1.5 rounded-xl px-3 py-2 text-xs font-bold ${
                isEraser ? 'bg-slate-900 text-white' : 'bg-slate-100 text-slate-700'
              }`}
            >
              <Eraser className="h-4 w-4" /> Penghapus
            </button>
            <button
              type="button"
              onClick={handleUndo}
              className="rounded-xl bg-slate-100 p-2 text-slate-700 hover:bg-slate-200"
              aria-label="Undo"
            >
              <Undo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleRedo}
              className="rounded-xl bg-slate-100 p-2 text-slate-700 hover:bg-slate-200"
              aria-label="Redo"
            >
              <Redo2 className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex items-center gap-1 rounded-xl bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100"
            >
              <RotateCcw className="h-3.5 w-3.5" /> Reset
            </button>
          </div>
        </div>

        {/* 8 Templates + Free canvas */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1">
          <span className="inline-flex items-center gap-1 text-xs font-bold text-slate-500 shrink-0 mr-1">
            <PaintBucket className="h-4 w-4" /> Template:
          </span>
          {TEMPLATES.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => {
                setTemplate(t.id);
                soundEngine.playPop();
              }}
              className={`rounded-xl px-3.5 py-1.5 text-xs font-bold whitespace-nowrap shrink-0 ${
                template === t.id ? 'bg-sky-500 text-white' : 'bg-slate-100 text-slate-700 hover:bg-slate-200'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Canvas */}
      <div className="rounded-3xl border-4 border-amber-200 bg-white p-3 shadow-sm">
        <canvas
          ref={canvasRef}
          width={800}
          height={460}
          onPointerDown={onPointerDown}
          onPointerMove={onPointerMove}
          onPointerUp={onPointerUp}
          onPointerLeave={onPointerUp}
          className="w-full touch-none rounded-2xl border border-slate-200 bg-white cursor-crosshair"
        />
      </div>

      {/* Save Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-3xl border border-slate-200 bg-white p-4">
        <input
          type="text"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Judul karyamu..."
          className="flex-1 min-w-[200px] rounded-2xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-900 focus:border-sky-400 focus:outline-none"
        />
        <button
          type="button"
          disabled={saving}
          onClick={handleSave}
          className="tactile-btn inline-flex items-center gap-2 rounded-2xl bg-emerald-500 px-6 py-3 text-sm font-bold text-white hover:bg-emerald-600 disabled:opacity-60"
        >
          <Save className="h-4 w-4" />
          {saving ? 'Menyimpan...' : 'Simpan ke Galeri'}
        </button>
      </div>

      {saveMessage && (
        <div className="rounded-2xl bg-emerald-50 border border-emerald-200 px-4 py-3 text-sm font-bold text-emerald-900">
          {saveMessage}
        </div>
      )}

      {/* Galeri Karya Anak */}
      <div className="space-y-3">
        <h3 className="font-display text-xl font-bold text-slate-900">Galeri Karya Anak ({gallery.length})</h3>
        {gallery.length === 0 ? (
          <div className="rounded-3xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">
            Belum ada lukisan tersimpan. Ayo gambar sesuatu lalu klik Simpan ke Galeri!
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            {gallery.map((g) => (
              <div key={g.id} className="overflow-hidden rounded-3xl border border-slate-200 bg-white">
                <img
                  src={g.image_url}
                  alt={g.title}
                  referrerPolicy="no-referrer"
                  className="h-44 w-full object-contain bg-slate-50"
                />
                <div className="flex items-center justify-between p-4">
                  <div>
                    <div className="font-display text-base font-bold text-slate-900">{g.title}</div>
                    <div className="text-xs text-slate-500">
                      {new Date(g.created_at).toLocaleDateString('id-ID')}
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={async () => {
                      try {
                        await api.deleteDrawing(g.id, childId);
                        await loadGallery();
                      } catch (err) {
                        setSaveMessage(err instanceof Error ? err.message : 'Gagal menghapus gambar.');
                      }
                    }}
                    className="rounded-xl bg-rose-50 p-2 text-rose-600 hover:bg-rose-100"
                    aria-label="Hapus lukisan"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};
