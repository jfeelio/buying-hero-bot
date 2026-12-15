import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {BLUE, GREEN, RED, GOLD, easeOut, fadeInOut, useFonts} from './theme';

// Paid-ad graphics. All sit in one band (top: y) between his chin and the ad UI (bottom ~35% of the frame).

// AdGrid: 2-column tiles that pop in on their spoken cue. item: {text, t, mark?: 'x'|'check', num?: 11126}
type Item = {text: string; t: number; mark?: 'x' | 'check'; num?: number; wide?: boolean};
export type GridProps = {dur: number; y: number; items: Item[]; title?: string};  // title: red pill above the tiles (tiles get shorter)
export const gridDefaults: GridProps = {dur: 5, y: 965, items: [
  {text: 'CALLS', num: 11126, t: 0.2}, {text: 'TEXTS', num: 32749, t: 0.7},
  {text: 'LEADS', num: 1294, t: 1.2}, {text: 'SCRIPTS', mark: 'check', t: 1.7}]};
const tile: React.CSSProperties = {height: 124, borderRadius: 22, background: 'rgba(10,12,16,0.92)', display: 'flex',
  alignItems: 'center', boxSizing: 'border-box', boxShadow: '0 12px 30px rgba(0,0,0,0.45)'};

export const AdGrid: React.FC<GridProps> = (p) => {
  useFonts();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  return (
    <AbsoluteFill style={{opacity: 1 - easeOut(frame, Math.round(p.dur * fps) - 5, 5)}}>
      {p.title ? <div style={{position: 'absolute', top: p.y - 30, left: 70, background: RED, color: 'white', fontFamily: 'MontBlack', fontSize: 40, padding: '8px 28px', borderRadius: 18,
        transform: `scale(${0.7 + 0.3 * spring({frame, fps, config: {damping: 12, stiffness: 200}})})`, transformOrigin: 'left center'}}>{p.title}</div> : null}
      <div style={{position: 'absolute', top: p.title ? p.y + 46 : p.y, left: 70, width: 940, display: 'grid', gridTemplateColumns: 'minmax(0,1fr) minmax(0,1fr)', gap: 16}}>
        {p.items.map((it, i) => {
          const f0 = Math.round(it.t * fps);
          const s = spring({frame: frame - f0, fps, config: {damping: 13, stiffness: 210}});
          const c = it.mark === 'x' ? RED : it.mark === 'check' ? GREEN : BLUE;
          return (
            <div key={i} style={{...tile, height: p.title ? 104 : 124, gridColumn: it.wide ? 'span 2' : undefined, border: `4px solid ${c}`, padding: '0 22px',
              gap: 16, justifyContent: it.num ? 'center' : 'flex-start', opacity: frame < f0 ? 0 : Math.min(1, s * 1.6),
              transform: `scale(${0.7 + 0.3 * s})`}}>
              {it.mark ? <svg width={50} height={50} viewBox="0 0 24 24" fill="none" stroke={c} strokeWidth={4.2} strokeLinecap="round" strokeLinejoin="round" style={{flexShrink: 0}}>
                {it.mark === 'x' ? <path d="M5 5 L19 19 M19 5 L5 19" /> : <path d="M3 13 L9 19 L21 5" />}</svg> : null}
              {it.num ? <span style={{fontFamily: 'MontBlack', fontSize: 66, color: GOLD, fontVariantNumeric: 'tabular-nums'}}>
                {Math.round(it.num * easeOut(frame, f0, 20)).toLocaleString('en-US')}</span> : null}
              <span style={{fontFamily: 'MontBlack', fontSize: it.num ? 38 : 40, lineHeight: 1.02, color: 'white'}}>{it.text}</span>
            </div>
          );
        })}
      </div>
    </AbsoluteFill>
  );
};

