import { render } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { breakablePath } from "../player/panels";

/** The Examine card's footer: a long generator path wraps between its folders instead of running past the card's edge. */
describe("the Examine card's generator path", () => {
  it("may break after each slash, and reads, and copies, as the path itself", () => {
    const path = "tools/blender/equipment/chromatography_chamber.py";
    const { container } = render(<span>{breakablePath(path)}</span>);
    expect(container.textContent).toBe(path);
    expect(container.querySelectorAll("wbr")).toHaveLength(3);
  });

  it("leaves a name with no slash as it is", () => {
    const { container } = render(<span>{breakablePath("generator.py")}</span>);
    expect(container.textContent).toBe("generator.py");
    expect(container.querySelector("wbr")).toBeNull();
  });
});
