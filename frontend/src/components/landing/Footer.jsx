import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { Bot } from 'lucide-react';
import { DEFAULT_LANDING_CONFIG } from '../../lib/landingContent';

const clamp = (v, lo, hi) => (v < lo ? lo : v > hi ? hi : v);

const hexToRgb = (hex, fallback = '99, 102, 241') => {
  const m = /^#?([\da-f]{3}|[\da-f]{6})$/i.exec((hex || '').trim());
  if (!m) return fallback;
  const h = m[1].length === 3 ? m[1].replace(/./g, (c) => c + c) : m[1];
  const n = parseInt(h, 16);
  return `${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}`;
};

const fitSize = (measuredAt100, target, cap) => {
  if (!(measuredAt100 > 0) || !(target > 0)) return 0;
  const size = (100 * target) / measuredAt100;
  return cap > 0 ? Math.min(size, cap) : size;
};

const beamTarget = (u, lo = 26, hi = 84) =>
  lo + (hi - lo) * clamp(Number.isFinite(u) ? u : 0.5, 0, 1);

const drift = (t, centre = 58, amp = 10) =>
  centre + amp * (0.7 * Math.sin(t * 0.24) + 0.3 * Math.sin(t * 0.09 + 1.3));

const approach = (from, to, k, dt) =>
  to + (from - to) * Math.pow(1 - clamp(k, 0, 1), clamp(dt, 0, 0.1) * 60);

const baselineAt = (ascent, descent) => {
  if (!(ascent > 0) || !(descent >= 0)) return 0.8;
  return clamp(((100 - ascent - descent) / 2 + ascent) / 100, 0.5, 1.2);
};

const wordHeight = (fontSize, baseline, cut) =>
  Math.max(0, fontSize * (baseline + clamp(Number.isFinite(cut) ? cut : 0, -0.4, 0.4)));

const measureBaseline = (family, weight, text) => {
  try {
    const ctx = document.createElement('canvas').getContext('2d');
    if (!ctx) return 0.8;
    ctx.font = `${weight} 100px ${family}`;
    const m = ctx.measureText(text);
    return baselineAt(m.fontBoundingBoxAscent, m.fontBoundingBoxDescent);
  } catch {
    return 0.8;
  }
};

