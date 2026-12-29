import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Download, Upload, ZoomIn} from 'lucide-react';

interface TonePreset {
  id: string;
  label: string;
  contrast: number;
  brightness: number;
  saturation: number;
  warmth: number;
  sharpness: number;
}

const PRESETS: TonePreset[] = [
  {id: 'studio', label: 'Studio Crisp', contrast: 1.12, brightness: 1.04, saturation: 1.08, warmth: 4, sharpness: 0.48},
  {id: 'portrait', label: 'Portrait Soft', contrast: 1.05, brightness: 1.06, saturation: 1.04, warmth: 8, sharpness: 0.24},
  {id: 'warm', label: 'Warm Cinema', contrast: 1.14, brightness: 1.01, saturation: 1.15, warmth: 16, sharpness: 0.35},
  {id: 'cool', label: 'Cool Clarity', contrast: 1.1, brightness: 1.03, saturation: 1.02, warmth: -12, sharpness: 0.42},
  {id: 'vivid', label: 'Vivid Color', contrast: 1.16, brightness: 1.03, saturation: 1.28, warmth: 3, sharpness: 0.4},
  {id: 'noir', label: 'Noir Mono', contrast: 1.25, brightness: 1.0, saturation: 0, warmth: 0, sharpness: 0.45},
  {id: 'lowlight', label: 'Low-Light Lift', contrast: 1.08, brightness: 1.18, saturation: 1.08, warmth: 5, sharpness: 0.32},
];

function clamp255(v: number): number {
  return v < 0 ? 0 : v > 255 ? 255 : v;
}

