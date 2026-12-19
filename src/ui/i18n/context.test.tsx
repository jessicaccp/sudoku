import { cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { loadSettings, SETTINGS_KEY, saveSettings } from "../../storage/settings";
import { LocaleProvider, useLocale } from "./context";

function descriptionMeta(): HTMLMetaElement {
  const existing = document.querySelector('meta[name="description"]');
  if (existing instanceof HTMLMetaElement) {
    return existing;
  }
  const meta = document.createElement("meta");
  meta.setAttribute("name", "description");
  document.head.append(meta);
  return meta;
}

function Probe() {
  const { locale, t, tPlural, formatTime, setLocale, announce } = useLocale();
  return (
    <div>
      <span data-testid="locale">{locale}</span>
      <span data-testid="title">{t("app.title")}</span>
      <span data-testid="label">{t("language.label")}</span>
      <span data-testid="plural">{tPlural("mistakes", 2)}</span>
      <span data-testid="time">{formatTime(65_000)}</span>
      <button type="button" onClick={() => setLocale("pt-BR")}>
        pt
      </button>
      <button type="button" onClick={() => setLocale("en")}>
        en
      </button>
      <button type="button" onClick={() => announce("hello")}>
        announce
      </button>
    </div>
  );
}

function renderProvider() {
  return render(
    <LocaleProvider>
      <Probe />
    </LocaleProvider>,
  );
}

beforeEach(() => {
  localStorage.clear();
  document.documentElement.lang = "en";
  document.title = "Sudoku";
  descriptionMeta().setAttribute("content", "");
});

afterEach(() => {
  cleanup();
});

describe("LocaleProvider", () => {
  it("exposes translation helpers and applies the initial locale to the document", () => {
    const { unmount } = renderProvider();
    expect(screen.getByTestId("locale")).toHaveTextContent("en");
    expect(screen.getByTestId("label")).toHaveTextContent("Language");
    expect(screen.getByTestId("plural")).toHaveTextContent("2 mistakes");
    expect(screen.getByTestId("time")).toHaveTextContent("01:05");
    expect(document.documentElement.lang).toBe("en");
    expect(document.title).toBe("Sudoku");
    expect(descriptionMeta().getAttribute("content")).toBe(
      "Unlimited Sudoku puzzles with a minimalist interface.",
    );
    unmount();
  });

  it("switches locale without reload, updates document and announces the change", async () => {
    const user = userEvent.setup();
    renderProvider();
    await user.click(screen.getByRole("button", { name: "pt" }));
    expect(screen.getByTestId("locale")).toHaveTextContent("pt-BR");
    expect(screen.getByTestId("label")).toHaveTextContent("Idioma");
    expect(screen.getByTestId("plural")).toHaveTextContent("2 erros");
    expect(document.documentElement.lang).toBe("pt-BR");
    expect(document.title).toBe("Sudoku");
    expect(descriptionMeta().getAttribute("content")).toBe(
      "Puzzles de Sudoku ilimitados com uma interface minimalista.",
    );
    expect(screen.getByRole("status")).toHaveTextContent("Idioma alterado para Português.");
    expect(loadSettings().language).toBe("pt-BR");
    expect(localStorage.getItem(SETTINGS_KEY)).toContain('"language":"pt-BR"');
    await user.click(screen.getByRole("button", { name: "en" }));
    expect(screen.getByRole("status")).toHaveTextContent("Language changed to English.");
  });

  it("restores the saved locale over browser defaults", () => {
    saveSettings({ ...loadSettings(), language: "pt-BR" });
    renderProvider();
    expect(screen.getByTestId("locale")).toHaveTextContent("pt-BR");
    expect(document.documentElement.lang).toBe("pt-BR");
  });

  it("announces arbitrary messages through the polite live region", async () => {
    const user = userEvent.setup();
    renderProvider();
    const status = screen.getByRole("status");
    expect(status).toHaveAttribute("aria-live", "polite");
    await user.click(screen.getByRole("button", { name: "announce" }));
    expect(status).toHaveTextContent("hello");
  });
});
