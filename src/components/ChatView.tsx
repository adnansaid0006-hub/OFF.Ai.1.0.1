import React, {useEffect, useRef, useState} from 'react';
import {
  ArrowUp,
  AudioLines,
  Camera,
  Check,
  Copy,
  ExternalLink,
  FileDown,
  FileText,
  ImagePlus,
  Loader2,
  Mic,
  MicOff,
  Square,
  Volume2,
  X,
} from 'lucide-react';
import {exportMarkdownToDocx, exportMarkdownToPdf} from '../utils/docExport';
import {speakText, stopSpeaking} from '../utils/speech';
import {isRtlText, stripHindi} from '../utils/storage';
import type {AppSettings, AttachmentImage, ChatMessage} from '../utils/types';
import {CvBuilderCard} from './CvBuilderCard';

interface ChatViewProps {
  messages: ChatMessage[];
  loading: boolean;
  settings: AppSettings;
  onSend: (text: string, images: AttachmentImage[]) => void;
  onOpenLiveVoice: () => void;
  onOpenCamera: () => void;
  pendingCameraImage: AttachmentImage | null;
  onClearPendingCameraImage: () => void;
}

const STARTER_PROMPTS = [
  {title: 'Roman Urdu Chat', prompt: 'Assalam o Alaikum, aaj Pakistan ke bare mein kuch dilchasp batao'},
  {title: 'Build My CV', prompt: 'Create my CV / resume with editable template'},
  {title: 'Word (.docx) File', prompt: 'Make a Word docx file guide on Cyber Security basics'},
  {title: 'PDF Study Guide', prompt: 'Create a PDF summary of Object Oriented Programming'},
];

