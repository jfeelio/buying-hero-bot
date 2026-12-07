import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {BLUE, GOLD, fadeInOut, useFonts} from './theme';

// "Doing the math" meme: equations pop in around the speaker's head and drift/rotate while he thinks.
type Item = {text: string; x: number; y: number; t: number; size?: number; color?: 'white' | 'blue' | 'gold'; rot?: number};
export type MathFloatProps = {dur: number; items: Item[]};

export const mathDefaults: MathFloatProps = {
  dur: 3,
  items: [
    {text: '$1,000,000', x: 540, y: 300, t: 0, size: 72},
    {text: '− $826,706', x: 830, y: 820, t: 0.3, size: 52},
    {text: '− $70,816', x: 300, y: 380, t: 0.6, size: 52},
    {text: '÷ 3 WEEKS', x: 820, y: 560, t: 0.9, size: 46, color: 'gold'},
    {text: '= ?', x: 850, y: 960, t: 1.3, size: 80, color: 'blue'},
  ],
};
const COLORS = {white: 'white', blue: BLUE, gold: GOLD};

export const MathFloat: React.FC<MathFloatProps> = (p) => {
  useFonts();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const opacity = fadeInOut(frame, Math.round(p.dur * fps), 6);
  return (
    <AbsoluteFill style={{opacity}}>
      {p.items.map((it, i) => {
        const f0 = Math.round(it.t * fps);
        if (frame < f0) return null;
        const s = spring({frame: frame - f0, fps, config: {damping: 10, stiffness: 170}});
        const k = frame / fps;
        const dx = Math.sin(k * 1.7 + i * 1.9) * 14, dy = Math.cos(k * 1.3 + i * 2.3) * 12;
        const rot = (it.rot ?? (i % 2 ? 7 : -6)) + Math.sin(k * 1.1 + i) * 4;
        return (
          <div key={i} style={{position: 'absolute', left: it.x + dx, top: it.y + dy,
                               transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${0.4 + 0.6 * s})`,
                               opacity: Math.min(1, s * 1.3) * 0.95, whiteSpace: 'nowrap',
                               fontFamily: 'MontBlack', fontSize: it.size ?? 56, color: COLORS[it.color ?? 'white'],
                               WebkitTextStroke: '3px black', textShadow: '0 6px 16px rgba(0,0,0,0.6)'}}>
            {it.text}
          </div>
        );
      })}
    </AbsoluteFill>
  );
};
