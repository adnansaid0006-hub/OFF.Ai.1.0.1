import React, {useEffect, useState} from 'react';
import {getActiveSpeechLevel} from '../utils/speech';
import type {VoiceLanguage} from '../utils/types';

export type VoicePhase = 'idle' | 'listening' | 'thinking' | 'speaking';

interface RobotAvatarStageProps {
  phase: VoicePhase;
  language: VoiceLanguage;
}

const BAR_COUNT = 32;

export const RobotAvatarStage: React.FC<RobotAvatarStageProps> = ({phase, language}) => {
  const [level, setLevel] = useState(0);
  const [tick, setTick] = useState(0);
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    let raf = 0;
    const loop = (time: number) => {
      if (phase === 'speaking') {
        const real = getActiveSpeechLevel();
        const blended = Math.max(real, 0.14 + Math.abs(Math.sin(time / 135)) * 0.28);
        setLevel(Math.min(1, blended));
        setTick(time);
      } else if (phase === 'listening') {
        setLevel(0.18 + Math.abs(Math.sin(time / 280)) * 0.18);
        setTick(time);
      } else if (phase === 'thinking') {
        setLevel(0.12 + Math.abs(Math.sin(time / 420)) * 0.1);
        setTick(time);
      } else {
        setLevel(0.05);
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(raf);
  }, [phase]);

  const ringColor =
    phase === 'speaking'
      ? 'var(--th-accent)'
      : phase === 'listening'
        ? '#38bdf8'
        : phase === 'thinking'
          ? '#fbbf24'
          : 'rgba(255,255,255,0.28)';

  const isUrduOrPashto = language === 'ur' || language === 'ps';

  return (
    <div className="relative flex items-center justify-center w-64 h-64 sm:w-72 sm:h-72 select-none">
      {/* Subtle ambient glow behind avatar */}
      <div
        className="absolute inset-8 rounded-full transition-opacity duration-300 pointer-events-none"
        style={{
          background: `radial-gradient(circle, ${ringColor}33 0%, transparent 72%)`,
          opacity: phase === 'idle' ? 0.35 : 0.85,
        }}
      />

      {/* Rotating outer 32-bar speaker ring */}
      <svg
        viewBox="0 0 260 260"
        className="absolute inset-0 w-full h-full offai-ring-spin pointer-events-none"
        aria-hidden="true"
      >
        {Array.from({length: BAR_COUNT}).map((_, i) => {
          const angle = (i / BAR_COUNT) * 360;
          const wave = Math.abs(Math.sin(tick / 190 + i * 0.55));
          const extra =
            phase === 'speaking'
              ? 6 + level * 22 * (0.45 + 0.55 * wave)
              : phase === 'listening'
                ? 5 + wave * 12
                : phase === 'thinking'
                  ? 4 + wave * 8
                  : 4;
          const r1 = 104;
          const r2 = r1 + extra;
          const rad = (angle * Math.PI) / 180;
          const x1 = 130 + r1 * Math.cos(rad);
          const y1 = 130 + r1 * Math.sin(rad);
          const x2 = 130 + r2 * Math.cos(rad);
          const y2 = 130 + r2 * Math.sin(rad);
          return (
            <line
              key={i}
              x1={x1}
              y1={y1}
              x2={x2}
              y2={y2}
              stroke={ringColor}
              strokeWidth={phase === 'speaking' ? '3.5' : '2.8'}
              strokeLinecap="round"
              opacity={phase === 'idle' ? 0.38 : 0.88}
            />
          );
        })}
      </svg>

      {/* Stationary centered 3D robot avatar (NO floating hands, NO wobble) */}
      <div
        className="relative w-44 h-44 sm:w-48 sm:h-48 rounded-full overflow-hidden border shadow-2xl"
        style={{
          borderColor: phase === 'idle' ? 'rgba(255,255,255,0.16)' : ringColor,
          backgroundColor: '#0b0305',
        }}
      >
        {!imgFailed ? (
          <img
            src="./robot-avatar.jpg"
            alt="OFF.Ai assistant avatar"
            referrerPolicy="no-referrer"
            onError={() => setImgFailed(true)}
            className="w-full h-full object-cover object-center"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center bg-gradient-to-b from-rose-950 to-black">
            <div className="flex items-center gap-6">
              <span className="w-4 h-4 rounded-full bg-rose-500 shadow-[0_0_16px_#f43f5e]" />
              <span className="w-4 h-4 rounded-full bg-rose-500 shadow-[0_0_16px_#f43f5e]" />
            </div>
          </div>
        )}

        {/* Lip-sync mouth visible ONLY while phase === 'speaking' */}
        {phase === 'speaking' && (
          <div
            className="absolute left-1/2 -translate-x-1/2 flex items-center justify-center pointer-events-none"
            style={{bottom: '28%'}}
            aria-hidden="true"
          >
            {isUrduOrPashto ? (
              // Rounded vowel shape for Urdu / Pashto speech
              <div
                className="rounded-full transition-transform duration-75"
                style={{
                  width: `${14 + level * 14}px`,
                  height: `${10 + level * 18}px`,
                  background: 'radial-gradient(circle, #ffe4e6 0%, #fb7185 55%, #be123c 100%)',
                  boxShadow: '0 0 14px rgba(244,63,94,0.85)',
                  opacity: 0.92,
                }}
              />
            ) : (
              // Wider horizontal waveform bars for English speech
              <div className="flex items-center gap-1">
                {[0.55, 0.9, 1.0, 0.82, 0.52].map((mult, idx) => (
                  <span
                    key={idx}
                    className="rounded-full transition-all duration-75"
                    style={{
                      width: '4px',
                      height: `${Math.max(4, (6 + level * 18) * mult * (0.7 + 0.3 * Math.abs(Math.sin(tick / 90 + idx))))}px`,
                      backgroundColor: '#fda4af',
                      boxShadow: '0 0 10px rgba(244,63,94,0.9)',
                    }}
                  />
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
