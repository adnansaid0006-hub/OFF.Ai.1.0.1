import {stripHindi} from './storage';
import type {VoiceId, VoiceMood} from './types';

export interface VoiceDef {
  id: VoiceId;
  name: string;
  gender: 'Female' | 'Male';
  tone: string;
  introLine: string;
  isDefault?: boolean;
}

export interface VoiceMoodDef {
  id: VoiceMood;
  label: string;
  description: string;
  rateMultiplier: number;
  pitch: number;
}

// 9 Voices with personalized English confirmation lines so every voice introduces itself by name when selected
export const VOICES: VoiceDef[] = [
  {
    id: 'Aoede',
    name: 'Aoede',
    gender: 'Female',
    tone: 'Warm & natural',
    introLine: 'Hi, I am Aoede. This is my voice, warm and natural.',
    isDefault: true,
  },
  {
    id: 'Kore',
    name: 'Kore',
    gender: 'Female',
    tone: 'Clear & friendly',
    introLine: 'Hi, I am Kore. This is my voice, clear and friendly.',
  },
  {
    id: 'Leda',
    name: 'Leda',
    gender: 'Female',
    tone: 'Soft & gentle',
    introLine: 'Hi, I am Leda. This is my voice, soft and gentle.',
  },
  {
    id: 'Zephyr',
    name: 'Zephyr',
    gender: 'Female',
    tone: 'Bright & lively',
    introLine: 'Hi, I am Zephyr. This is my voice, bright and lively.',
  },
  {
    id: 'Despina',
    name: 'Despina',
    gender: 'Female',
    tone: 'Smooth & calm',
    introLine: 'Hi, I am Despina. This is my voice, smooth and calm.',
  },
  {
    id: 'Puck',
    name: 'Puck',
    gender: 'Male',
    tone: 'Energetic & clear',
    introLine: 'Hi, I am Puck. This is my voice, energetic and clear.',
  },
  {
    id: 'Charon',
    name: 'Charon',
    gender: 'Male',
    tone: 'Deep & steady',
    introLine: 'Hi, I am Charon. This is my voice, deep and steady.',
  },
  {
    id: 'Orus',
    name: 'Orus',
    gender: 'Male',
    tone: 'Balanced & confident',
    introLine: 'Hi, I am Orus. This is my voice, balanced and confident.',
  },
  {
    id: 'Fenrir',
    name: 'Fenrir',
    gender: 'Male',
    tone: 'Strong & focused',
    introLine: 'Hi, I am Fenrir. This is my voice, strong and focused.',
  },
];

export const VOICE_MOODS: VoiceMoodDef[] = [
  {id: 'natural', label: 'Natural', description: 'Realistic human tone', rateMultiplier: 1.0, pitch: 1.0},
  {id: 'calm', label: 'Calm', description: 'Soft, gentle, humble pace', rateMultiplier: 0.88, pitch: 0.96},
  {id: 'fast', label: 'Fast', description: 'Crisp & quick pacing', rateMultiplier: 1.24, pitch: 1.04},
  {id: 'serious', label: 'Serious', description: 'Formal, steady, focused', rateMultiplier: 0.94, pitch: 0.9},
  {id: 'funny', label: 'Funny', description: 'Playful, cheerful, witty', rateMultiplier: 1.08, pitch: 1.15},
  {id: 'robotic', label: 'Robotic', description: 'Futuristic AI cadence', rateMultiplier: 0.96, pitch: 0.82},
];

export function getVoiceDef(voiceId: VoiceId): VoiceDef {
  return VOICES.find((v) => v.id === voiceId) || VOICES[0];
}

export function getMoodDef(moodId: VoiceMood): VoiceMoodDef {
  return VOICE_MOODS.find((m) => m.id === moodId) || VOICE_MOODS[0];
}

// Active Web Audio state for real-time robot lip-sync
let sharedAudioCtx: AudioContext | null = null;
let activeAnalyser: AnalyserNode | null = null;
let activeSource: AudioBufferSourceNode | null = null;
let activeOsc: OscillatorNode | null = null;
let activeSynthSpeaking = false;
let playbackToken = 0;

