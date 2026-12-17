import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { BookOpen, Check, ChevronLeft, ChevronRight, CircleHelp, Download, Lightbulb, Send, Sparkles, X } from "lucide-react";
import { cn } from "@/lib/cn";
import { tapHaptic } from "@/lib/haptics";
import { runViewTransition } from "@/lib/view-transition";
import { setPendingPointedContext } from "@/lib/pointed-ask";
import { MessageCircleQuestion } from "lucide-react";
import { useAutoAnimate } from "@formkit/auto-animate/react";
import { AGUI_STUDY_AGENT_ID } from "@/lib/agui-events";
import { activeLocale, t, tp } from "@/lib/i18n";
import type { LocaleKey } from "@/locales";
import { useModalDialog } from "@/hooks/use-modal-dialog";
import { closeStudy, setStudyTab, useStudyPanel, type StudyTab } from "@/state/study";
import { FLASHCARDS, QUIZ, TUTOR_EXERCISES, type StudySubject, type TutorExercise } from "@/lib/study/bank";
import { evalExpression, parseExpression } from "@/lib/study/grapher";
import { MathText } from "./study/MathTex";
import { MathKeyboard, MathKeyboardToggle } from "./study/MathKeyboard";
import { useAguiAvailable } from "./AguiProvider";
import { AguiStateSync } from "./AguiStateSync";
import { MascotAnime } from "./mascot-anime";
import { A2UISurface } from "./study/A2UISurface";
import { buildCustomExerciseSurface, gradeNumeric, CUSTOM_EXERCISE_COUNT, type A2UISurface as A2UISurfaceData, type CustomExercise } from "@/lib/study/a2ui";
import { buildLessonCardSurface, buildLessonCardSurfaceForChapter, gradeLessonCheck, LESSON_CARD_COUNT, lessonCardChapter, lessonCardChapterById } from "@/lib/study/generative";
import { CHAPTERS, SUBJECTS, chaptersOf, type Chapter } from "@/lib/study/programme";
import { buildKnowledgeGraph, dependentsOf, nextToLearn, prerequisitesOf } from "@/lib/study/knowledge-graph";
import { citeForExercise } from "@/lib/study/cite";
import { buildLessonHtml } from "@/lib/study/lesson-export";
import { buildKineticChallenge, kineticEnergyJ } from "@/lib/study/manipulative";
import { summarizeLearning } from "@/lib/study/metacognition";
import { buildMockExam, formatExamTime, gradeMockExam, type MockExam, type MockExamResult } from "@/lib/study/mock-exam";
import { glowsGrows, levelForMastery, variantOf, type VariantLevel } from "@/lib/study/variant";
import { FunctionGrapher } from "./study/FunctionGrapher";
import { ExaminerView } from "./study/ExaminerView";
import type { ExaminerResult } from "@/lib/study/examiner";
import { fsrsInitial, fsrsReview, type FsrsGrade, type FsrsState } from "@/lib/study/fsrs";
import { celebrate } from "@/lib/celebrate";
import { dueCount, loadProgress, masteredCount, saveProgress, statsBuckets } from "@/lib/study/progress";
import { gentleStreak, loadStudyDays } from "@/lib/study/streak";
import { tutorNextStep, tutorReply, tutorStart, type TutorState } from "@/lib/study/tutor";
import { isCheatAttempt } from "@/lib/study/socratic";
import { HINT_TYPES, type HintType } from "@/lib/study/dt-hints";
import { loadDtProgress, saveDtProgress, type DtProgress } from "@/lib/study/dt-service";
import { scoreExplanation, type ExplanationScore } from "@/lib/study/explain";
import { BKT_MASTERED, bktSkills } from "@/lib/study/bkt";
import {
  correctSkill,
  diagnosticGaps,
  diagnosticQuestions,
  dueErrorCards,
  exportStudentModelJson,
  loadStudentModel,
  openRemediations,
  recordCardReview,
  recordDiagnosticAnswer,
  recordQuizAnswer,
  recordSolutionRequest,
  recordTutorAttempt,
  resetDiagnostic,
  saveStudentModel,
  skillForExerciseId,
  skillMasteryAt,
  type StudentModel,
} from "@/lib/study/student-model";

const TABS: readonly { id: StudyTab; label: string }[] = [
  { id: "tutor", label: "study.tab.tutor" },
  { id: "quiz", label: "study.tab.quiz" },
  { id: "review", label: "study.tab.review" },
  { id: "graph", label: "study.tab.graph" },
  { id: "know", label: "study.tab.know" },
];

const SUBJECT_LABEL: Record<StudySubject, LocaleKey> = {
  maths: "study.subject.maths",
  physique: "study.subject.physique",
  svt: "study.subject.svt",
  philo: "study.subject.philo",
  francais: "study.subject.francais",
  anglais: "study.subject.anglais",
  hg: "study.subject.hg",
};

const GRADES: readonly { grade: FsrsGrade; label: string }[] = [
  { grade: 1, label: "study.grade.again" },
  { grade: 2, label: "study.grade.hard" },
  { grade: 3, label: "study.grade.good" },
  { grade: 4, label: "study.grade.easy" },
];

const CARD_IDS = [...FLASHCARDS.map((card) => card.id), ...QUIZ.map((q) => q.id)];

function GradeButtons({ onGrade }: { onGrade: (grade: FsrsGrade) => void }) {
  return (
    <div className="grid grid-cols-4 gap-2">
      {GRADES.map(({ grade, label }) => (
        <button key={grade} type="button" onClick={() => { tapHaptic(20); onGrade(grade); }}
          className={cn("press-scale flex min-h-12 items-center justify-center rounded-[12px] border-b-[3px] px-2 text-[14px] font-semibold text-ink active:translate-y-[1px] focus-visible:outline-2 focus-visible:outline-focus",
            grade === 1 ? "border-danger/50 bg-danger/15 hover:bg-danger/20"
            : grade === 2 ? "border-[#e8930c]/50 bg-[#e8930c]/15 hover:bg-[#e8930c]/20"
            : grade === 3 ? "border-success/40 bg-success/15 hover:bg-success/20"
            : "border-success/60 bg-success/25 hover:bg-success/30")}>
          {t(label)}
        </button>
      ))}
    </div>
  );
}

