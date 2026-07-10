"use client";

import React, { useEffect, useState } from "react";
import { Sun, Moon } from "lucide-react";

// Standalone theme toggle for surfaces without the Topbar (e.g. auth pages).
// Reads/writes the same `theme` localStorage key + `data-theme` attribute.
export default function ThemeToggle() {
  const [mounted, setMounted] = useState(false);
  const [theme, setTheme] = useState<"light" | "dark">("light");

  useEffect(() => {
    setMounted(true);
    const saved = (localStorage.getItem("theme") as "light" | "dark" | null) || "light";
    setTheme(saved);
    document.documentElement.setAttribute("data-theme", saved);
  }, []);

  const toggle = () => {
    const next = theme === "light" ? "dark" : "light";
    setTheme(next);
    localStorage.setItem("theme", next);
    document.documentElement.setAttribute("data-theme", next);
  };

  return (
    <button
      onClick={toggle}
      className="p-1.5 border border-border hover:border-text-lo rounded-sm bg-bg-panel hover:bg-bg-elevated text-text-lo hover:text-text-hi transition-colors cursor-pointer"
      title={`Switch to ${theme === "light" ? "Dark" : "Light"} Mode`}
    >
      {mounted && theme === "dark" ? (
        <Sun className="w-3.5 h-3.5 text-accent-warning" />
      ) : (
        <Moon className="w-3.5 h-3.5 text-accent-active" />
      )}
    </button>
  );
}
