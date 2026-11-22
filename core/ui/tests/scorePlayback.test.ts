import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AlphaTabApi } from "@coderline/alphatab";
import { recordAppSetting, replaceAppSettings } from "../ts/appSettingsStore.js";
import { getScoreVolume, SCORE_VOLUME_KEY, SCORE_MUTED_KEY } from "../ts/practiceTool/tab/scoreVolume.js";
import { ScorePlayer } from "../ts/practiceTool/tab/scorePlayer.js";

function event<T = void>() {
  const listeners = new Set<(value: T) => void>();
  return { on: (listener: (value: T) => void) => { listeners.add(listener); return () => { listeners.delete(listener); }; }, emit: (value: T) => { for (const listener of listeners) listener(value); } };
}
class FakeApi {
  player = { ready: event(), isReady: true };
  playerReady = event();
  playerStateChanged = event<{ state: number; stopped: boolean }>();
  playerPositionChanged = event<{ currentTime: number; endTime: number; isSeek: boolean }>();
  masterVolume = 1;
  isReadyForPlayback = false;
  endTime = 20000;
  timePosition = 0;
  loadSoundFont = vi.fn(() => true);
  play = vi.fn(() => { this.playerStateChanged.emit({ state: 1, stopped: false }); return true; });
  pause = vi.fn(() => this.playerStateChanged.emit({ state: 0, stopped: false }));
  stop = vi.fn(() => this.playerStateChanged.emit({ state: 0, stopped: true }));
  ready() { this.isReadyForPlayback = true; this.playerReady.emit(); }
  position(currentTime: number, isSeek = false) { this.playerPositionChanged.emit({ currentTime, endTime: this.endTime, isSeek }); }
}
let api: FakeApi;
let player: ScorePlayer;
let changed: ReturnType<typeof vi.fn>;
const validResponse = () => ({ ok: true, arrayBuffer: async () => new Uint8Array([1, 2, 3]).buffer });
beforeEach(() => {
  replaceAppSettings({});
  vi.useFakeTimers();
  vi.stubGlobal("fetch", vi.fn().mockResolvedValue(validResponse()));
  api = new FakeApi(); changed = vi.fn();
});
afterEach(() => { player?.dispose(); vi.useRealTimers(); vi.unstubAllGlobals(); });
const mount = () => { player = new ScorePlayer(api as unknown as AlphaTabApi, changed, 1); return player; };

