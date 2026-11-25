import { bindPracticeControls, renderPracticeControls } from "./practiceControls.js";
import { exportCurrentScorePdf, getPdfExportState, getScorePlaybackState, pauseScore, playScore, retryScoreAudio, refreshScoreVolume, seekScore, setPlaybackMode, stopScore } from "./tabView.js";

import { getScoreVolume, storeScoreVolume, storeScoreMuted } from "./scoreVolume.js";

const element = <T extends HTMLElement>(name: string) => document.getElementById(`practice-tool-tab-${name}`) as T | null;
function time(ms: number): string {
  const seconds = Math.floor(Math.max(0, ms) / 1000);
  return `${Math.floor(seconds / 60)}:${String(seconds % 60).padStart(2, "0")}`;
}

export function renderPlaybackControls(): void {
  renderPracticeControls();
  refreshScoreVolume();
  const { volume, muted } = getScoreVolume();
  const volumeSlider = element<HTMLInputElement>("volume");
  if (volumeSlider) {
    volumeSlider.value = String(volume);
    volumeSlider.style.setProperty("--score-fill", `${volume}%`);
  }
  const volumeLabel = element("volume-value");
  if (volumeLabel) volumeLabel.textContent = `${volume}%`;
  const mute = element<HTMLButtonElement>("mute");
  if (mute) {
    mute.textContent = muted ? "Unmute" : "Mute";
    mute.setAttribute("aria-pressed", String(muted));
    mute.classList.toggle("is-active", muted);
    mute.title = muted ? "MIDI muted — click to restore volume" : "Mute Guitar Pro MIDI";
  }
  const pdf = getPdfExportState();
  const exportButton = element<HTMLButtonElement>("export-pdf");
  if (exportButton) {
    exportButton.disabled = !pdf.supported || pdf.busy || !getScorePlaybackState().loaded;
    exportButton.textContent = pdf.busy ? "Exporting…" : "Export PDF";
    exportButton.title = pdf.supported ? "Save the selected track and notation as PDF" : "PDF export is available in the macOS application";
  }
  const exportStatus = element("pdf-status");
  if (exportStatus) { exportStatus.textContent = pdf.status; exportStatus.hidden = !pdf.status; }
  const state = getScorePlaybackState();
  const panel = element("playback");
  if (!panel) return;
  panel.hidden = !state.loaded;
  const progress = element("position")?.parentElement;
  if (progress) progress.hidden = !state.loaded || state.mode !== "score";
  const mode = element<HTMLSelectElement>("playback-mode");
  if (mode) mode.value = state.mode;
  const transport = element("score-transport");
  if (transport) transport.hidden = state.mode !== "score";
  for (const name of ["play", "pause", "stop"]) {
    const button = element<HTMLButtonElement>(name);
    if (button) button.disabled = !state.ready || (name === "play" ? state.playing : name === "pause" && !state.playing);
  }
  const seek = element<HTMLInputElement>("position");
  if (seek) {
    seek.disabled = !state.ready;
    seek.max = String(Math.max(0, state.duration));
    if (!seek.dataset.scrubbing) seek.value = String(state.position);
    seek.style.setProperty("--score-fill", `${state.duration > 0 ? Number(seek.value) / state.duration * 100 : 0}%`);
    seek.setAttribute("aria-valuetext", `${time(Number(seek.value))} / ${time(state.duration)}`);
  }
  const clock = element("time");
  if (clock) clock.textContent = `${time(state.position)} / ${time(state.duration)}`;
  const status = element("audio-status");
  const message = state.mode === "reference" ? "Use the reference transport in Jam."
    : state.error || (!state.ready ? "Loading score audio…" : state.playing ? "Playing" : "Ready");
  if (status && status.textContent !== message) status.textContent = message;
  const retry = element("audio-retry");
  if (retry) retry.hidden = !state.error || state.mode !== "score";
  const hint = element("audio-hint");
  if (hint) hint.hidden = !state.loaded || state.mode !== "score";
}

export function bindPlaybackControls(modeChanged: () => void): void {
  bindPracticeControls();
  element("export-pdf")?.addEventListener("click", () => { void exportCurrentScorePdf(); });
  element<HTMLInputElement>("volume")?.addEventListener("input", (event) => {
    storeScoreVolume((event.target as HTMLInputElement).valueAsNumber);
    renderPlaybackControls();
  });
  element("mute")?.addEventListener("click", () => {
    storeScoreMuted(!getScoreVolume().muted);
    renderPlaybackControls();
  });
  element("play")?.addEventListener("click", playScore);
  element("pause")?.addEventListener("click", pauseScore);
  element("stop")?.addEventListener("click", stopScore);
  element("audio-retry")?.addEventListener("click", retryScoreAudio);
  element<HTMLSelectElement>("playback-mode")?.addEventListener("change", (event) => {
    setPlaybackMode((event.target as HTMLSelectElement).value === "reference" ? "reference" : "score");
    modeChanged();
  });
  const seek = element<HTMLInputElement>("position");
  seek?.addEventListener("input", () => { seek.dataset.scrubbing = "true"; });
  seek?.addEventListener("change", () => {
    seekScore(seek.valueAsNumber);
    delete seek.dataset.scrubbing;
  });
  seek?.addEventListener("blur", () => { delete seek.dataset.scrubbing; });
}
