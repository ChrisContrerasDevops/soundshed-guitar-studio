// Test-only Web Audio observation. Captures the signal sent to the output, not microphone input.
export function installAudioProbe() {
  const contexts = [];
  const NativeAudioContext = window.AudioContext;
  const connect = AudioNode.prototype.connect;
  const meters = new Map();
  const stats = { contextsCreated: 0, scriptProcessors: 0, workletLoads: 0, outputNodes: [], peak: 0, currentPeak: 0, trustedPlay: false, lastNativeClick: '' };
  window.AudioContext = class extends NativeAudioContext {
    constructor(...args) {
      super(...args); contexts.push(this); stats.contextsCreated++;
      if (this.audioWorklet) {
        const addModule = this.audioWorklet.addModule.bind(this.audioWorklet);
        this.audioWorklet.addModule = (...args) => { stats.workletLoads++; return addModule(...args); };
      }
    }
    createScriptProcessor(...args) { stats.scriptProcessors++; return super.createScriptProcessor(...args); }
  };
  AudioNode.prototype.connect = function(destination, ...args) {
    if (destination === this.context.destination) {
      if (!stats.outputNodes.includes(this.constructor.name)) stats.outputNodes.push(this.constructor.name);
      let meter = meters.get(this.context);
      if (!meter) {
        meter = this.context.createAnalyser(); meter.fftSize = 2048; meters.set(this.context, meter);
        connect.call(meter, destination);
      }
      connect.call(this, meter, ...args);
      return destination;
    }
    return connect.call(this, destination, ...args);
  };
  document.addEventListener('click', (event) => {
    if (event.isTrusted) stats.lastNativeClick = event.target.id || event.target.tagName;
    if (event.target.id === 'practice-tool-tab-play') stats.trustedPlay ||= event.isTrusted;
  }, true);
  setInterval(() => {
    stats.currentPeak = 0;
    for (const [context, meter] of meters) {
      if (context.state === 'closed') continue;
      const data = new Float32Array(meter.fftSize); meter.getFloatTimeDomainData(data);
      for (const sample of data) stats.currentPeak = Math.max(stats.currentPeak, Math.abs(sample));
    }
    stats.peak = Math.max(stats.peak, stats.currentPeak);
  }, 25);
  return { stats, contexts, snapshot: () => ({ ...stats, states: contexts.map(c => c.state), secureContext: isSecureContext, audioWorkletAvailable: 'AudioWorkletNode' in window }) };
}

export async function exerciseAudio({ byId, view, probe, assert, pause, until, send, open, workers }) {
  const click = (id) => send({ click: `practice-tool-tab-${id}` });
  const state = () => view.getScorePlaybackState();
  await until(() => state().ready, `Audio not ready: ${state().error}`);
  assert(!state().playing, 'Opening a score must not autoplay');
  click('play');
  await until(() => state().playing && state().position > 500 && probe.stats.peak > 0.0001, 'No audible PCM/progress after trusted Play');
  const cursor = () => {
    const rect = document.querySelector('.at-cursor-beat')?.getBoundingClientRect();
    return rect ? `${rect.x.toFixed(1)},${rect.y.toFixed(1)}` : '';
  };
  const beforeLayout = state().position;
  document.getElementById('score-dock-maximize').click(); await pause(500);
  document.getElementById('score-dock-maximize').click(); await pause(500);
  assert(state().playing && state().position > beforeLayout, 'Layout must preserve playback');
  const first = cursor(); await pause(900);
  assert(first && first !== cursor(), 'Beat cursor must advance');
  // Production gain controls must silence synthesis while its clock/cursor keep moving.
  const volume = byId('volume');
  const setVolume = value => { volume.value = String(value); volume.dispatchEvent(new Event('input')); };
  assert(volume.value === '40', 'Default MIDI volume must be moderate');
  setVolume(100); await pause(200);
  assert(volume.value === '100', 'MIDI volume control');
  byId('mute').click();
  await pause(500); const mutedPosition = state().position; await pause(500);
  assert(state().playing && state().position > mutedPosition, 'Mute must keep the song clock advancing');
  assert(probe.stats.currentPeak < 0.00001, 'Mute must silence PCM');
  setVolume(65); await pause(250);
  assert(probe.stats.currentPeak < 0.00001 && byId('mute').getAttribute('aria-pressed') === 'true', 'Slider must retain mute');
  byId('mute').click();
  await until(() => probe.stats.currentPeak > 0.0001, 'Unmute must restore PCM');
  assert(volume.value === '65', 'Unmute must restore chosen volume');
  setVolume(40);
  click('pause'); await until(() => !state().playing, 'Pause');
  await pause(400); const paused = state().position; await pause(400);
  assert(Math.abs(state().position - paused) < 20, 'Paused position must stay put');
  assert(probe.stats.currentPeak < 0.00001, 'Pause must silence output');
  byId('position').value = '5000'; byId('position').dispatchEvent(new Event('change'));
  await until(() => Math.abs(state().position - 5000) < 100, 'Seek while paused');
  click('play'); await until(() => state().position > 5500, 'Resume after seek');
  byId('position').value = '12000'; byId('position').dispatchEvent(new Event('change'));
  await until(() => state().position >= 12000, 'Seek during playback');
  click('stop'); await until(() => !state().playing && state().position === 0, 'Stop must reset');
  await pause(400); assert(probe.stats.currentPeak < 0.00001, 'Stop must silence output');
  assert(probe.stats.trustedPlay, 'Playback must start from a native user gesture');
  assert(probe.contexts.some(c => c.state === 'running'), 'AudioContext must run');
  // Keeping the reference connected must never drive or stop score synthesis.
  const referenceCalls = [];
  let referenceChanged = () => {};
  view.setTabReference({ isAvailable: () => true, isPlaying: () => false, positionMs: () => 7000, durationMs: () => 30000,
    seekMs: () => referenceCalls.push('seek'), play: () => referenceCalls.push('play'), pause: () => referenceCalls.push('pause'),
    subscribe: callback => { referenceChanged = callback; return () => {}; }, dispose: () => {} });
  view.setPlaybackMode('reference');
  await until(() => probe.contexts.every(c => c.state === 'closed'), 'Reference mode must release synthesis');
  view.playScore(); view.pauseScore(); view.stopScore();
  view.setPlaybackMode('score');
  await until(() => state().ready, 'Return to score audio');
  click('play'); await until(() => state().position > 500, 'Playback after mode change');
  referenceChanged(); assert(state().playing, 'Reference event must not pause score');
  assert(referenceCalls.length === 0, 'Score transport must not send reference commands');
  byId('close').click();
  await until(() => workers.live === 0 && probe.contexts.every(c => c.state === 'closed'), 'Close during playback must release audio and workers');
  view.setTabReference(null);
  const nativeFetch = window.fetch;
  window.fetch = (url, options) => String(url).endsWith('/soundfont/sonivox.sf2')
    ? Promise.resolve(new Response('', {status: 503})) : nativeFetch(url, options);
  await open('reading-exercise.gp');
  await until(() => state().error.includes('503'), 'SoundFont failure must be visible');
  assert(document.querySelector('#practice-tool-tab-surface svg'), 'SoundFont failure must preserve notation');
  window.fetch = nativeFetch;
  byId('audio-retry').click(); await until(() => state().ready && !state().error, 'SoundFont retry');
  assert(referenceCalls.length === 0, 'Recovery must not change reference');
  return { ...probe.snapshot(), referenceCalls, soundFontRecovery: true, closeDuringPlayback: true, midiVolumeMute: true };
}
