import type { AlphaTabApi, model } from "@coderline/alphatab";

export interface PracticeTrack {
  index: number;
  name: string;
  muted: boolean;
  solo: boolean;
  audible: boolean;
  sharedChannels: boolean;
  volume: number;
}
export interface ScorePracticeState {
  speed: number;
  loopStart: number | null;
  loopEnd: number | null;
  loopEnabled: boolean;
  barCount: number;
  tracks: PracticeTrack[];
}

/** Per-song MIDI practice state. It never changes the score model or reference transport. */
export class ScorePractice {
  private speed = 100;
  private loopStart: number | null = null;
  private loopEnd: number | null = null;
  private loopEnabled = false;
  private soloIndex: number | null;
  private muted = new Set<number>();
  private active = false;
  private disposed = false;
  private tracks: model.Track[];
  private volumes = new Map<number, number>();
  private groups = new Map<number, Set<number>>();

  constructor(private api: AlphaTabApi, private changed: () => void) {
    this.tracks = api.score?.tracks ?? [];
    this.soloIndex = this.tracks.find(track => track.playbackInfo.isSolo)?.index ?? null;
    // MIDI channels are the smallest unit alphaTab can mute. Keep shared channels consistent.
    for (const track of this.tracks) {
      const group = new Set([track.index]);
      let expanded = true;
      while (expanded) {
        expanded = false;
        const channels = new Set(this.tracks.filter(t => group.has(t.index)).flatMap(t => this.channels(t)));
        for (const candidate of this.tracks) {
          if (!group.has(candidate.index) && this.channels(candidate).some(channel => channels.has(channel))) {
            group.add(candidate.index); expanded = true;
          }
        }
      }
      this.groups.set(track.index, group);
      if (this.tracks.some(t => group.has(t.index) && t.playbackInfo.isMute)) {
        for (const index of group) this.muted.add(index);
      }
    }
  }

  private channels(track: model.Track): number[] {
    return [track.playbackInfo.primaryChannel, track.playbackInfo.secondaryChannel];
  }

  getState(): ScorePracticeState {
    const solo = this.soloIndex === null ? null : this.groups.get(this.soloIndex);
    return {
      speed: this.speed, loopStart: this.loopStart, loopEnd: this.loopEnd,
      loopEnabled: this.loopEnabled, barCount: this.api.score?.masterBars.length ?? 0,
      tracks: this.tracks.map(track => ({
        index: track.index, name: track.name.trim() || `Track ${track.index + 1}`,
        muted: this.muted.has(track.index), solo: this.soloIndex === track.index,
        audible: solo ? solo.has(track.index) : !this.muted.has(track.index),
        sharedChannels: (this.groups.get(track.index)?.size ?? 0) > 1,
        volume: this.volumes.get(track.index) ?? this.originalVolume(track),
      })),
    };
  }

  private originalVolume(track: model.Track): number {
    const value = track.playbackInfo.volume;
    return Math.max(0, Math.min(100, (Number.isFinite(value) ? value : 15) / 16 * 100));
  }

  setVolume(index: number, value: number): void {
    if (this.disposed || !Number.isFinite(value)) return;
    const group = this.groups.get(index);
    if (!group) return;
    const volume = Math.max(0, Math.min(100, Math.round(value)));
    for (const member of group) this.volumes.set(member, volume);
    if (this.active) this.applyVolumes(group);
    this.changed();
  }

  private applyVolumes(group?: Set<number>): void {
    for (const track of this.tracks) {
      const volume = this.volumes.get(track.index);
      if (volume !== undefined && (!group || group.has(track.index))) {
        this.api.changeTrackVolume([track], volume / 100);
      }
    }
  }

  setSpeed(value: number): void {
    if (this.disposed || !Number.isFinite(value)) return;
    this.speed = Math.max(50, Math.min(150, Math.round(value / 5) * 5));
    if (this.active) this.api.playbackSpeed = this.speed / 100;
    this.changed();
  }

