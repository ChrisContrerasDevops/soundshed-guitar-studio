/** Fretboard UI/preferences, independent of the score player and dock parent. */
import { getUiZoom } from "../../pointerDrag.js";
import { getAppSetting, updateAppSetting } from "../../appSettingsStore.js";
import { EMPTY_FRETBOARD, FretboardView, type FretboardState, type NoteLabels } from "./fretboard.js";

export const FRETBOARD_VISIBLE_KEY = "practiceTool.fretboardVisible";
let state: FretboardState = EMPTY_FRETBOARD;
let view: FretboardView | null = null;
let height = 190;
function labels(): NoteLabels {
  const value = getAppSetting("practiceTool.fretboardLabels");
  return value === "letters" || value === "solfege" ? value : "none";
}
export function updateFretboard(stateNow: FretboardState): void {
  state = stateNow;
  renderFretboardPanel();
}
export function renderFretboardPanel(): void {
  const panel = document.getElementById("score-fretboard-panel");
  const toggle = document.getElementById("score-fretboard-toggle");
  const visible = getAppSetting(FRETBOARD_VISIBLE_KEY) !== false;
  if (!panel || !toggle) return;
  panel.hidden = !visible;
  toggle.setAttribute("aria-expanded", String(visible));
  toggle.setAttribute("aria-pressed", String(visible));
  const title = document.getElementById("score-fretboard-instrument");
  if (title) title.textContent = state.tuning.length
    ? `${state.name} · ${state.tuning.length} strings${state.capo ? ` · Capo ${state.capo} (relative frets)` : ""}` : state.name;
  const labelSelect = document.getElementById("score-fretboard-labels") as HTMLSelectElement | null;
  if (labelSelect) labelSelect.value = labels();
  const frets = document.getElementById("score-fretboard-frets") as HTMLInputElement | null;
  const showFrets = getAppSetting("practiceTool.fretboardFrets") !== false;
  if (frets) frets.checked = showFrets;
  if (visible) view?.render(state, labels(), showFrets);
}
export function initializeFretboardPanel(): void {
  const host = document.getElementById("score-fretboard-view");
  const panel = document.getElementById("score-fretboard-panel");
  const handle = document.getElementById("score-fretboard-resize");
  if (!host || !panel || !handle || panel.dataset.bound) return;
  panel.dataset.bound = "true";
  view = new FretboardView(host);
  const setHeight = (value: number) => {
    height = Math.max(140, Math.min(320, value));
    host.style.height = `${height}px`;
    handle.setAttribute("aria-valuenow", String(height));
  };
  setHeight(height);
  const toggle = () => { updateAppSetting(FRETBOARD_VISIBLE_KEY, getAppSetting(FRETBOARD_VISIBLE_KEY) === false); renderFretboardPanel(); };
  document.getElementById("score-fretboard-toggle")?.addEventListener("click", toggle);
  document.getElementById("score-fretboard-hide")?.addEventListener("click", toggle);
  document.getElementById("score-fretboard-labels")?.addEventListener("change", event => {
    updateAppSetting("practiceTool.fretboardLabels", (event.target as HTMLSelectElement).value); renderFretboardPanel();
  });
  document.getElementById("score-fretboard-frets")?.addEventListener("change", event => {
    updateAppSetting("practiceTool.fretboardFrets", (event.target as HTMLInputElement).checked); renderFretboardPanel();
  });
  let drag: { id: number; y: number; height: number } | null = null;
  handle.addEventListener("pointerdown", event => {
    if (event.button !== 0) return;
    event.preventDefault();
    drag = { id: event.pointerId, y: event.clientY, height };
    handle.setPointerCapture(event.pointerId);
  });
  handle.addEventListener("pointermove", event => {
    if (drag?.id === event.pointerId) {
      setHeight(drag.height + (event.clientY - drag.y) / getUiZoom());
    }
  });
  const end = () => { drag = null; };
  handle.addEventListener("pointerup", end);
  handle.addEventListener("pointercancel", end);
  handle.addEventListener("lostpointercapture", end);
  handle.addEventListener("keydown", event => {
    if (!["ArrowUp", "ArrowDown", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    setHeight(event.key === "Home" ? 140 : event.key === "End" ? 320 : height + (event.key === "ArrowUp" ? -10 : 10));
  });
  renderFretboardPanel();
}
