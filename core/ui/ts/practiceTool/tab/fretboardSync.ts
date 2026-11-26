/** Read-only adapter to the existing alphaTab clock. Never depends on audible MIDI. */
import type { AlphaTabApi, model } from "@coderline/alphatab";
import { EMPTY_FRETBOARD, instrumentForTrack, positionsForBeats, type FretboardState } from "./fretboard.js";

export function beatsAtTick(api: AlphaTabApi, track: model.Track, tick: number): model.Beat[] {
  const result = api.tickCache?.findBeat(new Set([track.index]), tick);
  if (!result || tick < result.masterBar.start || tick >= result.masterBar.end) return [];
  let slice = result.beatLookup;
  const relative = tick - result.masterBar.start;
  // Cursor anchors may precede changes in another voice. Follow the actual time slices.
  while (slice.nextBeat && slice.nextBeat.start <= relative) slice = slice.nextBeat;
  if (relative < slice.start || relative >= slice.end) return [];
  return slice.highlightedBeats.map(item => item.beat);
}

export class FretboardSync {
  private track: model.Track | undefined;
  private instrument = EMPTY_FRETBOARD;
  private disposed = false;
  private currentTick: number;
  private readonly unsubscribe: (() => void)[];
  constructor(private readonly api: AlphaTabApi, private readonly changed: (state: FretboardState) => void) {
    this.currentTick = api.tickPosition;
    this.unsubscribe = [
      api.activeBeatsChanged.on(() => this.refresh()),
      api.playerPositionChanged.on(event => this.refresh(event.currentTick)),
      api.playerStateChanged.on(() => this.refresh()),
    ];
  }
  selectTrack(track?: model.Track): void {
    this.track = track;
    this.instrument = instrumentForTrack(track);
    this.refresh();
  }
  refresh(tick = this.currentTick): void {
    if (this.disposed) return;
    // Cursor notifications can be queued behind a seek/loop wrap. The notified
    // clock tick is authoritative; do not reread a stale player getter here.
    this.currentTick = tick;
    this.update(this.track ? beatsAtTick(this.api, this.track, tick) : []);
  }
  private update(beats: readonly model.Beat[]): void {
    if (this.disposed) return;
    this.changed({ ...this.instrument, notes: this.track ? positionsForBeats(this.track, beats) : [] });
  }
  dispose(): void {
    this.disposed = true;
    for (const off of this.unsubscribe) off();
    this.track = undefined;
    this.changed({ ...EMPTY_FRETBOARD, notes: [] });
  }
}
