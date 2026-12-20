import { useCallback, useEffect, useState } from "react";

export interface InstallPromptEvent extends Event {
  readonly userChoice: Promise<{ outcome: "accepted" | "dismissed"; platform: string }>;
  prompt: () => Promise<void>;
}

export type InstallMode = "prompt" | "instructions" | "unavailable";

function isStandalone(): boolean {
  const navigatorWithStandalone = navigator as Navigator & { standalone?: boolean };
  const displayStandalone =
    typeof window.matchMedia === "function" &&
    window.matchMedia("(display-mode: standalone)").matches;
  return displayStandalone || navigatorWithStandalone.standalone === true;
}

function isIos(): boolean {
  return (
    /iphone|ipad|ipod/i.test(navigator.userAgent) ||
    (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1)
  );
}

export function useInstallPrompt(): {
  readonly mode: InstallMode;
  readonly promptInstall: () => Promise<void>;
} {
  const [promptEvent, setPromptEvent] = useState<InstallPromptEvent | null>(null);
  const [standalone, setStandalone] = useState(isStandalone);

  useEffect(() => {
    const handleBeforeInstallPrompt = (event: Event) => {
      event.preventDefault();
      setPromptEvent(event as InstallPromptEvent);
    };
    const handleInstalled = () => {
      setStandalone(true);
      setPromptEvent(null);
    };
    window.addEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
    window.addEventListener("appinstalled", handleInstalled);
    return () => {
      window.removeEventListener("beforeinstallprompt", handleBeforeInstallPrompt);
      window.removeEventListener("appinstalled", handleInstalled);
    };
  }, []);

  const promptInstall = useCallback(async () => {
    const event = promptEvent;
    if (!event) {
      return;
    }
    setPromptEvent(null);
    try {
      await event.prompt();
      const choice = await event.userChoice;
      if (choice.outcome === "accepted") {
        setStandalone(true);
      }
    } catch {
      // A rejected prompt behaves like a dismissed one.
    }
  }, [promptEvent]);

  let mode: InstallMode = "unavailable";
  if (!standalone) {
    if (promptEvent) {
      mode = "prompt";
    } else if (isIos()) {
      mode = "instructions";
    }
  }

  return { mode, promptInstall };
}
