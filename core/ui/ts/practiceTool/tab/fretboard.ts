/** Pure score-to-fretboard projection and SVG view; no player or native bridge. */
import type { model } from "@coderline/alphatab";

export interface FretPosition { string: number; fret: number; pitch: number }
export interface FretboardState {
  name: string; tuning: number[]; capo: number; frets: number;
  notes: FretPosition[]; message: string;
}
export type NoteLabels = "none" | "frets" | "letters" | "solfege";
export const EMPTY_FRETBOARD: FretboardState = {
  name: "Fretboard", tuning: [], capo: 0, frets: 24, notes: [], message: "Open a Guitar Pro file to see its fretboard.",
};

/** Tuning is top-to-bottom; alphaTab note.string=1 is the bottom (lowest) string. */
export function instrumentForTrack(track?: model.Track): FretboardState {
  if (!track) return { ...EMPTY_FRETBOARD, notes: [] };
  const staff = track.staves.find(s => !s.isPercussion && s.tuning.length > 0);
  const name = track.name.trim() || `Track ${track.index + 1}`;
  if (!staff) return { ...EMPTY_FRETBOARD, name, notes: [], message: "This track has no fretted-string tuning (percussion or unfretted instrument)." };
  let frets = 24;
  for (const bar of staff.bars) for (const voice of bar.voices) for (const beat of voice.beats) {
    for (const note of beat.notes) if (note.isStringed && Number.isInteger(note.fret) && note.fret <= 96) frets = Math.max(frets, note.fret);
  }
  return { name, tuning: [...staff.tuning], capo: staff.capo, frets, notes: [], message: "" };
}

export function positionsForBeats(track: model.Track, beats: readonly model.Beat[]): FretPosition[] {
  const staff = track.staves.find(s => !s.isPercussion && s.tuning.length > 0);
  if (!staff) return [];
  const unique = new Map<string, FretPosition>();
  for (const beat of beats) {
    if (beat.voice.bar.staff !== staff || beat.isRest || beat.isEmpty) continue;
    for (const note of beat.notes) {
      if (!note.isStringed || !Number.isInteger(note.string) || !Number.isInteger(note.fret)
        || note.string < 1 || note.string > staff.tuning.length || note.fret < 0 || note.fret > 96 || !Number.isFinite(note.realValue)) continue;
      unique.set(`${note.string}:${note.fret}`, { string: note.string, fret: note.fret, pitch: note.realValue });
    }
  }
  return [...unique.values()];
}

export function pitchName(pitch: number, labels: NoteLabels = "letters"): string {
  const names = labels === "solfege"
    ? ["Do", "Do♯", "Re", "Re♯", "Mi", "Fa", "Fa♯", "Sol", "Sol♯", "La", "La♯", "Si"]
    : ["C", "C♯", "D", "D♯", "E", "F", "F♯", "G", "G♯", "A", "A♯", "B"];
  return names[((Math.round(pitch) % 12) + 12) % 12];
}

const NS = "http://www.w3.org/2000/svg";
function element(tag: string, attrs: Record<string, string | number>, text?: string): SVGElement {
  const node = document.createElementNS(NS, tag);
  for (const [key, value] of Object.entries(attrs)) node.setAttribute(key, String(value));
  if (text !== undefined) node.textContent = text;
  return node;
}

export type FretboardStyle = "realistic" | "schematic";
let viewId = 0;

/** Cached SVG instrument + keyed note layer. No playback timers or graphics libraries. */
export class FretboardView {
  private structureKey = "";
  private noteKey = "";
  private readonly id = `fretboard-${++viewId}`;
  private observer: ResizeObserver | null = null;
  private current: { state: FretboardState; labels: NoteLabels; showFrets: boolean; style: FretboardStyle } | null = null;
  private noteLayer: SVGElement | null = null;
  private description: SVGElement | null = null;
  private notes = new Map<string, SVGElement>();

  constructor(private readonly host: HTMLElement) {
    if (typeof ResizeObserver !== "undefined") {
      this.observer = new ResizeObserver(() => {
        if (this.current) this.render(this.current.state, this.current.labels, this.current.showFrets, this.current.style);
      });
      this.observer.observe(host);
    }
  }

