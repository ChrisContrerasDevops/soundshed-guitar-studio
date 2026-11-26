// Exercise production navigation + the same live score, without SoundShed DSP.
export async function exerciseWorkspace({ view, byId, assert, pause, until, send, messages, open }) {
  const navigation = await import('/dist/navigation.js');
  navigation.initializeIconBarTabs();
  const section = byId('section'), surface = byId('surface'), viewport = byId('viewport');
  const board = document.getElementById('score-fretboard-panel');
  const shell = ['.control-bar', '.signal-path-stage', '.footer-bar'];
  const rect = el => el.getBoundingClientRect();
  const noOverlap = () => {
    const stage = rect(byId('stage')), paper = rect(viewport), fretboard = rect(board);
    assert(paper.bottom <= stage.bottom + 2, `Paper exceeds stage: ${paper.bottom} > ${stage.bottom}`);
    assert(fretboard.top >= paper.bottom - 1, `Paper overlaps fretboard: ${paper.bottom} > ${fretboard.top}`);
    assert(viewport.clientHeight >= 180, 'Paper remains readable');
  };
  const dock = document.getElementById('score-dock');
  dock.scrollTop = dock.scrollHeight; await pause(200); noOverlap();
  await open('fretboard-exercise.gp');
  await until(() => view.getScorePlaybackState().ready, 'Workspace synth ready');
  byId('play').click(); // This page already unlocked WebAudio with the native Play test.
  await until(() => view.getScorePlaybackState().playing && view.getScorePlaybackState().position > 100, 'Play before workspace navigation');
  const before = view.getScorePlaybackState().position;
  document.getElementById('practice-workspace-toggle').click();
  await pause(700);
  assert(document.documentElement.dataset.mainPanel === 'practice', 'Production Practice navigation');
  assert(document.getElementById('practice-workspace-content').contains(section), 'Practice must move the same score');
  assert(byId('surface') === surface, 'Renderer surface identity');
  assert(!document.querySelector('.main-content').classList.contains('score-dock-maximized'), 'Dock classes cleared');
  assert(shell.every(s => getComputedStyle(document.querySelector(s)).display === 'none'), 'Preset, I/O, chain and footer hidden');
  assert(view.getScorePlaybackState().playing && view.getScorePlaybackState().position > before, 'Practice preserves live playback');
  const tools = byId('practice-options');
  assert(!tools.open, 'Practice opens with compact tools');
  noOverlap();
  // Scroll only the score: the transport and fretboard must remain still.
  const top = rect(byId('play')).top, boardTop = rect(board).top;
  viewport.scrollTop = viewport.scrollHeight; await pause(100);
  assert(Math.abs(rect(byId('play')).top - top) < 1 && Math.abs(rect(board).top - boardTop) < 1, 'Score scroll must not move toolbar/fretboard');
  tools.open = true; await pause(300); noOverlap();
  const fader = document.getElementById('score-track-volume-0');
  const level = view.getScorePractice().getState().tracks[0].volume;
  send({ click: fader.id, dragDelta: -40 });
  await until(() => view.getScorePractice().getState().tracks[0].volume < level, 'Native track volume drag');
  assert(document.getElementById(fader.id) === fader, 'Native fader drag keeps DOM control');
  assert(fader.getBoundingClientRect().right <= rect(document.querySelector('.score-mixer-card')).right, 'Mixer fader fits card');
  tools.open = false; await pause(300);
  navigation.switchMainPanel('visualizer'); await pause(300);
  assert(shell.every(s => getComputedStyle(document.querySelector(s)).display !== 'none'), 'Play restores shell');
  assert(dock.contains(section) && view.getScorePlaybackState().playing, 'Restore prior dock without stopping');
  document.getElementById('practice-workspace-toggle').click(); await pause(300);
  document.getElementById('score-dock-toggle').click(); await pause(300);
  assert(document.documentElement.dataset.mainPanel === 'visualizer' && !dock.hidden, 'Score returns to combined view');
  navigation.applyUiViewState({ mainPanel: 'practice' }); await pause(300);
  assert(document.getElementById('panel-practice').classList.contains('active'), 'Recall Practice panel');
  byId('pause').click(); await until(() => !view.getScorePlaybackState().playing, 'Pause in Practice');
  view.seekScore(0); await pause(300);
  viewport.scrollTop = 0;
  const content = document.getElementById('practice-workspace-content');
  tools.open = true; content.scrollTop = 0; await pause(300); noOverlap();
  assert(!messages.some(m => ['setParameter','loadPreset','setPracticeToolTransport','seekPracticeToolFile'].includes(m.type)), 'Workspace never changes DSP or backing');
  return { productionNavigation: true, sameRendererPlaying: true, shellRestored: true, noOverlap: true, toolsToggleScrollRecall: true, paperHeight: viewport.clientHeight, mainHeight: document.querySelector('main').clientHeight };
}
