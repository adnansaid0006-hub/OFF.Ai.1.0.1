import React, {useState} from 'react';
import {
  AudioLines,
  CheckSquare,
  ExternalLink,
  FileAudio,
  FileText,
  ImagePlus,
  Loader2,
  MessageSquare,
  Search,
  ShieldCheck,
  StickyNote,
} from 'lucide-react';
import type {AppView} from '../utils/types';

interface FeaturesViewProps {
  onOpenView: (view: AppView) => void;
  onOpenLiveVoice: () => void;
  onQuickPrompt: (prompt: string) => void;
}

const FEATURE_LIST: Array<{
  title: string;
  desc: string;
  icon: React.ComponentType<{className?: string}>;
  action: 'view' | 'live' | 'prompt';
  target: string;
}> = [
  {
    title: 'Multilingual AI Chat',
    desc: 'Strict English, Roman Urdu, Pakistani Urdu, and Pashto mirroring with zero Hindi.',
    icon: MessageSquare,
    action: 'view',
    target: 'chat',
  },
  {
    title: 'Live Voice Conversation',
    desc: 'Real-time 3D robot assistant with 9 natural voices, 6 moods, and lip-sync ring.',
    icon: AudioLines,
    action: 'live',
    target: 'live',
  },
  {
    title: 'Voice Notes & Translator',
    desc: 'Record or upload audio, translate across 5 languages, and export PDF or Word.',
    icon: FileAudio,
    action: 'view',
    target: 'voice-notes',
  },
  {
    title: '4K Studio Photo Enhancer',
    desc: 'On-device luminance sharpening, 7 studio presets, split compare, and 2.2x zoom.',
    icon: ImagePlus,
    action: 'view',
    target: 'enhancer',
  },
  {
    title: 'Payment Fraud Detector',
    desc: '6-layer JazzCash, EasyPaisa, and bank screenshot scanner with ELA heatmap.',
    icon: ShieldCheck,
    action: 'view',
    target: 'payment-check',
  },
  {
    title: 'Smart Word, PDF & CV Builder',
    desc: 'Generate downloadable .docx/.pdf files or build a CV with 4 static templates.',
    icon: FileText,
    action: 'prompt',
    target: 'Create my CV / resume with editable template',
  },
  {
    title: 'Smart Notes',
    desc: 'Offline folder-based notes with instant search, pinning, and PDF export.',
    icon: StickyNote,
    action: 'view',
    target: 'notes',
  },
  {
    title: 'Tasks Planner',
    desc: 'Priority tasks with due dates, filters, and completion progress.',
    icon: CheckSquare,
    action: 'view',
    target: 'tasks',
  },
];

