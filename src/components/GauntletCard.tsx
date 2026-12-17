import { t } from "@/lib/i18n";
import { LAST_GAUNTLET_RUN } from "@/lib/gauntlet/last-run";

/** The gauntlet, in action, on the Team tab: the rounds the chef
 * (Jules) directed — judge → fix → re-judge — with the score of every
 * screen per round and the verdict. Data comes from
 * `src/lib/gauntlet/last-run.ts`, the record of the run as executed.
 * One row per screen, each round in its own separated block, the score
 * as a chip on the right and defects on their own line — a record, not
 * a log dump. */
export function GauntletCard() {
  const run = LAST_GAUNTLET_RUN;
  const rounds = [...run.rounds].reverse();
  return (
    <section data-team-gauntlet="" aria-label={t("team.gauntlet.title")} className="border-t border-hairline px-3 py-3">
      <h3 className="text-[13px] font-medium leading-[18px] text-ink">{t("team.gauntlet.title")}</h3>
      <p className="text-[12px] leading-4 text-ink-tertiary">{t("team.gauntlet.subtitle")}</p>
      {run.rounds.length === 0 ? (
        <p className="mt-2 text-[13px] leading-[18px] text-ink-secondary">{t("team.gauntlet.pending")}</p>
      ) : (
        <div className="mt-3 flex flex-col gap-3">
          <p className="flex items-center gap-2 text-[15px] font-semibold leading-6 text-ink">
            <span aria-hidden="true" className={run.verdict === "pass" ? "size-2 rounded-full bg-success" : "size-2 rounded-full bg-danger"} />
            {run.verdict === "pass" ? t("team.gauntlet.verdictPass") : t("team.gauntlet.verdictFail")}
            {run.secondCleanRound ? ` · ${t("team.gauntlet.secondClean")}` : ""}
          </p>
          {/* Most recent round first, open: the current state of the run
              is what the reader needs; older rounds fold into details. */}
          {rounds.map((round, roundIndex) => {
            const body = (
              <ul className="divide-y divide-hairline px-3.5">
                {round.screens.map((screen) => (
                  <li key={screen.taskId} className="py-2">
                    <div className="flex items-baseline justify-between gap-2">
                      <p className="min-w-0 text-[12px] leading-4 text-ink">{screen.label}</p>
                      <p className="shrink-0 rounded-full bg-ink/[0.06] px-2 py-0.5 text-[11px] font-medium leading-4 text-ink-secondary tabular-nums">
                        {screen.score10}/10
                      </p>
                    </div>
                    {screen.defects.map((defect) => (
                      <p key={defect} className="mt-1 border-s-2 border-danger/50 ps-2 text-[12px] leading-4 text-ink-secondary">
                        {defect}
                      </p>
                    ))}
                  </li>
                ))}
              </ul>
            );
            if (roundIndex === 0) {
              return (
                <div key={round.round} className="rounded-xl border border-hairline bg-card">
                  <div className="flex items-baseline justify-between gap-2 border-b border-hairline px-3.5 py-2.5">
                    <p className="text-[13px] font-semibold leading-[18px] text-ink">
                      {t("team.gauntlet.round", { n: round.round })}
                    </p>
                    <p className="shrink-0 text-[12px] font-medium leading-4 text-ink-secondary tabular-nums">
                      {t("team.gauntlet.passed", { passed: round.passed, failed: round.failed })}
                    </p>
                  </div>
                  {body}
                </div>
              );
            }
            return (
              <details key={round.round} className="rounded-xl border border-hairline bg-card">
                <summary className="flex min-h-12 cursor-pointer items-center justify-between gap-2 px-3.5 py-2.5 focus-visible:outline-2 focus-visible:outline-focus">
                  <span className="text-[13px] font-semibold leading-[18px] text-ink">{t("team.gauntlet.round", { n: round.round })}</span>
                  <span className="shrink-0 text-[12px] font-medium leading-4 text-ink-secondary tabular-nums">{t("team.gauntlet.passed", { passed: round.passed, failed: round.failed })}</span>
                </summary>
                <div className="border-t border-hairline">{body}</div>
              </details>
            );
          })}
        </div>
      )}
    </section>
  );
}