  render(state: FretboardState, labels: NoteLabels, showFrets: boolean, style: FretboardStyle = "realistic"): void {
    this.current = { state, labels, showFrets, style };
    const minimumWidth = Math.max(1080, state.frets * 40 + 118);
    const width = Math.max(minimumWidth, this.host.clientWidth - 16);
    const height = Math.max(140, this.host.clientHeight || 210);
    const left = 102, top = 42, step = (width - left - 16) / state.frets;
    const gap = (height - 70) / Math.max(1, state.tuning.length - 1);
    const y = (row: number) => top + row * gap;
    const x = (fret: number) => fret === 0 ? left - 26 : left + (fret - 0.5) * step;
    const radius = Math.max(7, Math.min(13, (gap - 4) / 2, (step - 6) / 2));
    const key = JSON.stringify([state.name, state.tuning, state.capo, state.frets, state.message, labels, showFrets, style, width, height]);
    if (key !== this.structureKey) {
      this.structureKey = key;
      this.noteKey = "";
      this.notes.clear();
      this.host.replaceChildren();
      this.noteLayer = null;
      this.description = null;
      if (!state.tuning.length) {
        const message = document.createElement("p"); message.textContent = state.message;
        this.host.append(message); return;
      }
      const svg = element("svg", { viewBox: `0 0 ${width} ${height}`, role: "img", class: "fretboard-instrument", "data-style": style,
        "aria-label": `${state.name}: ${state.tuning.length} strings, ${state.frets} frets, capo ${state.capo}`, "aria-describedby": `${this.id}-description` });
      svg.style.minWidth = `${minimumWidth}px`;
      this.description = element("desc", { id: `${this.id}-description` });
      svg.append(this.description, this.definitions());
      svg.append(element("rect", { x: left - 4, y: 30, width: width - left - 8, height: height - 45, rx: 6, class: "fretboard-wood", fill: `url(#${this.id}-wood)` }));
      svg.append(element("rect", { x: left - 4, y: 30, width: width - left - 8, height: height - 45, rx: 6, class: "fretboard-grain", fill: `url(#${this.id}-grain)` }));
      svg.append(element("rect", { x: left - 4, y: 30, width: width - left - 8, height: height - 45, rx: 6, class: "fretboard-binding" }));
      for (let fret = 0; fret <= state.frets; fret++) {
        const position = fret % 12 === 0 || [3, 5, 7, 9].includes(fret % 12);
        svg.append(element("text", { x: x(fret), y: 18, class: `fretboard-label fretboard-fret-number${position ? " is-position" : ""}` }, String(fret)));
        if (fret > 0 && position) {
          for (const fraction of fret % 12 === 0 ? [0.28, 0.72] : [0.5]) {
            svg.append(element("circle", { cx: x(fret), cy: top + (height - 70) * fraction, r: 4.5, class: "fretboard-inlay", fill: `url(#${this.id}-pearl)` }));
          }
        }
        if (fret > 0) svg.append(element("rect", { x: left + fret * step - 2, y: 31, width: 4, height: height - 47, rx: 1.5, class: "fretboard-fret", fill: `url(#${this.id}-metal)` }));
      }
      svg.append(element("rect", { x: left - 5, y: 31, width: 8, height: height - 47, rx: 1.5, class: "fretboard-nut", fill: `url(#${this.id}-nut)` }));
      const highest = Math.max(...state.tuning), lowest = Math.min(...state.tuning);
      state.tuning.forEach((pitch, row) => {
        const thickness = 1.15 + (highest - pitch) / Math.max(1, highest - lowest) * 1.65;
        svg.append(element("line", { x1: left, x2: width - 16, y1: y(row) + 1.5, y2: y(row) + 1.5, class: "fretboard-wire-shadow", "stroke-width": thickness + 1 }));
        svg.append(element("line", { x1: left, x2: width - 16, y1: y(row), y2: y(row), class: "fretboard-string", "stroke-width": thickness }));
        if (pitch <= 50) svg.append(element("line", { x1: left, x2: width - 16, y1: y(row), y2: y(row), class: "fretboard-string-wrap", "stroke-width": thickness, "stroke-dasharray": "1 2.5" }));
        const badge = element("g", { class: "fretboard-tuning" });
        const effectivePitch = pitch + state.capo;
        badge.append(element("title", {}, `Tuning ${pitchName(pitch)}${Math.floor(pitch / 12) - 1}${state.capo ? `; capo ${state.capo}: ${pitchName(effectivePitch)}` : ""}`));
        badge.append(element("rect", { x: 4, y: y(row) - 10, width: 43, height: 20, rx: 5 }));
        badge.append(element("text", { x: 25.5, y: y(row) + 4, class: "fretboard-label" }, `${pitchName(effectivePitch, labels)}${Math.floor(effectivePitch / 12) - 1}`));
        svg.append(badge);
      });
      this.noteLayer = element("g", { class: "fretboard-active-notes" });
      svg.append(this.noteLayer);
      this.host.append(svg);
    }
    if (!this.noteLayer) return;
    const noteKey = JSON.stringify(state.notes);
    if (noteKey === this.noteKey) return;
    this.noteKey = noteKey;
    const active = new Set<string>();
    const descriptions: string[] = [];
    for (const note of state.notes) {
      const noteId = `${note.string}:${note.fret}:${note.pitch}`;
      active.add(noteId);
      const title = `String ${note.string}, fret ${note.fret}, ${pitchName(note.pitch)}`;
      descriptions.push(title);
      if (this.notes.has(noteId)) continue;
      const cy = y(state.tuning.length - note.string), cx = x(note.fret);
      const label = labels === "letters" || labels === "solfege" ? pitchName(note.pitch, labels) : labels === "frets" || showFrets ? String(note.fret) : "";
      const group = element("g", { class: "fretboard-note", "data-string": note.string, "data-fret": note.fret, "data-pitch": note.pitch });
      group.append(element("title", {}, title));
      group.append(element("circle", { cx, cy, r: radius + 4, class: "fretboard-note-halo" }));
      group.append(element("circle", { cx, cy, r: radius, class: "fretboard-note-dot", fill: `url(#${this.id}-note)` }));
      if (label) group.append(element("text", { x: cx, y: cy, "font-size": label.length > 2 ? 8.5 : 11 }, label));
      this.noteLayer.append(group); this.notes.set(noteId, group);
    }
    for (const [id, node] of this.notes) if (!active.has(id)) { node.remove(); this.notes.delete(id); }
    if (this.description) this.description.textContent = descriptions.length ? descriptions.join("; ") : "No active notes at this position.";
  }