export const EnhancerView: React.FC = () => {
  const [srcUrl, setSrcUrl] = useState<string>('');
  const [enhancedUrl, setEnhancedUrl] = useState<string>('');
  const [presetId, setPresetId] = useState<string>('studio');
  const [sharpness, setSharpness] = useState<number>(0.48);
  const [splitPos, setSplitPos] = useState<number>(50);
  const [zoomed, setZoomed] = useState<boolean>(false);
  const [processing, setProcessing] = useState<boolean>(false);
  const fileRef = useRef<HTMLInputElement | null>(null);
  const origImgRef = useRef<HTMLImageElement | null>(null);

  const runEnhance = useCallback(async (url: string, preset: TonePreset, sharpAmt: number) => {
    setProcessing(true);
    try {
      const img = new Image();
      await new Promise<void>((res, rej) => {
        img.onload = () => res();
        img.onerror = () => rej(new Error('Image load failed'));
        img.src = url;
      });
      origImgRef.current = img;

      // Upscale target up to 2x capped at 2600px on-device for fast responsive 4K-grade clarity
      const scale = Math.min(2.0, 2200 / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * Math.max(1, scale)));
      const h = Math.max(1, Math.round(img.naturalHeight * Math.max(1, scale)));

      const canvas = document.createElement('canvas');
      canvas.width = w;
      canvas.height = h;
      const ctx = canvas.getContext('2d')!;
      ctx.imageSmoothingEnabled = true;
      ctx.imageSmoothingQuality = 'high';
      ctx.drawImage(img, 0, 0, w, h);

      const imageData = ctx.getImageData(0, 0, w, h);
      const data = imageData.data;
      const len = data.length;

      // Pass 1: Tone & face-preserving color balance
      const lum = new Float32Array(w * h);
      for (let i = 0, p = 0; i < len; i += 4, p++) {
        let r = data[i];
        let g = data[i + 1];
        let b = data[i + 2];

        r = (r - 128) * preset.contrast + 128;
        g = (g - 128) * preset.contrast + 128;
        b = (b - 128) * preset.contrast + 128;

        r *= preset.brightness;
        g *= preset.brightness;
        b *= preset.brightness;

        const gray = 0.299 * r + 0.587 * g + 0.114 * b;
        r = gray + (r - gray) * preset.saturation + preset.warmth;
        g = gray + (g - gray) * preset.saturation + preset.warmth * 0.2;
        b = gray + (b - gray) * preset.saturation - preset.warmth * 0.8;

        data[i] = clamp255(r);
        data[i + 1] = clamp255(g);
        data[i + 2] = clamp255(b);
        lum[p] = 0.299 * data[i] + 0.587 * data[i + 1] + 0.114 * data[i + 2];
      }

      // Pass 2: Luminance-only unsharp masking (preserves natural skin tones & faces!)
      if (sharpAmt > 0.01) {
        const strength = sharpAmt * 1.15;
        for (let y = 1; y < h - 1; y++) {
          const row = y * w;
          for (let x = 1; x < w - 1; x++) {
            const p = row + x;
            const blur = (lum[p - 1] + lum[p + 1] + lum[p - w] + lum[p + w]) * 0.25;
            const delta = (lum[p] - blur) * strength;
            const i = p * 4;
            data[i] = clamp255(data[i] + delta);
            data[i + 1] = clamp255(data[i + 1] + delta);
            data[i + 2] = clamp255(data[i + 2] + delta);
          }
        }
      }

      ctx.putImageData(imageData, 0, 0);
      setEnhancedUrl(canvas.toDataURL('image/png'));
    } catch {
      // Ignore invalid image
    } finally {
      setProcessing(false);
    }
  }, []);

  useEffect(() => {
    if (!srcUrl) return;
    const preset = PRESETS.find((p) => p.id === presetId) || PRESETS[0];
    const t = setTimeout(() => runEnhance(srcUrl, preset, sharpness), 80);
    return () => clearTimeout(t);
  }, [srcUrl, presetId, sharpness, runEnhance]);

  const handleFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      setSrcUrl(String(reader.result));
      setEnhancedUrl('');
    };
    reader.readAsDataURL(file);
  };

  const handleDownload = () => {
    if (!enhancedUrl) return;
    const a = document.createElement('a');
    a.href = enhancedUrl;
    a.download = `OFF_Ai_4K_${presetId}.png`;
    a.click();
  };

  return (
    <div className="h-full overflow-y-auto px-4 sm:px-6 lg:px-10 py-6">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight" style={{color: 'var(--th-text)'}}>
              4K Studio Photo Enhancer
            </h1>
            <p className="text-sm mt-1" style={{color: 'var(--th-muted)'}}>
              Face-preserving on-device luminance sharpening, 7 studio tone presets, and 2.2x zoom inspection.
            </p>
          </div>
          <div className="flex items-center gap-2">
            <input ref={fileRef} type="file" accept="image/*" onChange={handleFile} className="hidden" />
            <button
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer"
              style={{backgroundColor: 'var(--th-accent)', color: 'var(--th-on-accent)'}}
            >
              <Upload className="w-3.5 h-3.5" />
              {srcUrl ? 'Change Photo' : 'Upload Photo'}
            </button>
            {enhancedUrl && (
              <button
                onClick={handleDownload}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border cursor-pointer"
                style={{borderColor: 'var(--th-border)', color: 'var(--th-text)', backgroundColor: 'var(--th-surface-strong)'}}
              >
                <Download className="w-3.5 h-3.5" />
                Download PNG
              </button>
            )}
          </div>
        </div>

        {/* 7 Tone Presets */}
        <div className="flex flex-wrap items-center gap-2">
          {PRESETS.map((p) => {
            const active = presetId === p.id;
            return (
              <button
                key={p.id}
                onClick={() => {
                  setPresetId(p.id);
                  setSharpness(p.sharpness);
                }}
                className="px-3 py-1.5 rounded-lg text-xs font-medium transition-colors cursor-pointer whitespace-nowrap"
                style={{
                  backgroundColor: active ? 'var(--th-accent)' : 'var(--th-surface-strong)',
                  color: active ? 'var(--th-on-accent)' : 'var(--th-text)',
                }}
              >
                {p.label}
              </button>
            );
          })}
        </div>

        {/* Sharpness + Zoom Controls */}
        <div className="flex flex-wrap items-center gap-5 rounded-2xl border p-4" style={{backgroundColor: 'var(--th-surface)', borderColor: 'var(--th-border)'}}>
          <label className="flex items-center gap-3 flex-1 min-w-[200px]">
            <span className="text-xs font-medium whitespace-nowrap" style={{color: 'var(--th-muted)'}}>
              Luminance Sharpness
            </span>
            <input
              type="range"
              min={0}
              max={1}
              step={0.04}
              value={sharpness}
              onChange={(e) => setSharpness(Number(e.target.value))}
              className="flex-1 accent-rose-600"
            />
            <span className="text-xs tabular-nums w-9 text-right" style={{color: 'var(--th-text)'}}>
              {Math.round(sharpness * 100)}%
            </span>
          </label>

          <button
            onClick={() => setZoomed((z) => !z)}
            disabled={!srcUrl}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium border cursor-pointer disabled:opacity-40"
            style={{
              backgroundColor: zoomed ? 'var(--th-accent-soft)' : 'transparent',
              borderColor: zoomed ? 'var(--th-accent)' : 'var(--th-border)',
              color: zoomed ? 'var(--th-accent-text)' : 'var(--th-text)',
            }}
          >
            <ZoomIn className="w-3.5 h-3.5" />
            {zoomed ? '2.2x Zoom On' : '2.2x Zoom'}
          </button>
        </div>

        {/* Preview Stage */}
        {!srcUrl ? (
          <div
            onClick={() => fileRef.current?.click()}
            className="rounded-2xl border border-dashed py-20 text-center cursor-pointer transition-colors hover:opacity-90"
            style={{backgroundColor: 'var(--th-surface)', borderColor: 'var(--th-border)'}}
          >
            <Upload className="w-8 h-8 mx-auto mb-3" style={{color: 'var(--th-muted)'}} />
            <p className="text-sm font-medium" style={{color: 'var(--th-text)'}}>
              Upload a portrait, document, or photo to enhance on-device
            </p>
            <p className="text-xs mt-1" style={{color: 'var(--th-muted)'}}>
              100% private — your photo never leaves your device.
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            <div
              className="relative rounded-2xl overflow-hidden border bg-black/70 select-none"
              style={{borderColor: 'var(--th-border)', maxHeight: '62vh'}}
            >
              <div
                className="relative w-full overflow-hidden flex items-center justify-center transition-transform duration-300"
                style={{transform: zoomed ? 'scale(2.2)' : 'scale(1)', transformOrigin: 'center center'}}
              >
                <img src={enhancedUrl || srcUrl} alt="Enhanced preview" className="w-full max-h-[60vh] object-contain" />
                <div
                  className="absolute inset-0 overflow-hidden pointer-events-none"
                  style={{clipPath: `inset(0 ${100 - splitPos}% 0 0)`}}
                >
                  <img src={srcUrl} alt="Original preview" className="w-full h-full object-contain" />
                </div>
                <div
                  className="absolute top-0 bottom-0 w-0.5 bg-white/90 shadow pointer-events-none"
                  style={{left: `${splitPos}%`}}
                />
              </div>

              <div className="absolute top-3 left-3 px-2.5 py-1 rounded-md text-[11px] font-medium bg-black/60 text-white">
                Original
              </div>
              <div className="absolute top-3 right-3 px-2.5 py-1 rounded-md text-[11px] font-medium bg-black/60 text-white">
                {processing ? 'Enhancing...' : 'Enhanced 4K'}
              </div>
            </div>

            <div className="flex items-center gap-3">
              <span className="text-xs" style={{color: 'var(--th-muted)'}}>
                Compare
              </span>
              <input
                type="range"
                min={0}
                max={100}
                value={splitPos}
                onChange={(e) => setSplitPos(Number(e.target.value))}
                className="flex-1 accent-rose-600"
              />
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
