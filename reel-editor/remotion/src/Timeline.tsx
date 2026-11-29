import React from 'react';
import {AbsoluteFill, spring, useCurrentFrame, useVideoConfig} from 'remotion';
import {BLUE, GREEN, GOLD, PANEL, fadeInOut, useFonts} from './theme';

type Row = {t: number; time: string; label: string; kind?: 'call' | 'text' | 'email' | 'win'; badge?: string};
export type TimelineProps = {dur: number; y: number; title?: string; rows: Row[]; w?: number; x?: number};  // x = panel left (default centred)

export const timelineDefaults: TimelineProps = {
  dur: 6, y: 760, title: 'SPEED TO LEAD',
  rows: [{t: 0.3, time: '9:39', label: 'CALL', kind: 'call'}, {t: 1.2, time: '9:41', label: '2 MORE CALLS', kind: 'call'},
         {t: 2.1, time: '9:45', label: 'CONNECTED', kind: 'win', badge: '6 MIN'}],
};
const DOT = {call: BLUE, text: '#8E7CFF', email: '#8E7CFF', win: GREEN};

/** Call-log timeline: a dark panel whose rows (time · what happened) slide in on their spoken cue.
 *  y = panel top. The 'win' row is green with an optional badge (e.g. "6 MIN"). */
export const Timeline: React.FC<TimelineProps> = (p) => {
  useFonts();
  const frame = useCurrentFrame();
  const {fps} = useVideoConfig();
  const opacity = fadeInOut(frame, Math.round(p.dur * fps), 6);
  const box = spring({frame, fps, config: {damping: 14, stiffness: 160}});
  const shown = p.rows.filter((r) => frame >= Math.round(r.t * fps));
  return (
    <AbsoluteFill style={{opacity}}>
      <div style={{position: 'absolute', top: p.y, left: p.x ?? 0, right: p.x === undefined ? 0 : undefined, display: 'flex', justifyContent: 'center'}}>
        <div style={{width: p.w ?? 820, background: PANEL, border: `5px solid ${BLUE}`, borderRadius: 30, padding: '24px 36px 18px',
                     boxShadow: '0 16px 44px rgba(0,0,0,0.55)', transform: `scale(${0.88 + 0.12 * box})`, transformOrigin: 'top center'}}>
          {p.title && <div style={{fontFamily: 'MontBlack', fontSize: 40, color: GOLD, letterSpacing: 2, textAlign: 'center',
                                   marginBottom: 10}}>{p.title}</div>}
          {shown.map((r, i) => {
            const s = spring({frame: frame - Math.round(r.t * fps), fps, config: {damping: 12, stiffness: 200}});
            const win = r.kind === 'win';
            const c = DOT[r.kind ?? 'call'];
            return (
              <div key={i} style={{display: 'flex', alignItems: 'center', gap: 22, padding: '9px 0',
                                   opacity: Math.min(1, s * 1.5), transform: `translateX(${(1 - s) * -60}px)`}}>
                <div style={{width: 26, height: 26, borderRadius: 13, background: c, flexShrink: 0,
                             boxShadow: win ? `0 0 18px ${GREEN}` : 'none'}} />
                <div style={{fontFamily: 'MontBlack', fontSize: win ? 52 : 46, color: win ? GREEN : 'white', width: 180, whiteSpace: 'nowrap',
                             fontVariantNumeric: 'tabular-nums'}}>{r.time}</div>
                <div style={{fontFamily: 'MontXB', fontSize: win ? 42 : 38, color: win ? GREEN : 'rgba(255,255,255,0.9)', flex: 1, whiteSpace: 'nowrap'}}>
                  {r.label}</div>
                {r.badge && <div style={{fontFamily: 'MontBlack', fontSize: 34, color: '#04130A', background: GREEN,
                                         borderRadius: 999, padding: '6px 18px', whiteSpace: 'nowrap', flexShrink: 0, transform: `scale(${s})`}}>{r.badge}</div>}
              </div>
            );
          })}
        </div>
      </div>
    </AbsoluteFill>
  );
};
