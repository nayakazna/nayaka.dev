// notes on slips: a button with popovertarget (and data-note) opens its popover="auto" .paper-note. a click,
// a tap or Enter toggles it, and Escape or a click elsewhere closes it. with a mouse it also opens on hover,
// after a beat, and stays while the pointer is on the button or on the note, so a link in it can be reached.
// data-note-side on the button picks where it goes: 'above' (below when there is no room), or 'beside' (left
// of the button on a wide page, where the button sits in the margin column; under it on a narrow one). the
// tumpal tooth (.paper-slip, global.css) points at the button
const wide = matchMedia('(width >= 56rem)');
const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));
const m = 12;
const gap = 14;

const place = (trigger: HTMLElement, note: HTMLElement) => {
  const a = trigger.getBoundingClientRect();
  const s = note.getBoundingClientRect();
  if (trigger.dataset.noteSide === 'beside' && wide.matches) {
    // level with the top third of a tall thing (a hanging cloth), not its middle
    const y = a.top + Math.min(a.height * 0.3, 96);
    const top = clamp(y - 32, m, innerHeight - s.height - m);
    note.dataset.side = 'left';
    note.style.left = `${clamp(a.left - gap - s.width, m, innerWidth - s.width - m)}px`;
    note.style.top = `${top}px`;
    note.style.setProperty('--at', `${y - top}px`);
    return;
  }
  const left = clamp(a.left + a.width / 2 - s.width / 2, m, innerWidth - s.width - m);
  const room = trigger.dataset.noteSide === 'above' ? a.top - gap - s.height >= m : innerHeight - a.bottom - gap - s.height < m && a.top - gap - s.height >= m;
  note.dataset.side = room ? 'above' : 'below';
  note.style.left = `${left}px`;
  note.style.top = `${room ? a.top - gap - s.height : a.bottom + gap}px`;
  note.style.setProperty('--at', `${a.left + a.width / 2 - left}px`);
};

if ('popover' in HTMLElement.prototype) {
  document.querySelectorAll<HTMLButtonElement>('button[data-note][popovertarget]').forEach((trigger) => {
    const note = document.getElementById(trigger.getAttribute('popovertarget') ?? '');
    if (!note) return;
    const follow = () => place(trigger, note);
    // laid out only once open: placed, then shown
    note.addEventListener('toggle', (e) => {
      if ((e as ToggleEvent).newState === 'open') {
        follow();
        note.dataset.placed = '';
        addEventListener('scroll', follow, { passive: true });
        addEventListener('resize', follow);
      } else {
        delete note.dataset.placed;
        removeEventListener('scroll', follow);
        removeEventListener('resize', follow);
      }
    });
    let timer = 0;
    const later = (fn: () => void, ms: number) => {
      clearTimeout(timer);
      timer = window.setTimeout(fn, ms);
    };
    const open = () => note.matches(':popover-open') || note.showPopover();
    const close = () => note.matches(':popover-open') && note.hidePopover();
    const mouse = (e: PointerEvent) => e.pointerType === 'mouse';
    trigger.addEventListener('pointerenter', (e) => mouse(e) && later(open, 250));
    trigger.addEventListener('pointerleave', (e) => mouse(e) && later(close, 300));
    note.addEventListener('pointerenter', () => clearTimeout(timer));
    note.addEventListener('pointerleave', (e) => mouse(e) && later(close, 300));
  });
}
