import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { hardWaterDemoLab } from "../../domain/fixtures";
import { PreviewPlayer } from "../studio/PreviewView";

/**
 * The Studio's preview hides the player's top bar, so its toolbar has the Notebook and the controls help in their
 * place (S12 friction 6, 2026-12-14): a teacher trying the experiment as a student can see what the notebook records
 * without knowing the N key. jsdom has no WebGL, so the bench shows its fallback; the toolbar works without it.
 */

const preview = () => render(<PreviewPlayer definition={hardWaterDemoLab} expanded={false} onExpand={() => undefined} />);
const tools = () => screen.getByRole("toolbar", { name: "Preview tools" });

describe("the preview's toolbar", () => {
  beforeEach(() => localStorage.clear());

  it("opens and closes the notebook", () => {
    preview();
    const notebook = within(tools()).getByRole("button", { name: /Notebook/ });
    expect(notebook).toHaveAttribute("aria-pressed", "false");
    expect(screen.queryByRole("complementary", { name: "Notebook" })).not.toBeInTheDocument();
    fireEvent.click(notebook);
    expect(screen.getByRole("complementary", { name: "Notebook" })).toBeInTheDocument();
    expect(within(tools()).getByRole("button", { name: /Notebook/ })).toHaveAttribute("aria-pressed", "true");
    fireEvent.click(within(tools()).getByRole("button", { name: /Notebook/ }));
    expect(screen.queryByRole("complementary", { name: "Notebook" })).not.toBeInTheDocument();
  });

  it("opens the controls help", () => {
    preview();
    fireEvent.click(within(tools()).getByRole("button", { name: "Controls and model" }));
    expect(screen.getByRole("dialog", { name: "Controls & model" })).toBeInTheDocument();
  });
});
