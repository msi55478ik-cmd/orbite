// The setup card under a new bot's greeting (server/setup-request.ts): "What should I help you with first?" with a few
// answers, then Something else. A pick sends its words, which the server runs as setup at once; Something else is
// answered by the bot's own line, and the next thing the person types is what the bot sets itself up for. While it
// waits, a chip above the message box says so and its x stops it. Once answered, the card stays, quiet, with the answer.
// While its answers are written, at first or after the bot is renamed, it takes no pick. A team's bot, shared or filed in
// a department, is its people's rather than one person's: it gets one line and a few questions about its department.
import { useEffect, useRef, useState, type KeyboardEvent } from "react";
import { BarChart3, CalendarCheck, Eye, Mail, PenLine, Search, Sparkles, X } from "lucide-react";

import { currentReactor, useReactor } from "@/lib/cloud-guest";
import { cn } from "@/lib/cn";
import { tapHaptic } from "@/lib/haptics";
import { t } from "@/lib/i18n";
import { en, type LocaleKey } from "@/locales";
import { api, type Bot, type Message } from "@/state/store";
import { sameFields, useStoreDispatch, useStoreSelector } from "@/state/store-select";
import { teamsBot } from "@/state/team-side";
import { moveChoiceFocus, returnFocusToComposer } from "./AskCard";
import { TeamBotStarter } from "./TeamBotStarter";

const blank = (bot: Pick<Bot, "soul" | "description">): boolean => !bot.soul?.trim() && !bot.description?.trim();
const LETTERS = "ABCDEFGH";
const FALLBACK_CHOICES: LocaleKey[] = [
  "chat.setupCard.research", "chat.setupCard.watch", "chat.setupCard.inbox", "chat.setupCard.errands", "chat.setupCard.data",
];
/** The server's five fixed answers arrive in the bot's language, not the page's. */
const SETUP_CHOICE_KEY: Record<string, LocaleKey> = Object.fromEntries(FALLBACK_CHOICES.map((key) => [en[key], key]));
const localizeSetupChoice = (choice: string): string => {
  const key = SETUP_CHOICE_KEY[choice];
  return key ? t(key) : choice;
};
const CHOICE_ICON: Record<LocaleKey, typeof Search> = {
  "chat.setupCard.research": Search,
  "chat.setupCard.watch": Eye,
  "chat.setupCard.inbox": Mail,
  "chat.setupCard.errands": CalendarCheck,
  "chat.setupCard.data": BarChart3,
};
/** How long the card waits for answers being written after it first sees the wait, and how old a wait can be before it
 * is one a restart left behind: the server ends a wait within 7 s. */
const PENDING_GRACE_MS = 8_000;
const STALE_WAIT_MS = 20_000;
const PLACEHOLDER_WIDTHS = ["62%", "48%", "56%", "44%", "58%", "30%"];

/** The server closes the card once the bot is given instructions or the card is closed; the bot's own fields and the
 * transcript cover the moments before that reaches this screen. The conversation's AI must have the tools a bot sets
 * itself up with. */
