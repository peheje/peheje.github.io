let savedTheme = "paper";
try {
  savedTheme = localStorage.getItem("theme") || "paper";
} catch {
  // storage disabled (private mode); fall back to default theme
}
const themeClasses = {
  warm: "theme-warm",
  blue: "theme-blue",
  forest: "theme-forest",
  dusk: "theme-dusk",
};
const themeColors = {
  paper: "#f6f2e8",
  warm: "#1a1410",
  blue: "#0f1726",
  forest: "#162018",
  dusk: "#171327",
};

document.documentElement.classList.add("page-loading");

if (savedTheme && themeClasses[savedTheme]) {
  document.documentElement.classList.add(themeClasses[savedTheme]);
}

const initialThemeColor = themeColors[savedTheme] || themeColors.paper;
const existingThemeMeta = document.querySelector('meta[name="theme-color"]');
if (existingThemeMeta) {
  existingThemeMeta.setAttribute("content", initialThemeColor);
}
