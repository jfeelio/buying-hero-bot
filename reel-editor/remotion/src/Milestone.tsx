import React from 'react';
import {AbsoluteFill, Easing, interpolate, random, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {BLUE, GOLD, GREEN, useFonts} from './theme';

// Milestone celebration, made to sit BEHIND the speaker (edit.json "layers" -> layers.py).
//   words:   [{text, t}] headline words, each slams in on its spoken cue
//   number:  {from, to, t, roll} real odometer: each digit column rolls, the last one lands at t + roll
//   label:   small line under the number; confetti: seconds when a burst fires
export type MilestoneProps = {
  dur: number; y: number; titleSize?: number; numSize?: number; labelSize?: number;
  words: {text: string; t: number}[];
  number?: {from: number; to: number; t: number; roll: number; prefix?: string} | null;   // null = no counter
  labelX?: number; label?: string; labelT?: number; confetti?: number[]; pulses?: number[];
};
export const milestoneDefaults: MilestoneProps = {
  dur: 10, y: 222, words: [{text: 'WE', t: 0.5}, {text: 'DID', t: 0.8}, {text: 'IT!', t: 1.05}],
  number: {from: 0, to: 1000706, t: 1.5, roll: 2.4, prefix: '$'}, label: 'IN REVENUE', labelT: 4.2, confetti: [3.9],
};
const CL = {extrapolateLeft: 'clamp', extrapolateRight: 'clamp'} as const;
const COLORS = [GOLD, '#FFFFFF', BLUE, '#FFE9A0', GREEN, GOLD];

const Confetti: React.FC<{at: number; seed: string}> = ({at, seed}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps - at;
  if (t < 0 || t > 4.2) return null;
  return <>
    {Array.from({length: 150}, (_, i) => {
      const r = (k: string) => random(`${seed}-${k}-${i}`);
      const left = i % 2 === 0;
      const delay = r('d') * 0.25;
      const u = t - delay;
      if (u < 0) return null;
      const drag = (1 - Math.exp(-2.1 * u)) / 2.1;            // burst slows in the air, then flutters down
      const vx = (left ? 1 : -1) * (250 + r('vx') * 1500), vy = -(900 + r('vy') * 2100);
      const x = (left ? -30 : 1110) + vx * drag + Math.sin(u * (3 + r('w') * 4) + r('p') * 6) * 22;
      const y = 900 + vy * drag + 330 * u * u * (0.55 + r('g') * 0.6);
      const w = 12 + r('s') * 16, h = r('h') > 0.5 ? w * 0.5 : w * 1.5;
      const op = interpolate(t, [3.3, 4.2], [1, 0], CL);
      return <div key={i} style={{position: 'absolute', left: x, top: y, width: w, height: h, background: COLORS[i % COLORS.length],
        borderRadius: r('c') > 0.75 ? '50%' : 3, opacity: op,
        transform: `rotate(${r('a') * 360 + u * 260 * (r('o') - 0.5)}deg) scaleY(${Math.cos(u * (6 + r('f') * 8))})`}} />;
    })}
  </>;
};

const Odometer: React.FC<{n: NonNullable<MilestoneProps['number']>; size: number}> = ({n, size}) => {
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const digits = String(n.to).split('').map(Number);
  const start = String(n.from).padStart(digits.length, '0').split('').map(Number);
  const H = size * 1.08, cw = size * 0.7;
  const cell: React.CSSProperties = {height: H, lineHeight: `${H}px`, textAlign: 'center'};
  return <div style={{display: 'flex', height: H}}>
    <div style={{...cell, width: cw, color: GOLD}}>{n.prefix ?? '$'}</div>
    {digits.map((d, i) => {
      const s0 = n.t + i * 0.04, s1 = n.t + n.roll * (0.62 + 0.38 * (i / (digits.length - 1)));   // left digits settle first
      const p = interpolate(frame / fps, [s0, s1], [0, 1], {...CL, easing: Easing.out(Easing.cubic)});
      const travel = ((d - start[i] + 10) % 10) + 10 * (1 + i);
      const pos = start[i] + travel * p;
      const fl = Math.floor(pos), fr = pos - fl;
      const fast = p > 0 && p < 0.75;
      return <React.Fragment key={i}>
        <div style={{width: cw, height: H, overflow: 'hidden', position: 'relative'}}>
          {[0, 1].map((k) => <div key={k} style={{...cell, position: 'absolute', top: (k - fr) * H, width: cw,
            filter: fast ? 'blur(1.5px)' : 'none'}}>{(fl + k) % 10}</div>)}
        </div>
        {(digits.length - 1 - i) % 3 === 0 && i < digits.length - 1
          ? <div style={{...cell, width: size * 0.3}}>,</div> : null}
      </React.Fragment>;
    })}
  </div>;
};

export const Milestone: React.FC<MilestoneProps> = (p) => {
  useFonts();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps, durF = Math.round(p.dur * fps);
  const out = interpolate(frame, [durF - 8, durF], [1, 0], CL);
  const tSize = p.titleSize ?? 150, nSize = p.numSize ?? 112;
  const land = p.number ? p.number.t + p.number.roll : 0;
  const flash = p.number ? interpolate(t, [land - 0.05, land + 0.05, land + 0.7], [0, 1, 0], CL) : 0;
  const pulse = 1 + (p.pulses ?? []).concat(p.number ? [land] : [])
    .reduce((a, q) => a + (t >= q ? 0.09 * Math.exp(-(t - q) * 6) * Math.cos((t - q) * 16) : 0), 0);
  const nIn = p.number ? spring({frame: frame - Math.round((p.number.t - 0.15) * fps), fps, config: {damping: 13, stiffness: 180}}) : 0;
  const lIn = spring({frame: frame - Math.round((p.labelT ?? land) * fps), fps, config: {damping: 14, stiffness: 170}});
  return <AbsoluteFill style={{opacity: out}}>
    {(p.confetti ?? []).map((c, i) => <Confetti key={i} at={c} seed={`c${i}`} />)}
    <div style={{position: 'absolute', top: p.y, left: 0, right: 0, display: 'flex', flexDirection: 'column', alignItems: 'center'}}>
      {p.words.length ? <div style={{display: 'flex', gap: tSize * 0.22, fontFamily: 'Anton', fontSize: tSize, lineHeight: 1.08, color: 'white',
        textShadow: '0 6px 0 rgba(0,0,0,0.75), 0 10px 40px rgba(0,0,0,0.65)'}}>
        {p.words.map((w, i) => {
          const s = spring({frame: frame - Math.round(w.t * fps), fps, config: {damping: 11, stiffness: 230}});
          return <span key={i} style={{display: 'inline-block', opacity: Math.min(1, s * 2),
            transform: `scale(${2.1 - 1.1 * s}) rotate(${(1 - s) * -7}deg)`}}>{w.text}</span>;
        })}
      </div> : null}
      {p.number ? <div style={{fontFamily: 'MontBlack', fontSize: nSize, color: GOLD, opacity: Math.min(1, nIn * 1.5), marginTop: -2,
        filter: `drop-shadow(0 5px 0 rgba(0,0,0,0.85)) drop-shadow(0 0 ${14 + 36 * flash}px ${GOLD}${flash > 0.3 ? 'FF' : '88'})`,
        transform: `scale(${(0.7 + 0.3 * nIn) * pulse})`}}><Odometer n={p.number} size={nSize} /></div> : null}
      {p.label ? <div style={{fontFamily: 'MontBlack', fontSize: p.labelSize ?? 30, letterSpacing: 3, color: 'white', opacity: lIn, background: 'rgba(10,12,16,0.88)', padding: '5px 20px', borderRadius: 14,
        marginLeft: p.labelX ?? 0, transform: `translateY(${(1 - lIn) * -14}px)`, textShadow: '0 3px 0 rgba(0,0,0,0.8), 0 0 16px rgba(0,0,0,0.8)'}}>{p.label}</div> : null}
    </div>
  </AbsoluteFill>;
};
