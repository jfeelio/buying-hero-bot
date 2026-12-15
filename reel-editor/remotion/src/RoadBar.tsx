import React from 'react';
import {AbsoluteFill, Easing, interpolate, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {BLUE, GOLD, PANEL, fadeInOut, useFonts} from './theme';

// Progress bar that finally crosses its finish line. fill from->to (0-1) over [t, t+len]; `done` replaces the title on arrival.
export type RoadBarProps = {dur: number; y: number; title: string; done: string; from: number; t: number; len: number; left?: number; right?: number};
export const roadDefaults: RoadBarProps = {dur: 5, y: 260, title: 'ROAD TO $1M', done: '$1M CROSSED', from: 0.95, t: 0.8, len: 1};
export const RoadBar: React.FC<RoadBarProps> = (p) => {
  useFonts();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const t = frame / fps, end = p.t + p.len;
  const f = interpolate(t, [p.t, end], [p.from, 1], {extrapolateLeft: 'clamp', extrapolateRight: 'clamp', easing: Easing.inOut(Easing.cubic)});
  const hit = spring({frame: frame - Math.round(end * fps), fps, config: {damping: 9, stiffness: 200}});
  const done = t >= end, L = p.left ?? 130, R = p.right ?? 130, c = done ? GOLD : BLUE;
  return <AbsoluteFill style={{opacity: fadeInOut(frame, Math.round(p.dur * fps), 7)}}>
    <div style={{position: 'absolute', top: p.y, left: L, right: R, height: 196, borderRadius: 30, background: PANEL, border: `4px solid ${c}`,
      boxShadow: done ? `0 0 50px ${GOLD}88` : '0 16px 44px rgba(0,0,0,0.5)', transform: `scale(${done ? 0.94 + 0.06 * hit : 1})`}}>
      <div style={{textAlign: 'center', marginTop: 20, fontFamily: 'MontBlack', fontSize: 62, lineHeight: 1.2, color: done ? GOLD : 'white'}}>{done ? p.done : p.title}</div>
      <div style={{position: 'absolute', left: 40, right: 40, bottom: 34, height: 34, borderRadius: 17, background: 'rgba(255,255,255,0.15)', overflow: 'hidden'}}>
        <div style={{width: `${f * 100}%`, height: '100%', borderRadius: 17, background: c, boxShadow: `0 0 24px ${c}`}} />
      </div>
    </div>
  </AbsoluteFill>;
};
