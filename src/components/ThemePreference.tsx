"use client";

import { useSyncExternalStore } from "react";
import { MoonIcon, SunIcon } from "@heroicons/react/24/outline";
import { Button } from "./ui/Button";

type Theme = "light" | "dark";
const storageKey = "portfolio-theme";

function subscribe(onChange: () => void) {
  const observer = new MutationObserver(onChange);
  observer.observe(document.documentElement, { attributes: true, attributeFilter: ["data-theme"] });
  return () => observer.disconnect();
}

function currentTheme(): Theme {
  return document.documentElement.dataset.theme === "dark" ? "dark" : "light";
}

export default function ThemePreference() {
  const theme = useSyncExternalStore(subscribe, currentTheme, () => "light");

  function toggleTheme() {
    const next = theme === "dark" ? "light" : "dark";
    localStorage.setItem(storageKey, next);
    document.documentElement.dataset.theme = next;
  }

  return (
    <Button
      type="button"
      variant="ghost"
      size="sm"
      className="ui-theme-toggle"
      data-theme={theme}
      aria-label={`Switch to ${theme === "dark" ? "light" : "dark"} theme`}
      onPress={toggleTheme}
    >
      <span className="ui-theme-toggle-icon" aria-hidden="true">
        <SunIcon className="size-4" />
      </span>
      <span className="ui-theme-toggle-icon" aria-hidden="true">
        <MoonIcon className="size-4" />
      </span>
      <span
        className="ui-theme-toggle-thumb"
        data-theme={theme}
        aria-hidden="true"
      />
    </Button>
  );
}