export function SetupOffer({ botId, threadId, message, transcript }: { botId: string; threadId: string; message: Message; transcript: Message[] }) {
  const state = useStoreSelector((s) => ({
    bot: s.bots.find((candidate) => candidate.id === botId),
    instances: s.instances,
    team: s.config?.team?.name,
  }), sameFields);
  const dispatch = useStoreDispatch();
  const [busy, setBusy] = useState(false);
  const [closed, setClosed] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [waitedOut, setWaitedOut] = useState(false);
  const [rewriteWaitedOut, setRewriteWaitedOut] = useState<number | null>(null);
  // A double click lands before the disabled buttons are drawn.
  const sending = useRef(false);
  // The list on screen changes only when a wait the card showed ends, so a letter key always picks a job on screen.
  const shown = useRef<{ id: string; choices: { label: string; key?: LocaleKey }[] } | null>(null);
  const showedWait = useRef(false);
  const waitedOnce = useRef(false);
  const waiting = message.setupChoicesPending === true && !waitedOut && Date.now() - message.at < STALE_WAIT_MS;
  const stamp = message.setupChoicesUpdating;
  const rewriting = stamp !== undefined && rewriteWaitedOut !== stamp && Date.now() - stamp < STALE_WAIT_MS;
  useEffect(() => {
    if (!waiting) return;
    const timer = setTimeout(() => setWaitedOut(true), PENDING_GRACE_MS);
    return () => clearTimeout(timer);
  }, [waiting]);
  useEffect(() => {
    if (!rewriting) return;
    const timer = setTimeout(() => setRewriteWaitedOut(stamp), PENDING_GRACE_MS);
    return () => clearTimeout(timer);
  }, [rewriting, stamp]);
  const bot = state.bot;
  if (closed || message.setupOffer !== true || !bot) return null;
  if (state.team && teamsBot(bot)) return <TeamBotStarter bot={bot} team={state.team} threadId={threadId} transcript={transcript} />;
  const selection = bot.tasks?.find((task) => task.threadId === threadId)?.modelSelection ?? bot.modelSelection;
  const capable = state.instances.find((instance) => instance.instanceId === selection?.instanceId)?.capabilities?.agentsMcp === true;
  // The first line written here settles the card; it is the card's answer when it set the bot up.
  const first = transcript.find((line) => line.role === "user");
  if (first ? !first.setupRequest && !capable : !(blank(bot) && capable)) return null;
  const settled = first !== undefined;
  const answer = first?.setupRequest ? first : undefined;
  const pending = waiting && !settled;
  const updating = rewriting && !settled;
  if (pending || updating) waitedOnce.current = true;
  if (shown.current?.id !== message.id || (showedWait.current && !pending && !updating)) {
    shown.current = { id: message.id, choices: message.setupChoices?.length
      ? message.setupChoices.map((choice, index) => ({ label: localizeSetupChoice(choice),
          key: SETUP_CHOICE_KEY[choice] ?? (message.setupChoices.length === FALLBACK_CHOICES.length ? FALLBACK_CHOICES[index] : undefined) }))
      : FALLBACK_CHOICES.map((key) => ({ label: t(key), key })) };
  }
  showedWait.current = pending || updating;
  const quiet = settled || updating;
  const choices = pending ? [] : shown.current!.choices;
  const title = t("chat.setupCard.heading");

  const ask = (text?: string) => {
    if (sending.current || settled) return;
    tapHaptic(20);
    sending.current = true;
    setBusy(true);
    setError(null);
    void api<{ message?: Message }>(`/api/bots/${botId}/setup-request`, { method: "POST", body: JSON.stringify({ threadId, ...(text ? { text } : {}) }) })
      .then((reply) => {
        // The live update brings the same line; this one stands in if that update is lost.
        if (reply?.message) dispatch({ type: "messageAdded", threadId, message: reply.message });
        returnFocusToComposer();
      })
      .catch((cause: unknown) => setError(cause instanceof Error ? cause.message : String(cause)))
      .finally(() => {
        sending.current = false;
        setBusy(false);
      });
  };
  const close = () => {
    tapHaptic(10);
    setClosed(true);
    void api(`/api/bots/${botId}/setup-request`, { method: "DELETE", body: JSON.stringify({ threadId }) }).catch(() => setClosed(false));
  };
  const options = [...choices.map((choice) => ({ label: choice.label, icon: choice.key ? CHOICE_ICON[choice.key] : undefined, pick: () => ask(choice.label) })), { label: t("chat.setupCard.other"), icon: PenLine, pick: () => ask() }];
  const byLetter = (event: KeyboardEvent<HTMLElement>) => {
    const index = LETTERS.indexOf(event.key.toUpperCase());
    if (event.key.length !== 1 || index < 0 || index >= options.length || event.metaKey || event.ctrlKey || event.altKey) {
      moveChoiceFocus(event);
      return;
    }
    event.preventDefault();
    options[index]!.pick();
  };

  return (
    <section data-setup-card={message.id} aria-label={title} aria-busy={busy || pending || updating || undefined} onKeyDown={quiet || pending ? undefined : byLetter}
      className="w-full max-w-[min(var(--chat-bubble-max),var(--chat-bubble-pct))] rounded-2xl bg-composer px-2 pb-2 pt-4 ring-[0.5px] ring-ink/10">
      <div className="flex items-start justify-between gap-2 ps-3 pe-1">
        <div className="min-w-0">
          <h3 dir="auto" className="py-px text-[17px] font-semibold leading-6 text-ink">{title}</h3>
        </div>
        {!settled && <button type="button" onClick={close} aria-label={t("common.close")}
          className="press-scale flex min-h-12 shrink-0 items-center gap-1 rounded-full px-2 text-[13px] font-medium text-ink-tertiary hover:bg-ink/[0.07] hover:text-ink active:bg-ink/[0.07]">
          <X size={16} aria-hidden="true" />
          <span>{t("common.close")}</span>
        </button>}
      </div>
      {pending ? <div data-setup-waiting="" className="mt-2 flex flex-col gap-2">
        {PLACEHOLDER_WIDTHS.map((width) => (
          <div key={width} className="flex min-h-12 items-center px-4 py-2">
            <span className="h-4 rounded-md bg-ink/[0.06] motion-safe:animate-pulse" style={{ width }} />
          </div>
        ))}
      </div> : <div key={choices.map((choice) => choice.label).join("\n")} data-setup-updating={updating ? "" : undefined}
        className={cn("mt-2 flex flex-col gap-2", updating ? "motion-safe:animate-pulse" : waitedOnce.current && "motion-safe:animate-msg-in")}>
        {options.slice(0, -1).map((option, index) => (
          <button key={option.label} type="button" data-ask-choice="" disabled={quiet || busy} onClick={option.pick}
            className={cn("group flex min-h-12 items-center gap-2 rounded-lg px-4 py-2 text-start",
              quiet ? "cursor-default" : "press-scale hover:bg-ink/[0.05] active:bg-ink/[0.08] disabled:cursor-default", index === 0 && !quiet && "bg-ink/[0.045] active:bg-ink/[0.09]")}>
            {option.icon && <span className={cn("flex shrink-0", quiet ? "text-ink-tertiary" : index === 0 ? "text-ink" : "text-ink-secondary")}><option.icon size={18} aria-hidden="true" /></span>}
            <span dir="auto" className={cn("min-w-0 flex-1 break-words text-[15px] leading-[22px]", quiet ? "text-ink-tertiary" : "text-ink", index === 0 && !quiet && "font-medium")}>{option.label}</span>
            {/* The letter picks the row from the keyboard; it trails the words so they line up with the heading. */}
            <kbd className="shrink-0 font-mono text-[12px] text-ink-tertiary touch:hidden">{LETTERS[index]}</kbd>
          </button>
        ))}
        {/* Something else is not a preset but a free answer: its own zone below a divider, not a sixth equal row. */}
        <div aria-hidden="true" className="mx-3 border-t border-hairline/40" />
        <button key={options[options.length - 1]!.label} type="button" data-ask-choice="" disabled={quiet || busy} onClick={options[options.length - 1]!.pick}
          className={cn("group flex min-h-12 items-center gap-2 rounded-lg px-4 py-2 text-start",
            quiet ? "cursor-default" : "press-scale hover:bg-ink/[0.05] active:bg-ink/[0.08] disabled:cursor-default")}>
          <span className="flex shrink-0 text-ink-tertiary"><PenLine size={18} aria-hidden="true" /></span>
          <span dir="auto" className="min-w-0 flex-1 break-words text-[15px] leading-[22px] text-ink-tertiary">{options[options.length - 1]!.label}</span>
          <kbd className="shrink-0 font-mono text-[12px] text-ink-tertiary touch:hidden">{LETTERS[options.length - 1]}</kbd>
        </button>
      </div>}
      {settled && answer && (
        <div data-setup-answer="" className="mx-4 mb-2 mt-2 border-t border-hairline/40 pt-2">
          <div className="text-[12px] leading-4 text-ink-tertiary">{t("chat.setupCard.answer")}</div>
          <div dir="auto" className="mt-0.5 break-words text-[14px] leading-5 text-ink">{answer.text}</div>
        </div>
      )}
      {error && <p role="alert" dir="auto" className="mx-4 mb-2 mt-2 text-[14px] text-danger">{error}</p>}
    </section>
  );
}