function getAudioCtx(): AudioContext {
  if (!sharedAudioCtx) {
    const AudioCtx = window.AudioContext || (window as unknown as {webkitAudioContext: typeof AudioContext}).webkitAudioContext;
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

export function getActiveSpeechLevel(): number {
  if (activeAnalyser) {
    const data = new Uint8Array(activeAnalyser.frequencyBinCount);
    activeAnalyser.getByteTimeDomainData(data);
    let sumSq = 0;
    for (let i = 0; i < data.length; i++) {
      const v = (data[i] - 128) / 128;
      sumSq += v * v;
    }
    const rms = Math.sqrt(sumSq / data.length);
    return Math.min(1, rms * 3.8);
  }
  if (activeSynthSpeaking) {
    const t = performance.now() / 1000;
    return 0.25 + Math.abs(Math.sin(t * 9.5) * Math.cos(t * 4.2)) * 0.65;
  }
  return 0;
}

export function stopSpeaking(): void {
  playbackToken += 1;
  activeSynthSpeaking = false;
  if (activeSource) {
    try {
      activeSource.stop();
      activeSource.disconnect();
    } catch {}
    activeSource = null;
  }
  if (activeOsc) {
    try {
      activeOsc.stop();
      activeOsc.disconnect();
    } catch {}
    activeOsc = null;
  }
  if (activeAnalyser) {
    try {
      activeAnalyser.disconnect();
    } catch {}
    activeAnalyser = null;
  }
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    try {
      window.speechSynthesis.cancel();
    } catch {}
  }
}

function cleanTextForSpeech(text: string): string {
  return stripHindi(text)
    .replace(/```[\s\S]*?```/g, ' Code block omitted. ')
    .replace(/`([^`]+)`/g, '$1')
    .replace(/\[([^\]]+)\]\(([^)]+)\)/g, '$1')
    .replace(/[*_#>~]+/g, ' ')
    .replace(/<<<SPEECH_URDU>>>/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function pickBrowserVoice(voiceId: VoiceId, language: string): SpeechSynthesisVoice | null {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return null;
  const all = window.speechSynthesis.getVoices();
  if (!all.length) return null;

  const def = getVoiceDef(voiceId);
  const wantFemale = def.gender === 'Female';
  const langPrefix = language.toLowerCase().slice(0, 2);

  // Filter strictly excluding Hindi voices
  const safe = all.filter((v) => !/^hi\b/i.test(v.lang) && !/hindi|devanagari/i.test(v.name));
  const byLang = safe.filter((v) => v.lang.toLowerCase().startsWith(langPrefix));
  const pool = byLang.length ? byLang : safe.filter((v) => v.lang.toLowerCase().startsWith('en'));
  const candidates = pool.length ? pool : safe;

  const femaleHints = /female|zira|samantha|victoria|karen|moira|tessa|aria|jenny|ava|emma|allison|susan|veena|hazel|libby|sonia|natasha/i;
  const maleHints = /male|david|mark|daniel|george|ryan|guy|alex|fred|thomas|oliver|william|james|richard/i;

  const matched = candidates.find((v) => (wantFemale ? femaleHints.test(v.name) : maleHints.test(v.name)));
  return matched || candidates[0] || null;
}

function base64ToArrayBuffer(b64: string): ArrayBuffer {
  const bin = atob(b64);
  const len = bin.length;
  const bytes = new Uint8Array(len);
  for (let i = 0; i < len; i++) {
    bytes[i] = bin.charCodeAt(i);
  }
  return bytes.buffer;
}

async function playWavThroughWebAudio(
  audioBase64: string,
  mood: VoiceMood,
  rate: number,
  token: number,
): Promise<boolean> {
  try {
    const ctx = getAudioCtx();
    if (ctx.state === 'suspended') {
      await ctx.resume();
    }
    const buf = base64ToArrayBuffer(audioBase64);
    const audioBuffer = await ctx.decodeAudioData(buf.slice(0));
    if (token !== playbackToken) return true;

    const moodDef = getMoodDef(mood);
    const source = ctx.createBufferSource();
    source.buffer = audioBuffer;
    source.playbackRate.value = Math.max(0.65, Math.min(1.6, rate * moodDef.rateMultiplier));

    const analyser = ctx.createAnalyser();
    analyser.fftSize = 256;
    analyser.smoothingTimeConstant = 0.6;

    if (mood === 'robotic') {
      // Robotic Web Audio chain: bandpass + 46Hz ring modulation
      const bandpass = ctx.createBiquadFilter();
      bandpass.type = 'bandpass';
      bandpass.frequency.value = 1150;
      bandpass.Q.value = 1.6;

      const ringGain = ctx.createGain();
      ringGain.gain.value = 0.5;
      const osc = ctx.createOscillator();
      osc.type = 'sine';
      osc.frequency.value = 46;
      const modScale = ctx.createGain();
      modScale.gain.value = 0.5;

      osc.connect(modScale);
      modScale.connect(ringGain.gain);
      source.connect(bandpass);
      bandpass.connect(ringGain);
      ringGain.connect(analyser);
      analyser.connect(ctx.destination);

      osc.start();
      activeOsc = osc;
    } else if (mood === 'calm') {
      const lowpass = ctx.createBiquadFilter();
      lowpass.type = 'lowpass';
      lowpass.frequency.value = 6200;
      source.connect(lowpass);
      lowpass.connect(analyser);
      analyser.connect(ctx.destination);
    } else {
      source.connect(analyser);
      analyser.connect(ctx.destination);
    }

    activeSource = source;
    activeAnalyser = analyser;

    return await new Promise<boolean>((resolve) => {
      source.onended = () => {
        if (token === playbackToken) {
          activeSource = null;
          activeAnalyser = null;
          if (activeOsc) {
            try {
              activeOsc.stop();
            } catch {}
            activeOsc = null;
          }
        }
        resolve(true);
      };
      source.start(0);
    });
  } catch {
    return false;
  }
}

function playBrowserFallback(
  text: string,
  voice: VoiceId,
  mood: VoiceMood,
  rate: number,
  language: string,
  token: number,
): Promise<void> {
  return new Promise((resolve) => {
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
      resolve();
      return;
    }
    const utter = new SpeechSynthesisUtterance(text);
    const moodDef = getMoodDef(mood);
    utter.lang = language;
    utter.rate = Math.max(0.65, Math.min(1.6, rate * moodDef.rateMultiplier));
    utter.pitch = Math.max(0.5, Math.min(1.8, moodDef.pitch));

    const picked = pickBrowserVoice(voice, language);
    if (picked) utter.voice = picked;

    utter.onstart = () => {
      if (token === playbackToken) activeSynthSpeaking = true;
    };
    utter.onend = () => {
      if (token === playbackToken) activeSynthSpeaking = false;
      resolve();
    };
    utter.onerror = () => {
      if (token === playbackToken) activeSynthSpeaking = false;
      resolve();
    };

    try {
      window.speechSynthesis.cancel();
      window.speechSynthesis.speak(utter);
    } catch {
      activeSynthSpeaking = false;
      resolve();
    }
  });
}

export interface SpeakOptions {
  voice: VoiceId;
  mood: VoiceMood;
  rate?: number;
  language?: string;
  onStart?: () => void;
  onEnd?: () => void;
}

export async function speakText(rawText: string, options: SpeakOptions): Promise<void> {
  stopSpeaking();
  const token = playbackToken;
  const text = cleanTextForSpeech(rawText);
  if (!text) return;

  const rate = options.rate ?? 1.0;
  const language = options.language || (/[\u0600-\u06FF]/.test(text) ? 'ur-PK' : 'en-US');

  options.onStart?.();

  try {
    const resp = await fetch('/api/tts', {
      method: 'POST',
      headers: {'Content-Type': 'application/json'},
      body: JSON.stringify({
        text: text.slice(0, 1500),
        voice: options.voice,
        mood: options.mood,
        language,
      }),
    });

    if (token !== playbackToken) return;

    if (resp.ok) {
      const data = (await resp.json()) as {audioBase64?: string};
      if (data.audioBase64) {
        const played = await playWavThroughWebAudio(data.audioBase64, options.mood, rate, token);
        if (played) {
          options.onEnd?.();
          return;
        }
      }
    }
  } catch {
    // Offline or network error -> fall back cleanly to browser speech synthesis
  }

  if (token !== playbackToken) return;
  await playBrowserFallback(text, options.voice, options.mood, rate, language, token);
  if (token === playbackToken) {
    options.onEnd?.();
  }
}

export async function speakVoiceConfirmation(voice: VoiceId, mood: VoiceMood, rate = 1.0): Promise<void> {
  const def = getVoiceDef(voice);
  await speakText(def.introLine, {
    voice,
    mood,
    rate,
    language: 'en-US',
  });
}