  private definitions(): SVGElement {
    const defs = element("defs", {});
    const gradient = (name: string, stops: [string, string][], horizontal = false) => {
      const node = element("linearGradient", { id: `${this.id}-${name}`, x1: "0%", y1: "0%", x2: horizontal ? "100%" : "0%", y2: horizontal ? "0%" : "100%" });
      for (const [offset, color] of stops) node.append(element("stop", { offset, "stop-color": color }));
      defs.append(node);
    };
    gradient("wood", [["0%", "#17100f"], ["22%", "#38261f"], ["55%", "#2c201b"], ["82%", "#38271f"], ["100%", "#160f0e"]]);
    gradient("metal", [["0%", "#414c58"], ["35%", "#cdd4dc"], ["55%", "#f6f4ed"], ["100%", "#5a6570"]], true);
    gradient("nut", [["0%", "#8e897b"], ["45%", "#ede3ca"], ["100%", "#9f9582"]], true);
    gradient("pearl", [["0%", "#d7d4c5"], ["50%", "#a8aa9f"], ["100%", "#5f6765"]]);
    gradient("note", [["0%", "#ffdb93"], ["45%", "#ffa14b"], ["100%", "#e9752e"]]);
    const grain = element("pattern", { id: `${this.id}-grain`, width: 230, height: 44, patternUnits: "userSpaceOnUse" });
    grain.append(element("path", { d: "M0 4 Q65 0 125 6 T230 4 M0 17 Q70 11 150 18 T230 16 M0 31 Q90 38 175 30 T230 33 M0 42 Q65 38 145 42 T230 40", class: "fretboard-grain-lines" }));
    defs.append(grain); return defs;
  }

  dispose(): void {
    this.observer?.disconnect(); this.observer = null;
    this.current = null; this.notes.clear(); this.noteLayer = null; this.description = null;
  }
}
