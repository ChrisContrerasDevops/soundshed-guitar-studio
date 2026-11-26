/** Pure score-to-fretboard projection and SVG view; no player or native bridge. */
import type { model } from "@coderline/alphatab";

export interface FretPosition { string: number; fret: number; pitch: number }
export interface FretboardState {
  name: string; tuning: number[]; capo: number; frets: number;
  notes: FretPosition[]; message: string;
}
export type NoteLabels = "none" | "letters" | "solfege";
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

/** Redraw only on changed notes/instrument/options, never for every audio sample/tick. */
export class FretboardView {
  private signature = "";
  private current: { state: FretboardState; labels: NoteLabels; showFrets: boolean } | null = null;
  constructor(private readonly host: HTMLElement) {
    if (typeof ResizeObserver !== "undefined") {
      new ResizeObserver(() => {
        if (this.current) this.render(this.current.state, this.current.labels, this.current.showFrets);
      }).observe(host);
    }
  }
  render(state: FretboardState, labels: NoteLabels, showFrets: boolean): void {
    this.current = { state, labels, showFrets };
    const width = Math.max(1000, this.host.clientWidth - 16, state.frets * 42 + 68);
    const height = Math.max(140, this.host.clientHeight || 190);
    const signature = JSON.stringify([state, labels, showFrets, width, height]);
    if (signature === this.signature) return;
    this.signature = signature;
    this.host.replaceChildren();
    if (!state.tuning.length) {
      const message = document.createElement("p"); message.textContent = state.message;
      this.host.append(message); return;
    }
    const left = 84, top = 30, step = (width - left - 16) / state.frets;
    const y = (row: number) => top + row * (height - top - 22) / Math.max(1, state.tuning.length - 1);
    const svg = element("svg", { viewBox: `0 0 ${width} ${height}`, role: "img", "aria-label": `${state.name}: ${state.tuning.length} strings, ${state.frets} frets, capo ${state.capo}` });
    svg.append(element("rect", { x: left, y: top - 12, width: width - left - 16, height: height - top - 1, rx: 4, class: "fretboard-wood" }));
    for (let fret = 0; fret <= state.frets; fret++) {
      svg.append(element("line", { x1: left + fret * step, x2: left + fret * step, y1: top - 12, y2: height - 14, class: fret === 0 ? "fretboard-nut" : "fretboard-fret" }));
      if (showFrets) svg.append(element("text", { x: fret ? left + (fret - 0.5) * step : left - 25, y: 14, class: "fretboard-label" }, String(fret)));
      if ([3, 5, 7, 9, 12, 15, 17, 19, 21, 24].includes(fret)) {
        const x = left + (fret - 0.5) * step;
        for (const offset of fret % 12 === 0 ? [-15, 15] : [0]) svg.append(element("circle", { cx: x, cy: height / 2 + offset, r: 4, class: "fretboard-inlay" }));
      }
    }
    state.tuning.forEach((pitch, row) => {
      svg.append(element("line", { x1: left, x2: width - 16, y1: y(row), y2: y(row), class: "fretboard-string", "stroke-width": 1 + row * 0.24 }));
      svg.append(element("text", { x: 17, y: y(row) + 4, class: "fretboard-label" }, `${pitchName(pitch + state.capo, labels)}${Math.floor((pitch + state.capo) / 12) - 1}`));
    });
    for (const note of state.notes) {
      const row = state.tuning.length - note.string;
      const x = note.fret === 0 ? left - 25 : left + (note.fret - 0.5) * step;
      const label = [showFrets ? String(note.fret) : "", labels !== "none" ? pitchName(note.pitch, labels) : ""].filter(Boolean).join(" ");
      const group = element("g", { class: "fretboard-note", "data-string": note.string, "data-fret": note.fret, "data-pitch": note.pitch });
      group.append(element("title", {}, `String ${note.string}, fret ${note.fret}, ${pitchName(note.pitch)}`));
      const markerWidth = Math.max(22, label.length * 5.5 + 8);
      group.append(element("rect", { x: x - markerWidth / 2, y: y(row) - 11, width: markerWidth, height: 22, rx: 11 }));
      if (label) group.append(element("text", { x, y: y(row) + 3.5 }, label));
      svg.append(group);
    }
    this.host.append(svg);
  }
}