function TutorScreen() {
  const [exercise, setExercise] = useState<TutorExercise | null>(null);
  const [state, setState] = useState<TutorState | null>(null);
  const [messages, setMessages] = useState<{ from: "tutor" | "you"; text: string }[]>([]);
  const [input, setInput] = useState("");
  const [hintCount, setHintCount] = useState(0);
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const scrollRef = useRef<HTMLDivElement>(null);
  const [custom, setCustom] = useState<{ surface: A2UISurfaceData; exercise: CustomExercise; dataModel: Record<string, string>; hintIndex: number; done: boolean } | null>(null);
  const [customIndex, setCustomIndex] = useState(0);
  const [lesson, setLesson] = useState<{ surface: A2UISurfaceData; chapter: Chapter; dataModel: Record<string, string>; done: boolean } | null>(null);
  const [lessonIndex, setLessonIndex] = useState(() => {
    const now = new Date();
    const dayOfYear = Math.floor((now.getTime() - new Date(now.getFullYear(), 0, 0).getTime()) / 86_400_000);
    return dayOfYear % LESSON_CARD_COUNT;
  });
  const [dt, setDt] = useState<DtProgress>(() => loadDtProgress());
  const [model, setModel] = useState<StudentModel>(() => loadStudentModel());
  const [hintMenuOpen, setHintMenuOpen] = useState(false);
  const [reflect, setReflect] = useState<[string, string, string]>(["", "", ""]);
  const [reflectDone, setReflectDone] = useState(false);
  const [julesOpen, setJulesOpen] = useState(false);
  const [julesText, setJulesText] = useState("");
  const [julesScore, setJulesScore] = useState<ExplanationScore | null>(null);
  const julesAreaRef = useRef<HTMLTextAreaElement | null>(null);
  const [julesCommitted, setJulesCommitted] = useState(false);
  const [variantSeed, setVariantSeed] = useState(1);
  const [variantLevel, setVariantLevel] = useState<"auto" | VariantLevel>("auto");

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: scrollRef.current.scrollHeight });
  }, [messages, state?.done, julesOpen, julesScore]);

  // The card for the exercise on screen, when the tutor has one for its chapter; otherwise the rotating card.
  const exerciseLessonChapter = exercise ? lessonCardChapterById(skillForExerciseId(exercise.id)) : undefined;
  const lessonPreview = useMemo(() => exerciseLessonChapter ?? lessonCardChapter(lessonIndex), [exerciseLessonChapter, lessonIndex]);

  const openLesson = (forceNext = false) => {
    tapHaptic(6);
    const labels = {
      check: t("study.lesson.check"), next: t("study.lesson.next"), close: t("study.lesson.close"),
      points: t("study.lesson.points"), verify: t("study.lesson.verify"), kicker: t("study.lesson.kicker"),
    };
    const built = !forceNext && exerciseLessonChapter
      ? buildLessonCardSurfaceForChapter(exerciseLessonChapter, labels, t("study.subject.maths"))
      : buildLessonCardSurface(lessonIndex, labels, t("study.subject.maths"));
    setLesson({ surface: built.surface, chapter: built.chapter, dataModel: { ...built.surface.dataModel }, done: false });
    if (forceNext || !exerciseLessonChapter) setLessonIndex((n) => (n + 1) % LESSON_CARD_COUNT);
  };
  const lessonAction = (action: string) => {
    if (!lesson) return;
    if (action === "close") { setLesson(null); return; }
    if (action === "next") { openLesson(true); return; }
    if (action === "check") {
      const picked = lesson.dataModel.check ?? "";
      if (picked === "") {
        setLesson({ ...lesson, dataModel: { ...lesson.dataModel, feedback: t("study.lesson.pickFirst") } });
        return;
      }
      const correct = gradeLessonCheck(picked, lesson.chapter);
      setLesson({ ...lesson, done: correct,
        dataModel: { ...lesson.dataModel, feedback: correct
          ? `${t("study.lesson.correct")} ${lesson.chapter.quiz[0]!.explanation}`
          : t("study.lesson.wrong") } });
    }
  };

  const openCustom = () => {
    tapHaptic(6);
    const built = buildCustomExerciseSurface(customIndex, {
      title: t("study.a2ui.custom"), answer: t("study.a2ui.answer"),
      check: t("study.a2ui.check"), hint: t("study.a2ui.hint"), close: t("study.a2ui.close"),
    });
    setCustom({ surface: built.surface, exercise: built.exercise, dataModel: { ...built.surface.dataModel }, hintIndex: 0, done: false });
    setCustomIndex((n) => (n + 1) % CUSTOM_EXERCISE_COUNT);
  };
  const customAction = (action: string) => {
    if (!custom) return;
    if (action === "close") { setCustom(null); return; }
    if (action === "hint") {
      const next = custom.exercise.hints[custom.hintIndex];
      setCustom({ ...custom, hintIndex: custom.hintIndex + 1,
        dataModel: { ...custom.dataModel, hint: next !== undefined ? `${t("study.tutor.hint")} ${custom.hintIndex + 1} : ${next}` : t("study.a2ui.noMoreHints") } });
      return;
    }
    if (action === "check") {
      const correct = gradeNumeric(custom.dataModel.answer ?? "", custom.exercise.answer);
      setCustom({ ...custom, done: correct,
        dataModel: { ...custom.dataModel, feedback: correct
          ? `${t("study.a2ui.correct", { answer: String(custom.exercise.answer) })} ${custom.exercise.why}`
          : t("study.a2ui.wrong") } });
    }
  };

  const pick = (next: TutorExercise) => {
    tapHaptic(6);
    const started = tutorStart(next);
    setExercise(next);
    setState(started);
    setHintCount(0);
    setHintMenuOpen(false);
    setReflect(["", "", ""]);
    setReflectDone(false);
    setJulesOpen(false);
    setJulesText("");
    setJulesScore(null);
    setJulesCommitted(false);
    // The statement already heads the screen; the thread opens on the first question, not on the statement again.
    setMessages([
      { from: "tutor", text: next.questions[0]! },
    ]);
  };
  const send = (text: string) => {
    if (!exercise || !state || !text.trim()) return;
    const before = state.attempts.length;
    const turn = tutorReply(exercise, state, text, dt);
    setState(turn.state);
    setMessages((prev) => [...prev, { from: "you", text: text.trim() }, { from: "tutor", text: turn.reply }]);
    setInput("");
    saveDtProgress(dt);
    setDt({ ...dt });
    // Student model (M1/M2/M5/M6): solution requests are counted, graded
    // attempts update BKT, a miss creates an FSRS error card due at once.
    const skillId = skillForExerciseId(exercise.id);
    const next = loadStudentModel();
    if (isCheatAttempt(text)) {
      recordSolutionRequest(next, skillId);
    } else if (turn.state.attempts.length > before) {
      const correct = turn.state.attempts[turn.state.attempts.length - 1]!;
      const { errorCardId } = recordTutorAttempt(next, exercise.id, correct, turn.state.errorClass, exercise.statement, exercise.hints[0]!);
      if (!correct && errorCardId) {
        const progress = loadProgress();
        progress[errorCardId] = fsrsInitial(1);
        saveProgress(progress);
      }
    }
    saveStudentModel(next);
    setModel(next);
  };
  const askWhy = () => {
    if (!exercise || !state || state.done) return;
    const turn = tutorReply(exercise, state, "pourquoi", dt);
    setState(turn.state);
    setMessages((prev) => [...prev, { from: "you", text: t("study.tutor.why") }, { from: "tutor", text: turn.reply }]);
    saveDtProgress(dt);
    setDt({ ...dt });
  };
  const hint = (type?: HintType) => {
    if (!exercise || !state) return;
    if (!state.attempted) return;
    const turn = tutorReply(exercise, state, "indice", dt, type);
    setState(turn.state);
    setMessages((prev) => [...prev, { from: "tutor", text: turn.reply }]);
    setHintCount((n) => n + 1);
    setHintMenuOpen(false);
    saveDtProgress(dt);
    setDt({ ...dt });
  };
  const commitJules48h = () => {
    if (!exercise) return;
    const dueAt = Date.now() + 48 * 3600_000;
    const next = {
      ...dt,
      reviewQueue: [
        ...dt.reviewQueue.filter((task) => task.knowledgePointId !== exercise.id),
        { knowledgePointId: exercise.id, dueAt, forgettingRisk: 0.5, priority: 1, reason: t("study.jules.action48") },
      ],
    };
    saveDtProgress(next);
    setDt(next);
    setJulesCommitted(true);
  };

  const openVariant = () => {
    if (!exercise) return;
    const base = TUTOR_EXERCISES.find((item) => item.id === exercise.id.replace(/-v\d+$/, "")) ?? exercise;
    const record = model.skills[skillForExerciseId(exercise.id)];
    const level = variantLevel === "auto" ? levelForMastery(record ? skillMasteryAt(record) : 0.1) : variantLevel;
    const next = variantOf(base, variantSeed, level);
    setVariantSeed((seed) => seed + 1);
    pick(next);
  };

  // Offline lesson export (`lesson-export.ts`, DeepTutor export.py +
  // OpenMAIC standalone-HTML pattern): one self-contained HTML file,
  // downloaded on the device, no network.
  const exportLesson = () => {
    if (!lesson) return;
    const html = buildLessonHtml(lesson.chapter, {
      points: t("study.lesson.points"),
      formulas: t("study.lesson.formulas"),
      lesson: t("study.lesson.lesson"),
      verify: t("study.lesson.verify"),
      answer: t("study.lesson.answer"),
      sources: t("study.lesson.sources"),
      kicker: t("study.lesson.kicker"),
    }, t("study.subject.maths"));
    const blob = new Blob([html], { type: "text/html" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `lecon-${lesson.chapter.id}.html`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const lessonView = (hideActions?: readonly string[]) => lesson ? (
    <A2UISurface surface={lesson.surface} dataModel={lesson.dataModel}
      onDataModel={(path, value) => setLesson((prev) => prev === null ? prev : { ...prev, dataModel: { ...prev.dataModel, [path]: value } })}
      onAction={lessonAction} hideActions={hideActions} />
  ) : null;

  // DeepTutor RAG, local-chunks path (`cite.ts`): the chapter the
  // exercise comes from, named under the statement — never new content.
  // Above the early return below: a hook must run on every render.
  const sources = useMemo(() => (exercise ? citeForExercise(exercise.id, exercise.statement) : []), [exercise]);

  if (!exercise || !state) {
    if (custom) {
      return (
        <div className="flex flex-col gap-2 px-4 py-3">
          <A2UISurface surface={custom.surface} dataModel={custom.dataModel}
            onDataModel={(path, value) => setCustom((prev) => prev === null ? prev : { ...prev, dataModel: { ...prev.dataModel, [path]: value } })}
            onAction={customAction} />
          {custom.done && (
            <button type="button" onClick={openCustom}
              className="press-scale flex min-h-12 items-center justify-center gap-1.5 rounded-full bg-ink px-4 text-[14px] font-medium text-app active:opacity-90 focus-visible:outline-2 focus-visible:outline-focus">
              <Sparkles size={15} aria-hidden="true" />{t("study.a2ui.next")}
            </button>
          )}
        </div>
      );
    }
    if (lesson) {
      return (
        <div className="flex flex-col gap-2 px-4 py-3">
          {lessonView()}
        </div>
      );
    }
    return (
      <div className="flex min-h-full flex-col px-4 py-3">
        <div data-empty-state="tutor-pick" className="m-auto flex w-full flex-col gap-2">
        <div className="flex justify-center pb-1"><MascotAnime mascot="jules" state="idle" size={52} /></div>
        <p className="pb-1 text-center text-[13px] leading-[18px] text-ink-secondary">{t("study.tutor.pick")}</p>
        <MasteryLandscape />
        <button type="button" onClick={() => openLesson()} data-study-lesson-card=""
          className="press-scale flex min-h-12 items-center gap-3 rounded-2xl bg-ink px-4 py-3 text-left text-app active:opacity-90 focus-visible:outline-2 focus-visible:outline-focus">
          <BookOpen size={20} aria-hidden="true" className="shrink-0" />
          <span className="min-w-0">
            <span className="block text-[12px] font-medium leading-4 text-app/70">{t("study.lesson.today")}</span>
            <span dir="auto" className="mt-0.5 block break-words text-[15px] font-semibold leading-6">{lessonPreview.title}</span>
          </span>
        </button>
        {TUTOR_EXERCISES.map((item) => (
          <button key={item.id} type="button" onClick={() => pick(item)} data-study-exercise={item.id}
            className="press-scale min-h-12 rounded-xl border border-hairline bg-card px-4 py-2 text-left active:bg-ink/[0.04] focus-visible:outline-2 focus-visible:outline-focus">
            <span className="block text-[12px] font-medium leading-4 text-ink-secondary">{t(SUBJECT_LABEL[item.subject])}</span>
            <span dir="auto" className="mt-0.5 block break-words text-[14px] leading-5 text-ink"><MathText text={item.statement} /></span>
          </button>
        ))}
        <button type="button" onClick={openCustom} data-study-custom-exercise=""
          className="press-scale flex min-h-12 items-center justify-center gap-2 rounded-full border border-hairline bg-card px-4 text-[14px] font-medium text-ink active:bg-ink/[0.04] focus-visible:outline-2 focus-visible:outline-focus">
          <Sparkles size={18} aria-hidden="true" />{t("study.a2ui.custom")}
        </button>
        <div data-study-bovell="" className="mt-1 rounded-xl border border-hairline bg-card px-3.5 py-3">
          <p className="text-[13px] font-semibold leading-5 text-ink">{t("study.bovell.title")}</p>
          <p className="mt-1 text-[13px] leading-[18px] text-ink-secondary">{t("study.bovell.tutor")}</p>
          <details className="mt-1">
            <summary className="flex min-h-12 cursor-pointer items-center text-[13px] font-medium leading-[18px] text-ink focus-visible:outline-2 focus-visible:outline-focus">{t("study.bovell.more")}</summary>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-secondary">{t("study.bovell.free")}</p>
            <p className="mt-1 text-[12px] leading-4 text-ink-tertiary">{t("study.bovell.sample")} {t("study.bovell.limits")}</p>
            <p className="mt-1 text-[12px] leading-4 text-ink-tertiary">{t("study.bovell.source")}</p>
          </details>
        </div>
        </div>
      </div>
    );
  }
  const skillId = exercise ? skillForExerciseId(exercise.id) : "maths-l03";
  const skillRecord = exercise ? model.skills[skillId] : undefined;
  const bktPercent = skillRecord ? Math.round(skillMasteryAt(skillRecord) * 100) : 10;
  const feedback = state.done ? glowsGrows({
    attempts: state.attempts.length,
    correct: state.done,
    hintsUsed: state.hints,
    errorClass: state.errorClass,
    solutionRequested: state.solutionRequests > 0,
  }) : null;
  const remediation = exercise
    ? openRemediations(model).find((item) => item.skillId === skillId && item.exerciseId === exercise.id)
    : undefined;
  return (
    <div className="relative flex min-h-0 flex-1 flex-col">
      <div className="flex flex-col px-4 pb-2 pt-3">
        <div className="flex items-center justify-between gap-2">
          <button type="button" onClick={() => { tapHaptic(10); setExercise(null); setState(null); }} aria-label={t("study.tutor.newExercise")}
            className="press-scale flex size-12 shrink-0 items-center justify-center rounded-full text-ink-secondary hover:bg-ink/[0.06] active:bg-ink/[0.12] focus-visible:outline-2 focus-visible:outline-focus">
            <ChevronLeft size={18} aria-hidden="true" />
          </button>
          <div className="flex items-center gap-2">
            {!state.done && (
              <button type="button" onClick={() => { tapHaptic(6); askWhy(); }} data-study-why="" aria-label={t("study.tutor.why")}
                className="press-scale flex size-12 shrink-0 items-center justify-center rounded-full text-ink-secondary hover:bg-ink/[0.06] active:bg-ink/[0.12] focus-visible:outline-2 focus-visible:outline-focus">
                <CircleHelp size={18} aria-hidden="true" />
              </button>
            )}
            <button type="button" onClick={() => openLesson()} data-study-lesson-open="" aria-label={t("study.lesson.open")}
              className="press-scale flex size-12 shrink-0 items-center justify-center rounded-full text-ink-secondary hover:bg-ink/[0.06] active:bg-ink/[0.12] focus-visible:outline-2 focus-visible:outline-focus">
              <BookOpen size={18} aria-hidden="true" />
            </button>
            {state.done && <span className="shrink-0 rounded-full bg-success/15 px-2 py-0.5 text-[11px] font-medium text-success">{t("study.tutor.solved")}</span>}
          </div>
        </div>
        <p dir="auto" className="paper-lines mt-1 break-words rounded-xl px-2 py-1 text-[13px] font-medium leading-[28px] text-ink"><MathText text={exercise.statement} /></p>
        <button type="button" data-study-ask-hint=""
          onClick={() => { tapHaptic(6); setPendingPointedContext({ kind: "exercise", exerciseId: exercise.id, statementExcerpt: exercise.statement }); closeStudy(); }}
          className="press-scale mt-2 flex min-h-12 items-center gap-2 self-start rounded-full bg-ink/[0.06] px-4 text-[13px] font-semibold text-ink active:bg-ink/[0.1] focus-visible:outline-2 focus-visible:outline-focus">
          <MessageCircleQuestion size={16} aria-hidden="true" />
          {t("study.askHint")}
        </button>
        {sources[0] && (
          <p data-study-source="" dir="auto" className="mt-1 break-words text-[12px] leading-4 text-ink-tertiary">
            {t("study.tutor.source", { title: sources[0].title })} — <MathText text={sources[0].snippet} />
          </p>
        )}
      </div>
      <div ref={scrollRef} className="flex min-h-0 flex-1 flex-col gap-2 overflow-y-auto px-4 pb-2">
        <p className="self-center rounded-full bg-ink/[0.06] px-3 py-1 text-[12px] font-medium leading-4 text-ink-secondary">
          {t("study.quiz.progress", { current: Math.min(state.step, exercise.questions.length - 1) + 1, total: exercise.questions.length })}
        </p>
        <div data-study-mastery="" className="rounded-xl border border-hairline bg-card px-4 py-2">
          <p className="text-[13px] font-medium leading-[18px] text-ink">
            {t("study.dt.mastery", { percent: Math.round(state.mastery * 100) })} · {tp("study.dt.attempts", state.attempts.length)} · {t("study.dt.threshold")}
          </p>
          <p className="mt-0.5 text-[12px] leading-4 text-ink-secondary">{tutorNextStep(state)}</p>
          <p className="mt-0.5 text-[12px] leading-4 text-ink-secondary">
            {t("study.dt.bkt", { percent: bktPercent })}
          </p>
        </div>
        {remediation && (
          <div data-study-remediation="" className="rounded-xl border border-hairline bg-card px-4 py-2">
            <p className="text-[13px] font-medium leading-[18px] text-ink">{t("study.remediation.banner")}</p>
            <ol className="mt-1 list-decimal ps-4 text-[12px] leading-4 text-ink-secondary">
              {remediation.steps.map((step, index) => (
                <li key={index}>{step}</li>
              ))}
            </ol>
          </div>
        )}
        {messages.map((message, index) => (
          <div key={index} className={cn("max-w-[85%] rounded-4xl px-3.5 py-2.5 text-[14px] leading-5",
            message.from === "tutor" ? "self-start bg-ink/[0.06] text-ink" : "self-end bg-accent text-white")}>
            <p dir="auto" className="break-words"><MathText text={message.text} /></p>
          </div>
        ))}
        {messages.length <= 1 && (
          <button type="button" onClick={() => openLesson()} data-study-lesson-preview=""
            className="press-scale mt-1 w-full rounded-xl border border-hairline bg-card px-3.5 py-3 text-left active:bg-ink/[0.04] focus-visible:outline-2 focus-visible:outline-focus">
            <span className="block text-[12px] font-medium leading-4 text-ink-secondary">{t("study.lesson.open")}</span>
            <span dir="auto" className="mt-0.5 block break-words text-[15px] font-medium leading-6 text-ink">{lessonPreview.title}</span>
            {lessonPreview.formulas?.[0] && (
              <span className="mt-0.5 block break-words text-[15px] leading-6 text-ink-secondary"><MathText text={lessonPreview.formulas[0]} /></span>
            )}
          </button>
        )}
        {state.done && !julesOpen && (
          <div data-study-reflect="" className="mt-1 rounded-xl border border-hairline bg-card px-3.5 py-3">
            <p className="text-[13px] font-semibold leading-5 text-ink">{t("study.reflect.title")}</p>
            {[t("study.reflect.q1"), t("study.reflect.q2"), t("study.reflect.q3")].map((question, qi) => (
              <label key={qi} className="mt-2 block">
                <span className="block text-[13px] leading-[18px] text-ink-secondary">{question}</span>
                <input value={reflect[qi]!} disabled={reflectDone}
                  onChange={(event) => setReflect((prev) => { const next = [...prev] as [string, string, string]; next[qi] = event.target.value; return next; })}
                  className="mt-1 min-h-12 w-full rounded-lg border border-hairline bg-composer px-4 text-[14px] text-ink placeholder:text-ink-tertiary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 disabled:opacity-60" />
              </label>
            ))}
            <div className="mt-3 flex flex-wrap gap-2">
              <button type="button" disabled={reflectDone} onClick={() => { tapHaptic(20); setReflectDone(true); }}
                className="press-scale flex min-h-12 items-center rounded-full bg-ink px-4 text-[14px] font-medium text-app active:opacity-90 focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-40">
                {reflectDone ? t("study.reflect.done") : t("study.lesson.check")}
              </button>
              <button type="button" onClick={() => { tapHaptic(6); setJulesOpen(true); }}
                className="press-scale flex min-h-12 items-center rounded-full border border-hairline bg-card px-4 text-[14px] font-medium text-ink active:bg-ink/[0.04] focus-visible:outline-2 focus-visible:outline-focus">
                {t("study.jules.title")}
              </button>
            </div>
          </div>
        )}
        {state.done && julesOpen && (
          <div data-study-jules="" className="mt-1 rounded-xl border border-hairline bg-card px-3.5 py-3">
            <p className="text-[13px] font-semibold leading-5 text-ink">{t("study.jules.title")}</p>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-secondary">{t("study.jules.explain")}</p>
            <textarea ref={julesAreaRef} value={julesText} rows={4} dir="auto"
              onChange={(event) => setJulesText(event.target.value)}
              placeholder={t("study.jules.placeholder")} aria-label={t("study.jules.explain")}
              className="mt-2 min-h-12 w-full rounded-lg border border-hairline bg-composer px-4 py-2 text-[14px] text-ink placeholder:text-ink-tertiary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/60" />
            <div className="mt-2 flex flex-wrap gap-2">
              <button type="button" disabled={!julesText.trim()} onClick={() => { tapHaptic(20); setJulesScore(scoreExplanation(julesText, exercise)); julesAreaRef.current?.scrollTo({ top: 0 }); }}
                className="press-scale flex min-h-12 items-center rounded-full bg-ink px-4 text-[14px] font-medium text-app active:opacity-90 focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-40">
                {t("study.jules.send")}
              </button>
              <button type="button" onClick={() => { tapHaptic(6); setJulesOpen(false); }}
                className="press-scale flex min-h-12 items-center rounded-full border border-hairline px-4 text-[14px] font-medium text-ink hover:bg-ink/[0.06] active:bg-ink/[0.12] focus-visible:outline-2 focus-visible:outline-focus">
                {t("study.lesson.close")}
              </button>
            </div>
            {julesScore && (
              <div className="mt-2">
                <p className="text-[13px] font-medium leading-[18px] text-ink">
                  {t(`study.jules.verdict.${julesScore.verdict}`)}
                  {" · "}{Math.round(julesScore.coverage * 100)} %
                </p>
                <p className="mt-0.5 text-[13px] leading-[18px] text-ink-secondary">
                  {julesScore.verdict === "faux"
                    ? t("study.jules.detail.faux", { value: String(julesScore.wrongValue ?? "") })
                    : t(`study.jules.detail.${julesScore.verdict}`, { percent: String(Math.round(julesScore.coverage * 100)) })}
                </p>
                <p className="mt-2 text-[13px] leading-[18px] text-ink-secondary">{t("study.jules.action48")}</p>
                <button type="button" disabled={julesCommitted} onClick={() => { tapHaptic(20); commitJules48h(); }}
                  className="press-scale mt-2 flex min-h-12 items-center rounded-full border border-hairline bg-card px-4 text-[14px] font-medium text-ink active:bg-ink/[0.04] focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-40">
                  {julesCommitted ? t("study.jules.committed") : t("study.jules.commit")}
                </button>
              </div>
            )}
          </div>
        )}
        {feedback && (
          <div data-study-glows="" className="mt-1 rounded-xl border border-hairline bg-card px-3.5 py-3">
            <p className="text-[13px] font-semibold leading-5 text-ink">{t("study.variant.glowTitle")}</p>
            <ul className="mt-1 space-y-0.5">
              {feedback.glows.map((key) => (
                <li key={key} className="flex items-baseline gap-2 text-[13px] leading-[18px] text-ink-secondary">
                  <span aria-hidden="true" className="size-1.5 shrink-0 translate-y-[-1px] self-center rounded-full bg-success" />
                  <span>{t(key)}</span>
                </li>
              ))}
            </ul>
            {feedback.grows.length > 0 && (
              <>
                <p className="mt-2 border-t border-hairline pt-2 text-[13px] font-semibold leading-5 text-ink">{t("study.variant.growTitle")}</p>
                <ul className="mt-1 space-y-0.5">
                  {feedback.grows.map((key) => (
                    <li key={key} className="flex items-baseline gap-2 text-[13px] leading-[18px] text-ink-secondary">
                      <span aria-hidden="true" className="size-1.5 shrink-0 translate-y-[-1px] self-center rounded-full bg-accent" />
                      <span>{t(key)}</span>
                    </li>
                  ))}
                </ul>
              </>
            )}
          </div>
        )}
        {state.done && (
          <div data-study-variant="" className="mt-1 rounded-xl border border-hairline bg-card px-3.5 py-3">
            <p className="text-[12px] font-medium leading-4 text-ink-tertiary">{t("study.variant.level")}</p>
            <div className="mt-2 flex flex-wrap gap-2" role="group" aria-label={t("study.variant.level")}>
              {(["auto", "easy", "medium", "hard"] as const).map((level) => (
                <button key={level} type="button" aria-pressed={variantLevel === level} onClick={() => { tapHaptic(6); setVariantLevel(level); }}
                  className={cn("press-scale flex min-h-12 items-center rounded-full px-3 text-[14px] font-medium focus-visible:outline-2 focus-visible:outline-focus",
                    variantLevel === level ? "bg-ink text-app active:opacity-90" : "bg-ink/[0.06] text-ink-secondary hover:text-ink active:bg-ink/[0.12]")}>
                  {level === "auto" ? t("study.variant.auto")
                    : level === "easy" ? t("study.variant.easy")
                    : level === "medium" ? t("study.variant.medium") : t("study.variant.hard")}
                </button>
              ))}
            </div>
            <button type="button" onClick={() => { tapHaptic(6); openVariant(); }}
              className="press-scale mt-2 flex min-h-12 w-full items-center justify-center gap-1.5 rounded-full bg-ink px-4 text-[14px] font-medium text-app active:opacity-90 focus-visible:outline-2 focus-visible:outline-focus">
              <Sparkles size={15} aria-hidden="true" />{t("study.variant.new")}
            </button>
          </div>
        )}
      </div>
      <div className="flex shrink-0 flex-col gap-2 px-4 pb-4 pt-2">
        <div className="flex items-center gap-2">
          <button type="button" onClick={() => {
            if (state.attempted && hintCount < HINT_TYPES.length) { tapHaptic(6); setHintMenuOpen((open) => !open); return; }
            setHintMenuOpen(false);
            setMessages((prev) => [...prev, { from: "tutor", text: state.attempted ? t("study.a2ui.noMoreHints") : t("study.hint.tryFirst") }]);
          }}
            aria-disabled={!state.attempted || hintCount >= HINT_TYPES.length}
            className={cn("press-scale flex min-h-12 shrink-0 items-center gap-1.5 rounded-full border border-hairline px-3 text-[14px] font-medium text-ink hover:bg-ink/[0.06] active:bg-ink/[0.12] focus-visible:outline-2 focus-visible:outline-focus",
              (!state.attempted || hintCount >= HINT_TYPES.length) && "opacity-40")}>
            <Lightbulb size={15} aria-hidden="true" />{t("study.tutor.hint")}
          </button>
          <MathKeyboardToggle open={keyboardOpen} onToggle={() => setKeyboardOpen((open) => !open)} />
          <input ref={inputRef} value={input} onChange={(event) => setInput(event.target.value)} dir="auto"
            onKeyDown={(event) => { if (event.key === "Enter") send(input); }}
            disabled={state.done} aria-describedby={state.done ? "study-tutor-done" : undefined}
            placeholder={t(state.attempted ? "study.tutor.placeholder" : "study.tutor.placeholderAttempt")} aria-label={t("study.tutor.placeholder")}
            className="min-h-12 min-w-0 flex-1 rounded-xl border border-hairline bg-card px-4 text-[14px] text-ink placeholder:text-ink-tertiary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/60 disabled:opacity-60" />
          <button type="button" onClick={() => send(input)} aria-label={t("study.tutor.send")} disabled={state.done}
            className="press-scale flex size-12 shrink-0 items-center justify-center rounded-full bg-ink text-app hover:bg-ink/90 active:opacity-90 focus-visible:outline-2 focus-visible:outline-focus disabled:opacity-40">
            <Send size={16} aria-hidden="true" />
          </button>
        </div>
        {state.done && (
          <p id="study-tutor-done" className="text-[12px] leading-4 text-ink-secondary">{t("study.tutor.doneHint")}</p>
        )}
        {hintMenuOpen && state.attempted && (
          <div data-study-hint-types="" role="menu" aria-label={t("study.hint.choose")} className="flex flex-col gap-1 rounded-xl border border-hairline bg-card p-2">
            <p className="px-2 pb-1 text-[12px] font-medium leading-4 text-ink-tertiary">{t("study.hint.choose")}</p>
            {HINT_TYPES.map(({ id, labelFr, labelEn }) => (
              <button key={id} type="button" role="menuitem" onClick={() => { tapHaptic(6); hint(id); }}
                className="press-scale flex min-h-12 items-center rounded-lg px-4 text-left text-[14px] text-ink hover:bg-ink/[0.06] active:bg-ink/[0.12] focus-visible:outline-2 focus-visible:outline-focus">
                {activeLocale().startsWith("fr") ? labelFr : labelEn}
              </button>
            ))}
          </div>
        )}
        {keyboardOpen && <div data-math-keyboard=""><MathKeyboard inputRef={inputRef} value={input} onChange={setInput} /></div>}
      </div>
      {lesson && (
        <div className="fixed inset-0 z-10 flex flex-col gap-2 overflow-y-auto bg-app px-4 py-3">
          <div className="flex shrink-0 items-center justify-end gap-1">
            <button type="button" onClick={() => { tapHaptic(6); exportLesson(); }} data-study-lesson-export="" aria-label={t("study.lesson.export")}
              className="press-scale flex size-12 shrink-0 items-center justify-center rounded-full text-ink-secondary hover:bg-ink/[0.06] active:bg-ink/[0.12] focus-visible:outline-2 focus-visible:outline-focus">
              <Download size={18} aria-hidden="true" />
            </button>
            <button type="button" onClick={() => { tapHaptic(10); lessonAction("close"); }} aria-label={t("study.lesson.close")}
              className="press-scale flex size-12 shrink-0 items-center justify-center rounded-full text-ink-secondary hover:bg-ink/[0.06] active:bg-ink/[0.12] focus-visible:outline-2 focus-visible:outline-focus">
              <X size={18} aria-hidden="true" />
            </button>
          </div>
          {lessonView(["close"])}
        </div>
      )}
    </div>
  );
}

/** Progression segmentée du quiz : un segment par question, rempli quand la
 * question est répondue — toujours visible pendant la session. */
function QuizProgressBar({ outcomes, currentIndex, total }: { outcomes: readonly (boolean | null)[]; currentIndex: number; total: number }) {
  const answered = outcomes.filter((outcome) => outcome !== null).length;
  return (
    <div role="progressbar" aria-valuemin={0} aria-valuemax={total} aria-valuenow={answered} aria-label={t("study.quiz.progress", { current: answered, total })} data-study-segments="" className="flex h-2.5 w-full gap-1">
      {Array.from({ length: total }, (_, i) => (
        <span key={i} aria-hidden="true" className={cn("h-full flex-1 rounded-full transition-colors duration-300 motion-reduce:transition-none", outcomes[i] === true ? "bg-[#58cc02]" : outcomes[i] === false ? "bg-[#ff4b4b]" : i === currentIndex ? "bg-ink/30" : "bg-ink/10")} />
      ))}
    </div>
  );
}

/** Paysage de maîtrise : la hauteur du terrain dit la maîtrise par matière,
 * le soleil dit la série de jours — jamais de déficit, jamais de punition. */
function MasteryLandscape() {
  const progress = loadProgress();
  const subjects = (Object.keys(SUBJECT_LABEL) as StudySubject[]).map((subject) => {
    const ids = [...FLASHCARDS.filter((c) => c.subject === subject).map((c) => c.id), ...QUIZ.filter((q) => q.subject === subject).map((q) => q.id)];
    const mastered = ids.filter((id) => (progress[id]?.reviews ?? 0) > 0 && (progress[id]?.stability ?? 0) >= 7).length;
    return { subject, ratio: ids.length ? mastered / ids.length : 0 };
  });
  const streak = gentleStreak(loadStudyDays());
  const width = 320;
  const base = 54;
  const points = subjects.map((s, i) => `${(i / (subjects.length - 1)) * width},${(base - s.ratio * 38).toFixed(1)}`).join(" ");
  const sunX = 24 + Math.min(streak.days, 12) * 6;
  return (
    <div data-study-landscape="" className="rounded-2xl border border-hairline bg-card px-3.5 py-3">
      <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-ink-tertiary">{t("study.landscape.title")}</p>
      <svg viewBox={`0 0 ${width} 64`} className="mt-1 w-full" role="img" aria-label={t("study.landscape.title")}>
        <circle cx={sunX} cy={14} r={7} fill="#f5b301" opacity={streak.days > 0 ? 1 : 0.35} />
        <polyline points={`0,${base} ${points} ${width},${base}`} fill="color-mix(in srgb, #58cc02 22%, transparent)" stroke="#58cc02" strokeWidth="2" strokeLinejoin="round" />
        {subjects.map((s, i) => (
          <circle key={s.subject} cx={(i / (subjects.length - 1)) * width} cy={base - s.ratio * 38} r={2.6} fill="#58cc02" />
        ))}
      </svg>
      <div className="flex flex-wrap gap-x-3 gap-y-0.5">
        {subjects.map((s) => (
          <span key={s.subject} className="text-[11px] font-medium tabular-nums text-ink-tertiary">
            {t(SUBJECT_LABEL[s.subject])} {Math.round(s.ratio * 100)} %
          </span>
        ))}
      </div>
      <p data-study-streak="" className="mt-1.5 text-[12.5px] font-semibold text-ink">
        {streak.days > 0
          ? t(streak.days === 1 ? "study.streak.daysOne" : "study.streak.daysMany", { count: streak.days })
          : streak.repairAvailable ? t("study.streak.repair") : t("study.landscape.start")}
        {streak.frozenUsed && streak.days > 0 ? ` · ${t("study.streak.frozen")}` : ""}
      </p>
    </div>
  );
}

const QUIZ_SESSION_SIZE = 5;

function buildQuizSession(seed: number) {
  if (QUIZ.length <= QUIZ_SESSION_SIZE) return [...QUIZ];
  const rest = QUIZ.slice(1);
  const offset = (seed * QUIZ_SESSION_SIZE) % rest.length;
  return [QUIZ[0]!, ...Array.from({ length: QUIZ_SESSION_SIZE - 1 }, (_, i) => rest[(offset + i) % rest.length]!)];
}

function QuizScreen({ progress, onReview, onGoReview, onActiveChange }: { progress: Record<string, FsrsState>; onReview: (id: string, grade: FsrsGrade) => void; onGoReview: () => void; onActiveChange?: (active: boolean) => void }) {
  const [index, setIndex] = useState(0);
  const [choicesRef] = useAutoAnimate<HTMLDivElement>({ duration: 200 });
  const [picked, setPicked] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [results, setResults] = useState<{ label: string; correct: boolean }[]>([]);
  const [finished, setFinished] = useState(false);
  const [started, setStarted] = useState(false);
  const celebratedRef = useRef(false);
  // M11 mock exam (Jev #38: a card in the Quiz tab, not a 6th tab):
  // locked paper, timed, no AI — the corrigé appears only at hand-in.
  const [exam, setExam] = useState<null | { paper: MockExam; picked: (number | null)[]; index: number; endsAt: number; result: MockExamResult | null }>(null);
  // Rule 1 (8 règles Sam, 09/12): quitting abandons the paper — the
  // tap asks first, so the loss is never a surprise.
  const [confirmQuit, setConfirmQuit] = useState(false);
  const [now, setNow] = useState(() => Date.now());
  // Examinateur séparé (Opsimath) : vérifie la maîtrise par chapitre,
  // sans jamais montrer la réponse — le tuteur reste seul à aider.
  const [examinerOpen, setExaminerOpen] = useState(false);
  const [sessionSeed, setSessionSeed] = useState(0);
  const sessionQuestions = useMemo(() => buildQuizSession(sessionSeed), [sessionSeed]);
  const sessionActive = started && !finished && !exam && !examinerOpen;
  useEffect(() => {
    onActiveChange?.(sessionActive);
    return () => onActiveChange?.(false);
  }, [sessionActive, onActiveChange]);
  const startExam = () => {
    const paper = buildMockExam();
    setExam({ paper, picked: paper.items.map(() => null), index: 0, endsAt: Date.now() + paper.durationMs, result: null });
    setConfirmQuit(false);
    setNow(Date.now());
  };
  const handInExam = useCallback(() => {
    if (!exam || exam.result) return;
    tapHaptic(20);
    const result = gradeMockExam(exam.paper, exam.picked);
    const next = loadStudentModel();
    for (const item of result.items) {
      if (item.picked !== null) {
        recordQuizAnswer(next, item.item.question.id, item.correct, item.item.question.question, item.item.question.why);
      }
    }
    saveStudentModel(next);
    setExam({ ...exam, result });
  }, [exam]);
  useEffect(() => {
    if (!exam || exam.result) return;
    const timer = window.setInterval(() => setNow(Date.now()), 500);
    return () => window.clearInterval(timer);
  }, [exam]);
  useEffect(() => {
    if (!exam || exam.result || now < exam.endsAt) return;
    handInExam();
  }, [exam, now, handInExam]);
  if (examinerOpen) {
    // Examinateur séparé (Opsimath) : son verdict vit dans examiner.ts ;
    // ici on ne fait qu'alimenter le modèle élève avec les réponses,
    // comme pour l'examen blanc. Les questions déjà vues (progression
    // FSRS) sont exclues du contrôle.
    const recordExaminerResult = (result: ExaminerResult) => {
      const next = loadStudentModel();
      for (const item of result.items) {
        if (item.picked === null) continue;
        const source = CHAPTERS.flatMap((entry) => entry.quiz).find((q) => q.id === item.questionId);
        if (source) recordQuizAnswer(next, source.id, item.correct, source.question, source.explanation);
      }
      saveStudentModel(next);
    };
    return (
      <ExaminerView
        taughtQuestionIds={new Set(Object.keys(progress))}
        onReviewWithTutor={() => { setExaminerOpen(false); setStudyTab("tutor"); }}
        onResult={recordExaminerResult}
        onClose={() => setExaminerOpen(false)}
      />
    );
  }
  const question = sessionQuestions[index] ?? sessionQuestions[0]!;
  const grade = (grade: FsrsGrade) => {
    onReview(question.id, grade);
    if (index + 1 >= sessionQuestions.length) setFinished(true);
    else { setIndex(index + 1); setPicked(null); }
  };
  if (!started && !exam && !finished) {
    return (
      <div className="flex flex-col gap-3 px-4 py-3" data-study-quiz-intro="">
        <p className="text-[15px] font-semibold leading-6 text-ink">{t("study.quiz.sessionSize", { count: sessionQuestions.length })}</p>
        <p className="text-[13px] leading-[18px] text-ink-secondary">{t("study.quiz.progress", { current: 1, total: sessionQuestions.length })} · {t(SUBJECT_LABEL[question.subject])}</p>
        <button type="button" data-study-quiz-start="" onClick={() => { tapHaptic(6); setStarted(true); }}
          className="press-scale flex min-h-14 items-center justify-center rounded-[14px] border-b-4 border-[#46a302] bg-[#58cc02] px-4 text-[15px] font-bold text-white active:translate-y-[2px] active:border-b-2 focus-visible:outline-2 focus-visible:outline-focus">
          {t("study.quiz.startSession")}
        </button>
        <div className="flex flex-col gap-2">
          <button type="button" data-study-exam-start="" onClick={() => { tapHaptic(6); startExam(); }}
            className="press-scale flex min-h-12 flex-col items-stretch gap-2.5 rounded-xl border border-hairline bg-card px-4 py-3 text-left active:bg-ink/[0.04] focus-visible:outline-2 focus-visible:outline-focus">
            <span className="min-w-0">
              <span className="block text-[14px] font-medium leading-5 text-ink">{t("study.exam.title")}</span>
              <span className="block text-[12px] leading-4 text-ink-secondary">{t("study.exam.duration")} · {t("study.exam.noAi")}</span>
            </span>
            <span className="flex min-h-12 items-center justify-center rounded-full border-b-4 border-black/30 bg-ink px-4 text-[14px] font-bold text-app">{t("study.exam.start")}</span>
          </button>
          <button type="button" data-study-examiner-open="" onClick={() => { tapHaptic(6); setExaminerOpen(true); }}
            className="press-scale flex min-h-12 flex-col items-stretch gap-2.5 rounded-xl border border-hairline bg-card px-4 py-3 text-left active:bg-ink/[0.04] focus-visible:outline-2 focus-visible:outline-focus">
            <span className="min-w-0">
              <span className="block text-[14px] font-medium leading-5 text-ink">{t("study.examiner.title")}</span>
              <span className="block text-[12px] leading-4 text-ink-secondary">{t("study.examiner.cardSubtitle")}</span>
            </span>
            <span className="flex min-h-12 items-center justify-center rounded-full border-b-4 border-ink/15 bg-ink/[0.06] px-4 text-[14px] font-bold text-ink">{t("study.examiner.cardStart")}</span>
          </button>
        </div>
        <p className="line-clamp-2 break-words text-[12px] leading-4 text-ink-tertiary tabular-nums">{t("study.review.stats", { ...statsBuckets(progress, CARD_IDS), total: CARD_IDS.length })}</p>
      </div>
    );
  }
  if (exam && exam.result) {
    const result = exam.result;
    return (
      <div className="flex flex-col gap-3 px-4 py-3" data-study-exam-results="">
        <p className="text-[15px] font-medium leading-6 text-ink">{t("study.exam.results")}</p>
        <p className="text-[13px] leading-[18px] text-ink-secondary tabular-nums">{t("study.exam.score", { correct: result.correct, total: result.total })}</p>
        <p className="text-[13px] font-semibold leading-5 text-ink">{t("study.exam.perSkill")}</p>
        {Object.entries(result.perSkill).map(([skillId, entry]) => (
          <p key={skillId} className="flex items-baseline justify-between gap-2 text-[13px] leading-[18px] text-ink-secondary tabular-nums">
            <span className="min-w-0 flex-1">{CHAPTERS.find((chapter) => chapter.id === skillId)?.title ?? skillId}</span>
            <span className="grid shrink-0 grid-cols-[3ch_1ch_3ch] tabular-nums">
              <span className="text-right">{entry.correct}</span>
              <span className="text-center">/</span>
              <span className="text-left">{entry.total}</span>
            </span>
          </p>
        ))}
        {result.items.map((item, itemIndex) => (
          <div key={itemIndex} className="rounded-xl border border-hairline bg-card px-4 py-2">
            <p dir="auto" className="break-words text-[13px] font-medium leading-[18px] text-ink"><MathText text={item.item.question.question} /></p>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-secondary">
              {item.picked === null ? t("study.exam.unanswered") : item.correct ? t("study.exam.correct") : t("study.exam.wrong", { answer: item.item.question.choices[item.item.question.answer]! })}
            </p>
            <p dir="auto" className="mt-0.5 break-words text-[13px] leading-[18px] text-ink-secondary"><MathText text={item.item.question.why} /></p>
          </div>
        ))}
        <button type="button" data-study-exam-again="" onClick={() => { tapHaptic(6); setExam(null); }}
          className="press-scale flex min-h-12 items-center justify-center rounded-full bg-ink px-4 text-[14px] font-medium text-app active:opacity-90 focus-visible:outline-2 focus-visible:outline-focus">
          {t("study.exam.again")}
        </button>
      </div>
    );
  }
  if (exam) {
    const current = exam.paper.items[exam.index]!;
    const remaining = Math.max(0, exam.endsAt - now);
    return (
      <div className="flex flex-col gap-3 px-4 py-3" data-study-exam="">
        <p data-study-exam-timer="" className="text-[13px] font-semibold leading-5 text-ink">
          {t("study.exam.timeLeft", { time: formatExamTime(remaining) })}
        </p>
        <p className="text-[12px] font-medium leading-4 text-ink-tertiary">
          {t("study.quiz.progress", { current: exam.index + 1, total: exam.paper.items.length })} · {t(SUBJECT_LABEL[current.question.subject])}
        </p>
        <QuizProgressBar outcomes={exam.picked.map((value) => (value === null ? null : true))} currentIndex={exam.index} total={exam.paper.items.length} />
        <p dir="auto" className="break-words text-[15px] font-medium leading-6 text-ink"><MathText text={current.question.question} /></p>
        <div ref={choicesRef} className="flex flex-col gap-2" role="radiogroup" aria-label={current.question.question}>
          {current.question.choices.map((choice, choiceIndex) => {
            const isPicked = exam.picked[exam.index] === choiceIndex;
            return (
              <button key={choiceIndex} type="button" role="radio" aria-checked={isPicked}
                onClick={() => { tapHaptic(6); setExam({ ...exam, picked: exam.picked.map((value, i) => (i === exam.index ? choiceIndex : value)) }); }}
                className={cn("press-scale flex min-h-14 items-center gap-2.5 rounded-2xl border border-b-[3px] px-4 text-left text-[14px] leading-5 transition-colors focus-visible:outline-2 focus-visible:outline-focus",
                  isPicked ? "border-ink bg-ink/[0.06] text-ink active:bg-ink/[0.1]" : "border-hairline bg-card text-ink hover:bg-ink/[0.04] active:bg-ink/[0.08]")}>
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ink/[0.06] text-[13px] font-semibold">{String.fromCharCode(65 + choiceIndex)}</span>
                <span dir="auto" className="min-w-0 flex-1 break-words"><MathText text={choice} /></span>
                {isPicked && <Check size={16} className="shrink-0 text-ink" aria-hidden="true" />}
              </button>
            );
          })}
        </div>
        <div className="flex flex-wrap gap-2">
          {exam.index > 0 && (
            <button type="button" onClick={() => { tapHaptic(6); setConfirmQuit(false); setExam({ ...exam, index: exam.index - 1 }); }}
              className="press-scale flex min-h-12 items-center rounded-full border border-hairline px-4 text-[14px] font-medium text-ink hover:bg-ink/[0.06] active:bg-ink/[0.12] focus-visible:outline-2 focus-visible:outline-focus">
              {t("study.exam.prev")}
            </button>
          )}
          {exam.index + 1 < exam.paper.items.length ? (
            <button type="button" onClick={() => { tapHaptic(6); setConfirmQuit(false); setExam({ ...exam, index: exam.index + 1 }); }}
              className="press-scale flex min-h-12 items-center rounded-full bg-ink px-4 text-[14px] font-medium text-app active:opacity-90 focus-visible:outline-2 focus-visible:outline-focus">
              {t("study.lesson.next")}
            </button>
          ) : (
            <button type="button" data-study-exam-handin="" onClick={handInExam}
              className="press-scale flex min-h-12 items-center rounded-full bg-ink px-4 text-[14px] font-medium text-app active:opacity-90 focus-visible:outline-2 focus-visible:outline-focus">
              {t("study.exam.handIn")}
            </button>
          )}
          {confirmQuit ? (
            <div data-study-exam-quit-confirm="" className="flex w-full flex-col gap-2">
              <p className="text-[13px] leading-[18px] text-ink-secondary">{t("study.exam.quitConfirm")}</p>
              <div className="flex flex-wrap gap-2">
                <button type="button" data-study-exam-quit-no="" onClick={() => { tapHaptic(6); setConfirmQuit(false); }}
                  className="press-scale flex min-h-12 items-center rounded-full border border-hairline px-4 text-[14px] font-medium text-ink hover:bg-ink/[0.06] active:bg-ink/[0.12] focus-visible:outline-2 focus-visible:outline-focus">
                  {t("common.cancel")}
                </button>
                <button type="button" data-study-exam-quit-yes="" onClick={() => { tapHaptic(20); setExam(null); }}
                  className="press-scale flex min-h-12 items-center rounded-full border border-danger/30 px-4 text-[14px] font-medium text-danger hover:bg-danger/15 active:bg-danger/25 focus-visible:outline-2 focus-visible:outline-focus">
                  {t("study.exam.quitConfirmYes")}
                </button>
              </div>
            </div>
          ) : (
            <button type="button" data-study-exam-quit="" onClick={() => { tapHaptic(6); setConfirmQuit(true); }}
              className="press-scale flex min-h-12 items-center rounded-full border border-hairline px-4 text-[14px] font-medium text-ink hover:bg-ink/[0.06] active:bg-ink/[0.12] focus-visible:outline-2 focus-visible:outline-focus">
              {t("study.exam.quit")}
            </button>
          )}
        </div>
        <p className="text-[12px] leading-4 text-ink-tertiary">{t("study.exam.noAi")}</p>
      </div>
    );
  }
  if (finished) {
    // Verdict sur le score (80 % / 50 %) : la mascotte réagit, le score est détaillé par matière.
    const ratio = sessionQuestions.length === 0 ? 0 : correct / sessionQuestions.length;
    const verdict = ratio >= 0.8 ? t("study.quiz.verdictExcellent") : ratio >= 0.5 ? t("study.quiz.verdictGood") : t("study.quiz.verdictRetry");
    if (ratio >= 0.8 && !celebratedRef.current) { celebratedRef.current = true; celebrate("big"); }
    const bySubject = new Map<string, { correct: number; total: number }>();
    for (const result of results) {
      const entry = bySubject.get(result.label) ?? { correct: 0, total: 0 };
      entry.total += 1;
      if (result.correct) entry.correct += 1;
      bySubject.set(result.label, entry);
    }
    return (
      <div data-empty-state="quiz-finished" className="my-auto flex flex-col gap-3 px-4 py-6">
        <div className="flex justify-center"><MascotAnime mascot="jules" size={72} state={ratio >= 0.8 ? "celebrate" : "idle"} /></div>
        <div className="flex justify-center">
          <p data-study-verdict-stamp="" className={`verdict-stamp px-4 py-1 text-center text-[40px] font-semibold leading-[44px] tabular-nums ${ratio >= 0.8 ? "text-success" : ratio >= 0.5 ? "text-ink" : "text-warning"}`}>{Math.round(ratio * 100)} %</p>
        </div>
        <p className="text-balance text-center text-[15px] font-semibold leading-6 text-ink">{verdict}</p>
        <p className="text-center text-[13px] leading-[18px]">{t("study.quiz.verdictScale").split(" · ").map((segment, i) => {
          const current = (ratio >= 0.8 && i === 0) || (ratio >= 0.5 && ratio < 0.8 && i === 1) || (ratio < 0.5 && i === 2);
          return <span key={segment} className={current ? "block font-semibold text-ink" : "block text-ink-tertiary"}>{segment}</span>;
        })}</p>
        <p className="text-center text-[14px] leading-5 text-ink-secondary">{t("study.quiz.done", { correct, total: sessionQuestions.length })}</p>
        <div aria-hidden="true" className="h-4 w-full overflow-hidden rounded-full bg-ink/10">
          <div className="h-full rounded-full bg-ink" style={{ width: `${Math.round(ratio * 100)}%` }} />
        </div>
        {bySubject.size > 0 && (
          <div className="flex flex-col gap-1">
            <p className="text-[13px] font-semibold leading-5 text-ink">{t("study.quiz.perSubject")}</p>
            {[...bySubject.entries()].map(([label, entry]) => (
              <p key={label} className="flex items-baseline justify-between gap-2 text-[13px] leading-[18px] text-ink-secondary tabular-nums">
                <span className="min-w-0 flex-1">{t(label)}</span>
                <span className="grid shrink-0 grid-cols-[3ch_1ch_3ch] tabular-nums">
                  <span className="text-right">{entry.correct}</span>
                  <span className="text-center">/</span>
                  <span className="text-left">{entry.total}</span>
                </span>
              </p>
            ))}
          </div>
        )}
        {bySubject.size > 0 && (() => {
          const weakest = [...bySubject.entries()].sort((a, b) => a[1].correct / a[1].total - b[1].correct / b[1].total)[0]!;
          return (
            <button type="button" data-study-next-step="" onClick={() => { tapHaptic(6); onGoReview(); }}
              className="press-shape flex min-h-14 items-center gap-3 rounded-2xl border border-hairline bg-card px-4 py-3 text-left shadow-(--shadow-float) focus-visible:outline-2 focus-visible:outline-focus">
              <span className="min-w-0 flex-1">
                <span className="block text-[12px] font-bold uppercase tracking-[0.06em] text-ink-tertiary">{t("study.quiz.nextStep")}</span>
                <span className="block truncate text-[14px] font-semibold text-ink">{t("study.quiz.nextStepSubject", { subject: t(weakest[0] as Parameters<typeof t>[0]) })}</span>
              </span>
              <ChevronRight size={18} aria-hidden="true" className="shrink-0 text-ink-tertiary" />
            </button>
          );
        })()}
        <div className="flex flex-col gap-2">
          <button type="button" onClick={() => { tapHaptic(6); onGoReview(); }}
            className="press-scale flex min-h-12 items-center justify-center gap-1.5 rounded-[14px] border-b-4 border-[#46a302] bg-[#58cc02] px-4 text-[15px] font-bold text-white active:translate-y-[2px] active:border-b-2 focus-visible:outline-2 focus-visible:outline-focus">
            {t("study.quiz.reviewCards")}
          </button>
          <button type="button" onClick={() => { tapHaptic(6); setSessionSeed((seed) => seed + 1); setIndex(0); setPicked(null); setCorrect(0); setResults([]); setFinished(false); }}
            className="press-scale flex min-h-12 items-center justify-center rounded-full px-4 text-[14px] font-medium text-accent active:bg-accent/10 focus-visible:outline-2 focus-visible:outline-focus">
            {t("study.quiz.again")}
          </button>
        </div>
      </div>
    );
  }
  const answered = index + (picked !== null ? 1 : 0);
  return (
    <div className="flex flex-col gap-3 px-4 py-3" data-study-quiz-active="">
      <div className="flex items-center gap-2">
        <button type="button" data-study-quiz-quit="" aria-label={t("study.quiz.quitSession")} onClick={() => { tapHaptic(6); setStarted(false); setIndex(0); setPicked(null); setCorrect(0); setResults([]); setFinished(false); }}
          className="press-scale flex min-h-12 shrink-0 items-center gap-1 rounded-full bg-ink/[0.06] px-3 text-[13px] font-semibold text-ink-secondary hover:bg-ink/[0.1] active:bg-ink/[0.12] focus-visible:outline-2 focus-visible:outline-focus">
          <X size={16} aria-hidden="true" />{t("study.quiz.quitSession")}
        </button>
        <p className="min-w-0 flex-1 text-[12px] font-medium leading-4 text-ink-tertiary tabular-nums">
          {t("study.quiz.progress", { current: index + 1, total: sessionQuestions.length })} · {t(SUBJECT_LABEL[question.subject])}
        </p>
      </div>
      <QuizProgressBar outcomes={sessionQuestions.map((_, i) => results[i]?.correct ?? null)} currentIndex={index} total={sessionQuestions.length} />
      <p dir="auto" className="break-words text-[17px] font-semibold leading-6 text-ink"><MathText text={question.question} /></p>
      <div className="stagger-in flex flex-col gap-2" role="radiogroup" aria-label={question.question}>
        {question.choices.map((choice, choiceIndex) => {
          const isAnswer = choiceIndex === question.answer;
          const isPicked = picked === choiceIndex;
          return (
            <button key={choiceIndex} type="button" role="radio" aria-checked={isPicked} disabled={picked !== null}
              onClick={() => {
                tapHaptic(isAnswer ? 20 : 6);
                setPicked(choiceIndex);
                if (isAnswer) { setCorrect((n) => n + 1); celebrate("small"); }
                setResults((r) => [...r, { label: SUBJECT_LABEL[question.subject], correct: isAnswer }]);
                const next = loadStudentModel();
                recordQuizAnswer(next, question.id, isAnswer, question.question, question.why);
                saveStudentModel(next);
              }}
              className={cn("press-scale flex min-h-14 items-center gap-2.5 rounded-2xl border border-b-[3px] px-4 text-left text-[14px] leading-5 transition-colors focus-visible:outline-2 focus-visible:outline-focus",
                picked === null ? "border-hairline bg-card text-ink hover:bg-ink/[0.04] active:bg-ink/[0.08]"
                : isPicked && isAnswer ? "animate-celebrate-pop border-success/50 bg-success/10 text-ink motion-reduce:animate-none"
                : isPicked ? "animate-shake-x border-danger/50 bg-danger/10 text-ink motion-reduce:animate-none"
                : isAnswer ? "border-success/50 bg-success/10 text-ink" : "border-hairline bg-card text-ink-tertiary")}>
              <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-ink/[0.06] text-[13px] font-semibold">{String.fromCharCode(65 + choiceIndex)}</span>
              <span dir="auto" className="min-w-0 flex-1 break-words"><MathText text={choice} /></span>
              {picked !== null && isAnswer && <Check size={16} className="shrink-0 text-success" aria-hidden="true" />}
              {picked !== null && isPicked && !isAnswer && <X size={16} className="shrink-0 text-danger" aria-hidden="true" />}
            </button>
          );
        })}
      </div>
      {picked !== null && (
        <div data-study-feedback="" className={cn("sticky bottom-0 -mx-4 mt-1 rounded-t-[24px] border-t border-hairline px-4 pb-[max(1rem,env(safe-area-inset-bottom))] pt-3 shadow-(--shadow-float) backdrop-blur", picked === question.answer ? "bg-success/15" : "bg-danger/10")}>
          <div className="flex items-start gap-3">
            <MascotAnime mascot="jules" size={52} state={picked === question.answer ? "celebrate" : "think"} />
            <p dir="auto" className="min-w-0 flex-1 break-words text-[13px] leading-[18px] text-ink">
              {picked === question.answer ? t("study.quiz.correct") : t("study.quiz.wrongNoAnswer")} <MathText text={question.why} />
            </p>
          </div>
          <p className="mt-2 text-[12px] font-medium leading-4 text-ink-secondary">{t("study.quiz.grade")}</p>
          <GradeButtons onGrade={grade} />
          <p className="mt-2 text-[12px] leading-4 text-ink-secondary tabular-nums">{t("study.quiz.sessionScore", { correct, answered })}</p>
        </div>
      )}
      {picked === null && (
        <p className="text-[13px] leading-[18px] text-ink-secondary tabular-nums">{t("study.quiz.sessionSize", { count: sessionQuestions.length })}</p>
      )}
    </div>
  );
}

function ReviewScreen({ progress, onReview, onGoQuiz }: { progress: Record<string, FsrsState>; onReview: (id: string, grade: FsrsGrade) => void; onGoQuiz: () => void }) {
  const [model, setModel] = useState<StudentModel>(() => loadStudentModel());
  const items = useMemo(() => {
    const errorItems = dueErrorCards(model, progress).map((card) => ({
      id: card.id, front: card.front, back: card.back, kind: "error" as const,
      label: t("study.know.errors"),
    }));
    const flashItems = FLASHCARDS.filter((card) => !progress[card.id] || progress[card.id]!.nextReview <= Date.now()).map((card) => ({
      id: card.id, front: card.front, back: card.back, kind: "flashcard" as const,
      label: t(SUBJECT_LABEL[card.subject]),
    }));
    return [...errorItems, ...flashItems];
  }, [model, progress]);
  const due = items;
  const [index, setIndex] = useState(0);
  const [flipped, setFlipped] = useState(false);
  const card = due[Math.min(index, Math.max(0, due.length - 1))];
  const grade = (grade: FsrsGrade) => {
    if (!card) return;
    onReview(card.id, grade);
    if (card.kind === "error") {
      const next = loadStudentModel();
      recordCardReview(next, card.id, grade);
      saveStudentModel(next);
      setModel(next);
    }
    setFlipped(false);
    setIndex((n) => n + 1);
  };
  if (!card) {
    const startOfToday = new Date();
    startOfToday.setHours(0, 0, 0, 0);
    const reviewedToday = Object.values(progress).filter((entry) => entry.reviews > 0 && entry.lastReview >= startOfToday.getTime()).length;
    return (
      <div className="flex flex-col items-center gap-2 px-4 py-8 text-center">
        <MascotAnime mascot="jules" size={52} state={reviewedToday > 0 ? "celebrate" : "idle"} />
        <p className="text-[15px] font-medium leading-6 text-ink">{reviewedToday > 0 ? tp("study.review.doneToday", reviewedToday) : t("study.review.noneDue")}</p>
        <p className="text-[13px] leading-[18px] text-ink-secondary tabular-nums">{t("study.review.stats", { ...statsBuckets(progress, CARD_IDS), total: CARD_IDS.length })}</p>
        <button type="button" onClick={() => { tapHaptic(6); onGoQuiz(); }}
          className="press-scale mt-2 flex min-h-12 items-center justify-center rounded-full bg-ink px-4 text-[14px] font-medium text-app active:opacity-90 focus-visible:outline-2 focus-visible:outline-focus">
          {t("study.review.goQuiz")}
        </button>
      </div>
    );
  }
  return (
    <div className="flex flex-col gap-3 px-4 py-3">
      <p className="text-[12px] font-medium leading-4 text-ink-tertiary tabular-nums">
        {t("study.review.due", { count: due.length - Math.min(index, due.length - 1) })} · {card.label}
      </p>
      {flipped ? (
        <div className="rounded-xl border border-hairline bg-card px-4 py-6 text-center">
          <p dir="auto" className="break-words text-[15px] font-medium leading-6 text-ink"><MathText text={card.front} /></p>
          <p dir="auto" className="mt-3 break-words border-t border-hairline pt-3 text-[15px] leading-6 text-ink-secondary"><MathText text={card.back} /></p>
        </div>
      ) : (
        <button type="button" onClick={() => { tapHaptic(6); setFlipped(true); }} aria-label={t("study.review.showAnswer")}
          className="press-scale rounded-xl border border-hairline bg-card px-4 py-6 text-center active:bg-ink/[0.04] focus-visible:outline-2 focus-visible:outline-focus">
          <span dir="auto" className="block break-words text-[15px] font-medium leading-6 text-ink"><MathText text={card.front} /></span>
          <span className="mt-3 block text-[12px] font-medium leading-4 text-ink-tertiary">{t("study.review.showAnswer")}</span>
        </button>
      )}
      {flipped && (
        <>
          <p className="text-[12px] font-medium leading-4 text-ink-tertiary">{t("study.quiz.grade")}</p>
          <GradeButtons onGrade={grade} />
        </>
      )}
      <p className="text-[12px] leading-4 text-ink-tertiary tabular-nums">{t("study.review.stats", { ...statsBuckets(progress, CARD_IDS), total: CARD_IDS.length })}</p>
      <p className="text-[12px] leading-4 text-ink-tertiary tabular-nums">{t("study.review.position", { current: Math.min(index, due.length - 1) + 1, total: due.length })}</p>
      <div aria-hidden="true" className="h-1.5 overflow-hidden rounded-full bg-ink/[0.08]">
        <div className="h-full rounded-full bg-success" style={{ width: `${Math.round(((Math.min(index, due.length - 1) + 1) / due.length) * 100)}%` }} />
      </div>
    </div>
  );
}

function ManipulativeScreen() {
  // M10 (audit §9.4): sliders that transform an exercise live — kinetic
  // energy, a Terminale D physics situation (Ec = ½·m·v², `t-kinetic`).
  // The learner moves mass and speed and watches Ec change, then finds
  // the settings that reach the target energy.
  const [seed, setSeed] = useState(15);
  const challenge = useMemo(() => buildKineticChallenge(seed), [seed]);
  const [mass, setMass] = useState(challenge.massKg);
  const [speed, setSpeed] = useState(0);
  const [checked, setChecked] = useState<boolean | null>(null);
  const massTickRef = useRef(challenge.massKg);
  const speedTickRef = useRef(0);
  const energy = Math.round(kineticEnergyJ(mass, speed) * 10) / 10;
  const reached = Math.abs(kineticEnergyJ(mass, speed) - challenge.targetEcJ) <= challenge.toleranceJ;
  const nextChallenge = () => {
    const next = buildKineticChallenge(seed + 1);
    setSeed(seed + 1);
    setMass(next.massKg);
    massTickRef.current = next.massKg;
    setSpeed(0);
    speedTickRef.current = 0;
    setChecked(null);
  };
  return (
    <div data-study-manip="" className="flex flex-col gap-3">
      <p className="px-1 text-[13px] leading-[18px] text-ink-secondary">{t("study.manip.subtitle")}</p>
      <p className="text-[15px] font-medium leading-6 text-ink">{t("study.manip.title")}</p>
      <p className="text-[13px] leading-[18px] text-ink-secondary">{t("study.manip.formula")}</p>
      <p className="text-[14px] font-medium leading-5 text-ink">
        {t("study.manip.target", { energy: challenge.targetEcJ, mass: challenge.massKg })}
      </p>
      <label className="flex w-full flex-col gap-0.5">
        <span className="flex items-center justify-between gap-2 text-[14px] text-ink">
          <span>{t("study.manip.mass", { mass })}</span>
        </span>
        <input type="range" min={1} max={10} step={1} value={mass} aria-label={t("study.manip.mass", { mass })}
          onChange={(event) => {
            const value = Number(event.target.value);
            if (value !== massTickRef.current) { massTickRef.current = value; tapHaptic(6); }
            setMass(value);
            setChecked(null);
          }}
          className="w-full accent-[var(--color-accent)]" />
      </label>
      <label className="flex w-full flex-col gap-0.5">
        <span className="flex items-center justify-between gap-2 text-[14px] text-ink">
          <span>{t("study.manip.speed", { speed })}</span>
        </span>
        <input type="range" min={0} max={20} step={0.5} value={speed} aria-label={t("study.manip.speed", { speed })}
          onChange={(event) => {
            const value = Number(event.target.value);
            const tick = Math.round(value);
            if (tick !== speedTickRef.current) { speedTickRef.current = tick; tapHaptic(6); }
            setSpeed(value);
            setChecked(null);
          }}
          className="w-full accent-[var(--color-accent)]" />
      </label>
      <p data-study-manip-energy="" className="px-1 text-[16px] leading-6 text-ink tabular-nums">
        {t("study.manip.energy", { energy })}
      </p>
      {checked !== null && (
        <p role="status" className="text-[13px] leading-[18px] text-ink-secondary">
          {checked ? t("study.manip.correct", { energy }) : t("study.manip.wrong", { energy, target: challenge.targetEcJ })}
        </p>
      )}
      <p className="px-1 text-[13px] leading-[18px] text-ink-secondary">{t("study.manip.hint")}</p>
      <div className="flex flex-wrap gap-2">
        <button type="button" data-study-manip-check="" onClick={() => { tapHaptic(reached ? 20 : 6); setChecked(reached); }}
          className="press-scale flex min-h-12 items-center justify-center rounded-full bg-ink px-4 text-[14px] font-medium text-app active:opacity-90 focus-visible:outline-2 focus-visible:outline-focus">
          {t("study.manip.check")}
        </button>
        <button type="button" data-study-manip-new="" onClick={() => { tapHaptic(6); nextChallenge(); }}
          className="press-scale flex min-h-12 items-center justify-center rounded-full border border-hairline px-4 text-[14px] font-medium text-ink hover:bg-ink/[0.06] active:bg-ink/[0.12] focus-visible:outline-2 focus-visible:outline-focus">
          {t("study.manip.new")}
        </button>
      </div>
    </div>
  );
}

function GraphScreen() {
  const [mode, setMode] = useState<"plot" | "parabola" | "manip">("plot");
  const [input, setInput] = useState("x² − 2x + 1");
  const [expr, setExpr] = useState("x² − 2x + 1");
  const [error, setError] = useState(false);
  const [range, setRange] = useState(5);
  const [atX, setAtX] = useState("2");
  const [keyboardOpen, setKeyboardOpen] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const skin = getComputedStyle(canvas);
    const ink = (skin.getPropertyValue("--color-ink") || "#808080").trim();
    const accent = (skin.getPropertyValue("--color-accent") || "#126FD4").trim();
    const grid = `${ink}40`;
    const axis = `${ink}99`;
    const width = canvas.width, height = canvas.height;
    ctx.clearRect(0, 0, width, height);
    const x0 = -range, x1 = range;
    const samples: { x: number; y: number }[] = [];
    let parsed;
    try { parsed = parseExpression(expr); } catch { return; }
    for (let i = 0; i <= 200; i++) {
      const x = x0 + ((x1 - x0) * i) / 200;
      const y = evalExpression(parsed, x);
      if (Number.isFinite(y)) samples.push({ x, y });
    }
    // The y window fits the curve (0 always in view, so the x axis stays): a parabola whose values run
    // 0–36 no longer leaves the lower half of the canvas empty. The grid step then follows the pixels, not
    // the units: a y cell as wide as an x cell, so the grid reads square instead of stretched.
    let dataMin = 0, dataMax = 1;
    for (const point of samples) { dataMin = Math.min(dataMin, point.y); dataMax = Math.max(dataMax, point.y); }
    const pad = Math.max(1, (dataMax - dataMin) * 0.1);
    const yMin = dataMin - pad, yMax = dataMax + pad;
    // The y labels live in a gutter left of the plot, never on the curve: the plot itself starts 30 px in.
    // Top and bottom pads keep the curve's ends and the outermost labels off the frame's edge.
    const PAD_L = 30, PAD_R = 8, PAD_T = 18, PAD_B = 18;
    const plotH = height - PAD_T - PAD_B;
    const toPx = (x: number, y: number): [number, number] => [
      PAD_L + ((x - x0) / (x1 - x0)) * (width - PAD_L - PAD_R),
      PAD_T + (1 - (y - yMin) / (yMax - yMin)) * plotH,
    ];
    const xUnitPx = width / (x1 - x0);
    const xStep = Math.max(1, Math.ceil(24 / xUnitPx));
    const yUnitPx = plotH / (yMax - yMin);
    const yStep = Math.max(1, Math.round((xStep * xUnitPx) / yUnitPx));
    ctx.strokeStyle = grid;
    ctx.lineWidth = 1;
    for (let gx = Math.ceil(x0); gx <= Math.floor(x1); gx += xStep) {
      const [px] = toPx(gx, 0);
      ctx.beginPath(); ctx.moveTo(px, PAD_T); ctx.lineTo(px, height - PAD_B); ctx.stroke();
    }
    for (let k = Math.ceil(yMin / yStep); k * yStep <= yMax; k++) {
      const gy = k * yStep;
      const [, py] = toPx(0, gy);
      ctx.beginPath(); ctx.moveTo(PAD_L, py); ctx.lineTo(width - PAD_R, py); ctx.stroke();
    }
    ctx.strokeStyle = axis;
    ctx.lineWidth = 1.5;
    const [zx, zy] = toPx(0, 0);
    ctx.beginPath(); ctx.moveTo(zx, PAD_T); ctx.lineTo(zx, height - PAD_B); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(PAD_L, zy); ctx.lineTo(width - PAD_R, zy); ctx.stroke();
    ctx.fillStyle = ink;
    ctx.font = "11px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "top";
    const yLabelTop = zy + 6 < height - PAD_B - 6;
    for (let gx = Math.ceil(x0); gx <= Math.floor(x1); gx += xStep) {
      if (gx === 0) continue;
      const [px] = toPx(gx, 0);
      if (Math.abs(px - zx) < 16) continue;
      if (px < 12 || px > width - 12) continue;
      ctx.fillText(String(gx), px, yLabelTop ? zy + 6 : zy - 18);
    }
    ctx.textAlign = "right";
    ctx.textBaseline = "middle";
    for (let k = Math.ceil(yMin / yStep); k * yStep <= yMax; k++) {
      const gy = k * yStep;
      if (gy === 0) continue;
      const [, py] = toPx(0, gy);
      if (Math.abs(py - zy) < 14) continue;
      if (py < PAD_T + 6 || py > height - PAD_B - 6) continue;
      ctx.fillText(String(gy), PAD_L - 6, py);
    }
    if (zy >= 10 && zy <= height - 10) ctx.fillText("0", PAD_L - 6, zy);
    ctx.strokeStyle = accent;
    ctx.lineWidth = 2;
    ctx.beginPath();
    let pen = false;
    for (const point of samples) {
      const [px, py] = toPx(point.x, point.y);
      if (!pen) { ctx.moveTo(px, py); pen = true; } else ctx.lineTo(px, py);
    }
    ctx.stroke();
  }, [expr, range]);

  const plot = () => {
    try {
      parseExpression(input);
      setExpr(input);
      setError(false);
    } catch {
      setError(true);
    }
  };
  const atValue = (() => {
    try {
      const x = Number(atX.replace(",", "."));
      if (!Number.isFinite(x)) return null;
      const value = evalExpression(parseExpression(expr), x);
      return Number.isFinite(value) ? value : null;
    } catch {
      return null;
    }
  })();

  return (
    <div className="my-auto flex flex-col gap-3 px-4 py-3">
      <div role="tablist" aria-label={t("study.graph.mode")} className="flex rounded-full bg-ink/[0.06] p-1">
        {(["plot", "parabola", "manip"] as const).map((id) => (
          <button key={id} type="button" role="tab" aria-selected={mode === id} data-study-graph-mode={id}
            onClick={() => { if (mode !== id) tapHaptic(6); setMode(id); }}
            className={cn("press-scale flex min-h-12 flex-1 items-center justify-center rounded-full px-2 text-[14px] font-medium focus-visible:outline-2 focus-visible:outline-focus",
              mode === id ? "bg-ink text-app active:opacity-90" : "text-ink-secondary hover:text-ink active:bg-ink/[0.1]")}>
            {t(id === "plot" ? "study.graph.mode.plot" : id === "parabola" ? "study.graph.mode.parabola" : "study.graph.mode.manip")}
          </button>
        ))}
      </div>
      {mode === "parabola" && (
        <p className="px-1 text-[13px] leading-[18px] text-ink-secondary">{t("study.graph.parabola.hint")}</p>
      )}
      {mode === "parabola" ? (
        <FunctionGrapher />
      ) : mode === "manip" ? (
        <ManipulativeScreen />
      ) : (
        <>
          <div className="flex flex-col gap-2">
            <div className="flex items-center gap-2">
              <input ref={inputRef} value={input} onChange={(event) => setInput(event.target.value)}
                onKeyDown={(event) => { if (event.key === "Enter") plot(); }}
                placeholder={t("study.graph.placeholder")} aria-label={t("study.graph.placeholder")}
                className="min-h-12 min-w-0 flex-1 rounded-full border border-hairline bg-composer px-4 text-[14px] text-ink placeholder:text-ink-tertiary focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/60" />
              <button type="button" onClick={() => { tapHaptic(6); plot(); }}
                className="press-scale flex min-h-12 shrink-0 items-center justify-center rounded-full bg-ink px-4 text-[14px] font-medium text-app active:opacity-90 focus-visible:outline-2 focus-visible:outline-focus">
                {t("study.graph.plot")}
              </button>
            </div>
            <div className="flex"><MathKeyboardToggle open={keyboardOpen} onToggle={() => setKeyboardOpen((open) => !open)} /></div>
          </div>
          {keyboardOpen && <div data-math-keyboard=""><MathKeyboard inputRef={inputRef} value={input} onChange={setInput} onLoad={(example) => { setInput(example); try { parseExpression(example); setExpr(example); setError(false); } catch { setError(true); } }} /></div>}
          {error && <p role="alert" className="text-[13px] leading-[18px] text-danger">{t("study.graph.invalid")}</p>}
          <canvas ref={canvasRef} width={640} height={680} data-study-graph=""
            className="h-[340px] w-full rounded-xl border border-hairline bg-card" />
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => { tapHaptic(6); setRange((r) => Math.max(2, r / 2)); }} aria-label={t("study.graph.parabola.zoomIn")}
              className="press-scale flex min-h-12 items-center rounded-full border border-hairline px-4 text-[14px] font-medium text-ink hover:bg-ink/[0.06] active:bg-ink/[0.12] focus-visible:outline-2 focus-visible:outline-focus">{t("study.graph.parabola.zoomIn")}</button>
            <button type="button" onClick={() => { tapHaptic(6); setRange((r) => Math.min(50, r * 2)); }} aria-label={t("study.graph.parabola.zoomOut")}
              className="press-scale flex min-h-12 items-center rounded-full border border-hairline px-4 text-[14px] font-medium text-ink hover:bg-ink/[0.06] active:bg-ink/[0.12] focus-visible:outline-2 focus-visible:outline-focus">{t("study.graph.parabola.zoomOut")}</button>
            <span className="whitespace-nowrap text-[12px] leading-4 text-ink-tertiary tabular-nums">x ∈ [−{range}, {range}]</span>
          </div>
          <label className="flex min-h-12 items-center justify-center gap-1.5 text-[14px] text-ink-secondary">
            <span className="whitespace-nowrap font-medium text-ink tabular-nums">f(</span>
            <input value={atX} onChange={(event) => setAtX(event.target.value)} inputMode="decimal" aria-label={t("study.graph.evaluate")}
              className="h-12 w-16 rounded-lg border border-hairline bg-composer px-2 text-center text-[14px] text-ink focus:outline-none focus-visible:ring-2 focus-visible:ring-accent/60" />
            <span className="whitespace-nowrap font-medium text-ink tabular-nums">)</span>
            {atValue !== null && <span className="whitespace-nowrap font-semibold text-ink tabular-nums">= {Math.round(atValue * 1000) / 1000}</span>}
          </label>
        </>
      )}
    </div>
  );
}