const FOOTER_BEAM_CSS =
  '.skz-bwf{position:relative;isolation:isolate;overflow:hidden;container-type:inline-size;background:var(--bwf-bg);color:var(--bwf-ink);-webkit-font-smoothing:antialiased;touch-action:pan-y}' +
  '.skz-bwf-rule{position:absolute;left:0;right:0;top:0;height:1px;z-index:3;background:linear-gradient(90deg,rgba(var(--bwf-acc),.16),rgba(var(--bwf-acc),.62) var(--bwf-b),rgba(var(--bwf-acc),.16))}' +
  '.skz-bwf-sky{position:absolute;inset:0;z-index:0;pointer-events:none}' +
  '.skz-bwf-wash{position:absolute;inset:0;background:radial-gradient(120% 90% at 10% 0%,rgba(var(--bwf-acc),.18),transparent 55%),radial-gradient(90% 70% at 92% 10%,rgba(139,92,246,.14),transparent 60%),linear-gradient(180deg,rgba(var(--bwf-acc),.05),transparent 70%)}' +
  '.skz-bwf-bands{position:absolute;inset:0;background:repeating-linear-gradient(90deg,rgba(var(--bwf-acc),.045) 0 1.6cqw,transparent 1.6cqw 4.2cqw);-webkit-mask-image:linear-gradient(100deg,#000 0%,transparent 58%);mask-image:linear-gradient(100deg,#000 0%,transparent 58%);opacity:.9}' +
  '.skz-bwf-beam{position:absolute;inset:0;filter:blur(calc(1px + 1.6cqw));background:linear-gradient(var(--bwf-ang),transparent calc(var(--bwf-b) - 11%),rgba(var(--bwf-acc),.11) calc(var(--bwf-b) - 5%),rgba(var(--bwf-lit),.36) var(--bwf-b),rgba(var(--bwf-acc),.09) calc(var(--bwf-b) + 4%),transparent calc(var(--bwf-b) + 9%)),linear-gradient(var(--bwf-ang),transparent calc(var(--bwf-b) - 34%),rgba(139,92,246,.11) calc(var(--bwf-b) - 27%),transparent calc(var(--bwf-b) - 20%))}' +
  '.skz-bwf-glow{position:absolute;inset:0;opacity:var(--bwf-g);background:radial-gradient(circle 26cqw at var(--bwf-px) var(--bwf-py),rgba(var(--bwf-lit),.18),transparent 70%)}' +
  '.skz-bwf-grain{position:absolute;inset:0;opacity:.12;mix-blend-mode:overlay;background-image:url("data:image/svg+xml;utf8,<svg xmlns=\'http://www.w3.org/2000/svg\' width=\'160\' height=\'160\'><filter id=\'n\'><feTurbulence type=\'fractalNoise\' baseFrequency=\'.9\' numOctaves=\'2\' stitchTiles=\'stitch\'/></filter><rect width=\'100%\' height=\'100%\' filter=\'url(%23n)\'/></svg>")}' +
  '.skz-bwf-word{position:relative;z-index:1;overflow:hidden;margin-top:clamp(14px,3cqw,32px)}' +
  '.skz-bwf-word-box{max-width:1280px;margin:0 auto;padding:0 1rem;box-sizing:border-box;display:flex;justify-content:center}' +
  '@media (min-width:640px){.skz-bwf-word-box{padding:0 1.5rem}}' +
  '@media (min-width:1024px){.skz-bwf-word-box{padding:0 2rem}}' +
  '.skz-bwf-word-in{display:inline-flex;white-space:nowrap;font-family:"Outfit","Plus Jakarta Sans","Inter",ui-sans-serif,system-ui,sans-serif;font-weight:var(--bwf-ww);line-height:1;letter-spacing:-.035em;user-select:none;-webkit-user-select:none}' +
  '.skz-bwf-lw{display:inline-block;translate:0 0;transition:translate 1.2s cubic-bezier(.16,.84,.2,1) var(--bwf-d,0ms)}' +
  '.skz-bwf[data-in=\'false\'] .skz-bwf-lw{translate:0 85%}' +
  '.skz-bwf-l{display:inline-block;cursor:pointer;color:transparent;-webkit-background-clip:text;background-clip:text;background-repeat:no-repeat;background-size:var(--bwf-rw) var(--bwf-rh);background-position:calc(var(--bwf-x) * -1) calc(var(--bwf-y) * -1);background-image:radial-gradient(circle 22cqw at var(--bwf-px) var(--bwf-py),rgba(var(--bwf-lit),calc(var(--bwf-g) * .9)),transparent 70%),linear-gradient(var(--bwf-ang),transparent calc(var(--bwf-b) - 9%),rgba(var(--bwf-lit),.62) calc(var(--bwf-b) - 1.5%),rgba(var(--bwf-lit),.82) var(--bwf-b),rgba(var(--bwf-lit),.24) calc(var(--bwf-b) + 3.5%),transparent calc(var(--bwf-b) + 8%)),linear-gradient(180deg,var(--bwf-wt) var(--bwf-top),var(--bwf-wf) var(--bwf-bot));transition:transform .5s cubic-bezier(.2,.9,.25,1.2),filter .4s;transform-origin:50% 100%}' +
  '.skz-bwf-l:hover{transform:translateY(-.045em);filter:brightness(1.35) saturate(1.15)}' +
  '.skz-bwf-l.is-hop{animation:skz-bwf-hop .75s cubic-bezier(.2,.8,.2,1)}' +
  '@keyframes skz-bwf-hop{0%{transform:translateY(0) scale(1,1)}18%{transform:translateY(.02em) scale(1.06,.9)}45%{transform:translateY(-.14em) scale(.97,1.05)}70%{transform:translateY(.01em) scale(1.02,.97)}100%{transform:translateY(-.045em) scale(1,1)}}' +
  '.skz-bwf-foot{position:absolute;left:0;right:0;bottom:0;height:34%;z-index:2;pointer-events:none;background:linear-gradient(180deg,transparent,rgba(var(--bwf-bg-rgb),.58) 55%,var(--bwf-bg))}' +
  '@media (prefers-reduced-motion:reduce){.skz-bwf .skz-bwf-lw,.skz-bwf .skz-bwf-l{transition:none!important;animation:none!important}.skz-bwf[data-in=\'false\'] .skz-bwf-lw{translate:none}}';