/** Waiting here, for this viewer: where people share the place only the presser sees it. `viewer` is read only then,
 * as the viewer's reactor key ("user" where one person uses the place). */
function waiting(bot: Bot | undefined, threadId: string, viewer: () => string): boolean {
  const request = bot?.tasks?.find((task) => task.threadId === threadId)?.setupRequest;
  return Boolean(request && (!request.by || request.by === viewer()));
}

/** The message box's hint while the bot waits to hear what to set itself up for. Read during the composer's render,
 * so it takes the viewer's key without a hook; the chat view subscribes to it, so it is known by then. */
export function setupRequestPlaceholder(bot: Bot | undefined, threadId: string): string | undefined {
  return bot && waiting(bot, threadId, () => currentReactor()) ? t("composer.setupRequest.placeholder", { name: bot.name }) : undefined;
}

/** "Ava is ready to be set up ×" above the message box, while this conversation waits. */
export function SetupRequestChip({ bot, threadId }: { bot: Bot; threadId: string }) {
  return bot.tasks?.find((task) => task.threadId === threadId)?.setupRequest ? <WaitingChip bot={bot} threadId={threadId} /> : null;
}

function WaitingChip({ bot, threadId }: { bot: Bot; threadId: string }) {
  const [stopping, setStopping] = useState(false);
  const viewer = useReactor();
  if (!waiting(bot, threadId, () => viewer)) return null;
  const stop = () => {
    if (stopping) return;
    tapHaptic(6);
    setStopping(true);
    void api(`/api/bots/${bot.id}/setup-request`, { method: "DELETE", body: JSON.stringify({ threadId }) })
      .catch(() => undefined)
      .finally(() => setStopping(false));
  };
  return (
    <div data-setup-request className="mb-2 flex">
      <span className="inline-flex min-h-11 max-w-full items-center gap-1.5 rounded-full border border-accent/40 bg-accent/10 py-1 ps-3 pe-1 text-[13px] text-ink">
        <Sparkles size={16} aria-hidden="true" className="shrink-0 text-accent-text" />
        <bdi dir="auto" className="min-w-0 truncate">{t("composer.setupRequest.waiting", { name: bot.name })}</bdi>
        <button type="button" data-setup-request-cancel="" onClick={stop} disabled={stopping}
          aria-label={t("composer.setupRequest.cancel", { name: bot.name })} title={t("composer.setupRequest.cancel", { name: bot.name })}
          className="press-scale flex size-11 shrink-0 items-center justify-center rounded-full text-ink-secondary hover:bg-ink/[0.08] hover:text-ink active:bg-ink/[0.08]">
          <X size={16} aria-hidden="true" />
        </button>
      </span>
    </div>
  );
}
