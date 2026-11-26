import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
const flags = vi.hoisted(() => ({ enabled: true }));
vi.mock("../ts/featureFlags.js", () => ({ Features: { PracticeTool: "practiceTool", ToneSharing: "toneSharing", Tone3000: "tone3000" }, isFeatureEnabled: () => flags.enabled, isJamExperienceEnabled: () => true, FEATURE_FLAGS_CHANGED_EVENT: "testFeaturesChanged" }));
vi.mock("../ts/settings.js", () => ({ initSettingsPanel: vi.fn(), refreshTone3000ApiKeyField: vi.fn(), activateEquipmentTab: vi.fn(), activateLibraryTab: vi.fn(), activateAdvancedSubTab: vi.fn(), setSettingsViewStateSuppressed: vi.fn() }));
vi.mock("../ts/tone3000.js", () => ({ ensureTone3000Session: vi.fn() }));
vi.mock("../ts/jam.js", () => ({ handleJamPanelActivated: vi.fn(), initializeJamPanel: vi.fn() }));
vi.mock("../ts/toneSharingPanel.js", () => ({ initializeToneSharingPanel: vi.fn() }));
vi.mock("../ts/signalPath/layout.js", () => ({ scheduleSignalPathLayoutAdapt: vi.fn() }));
import { initializeIconBarTabs, switchMainPanel, applyUiViewState } from "../ts/navigation.js";
import { getNavigationViewState } from "../ts/navigationState.js";
import { initializeScoreDock } from "../ts/practiceTool/tab/dock.js";

let section: HTMLElement;
beforeEach(() => {
  flags.enabled = true;
  vi.useFakeTimers();
  vi.stubGlobal('ResizeObserver', class { observe() {} });
  window.IPlugSendMsg = vi.fn();
  document.documentElement.dataset.mainPanel = 'visualizer';
  document.body.innerHTML = `<header class="icon-bar"><button class="icon-btn nav-tab" data-panel="visualizer">PLAY</button><button class="icon-btn nav-tab" data-panel="jam">JAM</button><button id="score-dock-toggle">SCORE</button><button class="icon-btn nav-tab" id="practice-workspace-toggle" data-panel="practice">PRACTICE</button></header>
  <main class="main-content"><div id="panel-visualizer" class="tab-panel active"></div><div id="panel-jam" class="tab-panel"><section id="score"><details id="practice-tool-tab-practice-options" open></details><button id="practice-tool-tab-open"></button></section></div><section id="panel-practice" class="tab-panel"><div id="practice-workspace-content"></div></section><div id="score-dock-separator"></div><aside id="score-dock" hidden><button id="score-dock-maximize"></button><button id="score-dock-hide"></button><div id="score-dock-content"></div></aside></main>`;
  section = document.getElementById('score')!;
  initializeIconBarTabs();
  initializeScoreDock(section, vi.fn());
});
afterEach(() => { vi.runOnlyPendingTimers(); vi.useRealTimers(); vi.unstubAllGlobals(); });
const click = (id: string) => document.getElementById(id)!.click();
describe('dedicated practice navigation', () => {
  it('moves the single score and restores the open dock without changing its children', () => {
    click('score-dock-toggle'); const child = section.firstElementChild;
    click('practice-workspace-toggle');
    expect(document.getElementById('practice-workspace-content')!.contains(section)).toBe(true);
    expect(document.querySelector('.main-content')!.classList.contains('score-dock-maximized')).toBe(false);
    expect(document.getElementById('score-dock')!.hidden).toBe(true);
    expect(getNavigationViewState().mainPanel).toBe('practice');
    expect((section.firstElementChild as HTMLDetailsElement).open).toBe(false);
    switchMainPanel('visualizer');
    expect(document.getElementById('score-dock-content')!.contains(section)).toBe(true);
    expect(section.firstElementChild).toBe(child);
    click('practice-workspace-toggle'); click('score-dock-toggle');
    expect(document.documentElement.dataset.mainPanel).toBe('visualizer');
    expect(document.getElementById('score-dock')!.hidden).toBe(false);
  });
  it('restores a closed dock to Jam, honors recall and preserves expanded tools on return', () => {
    applyUiViewState({ mainPanel: 'practice' });
    const details = section.firstElementChild as HTMLDetailsElement; details.open = true;
    switchMainPanel('jam'); expect(document.getElementById('panel-jam')!.contains(section)).toBe(true);
    click('practice-workspace-toggle'); expect(details.open).toBe(true);
    document.getElementById('panel-practice')!.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
    expect(document.documentElement.dataset.mainPanel).toBe('visualizer');
    expect(document.getElementById('score-dock')!.hidden).toBe(true);
  });
  it('falls back to Play when practice is disabled and hides entry points', () => {
    click('practice-workspace-toggle'); flags.enabled = false;
    document.dispatchEvent(new Event('testFeaturesChanged'));
    expect(document.documentElement.dataset.mainPanel).toBe('visualizer');
    expect(document.getElementById('practice-workspace-toggle')!.hidden).toBe(true);
    switchMainPanel('practice'); expect(document.documentElement.dataset.mainPanel).toBe('visualizer');
  });
});
