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
  assert(document.activeElement === document.getElementById('score-fretboard-toggle'), 'Hide restores keyboard focus');
  document.getElementById('score-fretboard-toggle').click(); assert(!panel.hidden, 'Fretboard restores');
  const handle = document.getElementById('score-fretboard-resize');
  handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true }));
  assert(board.clientHeight === 320, 'Keyboard resize max');
  handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true }));
  const minimum = Number(handle.getAttribute('aria-valuemin'));
  assert(board.clientHeight === minimum && minimum >= 238, 'Seven-string readable minimum');
  const chordFits = () => {
    const circles = [...board.querySelectorAll('.fretboard-note-dot')];
    for (let i = 1; i < circles.length; i++) {
      const distance = Math.abs(Number(circles[i].getAttribute('cy')) - Number(circles[i-1].getAttribute('cy')));
      assert(distance >= Number(circles[i].getAttribute('r')) + Number(circles[i-1].getAttribute('r')) + 2, 'Chord circles must not overlap');
    }
  };
  chordFits();
  send({ click: 'score-fretboard-resize', dragDeltaY: 45 });
  await until(() => board.clientHeight > minimum + 20, 'Native pointer resize');
  const label = document.getElementById('score-fretboard-labels'); label.value = 'solfege'; label.dispatchEvent(new Event('change'));
  assert(board.textContent.includes('Do♯'), 'Solfege labels');
  assert(board.querySelector('.fretboard-note text').textContent === 'Do♯', 'Exclusive note labels');
  assert(board.querySelectorAll('.fretboard-fret-number').length === 25, 'Structural fret numbers stay visible');
  label.value = 'none'; label.dispatchEvent(new Event('change'));
  assert(!board.querySelector('.fretboard-note text'), 'Dots-only mode');
  label.value = 'frets'; label.dispatchEvent(new Event('change'));
  assert(board.querySelector('.fretboard-note text').textContent === '0', 'Fret-number markers');
  const style = document.getElementById('score-fretboard-style');
  for (const value of ['realistic', 'schematic']) {
    style.value = value; style.dispatchEvent(new Event('change'));
    await pause(180);
    assert(board.querySelector('svg').dataset.style === value, 'Style selector');
    panel.scrollIntoView({ block: 'end' }); await pause(150);
    const capture = panel.getBoundingClientRect();
    send({ captureFretboard: true, fretboardName: value, fretboardRect: [capture.x, capture.y, capture.width, capture.height] }); await pause(200);
    const wires = [...board.querySelectorAll('.fretboard-string')];
    assert(Number(wires.at(-1).getAttribute('stroke-width')) > Number(wires[0].getAttribute('stroke-width')), 'Variable string gauges');
    assert(!board.querySelector('filter'), 'No expensive SVG filters');
    const grain = board.querySelector('.fretboard-grain');
    assert((getComputedStyle(grain).display === 'none') === (value === 'schematic'), 'Schematic removes material texture');
    chordFits();
    if (board.getAnimations) assert(board.getAnimations({ subtree: true }).every(a => a.playState !== 'running'), 'No continuous animation');
  }
  const reducedMotionRule = [...document.styleSheets].some(sheet => {
    try { return [...sheet.cssRules].some(rule => rule.cssText.includes('prefers-reduced-motion') && [...(rule.cssRules ?? [])].some(child => child.selectorText?.includes('fretboard-note-halo') && child.style.animationName === 'none')); }
    catch { return false; }
  });
  assert(reducedMotionRule, 'Reduced-motion CSS rule must parse in WebKit');
  style.value = 'realistic'; style.dispatchEvent(new Event('change'));
  handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true })); await pause(120); chordFits();
  handle.dispatchEvent(new KeyboardEvent('keydown', { key: 'Home', bubbles: true })); await pause(120); chordFits();
  let wraps = 0;
  if (audio) {
    await until(() => view.getScorePlaybackState().ready, 'Fretboard synth ready');
    const staticWire = board.querySelector('.fretboard-string'), staticSvg = board.querySelector('svg');
    view.seekScore(1900); await until(() => dots() === '7:7', 'Paused seek updates high string');
    assert(board.querySelector('.fretboard-string') === staticWire && board.querySelector('svg') === staticSvg, 'Position changes preserve static instrument');
    byId('mute').click();
    view.getScorePractice().toggleMute(0);
    const speed = byId('speed'); speed.value = '150'; speed.dispatchEvent(new Event('input'));
    view.seekScore(0);
    send({ click: 'practice-tool-tab-play' });
    await until(() => view.getScorePlaybackState().playing, 'Fretboard Play');
    await until(() => dots() === '5:3', 'Muted fast playback matches second beat');
    byId('pause').click();
    await until(() => !view.getScorePlaybackState().playing, 'Fretboard pause');
    const paused = dots(), held = board.querySelector('.fretboard-note'); await pause(250); assert(dots() === paused && board.querySelector('.fretboard-note') === held, 'Pause retains note nodes');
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
  return { sevenStringCapoChord: true, bass: true, labelsResize: true, visualStyles: true, reducedMotionRule, reducedMotionActive: matchMedia('(prefers-reduced-motion: reduce)').matches, mutedPlaybackSeekPauseStop: audio, loopWraps: wraps };
}
