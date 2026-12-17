import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { setLocale } from "@/lib/i18n";
import { SidebarRecentConversations } from "./SidebarRecentConversations";

vi.mock("@/state/store-select", () => ({
  useStoreSelector: (select: (state: unknown) => unknown) =>
    select({ forkPanel: null, pendingQueued: {} }),
}));

setLocale("en");

const bot = (id: string, name: string) => ({
  id,
  name,
  hidden: false,
  threadId: `thread-${id}`,
  title: "Main",
  messages: [],
  busy: false,
  activity: "idle",
  waitingForTeammates: false,
  tasks: [{
    threadId: `thread-${id}`,
    title: "Main",
    createdAt: 1000,
    updatedAt: 2000,
    lastThreadOrderAt: 2000,
    busy: false,
    activity: "idle",
    waitingForTeammates: false,
  }],
});

describe("recent conversations", () => {
  it("names a main thread after its bot instead of repeating Main", () => {
    const markup = renderToStaticMarkup(createElement(SidebarRecentConversations, {
      bots: [bot("retro", "Rétro-ingénierie"), bot("jojo", "Jojo")] as never,
      groups: [],
      routineRuns: [],
      viewerEmail: null,
      welcoming: null,
      selectedId: null,
      onOpen: () => undefined,
    }));
    expect(markup).toContain("Main — Rétro-ingénierie");
    expect(markup).toContain("Main — Jojo");
    expect(markup.match(/>Main</g)).toBeNull();
  });
});
