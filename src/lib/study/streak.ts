// Série de jours d'étude, bienveillante (avis Finch/Duolingo : la perte
// punitive d'une longue série est un motif de départ). Un jour manqué par
// semaine est gelé automatiquement ; une série interrompue depuis moins de
// 48 h se répare en étudiant aujourd'hui. Jamais de déficit affiché.

const KEY = "omb-study-days-v1";
const DAY = 86_400_000;

export function studyDayKey(at: number): string {
  const date = new Date(at);
  return `${date.getFullYear()}-${date.getMonth() + 1}-${date.getDate()}`;
}

export function loadStudyDays(): string[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? (JSON.parse(raw) as unknown) : [];
    return Array.isArray(parsed) ? parsed.filter((d): d is string => typeof d === "string") : [];
  } catch {
    return [];
  }
}

export function recordStudyDay(at = Date.now()): void {
  try {
    const days = new Set(loadStudyDays());
    days.add(studyDayKey(at));
    localStorage.setItem(KEY, JSON.stringify([...days].slice(-370)));
  } catch {
    // Storage plein ou bloqué : la session continue sans série.
  }
}

export interface GentleStreak {
  /** Jours de série protégée (gel inclus). */
  days: number;
  studiedToday: boolean;
  /** Un jour gelé a été consommé cette semaine. */
  frozenUsed: boolean;
  /** La série peut se réparer en étudiant aujourd'hui (rupture < 48 h). */
  repairAvailable: boolean;
}

export function gentleStreak(dayKeys: readonly string[], now = Date.now()): GentleStreak {
  const studied = new Set(dayKeys);
  const today = studyDayKey(now);
  const studiedToday = studied.has(today);
  let days = 0;
  let frozenUsed = false;
  let cursor = studiedToday ? now : now - DAY;
  let missedStreak = 0;
  for (let guard = 0; guard < 400; guard += 1) {
    if (studied.has(studyDayKey(cursor))) {
      days += 1;
      missedStreak = 0;
    } else if (!frozenUsed && days > 0 && missedStreak === 0) {
      // Gel hebdomadaire : un jour manqué ne casse pas la série.
      frozenUsed = true;
      missedStreak += 1;
    } else {
      break;
    }
    cursor -= DAY;
  }
  const repairAvailable = !studiedToday && days === 0 && studied.has(studyDayKey(now - 2 * DAY));
  return { days, studiedToday, frozenUsed, repairAvailable };
}
