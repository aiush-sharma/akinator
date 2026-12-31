import { Link, useLocation } from "react-router-dom";
import { useSyncExternalStore } from "react";

const THEME_KEY = "mindspark-theme";

function getThemeSnapshot() {
  if (typeof document === "undefined") return "dark";
  return document.documentElement.dataset.theme === "light" ? "light" : "dark";
}

function getServerThemeSnapshot() {
  return "dark";
}

function subscribeTheme(callback) {
  if (typeof window === "undefined") return () => {};
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["data-theme"],
  });
  window.addEventListener("storage", callback);
  return () => {
    observer.disconnect();
    window.removeEventListener("storage", callback);
  };
}

function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  document.documentElement.style.colorScheme = theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // ignore storage failures
  }
}

function SunIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="theme-toggle-icon"
    >
      <circle cx="12" cy="12" r="4" />
      <path d="M12 2.5v2.5M12 19v2.5M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M2.5 12H5M19 12h2.5M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8" />
    </svg>
  );
}

function MoonIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="theme-toggle-icon"
    >
      <path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8Z" />
    </svg>
  );
}

export function Navbar({ rightSlot }) {
  const { pathname } = useLocation();
  const theme = useSyncExternalStore(
    subscribeTheme,
    getThemeSnapshot,
    getServerThemeSnapshot,
  );
  const isAdmin = pathname === "/admin" || pathname?.startsWith("/admin/");
  const brand = isAdmin ? "KanxoBhai Admin" : "KanxoBhai";
  const nextTheme = theme === "dark" ? "light" : "dark";

  return (
    <header className="navbar">
      <div className={isAdmin ? "content-wrap-wide" : "content-wrap"}>
        <div className="navbar-inner">
          <Link
            to={isAdmin ? "/admin" : "/"}
            className="navbar-brand"
            aria-label={brand + " home"}
          >
            <span className="navbar-brand-mark" aria-hidden="true">
              <svg viewBox="0 0 24 24" width="22" height="22" fill="none">
                <path
                  d="M12 2l1.8 4.7L18.5 8l-3.9 3.6 1.1 5.4L12 14.2 8.3 17 9.4 11.6 5.5 8l4.7-1.3L12 2Z"
                  fill="currentColor"
                />
              </svg>
            </span>
            <span>{brand}</span>
          </Link>

          <div className="navbar-actions">
            {!isAdmin && (
              <Link to="/how-to-play" className="nav-link">
                How to play
              </Link>
            )}
            {rightSlot}
            <button
              type="button"
              className="theme-toggle"
              onClick={() => applyTheme(nextTheme)}
              aria-label={
                nextTheme === "light"
                  ? "Switch to light theme"
                  : "Switch to dark theme"
              }
              title={nextTheme === "light" ? "Light theme" : "Dark theme"}
            >
              {nextTheme === "light" ? <SunIcon /> : <MoonIcon />}
              <span className="theme-toggle-label">
                {nextTheme === "light" ? "Light theme" : "Dark theme"}
              </span>
            </button>
          </div>
        </div>
      </div>
    </header>
  );
}
