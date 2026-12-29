import React, {useState} from 'react';
import {Check, Play, Square, Volume2} from 'lucide-react';
import {FONT_CATEGORIES, FONTS} from '../utils/fonts';
import {VOICE_MOODS, VOICES, speakVoiceConfirmation, stopSpeaking} from '../utils/speech';
import {THEMES} from '../utils/themes';
import type {AppSettings, FontCategory, ThemeId, VoiceId, VoiceMood} from '../utils/types';

interface SettingsViewProps {
  settings: AppSettings;
  onUpdateSettings: (patch: Partial<AppSettings>) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({settings, onUpdateSettings}) => {
  const [testingVoice, setTestingVoice] = useState<VoiceId | null>(null);
  const [fontTab, setFontTab] = useState<FontCategory>('Modern');

  const playConfirmation = async (voiceId: VoiceId, mood: VoiceMood = settings.voiceMood) => {
    if (testingVoice === voiceId) {
      stopSpeaking();
      setTestingVoice(null);
      return;
    }
    setTestingVoice(voiceId);
    try {
      await speakVoiceConfirmation(voiceId, mood, settings.voiceRate);
    } finally {
      setTestingVoice((prev) => (prev === voiceId ? null : prev));
    }
  };

  // Selecting a voice saves it AND immediately speaks its personalized English name confirmation!
  const handleSelectVoice = (voiceId: VoiceId) => {
    onUpdateSettings({voice: voiceId});
    setTestingVoice(voiceId);
    speakVoiceConfirmation(voiceId, settings.voiceMood, settings.voiceRate).finally(() => {
      setTestingVoice((prev) => (prev === voiceId ? null : prev));
    });
  };

  const handleSelectMood = (mood: VoiceMood) => {
    onUpdateSettings({voiceMood: mood});
    setTestingVoice(settings.voice);
    speakVoiceConfirmation(settings.voice, mood, settings.voiceRate).finally(() => {
      setTestingVoice((prev) => (prev === settings.voice ? null : prev));
    });
  };

  const filteredFonts = FONTS.filter((f) => f.category === fontTab);
  const darkThemes = THEMES.filter((t) => t.mode === 'dark');
  const lightThemes = THEMES.filter((t) => t.mode === 'light');

  return (
    <div className="h-full overflow-y-auto px-4 sm:px-6 lg:px-10 py-6">
      <div className="max-w-5xl mx-auto space-y-8 pb-8">
        <div>
          <h1 className="text-2xl font-bold tracking-tight" style={{color: 'var(--th-text)'}}>
            Settings
          </h1>
          <p className="text-sm mt-1" style={{color: 'var(--th-muted)'}}>
            Personalize voices, moods, typography, and appearance. Selecting a voice plays a short spoken introduction so you can hear its name and tone.
          </p>
        </div>

        {/* 1. Voice Library (9 Voices with immediate spoken name confirmation on select) */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="text-base font-semibold" style={{color: 'var(--th-text)'}}>
                Voice Library
              </h2>
              <p className="text-xs" style={{color: 'var(--th-muted)'}}>
                Tap any voice to select and hear it introduce itself by name.
              </p>
            </div>
            <button
              onClick={() => playConfirmation(settings.voice)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold cursor-pointer"
              style={{backgroundColor: 'var(--th-accent)', color: 'var(--th-on-accent)'}}
            >
              <Volume2 className="w-3.5 h-3.5" />
              Test {settings.voice}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {VOICES.map((voice) => {
              const selected = settings.voice === voice.id;
              const isPlaying = testingVoice === voice.id;
              return (
                <div
                  key={voice.id}
                  onClick={() => handleSelectVoice(voice.id)}
                  role="button"
                  tabIndex={0}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleSelectVoice(voice.id);
                    }
                  }}
                  className="rounded-2xl border p-4 transition-all cursor-pointer flex flex-col justify-between gap-3"
                  style={{
                    backgroundColor: selected ? 'var(--th-accent-soft)' : 'var(--th-surface)',
                    borderColor: selected ? 'var(--th-accent)' : 'var(--th-border)',
                  }}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="text-sm font-semibold" style={{color: 'var(--th-text)'}}>
                          {voice.name}
                        </span>
                        {voice.isDefault && (
                          <span className="text-[11px] font-medium" style={{color: 'var(--th-accent-text)'}}>
                            Default
                          </span>
                        )}
                      </div>
                      <p className="text-xs mt-0.5" style={{color: 'var(--th-muted)'}}>
                        {voice.gender} · {voice.tone}
                      </p>
                    </div>

                    {selected && (
                      <span
                        className="h-5 w-5 rounded-full flex items-center justify-center shrink-0"
                        style={{backgroundColor: 'var(--th-accent)', color: '#ffffff'}}
                      >
                        <Check className="w-3 h-3" />
                      </span>
                    )}
                  </div>

                  <p className="text-[11px] italic leading-snug" style={{color: 'var(--th-muted)'}}>
                    “{voice.introLine}”
                  </p>

                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium" style={{color: selected ? 'var(--th-accent-text)' : 'var(--th-muted)'}}>
                      {isPlaying ? 'Speaking...' : selected ? 'Selected' : 'Select voice'}
                    </span>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        playConfirmation(voice.id);
                      }}
                      className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[11px] font-medium border cursor-pointer"
                      style={{
                        borderColor: 'var(--th-border)',
                        backgroundColor: 'var(--th-surface-strong)',
                        color: 'var(--th-text)',
                      }}
                    >
                      {isPlaying ? <Square className="w-3 h-3 fill-current" /> : <Play className="w-3 h-3" />}
                      {isPlaying ? 'Stop' : 'Test Voice'}
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        {/* 2. Voice Style & Mood Modes (6 Modes) */}
        <section className="space-y-4">
          <div>
            <h2 className="text-base font-semibold" style={{color: 'var(--th-text)'}}>
              Voice Style & Mood
            </h2>
            <p className="text-xs" style={{color: 'var(--th-muted)'}}>
              Synced across natural speech synthesis and the Web Audio voice chain. Tap a mood to preview it.
            </p>
          </div>

          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {VOICE_MOODS.map((m) => {
              const active = settings.voiceMood === m.id;
              return (
                <button
                  key={m.id}
                  onClick={() => handleSelectMood(m.id)}
                  className="text-left p-3.5 rounded-2xl border transition-colors cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--th-accent-soft)' : 'var(--th-surface)',
                    borderColor: active ? 'var(--th-accent)' : 'var(--th-border)',
                  }}
                >
                  <div className="text-xs font-semibold" style={{color: 'var(--th-text)'}}>
                    {m.label}
                  </div>
                  <div className="text-[11px] mt-0.5" style={{color: 'var(--th-muted)'}}>
                    {m.description}
                  </div>
                </button>
              );
            })}
          </div>

          <div
            className="rounded-2xl border p-4 flex flex-col sm:flex-row sm:items-center gap-4"
            style={{backgroundColor: 'var(--th-surface)', borderColor: 'var(--th-border)'}}
          >
            <label className="flex items-center gap-3 flex-1">
              <span className="text-xs font-medium whitespace-nowrap" style={{color: 'var(--th-muted)'}}>
                Speech Speed
              </span>
              <input
                type="range"
                min={0.75}
                max={1.4}
                step={0.05}
                value={settings.voiceRate}
                onChange={(e) => onUpdateSettings({voiceRate: Number(e.target.value)})}
                className="flex-1 accent-rose-600"
              />
              <span className="text-xs tabular-nums w-10 text-right" style={{color: 'var(--th-text)'}}>
                {settings.voiceRate.toFixed(2)}x
              </span>
            </label>

            <div className="flex flex-wrap items-center gap-4">
              <label className="inline-flex items-center gap-2 text-xs cursor-pointer" style={{color: 'var(--th-text)'}}>
                <input
                  type="checkbox"
                  checked={settings.autoSpeak}
                  onChange={(e) => onUpdateSettings({autoSpeak: e.target.checked})}
                  className="accent-rose-600"
                />
                Auto-speak replies
              </label>
              <label className="inline-flex items-center gap-2 text-xs cursor-pointer" style={{color: 'var(--th-text)'}}>
                <input
                  type="checkbox"
                  checked={settings.wakeWordEnabled}
                  onChange={(e) => onUpdateSettings({wakeWordEnabled: e.target.checked})}
                  className="accent-rose-600"
                />
                “Hi Mister” wake word
              </label>
            </div>
          </div>
        </section>

        {/* 3. 18 Curated Themes (13 Dark + 5 Light) */}
        <section className="space-y-4">
          <h2 className="text-base font-semibold" style={{color: 'var(--th-text)'}}>
            Themes (18 Curated Palettes)
          </h2>

          <div className="space-y-3">
            <div className="text-xs font-medium" style={{color: 'var(--th-muted)'}}>
              Dark Themes (13)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2.5">
              {darkThemes.map((t) => {
                const active = settings.theme === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => onUpdateSettings({theme: t.id as ThemeId})}
                    className="flex items-center gap-2.5 p-2.5 rounded-xl border transition-all cursor-pointer"
                    style={{
                      backgroundColor: t.vars['--th-bg'],
                      borderColor: active ? t.swatch : 'var(--th-border)',
                      color: t.vars['--th-text'],
                    }}
                  >
                    <span className="w-4 h-4 rounded-full shrink-0" style={{backgroundColor: t.swatch}} />
                    <span className="text-xs font-medium truncate">{t.name}</span>
                  </button>
                );
              })}
            </div>

            <div className="text-xs font-medium pt-2" style={{color: 'var(--th-muted)'}}>
              Light Themes (5)
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-5 gap-2.5">
              {lightThemes.map((t) => {
                const active = settings.theme === t.id;
                return (
                  <button
                    key={t.id}
                    onClick={() => onUpdateSettings({theme: t.id as ThemeId})}
                    className="flex items-center gap-2.5 p-2.5 rounded-xl border transition-all cursor-pointer"
                    style={{
                      backgroundColor: t.vars['--th-bg'],
                      borderColor: active ? t.swatch : 'rgba(15,23,42,0.18)',
                      color: '#0f172a',
                    }}
                  >
                    <span className="w-4 h-4 rounded-full shrink-0" style={{backgroundColor: t.swatch}} />
                    <span className="text-xs font-medium truncate">{t.name}</span>
                  </button>
                );
              })}
            </div>
          </div>
        </section>

        {/* 4. 28-Font Gallery with Category Tabs */}
        <section className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-base font-semibold" style={{color: 'var(--th-text)'}}>
              Font Gallery (28 Fonts)
            </h2>
            <div className="flex flex-wrap items-center gap-1.5">
              {FONT_CATEGORIES.map((cat) => (
                <button
                  key={cat}
                  onClick={() => setFontTab(cat)}
                  className="px-3 py-1.5 rounded-lg text-xs font-medium cursor-pointer"
                  style={{
                    backgroundColor: fontTab === cat ? 'var(--th-accent)' : 'var(--th-surface-strong)',
                    color: fontTab === cat ? 'var(--th-on-accent)' : 'var(--th-text)',
                  }}
                >
                  {cat}
                </button>
              ))}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {filteredFonts.map((f) => {
              const active = settings.font === f.id;
              return (
                <button
                  key={f.id}
                  onClick={() => onUpdateSettings({font: f.id})}
                  className="text-left p-3.5 rounded-2xl border transition-colors cursor-pointer"
                  style={{
                    backgroundColor: active ? 'var(--th-accent-soft)' : 'var(--th-surface)',
                    borderColor: active ? 'var(--th-accent)' : 'var(--th-border)',
                  }}
                >
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold" style={{color: 'var(--th-text)'}}>
                      {f.label}
                    </span>
                    {active && <Check className="w-3.5 h-3.5 shrink-0" style={{color: 'var(--th-accent-text)'}} />}
                  </div>
                  <p
                    className="text-base mt-1.5 truncate"
                    style={{fontFamily: f.family, color: 'var(--th-text)'}}
                    dir={f.category === 'Urdu' ? 'rtl' : 'ltr'}
                  >
                    {f.sample}
                  </p>
                </button>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
