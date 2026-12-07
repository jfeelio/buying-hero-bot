import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {BLUE, GREEN, GOLD, PANEL, fadeInOut, useFonts} from './theme';

type Line = {text: string; color?: 'white' | 'blue' | 'green' | 'gold'; size?: number; t?: number};  // t: seconds when this line pops in (default: staggered)
export type CardProps = {dur: number; y: number; lines: Line[]; panel?: boolean; stagger?: number;
  anchor?: 'center' | 'top';  // top: y is the card's top edge and it grows downward (lines never jump up)
  x?: number; maxW?: number};  // x: centre px of the card (default: frame centre); maxW: card max width (default 960)

export const cardDefaults: CardProps = {
  dur: 3, y: 330, panel: true, stagger: 0.18,
  lines: [{text: '$826,706 SO FAR', size: 70}, {text: '$173,294 TO GO', color: 'gold', size: 90}],
};
const COLORS = {white: 'white', blue: BLUE, green: GREEN, gold: GOLD};

/** Headline card: each line springs in, staggered. Centered on y. */
export const Card: React.FC<CardProps> = (p) => {
  useFonts();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const opacity = fadeInOut(frame, Math.round(p.dur * fps), 6);
  const box = spring({frame, fps, config: {damping: 14, stiffness: 160}});
  return (
    <AbsoluteFill style={{opacity}}>
      <div style={{position: 'absolute', left: p.x !== undefined ? p.x - (p.maxW ?? 960) / 2 : 0,
                   right: p.x !== undefined ? undefined : 0, width: p.x !== undefined ? (p.maxW ?? 960) : undefined, top: p.y, transform: p.anchor === 'top' ? 'none' : 'translateY(-50%)',
                   display: 'flex', justifyContent: 'center'}}>
        <div style={{padding: p.panel ? '26px 44px' : 0, borderRadius: 30, maxWidth: p.maxW ?? 960,
                     background: p.panel ? PANEL : 'transparent', border: p.panel ? `5px solid ${BLUE}` : 'none',
                     boxShadow: p.panel ? '0 16px 44px rgba(0,0,0,0.55)' : 'none', textAlign: 'center',
                     transform: `scale(${0.85 + 0.15 * box})`, transformOrigin: p.anchor === 'top' ? 'top center' : 'center'}}>
          {p.lines.map((l, i) => {
            if (l.t !== undefined && frame < Math.round(l.t * fps)) return null;   // card grows line by line
            const s = spring({frame: frame - Math.round((l.t ?? i * (p.stagger ?? 0.18)) * fps), fps,
                              config: {damping: 11, stiffness: 190}});
            return (
              <div key={i} style={{fontFamily: 'MontBlack', fontSize: l.size ?? 80, lineHeight: 1.12,
                                   color: COLORS[l.color ?? 'white'], opacity: Math.min(1, s * 1.4),
                                   transform: `translateY(${(1 - s) * 30}px) scale(${0.8 + 0.2 * s})`,
                                   textShadow: p.panel ? 'none' : '0 5px 0 #000', WebkitTextStroke: p.panel ? '0' : '3px black'}}>
                {l.text}
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
