const SCORE_MIN = 220;
const AMP_MIN = 160;
const HANDLE_WIDTH = 8;
const DOCK_MARGIN = 14;

/** Session-only layout. alphaTab's existing ResizeObserver reflows the same renderer. */
export function initializeScoreDockLayout(main: HTMLElement, dock: HTMLElement): () => void {
  const handle = document.getElementById("score-dock-separator");
  const maximize = document.getElementById("score-dock-maximize");
  let preferredHeight: number | null = null;
  let maximized = true;
  const bounds = () => ({ min: SCORE_MIN, max: Math.max(SCORE_MIN, main.clientHeight - AMP_MIN - HANDLE_WIDTH - DOCK_MARGIN) });
  const apply = () => {
    const { min, max } = bounds();
    const height = Math.max(min, Math.min(max, preferredHeight ?? main.clientHeight * 0.46));
    main.style.setProperty("--score-dock-height", `${height}px`);
    main.classList.toggle("score-dock-maximized", maximized && !dock.hidden);
    if (maximize) {
      maximize.textContent = maximized ? "Restore" : "Maximize";
      maximize.setAttribute("aria-label", maximized ? "Restore score panel layout" : "Maximize score panel");
      maximize.setAttribute("aria-pressed", String(maximized));
    }
    if (handle) {
      handle.hidden = dock.hidden || maximized;
      handle.setAttribute("aria-valuemin", String(min));
      handle.setAttribute("aria-valuemax", String(max));
      handle.setAttribute("aria-valuenow", String(Math.round(height)));
      handle.setAttribute("aria-valuetext", `Score panel ${Math.round(height)} pixels high`);
    }
  };
  const setHeight = (value: number) => {
    const { min, max } = bounds();
    preferredHeight = Math.max(min, Math.min(max, value));
    apply();
  };
  handle?.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || maximized || dock.hidden) return;
    event.preventDefault();
    const start = dock.getBoundingClientRect().height;
    const startY = event.clientY;
    const previous = preferredHeight;
    handle.setPointerCapture(event.pointerId);
    document.body.classList.add("score-dock-resizing");
    const move = (next: PointerEvent) => setHeight(start + startY - next.clientY);
    const finish = (end: PointerEvent) => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", finish);
      handle.removeEventListener("pointercancel", finish);
      handle.removeEventListener("lostpointercapture", finish);
      if (handle.hasPointerCapture(event.pointerId)) handle.releasePointerCapture(event.pointerId);
      document.body.classList.remove("score-dock-resizing");
      if (end.type === "pointercancel" || end.type === "lostpointercapture") {
        preferredHeight = previous;
        apply();
      }
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", finish);
    handle.addEventListener("pointercancel", finish);
    handle.addEventListener("lostpointercapture", finish);
  });
  handle?.addEventListener("keydown", (event) => {
    if (maximized || dock.hidden) return;
    const { min, max } = bounds();
    const current = dock.getBoundingClientRect().height;
    const next = event.key === "ArrowUp" ? current + 32 : event.key === "ArrowDown" ? current - 32
      : event.key === "Home" ? min : event.key === "End" ? max : null;
    if (next !== null) { event.preventDefault(); setHeight(next); }
  });
  maximize?.addEventListener("click", () => { maximized = !maximized; apply(); });
  window.addEventListener("resize", apply);
  new ResizeObserver(apply).observe(main);
  apply();
  return apply;
}
