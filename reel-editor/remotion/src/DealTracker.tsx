import React from 'react';
import {AbsoluteFill, interpolateColors, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {BLUE, GOLD, GREEN, PANEL, RED, fadeInOut, useFonts} from './theme';

// Obstacle tracker: problems land as red X rows when he says them, then flip to green checks when he solves them.
//   rows: [{text, t, okT, ok?}]  t = appears, okT = flips green (text changes to `ok`); stampT/stamp = final gold stamp line
export type TrackerProps = {dur: number; y: number; title: string; left?: number; right?: number; rowH?: number; size?: number;
  rows: {text: string; t: number; okT?: number; ok?: string}[]; stamp?: string; stampT?: number};
export const trackerDefaults: TrackerProps = {
  dur: 10, y: 225, title: 'THE DEAL THAT DID IT',
  rows: [{text: 'NO ACCESS INSIDE', t: 1, okT: 6}, {text: '2 EXPIRED PERMITS', t: 2, okT: 5, ok: 'PERMITS CLOSED'}],
  stamp: 'CLOSED', stampT: 7,
};

export const DealTracker: React.FC<TrackerProps> = (p) => {
  useFonts();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const at = (t: number, damping = 13, stiffness = 180) => spring({frame: frame - Math.round(t * fps), fps, config: {damping, stiffness}});
  const rowH = p.rowH ?? 68, size = p.size ?? 38, L = p.left ?? 130, R = p.right ?? 130;
  const grown = p.rows.reduce((a, r) => a + at(r.t, 20), 0);
  const st = p.stampT !== undefined ? at(p.stampT, 10, 230) : 0;
  return <AbsoluteFill style={{opacity: fadeInOut(frame, Math.round(p.dur * fps), 7)}}>
    <div style={{position: 'absolute', top: p.y, left: L, right: R, height: 66 + grown * rowH + (grown > 0.05 ? 12 : 0), borderRadius: 28, background: PANEL,
      border: `4px solid ${st > 0.5 ? GREEN : BLUE}`, boxShadow: '0 16px 44px rgba(0,0,0,0.5)', overflow: 'hidden'}}>
      <div style={{height: 62, lineHeight: '64px', textAlign: 'center', fontFamily: 'MontBlack', fontSize: 31, letterSpacing: 3, color: GOLD}}>{p.title}</div>
      {p.rows.map((r, i) => {
        if (frame < Math.round(r.t * fps)) return null;
        const s = at(r.t), k = r.okT !== undefined ? at(r.okT, 10, 220) : 0, ok = k > 0.5;
        return <div key={i} style={{position: 'absolute', top: 62 + i * rowH, left: 34, right: 24, height: rowH, display: 'flex', alignItems: 'center', gap: 22,
          opacity: Math.min(1, s * 1.5) * (st > 0.5 ? 0.25 : 1), transform: `translateX(${(1 - s) * -60}px)`}}>
          <div style={{width: 48, height: 48, borderRadius: 24, background: interpolateColors(Math.min(1, Math.max(0, k)), [0, 1], [RED, GREEN]), display: 'flex',
            alignItems: 'center', justifyContent: 'center', flexShrink: 0, transform: `scale(${1 + 0.5 * k * (1 - Math.min(1, k)) * 4})`}}>
            <svg width="30" height="30" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="4.5" strokeLinecap="round" strokeLinejoin="round">
              {ok ? <path d="M4 12.5l5.5 5.5L20 6.5" /> : <path d="M5 5l14 14M19 5L5 19" />}</svg>
          </div>
          <div style={{fontFamily: 'MontBlack', fontSize: size, color: 'white', whiteSpace: 'nowrap'}}>{ok ? r.ok ?? r.text : r.text}</div>
        </div>;
      })}
      {st > 0.01 ? <div style={{position: 'absolute', top: 62, left: 0, right: 0, bottom: 8, display: 'flex', alignItems: 'center', justifyContent: 'center'}}>
        <div style={{fontFamily: 'Anton', fontSize: 108, lineHeight: 1.15, padding: '0 34px', color: GREEN, border: `9px solid ${GREEN}`, borderRadius: 18, background: 'rgba(10,12,16,0.82)',
          letterSpacing: 5, opacity: Math.min(1, st * 2), transform: `rotate(-5deg) scale(${2 - st})`}}>{p.stamp}</div>
      </div> : null}
    </div>
  </AbsoluteFill>;
};
