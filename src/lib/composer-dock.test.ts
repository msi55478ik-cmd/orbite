import { describe, expect, it } from "vitest";

import { jumpButtonOverhangPx, messageBoxHeight, TRANSCRIPT_GAP, transcriptEndPad } from "./composer-dock";

describe("transcriptEndPad", () => {
  it("adds one gap-3 plus the end clearance above the measured composer", () => {
    expect(TRANSCRIPT_GAP).toBe("0.75rem");
    expect(transcriptEndPad(72)).toBe("calc(72px + 0.75rem + 1rem)");
  });

  it("ceils fractional heights so a subpixel composer cannot eat the gap", () => {
    expect(transcriptEndPad(71.2)).toBe("calc(72px + 0.75rem + 1rem)");
  });

  it("does not go negative", () => {
    expect(transcriptEndPad(-4)).toBe("calc(0px + 0.75rem + 1rem)");
  });

  it("uses a one-line empty-composer fallback, not the old two-row slot", () => {
    expect(transcriptEndPad(Number.NaN)).toBe("calc(64px + 0.75rem + 1rem)");
  });
});

describe("messageBoxHeight", () => {
  it("leaves out what is stacked above the message box, so an open page is not squeezed by attachments", () => {
    expect(messageBoxHeight({ bottom: 900 }, { top: 840 })).toBe(60);
  });

  it("is zero without a message box, and never negative", () => {
    expect(messageBoxHeight({ bottom: 900 }, undefined)).toBe(0);
    expect(messageBoxHeight({ bottom: 900 }, { top: 910 })).toBe(0);
  });
});

describe("jumpButtonOverhangPx", () => {
  it("is the button's height above the dock when it floats over the transcript", () => {
    expect(jumpButtonOverhangPx(700, 656)).toBe(44);
  });

  it("is 52px for the 44px jump button: 8px bottom-2 gap plus the button height", () => {
    expect(jumpButtonOverhangPx(700, 648)).toBe(52);
  });

  it("pads the transcript end past the 44px button: dock 272px plus 52px overhang", () => {
    expect(transcriptEndPad(272 + 52)).toBe("calc(324px + 0.75rem + 1rem)");
  });

  it("is zero when the button is hidden or sits inside the dock", () => {
    expect(jumpButtonOverhangPx(700, undefined)).toBe(0);
    expect(jumpButtonOverhangPx(700, 700)).toBe(0);
    expect(jumpButtonOverhangPx(700, 720)).toBe(0);
  });
});
