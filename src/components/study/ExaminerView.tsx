// Examinateur séparé (Opsimath) : écran de contrôle par chapitre. Le
// tuteur enseigne, l'examinateur vérifie — et ne donne jamais la réponse :
// « Correct. » ou « À retravailler. » plus une piste de méthode. La
// mascotte du verdict est MascotAnime, comme l'écran de fin
// du quiz.
import { Suspense, lazy, useMemo, useState } from "react";
import { Check, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { tapHaptic } from "@/lib/haptics";
import { t } from "@/lib/i18n";
import type { LocaleKey } from "@/locales";
import {
  answerCurrent,
  buildExaminerCheck,
  chapterVerdict,
  currentQuestion,
  examinerSummary,
  finishExaminerSession,
  loadExaminerState,
  nextChapterAfter,
  recordExaminerSession,
  saveExaminerState,
  sessionProgress,
  startExaminerSession,
  type ChapterVerdict,
  type ExaminerFeedback,
  type ExaminerRecommendation,
  type ExaminerResult,
  type ExaminerSession,
  type ExaminerState,
  type ExaminerVerdict,
} from "@/lib/study/examiner";
import { CHAPTERS, SUBJECTS, getChapter } from "@/lib/study/programme";
import { MascotAnime } from "../mascot-anime";
import { celebrate } from "@/lib/celebrate";
const NumberFlow = lazy(() => import("@number-flow/react"));
import { MathText } from "./MathTex";

const VERDICT_LABEL: Record<ExaminerVerdict, LocaleKey> = {
  mastered: "study.examiner.verdictMastered",
  progressing: "study.examiner.verdictProgressing",
  retry: "study.examiner.verdictRetry",
  unchecked: "study.examiner.verdictUnchecked",
};

const VERDICT_BADGE: Record<ExaminerVerdict, string> = {
  mastered: "bg-success/15 text-success",
  progressing: "bg-accent/10 text-accent",
  retry: "bg-danger/10 text-danger",
  unchecked: "bg-ink/[0.06] text-ink-secondary",
};

const RECOMMENDATION_LABEL: Record<ExaminerRecommendation, LocaleKey> = {
  "next-chapter": "study.examiner.recoNext",
  "re-examine": "study.examiner.recoReexamine",
  "review-with-tutor": "study.examiner.recoReview",
} as const;

function ProgressBar({ current, total, mastered = false }: { current: number; total: number; mastered?: boolean }) {
  const pct = total > 0 ? Math.round((current / total) * 100) : 0;
  return (
    <div
      role="progressbar"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={current}
      aria-label={t("study.quiz.progress", { current, total })}
      className="h-1.5 w-full overflow-hidden rounded-full bg-ink/10"
    >
      <div className={cn("h-full rounded-full bg-[linear-gradient(100deg,transparent_30%,rgb(255_255_255/0.35)_50%,transparent_70%)] bg-[length:220%_100%] animate-progress-shine transition-[width] duration-500 ease-out motion-reduce:animate-none motion-reduce:transition-none", mastered ? "bg-[#58cc02]" : "bg-ink")} style={{ width: `${pct}%` }} />
    </div>
  );
}

type Screen =
  | { kind: "picker" }
  | { kind: "check"; session: ExaminerSession; feedback: ExaminerFeedback | null; picked: number | null }
  | { kind: "verdict"; chapterId: string; verdict: ChapterVerdict };

export function ExaminerView({
  taughtQuestionIds,
  onClose,
  onReviewWithTutor,
  onResult,
}: {
  taughtQuestionIds: ReadonlySet<string>;
  onClose: () => void;
  onReviewWithTutor: (chapterId: string) => void;
  onResult?: (result: ExaminerResult) => void;
}) {
  const [state, setState] = useState<ExaminerState>(() => loadExaminerState());
  const [subjectId, setSubjectId] = useState("maths");
  const [screen, setScreen] = useState<Screen>({ kind: "picker" });
  const [noFreshChapterId, setNoFreshChapterId] = useState<string | null>(null);
  const [confirmQuit, setConfirmQuit] = useState(false);

  const summary = useMemo(() => examinerSummary(state), [state]);
  const chapters = useMemo(
    () => CHAPTERS.filter((chapter) => chapter.subjectId === subjectId).sort((a, b) => a.number - b.number),
    [subjectId],
  );

  const startCheck = (chapterId: string) => {
    const sessionNumber = (state[chapterId]?.sessions ?? 0) + 1;
    const check = buildExaminerCheck(chapterId, sessionNumber, taughtQuestionIds);
    if (!check) {
      setNoFreshChapterId(chapterId);
      return;
    }
    setNoFreshChapterId(null);
    setConfirmQuit(false);
    setScreen({ kind: "check", session: startExaminerSession(check), feedback: null, picked: null });
  };

  const handIn = (session: ExaminerSession) => {
    tapHaptic(20);
    const result = finishExaminerSession(session);
    const recorded = recordExaminerSession(state, result);
    setState(recorded.state);
    saveExaminerState(recorded.state);
    onResult?.(result);
    setScreen({ kind: "verdict", chapterId: result.chapterId, verdict: recorded.verdict });
    if (recorded.verdict.verdict === "mastered") celebrate("big");
  };

  if (screen.kind === "check") {
    const { session, feedback, picked } = screen;
    // answerCurrent a déjà avancé l'index : tant que le retour est affiché,
    // la question montrée reste celle qui vient d'être répondue.
    const question = feedback
      ? session.check.questions[session.index - 1] ?? null
      : currentQuestion(session);
    const chapter = getChapter(session.check.chapterId);
    const progress = sessionProgress(session);
    const shownCurrent = feedback ? progress.answered : progress.current;
    const isLast = session.index + 1 >= progress.total;
    return (
      <div className="flex flex-col gap-3 px-4 py-3" data-study-examiner-check="">
        <div className="flex items-center gap-2">
          <p dir="auto" className="min-w-0 flex-1 break-words text-[15px] font-medium leading-6 text-ink">
            {chapter?.title ?? session.check.chapterId}
          </p>
          <button
            type="button"
            aria-label={t("study.examiner.quit")}
            onClick={() => { tapHaptic(6); setConfirmQuit(true); }}
            className="press-scale flex size-12 shrink-0 items-center justify-center rounded-full text-ink-secondary hover:bg-ink/[0.06] active:bg-ink/[0.12] focus-visible:outline-2 focus-visible:outline-focus"
          >
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        <p className="text-[12px] font-medium leading-4 text-ink-tertiary tabular-nums">
          {t("study.quiz.progress", { current: shownCurrent, total: progress.total })}
        </p>
        <ProgressBar current={progress.answered} total={progress.total} />
        {question && (
          <>
            <p dir="auto" className="break-words text-[15px] font-medium leading-6 text-ink">
              <MathText text={question.question} />
            </p>
            <div className="flex flex-col gap-2" role="radiogroup" aria-label={question.question}>
              {question.choices.map((choice, choiceIndex) => {
                const isPicked = picked === choiceIndex;
                const answered = feedback !== null;
                return (
                  <button
                    key={choiceIndex}
                    type="button"
                    role="radio"
                    aria-checked={isPicked}
                    data-study-examiner-choice=""
                    disabled={answered}
                    onClick={() => {
                      tapHaptic(6);
                      const step = answerCurrent(session, choiceIndex);
                      setScreen({ kind: "check", session: step.session, feedback: step.feedback, picked: choiceIndex });
                    }}
                    className={cn(
                      "press-scale flex min-h-14 items-center gap-2.5 rounded-2xl border px-4 text-left text-[14px] leading-5 transition-colors focus-visible:outline-2 focus-visible:outline-focus",
                      answered && isPicked && feedback.correct
                        ? "border-success/50 bg-success/10 text-ink"
                        : answered && isPicked
                          ? "border-danger/40 bg-danger/10 text-ink"
                          : "border-hairline bg-card text-ink hover:bg-ink/[0.04] active:bg-ink/[0.08]",
                    )}
                  >
                    <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ink/[0.06] text-[13px] font-semibold">
                      {String.fromCharCode(65 + choiceIndex)}
                    </span>
                    <span dir="auto" className="min-w-0 flex-1 break-words"><MathText text={choice} /></span>
                    {answered && isPicked && feedback.correct && <Check size={16} className="shrink-0 text-success" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
          </>
        )}
        {feedback && (
          <div className={cn("rounded-xl border px-4 py-3", feedback.correct ? "border-success/40 bg-success/[0.07]" : "border-hairline bg-card")}>
            <p className="flex items-center gap-1.5 text-[14px] font-semibold leading-5 text-ink">
              {feedback.correct && <Check size={16} className="text-success" aria-hidden="true" />}
              {feedback.correct ? t("study.examiner.correct") : t("study.examiner.wrong")}
            </p>
            {feedback.methodHint && (
              <p dir="auto" className="mt-1 break-words text-[13px] leading-[18px] text-ink-secondary">
                <MathText text={feedback.methodHint} />
              </p>
            )}
          </div>
        )}
        {confirmQuit ? (
          <div className="flex w-full flex-col gap-2 rounded-xl border border-hairline bg-card px-4 py-3">
            <p className="text-[13px] leading-[18px] text-ink-secondary">{t("study.examiner.quitConfirm")}</p>
            <div className="flex flex-wrap gap-2">
              <button
                type="button"
                onClick={() => { tapHaptic(6); setConfirmQuit(false); }}
                className="press-scale flex min-h-12 items-center rounded-full border border-hairline px-4 text-[14px] font-medium text-ink hover:bg-ink/[0.06] active:bg-ink/[0.12] focus-visible:outline-2 focus-visible:outline-focus"
              >
                {t("common.cancel")}
              </button>
              <button
                type="button"
                onClick={() => { tapHaptic(20); setConfirmQuit(false); setScreen({ kind: "picker" }); }}
                className="press-scale flex min-h-12 items-center rounded-full border border-danger/30 px-4 text-[14px] font-medium text-danger hover:bg-danger/15 active:bg-danger/25 focus-visible:outline-2 focus-visible:outline-focus"
              >
                {t("study.examiner.quitYes")}
              </button>
            </div>
          </div>
        ) : (
          feedback && (
            isLast ? (
              <button
                type="button"
                data-study-examiner-handin=""
                onClick={() => handIn(session)}
                className="press-scale flex min-h-12 items-center justify-center rounded-full border-b-4 border-black/30 bg-ink px-4 text-[14px] font-medium text-app active:translate-y-[2px] active:border-b-2 active:opacity-90 focus-visible:outline-2 focus-visible:outline-focus"
              >
                {t("study.examiner.handIn")}
              </button>
            ) : (
              <button
                type="button"
                data-study-examiner-next=""
                onClick={() => { tapHaptic(6); setScreen({ kind: "check", session, feedback: null, picked: null }); }}
                className="press-scale flex min-h-12 items-center justify-center rounded-full border-b-4 border-black/30 bg-ink px-4 text-[14px] font-medium text-app active:translate-y-[2px] active:border-b-2 active:opacity-90 focus-visible:outline-2 focus-visible:outline-focus"
              >
                {t("study.examiner.next")}
              </button>
            )
          )
        )}
      </div>
    );
  }

  if (screen.kind === "verdict") {
    const { chapterId, verdict } = screen;
    const chapter = getChapter(chapterId);
    const next = nextChapterAfter(chapterId);
    const mastered = verdict.verdict === "mastered";
    return (
      <div className="animate-tab-fade flex flex-col gap-3 px-4 py-3 motion-reduce:animate-none" data-study-examiner-verdict="">
        <div aria-hidden="true" className="flex justify-center pt-2">
          <MascotAnime mascot="jules" size={112} state={mastered ? "celebrate" : verdict.verdict === "progressing" ? "idle" : "think"} />
        </div>
        <p className="animate-celebrate-pop text-center text-[40px] font-semibold leading-[44px] text-ink tabular-nums motion-reduce:animate-none"><Suspense fallback={`${Math.round(verdict.mastery * 100)} %`}><NumberFlow value={Math.round(verdict.mastery * 100)} suffix=" %" /></Suspense></p>
        <p className="text-center text-[17px] font-semibold leading-6 text-ink">{t(VERDICT_LABEL[verdict.verdict])}</p>
        {mastered && (
          <p className="text-balance text-center text-[13px] leading-[18px] text-ink-secondary">{t("study.examiner.celebration")}</p>
        )}
        <div className="rounded-xl border border-hairline bg-card px-4 py-3">
          <p dir="auto" className="break-words text-[14px] font-medium leading-5 text-ink">{chapter?.title ?? chapterId}</p>
          <p className="mt-1 text-[13px] leading-[18px] text-ink-secondary tabular-nums">{t("study.examiner.score", verdict.score)}</p>
          <div className="mt-2">
            <ProgressBar current={Math.round(verdict.mastery * 100)} total={100} mastered={mastered} />
          </div>
          <p className="mt-2 text-[13px] leading-[18px] text-ink-secondary tabular-nums">{t("study.examiner.evidence", verdict.evidence)}</p>
          <p className="mt-1 text-[13px] font-medium leading-[18px] text-ink">{t(RECOMMENDATION_LABEL[verdict.recommendation])}</p>
        </div>
        <div className="flex flex-col gap-2">
          {verdict.recommendation === "next-chapter" && next && (
            <button
              type="button"
              onClick={() => { tapHaptic(6); startCheck(next.id); }}
              className="press-scale flex min-h-12 items-center justify-center rounded-full border-b-4 border-black/30 bg-ink px-4 text-[14px] font-medium text-app active:translate-y-[2px] active:border-b-2 active:opacity-90 focus-visible:outline-2 focus-visible:outline-focus"
            >
              {t("study.examiner.nextChapter", { title: next.title })}
            </button>
          )}
          {verdict.recommendation === "review-with-tutor" && (
            <button
              type="button"
              onClick={() => { tapHaptic(6); onReviewWithTutor(chapterId); }}
              className="press-scale flex min-h-12 items-center justify-center rounded-full border-b-4 border-black/30 bg-ink px-4 text-[14px] font-medium text-app active:translate-y-[2px] active:border-b-2 active:opacity-90 focus-visible:outline-2 focus-visible:outline-focus"
            >
              {t("study.examiner.reviewWithTutor")}
            </button>
          )}
          {verdict.recommendation === "re-examine" && (
            <button
              type="button"
              onClick={() => { tapHaptic(6); startCheck(chapterId); }}
              className="press-scale flex min-h-12 items-center justify-center rounded-full border-b-4 border-black/30 bg-ink px-4 text-[14px] font-medium text-app active:translate-y-[2px] active:border-b-2 active:opacity-90 focus-visible:outline-2 focus-visible:outline-focus"
            >
              {t("study.examiner.reexamine")}
            </button>
          )}
          <button
            type="button"
            onClick={() => { tapHaptic(6); setScreen({ kind: "picker" }); }}
            className="press-scale flex min-h-12 items-center justify-center rounded-full border border-hairline px-4 text-[14px] font-medium text-ink hover:bg-ink/[0.06] active:bg-ink/[0.12] focus-visible:outline-2 focus-visible:outline-focus"
          >
            {t("study.examiner.backToChapters")}
          </button>
          <button
            type="button"
            onClick={() => { tapHaptic(6); onClose(); }}
            className="press-scale flex min-h-12 items-center justify-center rounded-full px-4 text-[14px] font-medium text-ink-secondary underline decoration-ink/25 underline-offset-4 hover:text-ink active:bg-ink/[0.06] focus-visible:outline-2 focus-visible:outline-focus"
          >
            {t("study.examiner.close")}
          </button>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3 px-4 py-3" data-study-examiner-picker="">
      <div className="flex items-center gap-2">
        <p className="min-w-0 flex-1 text-[15px] font-medium leading-6 text-ink">{t("study.examiner.pickChapter")}</p>
        <button
          type="button"
          aria-label={t("study.examiner.close")}
          onClick={() => { tapHaptic(6); onClose(); }}
          className="press-scale flex size-12 shrink-0 items-center justify-center rounded-full text-ink-secondary hover:bg-ink/[0.06] active:bg-ink/[0.12] focus-visible:outline-2 focus-visible:outline-focus"
        >
          <X size={18} aria-hidden="true" />
        </button>
      </div>
      <p className="text-[13px] leading-[18px] text-ink-secondary">{t("study.examiner.pickHint")}</p>
      <p className="break-words text-[12px] leading-[18px] text-ink-tertiary tabular-nums">{t("study.examiner.summary", summary)}</p>
      <div className="flex flex-wrap gap-1.5" role="tablist" aria-label={t("study.examiner.pickChapter")}>
        {SUBJECTS.map((subject) => (
          <button
            key={subject.id}
            type="button"
            role="tab"
            aria-selected={subjectId === subject.id}
            onClick={() => { tapHaptic(6); setSubjectId(subject.id); setNoFreshChapterId(null); }}
            className={cn(
              "press-scale flex min-h-12 items-center rounded-full border px-3.5 text-[13px] font-medium transition-colors focus-visible:outline-2 focus-visible:outline-focus",
              subjectId === subject.id
                ? "border-ink bg-ink/[0.06] text-ink"
                : "border-hairline bg-card text-ink-secondary hover:bg-ink/[0.04] active:bg-ink/[0.08]",
            )}
          >
            {subject.short}
          </button>
        ))}
      </div>
      {noFreshChapterId && (
        <p className="rounded-xl border border-danger/30 bg-danger/[0.07] px-4 py-3 text-[13px] leading-[18px] text-ink">
          {t("study.examiner.noFresh")}
        </p>
      )}
      <div className="flex flex-col gap-2">
        {chapters.map((chapter) => {
          const verdict = chapterVerdict(state, chapter.id);
          const subject = SUBJECTS.find((entry) => entry.id === chapter.subjectId);
          return (
            <button
              key={chapter.id}
              type="button"
              data-study-examiner-start=""
              data-chapter-id={chapter.id}
              onClick={() => { tapHaptic(6); startCheck(chapter.id); }}
              className="press-scale flex min-h-12 items-center gap-2 rounded-xl border border-hairline bg-card px-4 py-2 text-left transition-colors hover:bg-ink/[0.04] active:bg-ink/[0.08] focus-visible:outline-2 focus-visible:outline-focus"
            >
              <span className="min-w-0 flex-1">
                <span dir="auto" className="block break-words text-[14px] font-medium leading-5 text-ink">{chapter.title}</span>
                <span className="block text-[12px] leading-4 text-ink-tertiary tabular-nums">
                  {t("study.examiner.chapterMeta", { subject: subject?.short ?? chapter.subjectId, number: chapter.number })}
                  {verdict.evidence.sessions > 0 && ` · ${t("study.examiner.lastScore", verdict.score)}`}
                </span>
              </span>
              {verdict.verdict === "unchecked" ? (
                <span className="shrink-0 text-[11px] leading-4 text-ink-tertiary">{t(VERDICT_LABEL[verdict.verdict])}</span>
              ) : (
                <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-[11px] font-medium", VERDICT_BADGE[verdict.verdict])}>
                  {t(VERDICT_LABEL[verdict.verdict])}
                </span>
              )}
            </button>
          );
        })}
      </div>
    </div>
  );
}
