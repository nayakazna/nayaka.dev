// a new dye or the lamp's other side, as it is seen arriving: the dye seeps out from the seal like ink into
// woven cotton, and light spreads from the tassel, instead of the whole page fading at once.
// a same-document view transition takes one picture of the page as it was and shows the page as it now is
// through a growing mask (::view-transition-new(root), global.css), so the browser repaints one masked layer a
// frame instead of restyling every element. with reduced motion, or a browser without view transitions, the
// change is made at once and the even colour fade of the tokens (global.css) carries it
const root = document.documentElement;
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// how far the mask is fully soaked, as a share of its width, at its shortest lobe: grown until that reaches the
// window's farthest corner, nothing is left of the old page when the transition ends
const reach = { dye: 0.25, lamp: 0.36 } as const;
const timing = {
  // a drop lands and spreads, then slows as it wicks further out into the cloth
  dye: { duration: 2000, easing: 'cubic-bezier(0.25, 0.45, 0.3, 1)' },
  // the lamp's light fills the room evenly: easing in and out, so it is seen spreading rather than flashing
  lamp: { duration: 1400, easing: 'cubic-bezier(0.37, 0, 0.25, 1)' },
} as const;

let ink: Promise<unknown> | undefined;
/** fetch and decode the ink mask (public/orn/ink-seep.webp, packages/kolom-ornaments-web/ink_seep.py). called
 *  when someone reaches for the seal, so it is ready by the time they let go; nothing is fetched before */
export const warmInk = () => {
  if (!ink) {
    const img = new Image();
    img.src = '/orn/ink-seep.webp';
    ink = img.decode().catch(() => {});
  }
  return ink;
};

/** make `change` (a new data-palette or data-theme on the root), seen spreading out from `from` */
export async function seep(kind: 'dye' | 'lamp', from: Element | null, change: () => void) {
  if (calm.matches || !from || typeof document.startViewTransition !== 'function') return change();
  // an ink mask that hasn't arrived would hide the new page until it did: wait a moment for it, no longer
  if (kind === 'dye') await Promise.race([warmInk(), new Promise((r) => setTimeout(r, 250))]);
  const r = from.getBoundingClientRect();
  const x = r.left + r.width / 2;
  const y = r.top + r.height / 2;
  const far = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
  const size = far / reach[kind];
  root.classList.add('seeping', `seep-${kind}`);
  const t = document.startViewTransition(change);
  // the picture of the old page can't scroll with the page: a scroll mid-way finishes the change at once
  const done = () => t.skipTransition();
  addEventListener('scroll', done, { passive: true, once: true });
  t.finished.finally(() => removeEventListener('scroll', done));
  t.ready
    .then(() =>
      root.animate(
        {
          maskSize: ['0px 0px', `${size}px ${size}px`],
          maskPosition: [`${x}px ${y}px`, `${x - size / 2}px ${y - size / 2}px`],
        },
        // fill: held at both ends. without it the mask drops back to its resting size (0, nothing shown) the moment
        // the animation ends, and for the frame or two before the transition is taken down the old page flashes back
        { ...timing[kind], fill: 'both', pseudoElement: '::view-transition-new(root)' },
      ),
    )
    .catch(() => {});
  t.finished.finally(() => root.classList.remove('seeping', `seep-${kind}`));
}
