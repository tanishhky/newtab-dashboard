// Theme, set before first paint (a plain script in <head>; MV3 pages allow no inline script).
// Choices: auto (follows macOS: light or dark), light, dark, terminal. Stored in localStorage.
(() => {
  const KEY = "home.theme";
  const CHOICES = ["auto", "light", "dark", "terminal"];
  const root = document.documentElement;
  const media = window.matchMedia("(prefers-color-scheme: dark)");

  const stored = () => {
    try {
      const v = localStorage.getItem(KEY);
      return CHOICES.includes(v) ? v : "auto";
    } catch {
      return "auto";
    }
  };

  function apply(choice) {
    root.dataset.choice = choice;
    root.dataset.theme = choice === "auto" ? (media.matches ? "dark" : "light") : choice;
    document.dispatchEvent(new CustomEvent("home:theme", { detail: { choice, theme: root.dataset.theme } }));
  }

  function set(choice) {
    if (!CHOICES.includes(choice)) return;
    try {
      localStorage.setItem(KEY, choice);
    } catch {
      /* private mode: the choice lasts for this tab only */
    }
    apply(choice);
  }

  media.addEventListener("change", () => root.dataset.choice === "auto" && apply("auto"));
  window.homeTheme = {
    CHOICES,
    get: () => root.dataset.choice,
    set,
    cycle: () => set(CHOICES[(CHOICES.indexOf(root.dataset.choice) + 1) % CHOICES.length]),
  };
  apply(stored());
})();
