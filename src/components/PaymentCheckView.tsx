import React, {useRef, useState} from 'react';
import {AlertTriangle, CheckCircle2, Loader2, ShieldAlert, ShieldCheck, Upload} from 'lucide-react';

interface LayerResult {
  layer: string;
  status: 'pass' | 'warn' | 'flag';
  detail: string;
}

interface AiVisionReport {
  provider?: string;
  amount?: string;
  tid?: string;
  dateText?: string;
  aiVerdict?: 'likely-authentic' | 'suspicious' | 'likely-fake' | 'unclear';
  riskAdjustment?: number;
  findings?: string[];
  recommendation?: string;
}

const EDITOR_SIGNATURES = [
  'photoshop',
  'canva',
  'gimp',
  'picsart',
  'snapseed',
  'pixellab',
  'lightroom',
  'coreldraw',
  'affinity',
  'paint.net',
  'faked',
  'generator',
];

export const PaymentCheckView: React.FC = () => {
  const [imageUrl, setImageUrl] = useState('');
  const [elaUrl, setElaUrl] = useState('');
  const [showEla, setShowEla] = useState(false);
  const [scanning, setScanning] = useState(false);
  const [layers, setLayers] = useState<LayerResult[]>([]);
  const [riskScore, setRiskScore] = useState<number | null>(null);
  const [aiReport, setAiReport] = useState<AiVisionReport | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const runAnalysis = async (file: File, dataUrl: string) => {
    setScanning(true);
    setLayers([]);
    setAiReport(null);
    setRiskScore(null);

    const results: LayerResult[] = [];
    let risk = 0;

    // Layer 1: Binary metadata / editing software signature scan
    try {
      const buf = await file.arrayBuffer();
      const head = new TextDecoder('latin1').decode(buf.slice(0, 65536)).toLowerCase();
      const hits = EDITOR_SIGNATURES.filter((sig) => head.includes(sig));
      if (hits.length > 0) {
        risk += 38;
        results.push({
          layer: '1. Binary Metadata Scan',
          status: 'flag',
          detail: `Detected editing software signature(s): ${hits.join(', ')}.`,
        });
      } else {
        results.push({
          layer: '1. Binary Metadata Scan',
          status: 'pass',
          detail: 'No common editing app signatures found in file header.',
        });
      }
    } catch {
      results.push({
        layer: '1. Binary Metadata Scan',
        status: 'warn',
        detail: 'Could not read binary metadata header.',
      });
    }

    // Layer 2: Error Level Analysis (ELA) Heatmap
    let elaVariance = 0;
    try {
      const img = new Image();
      await new Promise<void>((res, rej) => {
        img.onload = () => res();
        img.onerror = () => rej();
        img.src = dataUrl;
      });
      const maxDim = 900;
      const ratio = Math.min(1, maxDim / Math.max(img.naturalWidth, img.naturalHeight));
      const w = Math.max(1, Math.round(img.naturalWidth * ratio));
      const h = Math.max(1, Math.round(img.naturalHeight * ratio));

      const c1 = document.createElement('canvas');
      c1.width = w;
      c1.height = h;
      const ctx1 = c1.getContext('2d')!;
      ctx1.drawImage(img, 0, 0, w, h);
      const origData = ctx1.getImageData(0, 0, w, h);

      const recompressedUrl = c1.toDataURL('image/jpeg', 0.82);
      const rImg = new Image();
      await new Promise<void>((res, rej) => {
        rImg.onload = () => res();
        rImg.onerror = () => rej();
        rImg.src = recompressedUrl;
      });
      const c2 = document.createElement('canvas');
      c2.width = w;
      c2.height = h;
      const ctx2 = c2.getContext('2d')!;
      ctx2.drawImage(rImg, 0, 0, w, h);
      const recData = ctx2.getImageData(0, 0, w, h);

      const out = ctx2.createImageData(w, h);
      let sum = 0;
      let sumSq = 0;
      const count = w * h;
      for (let i = 0; i < origData.data.length; i += 4) {
        const dr = Math.abs(origData.data[i] - recData.data[i]);
        const dg = Math.abs(origData.data[i + 1] - recData.data[i + 1]);
        const db = Math.abs(origData.data[i + 2] - recData.data[i + 2]);
        const diff = (dr + dg + db) / 3;
        sum += diff;
        sumSq += diff * diff;
        const boost = Math.min(255, diff * 14);
        out.data[i] = boost;
        out.data[i + 1] = Math.max(0, boost - 90) * 1.4;
        out.data[i + 2] = Math.max(0, 120 - boost);
        out.data[i + 3] = 255;
      }
      ctx2.putImageData(out, 0, 0);
      setElaUrl(c2.toDataURL('image/png'));

      const mean = sum / count;
      elaVariance = Math.sqrt(Math.max(0, sumSq / count - mean * mean));

      if (elaVariance > 7.5) {
        risk += 24;
        results.push({
          layer: '2. ELA Compression Heatmap',
          status: 'flag',
          detail: `Uneven compression variance (${elaVariance.toFixed(1)}) — inspect digits and amounts on the heatmap.`,
        });
      } else if (elaVariance > 4.2) {
        risk += 10;
        results.push({
          layer: '2. ELA Compression Heatmap',
          status: 'warn',
          detail: `Moderate compression delta (${elaVariance.toFixed(1)}). Common after messaging-app resaves.`,
        });
      } else {
        results.push({
          layer: '2. ELA Compression Heatmap',
          status: 'pass',
          detail: `Consistent compression surface (${elaVariance.toFixed(1)}).`,
        });
      }

      // Layer 3: Resolution & Aspect Ratio Check
      const aspect = img.naturalHeight / Math.max(1, img.naturalWidth);
      if (aspect < 0.7 || aspect > 2.8) {
        risk += 12;
        results.push({
          layer: '3. Aspect Ratio & Framing',
          status: 'warn',
          detail: `Unusual crop ratio (${img.naturalWidth}×${img.naturalHeight}). Fake receipts are often cropped to hide status bars.`,
        });
      } else {
        results.push({
          layer: '3. Aspect Ratio & Framing',
          status: 'pass',
          detail: `Standard mobile receipt dimensions (${img.naturalWidth}×${img.naturalHeight}).`,
        });
      }

      // Layer 4: File Format Check
      if (/image\/png/i.test(file.type) && file.size > 40_000) {
        results.push({
          layer: '4. Format Integrity',
          status: 'pass',
          detail: `Lossless PNG (${Math.round(file.size / 1024)} KB). Ideal for ELA inspection.`,
        });
      } else if (file.size < 18_000) {
        risk += 14;
        results.push({
          layer: '4. Format Integrity',
          status: 'warn',
          detail: `Very small file size (${Math.round(file.size / 1024)} KB) — heavy compression can mask edits.`,
        });
      } else {
        results.push({
          layer: '4. Format Integrity',
          status: 'pass',
          detail: `Standard image payload (${Math.round(file.size / 1024)} KB, ${file.type || 'image'}).`,
        });
      }
    } catch {
      results.push({
        layer: '2. ELA Compression Heatmap',
        status: 'warn',
        detail: 'Unable to compute ELA map on this image format.',
      });
    }

    // Layer 5: AI Vision Forensic Check (/api/verify-payment)
    let visionData: AiVisionReport | null = null;
    try {
      const resp = await fetch('/api/verify-payment', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({imageData: dataUrl, mimeType: file.type || 'image/jpeg'}),
      });
      if (resp.ok) {
        visionData = (await resp.json()) as AiVisionReport;
        setAiReport(visionData);
        if (visionData.aiVerdict === 'likely-fake') risk += 42;
        else if (visionData.aiVerdict === 'suspicious') risk += 22;
        results.push({
          layer: '5. AI Visual Forensics',
          status:
            visionData.aiVerdict === 'likely-fake'
              ? 'flag'
              : visionData.aiVerdict === 'suspicious'
                ? 'warn'
                : 'pass',
          detail: `Detected provider: ${visionData.provider || 'Unknown'} · Verdict: ${visionData.aiVerdict || 'unclear'}.`,
        });
      } else {
        results.push({
          layer: '5. AI Visual Forensics',
          status: 'warn',
          detail: 'Offline or AI scan unavailable — on-device layers completed.',
        });
      }
    } catch {
      results.push({
        layer: '5. AI Visual Forensics',
        status: 'warn',
        detail: 'Offline — showing on-device forensic layers only.',
      });
    }

    // Layer 6: Final Cross-Check Policy
    const finalRisk = Math.max(0, Math.min(100, risk));
    setRiskScore(finalRisk);
    results.push({
      layer: '6. Official Balance Confirmation',
      status: finalRisk >= 55 ? 'flag' : finalRisk >= 28 ? 'warn' : 'pass',
      detail: 'Never ship goods solely on a screenshot. Verify TID & credit inside JazzCash / EasyPaisa / Bank App or SMS.',
    });

    setLayers(results);
    setScanning(false);
  };

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const url = String(reader.result);
      setImageUrl(url);
      setShowEla(false);
      runAnalysis(file, url);
    };
    reader.readAsDataURL(file);
  };

  const verdictLabel =
    riskScore === null
      ? ''
      : riskScore >= 55
        ? 'High Fraud Risk'
        : riskScore >= 28
          ? 'Review Carefully'
          : 'Low Visual Risk';

  const verdictColor =
    riskScore === null
      ? 'var(--th-muted)'
      : riskScore >= 55
        ? 'var(--th-badge-bad)'
        : riskScore >= 28
          ? 'var(--th-badge-warn)'
          : 'var(--th-badge-ok)';

  return (
    <div className="h-full overflow-y-auto px-4 sm:px-6 lg:px-10 py-6">
      <div className="max-w-5xl mx-auto space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold tracking-tight" style={{color: 'var(--th-text)'}}>
              6-Layer Payment Receipt Detector
            </h1>
            <p className="text-sm mt-1" style={{color: 'var(--th-muted)'}}>
              Scan JazzCash, EasyPaisa, SadaPay, NayaPay, Raast, or bank transfer screenshots for binary edits and ELA anomalies.
            </p>
          </div>
          <div>
            <input ref={fileRef} type="file" accept="image/*" onChange={handleUpload} className="hidden" />
            <button
              onClick={() => fileRef.current?.click()}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-xs font-semibold cursor-pointer"
              style={{backgroundColor: 'var(--th-accent)', color: 'var(--th-on-accent)'}}
            >
              <Upload className="w-4 h-4" />
              Scan Receipt Screenshot
            </button>
          </div>
        </div>

        {!imageUrl ? (
          <div
            onClick={() => fileRef.current?.click()}
            className="rounded-2xl border border-dashed py-20 text-center cursor-pointer hover:opacity-90"
            style={{backgroundColor: 'var(--th-surface)', borderColor: 'var(--th-border)'}}
          >
            <ShieldCheck className="w-9 h-9 mx-auto mb-3" style={{color: 'var(--th-muted)'}} />
            <p className="text-sm font-medium" style={{color: 'var(--th-text)'}}>
              Upload a payment screenshot to run all 6 checks
            </p>
            <p className="text-xs mt-1" style={{color: 'var(--th-muted)'}}>
              Binary header scan · ELA heatmap · Aspect check · Format check · AI forensics · Risk score
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-start">
            {/* Image + ELA Heatmap Toggle */}
            <div className="rounded-2xl border p-4 space-y-3" style={{backgroundColor: 'var(--th-surface)', borderColor: 'var(--th-border)'}}>
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold" style={{color: 'var(--th-text)'}}>
                  {showEla ? 'ELA Error-Level Heatmap' : 'Uploaded Screenshot'}
                </span>
                {elaUrl && (
                  <button
                    onClick={() => setShowEla((s) => !s)}
                    className="px-3 py-1 rounded-lg text-xs font-medium border cursor-pointer"
                    style={{
                      backgroundColor: showEla ? 'var(--th-accent)' : 'var(--th-surface-strong)',
                      borderColor: 'var(--th-border)',
                      color: showEla ? 'var(--th-on-accent)' : 'var(--th-text)',
                    }}
                  >
                    {showEla ? 'Show Original' : 'View ELA Heatmap'}
                  </button>
                )}
              </div>
              <div className="rounded-xl overflow-hidden bg-black/70 border" style={{borderColor: 'var(--th-border)'}}>
                <img src={showEla && elaUrl ? elaUrl : imageUrl} alt="Receipt inspection" className="w-full max-h-[520px] object-contain" />
              </div>
            </div>

            {/* 6-Layer Report */}
            <div className="space-y-4">
              {scanning && (
                <div className="flex items-center gap-2 text-sm" style={{color: 'var(--th-accent-text)'}}>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Running 6-layer verification...
                </div>
              )}

              {riskScore !== null && (
                <div className="rounded-2xl border p-4 flex items-center justify-between gap-4" style={{backgroundColor: 'var(--th-surface)', borderColor: 'var(--th-border)'}}>
                  <div>
                    <div className="text-xs" style={{color: 'var(--th-muted)'}}>
                      Combined Risk Assessment
                    </div>
                    <div className="text-lg font-bold" style={{color: verdictColor}}>
                      {verdictLabel}
                    </div>
                  </div>
                  <div className="text-3xl font-bold tabular-nums" style={{color: verdictColor}}>
                    {riskScore}%
                  </div>
                </div>
              )}

              <div className="space-y-2">
                {layers.map((l) => (
                  <div
                    key={l.layer}
                    className="rounded-xl border p-3 flex items-start gap-2.5"
                    style={{backgroundColor: 'var(--th-surface)', borderColor: 'var(--th-border)'}}
                  >
                    {l.status === 'pass' ? (
                      <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" style={{color: 'var(--th-badge-ok)'}} />
                    ) : l.status === 'warn' ? (
                      <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" style={{color: 'var(--th-badge-warn)'}} />
                    ) : (
                      <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" style={{color: 'var(--th-badge-bad)'}} />
                    )}
                    <div className="min-w-0">
                      <div className="text-xs font-semibold" style={{color: 'var(--th-text)'}}>
                        {l.layer}
                      </div>
                      <p className="text-xs mt-0.5" style={{color: 'var(--th-muted)'}}>
                        {l.detail}
                      </p>
                    </div>
                  </div>
                ))}
              </div>

              {aiReport?.findings && aiReport.findings.length > 0 && (
                <div className="rounded-2xl border p-4 space-y-2" style={{backgroundColor: 'var(--th-surface)', borderColor: 'var(--th-border)'}}>
                  <div className="text-xs font-semibold" style={{color: 'var(--th-text)'}}>
                    Detailed Visual Findings
                  </div>
                  {(aiReport.amount || aiReport.tid || aiReport.dateText) && (
                    <div className="text-xs" style={{color: 'var(--th-muted)'}}>
                      {[aiReport.amount, aiReport.tid && `TID: ${aiReport.tid}`, aiReport.dateText].filter(Boolean).join(' · ')}
                    </div>
                  )}
                  <ul className="space-y-1 text-xs" style={{color: 'var(--th-text)'}}>
                    {aiReport.findings.map((f, idx) => (
                      <li key={idx}>• {f}</li>
                    ))}
                  </ul>
                  {aiReport.recommendation && (
                    <p className="text-xs pt-1" style={{color: 'var(--th-accent-text)'}}>
                      {aiReport.recommendation}
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