describe("score synthesis lifecycle", () => {
  it("uses the player stop position when an active loop returns to A", () => {
    mount(); api.ready(); player.play();
    api.stop.mockImplementation(() => {
      api.timePosition = 2400; api.position(2400, true);
      api.playerStateChanged.emit({ state: 0, stopped: true });
    });
    player.stop(); expect(player.getState()).toMatchObject({ playing: false, position: 2400 });
  });
  it("uses moderate gain, mutes without stopping transport and restores selected gain", () => {
    mount(); api.ready(); expect(api.masterVolume).toBe(0.4);
    player.play(); api.position(1000);
    recordAppSetting(SCORE_VOLUME_KEY, 73); player.applyVolume(); expect(api.masterVolume).toBe(0.73);
    recordAppSetting(SCORE_MUTED_KEY, true); player.applyVolume(); expect(api.masterVolume).toBe(0);
    api.position(2000); expect(player.getState()).toMatchObject({ playing: true, position: 2000 });
    expect(api.pause).not.toHaveBeenCalled(); expect(api.stop).not.toHaveBeenCalled();
    recordAppSetting(SCORE_VOLUME_KEY, 25); player.applyVolume(); expect(api.masterVolume).toBe(0);
    recordAppSetting(SCORE_MUTED_KEY, false); player.applyVolume(); expect(api.masterVolume).toBe(0.25);
    player.dispose(); mount(); expect(api.masterVolume).toBe(0.25);
  });
  it("validates persisted preferences and restores mute after player recreation", () => {
    replaceAppSettings({ [SCORE_VOLUME_KEY]: "broken", [SCORE_MUTED_KEY]: "true" });
    expect(getScoreVolume()).toEqual({ volume: 40, muted: false });
    recordAppSetting(SCORE_VOLUME_KEY, 150); expect(getScoreVolume().volume).toBe(100);
    recordAppSetting(SCORE_VOLUME_KEY, -3); expect(getScoreVolume().volume).toBe(0);
    replaceAppSettings({ [SCORE_VOLUME_KEY]: 65, [SCORE_MUTED_KEY]: true });
    mount(); api.ready(); expect(api.masterVolume).toBe(0);
    player.dispose(); mount(); expect(api.masterVolume).toBe(0);
    recordAppSetting(SCORE_MUTED_KEY, false); player.applyVolume(); expect(api.masterVolume).toBe(0.65);
  });
  it("loads local SoundFont once and never starts on load/ready", async () => {
    mount(); api.player.ready.emit(); await vi.advanceTimersByTimeAsync(0);
    expect(fetch).toHaveBeenCalledOnce();
    expect(String(vi.mocked(fetch).mock.calls[0][0])).toMatch(/dist\/vendor\/alphatab\/soundfont\/sonivox.sf2$/);
    expect(api.loadSoundFont).toHaveBeenCalledWith(new Uint8Array([1, 2, 3]));
    player.play(); expect(api.play).not.toHaveBeenCalled();
    api.ready(); expect(player.getState().ready).toBe(true); expect(api.play).not.toHaveBeenCalled();
  });
  it("calls play synchronously, preserves paused position, stops at zero and bounds seeking", () => {
    mount(); api.ready(); player.play(); expect(api.play).toHaveBeenCalledOnce();
    api.position(1234); player.pause(); expect(player.getState()).toMatchObject({ playing: false, position: 1234 });
    player.seek(99999); expect(api.timePosition).toBe(20000);
    player.seek(-1); expect(api.timePosition).toBe(0);
    player.seek(NaN); expect(api.timePosition).toBe(0);
    player.stop(); expect(api.stop).toHaveBeenCalledOnce(); expect(player.getState().position).toBe(0);
  });
  it("reports SoundFont failure without destroying the score", async () => {
    vi.mocked(fetch).mockResolvedValue({ ok: false, status: 404 } as Response);
    mount(); await vi.advanceTimersByTimeAsync(0);
    expect(player.getState()).toMatchObject({ ready: false, playing: false });
    expect(player.getState().error).toContain("404");
    expect(api.loadSoundFont).not.toHaveBeenCalled();
  });
  it("cancels requests and ignores a response after close", async () => {
    let resolve!: (value: Response) => void;
    vi.mocked(fetch).mockReturnValue(new Promise(done => { resolve = done; }));
    mount(); const signal = vi.mocked(fetch).mock.calls[0][1]?.signal;
    player.dispose(); expect(signal?.aborted).toBe(true);
    resolve(validResponse() as Response); await vi.advanceTimersByTimeAsync(0);
    expect(api.loadSoundFont).not.toHaveBeenCalled();
    const before = changed.mock.calls.length; api.ready(); api.position(4000);
    expect(changed).toHaveBeenCalledTimes(before);
  });
  it("times out initialization and can be recreated to retry", async () => {
    mount(); await vi.advanceTimersByTimeAsync(21000);
    expect(player.getState().error).toContain("could not be loaded");
    player.dispose(); mount(); api.ready(); expect(player.getState().error).toBe("");
    expect(player.getState().ready).toBe(true);
  });
  it("detects a stalled output even when play returned true", async () => {
    mount(); api.ready(); player.play(); await vi.advanceTimersByTimeAsync(11000);
    expect(player.getState().error).toContain("stopped responding");
    expect(player.getState().playing).toBe(false);
  });
  it("keeps advancing playback healthy and cancels monitoring on pause/dispose", async () => {
    mount(); api.ready(); player.play();
    for (let step = 1; step <= 4; ++step) { await vi.advanceTimersByTimeAsync(5000); api.position(step * 5000); }
    expect(player.getState().error).toBe(""); player.pause();
    await vi.advanceTimersByTimeAsync(20000); expect(player.getState().error).toBe("");
    player.dispose(); expect(vi.getTimerCount()).toBe(0);
  });
});
