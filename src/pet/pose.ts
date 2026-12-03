import { ACCESSORIES, type AccessoryId, type Mood, type SpeciesShape } from './species';

export interface PosePaths {
  body: string;
  earsFill: string;
  opacity: number;
  eyesFill: string;
  eyesStroke: string;
  mouth: string;
  mouthFill: string;
  fx: string;
  fxFill: string;
  acc: string;
  accFill: string;
  accY: number;
}

const dot = (x: number, y: number, r: number) => `M${x - r} ${y} a${r} ${r} 0 1 0 ${2 * r} 0 a${r} ${r} 0 1 0 -${2 * r} 0`;

/** Builds the face, tint and effects for a species in a given mood. */
export function pose(s: SpeciesShape, mood: Mood, accessory?: AccessoryId | null): PosePaths {
  const [lx, ly] = s.eyeL;
  const [rx, ry] = s.eyeR;
  const [mx, my] = s.mouth;
  const w = s.mouthW;
  const r = s.eyeR_;
  let body = s.body;
  const p: PosePaths = {
    body,
    earsFill: '',
    opacity: 1,
    eyesFill: '',
    eyesStroke: '',
    mouth: '',
    mouthFill: 'none',
    fx: '',
    fxFill: 'none',
    acc: '',
    accFill: 'none',
    accY: 0,
  };

  switch (mood) {
    case 'thriving':
      p.eyesFill = `${dot(lx, ly, r + 1)} ${dot(rx, ry, r + 1)}`;
      p.mouth = `M${mx - w - 2} ${my - 2} Q${mx} ${my + 10} ${mx + w + 2} ${my - 2} Z`;
      p.mouthFill = '#111111';
      p.fx = 'M104 10 l3 8 8 3 -8 3 -3 8 -3 -8 -8 -3 8 -3z';
      p.fxFill = '#FFFFFF';
      break;
    case 'happy':
      p.eyesFill = `${dot(lx, ly, r)} ${dot(rx, ry, r)}`;
      p.mouth = `M${mx - w} ${my - 1} Q${mx} ${my + 6} ${mx + w} ${my - 1}`;
      break;
    case 'hungry':
      p.eyesFill = `${dot(lx, ly, r)} ${dot(rx, ry, r)}`;
      p.mouth = `M${mx - 4} ${my + 1} a4 5 0 1 0 8 0 a4 5 0 1 0 -8 0`;
      p.mouthFill = '#111111';
      p.fx = `M${mx + 7} ${my + 4} q3 6 0 9 q-3 -3 0 -9 Z`;
      p.fxFill = '#9FD8FF';
      break;
    case 'sick': {
      const h = (w + 2) / 2;
      p.eyesStroke = `M${lx - 5} ${ly + 2} q5 -4 10 0 M${rx - 5} ${ry + 2} q5 -4 10 0`;
      p.mouth = `M${mx - w - 2} ${my + 2} q${h} -4 ${w + 2} 0 q${h} 4 ${w + 2} 0`;
      body = '#B8C98A';
      p.fx = 'M100 26 q5 9 0 13 q-5 -4 0 -13 Z';
      p.fxFill = '#9FD8FF';
      break;
    }
    case 'critical':
      p.eyesStroke = `M${lx - 5} ${ly} h10 M${rx - 5} ${ry} h10`;
      p.mouth = `M${mx - w} ${my + 2} h${2 * w}`;
      body = '#C9C3D6';
      break;
    case 'ghost':
      p.eyesStroke = `M${lx - 4} ${ly - 4} l8 8 M${lx + 4} ${ly - 4} l-8 8 ` + `M${rx - 4} ${ry - 4} l8 8 M${rx + 4} ${ry - 4} l-8 8`;
      p.mouth = `M${mx - 5} ${my + 3} Q${mx} ${my - 2} ${mx + 5} ${my + 3}`;
      body = '#FFFFFF';
      p.opacity = 0.6;
      p.fx = 'M40 2 a20 5 0 1 0 40 0 a20 5 0 1 0 -40 0 Z';
      p.fxFill = 'none';
      break;
  }

  p.body = body;
  p.earsFill = s.earsFill ?? body;

  if (accessory) {
    p.accFill = ACCESSORIES[accessory].fill;
    if (accessory === 'party') {
      p.acc = 'M48 4 L60 -26 L72 4 Z M55 -28 a5 5 0 1 0 10 0 a5 5 0 1 0 -10 0 Z';
      p.accY = s.top;
    } else if (accessory === 'cap') {
      p.acc = 'M42 4 Q42 -16 60 -16 Q78 -16 78 4 Z M76 1 L96 3 L78 7 Z';
      p.accY = s.top;
    } else if (accessory === 'crown') {
      p.acc = 'M40 4 L44 -18 L52 -6 L60 -22 L68 -6 L76 -18 L80 4 Z';
      p.accY = s.top;
    } else if (accessory === 'collar') {
      const n = s.neck;
      p.acc = `M34 ${n - 6} Q60 ${n + 8} 86 ${n - 6} L86 ${n + 2} Q60 ${n + 16} 34 ${n + 2} Z M55 ${n + 9} l5 7 5 -7 -5 -6 Z`;
    } else if (accessory === 'shades') {
      p.acc = `M${lx - 10} ${ly - 6} h20 v12 h-20 Z M${rx - 10} ${ry - 6} h20 v12 h-20 Z M${lx + 10} ${ly - 2} L${rx - 10} ${ry - 2}`;
    }
  }
  return p;
}