function renderSafeMarkdown(text: string): React.ReactNode {
  const safe = stripHindi(text);
  const blocks = safe.split(/(```[\s\S]*?```)/g);
  return blocks.map((block, bIdx) => {
    if (block.startsWith('```') && block.endsWith('```')) {
      const inner = block.slice(3, -3).replace(/^[a-zA-Z0-9_-]+\n/, '');
      return (
        <pre
          key={bIdx}
          className="my-2.5 p-3 rounded-xl overflow-x-auto text-xs border"
          style={{
            backgroundColor: 'rgba(0,0,0,0.28)',
            borderColor: 'var(--th-border)',
            fontFamily: '"JetBrains Mono", ui-monospace, monospace',
            direction: 'ltr',
            textAlign: 'left',
          }}
        >
          <code>{inner}</code>
        </pre>
      );
    }

    const lines = block.split('\n');
    return (
      <div key={bIdx} className="space-y-1.5">
        {lines.map((line, lIdx) => {
          const trimmed = line.trim();
          if (!trimmed) return <div key={lIdx} className="h-1" />;

          const isH = /^#{1,3}\s+/.test(trimmed);
          const clean = isH ? trimmed.replace(/^#{1,3}\s+/, '') : line;
          const parts = clean.split(/(\*\*[^*]+\*\*|`[^`]+`)/g);
          const rendered = parts.map((p, pIdx) => {
            if (p.startsWith('**') && p.endsWith('**')) {
              return (
                <strong key={pIdx} className="font-semibold">
                  {p.slice(2, -2)}
                </strong>
              );
            }
            if (p.startsWith('`') && p.endsWith('`')) {
              return (
                <code
                  key={pIdx}
                  className="px-1.5 py-0.5 rounded text-[0.9em]"
                  style={{
                    backgroundColor: 'var(--th-surface-strong)',
                    fontFamily: '"JetBrains Mono", ui-monospace, monospace',
                  }}
                >
                  {p.slice(1, -1)}
                </code>
              );
            }
            return <React.Fragment key={pIdx}>{p}</React.Fragment>;
          });

          if (isH) {
            return (
              <h4 key={lIdx} className="font-semibold text-[15px] pt-1">
                {rendered}
              </h4>
            );
          }
          if (/^[-*•]\s+/.test(trimmed)) {
            return (
              <div key={lIdx} className="flex gap-2 pl-1">
                <span aria-hidden="true" style={{color: 'var(--th-accent-text)'}}>
                  •
                </span>
                <span className="flex-1">{rendered}</span>
              </div>
            );
          }
          return <p key={lIdx}>{rendered}</p>;
        })}
      </div>
    );
  });
}

async function compressImageFile(file: File): Promise<AttachmentImage> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Failed to read image'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Invalid image'));
      img.onload = () => {
        const maxDim = 1400;
        let {width, height} = img;
        if (width > maxDim || height > maxDim) {
          const ratio = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * ratio);
          height = Math.round(height * ratio);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d')!;
        ctx.drawImage(img, 0, 0, width, height);
        const dataUrl = canvas.toDataURL('image/jpeg', 0.84);
        resolve({
          id: `img_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
          name: file.name || 'photo.jpg',
          mimeType: 'image/jpeg',
          dataUrl,
        });
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}

export const ChatView: React.FC<ChatViewProps> = ({
  messages,
  loading,
  settings,
  onSend,
  onOpenLiveVoice,
  onOpenCamera,
  pendingCameraImage,
  onClearPendingCameraImage,
}) => {
  const [input, setInput] = useState('');
  const [attachments, setAttachments] = useState<AttachmentImage[]>([]);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [speakingId, setSpeakingId] = useState<string | null>(null);
  const [dictating, setDictating] = useState(false);

  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const bottomRef = useRef<HTMLDivElement | null>(null);
  const recRef = useRef<{stop: () => void; abort: () => void} | null>(null);

  useEffect(() => {
    if (pendingCameraImage) {
      setAttachments((prev) => [...prev.slice(0, 19), pendingCameraImage]);
      onClearPendingCameraImage();
    }
  }, [pendingCameraImage, onClearPendingCameraImage]);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({behavior: 'smooth'});
  }, [messages, loading]);

  const handleFiles = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    e.target.value = '';
    if (!files.length) return;
    const room = Math.max(0, 20 - attachments.length);
    const chosen = files.slice(0, room);
    const compressed = await Promise.all(chosen.map((f) => compressImageFile(f).catch(() => null)));
    const valid = compressed.filter((x): x is AttachmentImage => x !== null);
    if (valid.length) setAttachments((prev) => [...prev, ...valid].slice(0, 20));
  };

  const handleSubmit = (e?: React.FormEvent) => {
    e?.preventDefault();
    const text = stripHindi(input).trim();
    if ((!text && attachments.length === 0) || loading) return;
    onSend(text, attachments);
    setInput('');
    setAttachments([]);
  };

  const handleCopy = async (id: string, text: string) => {
    try {
      await navigator.clipboard.writeText(stripHindi(text));
      setCopiedId(id);
      setTimeout(() => setCopiedId((prev) => (prev === id ? null : prev)), 1500);
    } catch {}
  };

  const handleSpeak = async (msg: ChatMessage) => {
    if (speakingId === msg.id) {
      stopSpeaking();
      setSpeakingId(null);
      return;
    }
    setSpeakingId(msg.id);
    const speakBody = msg.speechText || msg.text;
    const lang = /[\u0600-\u06FF]/.test(speakBody) ? 'ur-PK' : 'en-US';
    await speakText(speakBody, {
      voice: settings.voice,
      mood: settings.voiceMood,
      rate: settings.voiceRate,
      language: lang,
      onEnd: () => setSpeakingId((prev) => (prev === msg.id ? null : prev)),
    });
  };

  const toggleDictation = () => {
    if (dictating) {
      recRef.current?.stop();
      setDictating(false);
      return;
    }
    const SpeechRec =
      (window as unknown as {SpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: ((e: {results: ArrayLike<{0: {transcript: string}}>}) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
        abort: () => void;
      }}).SpeechRecognition ||
      (window as unknown as {webkitSpeechRecognition?: new () => {
        lang: string;
        continuous: boolean;
        interimResults: boolean;
        onresult: ((e: {results: ArrayLike<{0: {transcript: string}}>}) => void) | null;
        onerror: (() => void) | null;
        onend: (() => void) | null;
        start: () => void;
        stop: () => void;
        abort: () => void;
      }}).webkitSpeechRecognition;
    if (!SpeechRec) return;

    const rec = new SpeechRec();
    rec.lang = settings.liveLanguage === 'ur' ? 'ur-PK' : settings.liveLanguage === 'ps' ? 'ps-AF' : 'en-US';
    rec.continuous = false;
    rec.interimResults = true;
    const base = input ? `${input} ` : '';
    rec.onresult = (ev) => {
      let heard = '';
      for (let i = 0; i < ev.results.length; i++) {
        heard += ev.results[i][0]?.transcript || '';
      }
      setInput(stripHindi(`${base}${heard}`));
    };
    rec.onerror = () => setDictating(false);
    rec.onend = () => setDictating(false);
    recRef.current = rec;
    setDictating(true);
    try {
      rec.start();
    } catch {
      setDictating(false);
    }
  };

  return (
    <div className="flex flex-col h-full min-h-0">
      {/* Message Scroll Area */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 lg:px-10 py-5">
        <div className="max-w-3xl mx-auto space-y-6">
          {messages.length === 0 ? (
            <div className="py-10 sm:py-16 text-center space-y-6">
              <div className="mx-auto w-14 h-14 rounded-2xl overflow-hidden shadow-lg">
                <img src="./icon.svg" alt="OFF.Ai" className="w-full h-full object-cover" />
              </div>
              <div className="space-y-2 max-w-md mx-auto">
                <h1 className="text-2xl sm:text-3xl font-bold tracking-tight" style={{color: 'var(--th-text)', textWrap: 'balance'}}>
                  How can I help you today?
                </h1>
                <p className="text-sm" style={{color: 'var(--th-muted)'}}>
                  Ask in English, Roman Urdu, Urdu, or Pashto. Export Word/PDF files, build CVs, enhance photos, or verify payment receipts.
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-w-xl mx-auto text-left">
                {STARTER_PROMPTS.map((item) => (
                  <button
                    key={item.title}
                    onClick={() => onSend(item.prompt, [])}
                    className="p-3.5 rounded-2xl border transition-colors hover:opacity-95 cursor-pointer"
                    style={{
                      backgroundColor: 'var(--th-surface)',
                      borderColor: 'var(--th-border)',
                    }}
                  >
                    <div className="text-xs font-semibold" style={{color: 'var(--th-text)'}}>
                      {item.title}
                    </div>
                    <div className="text-[11px] mt-0.5 line-clamp-1" style={{color: 'var(--th-muted)'}}>
                      {item.prompt}
                    </div>
                  </button>
                ))}
              </div>
            </div>
          ) : (
            messages.map((msg) => {
              const isUser = msg.role === 'user';
              const rtl = isRtlText(msg.text);

              if (isUser) {
                return (
                  <div key={msg.id} className="flex flex-col items-end gap-2">
                    {msg.images && msg.images.length > 0 && (
                      <div className="flex flex-wrap justify-end gap-2 max-w-[82%]">
                        {msg.images.map((img) =>
                          img.dataUrl ? (
                            <img
                              key={img.id}
                              src={img.dataUrl}
                              alt={img.name}
                              className="w-20 h-20 sm:w-24 sm:h-24 object-cover rounded-xl border"
                              style={{borderColor: 'var(--th-border)'}}
                            />
                          ) : (
                            <div
                              key={img.id}
                              className="px-3 py-1.5 rounded-lg text-[11px] border"
                              style={{borderColor: 'var(--th-border)', color: 'var(--th-muted)'}}
                            >
                              {img.name}
                            </div>
                          ),
                        )}
                      </div>
                    )}
                    {msg.text && (
                      /* Strictly NO box, background, border, or shadow */
                      <div className={`user-msg-plain text-[15px] ${rtl ? 'rtl-script' : ''}`}>
                        {msg.text}
                      </div>
                    )}
                  </div>
                );
              }

              return (
                <article key={msg.id} className="space-y-2.5">
                  <div
                    className={`text-[15px] leading-relaxed ${rtl ? 'rtl-script' : ''}`}
                    style={{color: 'var(--th-text)'}}
                  >
                    {renderSafeMarkdown(msg.text)}
                  </div>

                  {/* Auto-exported Word / PDF card */}
                  {msg.doc && (
                    <div
                      className="inline-flex flex-wrap items-center gap-3 p-3 rounded-2xl border max-w-md"
                      style={{
                        backgroundColor: 'var(--th-surface)',
                        borderColor: 'var(--th-border)',
                      }}
                    >
                      <FileText className="w-5 h-5 shrink-0" style={{color: 'var(--th-accent-text)'}} />
                      <div className="min-w-0 flex-1">
                        <div className="text-xs font-semibold truncate" style={{color: 'var(--th-text)'}}>
                          {msg.doc.filename}
                        </div>
                        <div className="text-[11px]" style={{color: 'var(--th-muted)'}}>
                          Ready to download
                        </div>
                      </div>
                      <button
                        onClick={() => {
                          if (msg.doc!.format === 'docx') {
                            exportMarkdownToDocx(msg.doc!.title, msg.doc!.content, msg.doc!.filename);
                          } else {
                            exportMarkdownToPdf(msg.doc!.title, msg.doc!.content, msg.doc!.filename);
                          }
                        }}
                        className="px-3 py-1.5 rounded-xl text-xs font-semibold cursor-pointer whitespace-nowrap"
                        style={{backgroundColor: 'var(--th-accent)', color: 'var(--th-on-accent)'}}
                      >
                        {msg.doc.format === 'docx' ? 'Download Word' : 'Download PDF'}
                      </button>
                    </div>
                  )}

                  {/* Inline CV Builder */}
                  {msg.cvBuilder && <CvBuilderCard initial={msg.cvBuilder} />}

                  {/* Grounded Search Sources */}
                  {msg.sources && msg.sources.length > 0 && (
                    <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 pt-1">
                      {msg.sources.map((src) => (
                        <a
                          key={src.url}
                          href={src.url}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-xs underline underline-offset-2 hover:opacity-80"
                          style={{color: 'var(--th-accent-text)'}}
                        >
                          <span className="truncate max-w-[200px]">{src.title || src.url}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      ))}
                    </div>
                  )}

                  {/* Under every assistant message: Speak, Copy, Save PDF */}
                  <div className="flex items-center gap-3 pt-0.5 text-xs" style={{color: 'var(--th-muted)'}}>
                    <button
                      onClick={() => handleSpeak(msg)}
                      className="inline-flex items-center gap-1.5 py-1 hover:opacity-100 transition-opacity cursor-pointer"
                      style={{color: speakingId === msg.id ? 'var(--th-accent-text)' : 'var(--th-muted)'}}
                    >
                      {speakingId === msg.id ? (
                        <Square className="w-3.5 h-3.5 fill-current" />
                      ) : (
                        <Volume2 className="w-3.5 h-3.5" />
                      )}
                      <span>{speakingId === msg.id ? 'Stop' : 'Speak'}</span>
                    </button>

                    <button
                      onClick={() => handleCopy(msg.id, msg.text)}
                      className="inline-flex items-center gap-1.5 py-1 hover:opacity-100 transition-opacity cursor-pointer"
                      style={{color: copiedId === msg.id ? 'var(--th-badge-ok)' : 'var(--th-muted)'}}
                    >
                      {copiedId === msg.id ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
                      <span>{copiedId === msg.id ? 'Copied' : 'Copy'}</span>
                    </button>

                    <button
                      onClick={() => exportMarkdownToPdf('OFF.Ai Response', msg.text)}
                      className="inline-flex items-center gap-1.5 py-1 hover:opacity-100 transition-opacity cursor-pointer"
                      style={{color: 'var(--th-muted)'}}
                    >
                      <FileDown className="w-3.5 h-3.5" />
                      <span>Save PDF</span>
                    </button>
                  </div>
                </article>
              );
            })
          )}

          {loading && (
            <div className="flex items-center gap-2 text-xs" style={{color: 'var(--th-muted)'}}>
              <Loader2 className="w-4 h-4 animate-spin" style={{color: 'var(--th-accent-text)'}} />
              <span>Thinking...</span>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      </div>

      {/* Ultra-slim Pill Composer Bar — NO footer text below */}
      <div className="px-3 sm:px-6 pb-safe pt-1.5 shrink-0">
        <div className="max-w-3xl mx-auto space-y-2">
          {attachments.length > 0 && (
            <div className="flex items-center gap-2 overflow-x-auto pb-1">
              {attachments.map((img) => (
                <div key={img.id} className="relative shrink-0">
                  <img
                    src={img.dataUrl}
                    alt={img.name}
                    className="w-12 h-12 rounded-xl object-cover border"
                    style={{borderColor: 'var(--th-border)'}}
                  />
                  <button
                    onClick={() => setAttachments((prev) => prev.filter((a) => a.id !== img.id))}
                    className="absolute -top-1.5 -right-1.5 h-4 w-4 rounded-full bg-rose-600 text-white flex items-center justify-center cursor-pointer"
                    aria-label="Remove image"
                  >
                    <X className="w-2.5 h-2.5" />
                  </button>
                </div>
              ))}
              <span className="text-[11px] shrink-0 pl-1" style={{color: 'var(--th-muted)'}}>
                {attachments.length}/20
              </span>
            </div>
          )}

          <form
            onSubmit={handleSubmit}
            className="composer-pill rounded-full flex items-center gap-1 px-2 py-1.5 shadow-lg"
          >
            <input
              ref={fileInputRef}
              type="file"
              accept="image/*"
              multiple
              onChange={handleFiles}
              className="hidden"
            />

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="h-8 w-8 rounded-full flex items-center justify-center shrink-0 transition-colors hover:bg-white/10 cursor-pointer"
              style={{color: 'var(--th-muted)'}}
              title="Attach photos (up to 20)"
              aria-label="Attach photos"
            >
              <ImagePlus className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onOpenCamera}
              className="h-8 w-8 rounded-full flex items-center justify-center shrink-0 transition-colors hover:bg-white/10 cursor-pointer"
              style={{color: 'var(--th-muted)'}}
              title="Camera"
              aria-label="Open camera"
            >
              <Camera className="w-4 h-4" />
            </button>

            <input
              type="text"
              value={input}
              onChange={(e) => setInput(stripHindi(e.target.value))}
              placeholder="Message OFF.Ai..."
              className="flex-1 min-w-0 bg-transparent px-2 text-sm outline-none"
              style={{color: 'var(--th-text)'}}
            />

            <button
              type="button"
              onClick={toggleDictation}
              className="h-8 w-8 rounded-full flex items-center justify-center shrink-0 transition-colors hover:bg-white/10 cursor-pointer"
              style={{color: dictating ? 'var(--th-accent-text)' : 'var(--th-muted)'}}
              title={dictating ? 'Stop dictation' : 'Voice dictation'}
              aria-label={dictating ? 'Stop dictation' : 'Voice dictation'}
            >
              {dictating ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
            </button>

            {/* Minimalist ArrowUp icon matching mic style (no square box) */}
            {(input.trim() || attachments.length > 0) && (
              <button
                type="submit"
                disabled={loading}
                className="h-8 w-8 rounded-full flex items-center justify-center shrink-0 transition-colors hover:bg-white/10 disabled:opacity-40 cursor-pointer"
                style={{color: 'var(--th-text)'}}
                title="Send message"
                aria-label="Send message"
              >
                <ArrowUp className="w-4 h-4" />
              </button>
            )}

            {/* Compact glowing Live Voice button (h-7 w-7) */}
            <button
              type="button"
              onClick={onOpenLiveVoice}
              className="h-7 w-7 rounded-full flex items-center justify-center shrink-0 transition-transform active:scale-95 cursor-pointer"
              style={{
                background: 'var(--th-gradient)',
                color: '#ffffff',
                boxShadow: '0 0 12px var(--th-ring)',
              }}
              title="Live Voice"
              aria-label="Start Live Voice conversation"
            >
              <AudioLines className="w-3.5 h-3.5" />
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};