function KnowScreen() {
  const [model, setModel] = useState<StudentModel>(() => loadStudentModel());
  const [showAll, setShowAll] = useState(false);
  const [exportedEvents, setExportedEvents] = useState<number | null>(null);
  const [graphSubject, setGraphSubject] = useState("maths");
  const [graphNode, setGraphNode] = useState<string | null>(null);
  const graph = useMemo(() => buildKnowledgeGraph(), []);
  const nextStep = nextToLearn(graph, model, 1, graphSubject)[0];
  // M14 (audit §9.4): "how I learn", read only from the model's own
  // event journal — the L2/L3 of the DeepTutor trace-forest pattern,
  // computed from the L1 journal, never invented.
  const meta = useMemo(() => summarizeLearning(model), [model]);
  const [diagStarted, setDiagStarted] = useState(false);
  const [diagIndex, setDiagIndex] = useState(0);
  const [diagPicked, setDiagPicked] = useState<number | null>(null);
  const questions = useMemo(() => diagnosticQuestions(), []);
  const refresh = (next: StudentModel) => {
    saveStudentModel(next);
    setModel({ ...next });
  };
  const skills = bktSkills();
  const active = skills.filter((skill) => {
    const record = model.skills[skill.id];
    return record && (record.attempts > 0 || record.correctedByLearner);
  });
  const shown = showAll ? skills : active;
  const gaps = diagnosticGaps(model);
  const dueErrors = dueErrorCards(model, loadProgress());
  const current = questions[diagIndex];
  const answerDiagnostic = (choiceIndex: number) => {
    if (!current || diagPicked !== null) return;
    tapHaptic(choiceIndex === current.answer ? 20 : 6);
    const next = loadStudentModel();
    recordDiagnosticAnswer(next, current.skillId, choiceIndex === current.answer);
    refresh(next);
    setDiagPicked(choiceIndex);
  };
  const nextDiagnostic = () => {
    setDiagPicked(null);
    if (diagIndex + 1 >= questions.length) {
      setDiagStarted(false);
      setDiagIndex(0);
    } else {
      setDiagIndex((n) => n + 1);
    }
  };
  return (
    <div data-study-know="" className="flex flex-col gap-3 px-4 py-3">
      <div>
        <p className="text-[15px] font-medium leading-6 text-ink">{t("study.know.title")}</p>
        <p className="mt-0.5 text-[13px] leading-[18px] text-ink-secondary">{t("study.know.subtitle")}</p>
      </div>
      <div data-study-diagnostic="" className="rounded-xl border border-hairline bg-card px-3.5 py-3">
        <p className="text-[13px] font-semibold leading-5 text-ink">{t("study.know.diagnostic")}</p>
        {model.diagnosticDoneAt !== null && !diagStarted ? (
          <>
            <p className="mt-1 text-[13px] leading-[18px] text-ink-secondary">
              {t("study.know.diagnosticDone")} — {gaps.length ? t("study.know.gaps", { names: gaps.map((id) => CHAPTERS.find((chapter) => chapter.id === id)?.title ?? id).join(", ") }) : t("study.know.gapsNone")}
            </p>
            <button type="button" onClick={() => { tapHaptic(6); const next = loadStudentModel(); resetDiagnostic(next); refresh(next); setDiagStarted(true); setDiagIndex(0); setDiagPicked(null); }}
              className="press-scale mt-2 flex min-h-12 items-center rounded-full border border-hairline px-4 text-[14px] font-medium text-ink hover:bg-ink/[0.06] active:bg-ink/[0.12] focus-visible:outline-2 focus-visible:outline-focus">
              {t("study.know.diagnosticAgain")}
            </button>
          </>
        ) : diagStarted && current ? (
          <>
            <p className="mt-1 text-[12px] font-medium leading-4 text-ink-tertiary">
              {t("study.quiz.progress", { current: diagIndex + 1, total: questions.length })} · {CHAPTERS.find((chapter) => chapter.id === current.skillId)?.title}
            </p>
            <p dir="auto" className="mt-1 break-words text-[15px] font-medium leading-6 text-ink"><MathText text={current.question} /></p>
            <div className="mt-2 flex flex-col gap-2">
              {current.choices.map((choice, choiceIndex) => {
                const isAnswer = choiceIndex === current.answer;
                const isPicked = diagPicked === choiceIndex;
                return (
                  <button key={choiceIndex} type="button" disabled={diagPicked !== null} onClick={() => answerDiagnostic(choiceIndex)}
                    className={cn("press-scale flex min-h-12 items-center gap-2 rounded-xl border border-b-[3px] px-4 text-left text-[14px] leading-5 transition-colors focus-visible:outline-2 focus-visible:outline-focus",
                      diagPicked === null ? "border-hairline bg-card text-ink hover:bg-ink/[0.04] active:bg-ink/[0.08]"
                      : isAnswer ? "border-success/50 bg-success/10 text-ink"
                      : isPicked ? "border-danger/50 bg-danger/10 text-ink" : "border-hairline bg-card text-ink-tertiary")}>
                    <span dir="auto" className="min-w-0 flex-1 break-words"><MathText text={choice} /></span>
                    {diagPicked !== null && isAnswer && <Check size={16} className="shrink-0 text-success" aria-hidden="true" />}
                  </button>
                );
              })}
            </div>
            {diagPicked !== null && (
              <>
                <p dir="auto" className="mt-2 break-words text-[13px] leading-[18px] text-ink-secondary"><MathText text={current.why} /></p>
                <button type="button" onClick={() => { tapHaptic(6); nextDiagnostic(); }}
                  className="press-scale mt-2 flex min-h-12 items-center rounded-full bg-ink px-4 text-[14px] font-medium text-app active:opacity-90 focus-visible:outline-2 focus-visible:outline-focus">
                  {diagIndex + 1 >= questions.length ? t("study.know.diagnosticDone") : t("study.lesson.next")}
                </button>
              </>
            )}
          </>
        ) : (
          <button type="button" onClick={() => { tapHaptic(6); setDiagStarted(true); setDiagIndex(0); setDiagPicked(null); }}
            className="press-scale mt-2 flex min-h-12 items-center rounded-full bg-ink px-4 text-[14px] font-medium text-app active:opacity-90 focus-visible:outline-2 focus-visible:outline-focus">
            {t("study.know.diagnosticStart")}
          </button>
        )}
      </div>
      <div className="rounded-xl border border-hairline bg-card px-3.5 py-3">
        <p className="text-[13px] font-semibold leading-5 text-ink">{t("study.know.remediation")}</p>
        {openRemediations(model).length === 0 ? (
          <p className="mt-1 text-[13px] leading-[18px] text-ink-secondary">{t("study.know.remediationNone")}</p>
        ) : (
          openRemediations(model).map((item) => (
            <div key={`${item.skillId}:${item.exerciseId}`} className="mt-2">
              <p className="text-[13px] font-medium leading-[18px] text-ink">{CHAPTERS.find((chapter) => chapter.id === item.skillId)?.title ?? item.skillId}</p>
              <ol className="mt-0.5 list-decimal ps-4 text-[12px] leading-4 text-ink-secondary">
                {item.steps.map((step, index) => (<li key={index}>{step}</li>))}
              </ol>
            </div>
          ))
        )}
      </div>
      <div className="rounded-xl border border-hairline bg-card px-3.5 py-3">
        <p className="text-[13px] font-semibold leading-5 text-ink">{t("study.know.errors")} · {dueErrors.length}</p>
        {dueErrors.length === 0 ? (
          <p className="mt-1 text-[13px] leading-[18px] text-ink-secondary">{t("study.know.errorsNone")}</p>
        ) : (
          dueErrors.slice(0, 5).map((card) => (
            <p key={card.id} dir="auto" className="mt-1 break-words text-[13px] leading-[18px] text-ink-secondary">
              <MathText text={card.front} /> — {t("study.know.due")}
            </p>
          ))
        )}
      </div>
      {shown.length === 0 ? (
        <div data-empty-state="know-no-activity" className="flex flex-col items-center gap-2 py-6 text-center">
          <MascotAnime mascot="jules" state="idle" size={52} />
          <p className="text-[13px] leading-[18px] text-ink-secondary">{t("study.know.noActivity")}</p>
        </div>
      ) : (
        shown.map((skill) => {
          const record = model.skills[skill.id];
          const percent = record ? Math.round(skillMasteryAt(record) * 100) : 10;
          const mastered = percent >= BKT_MASTERED * 100;
          return (
            <div key={skill.id} data-study-skill={skill.id} className="rounded-xl border border-hairline bg-card px-4 py-2">
              <div className="flex items-baseline justify-between gap-2">
                <p className="min-w-0 break-words text-[13px] font-medium leading-[18px] text-ink">{skill.title}</p>
                <span className="shrink-0 text-[12px] font-medium leading-4 text-ink-secondary">{percent} %</span>
              </div>
              <div className="mt-1.5 h-[3px] overflow-hidden rounded-full bg-ink/[0.08]">
                <span className="block h-full rounded-full bg-success" style={{ width: `${percent}%` }} />
              </div>
              <p className="mt-1 text-[12px] leading-4 text-ink-secondary">
                {mastered ? t("study.know.mastered") : t("study.know.weak")}
                {record ? ` · ${tp("study.dt.attempts", record.attempts)}` : ""}
                {record?.correctedByLearner ? ` · ${t("study.know.corrected")}` : ""}
                {record && record.solutionRequests > 0 ? ` · ${tp("study.know.solutionRequests", record.solutionRequests)}` : ""}
              </p>
              <div className="mt-2 flex flex-wrap gap-2">
                <button type="button" onClick={() => { tapHaptic(6); const next = loadStudentModel(); correctSkill(next, skill.id, true); refresh(next); }}
                  className="press-scale flex min-h-12 items-center rounded-full border border-hairline px-3 text-[14px] font-medium text-ink hover:bg-ink/[0.06] active:bg-ink/[0.12] focus-visible:outline-2 focus-visible:outline-focus">
                  {t("study.know.knows")}
                </button>
                <button type="button" onClick={() => { tapHaptic(6); const next = loadStudentModel(); correctSkill(next, skill.id, false); refresh(next); }}
                  className="press-scale flex min-h-12 items-center rounded-full border border-hairline px-3 text-[14px] font-medium text-ink hover:bg-ink/[0.06] active:bg-ink/[0.12] focus-visible:outline-2 focus-visible:outline-focus">
                  {t("study.know.notKnows")}
                </button>
              </div>
            </div>
          );
        })
      )}
      <button type="button" onClick={() => { tapHaptic(6); setShowAll((value) => !value); }}
        className="press-scale flex min-h-12 items-center justify-center rounded-full border border-hairline px-4 text-[14px] font-medium text-ink hover:bg-ink/[0.06] active:bg-ink/[0.12] focus-visible:outline-2 focus-visible:outline-focus">
        {showAll ? t("study.know.showActive") : t("study.know.showAll")}
      </button>
      <div data-study-graph="" className="rounded-xl border border-hairline bg-card px-3.5 py-3">
        <p className="text-[13px] font-semibold leading-5 text-ink">{t("study.knowledge.title")}</p>
        <p className="mt-1 text-[13px] leading-[18px] text-ink-secondary">{t("study.knowledge.subtitle")}</p>
        <p className="mt-2 text-[13px] leading-[18px] text-ink">
          {nextStep ? t("study.knowledge.next", { name: nextStep.chapter.title }) : t("study.knowledge.nextNone")}
        </p>
        <div className="mt-2 flex flex-wrap gap-1.5" role="group" aria-label={t("study.knowledge.title")}>
          {SUBJECTS.map((subject) => (
            <button key={subject.id} type="button" aria-pressed={graphSubject === subject.id}
              onClick={() => { if (graphSubject !== subject.id) tapHaptic(6); setGraphSubject(subject.id); setGraphNode(null); }}
              className={cn("press-scale flex min-h-12 items-center rounded-full px-3 text-[14px] font-medium focus-visible:outline-2 focus-visible:outline-focus",
                graphSubject === subject.id ? "bg-ink text-app active:opacity-90" : "bg-ink/[0.06] text-ink-secondary hover:text-ink active:bg-ink/[0.12]")}>
              {subject.short}
            </button>
          ))}
        </div>
        <div className="relative mt-2">
          <div aria-hidden="true" className="absolute bottom-2 left-[19px] top-2 w-px bg-hairline" />
          <ul>
          {chaptersOf(graphSubject).map((chapter) => {
            const record = model.skills[chapter.id];
            const percent = record ? Math.round(skillMasteryAt(record) * 100) : 10;
            const open = graphNode === chapter.id;
            const prereqs = prerequisitesOf(graph, chapter.id);
            const unlocks = dependentsOf(graph, chapter.id);
            return (
              <li key={chapter.id} data-study-graph-node={chapter.id}>
                <button type="button" aria-expanded={open} onClick={() => { tapHaptic(6); setGraphNode(open ? null : chapter.id); }}
                  className="press-scale flex min-h-12 w-full items-center gap-2 rounded-lg px-2 py-2 text-left hover:bg-ink/[0.04] active:bg-ink/[0.08] focus-visible:outline-2 focus-visible:outline-focus">
                  <span className="flex size-6 shrink-0 items-center justify-center rounded-full bg-ink/[0.06] text-[12px] font-medium">{chapter.number}</span>
                  <span className="flex min-w-0 flex-1 flex-col">
                    <span className="break-words text-[13px] leading-[18px] text-ink">{chapter.title}</span>
                    <span className="break-words text-[12px] leading-4 text-ink-tertiary">
                      {prereqs.length === 0 ? t("study.knowledge.start") : t("study.knowledge.requires", { name: prereqs.map((item) => item.title).join(", ") })}
                    </span>
                  </span>
                  <span className="shrink-0 text-[12px] font-medium leading-4 text-ink-secondary">{percent} %</span>
                </button>
                {open && (
                  <div className="ms-4 border-s border-hairline pb-1 ps-3 pt-0.5">
                    <p className="text-[12px] leading-4 text-ink-secondary">
                      {prereqs.length === 0 ? t("study.knowledge.start") : t("study.knowledge.requires", { name: prereqs.map((item) => item.title).join(", ") })}
                    </p>
                    {unlocks.length > 0 && (
                      <p className="mt-0.5 text-[12px] leading-4 text-ink-secondary">{t("study.knowledge.unlocks", { names: unlocks.map((item) => item.title).join(", ") })}</p>
                    )}
                    <div className="mt-1.5 h-[3px] overflow-hidden rounded-full bg-ink/[0.08]">
                      <span className="block h-full rounded-full bg-success" style={{ width: `${percent}%` }} />
                    </div>
                  </div>
                )}
              </li>
            );
          })}
          </ul>
        </div>
      </div>
      <div data-study-meta="" className="rounded-xl border border-hairline bg-card px-3.5 py-3">
        <p className="text-[13px] font-semibold leading-5 text-ink">{t("study.meta.title")}</p>
        <p className="mt-1 text-[13px] leading-[18px] text-ink-secondary">{t("study.meta.subtitle")}</p>
        <p className="mt-2 text-[13px] leading-[18px] text-ink">
          {tp("study.meta.attempts", meta.attempts)}
          {meta.correctRate !== null ? ` · ${t("study.meta.correctRate", { percent: Math.round(meta.correctRate * 100) })}` : ""}
          {` · ${tp("study.meta.solutions", meta.solutionRequests)}`}
        </p>
        <p className="mt-0.5 text-[13px] leading-[18px] text-ink-secondary">
          {tp("study.meta.activeDays", meta.activeDaysLast7)} · {tp("study.meta.errors", meta.errorCards)}
        </p>
        {meta.mostWorked.length > 0 && (
          <p className="mt-1 text-[13px] leading-[18px] text-ink-secondary">
            {t("study.meta.mostWorked")} : {meta.mostWorked.map((item) => `${item.title} (${item.attempts})`).join(", ")}
          </p>
        )}
        <ul className="mt-2 space-y-0.5">
          {meta.insights.map((key) => (
            <li key={key} className="flex items-baseline gap-2 text-[13px] leading-[18px] text-ink-secondary">
              <span aria-hidden="true" className="size-1.5 shrink-0 translate-y-[-1px] self-center rounded-full bg-accent" />
              <span>{t(key)}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="rounded-xl border border-hairline bg-card px-3.5 py-3">
        <p className="text-[13px] font-semibold leading-5 text-ink">{t("study.know.exportTitle")}</p>
        <p className="mt-1 text-[13px] leading-[18px] text-ink-secondary">{t("study.know.exportHint")}</p>
        <button type="button" data-study-export="" onClick={() => {
          tapHaptic(20);
          const current = loadStudentModel();
          const json = exportStudentModelJson(current);
          const blob = new Blob([json], { type: "application/json" });
          const url = URL.createObjectURL(blob);
          const link = document.createElement("a");
          link.href = url;
          link.download = `orbite-etudes-export-${new Date().toISOString().slice(0, 10)}.json`;
          link.click();
          URL.revokeObjectURL(url);
          setExportedEvents(current.events.length);
        }}
          className="press-scale mt-2 flex min-h-12 items-center justify-center rounded-full bg-ink px-4 text-[14px] font-medium text-app active:opacity-90 focus-visible:outline-2 focus-visible:outline-focus">
          {t("study.know.export")}
        </button>
        {exportedEvents !== null && (
          <p className="mt-2 text-[13px] leading-[18px] text-ink-secondary">{t(exportedEvents === 1 ? "study.know.exportedOne" : "study.know.exportedMany", { count: exportedEvents })}</p>
        )}
      </div>
    </div>
  );
}

export function StudyPanel() {
  const { open, tab } = useStudyPanel();
  const [quizActive, setQuizActive] = useState(false);
  const dialog = useRef<HTMLDivElement>(null);
  const [progress, setProgress] = useState<Record<string, FsrsState>>(() => loadProgress());
  const aguiAvailable = useAguiAvailable();
  const studySnapshot = useMemo(() => ({
    tab,
    due: dueCount(progress, CARD_IDS),
    mastered: masteredCount(progress, CARD_IDS),
    total: CARD_IDS.length,
  }), [tab, progress]);
  useModalDialog(dialog, closeStudy);
  useEffect(() => { if (open) setProgress(loadProgress()); }, [open, tab]);
  if (!open) return null;
  const review = (id: string, grade: FsrsGrade) => {
    setProgress((prev) => {
      const next = { ...prev, [id]: fsrsReview(prev[id] ?? null, grade) };
      saveProgress(next);
      return next;
    });
  };
  return createPortal(
    <div className="fixed inset-0 z-50 flex flex-col bg-app" role="dialog" aria-modal="true" aria-label={t("study.title")} data-study-panel="">
      {aguiAvailable && (
        <AguiStateSync
          runtimeAgentId={AGUI_STUDY_AGENT_ID}
          kind="study"
          snapshot={studySnapshot}
          description="The study panel: the open tab, and how many review cards are due, mastered, and total."
        />
      )}
      <div ref={dialog} tabIndex={-1} className="flex min-h-0 flex-1 flex-col outline-none">
        <div className="flex shrink-0 items-center gap-2 px-4 pb-2 pt-4">
          <div className="min-w-0 flex-1">
            <h2 className="truncate text-[17px] font-semibold leading-6 text-ink">{t("study.title")}</h2>
          </div>
          <button type="button" onClick={() => { tapHaptic(10); closeStudy(); }} aria-label={t("study.close")}
            className="press-scale flex size-12 shrink-0 items-center justify-center rounded-full text-ink-secondary hover:bg-ink/[0.06] active:bg-ink/[0.12] focus-visible:outline-2 focus-visible:outline-focus">
            <X size={18} aria-hidden="true" />
          </button>
        </div>
        {!quizActive && (<div role="tablist" aria-label={t("study.title")} className="flex shrink-0 gap-1.5 px-4 pb-2">
          {TABS.map(({ id, label }) => (
            <button key={id} type="button" role="tab" aria-selected={tab === id} data-study-tab={id}
              onClick={() => { if (tab !== id) { tapHaptic(6); runViewTransition(() => setStudyTab(id)); } }}
              className={cn("press-scale flex min-h-12 min-w-0 flex-1 items-center justify-center whitespace-nowrap rounded-full px-1 text-[13px] font-medium focus-visible:outline-2 focus-visible:outline-focus",
                tab === id ? "bg-ink text-app active:opacity-90" : "bg-ink/[0.06] text-ink-secondary hover:text-ink active:bg-ink/[0.1]")}>
              {t(label)}
            </button>
          ))}
        </div>)}
        <div key={tab} className="animate-tab-fade flex min-h-0 flex-1 flex-col overflow-y-auto pb-[env(safe-area-inset-bottom)] motion-reduce:animate-none">
          {tab === "tutor" && (
            <>
              <div className="px-4 pt-1">
                <div className="rounded-[20px] border border-hairline bg-card p-4 shadow-(--shadow-float)">
                  <p className="text-[12px] font-bold uppercase tracking-[0.06em] text-ink-tertiary">{t("study.nextReview.title")}</p>
                  <p className="mt-1 text-[17px] font-semibold leading-6 text-ink">{t("study.dueCount", { count: studySnapshot.due })}</p>
                  <div className="mt-2 flex items-center gap-2">
                    <span aria-hidden="true" className="h-2.5 min-w-0 flex-1 overflow-hidden rounded-full bg-raised">
                      <span className="block h-full rounded-full bg-[#58cc02]" style={{ width: `${studySnapshot.total > 0 ? Math.round((studySnapshot.mastered / studySnapshot.total) * 100) : 0}%` }} />
                    </span>
                    <span className="shrink-0 text-[12px] font-medium leading-4 text-ink-secondary tabular-nums">{t("study.masteredOf", { mastered: studySnapshot.mastered, total: studySnapshot.total })}</span>
                  </div>
                  <button type="button" data-study-next-review="" onClick={() => { tapHaptic(6); setStudyTab("review"); }}
                    className="press-scale mt-3 flex min-h-12 w-full items-center justify-center rounded-[14px] border-b-4 border-[#46a302] bg-[#58cc02] px-4 text-[15px] font-bold text-white active:translate-y-[2px] active:border-b-2 focus-visible:outline-2 focus-visible:outline-focus">
                    {t("study.nextReview.cta")}
                  </button>
                </div>
              </div>
              <TutorScreen />
            </>
          )}
          {tab === "quiz" && <QuizScreen progress={progress} onReview={review} onGoReview={() => setStudyTab("review")} onActiveChange={setQuizActive} />}
          {tab === "review" && <ReviewScreen progress={progress} onReview={review} onGoQuiz={() => setStudyTab("quiz")} />}
          {tab === "graph" && <GraphScreen />}
          {tab === "know" && <KnowScreen />}
        </div>
      </div>
    </div>,
    document.body,
  );
}
