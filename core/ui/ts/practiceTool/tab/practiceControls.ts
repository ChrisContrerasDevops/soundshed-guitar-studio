import { getScorePlaybackState, getScorePractice } from "./tabView.js";

const element = <T extends HTMLElement>(name: string) => document.getElementById(`practice-tool-tab-${name}`) as T | null;
let tracksKey = "";
let renderedController: ReturnType<typeof getScorePractice> = null;

export function renderPracticeControls(): void {
  const panel = element<HTMLFieldSetElement>("practice");
  if (!panel) return;
  const playback = getScorePlaybackState();
  const controller = getScorePractice();
  if (controller !== renderedController) {
    renderedController = controller;
    const status = element("loop-status"); if (status) status.textContent = "";
  }
  panel.hidden = playback.mode !== "score" || !playback.loaded;
  const options = element("practice-options"); if (options) options.hidden = panel.hidden;
  panel.disabled = !playback.ready;
  if (!controller) { tracksKey = ""; element("midi-tracks")?.replaceChildren(); return; }
  const state = controller.getState();
  const speed = element<HTMLInputElement>("speed");
  if (speed) {
    speed.value = String(state.speed);
    speed.style.setProperty("--score-fill", `${state.speed - 50}%`);
  }
  const value = element("speed-value");
  if (value) value.textContent = `${state.speed}%`;
  for (const name of ["loop-start", "loop-end"]) {
    const input = element<HTMLInputElement>(name);
    if (input) {
      input.max = String(state.barCount);
      if (document.activeElement !== input) input.value = String((name === "loop-start" ? state.loopStart : state.loopEnd) ?? "");
    }
  }
  const toggle = element<HTMLButtonElement>("loop-enabled");
  if (toggle) {
    toggle.disabled = state.loopStart === null || state.loopEnd === null;
    toggle.textContent = state.loopEnabled ? "Disable loop" : "Enable loop";
    toggle.setAttribute("aria-pressed", String(state.loopEnabled));
  }
  const host = element("midi-tracks");
  // Volume updates patch controls in place: replacing a range during input loses its drag.
  const key = JSON.stringify(state.tracks.map(t => [t.index, t.name, t.muted, t.solo, t.audible, t.sharedChannels]));
  if (host && key !== tracksKey) {
    const focus = document.activeElement instanceof HTMLElement ? document.activeElement.dataset.trackAction : undefined;
    const index = document.activeElement instanceof HTMLElement ? document.activeElement.dataset.trackIndex : undefined;
    host.replaceChildren();
    for (const track of state.tracks) {
      const row = document.createElement("div"); row.className = "score-midi-track";
      row.dataset.audible = String(track.audible);
      row.dataset.solo = String(track.solo);
      const icon = document.createElement("span"); icon.className = "score-track-icon";
      icon.textContent = "♫"; icon.setAttribute("aria-hidden", "true"); row.append(icon);
      const info = document.createElement("div"); info.className = "score-track-info";
      const label = document.createElement("span"); label.className = "score-track-name"; label.textContent = track.name;
      const status = document.createElement("span"); status.className = "score-track-status";
      status.textContent = track.solo ? "Solo" : track.audible ? "Playing enabled" : "Muted";
      info.append(label, status); row.append(info);
      for (const action of ["mute", "solo"] as const) {
        const button = document.createElement("button"); button.type = "button";
        button.textContent = action === "mute" ? "Mute" : "Solo";
        button.setAttribute("aria-label", `${button.textContent} ${track.name}`);
        button.setAttribute("aria-pressed", String(action === "mute" ? track.muted : track.solo));
        button.dataset.trackAction = action; button.dataset.trackIndex = String(track.index);
        row.append(button);
      }
      const gain = document.createElement("div"); gain.className = "score-track-volume";
      const fader = document.createElement("input"); fader.type = "range";
      fader.min = "0"; fader.max = "100"; fader.step = "1";
      fader.id = `score-track-volume-${track.index}`;
      fader.dataset.trackAction = "volume"; fader.dataset.trackIndex = String(track.index);
      fader.setAttribute("aria-label", `Volume ${track.name}`);
      const gainLabel = document.createElement("label"); gainLabel.htmlFor = fader.id; gainLabel.textContent = "Volume";
      const output = document.createElement("output"); output.htmlFor.value = fader.id;
      gain.append(gainLabel, fader, output); row.append(gain);
      if (track.sharedChannels) {
        const note = document.createElement("span"); note.className = "score-track-linked"; note.textContent = "Linked MIDI channels";
        note.title = "Tracks sharing MIDI channels cannot be mixed independently."; row.append(note);
      }
      host.append(row);
    }
    tracksKey = key;
    if (focus && index) host.querySelector<HTMLElement>(`[data-track-action="${focus}"][data-track-index="${index}"]`)?.focus();
  }
  for (const track of state.tracks) {
    const fader = host?.querySelector<HTMLInputElement>(`input[data-track-action="volume"][data-track-index="${track.index}"]`);
    if (!fader) continue;
    fader.value = String(Math.round(track.volume));
    fader.style.setProperty("--score-fill", `${track.volume}%`);
    fader.setAttribute("aria-valuetext", `${Math.round(track.volume)}%`);
    const output = fader.parentElement?.querySelector("output");
    if (output) output.textContent = `${Math.round(track.volume)}%`;
  }
}

export function bindPracticeControls(): void {
  element<HTMLInputElement>("speed")?.addEventListener("input", (event) => {
    getScorePractice()?.setSpeed((event.target as HTMLInputElement).valueAsNumber);
  });
  element("speed-reset")?.addEventListener("click", () => getScorePractice()?.setSpeed(100));
  const applyLoop = () => {
    const start = element<HTMLInputElement>("loop-start"); const end = element<HTMLInputElement>("loop-end");
    const valid = !!start && !!end && !!getScorePractice()?.setLoop(start.valueAsNumber, end.valueAsNumber);
    const status = element("loop-status");
    if (status) status.textContent = valid ? "A–B selected" : "Choose whole bars with 1 ≤ A ≤ B ≤ song length.";
    if (valid) getScorePractice()?.setLoopEnabled(true);
  };
  element("loop-apply")?.addEventListener("click", applyLoop);
  for (const name of ["loop-start", "loop-end"]) element(name)?.addEventListener("keydown", event => {
    if (event.key === "Enter") { event.preventDefault(); applyLoop(); }
  });
  element("loop-enabled")?.addEventListener("click", () => {
    const controller = getScorePractice(); if (controller) controller.setLoopEnabled(!controller.getState().loopEnabled);
  });
  element("loop-clear")?.addEventListener("click", () => {
    getScorePractice()?.clearLoop(); const status = element("loop-status"); if (status) status.textContent = "";
  });
  element("midi-tracks")?.addEventListener("input", event => {
    const fader = event.target as HTMLInputElement;
    if (fader.matches('input[data-track-action="volume"]')) {
      getScorePractice()?.setVolume(Number(fader.dataset.trackIndex), fader.valueAsNumber);
    }
  });
  element("midi-tracks")?.addEventListener("click", event => {
    const button = (event.target as HTMLElement).closest<HTMLButtonElement>("button[data-track-action]");
    if (!button) return;
    const index = Number(button.dataset.trackIndex);
    if (button.dataset.trackAction === "mute") getScorePractice()?.toggleMute(index);
    else getScorePractice()?.toggleSolo(index);
  });
}
