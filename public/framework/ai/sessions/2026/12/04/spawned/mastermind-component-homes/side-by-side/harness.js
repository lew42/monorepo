// ?pair=badge&side=old|new&mode=light|dark   (width = the viewport the screenshot sets)
import View, { div } from "/framework/core/View/View.js";
import "/framework/lew42/L42.js";
const q = new URLSearchParams(location.search);
const pair = q.get("pair"), side = q.get("side") || "old", mode = q.get("mode") || "light";
import { Font } from "/framework/core/App/Font.js";
await Promise.all([Font.load("Montserrat"), Font.load("Material Icons")]);
const c = await import(`./cases/${pair}.js`);
View.body(); View.set_captor(View.body());
const app = div.c("app l42", () => {
	div.c("pad", () => (side === "old" ? c.old : c.neu)());
});
app.append_to?.(document.body);
app.style("color-scheme", mode).style("background", "var(--surface)");
if (mode === "dark") app.attr("data-mode", "dark");
const ground = getComputedStyle(app.el).backgroundColor;
document.documentElement.style.background = ground;
document.body.style.background = ground;
document.documentElement.dataset.ready = "1";
