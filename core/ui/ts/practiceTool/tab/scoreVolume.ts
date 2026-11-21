import { getAppSetting, updateAppSetting } from "../../appSettingsStore.js";

export const SCORE_VOLUME_KEY = "practiceTool.scoreVolume";
export const SCORE_MUTED_KEY = "practiceTool.scoreMuted";

export function getScoreVolume(): { volume: number; muted: boolean } {
  const stored = getAppSetting(SCORE_VOLUME_KEY);
  return {
    volume: typeof stored === "number" && Number.isFinite(stored) ? Math.max(0, Math.min(100, stored)) : 40,
    muted: getAppSetting(SCORE_MUTED_KEY) === true,
  };
}

export function storeScoreVolume(value: number): void {
  if (Number.isFinite(value)) updateAppSetting(SCORE_VOLUME_KEY, Math.max(0, Math.min(100, value)));
}

export function storeScoreMuted(value: boolean): void {
  updateAppSetting(SCORE_MUTED_KEY, value);
}