  setLoop(start: number, end: number): boolean {
    if (this.disposed || !this.range(start, end)) return false;
    this.loopStart = start; this.loopEnd = end;
    if (this.active) this.applyLoop();
    this.changed();
    return true;
  }

  setLoopEnabled(enabled: boolean): void {
    if (this.disposed) return;
    this.loopEnabled = enabled && this.loopStart !== null && this.loopEnd !== null && Boolean(this.range(this.loopStart, this.loopEnd));
    if (this.active) this.applyLoop();
    this.changed();
  }

  clearLoop(): void {
    if (this.disposed) return;
    this.loopStart = null; this.loopEnd = null; this.loopEnabled = false;
    if (this.active) this.applyLoop();
    this.changed();
  }

  toggleMute(index: number): void {
    if (this.disposed) return;
    const group = this.groups.get(index);
    if (!group) return;
    const muted = !this.muted.has(index);
    for (const member of group) {
      if (muted) this.muted.add(member);
      else this.muted.delete(member);
    }
    if (this.active) this.applyTracks();
    this.changed();
  }

  toggleSolo(index: number): void {
    if (this.disposed || !this.groups.has(index)) return;
    this.soloIndex = this.soloIndex === index ? null : index;
    if (this.active) this.applyTracks();
    this.changed();
  }

  /** Reapply after player creation/ready. Inactive mode only clears our range state. */
  apply(active = true): void {
    if (this.disposed) return;
    this.active = active;
    if (active) {
      this.api.playbackSpeed = this.speed / 100;
      this.applyTracks();
      this.applyVolumes();
      this.applyLoop();
    } else {
      this.api.isLooping = false;
      this.api.playbackRange = null;
      this.api.clearPlaybackRangeHighlight();
    }
  }

  private applyTracks(): void {
    const solo = this.soloIndex === null ? null : this.groups.get(this.soloIndex);
    this.api.changeTrackSolo(this.tracks, false);
    if (this.soloIndex !== null) {
      const track = this.tracks.find(t => t.index === this.soloIndex);
      if (track) this.api.changeTrackSolo([track], true);
    }
    for (const track of this.tracks) this.api.changeTrackMute([track], solo ? !solo.has(track.index) : this.muted.has(track.index));
  }

  private range(start: number, end: number): { startTick: number; endTick: number } | null {
    const bars = this.api.tickCache?.masterBars;
    const count = this.api.score?.masterBars.length ?? 0;
    if (!bars || !Number.isInteger(start) || !Number.isInteger(end) || start < 1 || end < start || end > count) return null;
    const first = bars.findIndex(bar => bar.masterBar.index === start - 1);
    if (first < 0) return null;
    const last = bars.slice(first).find(bar => bar.masterBar.index === end - 1);
    return last && last.end > bars[first].start ? { startTick: bars[first].start, endTick: last.end } : null;
  }

  private applyLoop(): void {
    const range = this.loopEnabled && this.loopStart !== null && this.loopEnd !== null ? this.range(this.loopStart, this.loopEnd) : null;
    this.api.isLooping = Boolean(range);
    this.api.playbackRange = range;
    this.refreshHighlight();
  }

  /** Repaint only after track/zoom/size render; no MIDI commands or seeks here. */
  refreshHighlight(): void {
    if (this.disposed || !this.active) return;
    const range = this.loopEnabled && this.loopStart !== null && this.loopEnd !== null ? this.range(this.loopStart, this.loopEnd) : null;
    if (!range) { this.api.clearPlaybackRangeHighlight(); return; }
    const tracks = new Set(this.api.tracks.map(track => track.index));
    const start = this.api.tickCache?.findBeat(tracks, range.startTick);
    const end = this.api.tickCache?.findBeat(tracks, range.endTick - 1);
    if (start && end) this.api.highlightPlaybackRange(start.beat, end.beat);
  }

  dispose(): void { this.disposed = true; this.active = false; }
}
