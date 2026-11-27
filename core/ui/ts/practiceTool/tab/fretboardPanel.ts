/** Fretboard UI/preferences, independent of the score player and dock parent. */
import { getUiZoom } from "../../pointerDrag.js";
import { getAppSetting, updateAppSetting } from "../../appSettingsStore.js";
import { EMPTY_FRETBOARD, FretboardView, type FretboardState, type NoteLabels, type FretboardStyle } from "./fretboard.js";

export const FRETBOARD_VISIBLE_KEY = "practiceTool.fretboardVisible";
let state: FretboardState = EMPTY_FRETBOARD;
let view: FretboardView | null = null;
let height = 210;
function labels(): NoteLabels {
  const stored = getAppSetting("practiceTool.fretboardMarkers");
  if (stored === "frets" || stored === "letters" || stored === "solfege" || stored === "none") return stored;
  // Read older preferences without rewriting them until the user chooses a mode.
  const legacy = getAppSetting("practiceTool.fretboardLabels");
  if (legacy === "letters" || legacy === "solfege") return legacy;
  return getAppSetting("practiceTool.fretboardFrets") === false ? "none" : "frets";
}
function style(): FretboardStyle {
  return getAppSetting("practiceTool.fretboardStyle") === "schematic" ? "schematic" : "realistic";
}
function minimumHeight(): number { return Math.min(320, Math.max(140, 70 + (state.tuning.length - 1) * 28)); }
function applyHeight(): void {
  const applied = Math.max(minimumHeight(), Math.min(320, height));
  const host = document.getElementById("score-fretboard-view");
  if (host && host.style.height !== `${applied}px`) host.style.height = `${applied}px`;
  const handle = document.getElementById("score-fretboard-resize");
  handle?.setAttribute("aria-valuemin", String(minimumHeight()));
  handle?.setAttribute("aria-valuenow", String(applied));
  handle?.setAttribute("aria-valuetext", `Fretboard ${applied} pixels high`);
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
  panel.dataset.style = style();
  applyHeight();
  toggle.setAttribute("aria-expanded", String(visible));
  toggle.setAttribute("aria-pressed", String(visible));
  const title = document.getElementById("score-fretboard-instrument");
  if (title) title.textContent = state.tuning.length
    ? `${state.name} · ${state.tuning.length} strings${state.capo ? ` · Capo ${state.capo} (relative frets)` : ""}` : state.name;
  const labelSelect = document.getElementById("score-fretboard-labels") as HTMLSelectElement | null;
  if (labelSelect) labelSelect.value = labels();
  const styleSelect = document.getElementById("score-fretboard-style") as HTMLSelectElement | null;
  if (styleSelect) styleSelect.value = style();
  if (visible) view?.render(state, labels(), labels() === "frets", style());
}
export function initializeFretboardPanel(): void {
  const host = document.getElementById("score-fretboard-view");
  const panel = document.getElementById("score-fretboard-panel");
  const handle = document.getElementById("score-fretboard-resize");
  if (!host || !panel || !handle || panel.dataset.bound) return;
  panel.dataset.bound = "true";
  view?.dispose();
  view = new FretboardView(host);
  const setHeight = (value: number) => {
    height = Math.max(minimumHeight(), Math.min(320, value));
    applyHeight();
  };
  applyHeight();
  const toggle = () => { updateAppSetting(FRETBOARD_VISIBLE_KEY, getAppSetting(FRETBOARD_VISIBLE_KEY) === false); renderFretboardPanel(); };
  document.getElementById("score-fretboard-toggle")?.addEventListener("click", toggle);
  document.getElementById("score-fretboard-hide")?.addEventListener("click", () => {
    toggle(); document.getElementById("score-fretboard-toggle")?.focus();
  });
  document.getElementById("score-fretboard-labels")?.addEventListener("change", event => {
    updateAppSetting("practiceTool.fretboardMarkers", (event.target as HTMLSelectElement).value); renderFretboardPanel();
  });
  document.getElementById("score-fretboard-style")?.addEventListener("change", event => {
    updateAppSetting("practiceTool.fretboardStyle", (event.target as HTMLSelectElement).value); renderFretboardPanel();
  });
  let drag: { id: number; y: number; height: number } | null = null;
  handle.addEventListener("pointerdown", event => {
    if (event.button !== 0) return;
    event.preventDefault();
    drag = { id: event.pointerId, y: event.clientY, height: host.clientHeight };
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
    setHeight(event.key === "Home" ? minimumHeight() : event.key === "End" ? 320 : host.clientHeight + (event.key === "ArrowUp" ? -10 : 10));
  });
  renderFretboardPanel();
}
