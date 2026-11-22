import type { AlphaTabApi, synth } from "@coderline/alphatab";
import { getScoreVolume } from "./scoreVolume.js";
import { alphaTabVendorUrl } from "./alphaTabLoader.js";

export interface ScorePlayerState {
  ready: boolean;
  playing: boolean;
  position: number;
  duration: number;
  error: string;
}

/** Owns only synthesis loading and transport supervision, on the view's existing API. */
export class ScorePlayer {
  private disposed = false;
  private loadingStarted = false;
  private abort = new AbortController();
  private subscriptions: (() => void)[] = [];
  private loadTimer: ReturnType<typeof setTimeout> | null = null;
  private watch: ReturnType<typeof setInterval> | null = null;
  private lastProgress = 0;
  private appliedVolume: number | null = null;
  private state: ScorePlayerState = { ready: false, playing: false, position: 0, duration: 0, error: "" };

  constructor(private api: AlphaTabApi, private changed: () => void, private playingState: synth.PlayerState) {
    this.loadTimer = setTimeout(() => this.fail("Score audio could not be loaded. Retry audio or reopen the score."), 20000);
    this.subscriptions.push(
      api.player!.ready.on(() => { this.applyVolume(); this.loadSoundFont(); }),
      api.playerReady.on(() => {
        if (this.disposed || this.state.error) return;
        this.clearLoadTimer();
        this.applyVolume();
        this.state.ready = true;
        this.state.duration = api.endTime;
        this.changed();
      }),
      api.playerStateChanged.on((event) => {
        if (this.disposed) return;
        this.state.playing = event.state === this.playingState;
        if (event.stopped) this.state.position = api.timePosition;
        if (!this.state.playing) this.clearWatch();
        else if (this.watch === null) this.watchProgress();
        this.changed();
      }),
      api.playerPositionChanged.on((event) => {
        if (this.disposed) return;
        if (!event.isSeek && event.currentTime !== this.state.position) this.lastProgress = performance.now();
        this.state.position = event.currentTime;
        this.state.duration = event.endTime;
        this.changed();
      }),
    );
    this.applyVolume();
    if (api.player?.isReady) this.loadSoundFont();
  }

  applyVolume(): void {
    if (this.disposed) return;
    const { volume, muted } = getScoreVolume();
    const gain = muted ? 0 : volume / 100;
    if (gain !== this.appliedVolume) {
      this.api.masterVolume = gain;
      this.appliedVolume = gain;
    }
  }

  getState(): ScorePlayerState {
    return { ...this.state, ready: this.state.ready && this.api.isReadyForPlayback };
  }

  private loadSoundFont(): void {
    if (this.disposed || this.loadingStarted) return;
    this.loadingStarted = true;
    // Own the request so closing/replacing the score cancels it before it can reach an old player.
    void fetch(alphaTabVendorUrl("soundfont/sonivox.sf2"), { signal: this.abort.signal })
      .then(async (response) => {
        if (!response.ok) throw new Error(`SoundFont could not be loaded (${response.status}).`);
        const bytes = new Uint8Array(await response.arrayBuffer());
        if (!this.disposed && !this.abort.signal.aborted && !this.api.loadSoundFont(bytes)) {
          this.fail("The local SoundFont could not be read. Retry audio.");
        }
      })
      .catch((error: unknown) => {
        if (!this.disposed && !this.abort.signal.aborted) {
          this.fail(error instanceof Error ? error.message : String(error));
        }
      });
  }

  play(): void {
    if (this.disposed || !this.getState().ready || this.state.playing) return;
    try {
      // Keep this synchronous in the click handler: alphaTab activates Web Audio here.
      if (!this.api.play()) {
        this.fail("Audio is not ready. Retry audio, then press Play.");
        return;
      }
      this.watchProgress();
    } catch (error: unknown) {
      this.fail(error instanceof Error ? error.message : String(error));
    }
  }

  pause(): void {
    this.clearWatch();
    this.api.pause();
  }

  stop(): void {
    this.clearWatch();
    // AlphaSynth returns to A when a playback range is active; position events own the clock.
    this.api.stop();
  }

  seek(position: number): void {
    if (!this.getState().ready || !Number.isFinite(position)) return;
    this.api.timePosition = Math.max(0, Math.min(this.state.duration, position));
    this.lastProgress = performance.now();
  }

  fail(message: string): void {
    if (this.disposed) return;
    this.abort.abort();
    this.clearLoadTimer();
    this.clearWatch();
    this.state.error = message;
    this.state.ready = false;
    this.api.pause();
    this.state.playing = false;
    this.changed();
  }

  private watchProgress(): void {
    this.clearWatch();
    this.lastProgress = performance.now();
    // WebKit/worklet resume failures can be logged by alphaTab without raising api.error.
    this.watch = setInterval(() => {
      if (performance.now() - this.lastProgress > 10000) {
        this.fail("Score audio did not start or stopped responding. Retry audio, then press Play.");
      }
    }, 1000);
  }

  private clearLoadTimer(): void {
    if (this.loadTimer !== null) clearTimeout(this.loadTimer);
    this.loadTimer = null;
  }

  private clearWatch(): void {
    if (this.watch !== null) clearInterval(this.watch);
    this.watch = null;
  }

  dispose(): void {
    this.disposed = true;
    this.abort.abort();
    this.clearLoadTimer();
    this.clearWatch();
    for (const unsubscribe of this.subscriptions) unsubscribe();
    this.subscriptions = [];
  }
}
