import { describe, expect, it, vi } from "vitest";
import type { AlphaTabApi } from "@coderline/alphatab";
import { ScorePractice } from "../ts/practiceTool/tab/scorePractice.js";

function fixture(shared = false, solo = false) {
  const tracks = [
    { index: 0, name: "Guitar", playbackInfo: { primaryChannel: 0, secondaryChannel: 1, isMute: false, isSolo: false } },
    { index: 1, name: "Bass", playbackInfo: { primaryChannel: shared ? 1 : 2, secondaryChannel: 3, isMute: true, isSolo: solo } },
    { index: 2, name: "  ", playbackInfo: { primaryChannel: 9, secondaryChannel: 9, isMute: false, isSolo: false } },
  ];
  const api = {
    score: { tracks, masterBars: [{}, {}, {}] }, tracks: [tracks[0]],
    tickCache: {
      masterBars: [0, 1, 0, 1, 2].map((bar, i) => ({ masterBar: { index: bar }, start: i * 100, end: (i + 1) * 100 })),
      findBeat: vi.fn((_tracks: Set<number>, tick: number) => ({ beat: { id: tick } })),
    },
    playbackSpeed: 1, isLooping: false, playbackRange: null as { startTick: number; endTick: number } | null,
    changeTrackVolume: vi.fn(), changeTrackSolo: vi.fn(), changeTrackMute: vi.fn(), clearPlaybackRangeHighlight: vi.fn(), highlightPlaybackRange: vi.fn(),
  };
  const changed = vi.fn();
  const practice = new ScorePractice(api as unknown as AlphaTabApi, changed);
  return { api, practice, changed, tracks };
}

