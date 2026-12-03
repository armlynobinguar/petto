interface Props {
  values: number[];
  width?: number;
  height?: number;
  /** Accessible summary, e.g. "Price over the last 24 hours, up 12%". */
  label: string;
}

/** Brutal-style area sparkline: thick ink line, green when up, red when down. */
export function Sparkline({ values, width = 320, height = 90, label }: Props) {
  if (values.length < 2) {
    return (
      <div className="muted" style={{ height, display: 'flex', alignItems: 'center' }}>
        Not enough price history yet.
      </div>
    );
  }
  const pad = 4;
  const min = Math.min(...values);
  const max = Math.max(...values);
  const span = max - min || 1;
  const x = (i: number) => pad + (i / (values.length - 1)) * (width - pad * 2);
  const y = (v: number) => pad + (1 - (v - min) / span) * (height - pad * 2);
  const line = values.map((v, i) => `${i ? 'L' : 'M'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
  const area = `${line} L${x(values.length - 1).toFixed(1)} ${height - pad} L${x(0).toFixed(1)} ${height - pad} Z`;
  const up = values[values.length - 1] >= values[0];
  const fill = up ? '#7CF5C4' : '#FF9A8B';

  return (
    <svg viewBox={`0 0 ${width} ${height}`} width="100%" height={height} preserveAspectRatio="none" role="img" aria-label={label}>
      <path d={area} fill={fill} opacity={0.6} />
      <path d={line} fill="none" stroke="#111" strokeWidth={3} strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      <circle cx={x(values.length - 1)} cy={y(values[values.length - 1])} r={5} fill={fill} stroke="#111" strokeWidth={2.5} />
    </svg>
  );
}
