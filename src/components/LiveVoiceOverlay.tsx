import React, {useCallback, useEffect, useRef, useState} from 'react';
import {Mic, MicOff, Volume2, X} from 'lucide-react';
import {getMoodDef, getVoiceDef, speakText, stopSpeaking} from '../utils/speech';
import {stripHindi} from '../utils/storage';
import type {AppSettings, VoiceLanguage} from '../utils/types';
import {RobotAvatarStage, type VoicePhase} from './RobotAvatarStage';

interface LiveVoiceOverlayProps {
  open: boolean;
  onClose: () => void;
  settings: AppSettings;
  onChangeLanguage: (lang: VoiceLanguage) => void;
  onSendMessage: (text: string, languageMode: VoiceLanguage) => Promise<{reply: string; speechText?: string}>;
}

interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((ev: {results: ArrayLike<{isFinal: boolean; 0: {transcript: string}}>}) => void) | null;
  onerror: ((ev: {error: string}) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

const LANG_OPTIONS: Array<{id: VoiceLanguage; label: string; bcp47: string}> = [
  {id: 'ur', label: 'Urdu', bcp47: 'ur-PK'},
  {id: 'en', label: 'EN', bcp47: 'en-US'},
  {id: 'ps', label: 'PS', bcp47: 'ps-AF'},
];

export const LiveVoiceOverlay: React.FC<LiveVoiceOverlayProps> = ({
  open,
  onClose,
  settings,
  onChangeLanguage,
  onSendMessage,
}) => {
  const [phase, setPhase] = useState<VoicePhase>('idle');
  const [muted, setMuted] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [replyText, setReplyText] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const recRef = useRef<SpeechRecognitionInstance | null>(null);
  const openRef = useRef(open);
  const mutedRef = useRef(muted);
  const busyRef = useRef(false);
  const langRef = useRef(settings.liveLanguage);

  openRef.current = open;
  mutedRef.current = muted;
  langRef.current = settings.liveLanguage;

  const stopRecognition = useCallback(() => {
    if (recRef.current) {
      try {
        recRef.current.onend = null;
        recRef.current.abort();
      } catch {}
      recRef.current = null;
    }
  }, []);

  const startListening = useCallback(() => {
    if (!openRef.current || mutedRef.current || busyRef.current) return;
    stopRecognition();

    const SpeechRec =
      (window as unknown as {SpeechRecognition?: new () => SpeechRecognitionInstance}).SpeechRecognition ||
      (window as unknown as {webkitSpeechRecognition?: new () => SpeechRecognitionInstance}).webkitSpeechRecognition;

    if (!SpeechRec) {
      setErrorMsg('Live speech recognition is not supported on this browser. Please use Chrome or Edge.');
      setPhase('idle');
      return;
    }

    setErrorMsg('');
    const rec = new SpeechRec();
    const langObj = LANG_OPTIONS.find((l) => l.id === langRef.current) || LANG_OPTIONS[1];
    rec.lang = langObj.bcp47;
    rec.continuous = false;
    rec.interimResults = true;

    let finalHeard = '';

    rec.onresult = (event) => {
      let interim = '';
      for (let i = 0; i < event.results.length; i++) {
        const res = event.results[i];
        const part = stripHindi(res[0]?.transcript || '');
        if (res.isFinal) {
          finalHeard += ` ${part}`;
        } else {
          interim += ` ${part}`;
        }
      }
      const display = stripHindi(`${finalHeard} ${interim}`).trim();
      if (display) setTranscript(display);
    };

    rec.onerror = (ev) => {
      if (ev.error === 'no-speech' || ev.error === 'aborted') return;
      if (ev.error === 'not-allowed') {
        setErrorMsg('Microphone permission is required for Live Voice.');
      }
    };

    rec.onend = async () => {
      const spoken = stripHindi(finalHeard).trim();
      if (!openRef.current) return;
      if (!spoken) {
        if (!mutedRef.current && !busyRef.current) {
          setTimeout(() => startListening(), 350);
        }
        return;
      }

      busyRef.current = true;
      setPhase('thinking');
      setTranscript(spoken);

      try {
        const result = await onSendMessage(spoken, langRef.current);
        if (!openRef.current) return;
        const cleanReply = stripHindi(result.reply);
        const speakPayload = stripHindi(result.speechText || result.reply);
        setReplyText(cleanReply);
        setPhase('speaking');

        const langBcp =
          /[\u0600-\u06FF]/.test(speakPayload) ? 'ur-PK' : langRef.current === 'ps' ? 'ps-AF' : 'en-US';
        await speakText(speakPayload, {
          voice: settings.voice,
          mood: settings.voiceMood,
          rate: settings.voiceRate,
          language: langBcp,
        });
      } catch {
        setErrorMsg('Could not reach OFF.Ai right now.');
      } finally {
        busyRef.current = false;
        if (openRef.current && !mutedRef.current) {
          setPhase('listening');
          setTimeout(() => startListening(), 280);
        } else if (openRef.current) {
          setPhase('idle');
        }
      }
    };

    recRef.current = rec;
    setPhase('listening');
    try {
      rec.start();
    } catch {
      setPhase('idle');
    }
  }, [onSendMessage, settings.voice, settings.voiceMood, settings.voiceRate, stopRecognition]);

  useEffect(() => {
    if (open) {
      setTranscript('');
      setReplyText('');
      setErrorMsg('');
      setMuted(false);
      busyRef.current = false;
      const t = setTimeout(() => startListening(), 200);
      return () => {
        clearTimeout(t);
        stopRecognition();
        stopSpeaking();
      };
    }
    stopRecognition();
    stopSpeaking();
    setPhase('idle');
  }, [open, startListening, stopRecognition]);

  if (!open) return null;

  const voiceDef = getVoiceDef(settings.voice);
  const moodDef = getMoodDef(settings.voiceMood);
  const statusLabel =
    phase === 'listening'
      ? 'Listening...'
      : phase === 'thinking'
        ? 'Thinking...'
        : phase === 'speaking'
          ? 'Speaking...'
          : muted
            ? 'Muted'
            : 'Ready';

  const handleToggleMute = () => {
    const next = !muted;
    setMuted(next);
    mutedRef.current = next;
    if (next) {
      stopRecognition();
      stopSpeaking();
      setPhase('idle');
    } else {
      startListening();
    }
  };

  const handleSwitchLanguage = (lang: VoiceLanguage) => {
    onChangeLanguage(lang);
    langRef.current = lang;
    if (!muted && !busyRef.current) {
      stopRecognition();
      setTimeout(() => startListening(), 150);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex flex-col items-center justify-between px-6 py-8 sm:py-10"
      style={{
        background: 'radial-gradient(circle at 50% 35%, #23060f 0%, #0b0305 68%, #050103 100%)',
        color: '#f8f1f3',
      }}
      role="dialog"
      aria-modal="true"
      aria-label="Live Voice Conversation"
    >
      {/* Top Bar: Language switch pill + close */}
      <div className="w-full max-w-lg flex items-center justify-between gap-4">
        <div className="flex flex-col min-w-0">
          <span className="text-sm font-semibold tracking-tight text-white">OFF.Ai Live Voice</span>
          <span className="text-xs text-rose-200/75 truncate">
            {voiceDef.name} · {moodDef.label}
          </span>
        </div>

        <div
          className="inline-flex items-center p-1 rounded-full border border-white/15 bg-white/5"
          role="group"
          aria-label="Voice language"
        >
          {LANG_OPTIONS.map((opt) => {
            const active = settings.liveLanguage === opt.id;
            return (
              <button
                key={opt.id}
                onClick={() => handleSwitchLanguage(opt.id)}
                className="px-3 py-1 rounded-full text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                style={{
                  backgroundColor: active ? 'var(--th-accent)' : 'transparent',
                  color: active ? '#ffffff' : 'rgba(255,255,255,0.72)',
                }}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Centered Robot Avatar Stage */}
      <div className="flex flex-col items-center gap-5 my-auto text-center max-w-md">
        <RobotAvatarStage phase={phase} language={settings.liveLanguage} />

        <div className="space-y-2 min-h-[76px]">
          <p className="text-sm font-medium tracking-wide text-rose-100">{statusLabel}</p>
          {transcript && (
            <p className="text-xs text-white/65 line-clamp-2">“{transcript}”</p>
          )}
          {replyText && (
            <p
              className="text-sm text-white/90 line-clamp-3 leading-relaxed"
              dir={/[\u0600-\u06FF]/.test(replyText) ? 'rtl' : 'ltr'}
            >
              {replyText}
            </p>
          )}
          {errorMsg && <p className="text-xs text-rose-300">{errorMsg}</p>}
        </div>
      </div>

      {/* Bottom Controls */}
      <div className="flex items-center gap-4">
        <button
          onClick={handleToggleMute}
          className="h-12 w-12 rounded-full flex items-center justify-center border border-white/15 transition-colors cursor-pointer"
          style={{
            backgroundColor: muted ? 'rgba(225,29,72,0.28)' : 'rgba(255,255,255,0.08)',
            color: '#ffffff',
          }}
          aria-label={muted ? 'Unmute microphone' : 'Mute microphone'}
        >
          {muted ? <MicOff className="w-5 h-5" /> : <Mic className="w-5 h-5" />}
        </button>

        {phase === 'speaking' && (
          <button
            onClick={() => {
              stopSpeaking();
              setPhase('listening');
              startListening();
            }}
            className="h-12 px-5 rounded-full flex items-center gap-2 border border-white/15 bg-white/10 text-xs font-medium text-white hover:bg-white/15 transition-colors cursor-pointer"
          >
            <Volume2 className="w-4 h-4" />
            Interrupt
          </button>
        )}

        <button
          onClick={() => {
            stopRecognition();
            stopSpeaking();
            onClose();
          }}
          className="h-12 w-12 rounded-full flex items-center justify-center bg-rose-600 hover:bg-rose-500 text-white transition-colors cursor-pointer"
          aria-label="End live voice"
        >
          <X className="w-5 h-5" />
        </button>
      </div>
    </div>
  );
};
