import { cleanup, fireEvent, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, describe, expect, it, vi } from "vitest";
import { IconButton } from "./IconButton";

afterEach(() => {
  cleanup();
});

describe("IconButton", () => {
  it("shows its tooltip on hover and keyboard focus and hides it on Escape", async () => {
    const user = userEvent.setup();
    render(
      <IconButton label="Erase" onClick={() => {}}>
        <span>icon</span>
      </IconButton>,
    );
    const button = screen.getByRole("button", { name: "Erase" });
    expect(screen.queryByText("Erase")).not.toBeInTheDocument();

    await user.hover(button);
    const hoverTooltip = screen.getByText("Erase");
    expect(hoverTooltip).toBeInTheDocument();
    fireEvent.pointerOut(button, { relatedTarget: hoverTooltip });
    fireEvent.pointerOver(hoverTooltip, { relatedTarget: button });
    expect(screen.getByText("Erase")).toBeInTheDocument();
    fireEvent.pointerOut(hoverTooltip, { relatedTarget: null });
    expect(screen.queryByText("Erase")).not.toBeInTheDocument();

    await user.tab();
    expect(button).toHaveFocus();
    expect(screen.getByText("Erase")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    expect(screen.queryByText("Erase")).not.toBeInTheDocument();

    await user.tab();
    await user.tab({ shift: true });
    expect(button).toHaveFocus();
    expect(screen.getByText("Erase")).toBeInTheDocument();
  });

  it("hides the tooltip when the button is activated", async () => {
    const user = userEvent.setup();
    const onClick = vi.fn();
    render(
      <IconButton label="Erase" onClick={onClick}>
        <span>icon</span>
      </IconButton>,
    );
    const button = screen.getByRole("button", { name: "Erase" });
    await user.hover(button);
    await user.click(button);
    expect(onClick).toHaveBeenCalledTimes(1);
    expect(screen.queryByText("Erase")).not.toBeInTheDocument();
  });
});
