import React, {useRef, useState} from 'react';
import {
  FileDown,
  FileText,
  Loader2,
  Mic,
  Square,
  Trash2,
  Upload,
  Volume2,
} from 'lucide-react';
import {exportMarkdownToDocx, exportMarkdownToPdf} from '../utils/docExport';
import {offlineTranslate} from '../utils/offlineTranslate';
import {speakText} from '../utils/speech';
import {isRtlText, stripHindi} from '../utils/storage';
import type {AppSettings, VoiceNoteItem} from '../utils/types';

interface VoiceNotesViewProps {
  notes: VoiceNoteItem[];
  onChangeNotes: (items: VoiceNoteItem[]) => void;
  settings: AppSettings;
}

const TARGET_LANGS = [
  {id: 'en', label: 'English'},
  {id: 'ur', label: 'Urdu'},
  {id: 'roman-ur', label: 'Roman Urdu'},
  {id: 'ps', label: 'Pashto'},
  {id: 'ar', label: 'Arabic'},
];

const MODES: Array<{id: 'translate' | 'summarize' | 'polish'; label: string}> = [
  {id: 'translate', label: 'Translate'},
  {id: 'summarize', label: 'Summarize'},
  {id: 'polish', label: 'Clean Note'},
];

export const VoiceNotesView: React.FC<VoiceNotesViewProps> = ({notes, onChangeNotes, settings}) => {
  const [recording, setRecording] = useState(false);
  const [processing, setProcessing] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [output, setOutput] = useState('');
  const [targetLang, setTargetLang] = useState('en');
  const [mode, setMode] = useState<'translate' | 'summarize' | 'polish'>('translate');
  const [errorMsg, setErrorMsg] = useState('');

  const mediaRecRef = useRef<MediaRecorder | null>(null);
  const chunksRef = useRef<Blob[]>([]);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const processPayload = async (payload: {audioBase64?: string; mimeType?: string; transcript?: string}) => {
    setProcessing(true);
    setErrorMsg('');
    try {
      const resp = await fetch('/api/voice-note/process', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({
          ...payload,
          targetLang,
          mode,
        }),
      });
      if (!resp.ok) {
        throw new Error('Server unavailable');
      }
      const data = (await resp.json()) as {transcript: string; output: string};
      const cleanTr = stripHindi(data.transcript || payload.transcript || '');
      const cleanOut = stripHindi(data.output || '');
      setTranscript(cleanTr);
      setOutput(cleanOut);

      const newItem: VoiceNoteItem = {
        id: `vn_${Date.now()}`,
        title: cleanTr.slice(0, 40) || 'Voice Note',
        createdAt: Date.now(),
        transcript: cleanTr,
        output: cleanOut,
        targetLang,
        mode,
      };
      onChangeNotes([newItem, ...notes]);
    } catch {
      const fallbackText = stripHindi(payload.transcript || transcript).trim();
      if (fallbackText) {
        const offlineOut = offlineTranslate(fallbackText, targetLang);
        setOutput(offlineOut);
        onChangeNotes([
          {
            id: `vn_${Date.now()}`,
            title: fallbackText.slice(0, 40),
            createdAt: Date.now(),
            transcript: fallbackText,
            output: offlineOut,
            targetLang,
            mode,
          },
          ...notes,
        ]);
      } else {
        setErrorMsg('Offline mode: type or paste your note above to translate with the offline phrasebook.');
      }
    } finally {
      setProcessing(false);
    }
  };

  const toggleRecord = async () => {
    if (recording) {
      mediaRecRef.current?.stop();
      setRecording(false);
      return;
    }
    setErrorMsg('');
    try {
      const stream = await navigator.mediaDevices.getUserMedia({audio: true});
      const mr = new MediaRecorder(stream);
      chunksRef.current = [];
      mr.ondataavailable = (ev) => {
        if (ev.data.size > 0) chunksRef.current.push(ev.data);
      };
      mr.onstop = () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(chunksRef.current, {type: mr.mimeType || 'audio/webm'});
        const reader = new FileReader();
        reader.onload = () => {
          processPayload({
            audioBase64: String(reader.result),
            mimeType: blob.type || 'audio/webm',
          });
        };
        reader.readAsDataURL(blob);
      };
      mediaRecRef.current = mr;
      mr.start();
      setRecording(true);
    } catch {
      setErrorMsg('Microphone permission is required to record voice notes.');
    }
  };

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      processPayload({audioBase64: String(reader.result), mimeType: file.type || 'audio/mp3'});
    };
    reader.readAsDataURL(file);
  };

  return (
    <div className="h-full overflow-y-auto px-4 sm:px-6 lg:px-10 py-6">
      <div className="max-w-4xl mx-auto space-y-6">
        <div>
          <h1 className="text-2xl font-bold tracking-tight" style={{color: 'var(--th-text)'}}>
            Voice Notes & Translator
          </h1>
          <p className="text-sm mt-1" style={{color: 'var(--th-muted)'}}>
            Record audio or upload recordings to transcribe, translate, or summarize into English, Urdu, Roman Urdu, Pashto, or Arabic.
          </p>
        </div>

        {/* Control Bar */}
        <div
          className="rounded-2xl border p-4 sm:p-5 space-y-4"
          style={{backgroundColor: 'var(--th-surface)', borderColor: 'var(--th-border)'}}
        >
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {MODES.map((m) => (
                <button
                  key={m.id}
                  onClick={() => setMode(m.id)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer transition-colors"
                  style={{
                    backgroundColor: mode === m.id ? 'var(--th-accent)' : 'var(--th-surface-strong)',
                    color: mode === m.id ? 'var(--th-on-accent)' : 'var(--th-text)',
                  }}
                >
                  {m.label}
                </button>
              ))}
            </div>

            <select
              value={targetLang}
              onChange={(e) => setTargetLang(e.target.value)}
              className="rounded-lg px-3 py-1.5 text-xs border outline-none cursor-pointer"
              style={{
                backgroundColor: 'var(--th-input-bg)',
                borderColor: 'var(--th-border)',
                color: 'var(--th-text)',
              }}
            >
              {TARGET_LANGS.map((l) => (
                <option key={l.id} value={l.id} style={{color: '#0f172a', backgroundColor: '#ffffff'}}>
                  Target: {l.label}
                </option>
              ))}
            </select>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <button
              onClick={toggleRecord}
              disabled={processing}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold cursor-pointer disabled:opacity-50"
              style={{
                backgroundColor: recording ? '#be123c' : 'var(--th-accent)',
                color: '#ffffff',
              }}
            >
              {recording ? <Square className="w-3.5 h-3.5 fill-current" /> : <Mic className="w-4 h-4" />}
              {recording ? 'Stop Recording' : 'Record Voice Note'}
            </button>

            <input ref={fileRef} type="file" accept="audio/*" onChange={handleUpload} className="hidden" />
            <button
              onClick={() => fileRef.current?.click()}
              disabled={processing || recording}
              className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full text-xs font-medium border cursor-pointer disabled:opacity-50"
              style={{borderColor: 'var(--th-border)', color: 'var(--th-text)', backgroundColor: 'var(--th-surface-strong)'}}
            >
              <Upload className="w-3.5 h-3.5" />
              Upload Audio
            </button>

            {processing && (
              <span className="inline-flex items-center gap-2 text-xs" style={{color: 'var(--th-accent-text)'}}>
                <Loader2 className="w-4 h-4 animate-spin" />
                Processing...
              </span>
            )}
          </div>

          {errorMsg && <p className="text-xs" style={{color: 'var(--th-badge-bad)'}}>{errorMsg}</p>}

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
            <div className="space-y-1.5">
              <label className="text-xs font-medium" style={{color: 'var(--th-muted)'}}>
                Original Transcript
              </label>
              <textarea
                rows={5}
                value={transcript}
                onChange={(e) => setTranscript(stripHindi(e.target.value))}
                placeholder="Record voice or paste text here..."
                className={`w-full rounded-xl p-3 text-sm border outline-none resize-y ${isRtlText(transcript) ? 'rtl-script' : ''}`}
                style={{
                  backgroundColor: 'var(--th-input-bg)',
                  borderColor: 'var(--th-border)',
                  color: 'var(--th-text)',
                }}
              />
              <button
                onClick={() => transcript.trim() && processPayload({transcript})}
                disabled={!transcript.trim() || processing}
                className="px-4 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer disabled:opacity-40"
                style={{borderColor: 'var(--th-border)', color: 'var(--th-text)', backgroundColor: 'var(--th-surface-strong)'}}
              >
                Process Text
              </button>
            </div>

            <div className="space-y-1.5">
              <label className="text-xs font-medium" style={{color: 'var(--th-muted)'}}>
                Result ({TARGET_LANGS.find((l) => l.id === targetLang)?.label})
              </label>
              <textarea
                rows={5}
                value={output}
                onChange={(e) => setOutput(stripHindi(e.target.value))}
                placeholder="Translated or summarized result appears here..."
                className={`w-full rounded-xl p-3 text-sm border outline-none resize-y ${isRtlText(output) ? 'rtl-script' : ''}`}
                style={{
                  backgroundColor: 'var(--th-input-bg)',
                  borderColor: 'var(--th-border)',
                  color: 'var(--th-text)',
                }}
              />
              <div className="flex flex-wrap items-center gap-2">
                <button
                  onClick={() =>
                    output &&
                    speakText(output, {
                      voice: settings.voice,
                      mood: settings.voiceMood,
                      rate: settings.voiceRate,
                      language: isRtlText(output) ? 'ur-PK' : 'en-US',
                    })
                  }
                  disabled={!output}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border cursor-pointer disabled:opacity-40"
                  style={{borderColor: 'var(--th-border)', color: 'var(--th-text)'}}
                >
                  <Volume2 className="w-3.5 h-3.5" />
                  Speak
                </button>
                <button
                  onClick={() => output && exportMarkdownToPdf('Voice Note Export', `${transcript}\n\n---\n\n${output}`)}
                  disabled={!output}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border cursor-pointer disabled:opacity-40"
                  style={{borderColor: 'var(--th-border)', color: 'var(--th-text)'}}
                >
                  <FileDown className="w-3.5 h-3.5" />
                  PDF
                </button>
                <button
                  onClick={() => output && exportMarkdownToDocx('Voice Note Export', `${transcript}\n\n---\n\n${output}`)}
                  disabled={!output}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs border cursor-pointer disabled:opacity-40"
                  style={{borderColor: 'var(--th-border)', color: 'var(--th-text)'}}
                >
                  <FileText className="w-3.5 h-3.5" />
                  Word
                </button>
              </div>
            </div>
          </div>
        </div>

        {/* Saved Voice Note History */}
        {notes.length > 0 && (
          <div className="space-y-3">
            <h2 className="text-sm font-semibold" style={{color: 'var(--th-text)'}}>
              Saved Voice Notes
            </h2>
            <div className="space-y-2.5">
              {notes.map((item) => (
                <div
                  key={item.id}
                  className="rounded-2xl border p-4 space-y-2"
                  style={{backgroundColor: 'var(--th-surface)', borderColor: 'var(--th-border)'}}
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <div className="text-xs font-semibold truncate" style={{color: 'var(--th-text)'}}>
                        {item.title}
                      </div>
                      <div className="text-[11px]" style={{color: 'var(--th-muted)'}}>
                        {item.mode} · {item.targetLang.toUpperCase()} · {new Date(item.createdAt).toLocaleDateString()}
                      </div>
                    </div>
                    <button
                      onClick={() => onChangeNotes(notes.filter((n) => n.id !== item.id))}
                      className="p-1.5 rounded-lg hover:bg-white/10 cursor-pointer"
                      style={{color: 'var(--th-muted)'}}
                      aria-label="Delete voice note"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <p
                    className={`text-xs leading-relaxed ${isRtlText(item.output) ? 'rtl-script' : ''}`}
                    style={{color: 'var(--th-text)'}}
                  >
                    {item.output}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