describe("score MIDI practice", () => {
  it("starts at normal speed and rounds/clamps to five percent without pitch or transport", () => {
    const { api, practice } = fixture();
    expect(practice.getState().speed).toBe(100);
    practice.apply(); practice.setSpeed(78); expect(api.playbackSpeed).toBe(0.8);
    practice.setSpeed(2); expect(api.playbackSpeed).toBe(0.5);
    practice.setSpeed(199); expect(api.playbackSpeed).toBe(1.5);
    practice.setSpeed(NaN); expect(practice.getState().speed).toBe(150);
    practice.setSpeed(100); expect(api.playbackSpeed).toBe(1);
    expect(api).not.toHaveProperty("changeTrackTranspositionPitch");
  });
  it("maps inclusive A-B to the first contiguous interval including internal repeats", () => {
    const { api, practice } = fixture(); practice.apply();
    expect(practice.setLoop(1, 2)).toBe(true); practice.setLoopEnabled(true);
    expect(api.playbackRange).toEqual({ startTick: 0, endTick: 200 }); expect(api.isLooping).toBe(true);
    practice.setLoop(2, 3); expect(api.playbackRange).toEqual({ startTick: 100, endTick: 500 });
    practice.setSpeed(50); expect(api.playbackRange).toEqual({ startTick: 100, endTick: 500 });
    expect(api.highlightPlaybackRange).toHaveBeenLastCalledWith({ id: 100 }, { id: 499 });
  });
  it("supports a single bar, disables to full song, keeps selection until clear", () => {
    const { api, practice } = fixture(); practice.apply(); practice.setLoop(2, 2); practice.setLoopEnabled(true);
    expect(api.playbackRange).toEqual({ startTick: 100, endTick: 200 });
    practice.setLoopEnabled(false); expect(api.playbackRange).toBeNull(); expect(api.isLooping).toBe(false);
    expect(practice.getState()).toMatchObject({ loopStart: 2, loopEnd: 2, loopEnabled: false });
    practice.setLoopEnabled(true); expect(api.playbackRange).toEqual({ startTick: 100, endTick: 200 });
    practice.clearLoop(); expect(practice.getState()).toMatchObject({ loopStart: null, loopEnd: null, loopEnabled: false });
    expect(api.playbackRange).toBeNull();
  });
  it("rejects malformed bounds or absent passes without corrupting selection", () => {
    const { api, practice } = fixture(); practice.setLoop(1, 2);
    for (const [start, end] of [[0, 2], [3, 2], [1, 4], [NaN, 2], [1.2, 2]]) expect(practice.setLoop(start, end)).toBe(false);
    api.tickCache.masterBars = api.tickCache.masterBars.filter(bar => bar.masterBar.index !== 2);
    expect(practice.setLoop(1, 3)).toBe(false);
    expect(practice.getState()).toMatchObject({ loopStart: 1, loopEnd: 2 });
  });
  it("temporarily overrides manual mutes during Solo and restores them on exit", () => {
    const { api, practice, tracks } = fixture(); practice.apply();
    expect(practice.getState().tracks.map(t => t.audible)).toEqual([true, false, true]);
    practice.toggleSolo(1); expect(practice.getState().tracks.map(t => t.audible)).toEqual([false, true, false]);
    expect(api.changeTrackMute).toHaveBeenCalledWith([tracks[1]], false);
    practice.toggleMute(0); practice.toggleSolo(1);
    expect(practice.getState().tracks.map(t => t.audible)).toEqual([false, false, true]);
    expect(tracks[0].playbackInfo.isMute).toBe(false);
    expect(practice.getState().tracks[2].name).toBe("Track 3");
  });
  it("keeps MIDI track controls separate from visual selection and master gain", () => {
    const { api, practice, tracks } = fixture(); practice.apply(); practice.toggleMute(0);
    expect(api.changeTrackMute).toHaveBeenLastCalledWith([tracks[2]], false);
    expect(practice.getState().tracks).toHaveLength(3); expect(api.tracks).toEqual([tracks[0]]);
    expect(api).not.toHaveProperty("masterVolume");
  });
  it("groups shared channels and honors an initial Guitar Pro Solo", () => {
    const { practice } = fixture(true, true); practice.apply();
    expect(practice.getState().tracks.map(t => t.audible)).toEqual([true, true, false]);
    expect(practice.getState().tracks.slice(0, 2).every(t => t.sharedChannels && t.muted)).toBe(true);
    practice.toggleSolo(1); practice.toggleMute(0);
    expect(practice.getState().tracks.map(t => t.muted)).toEqual([false, false, false]);
  });
  it("retains state across player modes, reapplies on ready and is inert after disposal", () => {
    const { api, practice, changed } = fixture(); practice.apply(); practice.setSpeed(125);
    practice.setLoop(1, 2); practice.setLoopEnabled(true); practice.toggleMute(0);
    api.changeTrackMute.mockClear(); api.changeTrackSolo.mockClear();
    practice.apply(false); practice.setSpeed(75); practice.toggleMute(2);
    expect(api.playbackSpeed).toBe(1.25); expect(api.changeTrackMute).not.toHaveBeenCalled(); expect(api.changeTrackSolo).not.toHaveBeenCalled();
    expect(api.playbackRange).toBeNull();
    practice.apply(); expect(api.playbackSpeed).toBe(0.75); expect(api.playbackRange).toEqual({ startTick: 0, endTick: 200 });
    api.changeTrackMute.mockClear(); const calls = changed.mock.calls.length;
    practice.dispose(); practice.setSpeed(150); practice.toggleSolo(0); practice.apply(); practice.clearLoop();
    expect(api.changeTrackMute).not.toHaveBeenCalled(); expect(changed).toHaveBeenCalledTimes(calls);
    expect(practice.getState().speed).toBe(75);
  });
  it("keeps file levels until edited, changes only the target MIDI gain and validates input", () => {
    const { api, practice, tracks } = fixture();
    Object.assign(tracks[0].playbackInfo, { volume: 8 });
    expect(practice.getState().tracks[0].volume).toBe(50);
    practice.apply(); expect(api.changeTrackVolume).not.toHaveBeenCalled();
    practice.setVolume(0, 37.6);
    expect(practice.getState().tracks[0].volume).toBe(38);
    expect(api.changeTrackVolume).toHaveBeenLastCalledWith([tracks[0]], 0.38);
    expect(practice.getState().tracks[1].volume).toBe(93.75);
    expect(tracks[0].playbackInfo).toHaveProperty('volume', 8);
    expect(api).not.toHaveProperty('masterVolume');
    practice.setVolume(0, -2); expect(practice.getState().tracks[0].volume).toBe(0);
    practice.setVolume(0, 150); expect(practice.getState().tracks[0].volume).toBe(100);
    const calls = api.changeTrackVolume.mock.calls.length;
    practice.setVolume(0, NaN); practice.setVolume(0, Infinity); practice.setVolume(99, 50);
    expect(api.changeTrackVolume).toHaveBeenCalledTimes(calls);
  });
  it("retains volume through mute/solo, inactive mode/retry and resets with a new song controller", () => {
    const { api, practice, tracks } = fixture(); practice.apply(); practice.setVolume(0, 25);
    practice.toggleMute(0); practice.toggleSolo(0); practice.toggleSolo(0);
    expect(practice.getState().tracks[0].volume).toBe(25);
    practice.apply(false); api.changeTrackVolume.mockClear(); practice.setVolume(0, 60);
    expect(api.changeTrackVolume).not.toHaveBeenCalled();
    practice.apply(); expect(api.changeTrackVolume).toHaveBeenCalledWith([tracks[0]], 0.6);
    const fresh = new ScorePractice(api as unknown as AlphaTabApi, vi.fn());
    expect(fresh.getState().tracks[0].volume).toBe(93.75);
    practice.dispose(); api.changeTrackVolume.mockClear(); practice.setVolume(0, 80); practice.apply();
    expect(api.changeTrackVolume).not.toHaveBeenCalled();
  });
  it("links levels of shared MIDI channels and leaves independent tracks alone", () => {
    const { api, practice, tracks } = fixture(true); practice.apply(); practice.setVolume(1, 0);
    expect(practice.getState().tracks.map(t => t.volume)).toEqual([0, 0, 93.75]);
    expect(api.changeTrackVolume.mock.calls).toEqual([[[tracks[0]], 0], [[tracks[1]], 0]]);
  });

});
