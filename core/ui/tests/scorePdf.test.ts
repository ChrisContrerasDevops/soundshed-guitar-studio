import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import type { AlphaTabApi } from "@coderline/alphatab";
import type { AlphaTabNamespace } from "../ts/practiceTool/tab/alphaTabLoader.js";
import { pdfFileName, prepareScorePdf, canExportScorePdf } from "../ts/practiceTool/tab/pdfExport.js";
const destroy = vi.fn();
let settings: Record<string, unknown>;
let renderTracks: ReturnType<typeof vi.fn>;
let fail = false;
class Printer {
  error = { on: vi.fn() };
  postRenderFinished = { on: (done: () => void) => { this.done = done; } };
  done = () => {};
  destroy = destroy;
  constructor(private host: HTMLElement, options: Record<string, unknown>) { settings = options; }
  renderTracks = renderTracks = vi.fn(() => {
    if (fail) throw new Error("Broken renderer");
    this.host.innerHTML = '<svg xmlns="http://www.w3.org/2000/svg"><g class="at"><text>&#57424;</text></g><text>Fixture &amp; credits</text><script>alert(1)</script><image href="https://bad.test/image"/></svg>';
    this.done();
  });
}
const at = { AlphaTabApi: Printer, LayoutMode: { Page: 0 }, PlayerMode: { Disabled: 0 } } as unknown as AlphaTabNamespace;
const track = { index: 1 };
const api = { score: { title: '<Fixture & "PDF">' }, tracks: [track], settings: { display: { staveProfile: 2, resources: { engravingSettings: { musicFontSize: 34 } } } } } as unknown as AlphaTabApi;
beforeEach(() => { destroy.mockClear(); fail = false; document.body.replaceChildren(); vi.stubGlobal("fetch", vi.fn().mockResolvedValue({ ok: true, arrayBuffer: async () => new Uint8Array([1, 2]).buffer })); });
afterEach(() => { vi.unstubAllGlobals(); });
describe("score PDF preparation", () => {
  it("creates a complete silent print render of the selected track/profile with embedded font", async () => {
    const result = await prepareScorePdf(api, at, new AbortController().signal);
    expect(settings).toMatchObject({ core: { enableLazyLoading: false }, player: { playerMode: 0 }, display: { scale: 0.8, staveProfile: 2 } });
    expect(renderTracks).toHaveBeenCalledWith([track]);
    expect(result.html).toContain('data:font/woff2;base64,AQI=');
    expect(result.html).toContain('&lt;Fixture &amp; &quot;PDF&quot;&gt;');
    expect(result.html).toContain('break-inside:avoid');
    expect(result.html).not.toContain('<script>'); expect(result.html).not.toContain('bad.test');
    expect(result.html).toContain('ScoreMusic'); expect(destroy).toHaveBeenCalledOnce();
    expect(document.body.children).toHaveLength(0);
  });
  it("cleans up after renderer failure and allows retry", async () => {
    fail = true; await expect(prepareScorePdf(api, at, new AbortController().signal)).rejects.toThrow('Broken renderer');
    expect(destroy).toHaveBeenCalledOnce(); expect(document.body.children).toHaveLength(0);
    fail = false; await expect(prepareScorePdf(api, at, new AbortController().signal)).resolves.toHaveProperty('html');
  });
  it("does not export after cancellation or without a loaded score", async () => {
    const signal = new AbortController(); signal.abort();
    await expect(prepareScorePdf(api, at, signal.signal)).rejects.toThrow('cancelled');
    expect(document.body.children).toHaveLength(0);
    await expect(prepareScorePdf({} as AlphaTabApi, at, new AbortController().signal)).rejects.toThrow('Open a score');
  });
  it("handles font failures and produces safe file names", async () => {
    vi.mocked(fetch).mockResolvedValue({ ok: false } as Response);
    await expect(prepareScorePdf(api, at, new AbortController().signal)).rejects.toThrow('music font');
    expect(document.body.children).toHaveLength(0);
    expect(pdfFileName('a/b:c\\d')).toBe('a b c d.pdf'); expect(pdfFileName('')).toBe('Guitar Studio score.pdf');
    expect(canExportScorePdf()).toBe(false);
  });
});
