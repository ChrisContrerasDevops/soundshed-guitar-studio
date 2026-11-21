import { beforeEach, describe, expect, it, vi } from "vitest";
import { initializeScoreDockLayout } from "../ts/practiceTool/tab/dockLayout.js";

let main: HTMLElement;
let dock: HTMLElement;
let handle: HTMLElement;
let update: () => void;
let width = 1200;
let capture = false;
function pointer(type: string, x: number): MouseEvent {
  const event = new MouseEvent(type, { bubbles: true, clientX: x, button: 0 });
  Object.defineProperty(event, "pointerId", { value: 1 });
  return event;
}
beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} });
  Object.defineProperty(window, "innerWidth", { value: 1200, configurable: true });
  document.body.innerHTML = '<main><div id="score-dock-separator"></div><aside id="score-dock"><button id="score-dock-maximize"></button></aside></main>';
  main = document.querySelector("main")!; dock = document.getElementById("score-dock")!; handle = document.getElementById("score-dock-separator")!;
  width = 1200; capture = false;
  Object.defineProperty(main, "clientWidth", { get: () => width });
  dock.getBoundingClientRect = () => ({ width: Number.parseFloat(main.style.getPropertyValue("--score-dock-width")) }) as DOMRect;
  handle.setPointerCapture = () => { capture = true; };
  handle.hasPointerCapture = () => capture;
  handle.releasePointerCapture = () => { capture = false; };
  update = initializeScoreDockLayout(main, dock);
});
const dockWidth = () => Number.parseFloat(main.style.getPropertyValue("--score-dock-width"));
describe("score dock sizing", () => {
  it("drags within both panel minima and keeps the chosen width after hiding", () => {
    handle.dispatchEvent(pointer("pointerdown", 600)); handle.dispatchEvent(pointer("pointermove", -1000)); handle.dispatchEvent(pointer("pointerup", -1000));
    expect(dockWidth()).toBe(832);
    dock.hidden = true; update(); expect(handle.hidden).toBe(true);
    dock.hidden = false; update(); expect(dockWidth()).toBe(832);
    handle.dispatchEvent(pointer("pointerdown", 600)); handle.dispatchEvent(pointer("pointermove", 2000)); handle.dispatchEvent(pointer("pointerup", 2000));
    expect(dockWidth()).toBe(320);
  });
  it("restores the chosen width after maximize without replacing the score", () => {
    dock.append(document.createElement("section")); const score = dock.querySelector("section");
    handle.dispatchEvent(new KeyboardEvent("keydown", { key: "End" }));
    document.getElementById("score-dock-maximize")!.click();
    expect(main.classList.contains("score-dock-maximized")).toBe(true); expect(handle.hidden).toBe(true);
    document.getElementById("score-dock-maximize")!.click();
    expect(main.classList.contains("score-dock-maximized")).toBe(false); expect(dockWidth()).toBe(832); expect(dock.querySelector("section")).toBe(score);
  });
  it("clamps after window resize and restores the session preference when widened", () => {
    handle.dispatchEvent(new KeyboardEvent("keydown", { key: "End" })); width = 1050; update(); expect(dockWidth()).toBe(682);
    width = 1200; update(); expect(dockWidth()).toBe(832);
    Object.defineProperty(window, "innerWidth", { value: 800, configurable: true }); update(); expect(handle.hidden).toBe(true);
  });
  it("cancels a drag and supports keyboard minima/maxima", () => {
    const initial = dockWidth(); handle.dispatchEvent(pointer("pointerdown", 600)); handle.dispatchEvent(pointer("pointermove", 500)); handle.dispatchEvent(pointer("pointercancel", 500));
    expect(dockWidth()).toBe(initial); expect(document.body.classList.contains("score-dock-resizing")).toBe(false);
    handle.dispatchEvent(new KeyboardEvent("keydown", { key: "Home" })); expect(dockWidth()).toBe(320);
    handle.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowLeft" })); expect(dockWidth()).toBe(352);
    expect(handle.getAttribute("aria-valuenow")).toBe("352");
  });
});
