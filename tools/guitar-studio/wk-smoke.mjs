import { exerciseWorkspace } from "/__workspace.js";
import { exerciseFretboard } from "/__fretboard.js";
import { installAudioProbe, exerciseAudio } from "/__audio.js";
const audioProbe = installAudioProbe();
// Exercises production modules in WKWebView, with explicit simulated native replies.
const send = (body) => window.webkit.messageHandlers.smoke.postMessage(body);
const results = [];
const workers = { created: 0, live: 0, peak: 0 };
const BrowserWorker = window.Worker;
window.Worker = class extends BrowserWorker {
  ended = false;
  constructor(...args) {
    super(...args);
    workers.created++; workers.live++; workers.peak = Math.max(workers.peak, workers.live);
  }
  terminate() {
    if (!this.ended) { this.ended = true; workers.live--; }
    return super.terminate();
  }
};
const assert = (ok, message) => { if (!ok) throw new Error(message); };
const pause = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
const until = async (test, message) => {
  const start = performance.now();
  while (!test()) {
    if (performance.now() - start > 12000) throw new Error(message);
    await pause(50);
  }
};
const dom = (html) => new DOMParser().parseFromString(html, "text/html");
const read = async (url) => (await fetch(url)).text();
try {
  document.body.classList.add("theme-dark");
  const index = dom(await read("/index.html"));
  for (const link of index.querySelectorAll('link[rel="stylesheet"]')) document.head.append(link);
  const header = dom(await read("/ui-components/header-icon-bar.html"));
  document.getElementById("header").append(header.querySelector("header"));
  const jam = dom(await read("/ui-components/panels/jam-panel.html"));
  document.getElementById("jam-section-panel-practice-tool").append(jam.getElementById("practice-tool-tab-section"));
  const main = dom(await read("/ui-components/main-content.html"));
  document.querySelector("main").append(main.getElementById("panel-practice"), main.getElementById("score-dock-separator"), main.getElementById("score-dock"));
  const messages = [];
  window.IPlugSendMsg = (json) => messages.push(JSON.parse(json));
  const panel = await import("/dist/practiceTool/tab/panel.js");
  const session = await import("/dist/practiceTool/tab/session.js");
  const view = await import("/dist/practiceTool/tab/tabView.js");
  const byId = (id) => document.getElementById(`practice-tool-tab-${id}`);
  const change = (id, value) => { byId(id).value = value; byId(id).dispatchEvent(new Event("change")); };
  panel.initializePracticeToolTab();
  const surface = byId("surface");
  const open = async (name) => {
    byId("open").click();
    const request = messages.at(-1);
    assert(request.type === "browsePracticeToolTab", "Open must use the native bridge");
    const bytes = new Uint8Array(await (await fetch(`/tests/fixtures/guitar-studio/${name}`)).arrayBuffer());
    session.onTabFileLoaded({ id: name, fileName: name, data: btoa(String.fromCharCode(...bytes)), requestId: request.requestId });
    byId("viewport").scrollIntoView({ block: "start" });
    await until(() => { if (!surface.querySelector("svg")) byId("viewport").scrollIntoView({ block: "start" }); return surface.querySelector("svg") && view.hasScore(); }, `No SVG for ${name}: ${session.getTabError()}`);
    await pause(200);
    assert(!session.getTabError(), session.getTabError());
    results.push({ file: name, ...view.getScoreViewState(), svg: surface.querySelectorAll("svg").length });
    send({ progress: `Rendered ${name}` });
  };
  document.getElementById("score-dock-toggle").click();
  assert(document.getElementById("score-dock").contains(surface), "Dock must move the existing surface");
  for (const name of ["notes-gp3.gp3", "notes-gp4.gp4", "notes-gp5.gp5", "notes-gp6.gpx", "notes-gp7.gp", "barnumbers-gp8.gp", "reading-exercise.gp"]) await open(name);
  assert(byId("track").options.length === 2, "Expected two tracks");
  change("staves", "scoretab"); change("zoom", "150");
  await pause(500);
  change("bar", "12");
  assert(view.getScoreViewState().bar === 12 && byId("viewport").scrollTop > 0, "Bar navigation must scroll the score");
  byId("previous").click(); assert(view.getScoreViewState().bar === 11, "Previous bar");
  change("track", "1"); await pause(300); assert(byId("track").value === "1", "Track selection");
  for (const profile of ["score", "tab", "scoretab"]) { change("staves", profile); await pause(250); assert(surface.querySelector("svg"), `Missing ${profile} render`); }
  assert(!messages.some((m) => ["setPracticeToolTransport", "seekPracticeToolFile", "setParameter", "loadPreset"].includes(m.type)), "Reading must not change audio/transport");
  document.getElementById("score-dock-hide").click();
  assert(document.getElementById("jam-section-panel-practice-tool").contains(surface), "Hide must return the same surface");
  document.getElementById("score-dock-toggle").click();
  const badRequest = session.beginTabImport();
  session.onTabFileLoaded({ id: "broken", fileName: "broken.gp", data: btoa("not a Guitar Pro file"), requestId: badRequest });
  await until(() => Boolean(session.getTabError()), "Invalid file must produce an error");
  assert(!surface.querySelector("svg"), "Invalid file must clear stale notation");
  await open("reading-exercise.gp");
  for (let cycle = 0; cycle < 20; ++cycle) {
    byId("close").click();
    await until(() => workers.live === 0 && audioProbe.contexts.every(c => c.state === "closed"), "Close must terminate workers and AudioContexts");
    await open("reading-exercise.gp");
  }
  assert(surface.querySelectorAll(".practice-tool-tab-sync-layer").length === 1, "Only one marker layer after repeated opens");
  change("track", "0"); change("zoom", "90"); change("staves", "scoretab"); change("bar", "1");
  await pause(400);
  const dock = document.getElementById('score-dock');
  const separator = document.getElementById('score-dock-separator');
  if (document.querySelector("main").classList.contains("score-dock-maximized")) {
    document.getElementById("score-dock-maximize").click(); await pause(500);
  }
  const initialHeight = dock.getBoundingClientRect().height;
  send({ click: 'score-dock-separator', dragDeltaY: -80 });
  await until(() => dock.getBoundingClientRect().height > initialHeight + 30, 'Native separator drag must enlarge score vertically');
  assert(dock.getBoundingClientRect().height >= 220 && document.querySelector('main > .tab-panel').getBoundingClientRect().height >= 160, 'Panel height minima');
  assert(Math.abs(dock.getBoundingClientRect().width - (document.querySelector('main').clientWidth - 20)) < 2, 'Score must span full width');
  const splitHeight = dock.getBoundingClientRect().height;
  document.getElementById('score-dock-maximize').click(); await pause(700);
  assert(dock.getBoundingClientRect().height > splitHeight, 'Maximize enlarges score');
  assert(surface.querySelector('svg'), 'Maximize keeps score rendered');
  document.getElementById('score-dock-maximize').click(); await pause(700);
  assert(Math.abs(dock.getBoundingClientRect().height - splitHeight) < 2, 'Restore keeps chosen height');
  const audio = new URLSearchParams(location.search).has("audio")
    ? await exerciseAudio({ byId, view, probe: audioProbe, assert, pause, until, send, open, workers }) : audioProbe.snapshot();
  const fretboard = await exerciseFretboard({ byId, view, assert, pause, until, send, open, audio: new URLSearchParams(location.search).has("audio") });
  await open("reading-exercise.gp");
  await until(() => view.getScorePlaybackState().ready, "Ready after fretboard tests");
  assert(!messages.some((m) => ["setPracticeToolTransport", "seekPracticeToolFile", "setParameter", "loadPreset"].includes(m.type)), "Score audio must not send native audio/transport messages");
  send({ click: 'practice-tool-tab-play' });
  await until(() => view.getScorePlaybackState().playing && view.getScorePlaybackState().position > 300, 'Play before PDF export');
  const beforePdf = view.getScorePlaybackState();
  const pdf = await view.prepareCurrentScorePdf(new AbortController().signal);
  assert(pdf.html.includes('data:font/woff2;base64,') && pdf.html.includes('alphaTab'), 'Print embeds music font and attribution');
  assert(!pdf.html.includes('at-cursor') && !pdf.html.includes('<script'), 'Print omits cursor and active scripts');
  assert(pdf.html.split('<svg').length > 2, 'Complete print render contains multiple systems');
  assert(view.getScorePlaybackState().loaded && view.getScorePlaybackState().mode === beforePdf.mode, 'PDF preparation must preserve score/player');
  send({ pdfHtml: pdf.html });
  await until(() => view.getScorePlaybackState().playing && view.getScorePlaybackState().position > beforePdf.position + 100, 'PDF preparation must preserve live playback');
  byId('stop').click();
  await until(() => !view.getScorePlaybackState().playing, 'Stop after PDF export');
  for (const profile of ['tab', 'score']) {
    change('staves', profile); await pause(400);
    const other = await view.prepareCurrentScorePdf(new AbortController().signal);
    send({ pdfHtml: other.html, pdfName: `score-${profile}` });
  }
  change('staves', 'scoretab');
  await until(() => workers.live <= 2, 'Print renderer worker must be released');
  // MIDI can become ready before the worker has replaced resize placeholders.
  document.getElementById('score-dock-maximize').click();
  dock.scrollTop = 0;
  byId('viewport').scrollIntoView({ block: 'center' });
  await until(() => { byId('viewport').scrollIntoView({ block: 'center' }); return surface.querySelector('svg'); }, 'Visible score after dock resize');
  await pause(500);
  assert(surface.querySelector('svg') && byId('viewport').clientHeight >= 180, 'Maximized score viewport');
  assert(byId('stage').getBoundingClientRect().bottom <= byId('hint').getBoundingClientRect().top + 2, 'Score stage must not overlap hint');
  const workspace = await exerciseWorkspace({ view, byId, assert, pause, until, send, messages, open });
  const remoteResources = performance.getEntriesByType("resource").filter((entry) => /^https?:/.test(entry.name)).map((entry) => entry.name);
  assert(remoteResources.length === 0, "Local score viewing must not fetch remote resources");
  assert(document.documentElement.scrollWidth <= innerWidth, "Dock must fit the window width");
  send({ success: true, results, cycles: 20, workers, audio, fretboard, workspace, width: innerWidth, remoteResources, checks: ["native request emitted", "SVG per fixture", "tracks", "three stave profiles", "zoom", "bar scroll", "dock identity", "invalid-file recovery", "workers released on close", "no audio/transport messages"] });
} catch (error) { send({ success: false, error: String(error), layout: ["score-dock", "practice-tool-tab-viewport", "practice-tool-tab-surface"].map(id => { const el=document.getElementById(id); return { id, rect: el?.getBoundingClientRect().toJSON(), scrollTop: el?.scrollTop, html: el?.innerHTML.slice(-600) }; }), results, audio: audioProbe.snapshot() }); }
