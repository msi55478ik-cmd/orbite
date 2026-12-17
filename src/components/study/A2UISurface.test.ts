// @vitest-environment happy-dom
import { act, createElement } from "react";
import { createRoot, type Root } from "react-dom/client";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { buildCustomExerciseSurface } from "@/lib/study/a2ui";
import { buildLessonCardSurface } from "@/lib/study/generative";
import { A2UISurface } from "./A2UISurface";

(globalThis as { IS_REACT_ACT_ENVIRONMENT?: boolean }).IS_REACT_ACT_ENVIRONMENT = true;

const LABELS = { title: "Custom exercise", answer: "Your answer", check: "Check", hint: "Hint", close: "Close" };

let root: Root | null = null;
let container: HTMLElement;
let dataModel: Record<string, string>;
const onDataModel = vi.fn((path: string, value: string) => { dataModel[path] = value; });
const onAction = vi.fn();

function show() {
  const { surface } = buildCustomExerciseSurface(0, LABELS);
  dataModel = { ...surface.dataModel };
  act(() => root!.render(createElement(A2UISurface, { surface, dataModel, onDataModel, onAction })));
}

beforeEach(() => {
  container = document.createElement("div");
  document.body.append(container);
  root = createRoot(container);
  onDataModel.mockClear();
  onAction.mockClear();
});

afterEach(() => {
  act(() => root?.unmount());
  container.remove();
  root = null;
});

describe("A2UISurface renderer", () => {
  it("renders the tutor-generated exercise: title, statement, answer field, three buttons", () => {
    show();
    expect(container.querySelector("[data-a2ui-surface]")).not.toBeNull();
    expect(container.textContent).toContain("Custom exercise");
    expect(container.querySelector("input[aria-label='Your answer']")).not.toBeNull();
    const buttons = [...container.querySelectorAll("button")].map((button) => button.textContent);
    expect(buttons).toContain("Check");
    expect(buttons).toContain("Hint");
    expect(buttons).toContain("Close");
  });
  it("typing an answer updates the data model, pressing Check fires the action", () => {
    show();
    const input = container.querySelector<HTMLInputElement>("input[aria-label='Your answer']")!;
    act(() => {
      const setter = Object.getOwnPropertyDescriptor(window.HTMLInputElement.prototype, "value")!.set!;
      setter.call(input, "10");
      input.dispatchEvent(new Event("input", { bubbles: true }));
    });
    expect(onDataModel).toHaveBeenCalledWith("answer", "10");
    const check = [...container.querySelectorAll("button")].find((button) => button.textContent === "Check")!;
    act(() => check.click());
    expect(onAction).toHaveBeenCalledWith("check");
  });
  it("an unknown component type shows a fallback instead of crashing", () => {
    const { surface } = buildCustomExerciseSurface(0, LABELS);
    const broken = { ...surface, components: [...surface.components, { id: "odd", type: "VideoPlayer", text: "?" } as never] };
    const rootComponent = broken.components.find((c) => c.id === "root")!;
    const withOdd = { ...broken, components: broken.components.map((c) => c.id === "root" ? { ...rootComponent, children: [...(rootComponent as { children: string[] }).children, "odd"] } : c) };
    dataModel = { ...surface.dataModel };
    act(() => root!.render(createElement(A2UISurface, { surface: withOdd, dataModel, onDataModel, onAction })));
    expect(container.textContent).toContain("VideoPlayer");
    expect(container.querySelector("[data-a2ui-surface]")).not.toBeNull();
  });
  it("renders the generated lesson card: title, key points, formula, self-check picker, three buttons", () => {
    const { surface } = buildLessonCardSurface(1, {
      check: "Check", next: "Next", close: "Close",
      points: "Key points", verify: "Check yourself", kicker: "{subject} · Lesson {number}",
    }, "Maths");
    dataModel = { ...surface.dataModel };
    act(() => root!.render(createElement(A2UISurface, { surface, dataModel, onDataModel, onAction })));
    expect(container.querySelector("[data-a2ui-surface='study-lesson-maths-l03']")).not.toBeNull();
    expect(container.textContent).toContain("Dérivabilité");
    expect(container.textContent).toContain("Key points");
    expect(container.textContent).toContain("Que vaut la dérivée de");
    // The options go through MathText (KaTeX), so their textContent carries
    // the rendered math too: count them here, check their labels at the data
    // level in generative.test.ts.
    const optionButtons = container.querySelectorAll("[role='group'] button");
    expect(optionButtons).toHaveLength(4);
    act(() => optionButtons[0]!.click());
    expect(onDataModel).toHaveBeenCalledWith("check", "0");
    const buttons = [...container.querySelectorAll("button")].map((button) => button.textContent);
    expect(buttons).toContain("Check");
    expect(buttons).toContain("Next");
    expect(buttons).toContain("Close");
  });
  it("hideActions removes the close button from the DOM for good (lesson overlay: X alone)", () => {
    const { surface } = buildLessonCardSurface(1, {
      check: "Check", next: "Next", close: "Close",
      points: "Key points", verify: "Check yourself", kicker: "{subject} · Lesson {number}",
    }, "Maths");
    dataModel = { ...surface.dataModel };
    act(() => root!.render(createElement(A2UISurface, { surface, dataModel, onDataModel, onAction, hideActions: ["close"] })));
    const buttons = [...container.querySelectorAll("button")].map((button) => button.textContent);
    expect(buttons).toContain("Check");
    expect(buttons).toContain("Next");
    expect(buttons).not.toContain("Close");
    expect(container.querySelectorAll("button")).toHaveLength(6);
  });
});
