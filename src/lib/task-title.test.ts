import { describe, expect, it } from "vitest";
import { localizedTaskTitle } from "./task-title";

describe("localizedTaskTitle", () => {
  it("localizes factory titles", () => {
    expect(localizedTaskTitle("New task")).toBe("New conversation");
    expect(localizedTaskTitle("New thread")).toBe("New conversation");
  });

  it("preserves a title chosen by the user", () => {
    expect(localizedTaskTitle("Limites et continuité")).toBe("Limites et continuité");
  });
});
