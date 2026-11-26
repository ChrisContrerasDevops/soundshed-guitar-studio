import { readFileSync } from "node:fs";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { importer, type AlphaTabApi, type model } from "@coderline/alphatab";
import { EMPTY_FRETBOARD, FretboardView, instrumentForTrack, pitchName, positionsForBeats } from "../ts/practiceTool/tab/fretboard.js";
import { beatsAtTick, FretboardSync } from "../ts/practiceTool/tab/fretboardSync.js";
import { initializeFretboardPanel, renderFretboardPanel, updateFretboard } from "../ts/practiceTool/tab/fretboardPanel.js";
import { recordAppSetting, replaceAppSettings } from "../ts/appSettingsStore.js";

const score = () => importer.ScoreLoader.loadScoreFromBytes(new Uint8Array(readFileSync('tests/fixtures/guitar-studio/fretboard-exercise.gp')));
function emitter<T>() {
  const handlers = new Set<(event: T) => void>();
  return { on: (fn: (event: T) => void) => { handlers.add(fn); return () => handlers.delete(fn); }, emit: (event: T) => { for (const fn of handlers) fn(event); }, handlers };
}
beforeEach(() => { document.body.replaceChildren(); replaceAppSettings({}); });
describe("fretboard score projection", () => {
  it("reads a real GP fixture: seven strings, capo, chord and four-string bass", () => {
    const [guitar, bass] = score().tracks;
    expect(instrumentForTrack(guitar)).toMatchObject({ tuning: [64, 59, 55, 50, 45, 40, 35], capo: 2, frets: 24 });
    const first = guitar.staves[0].bars[0].voices[0].beats[0];
    expect(positionsForBeats(guitar, [first])).toEqual([
      { string: 1, fret: 0, pitch: 37 }, { string: 2, fret: 2, pitch: 44 }, { string: 3, fret: 2, pitch: 49 },
    ]);
    expect(instrumentForTrack(bass).tuning).toEqual([43, 38, 33, 28]);
    expect(positionsForBeats(bass, [first])).toEqual([]);
    expect(positionsForBeats(guitar, [guitar.staves[0].bars[3].voices[0].beats[0]])).toEqual([]);
  });
  it("adapts alternate tuning and a five-string bass without assuming guitar pitches", () => {
    const bass = score().tracks[1];
    bass.staves[0].stringTuning.tunings = [43, 38, 33, 28, 23];
    expect(instrumentForTrack(bass).tuning).toEqual([43, 38, 33, 28, 23]);
    const beat = bass.staves[0].bars[0].voices[0].beats[0]; beat.notes[0].string = 1;
    expect(positionsForBeats(bass, [beat])).toEqual([{ string: 1, fret: 0, pitch: 23 }]);
    bass.staves[0].stringTuning.tunings[4] = 21;
    expect(positionsForBeats(bass, [beat])[0].pitch).toBe(21);
  });
  it("keeps written tied positions and filters invalid/unfretted/percussion notes", () => {
    const guitar = score().tracks[0], staff = guitar.staves[0];
    const beat = staff.bars[0].voices[0].beats[0];
    beat.notes[0].isTieDestination = true;
    expect(positionsForBeats(guitar, [beat, beat])).toHaveLength(3);
    beat.notes[0].fret = -1; expect(positionsForBeats(guitar, [beat])).toHaveLength(2);
    staff.isPercussion = true; expect(instrumentForTrack(guitar).tuning).toEqual([]);
    expect(positionsForBeats(guitar, [beat])).toEqual([]);
    expect(instrumentForTrack().message).toContain('Open');
    expect(pitchName(66, 'solfege')).toBe('Fa♯');
  });
  it("draws high strings on top, chord dots, optional names/frets and safe track names", () => {
    const guitar = score().tracks[0]; guitar.name = '<img src=x onerror=alert(1)>';
    const host = document.createElement('div'); const view = new FretboardView(host);
    const state = instrumentForTrack(guitar); state.notes = positionsForBeats(guitar, [guitar.staves[0].bars[0].voices[0].beats[0]]);
    view.render(state, 'letters', true);
    expect(host.querySelectorAll('.fretboard-note')).toHaveLength(3);
    const high = host.querySelector('[data-string="3"] rect')!;
    const low = host.querySelector('[data-string="1"] rect')!;
    expect(Number(high.getAttribute('y'))).toBeLessThan(Number(low.getAttribute('y')));
    expect(host.querySelector('img')).toBeNull(); expect(host.textContent).toContain('C♯');
    view.render(state, 'none', false); expect(host.querySelector('.fretboard-note text')).toBeNull();
    view.render(EMPTY_FRETBOARD, 'none', true); expect(host.querySelector('svg')).toBeNull();
  });
});
describe('fretboard timing adapter', () => {
  it('uses the current intra-beat slice, repeat-pass ticks and clears out-of-range ticks', () => {
    const track = score().tracks[0], [first, second] = track.staves[0].bars[0].voices[0].beats;
    const slice2 = { start: 240, end: 480, highlightedBeats: [{ beat: second }], nextBeat: null };
    const api = { tickCache: { findBeat: vi.fn(() => ({ masterBar: { start: 4000, end: 7840 }, beatLookup: { start: 0, end: 240, highlightedBeats: [{ beat: first }], nextBeat: slice2 } })) } } as unknown as AlphaTabApi;
    expect(beatsAtTick(api, track, 4100)).toEqual([first]);
    expect(beatsAtTick(api, track, 4300)).toEqual([second]);
    expect(beatsAtTick(api, track, 4500)).toEqual([]);
    expect(beatsAtTick(api, track, 0)).toEqual([]);
  });
  it('follows active chords, paused seek, loop stop and selected track independently of mute; unsubscribes', () => {
    const [guitar, bass] = score().tracks;
    const first = guitar.staves[0].bars[0].voices[0].beats[0];
    const activeBeatsChanged = emitter<{ activeBeats: model.Beat[] }>();
    const playerPositionChanged = emitter<{ currentTick: number }>();
    const playerStateChanged = emitter<object>();
    const api = { activeBeatsChanged, playerPositionChanged, playerStateChanged, tickPosition: 0,
      tickCache: { findBeat: vi.fn((_tracks, tick) => ({ masterBar: { start: 0, end: 4000 }, beatLookup: { start: 0, end: 4000, highlightedBeats: tick < 100 ? [{ beat: first }] : [], nextBeat: null } })) } };
    const changed = vi.fn(); const sync = new FretboardSync(api as unknown as AlphaTabApi, changed);
    sync.selectTrack(guitar); expect(changed.mock.lastCall![0].notes).toHaveLength(3);
    guitar.playbackInfo.isMute = true;
    activeBeatsChanged.emit({ activeBeats: [first] }); expect(changed.mock.lastCall![0].notes).toHaveLength(3);
    playerPositionChanged.emit({ currentTick: 100 }); expect(changed.mock.lastCall![0].notes).toEqual([]);
    activeBeatsChanged.emit({ activeBeats: [first] }); // Late cursor callback; getter still says 0.
    expect(changed.mock.lastCall![0].notes).toEqual([]);
    playerPositionChanged.emit({ currentTick: 0 }); expect(changed.mock.lastCall![0].notes).toHaveLength(3);
    playerStateChanged.emit({}); expect(changed.mock.lastCall![0].notes).toHaveLength(3);
    sync.selectTrack(bass); expect(changed.mock.lastCall![0].notes).toEqual([]);
    sync.dispose(); const count = changed.mock.calls.length;
    activeBeatsChanged.emit({ activeBeats: [first] }); playerPositionChanged.emit({ currentTick: 0 });
    expect(changed).toHaveBeenCalledTimes(count); expect(playerStateChanged.handlers.size).toBe(0);
    expect(changed.mock.lastCall![0].tuning).toEqual([]);
  });
});
describe('fretboard panel controls', () => {
  it('persists visibility/options, restores engine preferences and supports keyboard resize', () => {
    document.body.innerHTML = '<button id="score-fretboard-toggle"></button><section id="score-fretboard-panel"><span id="score-fretboard-instrument"></span><select id="score-fretboard-labels"><option value="none"></option><option value="letters"></option></select><input id="score-fretboard-frets" type="checkbox"><button id="score-fretboard-hide"></button><div id="score-fretboard-view"></div><div id="score-fretboard-resize"></div></section>';
    initializeFretboardPanel(); const panel = document.getElementById('score-fretboard-panel')!;
    document.getElementById('score-fretboard-hide')!.click(); expect(panel.hidden).toBe(true);
    renderFretboardPanel(); expect(panel.hidden).toBe(true);
    recordAppSetting('practiceTool.fretboardVisible', true); renderFretboardPanel(); expect(panel.hidden).toBe(false);
    updateFretboard(instrumentForTrack(score().tracks[1])); expect(panel.querySelector('svg')).not.toBeNull();
    const handle = document.getElementById('score-fretboard-resize')!;
    handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'End' })); expect(handle.getAttribute('aria-valuenow')).toBe('320');
    handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home' })); expect(handle.getAttribute('aria-valuenow')).toBe('140');
    document.getElementById('score-fretboard-toggle')!.click(); expect(panel.hidden).toBe(true);
  });
});
