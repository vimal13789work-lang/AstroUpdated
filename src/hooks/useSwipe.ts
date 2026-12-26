import { useEffect, useRef, type RefObject } from 'react';
import { doneSwipeHint, swipeOn } from '../lib/gesturePrefs';
import { triggerHaptic } from '../lib/uxEnhancements';

export interface SwipeSide {
  /** उँगली के साथ किनारे पर दिखने वाला नाम */
  label: string;
  go: () => void;
}
export interface SwipeSides {
  /** उँगली बाएँ जाए: अगला */
  next?: SwipeSide | null;
  /** उँगली दाएँ जाए: पिछला */
  prev?: SwipeSide | null;
}

/** फ़ोन के अपने "पीछे" वाले इशारे के लिए किनारे छोड़े गए */
const EDGE = 22;
const still = () => document.documentElement.dataset.reducedMotion === 'true' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;

/** जहाँ बाएँ-दाएँ खिसकाने का अपना मतलब है (स्लाइडर, 3D, चौड़ी तालिका), वहाँ टैब नहीं बदलता */
export function ownsSideways(target: Element | null, root: Element): boolean {
  for (let el = target; el && el !== root; el = el.parentElement) {
    if (el.matches('input, textarea, select, canvas, iframe, video, [role="slider"], [contenteditable="true"], [data-no-swipe]')) return true;
    const css = getComputedStyle(el);
    if (css.touchAction === 'none') return true;
    if ((css.overflowX === 'auto' || css.overflowX === 'scroll') && el.scrollWidth > el.clientWidth + 1) return true;
  }
  return false;
}

function makeTag(): HTMLDivElement {
  const tag = document.createElement('div');
  tag.setAttribute('aria-hidden', 'true');
  tag.dataset.swipeTag = '';
  tag.className = 'fixed top-1/2 z-50 rounded-xl bg-solid px-4 py-2.5 text-lg font-bold text-solid-fg shadow-lg pointer-events-none';
  document.body.appendChild(tag);
  return tag;
}