export const FeaturesView: React.FC<FeaturesViewProps> = ({onOpenView, onOpenLiveVoice, onQuickPrompt}) => {
  const [ytQuery, setYtQuery] = useState('');
  const [ytLoading, setYtLoading] = useState(false);
  const [ytResults, setYtResults] = useState<Array<{url: string; title?: string}>>([]);
  const [ytSummary, setYtSummary] = useState('');
  const [ytSearchUrl, setYtSearchUrl] = useState('');

  const handleYoutubeSearch = async (e: React.FormEvent) => {
    e.preventDefault();
    const q = ytQuery.trim();
    if (!q) return;
    setYtLoading(true);
    setYtResults([]);
    setYtSummary('');
    try {
      const resp = await fetch('/api/youtube-search', {
        method: 'POST',
        headers: {'Content-Type': 'application/json'},
        body: JSON.stringify({query: q}),
      });
      if (resp.ok) {
        const data = (await resp.json()) as {
          summary?: string;
          videos?: Array<{url: string; title?: string}>;
          searchUrl?: string;
        };
        setYtSummary(data.summary || '');
        setYtResults(data.videos || []);
        setYtSearchUrl(data.searchUrl || '');
      }
    } catch {
      setYtSearchUrl(`https://www.youtube.com/results?search_query=${encodeURIComponent(q)}`);
    } finally {
      setYtLoading(false);
    }
  };

  return (
    <div className="h-full overflow-y-auto px-4 sm:px-6 lg:px-10 py-6">
      <div className="max-w-5xl mx-auto space-y-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight" style={{color: 'var(--th-text)'}}>
            OFF.Ai Features
          </h1>
          <p className="text-sm mt-1" style={{color: 'var(--th-muted)'}}>
            All AI, document, media, security, and productivity tools inside one responsive workspace.
          </p>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
          {FEATURE_LIST.map((feat) => {
            const Icon = feat.icon;
            return (
              <button
                key={feat.title}
                onClick={() => {
                  if (feat.action === 'live') onOpenLiveVoice();
                  else if (feat.action === 'prompt') onQuickPrompt(feat.target);
                  else onOpenView(feat.target as AppView);
                }}
                className="text-left rounded-2xl border p-4 space-y-2.5 transition-colors hover:opacity-95 cursor-pointer"
                style={{backgroundColor: 'var(--th-surface)', borderColor: 'var(--th-border)'}}
              >
                <div
                  className="w-9 h-9 rounded-xl flex items-center justify-center"
                  style={{backgroundColor: 'var(--th-accent-soft)', color: 'var(--th-accent-text)'}}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div>
                  <h2 className="text-sm font-semibold" style={{color: 'var(--th-text)'}}>
                    {feat.title}
                  </h2>
                  <p className="text-xs mt-1 leading-relaxed" style={{color: 'var(--th-muted)'}}>
                    {feat.desc}
                  </p>
                </div>
              </button>
            );
          })}
        </div>

        {/* Grounded YouTube Search Tool */}
        <section
          className="rounded-2xl border p-5 space-y-4"
          style={{backgroundColor: 'var(--th-surface)', borderColor: 'var(--th-border)'}}
        >
          <div>
            <h2 className="text-sm font-semibold" style={{color: 'var(--th-text)'}}>
              YouTube Video Finder
            </h2>
            <p className="text-xs mt-0.5" style={{color: 'var(--th-muted)'}}>
              Find tutorials, lectures, and guides using live search grounding.
            </p>
          </div>
          <form onSubmit={handleYoutubeSearch} className="flex flex-wrap gap-2">
            <div className="relative flex-1 min-w-[200px]">
              <Search className="w-4 h-4 absolute left-3 top-1/2 -translate-y-1/2" style={{color: 'var(--th-muted)'}} />
              <input
                value={ytQuery}
                onChange={(e) => setYtQuery(e.target.value)}
                placeholder="Search YouTube tutorials..."
                className="w-full pl-9 pr-3 py-2 rounded-xl text-xs border outline-none"
                style={{backgroundColor: 'var(--th-input-bg)', borderColor: 'var(--th-border)', color: 'var(--th-text)'}}
              />
            </div>
            <button
              type="submit"
              disabled={ytLoading}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold cursor-pointer disabled:opacity-50"
              style={{backgroundColor: 'var(--th-accent)', color: 'var(--th-on-accent)'}}
            >
              {ytLoading && <Loader2 className="w-3.5 h-3.5 animate-spin" />}
              Search
            </button>
          </form>

          {ytResults.length > 0 && (
            <div className="space-y-1.5">
              {ytResults.map((v) => (
                <a
                  key={v.url}
                  href={v.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-xs hover:opacity-90"
                  style={{borderColor: 'var(--th-border)', color: 'var(--th-accent-text)'}}
                >
                  <span className="truncate">{v.title || v.url}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                </a>
              ))}
            </div>
          )}

          {ytSummary && !ytResults.length && (
            <p className="text-xs whitespace-pre-wrap" style={{color: 'var(--th-text)'}}>
              {ytSummary}
            </p>
          )}

          {ytSearchUrl && (
            <a
              href={ytSearchUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 text-xs underline underline-offset-2"
              style={{color: 'var(--th-accent-text)'}}
            >
              Open full results on YouTube
              <ExternalLink className="w-3 h-3" />
            </a>
          )}
        </section>
      </div>
    </div>
  );
};
