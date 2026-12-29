// ── A row dragged by its handle ──
// Among those of its list (a floor, a section, a family), with the finger or the mouse; Escape gives up. From ha-smart-comfort.
// `over`: called at the end, moved or not. True when a row is held: the list must not be drawn again until then.
export const hcDragRow = (ev, done, over) => {
  const grip = ev.target.closest?.(".grip");
  const item = grip?.closest("[data-drag]");
  if (!item || ev.button || ev.isPrimary === false) return false;
  ev.preventDefault();
  const list = item.parentElement;
  const ids = () => [...list.children].map((el) => el.dataset.id);
  const before = ids();
  const rows = [...list.children];
  const rank = rows.indexOf(item);
  // The row held never moves in the page, or the finger would lose it: its neighbours do
  const back = () => {
    for (const el of rows.slice(0, rank)) list.insertBefore(el, item);
    list.append(...rows.slice(rank + 1));
  };
  const grab = ev.clientY - item.getBoundingClientRect().top;
  const off = new AbortController();
  let y = ev.clientY;
  let shift = 0;
  const follow = () => {
    // Where the row is without its shift, whatever the scroll
    shift = y - grab - (item.getBoundingClientRect().top - shift);
    item.style.transform = `translateY(${shift}px)`;
    return item.getBoundingClientRect();
  };
  // Under the pointer, past every row whose middle it crossed
  const settle = () => {
    for (;;) {
      const box = follow();
      const [prev, next] = [item.previousElementSibling, item.nextElementSibling].map((el) => el && { el, box: el.getBoundingClientRect() });
      if (prev && box.top < prev.box.top + prev.box.height / 2) list.insertBefore(prev.el, item.nextSibling);
      else if (next && box.bottom > next.box.top + next.box.height / 2) list.insertBefore(next.el, item);
      else return;
    }
  };
  const end = () => {
    off.abort();
    item.classList.remove("drag");
    item.style.transform = "";
    const after = ids();
    // Back in the order it was written in: the new one comes with the config
    back();
    over();
    if (after.join() !== before.join()) done(after, item.dataset.drag);
  };
  const cancel = () => {
    back();
    end();
  };
  const on = (el, type, act, capture = false) => el.addEventListener(type, act, { capture, signal: off.signal });
  item.classList.add("drag");
  on(grip, "pointermove", (e) => {
    y = e.clientY;
    settle();
  });
  on(grip, "pointercancel", cancel);
  on(grip, "lostpointercapture", end);
  on(window, "scroll", settle, true);
  on(window, "keydown", (e) => {
    if (e.key !== "Escape") return;
    e.preventDefault();
    e.stopPropagation();
    cancel();
  }, true);
  grip.setPointerCapture(ev.pointerId);
  return true;
};
