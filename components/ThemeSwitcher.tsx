import React, { useState, useEffect } from "react";

const ThemeSwitcher: React.FC = () => {
  // null = not yet read from storage; the class on <html> is already
  // correct before hydration (set by the inline script in index.html).
  const [isDark, setIsDark] = useState<boolean | null>(null);

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = localStorage.getItem("theme");
    } catch {}
    setIsDark(stored !== "light");
  }, []);

  useEffect(() => {
    if (isDark === null) return;
    document.documentElement.classList.toggle("dark", isDark);
    try {
      localStorage.setItem("theme", isDark ? "dark" : "light");
    } catch {}
  }, [isDark]);

  return (
    <button
      onClick={() => setIsDark(isDark === false)}
      aria-label="Switch color theme"
      suppressHydrationWarning
      className="text-muted underline decoration-line underline-offset-4 hover:text-fg hover:decoration-fg transition-colors"
    >
      {isDark === false ? "Dark" : "Light"}
    </button>
  );
};

export default ThemeSwitcher;
