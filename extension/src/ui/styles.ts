/**
 * "Sticker Brutal", the app's look, for the extension's shadow roots: thick
 * ink borders, hard offset shadows, yellow and mood colours. A thin white
 * edge, like a cut-out sticker, keeps them readable on dark sites (X, DEX
 * Screener, pump.fun). Shadow DOM keeps the host page's CSS out and ours in.
 */
export const DISPLAY = "'Petto Display', 'Archivo Black', 'Arial Black', Impact, sans-serif";
export const BODY = "'Petto Body', 'Space Grotesk', 'Segoe UI', system-ui, sans-serif";

export const CSS = `
:host { all: initial; }
* { box-sizing: border-box; }
.badge {
  display: inline-flex; align-items: center; gap: 3px; vertical-align: middle;
  margin: 0 2px; padding: 1px 6px 1px 3px; height: 22px;
  border: 2px solid #111; border-radius: 999px; box-shadow: 2px 2px 0 #111, 0 0 0 1.5px #fff;
  font: 700 10px/1 ${BODY}; letter-spacing: 0.02em; color: #111; cursor: pointer;
}
.badge:hover, .badge:focus-visible { transform: translate(-1px, -1px); box-shadow: 3px 3px 0 #111, 0 0 0 1.5px #fff; }
.badge:focus-visible, .btn:focus-visible, .corner-pet:focus-visible, .close:focus-visible { outline: 3px solid #FF6B35; outline-offset: 2px; }
.badge svg, .corner-pet svg { display: block; flex: none; }
.stale { border-style: dashed; }

.card {
  width: 292px; background: #fff; color: #111; border: 3px solid #111; box-shadow: 6px 6px 0 #111, 0 0 0 2px #fff, 6px 6px 0 2px #fff;
  font: 500 13px/1.35 ${BODY}; text-align: left;
}
.stage { position: relative; display: flex; justify-content: center; padding: 10px 0 6px; border-bottom: 3px solid #111; }
.chip {
  position: absolute; right: 8px; top: 8px; padding: 2px 8px; background: #fff; border: 2px solid #111;
  font: 400 11px/1.3 ${DISPLAY}; letter-spacing: 0.03em;
}
.body { padding: 10px 12px 12px; display: grid; gap: 6px; }
.title { margin: 0; font: 400 18px/1 ${DISPLAY}; letter-spacing: -0.01em; }
.sub, .today, .traits, .foot { margin: 0; }
.sub { font-weight: 700; }
.today { padding: 4px 6px; background: #FFE14D; border: 2px solid #111; font-weight: 700; }
.stats { list-style: none; margin: 2px 0; padding: 0; display: grid; gap: 4px; }
.stat { display: grid; grid-template-columns: 56px 1fr 26px; align-items: center; gap: 6px; font-weight: 700; font-size: 11px; }
.bar { height: 10px; border: 2px solid #111; background: #fff; }
.fill { display: block; height: 100%; }
.stat-value { text-align: right; }
.traits { font-size: 12px; color: #444; }
.actions { display: flex; gap: 8px; margin-top: 4px; }
.btn {
  flex: 1; display: inline-flex; justify-content: center; align-items: center; padding: 7px 10px;
  background: #fff; color: #111; border: 3px solid #111; box-shadow: 3px 3px 0 #111;
  font: 400 12px/1 ${DISPLAY}; letter-spacing: 0.03em; text-decoration: none; cursor: pointer;
}
.btn:hover { transform: translate(-1px, -1px); box-shadow: 4px 4px 0 #111; }
.btn:active { transform: translate(2px, 2px); box-shadow: 1px 1px 0 #111; }
.btn-primary { background: #FF6B35; }
.btn.on { background: #7CF5C4; }
.foot { font-size: 11px; color: #555; }

.corner { position: relative; display: flex; align-items: flex-end; }
.corner-pet {
  display: flex; flex-direction: column; align-items: center; gap: 4px; padding: 8px 10px 6px;
  border: 3px solid #111; box-shadow: 5px 5px 0 #111, 0 0 0 2px #fff, 5px 5px 0 2px #fff; color: #111; cursor: pointer; font: inherit;
}
.corner-pet .chip { position: static; }
.corner-pet:hover { transform: translate(-1px, -1px); box-shadow: 6px 6px 0 #111, 0 0 0 2px #fff, 6px 6px 0 2px #fff; }
.napping { flex-direction: row; max-width: 300px; background: #fff; cursor: default; gap: 8px; font: 700 12px/1.3 ${BODY}; }
.napping .btn { flex: none; }
.close {
  position: absolute; top: -10px; right: -10px; width: 24px; height: 24px; padding: 0;
  background: #FFE14D; border: 2px solid #111; border-radius: 999px; font: 400 14px/1 ${DISPLAY}; color: #111; cursor: pointer;
}
@media (prefers-reduced-motion: reduce) { .badge, .btn, .corner-pet { transition: none; transform: none !important; } }
`;
