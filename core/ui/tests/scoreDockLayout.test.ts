import { beforeEach, describe, expect, it, vi } from "vitest";
import { initializeScoreDockLayout } from "../ts/practiceTool/tab/dockLayout.js";

let main: HTMLElement;
let dock: HTMLElement;
let handle: HTMLElement;
let update: () => void;
let height = 1200;
let capture = false;
function pointer(type: string, x: number): MouseEvent {
  const event = new MouseEvent(type, { bubbles: true, clientY: x, button: 0 });
  Object.defineProperty(event, "pointerId", { value: 1 });
  return event;
}
beforeEach(() => {
  vi.stubGlobal("ResizeObserver", class { observe() {} });
  Object.defineProperty(window, "innerHeight", { value: 1200, configurable: true });
  document.body.innerHTML = '<main><div id="score-dock-separator"></div><aside id="score-dock"><button id="score-dock-maximize"></button></aside></main>';
  main = document.querySelector("main")!; dock = document.getElementById("score-dock")!; handle = document.getElementById("score-dock-separator")!;
  height = 1200; capture = false;
  Object.defineProperty(main, "clientHeight", { get: () => height });
  dock.getBoundingClientRect = () => ({ height: Number.parseFloat(main.style.getPropertyValue("--score-dock-height")) }) as DOMRect;
  handle.setPointerCapture = () => { capture = true; };
  handle.hasPointerCapture = () => capture;
  handle.releasePointerCapture = () => { capture = false; };
  update = initializeScoreDockLayout(main, dock);
  expect(main.classList.contains("score-dock-maximized")).toBe(true);
  document.getElementById("score-dock-maximize")!.click();
});
const dockHeight = () => Number.parseFloat(main.style.getPropertyValue("--score-dock-height"));
describe("score dock sizing", () => {
  it("drags within both panel minima and keeps the chosen height after hiding", () => {
    handle.dispatchEvent(pointer("pointerdown", 600)); handle.dispatchEvent(pointer("pointermove", -1000)); handle.dispatchEvent(pointer("pointerup", -1000));
    expect(dockHeight()).toBe(1018);
    dock.hidden = true; update(); expect(handle.hidden).toBe(true);
    dock.hidden = false; update(); expect(dockHeight()).toBe(1018);
    handle.dispatchEvent(pointer("pointerdown", 600)); handle.dispatchEvent(pointer("pointermove", 2000)); handle.dispatchEvent(pointer("pointerup", 2000));
    expect(dockHeight()).toBe(220);
  });
  it("restores the chosen height after maximize without replacing the score", () => {
    dock.append(document.createElement("section")); const score = dock.querySelector("section");
    handle.dispatchEvent(new KeyboardEvent("keydown", { key: "End" }));
    document.getElementById("score-dock-maximize")!.click();
    expect(main.classList.contains("score-dock-maximized")).toBe(true); expect(handle.hidden).toBe(true);
    document.getElementById("score-dock-maximize")!.click();
    expect(main.classList.contains("score-dock-maximized")).toBe(false); expect(dockHeight()).toBe(1018); expect(dock.querySelector("section")).toBe(score);
  });
  it("clamps after window resize and restores the session preference when enlarged", () => {
    handle.dispatchEvent(new KeyboardEvent("keydown", { key: "End" })); height = 1050; update(); expect(dockHeight()).toBe(868);
    height = 1200; update(); expect(dockHeight()).toBe(1018);
    Object.defineProperty(window, "innerHeight", { value: 800, configurable: true }); update(); expect(handle.hidden).toBe(false);
  });
  it("cancels a drag and supports keyboard minima/maxima", () => {
    const initial = dockHeight(); handle.dispatchEvent(pointer("pointerdown", 600)); handle.dispatchEvent(pointer("pointermove", 500)); handle.dispatchEvent(pointer("pointercancel", 500));
    expect(dockHeight()).toBe(initial); expect(document.body.classList.contains("score-dock-resizing")).toBe(false);
    handle.dispatchEvent(new KeyboardEvent("keydown", { key: "Home" })); expect(dockHeight()).toBe(220);
    handle.dispatchEvent(new KeyboardEvent("keydown", { key: "ArrowUp" })); expect(dockHeight()).toBe(252);
    expect(handle.getAttribute("aria-valuenow")).toBe("252");
  });
});