// AskBar: a search box; each question types itself out on its cue. Shows questions only, never made-up answers.
export type AskProps = {dur: number; y: number; title: string; qs: {text: string; t: number; len?: number}[]};
export const askDefaults: AskProps = {dur: 6, y: 965, title: 'ASK OUR AI', qs: [{text: 'Which mailers work?', t: 0.5}, {text: 'Where did we drop the ball?', t: 3}]};
export const AskBar: React.FC<AskProps> = (p) => {
  useFonts();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const box = spring({frame, fps, config: {damping: 14, stiffness: 170}});
  const q = [...p.qs].reverse().find((x) => frame >= Math.round(x.t * fps));
  const k = q ? (frame - q.t * fps) / ((q.len ?? 0.7) * fps) : 0;
  const txt = q ? q.text.slice(0, Math.ceil(Math.min(1, k) * q.text.length)) : '';
  return (
    <AbsoluteFill style={{opacity: fadeInOut(frame, Math.round(p.dur * fps), 5)}}>
      <div style={{position: 'absolute', top: p.y, left: 70, width: 940, transform: `scale(${0.85 + 0.15 * box})`}}>
        <div style={{display: 'inline-block', background: BLUE, color: 'white', fontFamily: 'MontBlack', fontSize: 40, padding: '10px 30px', borderRadius: 18, marginBottom: 14}}>{p.title}</div>
        <div style={{height: 150, borderRadius: 34, background: 'white', border: `6px solid ${BLUE}`, boxSizing: 'border-box', display: 'flex', alignItems: 'center', gap: 22,
          padding: '0 30px', boxShadow: '0 14px 40px rgba(0,0,0,0.5)'}}>
          <svg width={56} height={56} viewBox="0 0 24 24" fill="none" stroke={BLUE} strokeWidth={3.4} strokeLinecap="round" style={{flexShrink: 0}}><circle cx="10.5" cy="10.5" r="7" /><path d="M16 16 L21.5 21.5" /></svg>
          <span style={{fontFamily: 'MontXB', fontSize: 46, lineHeight: 1.1, color: '#10151c'}}>{txt}
            <span style={{opacity: Math.floor(frame / 9) % 2 ? 0 : 1, color: BLUE}}>|</span></span>
        </div>
      </div>
    </AbsoluteFill>
  );
};

// AdCta: title + fact chips that land on cue, then a pulsing button pointing at the ad's real button below.
export type CtaProps = {dur: number; y: number; title?: string; chips?: {text: string; t: number}[]; button: string; bt: number};
export const ctaDefaults: CtaProps = {dur: 8, y: 955, title: 'FOUNDERS GROUP', chips: [{text: '25 SEATS', t: 0.6}, {text: 'FEBRUARY 2027', t: 1.4}], button: 'TAP BELOW TO APPLY', bt: 3};
export const AdCta: React.FC<CtaProps> = (p) => {
  useFonts();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const sp = (t: number) => spring({frame: frame - Math.round(t * fps), fps, config: {damping: 12, stiffness: 190}});
  const bf = Math.round(p.bt * fps);
  const b = sp(p.bt);
  return (
    <AbsoluteFill style={{opacity: easeOut(frame, 0, 4)}}>
      <div style={{position: 'absolute', top: p.y, left: 70, width: 940, textAlign: 'center'}}>
        {p.title ? <div style={{fontFamily: 'MontBlack', fontSize: 82, lineHeight: 1, color: 'white', WebkitTextStroke: '10px black', paintOrder: 'stroke fill',
          transform: `scale(${0.8 + 0.2 * sp(0)})`}}>{p.title}</div> : null}
        {p.chips?.length ? <div style={{display: 'flex', justifyContent: 'center', gap: 18, marginTop: 16}}>
          {p.chips.map((c, i) => <div key={i} style={{fontFamily: 'MontBlack', fontSize: 42, color: '#10151c', background: GOLD, borderRadius: 18, padding: '10px 26px',
            opacity: frame < c.t * fps ? 0 : 1, transform: `scale(${0.7 + 0.3 * sp(c.t)})`}}>{c.text}</div>)}</div> : null}
        {frame >= bf ? <div style={{display: 'inline-flex', alignItems: 'center', gap: 20, marginTop: p.title ? 18 : 0, background: BLUE, color: 'white', fontFamily: 'MontBlack', fontSize: 50,
          padding: '16px 40px', borderRadius: 24, border: '4px solid white', boxSizing: 'border-box', transform: `scale(${(0.7 + 0.3 * b) * (1 + 0.02 * Math.sin((frame - bf) / 5))})`}}>
          {p.button}
          <svg width={48} height={48} viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth={4.2} strokeLinecap="round" strokeLinejoin="round"
            style={{transform: `translateY(${Math.sin((frame - bf) / 4) * 5}px)`}}><path d="M12 3 V20 M4.5 13 L12 20.5 L19.5 13" /></svg>
        </div> : null}
      </div>
    </AbsoluteFill>
  );
};
