import { describe, expect, it } from "vitest";
import { gentleStreak, studyDayKey } from "./streak";

const DAY = 86_400_000;
const NOW = new Date(2026, 11, 17, 12, 0, 0).getTime();
const daysAgo = (...offsets: number[]) => offsets.map((o) => studyDayKey(NOW - o * DAY));

describe("série bienveillante", () => {
  it("compte les jours consécutifs, aujourd'hui inclus", () => {
    expect(gentleStreak(daysAgo(0, 1, 2), NOW)).toMatchObject({ days: 3, studiedToday: true });
  });

  it("un jour manqué est gelé, jamais puni", () => {
    const streak = gentleStreak(daysAgo(0, 2, 3), NOW);
    expect(streak.days).toBe(3);
    expect(streak.frozenUsed).toBe(true);
  });

  it("deux jours manqués : la série repart, sans déficit affiché", () => {
    expect(gentleStreak(daysAgo(0, 3, 4), NOW).days).toBe(1);
  });

  it("rupture de moins de 48 h : réparation possible aujourd'hui", () => {
    const streak = gentleStreak(daysAgo(2, 3), NOW);
    expect(streak.days).toBe(0);
    expect(streak.repairAvailable).toBe(true);
  });

  it("sans historique, aucune série inventée", () => {
    expect(gentleStreak([], NOW)).toMatchObject({ days: 0, studiedToday: false, repairAvailable: false });
  });
});
