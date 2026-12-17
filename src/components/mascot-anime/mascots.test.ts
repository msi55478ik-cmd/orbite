import { describe, expect, it } from "vitest";

import { MAUS_STATES } from "@/lib/mascot";

import {
  MASCOTS,
  MASCOT_IDS,
  MASCOT_STATES,
  mascotForBot,
  mascotFromBody,
  mascotLabelFr,
  mascotStateFromMausState,
  mascotTapLabelFr,
} from "./mascots";
import { prepareMascotSvg } from "./svg";

import astraSvg from "./assets/astra.svg?raw";
import jojoSvg from "./assets/jojo.svg?raw";
import julesSvg from "./assets/jules.svg?raw";
import marinerSvg from "./assets/mariner.svg?raw";
import opalSvg from "./assets/opal.svg?raw";
import stitchSvg from "./assets/stitch.svg?raw";
import toddSvg from "./assets/todd.svg?raw";
import whiskSvg from "./assets/whisk.svg?raw";

const RAW = {
  jules: julesSvg,
  mariner: marinerSvg,
  astra: astraSvg,
  opal: opalSvg,
  stitch: stitchSvg,
  whisk: whiskSvg,
  todd: toddSvg,
  jojo: jojoSvg,
};

describe("mascot catalogue", () => {
  it("carries the eight Orbite mascots with their bodies and colours", () => {
    expect(MASCOT_IDS).toHaveLength(8);
    expect(MASCOTS.jules).toMatchObject({ name: "Jules", body: "blob", color: "#1F8BF3" });
    expect(MASCOTS.jojo).toMatchObject({ name: "Jojo", body: "shield", color: "#EC4899" });
    expect(new Set(MASCOT_IDS.map((id) => MASCOTS[id].body)).size).toBe(8);
  });

  it("finds a mascot by body, then by bot name, and keeps other bots on CursorAvatar", () => {
    expect(mascotFromBody("hexagon")).toBe("mariner");
    expect(mascotFromBody("cursor")).toBeNull();
    expect(mascotFromBody("star")).toBeNull();
    expect(mascotFromBody(undefined)).toBeNull();
    expect(mascotForBot({ name: "Astra", mascotBody: "circle" })).toBe("astra");
    expect(mascotForBot({ name: "Whisk" })).toBe("whisk");
    expect(mascotForBot({ name: "  todd " })).toBe("todd");
    expect(mascotForBot({ name: "Custom bot", mascotBody: "cursor" })).toBeNull();
    expect(mascotForBot({})).toBeNull();
  });
});

describe("state mapping", () => {
  it("maps every MausState to one of the five animated states", () => {
    for (const state of MAUS_STATES) {
      expect(MASCOT_STATES).toContain(mascotStateFromMausState(state));
    }
  });

  it("keeps the documented correspondences", () => {
    expect(mascotStateFromMausState("thinking")).toBe("think");
    expect(mascotStateFromMausState("celebrate")).toBe("celebrate");
    expect(mascotStateFromMausState("sleeping")).toBe("sleep");
    expect(mascotStateFromMausState("sad")).toBe("idle");
    expect(mascotStateFromMausState("working")).toBe("think");
  });
});

describe("French labels", () => {
  it("names the mascot and its state", () => {
    expect(mascotLabelFr("jules", "think")).toBe("Jules, mascotte Orbite, réfléchit");
    expect(mascotLabelFr("jojo", "sleep")).toBe("Jojo, mascotte Orbite, dort");
    expect(mascotTapLabelFr("astra")).toBe("Toucher Astra, mascotte Orbite");
  });
});

describe("prepared SVG", () => {
  it("moves the style out, hooks the face parts and suffixes the definitions per instance", () => {
    for (const id of MASCOT_IDS) {
      const prepared = prepareMascotSvg(RAW[id], ":r7:");
      expect(prepared).not.toContain("<style>");
      expect(prepared).not.toContain("<title>");
      expect(prepared).toContain('viewBox="-15 -63 258.541 306.541"');
      expect(prepared).toContain('aria-hidden="true"');
      expect(prepared).toContain('data-part="yeux-ouverts"');
      expect(prepared).toContain('data-part="bouche-reflexion"');
      expect(prepared).toContain('id="ma-r7-grad"');
      expect(prepared).toContain('id="ma-r7-clip"');
      expect(prepared).toContain("url(#ma-r7-grad)");
      expect(prepared).toContain("url(#ma-r7-clip)");
      expect(prepared).not.toContain(`id="${id}-grad"`);
      expect(prepared.match(/ id="/g)).toHaveLength(2);
    }
  });

  it("gives two instances of one mascot disjoint definitions", () => {
    const first = prepareMascotSvg(RAW.jules, ":r0:");
    const second = prepareMascotSvg(RAW.jules, ":r1:");
    expect(first).toContain('id="ma-r0-grad"');
    expect(second).toContain('id="ma-r1-grad"');
    expect(second).not.toContain("ma-r0-");
  });
});
