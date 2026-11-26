import { beforeEach, describe, expect, it, vi } from "vitest";
import type { AlphaTabApi } from "@coderline/alphatab";
import { ScorePractice } from "../ts/practiceTool/tab/scorePractice.js";
const view = vi.hoisted(() => ({ practice: null as ScorePractice | null, ready: true }));
vi.mock('../ts/practiceTool/tab/tabView.js', () => ({ getScorePractice: () => view.practice, getScorePlaybackState: () => ({ mode: 'score', loaded: true, ready: view.ready }) }));
import { bindPracticeControls, renderPracticeControls } from "../ts/practiceTool/tab/practiceControls.js";
let volume: ReturnType<typeof vi.fn>;
beforeEach(() => {
  view.practice = null; view.ready = true;
  document.body.innerHTML = '<details id="practice-tool-tab-practice-options"><fieldset id="practice-tool-tab-practice"><div id="practice-tool-tab-midi-tracks"></div></fieldset></details>';
  renderPracticeControls();
  volume = vi.fn();
  const api = { score: { masterBars: [], tracks: ['Guitar', 'Bass'].map((name, index) => ({ index, name, playbackInfo: { volume: index ? 8 : 16, primaryChannel: index * 2, secondaryChannel: index * 2 + 1, isMute: false, isSolo: false } })) }, tracks: [],
    changeTrackVolume: volume, changeTrackSolo: vi.fn(), changeTrackMute: vi.fn(), clearPlaybackRangeHighlight: vi.fn(), playbackRange: null, isLooping: false };
  view.practice = new ScorePractice(api as unknown as AlphaTabApi, renderPracticeControls);
  view.practice.apply(); renderPracticeControls(); bindPracticeControls();
});
const fader = (index: number) => document.getElementById(`score-track-volume-${index}`) as HTMLInputElement;
const input = (node: HTMLInputElement, value: string) => { node.value = value; node.dispatchEvent(new Event('input', { bubbles: true })); };
describe('track gain controls', () => {
  it('labels every fader, retains its node/focus across repeated input and leaves the other level alone', () => {
    const guitar = fader(0); guitar.focus();
    expect(guitar.getAttribute('aria-label')).toBe('Volume Guitar');
    expect([guitar.min, guitar.max, guitar.step]).toEqual(['0', '100', '1']);
    expect(fader(1).value).toBe('50');
    for (const level of ['75', '40', '0']) {
      input(guitar, level);
      expect(fader(0)).toBe(guitar); expect(document.activeElement).toBe(guitar);
      expect(guitar.parentElement!.querySelector('output')!.textContent).toBe(`${level}%`);
      expect(fader(1).value).toBe('50');
    }
    expect(volume.mock.lastCall![1]).toBe(0);
    expect(guitar.getAttribute('aria-valuetext')).toBe('0%');
  });
  it('retains level through Mute/Solo and disables the entire mixer while the player is not ready', () => {
    input(fader(0), '35');
    document.querySelector<HTMLButtonElement>('[data-track-action="mute"][data-track-index="0"]')!.click();
    document.querySelector<HTMLButtonElement>('[data-track-action="solo"][data-track-index="1"]')!.click();
    expect(fader(0).value).toBe('35'); expect(fader(1).value).toBe('50');
    view.ready = false; renderPracticeControls();
    expect((document.getElementById('practice-tool-tab-practice') as HTMLFieldSetElement).disabled).toBe(true);
  });
});
