// Real alphaTab GP model and AlphaSynth clock in WKWebView; no guitar DSP.
export async function exerciseFretboard({ byId, view, assert, pause, until, send, open, audio }) {
  await open('fretboard-exercise.gp');
  const board = document.getElementById('score-fretboard-view');
  const panel = document.getElementById('score-fretboard-panel');
  const dots = () => [...board.querySelectorAll('.fretboard-note')].map(n => `${n.dataset.string}:${n.dataset.fret}`).sort().join(',');
  const change = (id, value) => { byId(id).value = value; byId(id).dispatchEvent(new Event('change')); };
  await until(() => board.querySelector('svg')?.getAttribute('aria-label').includes('7 strings'), 'Seven-string fretboard');
  await until(() => dots() === '1:0,2:2,3:2', `GP chord positions, got ${dots()}`);
  change('track', '1');
  await until(() => board.querySelector('svg')?.getAttribute('aria-label').includes('4 strings'), 'Bass fretboard');
  assert(dots() === '1:0', 'Bass open string');
  change('track', '0'); await until(() => dots() === '1:0,2:2,3:2', 'Guitar selection');
  document.getElementById('score-fretboard-hide').click(); assert(panel.hidden, 'Fretboard hides');
  document.getElementById('score-fretboard-toggle').click(); assert(!panel.hidden, 'Fretboard restores');
  const handle = document.getElementById('score-fretboard-resize');
  handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
  assert(board.clientHeight === 320, 'Keyboard resize max');
  handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
  assert(board.clientHeight === 140, 'Keyboard resize min');
  send({ click: 'score-fretboard-resize', dragDeltaY: 45 });
  await until(() => board.clientHeight > 165, 'Native pointer resize');
  const label = document.getElementById('score-fretboard-labels'); label.value = 'solfege'; label.dispatchEvent(new Event('change'));
  assert(board.textContent.includes('Do♯'), 'Solfege labels');
  const frets = document.getElementById('score-fretboard-frets'); frets.checked = false; frets.dispatchEvent(new Event('change'));
  assert(!board.querySelector('.fretboard-note text').textContent.includes('0'), 'Fret labels optional');
  frets.checked = true; frets.dispatchEvent(new Event('change'));
  label.value = 'none'; label.dispatchEvent(new Event('change'));
  let wraps = 0;
  if (audio) {
    await until(() => view.getScorePlaybackState().ready, 'Fretboard synth ready');
    view.seekScore(1900); await until(() => dots() === '7:7', 'Paused seek updates high string');
    byId('mute').click();
    view.getScorePractice().toggleMute(0);
    const speed = byId('speed'); speed.value = '150'; speed.dispatchEvent(new Event('input'));
    view.seekScore(0);
    send({ click: 'practice-tool-tab-play' });
    await until(() => view.getScorePlaybackState().playing, 'Fretboard Play');
    await until(() => dots() === '5:3', 'Muted fast playback matches second beat');
    byId('pause').click();
    await until(() => !view.getScorePlaybackState().playing, 'Fretboard pause');
    const paused = dots(); await pause(250); assert(dots() === paused, 'Pause retains notes');
    byId('stop').click();
    await until(() => dots() === '1:0,2:2,3:2', 'Stop resets chord');
    const practice = view.getScorePractice(); practice.setLoop(2, 2); practice.setLoopEnabled(true);
    await until(() => dots() === '1:1', 'Loop A position');
    send({ click: 'practice-tool-tab-play' });
    await until(() => view.getScorePlaybackState().playing, 'Loop Play');
    let last = view.getScorePlaybackState().position;
    const end = performance.now() + 6500;
    while (performance.now() < end && wraps < 2) {
      await pause(40); const pos = view.getScorePlaybackState().position;
      if (pos < last - 400) { wraps++; assert(dots() === '1:1', `Loop jump updates A notes: ${dots()}, position ${pos}`); }
      last = pos;
    }
    assert(wraps >= 2, 'Fretboard loop repeats twice');
    byId('stop').click();
    await until(() => !view.getScorePlaybackState().playing && dots() === '1:1', 'Loop Stop stays at A');
    practice.clearLoop(); practice.setSpeed(50);
    view.seekScore(1300); await until(() => dots() === '5:3', 'Half-speed seek uses score ticks');
    byId('mute').click();
  }
  panel.scrollIntoView({ block: 'end' }); await pause(250);
  const stage = byId('stage').getBoundingClientRect(), rect = panel.getBoundingClientRect();
  assert(rect.top >= stage.bottom - 1, 'Fretboard must sit below score without overlap');
  assert(rect.right <= innerWidth + 1, 'Fretboard must stay inside window');
  send({ captureFretboard: true }); await pause(300);
  byId('close').click(); await until(() => !board.querySelector('svg'), 'Close clears fretboard');
  return { sevenStringCapoChord: true, bass: true, labelsResize: true, mutedPlaybackSeekPauseStop: audio, loopWraps: wraps };
}
