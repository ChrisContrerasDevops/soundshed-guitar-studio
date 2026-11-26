import { initializeScoreDockLayout } from "./dockLayout.js";
import { isJamEnabled } from "../../buildFlags.js";
import { FEATURE_FLAGS_CHANGED_EVENT, Features, isFeatureEnabled } from "../../featureFlags.js";

/** Moves the existing section: one renderer, binding and set of controls in either location. */
export function initializeScoreDock(section: HTMLElement, onShown: () => void): void {
  const button = document.getElementById("score-dock-toggle");
  const dock = document.getElementById("score-dock");
  const host = document.getElementById("score-dock-content");
  const practiceButton = document.getElementById("practice-workspace-toggle");
  const practiceHost = document.getElementById("practice-workspace-content");
  const main = document.querySelector<HTMLElement>(".main-content");
  if (!button || !dock || !host || !main) {
    return;
  }
  const updateLayout = initializeScoreDockLayout(main, dock);
  const home = document.createComment("Practice Tool score location");
  section.before(home);
  let inPractice = false;
  let previousDockOpen = false;
  let visitedPractice = false;
  const show = (open: boolean, focus = true) => {
    if (open) {
      host.appendChild(section);
    } else {
      home.parentNode?.insertBefore(section, home.nextSibling);
    }
    dock.hidden = !open;
    main.classList.toggle("has-score-dock", open);
    button.setAttribute("aria-expanded", String(open));
    updateLayout();
    if (open) {
      onShown();
      if (focus) document.getElementById("practice-tool-tab-open")?.focus();
    }
  };
  const returnToPlay = () => document.querySelector<HTMLButtonElement>('.nav-tab[data-panel="visualizer"]')?.click();
  const syncWorkspace = () => {
    const active = document.documentElement.dataset.mainPanel === "practice" && available();
    if (active && !inPractice && practiceHost) {
      previousDockOpen = !dock.hidden;
      inPractice = true;
      practiceHost.appendChild(section);
      dock.hidden = true;
      main.classList.remove("has-score-dock");
      button.setAttribute("aria-expanded", "false");
      updateLayout();
      if (!visitedPractice) {
        const tools = document.getElementById("practice-tool-tab-practice-options") as HTMLDetailsElement | null;
        if (tools) tools.open = false;
        visitedPractice = true;
      }
      onShown();
    } else if (!active && inPractice) {
      inPractice = false;
      show(previousDockOpen, false);
      onShown();
    }
  };
  const available = () => isJamEnabled() && isFeatureEnabled(Features.PracticeTool);
  const refresh = () => {
    button.hidden = !available();
    if (practiceButton) practiceButton.hidden = !available();
    if (!available() && inPractice) returnToPlay();
    if (!available() && !dock.hidden) {
      show(false);
    }
  };
  button.addEventListener("click", () => {
    if (available()) {
      if (inPractice) { returnToPlay(); show(true); return; }
      show(dock.hidden);
    }
  });
  document.getElementById("score-dock-hide")?.addEventListener("click", () => {
    show(false);
    button.focus();
  });
  dock.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !event.defaultPrevented) {
      event.stopPropagation();
      show(false);
      button.focus();
    }
  });
  document.getElementById("panel-practice")?.addEventListener("keydown", event => {
    if (event.key === "Escape" && !event.defaultPrevented) {
      event.stopPropagation(); returnToPlay(); practiceButton?.focus();
    }
  });
  window.addEventListener("mainPanelChanged", syncWorkspace);
  document.addEventListener(FEATURE_FLAGS_CHANGED_EVENT, refresh);
  refresh();
  syncWorkspace();
}
