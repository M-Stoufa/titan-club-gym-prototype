/**
 * Adds click-and-drag horizontal scrolling for mouse users on a native
 * overflow-x container. Touch devices keep their native swipe behaviour.
 * A drag movement suppresses the following click so cards don't open by accident.
 */
export function enableDragScroll(el) {
  if (!el) return;

  let pointerId = null;
  let startX = 0;
  let startScroll = 0;
  let moved = false;
  let suppressClick = false;

  el.addEventListener('pointerdown', (e) => {
    if (el.classList.contains('is-css-motion')) return;
    if (e.pointerType !== 'mouse' || e.button !== 0) return;
    pointerId = e.pointerId;
    startX = e.clientX;
    startScroll = el.scrollLeft;
    moved = false;
  });

  el.addEventListener('pointermove', (e) => {
    if (pointerId !== e.pointerId) return;
    const dx = e.clientX - startX;
    if (Math.abs(dx) > 6) {
      if (!moved) {
        moved = true;
        el.classList.add('is-dragging');
        try {
          el.setPointerCapture(e.pointerId);
        } catch {
          /* pointer capture is best-effort */
        }
      }
      el.scrollLeft = startScroll - dx;
      e.preventDefault();
    }
  });

  const endDrag = (e) => {
    if (pointerId !== e.pointerId) return;
    if (moved) {
      suppressClick = true;
      window.setTimeout(() => {
        suppressClick = false;
      }, 0);
    }
    pointerId = null;
    moved = false;
    el.classList.remove('is-dragging');
  };

  el.addEventListener('pointerup', endDrag);
  el.addEventListener('pointercancel', endDrag);

  el.addEventListener(
    'click',
    (e) => {
      if (!suppressClick) return;
      e.preventDefault();
      e.stopPropagation();
    },
    true,
  );

  el.addEventListener('dragstart', (e) => e.preventDefault());
}
