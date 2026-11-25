import type { AlphaTabApi } from "@coderline/alphatab";
import { alphaTabVendorUrl, type AlphaTabNamespace } from "./alphaTabLoader.js";

type ExportResult = { ok?: boolean; cancelled?: boolean; error?: string; fileName?: string };
type Interop = { getNativeFunction(name: string): (request: unknown) => Promise<ExportResult> };

export function canExportScorePdf(): boolean {
  const host = window as unknown as { __JUCE__?: { initialisationData?: { __juce__functions?: string[] } } };
  return host.__JUCE__?.initialisationData?.__juce__functions?.includes("exportScorePdf") === true;
}

const escape = (value: string) => value.replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[c]!);
export function pdfFileName(title: string): string {
  return (Array.from(title, c => c.charCodeAt(0) < 32 ? " " : c).join("").replace(/[/\\:*?"<>|]/g, " ").trim().slice(0, 100) || "Guitar Studio score") + ".pdf";
}

/** A separate, silent print render of the same score; the live renderer/player is untouched. */
export async function prepareScorePdf(api: AlphaTabApi, at: AlphaTabNamespace, signal: AbortSignal): Promise<{ html: string; fileName: string }> {
  if (!api.score || !api.tracks.length) throw new Error("Open a score before exporting.");
  const title = api.score.title || "Guitar Studio score";
  const header = `<header><h1>${escape(title)}</h1>${[api.score.subTitle, api.score.artist, api.score.album].filter(Boolean).map(value => `<p>${escape(value)}</p>`).join("")}</header>`;
  const tracks = [...api.tracks];
  const profile = api.settings.display.staveProfile;
  const musicSize = api.settings.display.resources.engravingSettings.musicFontSize;
  const staging = document.createElement("div");
  staging.style.cssText = "position:fixed;left:-100000px;top:0;width:718px;min-height:1px;opacity:0;pointer-events:none";
  staging.setAttribute("aria-hidden", "true");
  document.body.append(staging);
  let renderer: AlphaTabApi | null = null;
  try {
    if (signal.aborted) throw new Error("PDF export cancelled.");
    const font = await fetch(alphaTabVendorUrl("font/Bravura.woff2"), { signal });
    if (!font.ok) throw new Error("The local music font could not be loaded.");
    const bytes = new Uint8Array(await font.arrayBuffer());
    let binary = "";
    for (let i = 0; i < bytes.length; i += 8192) binary += String.fromCharCode(...bytes.subarray(i, i + 8192));
    const fontData = btoa(binary);
    await new Promise<void>((resolve, reject) => {
      const timeout = setTimeout(() => finish(new Error("PDF preparation timed out. Try a smaller score.")), 30000);
      const abort = () => finish(new Error("PDF export cancelled."));
      let settled = false;
      const finish = (error?: Error) => {
        if (settled) return;
        settled = true; clearTimeout(timeout); signal.removeEventListener("abort", abort);
        if (error) reject(error); else resolve();
      };
      signal.addEventListener("abort", abort, { once: true });
      try {
      renderer = new at.AlphaTabApi(staging, {
        core: { scriptFile: alphaTabVendorUrl("alphaTab.min.js"), fontDirectory: alphaTabVendorUrl("font/"), engine: "svg", enableLazyLoading: false, useWorkers: true },
        display: { layoutMode: at.LayoutMode.Page, staveProfile: profile, scale: 0.8, stretchForce: 0.8 },
        notation: { elements: new Map<"scoretitle" | "scoresubtitle" | "scoreartist" | "scorealbum", boolean>([["scoretitle", false], ["scoresubtitle", false], ["scoreartist", false], ["scorealbum", false]]) },
        player: { playerMode: at.PlayerMode.Disabled, enableCursor: false, enableElementHighlighting: false },
      });
      renderer.error.on(error => finish(new Error(error.message || "The score could not be prepared for PDF.")));
      renderer.postRenderFinished.on(() => finish());
      renderer.renderTracks(tracks);
      } catch (error: unknown) { finish(error instanceof Error ? error : new Error(String(error))); }
    });
    if (signal.aborted) throw new Error("PDF export cancelled.");
    const output: string[] = [];
    for (const source of Array.from(staging.querySelectorAll("svg"))) {
      const svg = source.cloneNode(true) as SVGElement;
      // alphaTab SVG is trusted renderer output; drop active elements/links defensively.
      svg.querySelectorAll("script,foreignObject,image,a,use").forEach(node => node.remove());
      for (const node of [svg, ...Array.from(svg.querySelectorAll("*"))]) {
        for (const attr of Array.from(node.attributes)) if (/^on/i.test(attr.name) || /href$/i.test(attr.name)) node.removeAttribute(attr.name);
      }
      for (const glyph of Array.from(svg.querySelectorAll<SVGElement>(".at"))) {
        glyph.style.fontFamily = "ScoreMusic";
        glyph.style.fontSize = `${musicSize}px`;
      }
      output.push(`<div class="system">${new XMLSerializer().serializeToString(svg)}</div>`);
    }
    if (!output.length) throw new Error("The score produced no printable notation.");
    const html = `<!doctype html><html><head><meta charset="utf-8"><title>${escape(title)}</title><style>
      @font-face { font-family:ScoreMusic; src:url(data:font/woff2;base64,${fontData}) format('woff2'); }
      html,body { margin:0; padding:0; background:white; color:black; width:718px; }
      header { text-align:center; margin:18px 30px 12px; break-after:avoid; }
      h1 { font: bold 24px Georgia,serif; margin:0 0 4px; } header p { font:14px Georgia,serif; margin:2px 0; }
      .system { break-inside:avoid; page-break-inside:avoid; width:718px; }
      footer { margin-top:12px; font:10px Arial,sans-serif; color:#555; }
      svg { display:block; max-width:100%; overflow:visible; } .at { font-family:ScoreMusic; }
    </style></head><body>${header}${output.join("")}<footer>Rendered with alphaTab 1.9.0 · alphaTab.net</footer></body></html>`;
    if (new TextEncoder().encode(html).length > 16 * 1024 * 1024) throw new Error("The printable score exceeds the 16 MiB limit.");
    return { html, fileName: pdfFileName(title) };
  } finally {
    (renderer as AlphaTabApi | null)?.destroy();
    staging.remove();
  }
}

export async function saveScorePdf(request: { html: string; fileName: string }): Promise<ExportResult> {
  const url = new URL("dist/vendor/juce/index.js", document.baseURI).href;
  const interop = await import(url) as Interop;
  return interop.getNativeFunction("exportScorePdf")(request);
}