/** उँगली के साथ पन्ना खिसके, छोड़ने पर अगला या पिछला खुले। sides null हो तो कुछ नहीं होता। */
export function useSwipe(ref: RefObject<HTMLElement | null>, sides: SwipeSides | null): void {
  const latest = useRef(sides);
  latest.current = sides;

  useEffect(() => {
    const el = ref.current;
    if (!el) return;
    let start: { x: number; y: number; t: number } | null = null;
    let locked = false;
    let dx = 0;
    let tag: HTMLDivElement | null = null;
    let sample = { x: 0, t: 0, v: 0 };
    let busy = false;

    const clear = () => {
      start = null;
      locked = false;
      dx = 0;
      tag?.remove();
      tag = null;
    };
    const settle = () => {
      const from = el.style.transform;
      el.style.transform = '';
      if (from && !still()) el.animate([{ transform: from }, { transform: 'none' }], { duration: 180, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
    };
    const onStart = (e: TouchEvent) => {
      if (busy) return;
      if (e.touches.length > 1) {
        if (locked) settle();
        return clear();
      }
      const t = e.touches[0];
      if (!latest.current || !swipeOn() || t.clientX < EDGE || t.clientX > window.innerWidth - EDGE) return;
      if (!window.getSelection()?.isCollapsed || ownsSideways(e.target as Element, el)) return;
      start = { x: t.clientX, y: t.clientY, t: e.timeStamp };
      sample = { x: t.clientX, t: e.timeStamp, v: 0 };
    };
    const onMove = (e: TouchEvent) => {
      if (!start) return;
      const t = e.touches[0];
      const x = t.clientX - start.x;
      const y = t.clientY - start.y;
      if (!locked) {
        if (Math.max(Math.abs(x), Math.abs(y)) < 9) return;
        // ऊपर-नीचे पढ़ना हमेशा पहले
        if (Math.abs(x) < Math.abs(y) * 1.4 || !e.cancelable) return clear();
        locked = true;
      }
      e.preventDefault();
      dx = x;
      if (e.timeStamp - sample.t > 24) sample = { x: t.clientX, t: e.timeStamp, v: (t.clientX - sample.x) / (e.timeStamp - sample.t) };
      const side = dx < 0 ? latest.current?.next : latest.current?.prev;
      if (!still()) el.style.transform = `translate3d(${(side ? dx * 0.85 : dx * 0.15).toFixed(1)}px,0,0)`;
      if (!side) {
        tag?.remove();
        tag = null;
        return;
      }
      tag ??= makeTag();
      if (tag.textContent !== side.label) tag.textContent = side.label;
      const near = Math.min(1, Math.abs(dx) / Math.min(110, window.innerWidth * 0.28));
      tag.style.left = dx > 0 ? '14px' : 'auto';
      tag.style.right = dx < 0 ? '14px' : 'auto';
      tag.style.opacity = String(0.35 + near * 0.65);
      tag.style.transform = `translateY(-50%) scale(${(0.85 + near * 0.15).toFixed(3)})`;
    };
    const onEnd = () => {
      if (!start || !locked) return clear();
      const side = dx < 0 ? latest.current?.next : latest.current?.prev;
      const far = Math.abs(dx) > Math.min(110, window.innerWidth * 0.28);
      const flick = Math.abs(dx) > 36 && Math.abs(sample.v) > 0.45 && Math.sign(sample.v) === Math.sign(dx);
      const to = Math.sign(dx);
      if (!side || !(far || flick)) {
        settle();
        return clear();
      }
      clear();
      doneSwipeHint();
      triggerHaptic('light');
      if (still()) {
        el.style.transform = '';
        return side.go();
      }
      busy = true;
      const out = el.animate([{ transform: el.style.transform, opacity: 1 }, { transform: `translate3d(${to * window.innerWidth * 0.6}px,0,0)`, opacity: 0 }], { duration: 120, easing: 'ease-in', fill: 'forwards' });
      const land = () => {
        el.style.transform = '';
        side.go();
        requestAnimationFrame(() => {
          out.cancel();
          busy = false;
          el.animate([{ transform: `translate3d(${-to * 56}px,0,0)`, opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 200, easing: 'cubic-bezier(0.16, 1, 0.3, 1)' });
        });
      };
      out.onfinish = land;
    };
    const onCancel = () => {
      if (locked) settle();
      clear();
    };
    el.addEventListener('touchstart', onStart, { passive: true });
    el.addEventListener('touchmove', onMove, { passive: false });
    el.addEventListener('touchend', onEnd);
    el.addEventListener('touchcancel', onCancel);
    return () => {
      clear();
      el.removeEventListener('touchstart', onStart);
      el.removeEventListener('touchmove', onMove);
      el.removeEventListener('touchend', onEnd);
      el.removeEventListener('touchcancel', onCancel);
    };
  }, [ref]);
}

/** नीचे से खुली पर्ची को नीचे खींचकर बंद करना */
export function pullToClose(el: HTMLElement, close: () => void): () => void {
  let start: { x: number; y: number; t: number } | null = null;
  let locked = false;
  let dy = 0;
  const reset = () => {
    start = null;
    locked = false;
    dy = 0;
  };
  const scrolled = (target: Element | null) => {
    for (let x = target; x; x = x.parentElement) {
      if (x.scrollTop > 0 || x.matches('input, textarea, select, canvas, [role="slider"], [data-no-swipe]')) return true;
      if (x === el) return false;
    }
    return false;
  };
  const onStart = (e: TouchEvent) => {
    reset();
    if (e.touches.length > 1 || scrolled(e.target as Element)) return;
    start = { x: e.touches[0].clientX, y: e.touches[0].clientY, t: e.timeStamp };
  };
  const onMove = (e: TouchEvent) => {
    if (!start) return;
    const x = e.touches[0].clientX - start.x;
    const y = e.touches[0].clientY - start.y;
    if (!locked) {
      if (Math.max(Math.abs(x), Math.abs(y)) < 9) return;
      if (y < Math.abs(x) * 1.4 || !e.cancelable) return reset();
      locked = true;
      el.style.animation = 'none';
      el.style.transition = 'none';
    }
    e.preventDefault();
    dy = Math.max(0, y);
    el.style.transform = `translate3d(0,${dy}px,0)`;
  };
  const onEnd = (e: TouchEvent) => {
    if (!start || !locked) return reset();
    const fast = dy > 40 && dy / Math.max(1, e.timeStamp - start.t) > 0.5;
    el.style.transition = 'transform 160ms ease-out';
    if (e.type === 'touchend' && (dy > 100 || fast)) {
      el.style.transform = 'translate3d(0,100%,0)';
      window.setTimeout(close, 140);
    } else el.style.transform = '';
    reset();
  };
  el.addEventListener('touchstart', onStart, { passive: true });
  el.addEventListener('touchmove', onMove, { passive: false });
  el.addEventListener('touchend', onEnd);
  el.addEventListener('touchcancel', onEnd);
  return () => {
    el.removeEventListener('touchstart', onStart);
    el.removeEventListener('touchmove', onMove);
    el.removeEventListener('touchend', onEnd);
    el.removeEventListener('touchcancel', onEnd);
  };
}
