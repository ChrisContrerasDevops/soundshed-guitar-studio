const SCORE_MIN = 320;
const AMP_MIN = 360;
const HANDLE_WIDTH = 8;

/** Session-only layout. alphaTab's existing ResizeObserver reflows the same renderer. */
export function initializeScoreDockLayout(main: HTMLElement, dock: HTMLElement): () => void {
  const handle = document.getElementById("score-dock-separator");
  const maximize = document.getElementById("score-dock-maximize");
  let preferredWidth: number | null = null;
  let maximized = false;
  const wide = () => window.innerWidth > 1000;
  const bounds = () => ({ min: SCORE_MIN, max: Math.max(SCORE_MIN, main.clientWidth - AMP_MIN - HANDLE_WIDTH) });
  const apply = () => {
    const { min, max } = bounds();
    const width = Math.max(min, Math.min(max, preferredWidth ?? main.clientWidth * 0.46));
    main.style.setProperty("--score-dock-width", `${width}px`);
    main.classList.toggle("score-dock-maximized", maximized && !dock.hidden);
    if (maximize) {
      maximize.textContent = maximized ? "Restore" : "Maximize";
      maximize.setAttribute("aria-label", maximized ? "Restore score panel layout" : "Maximize score panel");
      maximize.setAttribute("aria-pressed", String(maximized));
    }
    if (handle) {
      handle.hidden = dock.hidden || maximized || !wide();
      handle.setAttribute("aria-valuemin", String(min));
      handle.setAttribute("aria-valuemax", String(max));
      handle.setAttribute("aria-valuenow", String(Math.round(width)));
      handle.setAttribute("aria-valuetext", `Score panel ${Math.round(width)} pixels wide`);
    }
  };
  const setWidth = (value: number) => {
    const { min, max } = bounds();
    preferredWidth = Math.max(min, Math.min(max, value));
    apply();
  };
  handle?.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || !wide() || maximized || dock.hidden) return;
    event.preventDefault();
    const start = dock.getBoundingClientRect().width;
    const startX = event.clientX;
    const previous = preferredWidth;
    handle.setPointerCapture(event.pointerId);
    document.body.classList.add("score-dock-resizing");
    const move = (next: PointerEvent) => setWidth(start + startX - next.clientX);
    const finish = (end: PointerEvent) => {
      handle.removeEventListener("pointermove", move);
      handle.removeEventListener("pointerup", finish);
      handle.removeEventListener("pointercancel", finish);
      handle.removeEventListener("lostpointercapture", finish);
      if (handle.hasPointerCapture(event.pointerId)) handle.releasePointerCapture(event.pointerId);
      document.body.classList.remove("score-dock-resizing");
      if (end.type === "pointercancel" || end.type === "lostpointercapture") {
        preferredWidth = previous;
        apply();
      }
    };
    handle.addEventListener("pointermove", move);
    handle.addEventListener("pointerup", finish);
    handle.addEventListener("pointercancel", finish);
    handle.addEventListener("lostpointercapture", finish);
  });
  handle?.addEventListener("keydown", (event) => {
    if (!wide() || maximized || dock.hidden) return;
    const { min, max } = bounds();
    const current = dock.getBoundingClientRect().width;
    const next = event.key === "ArrowLeft" ? current + 32 : event.key === "ArrowRight" ? current - 32
      : event.key === "Home" ? min : event.key === "End" ? max : null;
    if (next !== null) { event.preventDefault(); setWidth(next); }
  });
  maximize?.addEventListener("click", () => { maximized = !maximized; apply(); });
  window.addEventListener("resize", apply);
  new ResizeObserver(apply).observe(main);
  apply();
  return apply;
}