export default function Footer({ footerConfig = DEFAULT_LANDING_CONFIG.footer, showFaqNav = true, theme = 'dark' }) {
  const f = { ...DEFAULT_LANDING_CONFIG.footer, ...(footerConfig || {}) };
  const isLight = theme === 'light';
  const word = `${f.brandFirstWord || 'SKz'}${f.brandAccentWord || 'BOT'}`.trim() || 'SKzBOT';
  const letters = useMemo(() => Array.from(word), [word]);

  const rootRef = useRef(null);
  const wordRef = useRef(null);
  const innerRef = useRef(null);
  const [size, setSize] = useState(0);
  const [base, setBase] = useState(0.8);
  const [seen, setSeen] = useState(false);
  const [visible, setVisible] = useState(false);
  const [reduced, setReduced] = useState(false);

  const ptr = useRef({ u: 0.5, x: 0, y: 0, inside: false });
  const wordWeight = 900;
  const cut = 0.06;

  useLayoutEffect(() => {
    const root = rootRef.current;
    const box = wordRef.current;
    const inner = innerRef.current;
    if (!root || !box || !inner) return undefined;

    let frame = 0;
    const place = () => {
      const r = root.getBoundingClientRect();
      root.style.setProperty('--bwf-rw', `${r.width}px`);
      root.style.setProperty('--bwf-rh', `${r.height}px`);
      const spans = inner.querySelectorAll('.skz-bwf-l');
      let top = 0;
      spans.forEach((s, i) => {
        let x = 0;
        let y = 0;
        let el = s;
        while (el && el !== root) {
          x += el.offsetLeft;
          y += el.offsetTop;
          el = el.offsetParent;
        }
        s.style.setProperty('--bwf-x', `${x}px`);
        s.style.setProperty('--bwf-y', `${y}px`);
        if (i === 0) top = y;
      });
      root.style.setProperty('--bwf-top', `${top}px`);
      root.style.setProperty(
        '--bwf-bot',
        `${top + (parseFloat(inner.style.fontSize) || 0) * 0.94}px`,
      );
    };

    const fit = () => {
      const wb = inner.parentElement || box;
      const styles = getComputedStyle(wb);
      const padL = parseFloat(styles.paddingLeft) || 0;
      const padR = parseFloat(styles.paddingRight) || 0;
      const target = wb.clientWidth - padL - padR;
      inner.style.fontSize = '100px';
      const measured = inner.offsetWidth;
      setBase(measureBaseline(getComputedStyle(inner).fontFamily, wordWeight, word));
      const next = fitSize(measured, target, target * 0.42);
      inner.style.fontSize = `${next}px`;
      setSize(next);
      place();
    };

    const schedule = () => {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(fit);
    };

    fit();
    const ro = new ResizeObserver(schedule);
    ro.observe(root);
    let alive = true;
    if (document.fonts?.ready) {
      document.fonts.ready.then(() => {
        if (alive) schedule();
      });
    }

    return () => {
      alive = false;
      cancelAnimationFrame(frame);
      ro.disconnect();
    };
  }, [word]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const io = new IntersectionObserver(
      ([entry]) => {
        setVisible(entry.isIntersecting);
        if (entry.isIntersecting) setSeen(true);
      },
      { threshold: 0.1 },
    );
    io.observe(root);
    return () => io.disconnect();
  }, []);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const onMq = () => setReduced(mq.matches);
    onMq();
    mq.addEventListener('change', onMq);
    return () => mq.removeEventListener('change', onMq);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const setVars = (b, px, py, g) => {
      root.style.setProperty('--bwf-b', `${b.toFixed(2)}%`);
      root.style.setProperty('--bwf-px', `${px.toFixed(1)}px`);
      root.style.setProperty('--bwf-py', `${py.toFixed(1)}px`);
      root.style.setProperty('--bwf-g', g.toFixed(3));
    };

    if (reduced || !visible) {
      const p = ptr.current;
      setVars(58, p.x, p.y, p.inside ? 1 : 0);
      if (!reduced) return undefined;
      const onMove = () => setVars(58, ptr.current.x, ptr.current.y, ptr.current.inside ? 1 : 0);
      root.addEventListener('pointermove', onMove);
      root.addEventListener('pointerleave', onMove);
      return () => {
        root.removeEventListener('pointermove', onMove);
        root.removeEventListener('pointerleave', onMove);
      };
    }

    let raf = 0;
    let last = performance.now();
    let t = last / 1000;
    let b = 58;
    let px = ptr.current.x;
    let py = ptr.current.y;
    let g = 0;

    const tick = (now) => {
      const dt = Math.min(0.1, (now - last) / 1000);
      last = now;
      t += dt;
      const p = ptr.current;
      const idle = drift(t);
      const target = p.inside ? beamTarget(p.u) * 0.75 + idle * 0.25 : idle;
      b = approach(b, target, 0.035, dt);
      px = approach(px, p.x, 0.16, dt);
      py = approach(py, p.y, 0.16, dt);
      g = approach(g, p.inside ? 1 : 0, 0.06, dt);
      setVars(b, px, py, g);
      raf = requestAnimationFrame(tick);
    };

    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [reduced, visible]);

  const onPointer = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const p = ptr.current;
    p.x = e.clientX - r.left;
    p.y = e.clientY - r.top;
    p.u = r.width ? p.x / r.width : 0.5;
    p.inside = e.type !== 'pointerleave';
  };

  const handleHop = (e) => {
    if (reduced) return;
    const el = e.currentTarget;
    el.classList.remove('is-hop');
    void el.offsetWidth;
    el.classList.add('is-hop');
  };

  const bg = isLight ? '#f8fafc' : '#030712';
  const accent = isLight ? '#4f46e5' : '#6366f1';
  const lit = isLight ? '#6366f1' : '#818cf8';
  const rootStyle = {
    '--bwf-bg': bg,
    '--bwf-bg-rgb': hexToRgb(bg, isLight ? '248, 250, 252' : '3, 7, 18'),
    '--bwf-ink': isLight ? '#0f172a' : '#f1f5f9',
    '--bwf-acc': hexToRgb(accent, '99, 102, 241'),
    '--bwf-lit': hexToRgb(lit, '129, 140, 248'),
    '--bwf-wt': isLight ? '#818cf8' : '#4338ca',
    '--bwf-wf': isLight ? '#e0e7ff' : '#0c0a2a',
    '--bwf-ww': String(wordWeight),
    '--bwf-ang': '118deg',
    '--bwf-b': '58%',
    '--bwf-px': '50%',
    '--bwf-py': '50%',
    '--bwf-g': '0',
    '--bwf-top': '0px',
    '--bwf-bot': '100%',
  };

  return (
    <footer
      ref={rootRef}
      className="skz-bwf pt-10 text-slate-600 dark:text-slate-400 text-sm"
      style={rootStyle}
      data-in={seen || reduced ? 'true' : 'false'}
      onPointerMove={onPointer}
      onPointerEnter={onPointer}
      onPointerLeave={onPointer}
    >
      <style>{FOOTER_BEAM_CSS}</style>
      <div className="skz-bwf-rule" aria-hidden="true" />
      <div className="skz-bwf-sky" aria-hidden="true">
        <div className="skz-bwf-wash" />
        <div className="skz-bwf-bands" />
        <div className="skz-bwf-beam" />
        <div className="skz-bwf-glow" />
        <div className="skz-bwf-grain" />
      </div>

      {/* Existing Footer Bar */}
      <div className="relative z-10 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6">
        <div className="flex items-center space-x-3">
          <div className="w-8 h-8 rounded-lg bg-gradient-to-tr from-indigo-600 to-violet-500 flex items-center justify-center shadow-lg shadow-indigo-500/20">
            <Bot className="w-5 h-5 text-white" />
          </div>
          <span className="text-base font-bold text-slate-900 dark:text-white tracking-tight">
            {f.brandFirstWord}
            {f.brandAccentWord && f.brandAccentWord !== 'BOT' ? ' ' : ''}
            <span className="text-indigo-600 dark:text-indigo-400">{f.brandAccentWord}</span>
          </span>
        </div>

        <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-400 text-center">
          &copy; {new Date().getFullYear()} {f.copyrightText}{' '}
          <a href={f.developerUrl} target="_blank" rel="noopener noreferrer" className="text-slate-900 hover:text-indigo-600 dark:text-slate-200 dark:hover:text-indigo-400 font-medium transition">
            {f.developerName}
          </a>.
        </p>

        <div className="flex flex-wrap items-center justify-center gap-5 text-xs sm:text-sm text-slate-600 dark:text-slate-300">
          <a href="#pricing" className="hover:text-slate-950 dark:hover:text-white transition">Pricing</a>
          <a href="#features" className="hover:text-slate-950 dark:hover:text-white transition">Features</a>
          <a href="#how-it-works" className="hover:text-slate-950 dark:hover:text-white transition">How it Works</a>
          {showFaqNav && (
            <a href="#faq" className="hover:text-slate-950 dark:hover:text-white transition">FAQ</a>
          )}
        </div>
      </div>

      {/* Cropped Beam Wordmark Section */}
      <div
        ref={wordRef}
        className="skz-bwf-word"
        style={{ height: size ? wordHeight(size, base, cut) : `calc(${(0.8 + cut) * 24}cqw)` }}
      >
        <p className="sr-only">{word}</p>
        <div className="skz-bwf-word-box">
          <div ref={innerRef} className="skz-bwf-word-in" aria-hidden="true">
            {letters.map((ch, i) => (
              <span
                key={i}
                className="skz-bwf-lw"
                style={{ '--bwf-d': `${180 + i * 70}ms` }}
              >
                <span
                  className="skz-bwf-l"
                  onClick={handleHop}
                  onAnimationEnd={(e) => e.currentTarget.classList.remove('is-hop')}
                >
                  {ch === ' ' ? '\u00A0' : ch}
                </span>
              </span>
            ))}
          </div>
        </div>
        <div className="skz-bwf-foot" aria-hidden="true" />
      </div>
    </footer>
  );
}
