import type { ButtonHTMLAttributes, CSSProperties, ReactNode } from 'react';
import { Link } from 'react-router-dom';
import { fmtPct } from '../pet/engine';
import type { Mood } from '../pet/species';
import { changeTone, MOOD_NAME, MOOD_TONE } from '../pet/tone';
import './ui.css';

type Variant = 'primary' | 'dark' | 'light' | 'mint' | 'ghost';
type Size = 'sm' | 'md' | 'lg';

function btnClass(variant: Variant, size: Size, block?: boolean) {
  return ['btn', variant !== 'light' && `btn--${variant}`, size !== 'md' && `btn--${size}`, block && 'btn--block'].filter(Boolean).join(' ');
}

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  block?: boolean;
}

export function Button({ variant = 'light', size = 'md', block, className, type = 'button', ...rest }: ButtonProps) {
  return <button type={type} className={`${btnClass(variant, size, block)} ${className ?? ''}`} {...rest} />;
}

interface LinkButtonProps {
  to: string;
  variant?: Variant;
  size?: Size;
  block?: boolean;
  children: ReactNode;
  external?: boolean;
}

export function LinkButton({ to, variant = 'light', size = 'md', block, children, external }: LinkButtonProps) {
  const cls = btnClass(variant, size, block);
  if (external) {
    return (
      <a className={cls} href={to} target="_blank" rel="noreferrer">
        {children}
      </a>
    );
  }
  return (
    <Link className={cls} to={to}>
      {children}
    </Link>
  );
}

export function Card({
  children,
  shadow,
  dark,
  flat,
  style,
  className,
  id,
}: {
  children: ReactNode;
  id?: string;
  shadow?: 'sm' | 'lg' | boolean;
  dark?: boolean;
  /** A tile: 2px line and no shadow. */
  flat?: boolean;
  style?: CSSProperties;
  className?: string;
}) {
  const cls = ['card', shadow === 'lg' ? 'card--shadow-lg' : shadow ? 'card--shadow' : '', dark ? 'card--dark' : '', flat ? 'card--flat' : '', className ?? '']
    .filter(Boolean)
    .join(' ');
  return (
    <div id={id} className={cls} style={style}>
      {children}
    </div>
  );
}

export function Sticker({ children, tilt = -3, bg, color, style }: { children: ReactNode; tilt?: number; bg?: string; color?: string; style?: CSSProperties }) {
  return (
    <span className="sticker" style={{ transform: `rotate(${tilt}deg)`, background: bg, color, ...style }}>
      {children}
    </span>
  );
}

export function Chip({ children, bg, dot, style }: { children: ReactNode; bg?: string; dot?: string; style?: CSSProperties }) {
  return (
    <span className="chip" style={{ background: bg, ...style }}>
      {dot && <span className="dot" style={{ background: dot }} aria-hidden="true" />}
      {children}
    </span>
  );
}

/** A pet's mood as a badge: a dot in the mood's colour, or the whole badge in it when `filled`. */
export function MoodBadge({ mood, filled, label }: { mood: Mood; filled?: boolean; label?: string }) {
  return (
    <Chip bg={filled ? MOOD_TONE[mood] : undefined} dot={filled ? undefined : MOOD_TONE[mood]}>
      {label ?? MOOD_NAME[mood]}
    </Chip>
  );
}

/** A % change in green or red, with tabular figures. */
export function Change({ pct, suffix, className }: { pct: number | null | undefined; suffix?: string; className?: string }) {
  const tone = changeTone(pct);
  return (
    <span className={['num', tone === 'flat' ? '' : tone, className ?? ''].filter(Boolean).join(' ')}>
      {pct == null ? '—' : fmtPct(pct)}
      {suffix ? ` ${suffix}` : ''}
    </span>
  );
}

/** A rounded meter, 0 to 100. */
export function Meter({ label, pct, color }: { label: string; pct: number; color: string }) {
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <div className="meter" role="meter" aria-label={label} aria-valuenow={Math.round(clamped)} aria-valuemin={0} aria-valuemax={100}>
      <span className="meter__fill" style={{ width: `${clamped}%`, background: color, borderRightWidth: clamped > 0 && clamped < 100 ? 2 : 0 }} />
    </div>
  );
}

export function StatBar({ label, value, pct, color }: { label: string; value: string; pct: number; color: string }) {
  const clamped = Math.max(0, Math.min(100, pct));
  return (
    <div className="statbar">
      <span>{label}</span>
      <div className="statbar__track" role="meter" aria-label={label} aria-valuenow={Math.round(clamped)} aria-valuemin={0} aria-valuemax={100}>
        <div className="statbar__fill" style={{ width: `${clamped}%`, background: color }} />
      </div>
      <span style={{ textAlign: 'right' }}>{value}</span>
    </div>
  );
}

export function Stage({ bg, height, children, style }: { bg: string; height: number | string; children: ReactNode; style?: CSSProperties }) {
  return (
    <div className="stage" style={{ background: bg, height, ...style }}>
      {children}
    </div>
  );
}

export function SectionTitle({ title, aside }: { title: string; aside?: ReactNode }) {
  return (
    <div className="section-title">
      <h2>{title}</h2>
      {aside && (
        <span className="muted" style={{ fontWeight: 700 }}>
          {aside}
        </span>
      )}
    </div>
  );
}
