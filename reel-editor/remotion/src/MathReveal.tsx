import React from 'react';
import {AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {BLUE, GOLD, fadeInOut, money, useFonts} from './theme';

// "Doing the math" -> reveal. Equations float around the speaker's head; at revealT they fly into one point,
// a big counter ticks down from `from` to `to` and slams in (gold, punch + ring burst), then the label and a pill.
type Item = {text: string; x: number; y: number; t: number; size?: number; color?: 'white' | 'blue' | 'gold'; rot?: number};
export type MathRevealProps = {dur: number; items: Item[]; revealT: number; countDur?: number; from: number; to: number;
  x?: number; y?: number; size?: number; label?: string; pill?: string; pillT?: number; pillX?: number; pillY?: number};

export const mathRevealDefaults: MathRevealProps = {
  dur: 6.8, revealT: 2.55, countDur: 1.3, from: 1000000, to: 102478, x: 540, y: 330, size: 160,
  label: 'TO GO', pill: '3 WEEKS LEFT', pillT: 4.86,
  items: [
    {text: '$1,000,000', x: 560, y: 330, t: 0, size: 86},
    {text: '− $826,706', x: 830, y: 800, t: 0.35, size: 62},
    {text: '− $70,816', x: 290, y: 400, t: 0.7, size: 62, color: 'gold'},
    {text: '÷ 3 WEEKS', x: 820, y: 580, t: 1.05, size: 62},
    {text: '= ?', x: 860, y: 960, t: 1.4, size: 100, color: 'blue'},
  ],
};
const COLORS = {white: 'white', blue: BLUE, gold: GOLD};
const clamp = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;

export const MathReveal: React.FC<MathRevealProps> = (p) => {
  useFonts();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const k = frame / fps;
  const cx = p.x ?? 540, cy = p.y ?? 330, size = p.size ?? 160;
  const fR = Math.round(p.revealT * fps), fLand = Math.round((p.revealT + (p.countDur ?? 1.3)) * fps);
  const opacity = fadeInOut(frame, Math.round(p.dur * fps), 6);
  const gather = interpolate(frame, [fR, fR + 9], [0, 1], {...clamp, easing: Easing.in(Easing.cubic)});

  // counter: eases down from `from` to `to`, lands on fLand
  const cnt = interpolate(frame, [fR + 4, fLand], [0, 1], {...clamp, easing: Easing.out(Easing.cubic)});
  const value = p.from + (p.to - p.from) * cnt;
  const landed = frame >= fLand;
  const pop = spring({frame: frame - (fR + 4), fps, config: {damping: 12, stiffness: 180}});
  const slam = landed ? spring({frame: frame - fLand, fps, config: {damping: 7, stiffness: 260}}) : 0;
  const scale = (0.6 + 0.4 * pop) * (landed ? 1.14 - 0.14 * slam : 1);
  const shake = landed && frame - fLand < 8 ? Math.sin((frame - fLand) * 2.6) * (8 - (frame - fLand)) * 1.6 : 0;
  const ring = interpolate(frame, [fLand, fLand + 16], [0, 1], clamp);
  const labelS = spring({frame: frame - fLand - 4, fps, config: {damping: 11, stiffness: 190}});
  const pillF = Math.round((p.pillT ?? 99) * fps);
  const pillS = spring({frame: frame - pillF, fps, config: {damping: 10, stiffness: 200}});

  return (
    <AbsoluteFill style={{opacity}}>
      {/* soft dark halo behind the reveal so it reads on the green wall */}
      {frame >= fR && (
        <div style={{position: 'absolute', left: cx - 560, top: cy - 230, width: 1120, height: 520,
                     background: 'radial-gradient(ellipse at center, rgba(0,0,0,0.55) 0%, rgba(0,0,0,0.25) 45%, rgba(0,0,0,0) 70%)',
                     opacity: Math.min(1, pop * 1.2)}} />
      )}
      {p.items.map((it, i) => {
        const f0 = Math.round(it.t * fps);
        if (frame < f0 || gather >= 1) return null;
        const s = spring({frame: frame - f0, fps, config: {damping: 10, stiffness: 170}});
        const dx = Math.sin(k * 1.7 + i * 1.9) * 14, dy = Math.cos(k * 1.3 + i * 2.3) * 12;
        const x = it.x + dx + (cx - it.x - dx) * gather, y = it.y + dy + (cy - it.y - dy) * gather;
        const rot = ((it.rot ?? (i % 2 ? 7 : -6)) + Math.sin(k * 1.1 + i) * 4) * (1 - gather);
        return (
          <div key={i} style={{position: 'absolute', left: x, top: y, whiteSpace: 'nowrap',
                               transform: `translate(-50%,-50%) rotate(${rot}deg) scale(${(0.4 + 0.6 * s) * (1 - 0.7 * gather)})`,
                               opacity: Math.min(1, s * 1.3) * 0.95 * (1 - gather),
                               fontFamily: 'MontBlack', fontSize: it.size ?? 56, color: COLORS[it.color ?? 'white'],
                               WebkitTextStroke: '3px black', textShadow: '0 6px 16px rgba(0,0,0,0.6)'}}>
            {it.text}
          </div>
        );
      })}
      {landed && ring < 1 && (
        <div style={{position: 'absolute', left: cx, top: cy, width: 900 * ring + 200, height: 360 * ring + 80,
                     transform: 'translate(-50%,-50%)', borderRadius: '50%', border: `${10 * (1 - ring)}px solid ${GOLD}`,
                     opacity: 1 - ring}} />
      )}
      {frame >= fR + 4 && (
        <div style={{position: 'absolute', left: cx + shake, top: cy, whiteSpace: 'nowrap',
                     transform: `translate(-50%,-50%) scale(${scale})`, fontFamily: 'MontBlack', fontSize: size,
                     fontVariantNumeric: 'tabular-nums', color: landed ? GOLD : 'white', WebkitTextStroke: '5px black',
                     textShadow: landed ? `0 0 40px rgba(255,210,60,${0.7 - 0.4 * slam}), 0 8px 0 #000` : '0 8px 0 #000'}}>
          {money(landed ? p.to : value)}
        </div>
      )}
      {landed && p.label && (
        <div style={{position: 'absolute', left: cx, top: cy + size * 0.78, transform: `translate(-50%,-50%) scale(${0.6 + 0.4 * labelS})`,
                     opacity: Math.min(1, labelS * 1.4), display: 'flex', alignItems: 'center', whiteSpace: 'nowrap',
                     fontFamily: 'MontBlack', fontSize: size * 0.46, color: 'white', WebkitTextStroke: '3px black', textShadow: '0 5px 0 #000'}}>
          <span>{p.label}</span>
          {/* suffix slides open in gold at pillT (e.g. "TO GO" -> "TO GO IN 3 WEEKS"); the row re-centres smoothly */}
          {p.pill && (
            <span style={{display: 'inline-block', overflow: 'hidden', maxWidth: `${pillS * 1000}px`, color: GOLD,
                          transform: `scale(${0.7 + 0.3 * pillS})`, transformOrigin: 'left center'}}>
              &nbsp;{p.pill}
            </span>
          )}
        </div>
      )}
    </AbsoluteFill>
  );
};
